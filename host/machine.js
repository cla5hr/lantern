'use strict';
// The Lantern machine: CPU plus devices. Host independent (browser, Node, or Moth on another
// Lantern); everything that touches the outside goes through the callbacks in opts:
//   Cpu, Jit (or null), ram, kernel {code, data, bss, entry} already relocated,
//   system: Uint8Array (disk 0), user: Store (disk 1), width, height, now() in ms,
//   onPresent(x, y, w, h), onCursor(n), onPower(mode, status), onSound(voice, wave, vol, hz16),
//   onConsole(text), onClip(text bytes), net {open(host, port, flags, news) -> conn},
//   onFile(name, [parts]) = hand a file to the user, onAsk(kind) = let the user choose files, onScreen(what)
//   outside: names of the pages that the browser outside can show in a hole of our screen, or null;
//   link {base: address for links, file: from link.js or null, ask(what)} = the file in the page's address
//   wire: from wire.js or null = the other Lantern
//   store: from store.js or null = the way to the list of the Store and its packages
//   onCarry(what) = the user would like to do something with the whole computer (host/carry.js), carry() what can be done
//   onHole(null or {page, has, x, y, w, h, parts: [[x, y, w, h]]}) = where that hole is, page: number in that list, has: it has the keyboard
var isa = require('./isa.js'), freeze = require('./freeze.js');
var B = isa.BASE, CODE = 0x11000, DATA = 0x810000;

// User disk: 64 KiB chunks made on demand. dirty lists chunks changed since the last commit.
function Store(sectors) { this.sectors = sectors; this.chunks = []; this.dirty = {}; this.onFlush = null; this.kept = null; }      // kept: which pieces somebody else holds, too (host/rewind.js)
Store.prototype.io = function (write, sector, mem, at, n) {
  var off = sector * 512, left = n * 512;
  if (sector < 0 || sector + n > this.sectors) return 1;
  while (left > 0) {
    var c = Math.floor(off / 65536), o = off % 65536, k = Math.min(65536 - o, left), d = this.chunks[c];
    if (write) {
      if (!d) d = this.chunks[c] = new Uint8Array(65536); else if (this.kept !== null && this.kept[c]) { d = this.chunks[c] = d.slice(); this.kept[c] = 0; }
      d.set(mem.subarray(at, at + k), o); this.dirty[c] = true;
    } else if (d) mem.set(d.subarray(o, o + k), at); else mem.fill(0, at, at + k);
    off += k; at += k; left -= k;
  }
  return 0;
};
// The disk as it is now, to be held: from here on nothing in these pieces changes. back: as it was then, all at once.
Store.prototype.keep = function () { if (this.kept === null) this.kept = new Uint8Array(Math.ceil(this.sectors / 128)); this.kept.fill(1); return this.chunks.slice(); };
Store.prototype.back = function (chunks) {
  var n = Math.max(chunks.length, this.chunks.length), c, any = false;
  for (c = 0; c < n; c++) if (this.chunks[c] !== chunks[c]) { this.chunks[c] = chunks[c] || new Uint8Array(65536); this.dirty[c] = true; any = true; }
  if (this.kept !== null) this.kept.fill(1); if (any) this.flush();
};
Store.prototype.flush = function () { var d = this.dirty; this.dirty = {}; if (this.onFlush) this.onFlush(d, this.chunks); };

function Machine(opts) {
  var self = this;
  this.o = opts; this.outside(opts.outside);
  this.cpu = new opts.Cpu({ ram: opts.ram, jit: opts.Jit || null, portIn: function (p) { return self.portIn(p); }, portOut: function (p, v) { self.portOut(p, v); } });
  this.t0 = opts.now();
  this.width = opts.width; this.height = opts.height;
  this.fb = 0;
  this.timer = -1;
  this.input = []; this.cur = null;
  this.disk = 0; this.sector = 0; this.addr = 0; this.count = 0; this.status = 0;
  this.voice = 0; this.snd = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  this.pcm = opts.samples || new (require('./samples.js').Samples)(opts.now); this.pcm.reset(); this.stream = 0; this.took = 0;
  this.slot = 0; this.conns = []; this.far = []; this.netBuf = 0; this.netGot = 0; this.news = 0;
  this.testStatus = 0; this.line = ''; this.clip = null;
  this.pools = []; this.held = {}; this.at = [0, 0]; this.wires = [];              // for freezing: where the kernel's lists of memory are; the keys and buttons that are down (keys, -1 - button, -10 - controller), the pointer; channels to others that are not open now
  this.hatch = []; this.coming = 0; this.parcel = null; this.look = 0; // files from outside, how many are on their way, one going out, screen state
  this.budget = opts.Jit ? 400000 : 40000;
  this.on = true;
  this.wireNews = []; this.wireGot = 0; this.wireAt = 0; this.called = 0; this.shopped = 0;
  this.watch = null; this.fbw = this.fbh = 0; this.page = -1; this.px = this.py = -1; this.shape = 0;      // for host/show.js: who wants to know when something is on the screen; size of the picture; the pointer
  this.join(opts.wire);
  this.cpu.reset(CODE + opts.kernel.entry);
  this.cpu.M32.set(opts.kernel.code, (CODE - B) >> 2);
  this.cpu.U8.set(opts.kernel.data, DATA - B);
}
var P = Machine.prototype;
// Somebody else has mouse and keys (host/show.js): as long as that is so, nothing here reaches out of the machine. No files to or from the computer around it, not its clipboard, no other
// computers but the built-in ones, no page around that isn't there already, no new invitations, no freezing and no turning back; and host/voice.js opens no microphone.
P.helped = function () { return !!this.o.wire && this.o.wire.helped(); };
P.outside = function (names) { this.names = (names || []).map(function (s) { return new TextEncoder().encode(String(s).slice(0, 60)); }); this.name = null; };
// The other Lantern: channels that programs had open before there was one are opened again.
P.join = function (wire) {
  var self = this, i; this.o.wire = wire; if (!wire) return;
  wire.closeAll(); if (wire.show) wire.show.machine(this); wire.onNews = function (c) { if (self.wireNews.indexOf(c + 2) < 0) self.wireNews.push(c + 2); self.cpu.pending |= 16; if (self.o.onWake) self.o.onWake(); };
  if (this.wires.length) { for (i = 0; i < 40; i++) if (this.wires[i]) wire.reopen(i, this.wires[i]); this.wires = []; wire.onNews(-1); }
};
P.time = function () { return this.o.now() - this.t0; };
// Memory as the machine names it; empty if not all of it is there. Much of it takes time that no instruction pays for: then the slice ends, and run() looks at the clock.
P.bytes = function (addr, n) { var a = (addr - B) >>> 0; if (!(n >= 0) || a + n > this.cpu.ram) return new Uint8Array(0); if (n > 4096) this.cpu.stop = true; return this.cpu.U8.subarray(a, a + n); };
P.put = function (addr, data) { var to = this.bytes(addr, data.length); if (to.length === data.length) to.set(data); };
P.portIn = function (p) {
  var c;
  switch (p) {
    case 0x02: return this.testStatus;
    case 0x03: return this.cpu.ram;
    case 0x04: return (Math.random() * 4294967296) | 0;
    case 0x05: return this.cpu.jit ? 1 : 0;
    case 0x06: return CODE + this.o.kernel.code.length * 4;
    case 0x07: return DATA + this.o.kernel.data.length + this.o.kernel.bss;
    case 0x10: return this.time() | 0;
    case 0x11: return (this.time() * 1000) % 4294967296 | 0;
    case 0x12: this.cpu.pending &= ~1; return 0;
    case 0x13: return this.o.unix ? this.o.unix() : Math.floor(Date.now() / 1000);
    case 0x14: return this.o.zone !== undefined ? this.o.zone : -new Date().getTimezoneOffset();
    case 0x20: return this.width;
    case 0x21: return this.height;
    case 0x26: return this.look;
    case 0x30: this.cur = this.input.length ? this.input.shift() : null; if (!this.input.length) this.cpu.pending &= ~2; return this.cur ? this.cur[0] : 0;
    case 0x31: case 0x32: case 0x33: return this.cur ? this.cur[p - 0x30] : 0;
    case 0x45: return this.status;
    case 0x46: return this.disk === 0 ? Math.ceil(this.o.system.length / 512) : this.o.user.sectors;
    case 0x52: c = this.conns[this.slot]; return c ? c.status() : 0;
    case 0x55: c = this.conns[this.slot]; return c ? c.waiting() : 0;
    case 0x57: return this.netGot;
    case 0x59: c = this.news; this.news = 0; this.cpu.pending &= ~8; return c;
    case 0x64: return this.pcm.s.length;
    case 0x67: return this.took;
    case 0x68: return this.pcm.left(this.stream);
    case 0x70: return this.clip ? this.clip.length : 0;
    case 0x80: return this.hatch.length;
    case 0x81: return this.coming;
    case 0x82: return this.hatch.length ? this.hatch[0].name.length : 0;
    case 0x84: return this.hatch.length ? (this.hatch[0].data ? this.hatch[0].data.length : -1) : 0;
    case 0x89: return this.o.onFile && !this.helped() ? 1 : 0;
    case 0x8a: return this.o.onAsk && !this.helped() ? 1 : 0;
    case 0x90: return this.name ? this.name.length : 0;
    case 0x92: return this.names.length;
    case 0xa0: case 0xa1: case 0xa3: return this.linkIn(p);
    case 0xb0: case 0xb1: case 0xb2: case 0xb3: case 0xb4: case 0xb5: case 0xb6: case 0xb7: case 0xb8: return this.wireIn(p);
    case 0xc8: return this.called;
    case 0xd0: case 0xd1: case 0xd2: case 0xd3: c = this.o.store; return !c || this.helped() ? 0 : p === 0xd0 ? c.state() : p === 0xd1 ? c.have() : p === 0xd2 ? c.all() : this.shopped;
    case 0xc0: case 0xc1: case 0xc3: return this.o.carry && !this.helped() ? this.o.carry(p - 0xc0) | 0 : 0;
  }
  return 0;
};
P.portOut = function (p, v) {
  var c, self = this, a, d;
  switch (p) {
    case 0x00: // a line without an end is cut: it would fill the memory of the browser
      if (v !== 10) this.line += String.fromCharCode(v & 255);
      if (v === 10 || this.line.length >= 65536) { if (this.o.onConsole) this.o.onConsole(this.line); this.line = ''; }
      return;
    case 0x01: this.on = false; this.cpu.stop = true; if (this.o.onPower) this.o.onPower(v, this.testStatus); return;
    case 0x02: this.testStatus = v; return;
    case 0x12: this.timer = v > 0 ? this.time() + v : -1; return;
    case 0x22: this.fb = v; this.fbw = this.width; this.fbh = this.height; if (this.o.onFrameBuffer) this.o.onFrameBuffer.call(this, v, this.width, this.height); return;
    case 0x23: this.dx = v & 0xffff; this.dy = v >>> 16; return;
    case 0x24: this.cpu.stop = true; if (this.o.onPresent) this.o.onPresent(this.dx, this.dy, v & 0xffff, v >>> 16); if (this.watch) this.watch(this.dx, this.dy, v & 0xffff, v >>> 16); return;
    case 0x25: this.shape = v; if (this.o.onCursor) this.o.onCursor(v); return;
    case 0x26: if (this.o.onScreen && !((v === 1 || v === 6) && this.helped())) this.o.onScreen(v); return;
    case 0x40: this.disk = v; return;
    case 0x41: this.sector = v; return;
    case 0x42: this.addr = v; return;
    case 0x43: this.count = v; return;
    case 0x44:
      this.status = 1; if (this.count > 8) this.cpu.stop = true;
      if (v === 3) { if (this.disk === 1) this.o.user.flush(); this.status = 0; return; }
      a = (this.addr - B) >>> 0;
      if (this.count < 0 || this.sector < 0 || a + this.count * 512 > this.cpu.ram) return;
      if (this.disk === 1) { this.status = this.o.user.io(v === 2, this.sector, this.cpu.U8, a, this.count); return; }
      if (this.disk === 0 && v === 1) {
        d = this.o.system.subarray(this.sector * 512, (this.sector + this.count) * 512);
        this.cpu.U8.set(d, a);
        if (d.length < this.count * 512) this.cpu.U8.fill(0, a + d.length, a + this.count * 512);
        this.status = 0;
      }
      return;
    case 0x50: this.slot = v & 15; return;
    case 0x51:
      a = (v - B) >> 2; d = this.cpu.M32; c = this.bytes(d[a], d[a + 1]);
      var host = '', s = this.slot, i; for (i = 0; i < c.length && i < 1000; i++) host += String.fromCharCode(c[i]);
      if (this.conns[s]) this.conns[s].close(); this.far[s] = !/(^|\.)example$/i.test(host);      // far: a computer that isn't one of the built-in ones
      this.conns[s] = this.o.net && !(this.far[s] && this.helped()) ? this.o.net.open(host, d[a + 2], d[a + 3], function () { self.news |= 1 << s; self.cpu.pending |= 8; if (self.o.onWake) self.o.onWake(); }) : null;
      return;
    case 0x53: this.netBuf = v; return;
    case 0x54: this.cpu.stop = true; c = this.conns[this.slot]; if (c && this.far[this.slot] && this.helped()) { c.close(); c = this.conns[this.slot] = null; } this.netGot = c ? c.send(new Uint8Array(this.bytes(this.netBuf, v))) : 0; return;
    case 0x56: c = this.conns[this.slot]; this.netGot = 0; if (c) { d = c.recv(v); this.put(this.netBuf, d); this.netGot = d.length; } return;
    case 0x58: c = this.conns[this.slot]; if (c) c.close(); this.conns[this.slot] = null; return;
    case 0x60: this.voice = v & 3; return;
    case 0x61: this.snd[this.voice][0] = v; return;
    case 0x62: this.snd[this.voice][1] = v; this.sound(); return;
    case 0x63: this.snd[this.voice][2] = v; if (this.snd[this.voice][1] > 0) this.sound(); return;
    case 0x64: this.stream = v & 15; return;
    case 0x65: this.pcm.open(this.stream, v & 0xffffff, v >>> 24 & 3); return;
    case 0x66: this.pcm.level(this.stream, v & 255, v >>> 8 & 255); return;
    case 0x67: this.cpu.stop = true; a = (v - B) >> 2; d = this.cpu.M32; this.took = this.pcm.write(this.stream, this.bytes(d[a], d[a + 1])); return;
    case 0x68: this.pcm.drop(this.stream); return;
    case 0x71: if (this.clip) this.put(v, this.clip); return;
    case 0x72: if (this.o.onClip && !this.helped()) this.o.onClip(this.block(v)); return;
    case 0x83: c = this.hatch[0]; if (c) this.put(v, c.name); return;
    case 0x85:
      a = (v - B) >> 2; d = this.cpu.M32; c = this.hatch[0]; if (!c || !c.data) return;
      this.put(d[a], c.data.subarray(d[a + 1], d[a + 1] + d[a + 2])); return;
    case 0x86: this.hatch.shift(); return;
    case 0x87: this.parcel = this.o.onFile ? [this.block(v)] : null; return;
    case 0x88: if (this.parcel) this.parcel.push(this.block(v)); return;
    case 0x89: c = this.parcel; this.parcel = null; if (v && c && this.o.onFile && !this.helped()) this.o.onFile(new TextDecoder().decode(c[0]), c.slice(1)); return;
    case 0x8a: if (this.o.onAsk && !this.helped()) this.o.onAsk(v); return;
    case 0x90: if (this.name) this.put(v, this.name); return;
    case 0x92: this.name = this.names[v >>> 0] || null; return;
    case 0xa1: case 0xa2: case 0xa3: this.linkOut(p, v); return;
    case 0xb0: case 0xb1: case 0xb4: case 0xb5: case 0xb6: case 0xb7: case 0xb8: case 0xb9: case 0xba: this.wireOut(p, v); return;
    case 0xc8: case 0xc9: case 0xca: case 0xcb: case 0xcc: this.callOut(p, v); return;
    case 0xd0: case 0xd1: case 0xd3: this.storeOut(p, v); return;
    case 0xc0: if (this.o.onCarry && !this.helped()) this.o.onCarry(v); return;
    case 0xc2: if (this.pools.length < 4) this.pools.push(v); return;
    case 0x93: // places on the screen that are keys for fingers
      if (!this.o.onPad) return;
      a = (v - B) >> 2; d = this.cpu.M32; c = [];
      for (v = 0; v < d[a] && v < 16; v++) c.push({ x: d[a + 1 + v * 6], y: d[a + 2 + v * 6], w: d[a + 3 + v * 6], h: d[a + 4 + v * 6], key: d[a + 5 + v * 6], ch: d[a + 6 + v * 6] });
      this.o.onPad(c); return;
    case 0x91:
      if (!this.o.onHole || !this.names.length) return;
      a = (v - B) >> 2; d = this.cpu.M32; if (!(d[a] & 1) || this.helped() && d[a] >> 8 !== this.page) { this.page = -1; this.o.onHole(null); return; } this.page = d[a] >> 8;
      c = { page: d[a] >> 8, has: (d[a] & 2) !== 0, x: d[a + 1], y: d[a + 2], w: d[a + 3], h: d[a + 4], parts: [] };
      for (v = 0; v < d[a + 5] && v < 24; v++) c.parts.push([d[a + 6 + v * 4], d[a + 7 + v * 4], d[a + 8 + v * 4], d[a + 9 + v * 4]]);
      this.o.onHole(c); return;
  }
};
P.sound = function () { var s = this.snd[this.voice]; if (this.o.onSound) this.o.onSound(this.voice, s[0], s[1], s[2]); };
P.send = function (t, a, b, c) { // input event; moves are merged
  if (t >= 3 && t <= 6) { this.px = a; this.py = b; if (this.watch) this.o.wire.show.moved(); }
  if (t === 1) this.held[a] = 1; else if (t === 2) delete this.held[a]; else if (t === 4) this.held[-1 - (c & 7)] = 1; else if (t === 5) delete this.held[-1 - (c & 7)]; else if (t === 12) { if (a & 256) this.held[-10 - (a & 3)] = 1; else delete this.held[-10 - (a & 3)]; }
  if ((t === 3 || t === 4) && a !== -32768) this.at = [a, b];
  var l = this.input.length ? this.input[this.input.length - 1] : null;
  if (t === 3 && l && l[0] === 3 && l[3] === c) { l[1] = a; l[2] = b; } else if (t === 12 && l && l[0] === 12 && l[1] === a && !((l[2] ^ b) & 0x1ffff)) { l[2] = b; l[3] = c; } // the same buttons: only the sticks moved
  else this.input.push([t, a | 0, b | 0, c | 0]);
  this.cpu.pending |= 2;
};
P.block = function (v) { var a = (v - B) >> 2; return new Uint8Array(this.bytes(this.cpu.M32[a], this.cpu.M32[a + 1])); }; // a copy of what {ptr, len} at v names
// A file from outside: name in UTF-8 ("folder/a.txt"; a folder ends with /), data or null if it could not be
// read, the place where it was dropped or -1, -1.
P.give = function (name, data, x, y, link) { this.hatch.push({ name: name, data: data, link: link === true }); this.send(9, x, y, 0); }; // -2, -2: for the desktop; link: it was kept in a visit
// The file in the page's address, and the address for links (host/link.js, lib/link.tlw).
P.linkWhat = function () { // the bytes that port 0xA1 chose: 0 the file, 1 its name, 2 the address
  var l = this.o.link, f = l && l.file, k = this.linkPart;
  if (k === 2) return new TextEncoder().encode(l && l.base || require('./link.js').HOME);
  return !f || f.state !== 1 ? new Uint8Array(0) : k === 1 ? new TextEncoder().encode(f.name) : f.data;
};
P.linkIn = function (p) {
  var l = this.o.link;
  if (p === 0xa0) return l && l.file ? l.file.state : this.hatch.length && this.hatch[0].link ? 9 : 0;
  return p === 0xa1 ? this.linkWhat().length : l && l.ask ? 1 : 0;
};
P.linkOut = function (p, v) {
  var a = (v - B) >> 2, d = this.cpu.M32, b;
  if (p === 0xa1) this.linkPart = v;
  else if (p === 0xa3) { if (this.o.link && this.o.link.ask) this.o.link.ask(v); }
  else { b = this.linkWhat(); if (d[a + 1] >= 0 && d[a + 2] >= 0) this.put(d[a], b.subarray(d[a + 1], d[a + 1] + d[a + 2])); }
};
// The other Lantern (host/wire.js, lib/wire.tlw).
P.wireIn = function (p) {
  var w = this.o.wire, m;
  if (p === 0xb6) { m = this.wireNews.shift() || 0; if (!this.wireNews.length) this.cpu.pending &= ~16; return m; }
  if (!w) return p === 0xb7 ? -1 : p === 0xb5 ? this.wireGot : 0;
  switch (p) {
    case 0xb0: return w.state();
    case 0xb1: return w.why();
    case 0xb2: return w.flags();
    case 0xb3: return w.rtt();
    case 0xb4: return w.text().length;
    case 0xb5: return this.wireGot;
    case 0xb7: return w.next(this.wireAt);
  }
  return w.peer(this.wireAt);
};
P.wireOut = function (p, v) {
  var w = this.o.wire, a = (v - B) >> 2, d = this.cpu.M32, b; if (!w) { this.wireGot = -6; if (p === 0xb9) this.wires[v & 63] = ''; return; }
  if (p === 0xb0) { if (!(v < 4 && this.helped())) w.act(v); }
  else if (p === 0xb1) this.wireGot = this.helped() ? -6 : w.take(new TextDecoder().decode(this.block(v)));
  else if (p === 0xb4) { b = new TextEncoder().encode(w.text()); if (d[a + 1] >= 0 && d[a + 2] >= 0) this.put(d[a], b.subarray(d[a + 1], d[a + 1] + d[a + 2])); }
  else if (p === 0xb5) this.wireGot = w.open(String.fromCharCode.apply(null, this.block(v).subarray(0, 40)), d[a + 2]);
  else if (p === 0xb6) this.wireAt = w.pages && w.pages(v & 63) ? 63 : v & 63;
  else if (p === 0xb7) { this.wireGot = -1; if (w.next(this.wireAt) >= 0 && w.next(this.wireAt) <= d[a + 1]) { b = w.recv(this.wireAt); this.put(d[a], b); this.wireGot = b.length; } }
  else if (p === 0xb8) this.wireGot = w.send(this.wireAt, this.block(v));
  else if (p === 0xba) { b = w.who(d[a]); d[a + 1] = b[0]; d[a + 2] = b[1]; d[a + 3] = b[2]; d[a + 4] = b[3]; d[a + 5] = b[4]; }
  else w.close(v & 63);
};
// Voices (host/voice.js): 0xC8 {what, value}: VoiceDo; 0xC9 {who, -1 oneself, room for four numbers}; 0xCA {ptr, len, who}: what that person is called, for the signs of the page.
P.callOut = function (p, v) {
  var w = this.o.wire, k = w && w.voice, a = (v - B) >> 2, d = this.cpu.M32, x = d[a], y = d[a + 1], b; this.called = -12; if (!w) return;
  if (p === 0xca) { w.call(d[a + 2], new TextDecoder().decode(this.block(v).subarray(0, 100))); this.called = 0; return; }
  if (p === 0xc9) { b = k ? x < 0 ? k.me() : k.who(x) : [0, 0, 100, 1]; for (v = 0; v < 4; v++) d[a + 1 + v] = b[v] | 0; this.called = 0; return; }
  if (p > 0xca) { this.screenOut(p, a); return; }
  if (!k) return;
  if (x === 0) k.leave(); else if (x === 1 || x === 2) { if (!k.join(x === 1)) return; } else if (x === 3 || x === 4) { if (!k.mute(x === 3)) return; } else if (x === 5) k.volume(y & 255, y >> 8); else return;
  this.called = 0;
};
// Screens (host/show.js): 0xCB {what, a, and for Hand kind, three numbers}: ScreenDo; 0xCC {who, where to or 0, how many points there, tw, th, sx, sy, sw, sh, all, room for ten numbers}.
P.screenOut = function (p, a) {
  var s = this.o.wire.show, d = this.cpu.M32, x = d[a], y = d[a + 1], b, i, r = -12; if (!s) { if (p === 0xcc) for (i = 0; i < 10; i++) d[a + 10 + i] = 0; return; }
  if (p === 0xcc) {
    b = y ? this.bytes(y & ~3, d[a + 2] * 4) : null; if (b && d[a + 2] > 0 && b.length === d[a + 2] * 4) b = new Int32Array(b.buffer, b.byteOffset, d[a + 2]); else b = null;
    b = s.sight(x, b, d[a + 3], d[a + 4], d[a + 5], d[a + 6], d[a + 7], d[a + 8], d[a + 9] !== 0); for (i = 0; i < 10; i++) d[a + 10 + i] = b[i]; r = 0;
  } else if (x === 0) { s.stop(); r = 0; } else if (x === 1) { r = s.show(y); if (r === -1) r = -12; else if (r < 0) r = -10; }
  else if (x === 2 || x === 3) r = s.look(y, x === 2) ? 0 : -10; else if (x === 4 || x === 5) r = s.ask(y, x === 4) ? 0 : -10; else if (x === 6) r = s.hand(y, d[a + 2], d[a + 3], d[a + 4], d[a + 5]) ? 0 : -12;
  this.called = r;
};
// The Store (host/store.js): 0xD0 {what, ptr, len of a name}: asks; 0xD1 {ptr, position, len}: a part of what came; 0xD3 {ptr, len of a name, ptr, len}: a package to try in a machine of its own.
P.storeOut = function (p, v) {
  var s = this.o.store, a = (v - B) >> 2, d = this.cpu.M32; this.shopped = 0; if (!s || this.helped()) return;
  if (p === 0xd1) { if (d[a + 1] >= 0 && d[a + 2] >= 0) this.put(d[a], s.part(d[a + 1], Math.min(d[a + 2], 1 << 24))); return; }
  if (p === 0xd0) this.shopped = s.ask(d[a], new TextDecoder().decode(this.bytes(d[a + 1], Math.min(d[a + 2], 40)))) ? 1 : 0;
  else this.shopped = s.test(new TextDecoder().decode(this.bytes(d[a], Math.min(d[a + 1], 60))), new Uint8Array(this.bytes(d[a + 2], d[a + 3]))) ? 1 : 0;
};
P.setClip = function (bytes) { this.clip = bytes; this.send(7, 0, 0, 0); };
P.resize = function (w, h) { this.width = w; this.height = h; this.send(8, w, h, 0); };
// Runs for about `ms`; returns how long the machine can be left alone (0 = call again soon,
// -1 = until input), or null when it stopped.
P.run = function (ms) {
  var start = this.o.now(), now = start, before, r;
  while (this.on) {
    if (this.timer >= 0 && now - this.t0 >= this.timer) { this.timer = -1; this.cpu.pending |= 1; }
    before = now;
    r = this.cpu.run(this.budget);
    now = this.o.now();
    if (r === 'halt') { this.on = false; if (this.o.onHalt) this.o.onHalt(this.cpu.halted); return null; }
    if (r === 'idle') return this.timer < 0 ? -1 : Math.max(0, this.timer - (now - this.t0));
    if (r === 'budget') { // aim for slices of 1-2 ms so timers stay punctual
      if (now - before > 2.5 && this.budget > 2000) this.budget = this.budget >> 1;
      else if (now - before < 0.8 && this.budget < 4000000) this.budget = this.budget * 2;
    }
    if (now - start >= ms) return 0;
  }
  return null;
};
// ---- frozen and thawed (host/freeze.js) ----
// Goes on until the kernel is in the middle of nothing: a program runs, or all of them wait. false: it doesn't come to that.
P.settle = function (ms) {
  var end = this.o.now() + (ms || 500);
  while (this.on && !this.cpu.waiting && !(this.cpu.M32[(isa.ST.SREG >> 2) + isa.SR.STATUS] & 2)) { if (this.o.now() > end || this.cpu.run(200) === 'halt') return false; }
  return this.on;
};
P.freeze = function (light) { return this.settle() ? freeze.take(this, light) : null; };      // all of it, as an object for freeze.pack or thaw; the machine itself goes on. light: without the user's disk, which thaw then takes from opts
// A new machine that goes on where that one stood. opts as for Machine; kernel, system, ram and user come from what was frozen.
function thaw(opts, shot) {
  var o = {}, k, m, w = opts.width, h = opts.height; for (k in opts) o[k] = opts[k];
  o.kernel = { code: new Int32Array(0), data: new Uint8Array(0), bss: 0, entry: 0 }; o.system = shot.system; o.ram = shot.ram; o.width = shot.state.width; o.height = shot.state.height; if (!shot.light) o.user = freeze.disk(shot, Store);
  m = new Machine(o); freeze.into(m, shot); m.moved(1, w, h);
  return m;
}
// The kernel is told that the world around it is another one: 1 thawed, 2 turned back.
P.moved = function (what, w, h) {
  if (this.o.onFrameBuffer && this.fb) this.o.onFrameBuffer.call(this, this.fb, this.width, this.height);
  this.send(13, what, 0, 0); if (what === 1 || w !== this.width || h !== this.height) this.resize(w, h);
};
module.exports = { thaw: thaw, Machine: Machine, Store: Store, CODE: CODE, DATA: DATA };
