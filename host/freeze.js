'use strict';
// A whole computer, frozen: memory, processor, the user's disk, a picture of the screen. take() lifts it out of a running machine
// (host/machine.js, freeze), into() puts it into a new one (thaw), which then goes on as if nothing had happened: open windows,
// half-written text, a running game. pack() makes one file of it, look() and unpack() read such a file. The two machines may use different engines.
// What can't travel is cut off cleanly by thaw: lines to the network and to other people, sound that was still to be played, files on their way.
//
// The file: MAGIC (8 bytes), then twice a number of 32 bits: VERSION | NEEDS << 16, and the check sum of the rest of the head; the head: time of
// freezing (seconds), ram, width, height, build time and check sum of the system disk, its size, size of the user's disk in sectors, then for each of the
// parts of PARTS size unpacked, size packed (0 and not 0: it was left out), check sum packed. Then the packed parts, raw deflate, nothing between or behind them.
// Such a file comes from anybody. Everything is checked before it is used, and what it holds runs in a visit only (host/carry.js).
// Runs in browsers, in Node and in Moth: old-fashioned JavaScript only.
var link = require('./link.js'), inflate = require('./inflate.js').inflate, isa = require('./isa.js');
var MAGIC = [0x4C, 0x41, 0x4E, 0x54, 0x0D, 0x0A, 0x1A, 0x46], VERSION = 1, NEEDS = 1;      // NEEDS: what the devices of a machine have to know. Whoever adds a port that the kernel can't do without counts it up
var PARTS = ['picture', 'state', 'pages', 'memory', 'chunks', 'disk', 'system'], HEAD = 16 + 32 + PARTS.length * 12;
var PAGE = 4096, CHUNK = 65536, RAM = 268435456, SECTORS = 131072, SYSTEM = 67108864, SIDE = 480;      // the most there can be
var WHY = { NONE: 1, CUT: 2, DAMAGED: 3, NEWER: 4, SYSTEM: 5, ROOM: 6 };      // not such a file; not whole; changed on the way; from a newer Lantern; it needs a system disk that isn't here; no memory

// ---- out of a machine and into one ---------------------------------------------------------------------------------------
// The pages that nobody uses, one byte each. The kernel tells where it keeps its lists (port 0xC2): address, pages, where the lengths and
// where the owners of the runs are. What it throws away keeps its old contents until somebody else gets it: that is nobody's business, and no use.
function unused(m) {
  var M = m.cpu.M32, ram = m.cpu.ram, out = new Uint8Array(ram / PAGE), k, a, base, n, len, own, i, l;
  for (k = 0; k < m.pools.length; k++) {
    a = (m.pools[k] - isa.BASE) >>> 0; if (a % 4 || a + 16 > ram) continue;
    base = (M[a >> 2] - isa.BASE) >>> 0; n = M[(a >> 2) + 1]; len = (M[(a >> 2) + 2] - isa.BASE) >>> 0; own = (M[(a >> 2) + 3] - isa.BASE) >>> 0;
    if (base % PAGE || n < 0 || n > ram / PAGE || base + n * PAGE > ram || len % 4 || own % 4 || len + n * 4 > ram || own + n * 4 > ram) continue;
    for (i = 0; i < n; i += l) { l = M[(len >> 2) + i]; if (l <= 0 || i + l > n) break; if (M[(own >> 2) + i] === -1) out.fill(1, base / PAGE + i, base / PAGE + i + l); }
  }
  return out;
}
function empty(M, p) { var i = p * (PAGE >> 2), e = i + (PAGE >> 2); for (; i < e; i += 4) if ((M[i] | M[i + 1] | M[i + 2] | M[i + 3]) !== 0) return false; return true; }
// What isn't memory. Only at a quiet moment (Machine.settle): then the kernel has nothing half done with a device.
function state(m) {
  var w = m.o.wire, s = { pc: m.cpu.pc, waiting: m.cpu.waiting, time: m.time(), timer: m.timer, width: m.width, height: m.height, fb: m.fb, x: m.at[0], y: m.at[1], keys: [], pools: m.pools.slice(), lines: 0, streams: [], names: [] }, i;
  for (i in m.held) s.keys.push(+i);
  for (i = 0; i < 16; i++) if (m.conns[i]) s.lines |= 1 << i;
  for (i = 0; i < 16; i++) s.streams.push([m.pcm.s[i].rate, m.pcm.s[i].kind, m.pcm.s[i].vol, m.pcm.s[i].pan]);
  if (w) for (i = 0; i < 40; i++) s.names.push(w.name(i) || ''); else s.names = m.wires;
  return s;
}
function take(m, light) {
  var M = m.cpu.M32, U = m.cpu.U8, free = unused(m), list = [], i, out, ch = m.o.user.chunks, c = [], d;
  for (i = 0; i < free.length; i++) if (!free[i] && !empty(M, i)) list.push(i);
  out = new Uint8Array(list.length * PAGE); for (i = 0; i < list.length; i++) out.set(U.subarray(list[i] * PAGE, (list[i] + 1) * PAGE), i * PAGE);
  if (!light) for (i = 0; i < ch.length; i++) if (ch[i]) c.push(i);
  d = new Uint8Array(c.length * CHUNK); for (i = 0; i < c.length; i++) d.set(ch[c[i]], i * CHUNK);
  return { light: light === true, when: Math.floor(Date.now() / 1000), ram: m.cpu.ram, state: state(m), pages: list, memory: out, sectors: m.o.user.sectors, chunks: c, disk: d, system: m.o.system, picture: picture(m, 320, 240) };
}
// The user's disk as it was, for a new machine.
function disk(shot, Store) { var s = new Store(shot.sectors), i; for (i = 0; i < shot.chunks.length; i++) s.chunks[shot.chunks[i]] = shot.disk.slice(i * CHUNK, (i + 1) * CHUNK); return s; }
// m: a machine that was made for this, its memory is empty.
function into(m, shot) {
  var U = m.cpu.U8, i; if (m.cpu.ram !== shot.ram) throw new Error('not the same memory');
  for (i = 0; i < shot.pages.length; i++) U.set(shot.memory.subarray(i * PAGE, (i + 1) * PAGE), shot.pages[i] * PAGE);
  back(m, shot.state);
}
// The rest of it, also for a machine that is turned back (host/rewind.js): the devices, and what the kernel has to hear.
function back(m, s) {
  var c = m.cpu, w = m.o.wire, i, k, t;
  c.pc = s.pc; c.waiting = s.waiting; c.pending = 0; c.halted = null; c.stop = false; m.on = true;
  m.t0 = m.o.now() - s.time; m.timer = s.timer; m.fb = s.fb; m.width = s.width; m.height = s.height; m.pools = s.pools.slice(); m.held = {}; m.at = [s.x, s.y];
  m.input = []; m.cur = null; m.hatch = []; m.coming = 0; m.parcel = null; m.name = null; m.line = '';
  for (i = 0; i < 4; i++) { m.voice = i; if (m.snd[i][1]) { m.snd[i][1] = 0; m.sound(); } }
  m.pcm.reset(); for (i = 0; i < 16; i++) { t = s.streams[i]; m.pcm.open(i, t[0], t[1]); m.pcm.level(i, t[2], t[3]); }
  // The lines to the network are cut: whoever has one is told, and finds it broken.
  for (i = 0; i < 16; i++) { if (m.conns[i]) m.conns[i].close(); m.conns[i] = s.lines >> i & 1 ? CUT : null; }
  m.news = s.lines; if (s.lines) c.pending |= 8;
  // So are those to other people: over there every program hears that ours has gone. If they are still joined, it can begin anew.
  m.wireNews = []; m.wires = s.names;
  if (w) { w.closeAll(); for (i = 0; i < 40; i++) if (s.names[i]) w.reopen(i, s.names[i]); }
  m.wireNews.push(1); c.pending |= 16;
  // Keys and buttons that were down then are up now.
  for (k = 0; k < s.keys.length; k++) {
    i = s.keys[k]; if (i <= -10) m.send(12, -10 - i, 0, 0); else if (i < 0) m.send(5, s.x, s.y, -1 - i); else if (i !== 268) m.send(2, i, 0, 0);      // Meta alone would open the launcher
  }
  m.send(3, -32768, -32768, 0);
}
var CUT = { status: function () { return 4; }, waiting: function () { return 0; }, send: function () { return 0; }, recv: function () { return new Uint8Array(0); }, close: function () { } };

// A small picture of the screen: {w, h, rgb}, at most w x h.
function picture(m, w, h) {
  var a = (m.fb - isa.BASE) >>> 0, W = m.width, H = m.height, k = Math.max(W / w, H / h, 1), M = m.cpu.M32, x, y, i = 0, p, r, g, b, n, u, v, sx, sy, ex, ey, step, out;
  if (!m.fb || a % 4 || a + W * H * 4 > m.cpu.ram) return { w: 1, h: 1, rgb: new Uint8Array(3) };
  w = Math.max(1, Math.floor(W / k)); h = Math.max(1, Math.floor(H / k)); out = new Uint8Array(w * h * 3); a = a >> 2; step = Math.max(1, Math.floor(k / 2));
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    r = g = b = n = 0; sx = Math.floor(x * k); sy = Math.floor(y * k); ex = Math.min(W, Math.max(sx + 1, Math.floor((x + 1) * k))); ey = Math.min(H, Math.max(sy + 1, Math.floor((y + 1) * k)));
    for (v = sy; v < ey; v += step) for (u = sx; u < ex; u += step) { p = M[a + v * W + u]; r += p & 255; g += p >> 8 & 255; b += p >> 16 & 255; n++; }
    out[i++] = r / n; out[i++] = g / n; out[i++] = b / n;
  }
  return { w: w, h: h, rgb: out };
}

// ---- numbers and texts of the state ----------------------------------------------------------------------------------------
function writer() {
  var b = [];
  return { b: b, u8: function (v) { b.push(v & 255); }, i32: function (v) { b.push(v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24); }, f64: function (v) { var x = new Uint8Array(8), i; new DataView(x.buffer).setFloat64(0, v, true); for (i = 0; i < 8; i++) b.push(x[i]); } };
}
function reader(d) {
  var v = new DataView(d.buffer, d.byteOffset, d.length), at = 0, r = { bad: false };
  function room(n) { if (at + n > d.length) { r.bad = true; at = d.length; return false; } at += n; return true; }
  r.u8 = function () { return room(1) ? d[at - 1] : 0; }; r.i32 = function () { return room(4) ? v.getInt32(at - 4, true) : 0; }; r.f64 = function () { return room(8) ? v.getFloat64(at - 8, true) : 0; };
  r.end = function () { return !r.bad && at === d.length; };
  return r;
}
function writeState(s) {
  var o = writer(), i, k, c = {};
  o.i32(s.pc); o.u8(s.waiting ? 1 : 0); o.f64(s.time); o.f64(s.timer); o.i32(s.fb); o.i32(s.x); o.i32(s.y); o.i32(s.lines);
  o.u8(s.pools.length); for (i = 0; i < s.pools.length; i++) o.i32(s.pools[i]);
  o.u8(s.keys.length); for (i = 0; i < s.keys.length; i++) o.i32(s.keys[i]);
  for (i = 0; i < 16; i++) { o.i32(s.streams[i][0]); for (k = 1; k < 4; k++) o.u8(s.streams[i][k]); }
  for (i = 0; i < 40; i++) { c = s.names[i] || ''; o.u8(c.length); for (k = 0; k < c.length; k++) o.u8(c.charCodeAt(k)); }
  return new Uint8Array(o.b);
}
function readState(d, head) { // or null
  var o = reader(d), s = { width: head.width, height: head.height, pools: [], keys: [], streams: [], names: [] }, i, k, n, t;
  s.pc = o.i32(); s.waiting = o.u8() === 1; s.time = o.f64(); s.timer = o.f64(); s.fb = o.i32(); s.x = o.i32() << 16 >> 16; s.y = o.i32() << 16 >> 16; s.lines = o.i32() & 65535;
  if (!(s.time >= 0 && s.time < 4294967296) || !(s.timer >= -1 && s.timer < 8589934592)) return null;
  n = o.u8(); if (n > 4) return null; while (n--) s.pools.push(o.i32());
  n = o.u8(); if (n > 64) return null; while (n--) { i = o.i32(); if (i < -13 || i > 0x10FFFF) return null; s.keys.push(i); }
  for (i = 0; i < 16; i++) { t = [o.i32(), o.u8(), o.u8(), o.u8()]; if (t[0] < 1000 || t[0] > 96000 || t[1] > 2) return null; s.streams.push(t); }
  for (i = 0; i < 40; i++) { t = ''; n = o.u8(); if (n > 16) return null; for (k = 0; k < n; k++) t += String.fromCharCode(o.u8()); if (t && !/^[a-z0-9-]{1,16}$/.test(t)) return null; s.names.push(t); }
  t = (s.fb - isa.BASE) >>> 0; if (s.fb && (t % 4 || t + head.width * head.height * 4 > head.ram)) return null;
  return o.end() ? s : null;
}
function numbers(l) { var b = new Uint8Array(l.length * 4), v = new DataView(b.buffer), i; for (i = 0; i < l.length; i++) v.setInt32(i * 4, l[i], true); return b; }
function list(b, below) { // rising numbers, or null
  var v = new DataView(b.buffer, b.byteOffset, b.length), out = [], i, last = -1; if (b.length % 4) return null;
  for (i = 0; i < b.length; i += 4) { if (v.getInt32(i, true) <= last || v.getInt32(i, true) >= below) return null; out.push(last = v.getInt32(i, true)); }
  return out;
}

// ---- packing -----------------------------------------------------------------------------------------------------------------
// Raw deflate with what the browser has. Older ones, and Moth, have nothing: then with squeeze(), piece by piece so that the page stays alive.
function deflate(data, how, then) { // then(Uint8Array) or then(null)
  var C = how === 'own' ? null : typeof CompressionStream === 'function' ? CompressionStream : null, s, out = [], w, r, at = 0;
  if (C) { try { s = new C('deflate-raw'); } catch (e) { s = null; } }
  if (!s) { squeeze(data, then); return; }
  w = s.writable.getWriter(); r = s.readable.getReader();
  function no() { then(null); then = function () { }; }
  (function write() { if (at >= data.length) { w.close().then(null, no); return; } var p = data.subarray(at, at + 1048576); at += p.length; w.write(p).then(write, no); })();
  (function read() { r.read().then(function (x) { if (x.done) { then(join(out)); return; } out.push(x.value); read(); }).then(null, no); })();
}
function undeflate(data, size, how, then) { // then(null): it is damaged, or there is no room for it
  var D = how === 'own' ? null : typeof DecompressionStream === 'function' ? DecompressionStream : null, s, out, n = 0, w, r, at = 0, over = false;
  function end(v) { if (!over) { over = true; then(v); } }
  if (D) { try { s = new D('deflate-raw'); } catch (e) { s = null; } }
  try {
    if (!s) { out = inflate(data, size); setTimeout(function () { end(out); }, 0); return; }
    out = new Uint8Array(size);
  } catch (e) { setTimeout(function () { end(null); }, 0); return; }
  w = s.writable.getWriter(); r = s.readable.getReader();
  function no() { end(null); }
  (function write() { if (over) return; if (at >= data.length) { w.close().then(null, no); return; } var p = data.subarray(at, at + 1048576); at += p.length; w.write(p).then(write, no); })();
  (function read() { r.read().then(function (x) { if (x.done) { end(n === size ? out : null); return; } if (n + x.value.length > size) { end(null); r.cancel().then(null, no); return; } out.set(x.value, n); n += x.value.length; read(); }).then(null, no); })();
}
function join(l) { var n = 0, i, out; for (i = 0; i < l.length; i++) n += l[i].length; out = new Uint8Array(n); for (n = i = 0; i < l.length; i++) { out.set(l[i], n); n += l[i].length; } return out; }
// A plain packer: what was there before is looked for at one place only, the letters have the lengths that the format gives them.
function squeeze(data, then) {
  var LENS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var last = new Int32Array(65536), done = [], out = new Uint8Array(CHUNK), n = 0, hold = 0, have = 0, at = 0, size = data.length, i, code = new Int32Array(288), bits = new Uint8Array(288), lenOf = new Uint8Array(259);
  function turned(v, k) { var r = 0; while (k--) { r = r << 1 | v & 1; v >>= 1; } return r; }
  for (i = 0; i < 288; i++) { bits[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; code[i] = turned(i < 144 ? 48 + i : i < 256 ? 256 + i : i < 280 ? i - 256 : i - 88, bits[i]); }
  for (i = 3; i < 259; i++) lenOf[i] = i === 258 ? 28 : i > 226 ? 27 : lenOf[i - 1] + (LENS[lenOf[i - 1] + 1] === i ? 1 : 0);
  for (i = 0; i < 65536; i++) last[i] = -1;
  function put(v, k) { hold |= v << have; have += k; while (have >= 8) { out[n++] = hold & 255; hold >>>= 8; have -= 8; if (n === CHUNK) { done.push(out); out = new Uint8Array(CHUNK); n = 0; } } }
  put(1, 1); put(1, 2);
  (function some() {
    var end = Math.min(size, at + 2097152), h, p, k, most, l, d, e;
    while (at < end) {
      k = 0;
      if (at + 4 <= size) {
        h = Math.imul(data[at] | data[at + 1] << 8 | data[at + 2] << 16 | data[at + 3] << 24, 0x9E3779B1) >>> 16; p = last[h]; last[h] = at;
        if (p >= 0 && at - p <= 32768) { most = Math.min(258, size - at); while (k < most && data[p + k] === data[at + k]) k++; }
      }
      if (k < 4) { put(code[data[at]], bits[data[at]]); at++; continue; }
      l = lenOf[k]; put(code[257 + l], bits[257 + l]); e = l < 8 || l === 28 ? 0 : (l >> 2) - 1; if (e) put(k - LENS[l], e);
      d = 29; h = at - p; if (h < 2) d = 0; else { e = 31 - Math.clz32(h - 1); d = e < 1 ? 1 : e * 2 + (h - 1 >> e - 1 & 1); }
      put(turned(d, 5), 5); e = d < 4 ? 0 : (d >> 1) - 1; if (e) { put(h - DIST[d] & 255, Math.min(e, 8)); if (e > 8) put(h - DIST[d] >> 8, e - 8); }
      at += k;
    }
    if (at < size) { setTimeout(some, 0); return; }
    put(code[256], bits[256]); if (have) put(0, 8 - have);
    done.push(out.subarray(0, n)); then(join(done));
  })();
}

// ---- the file ------------------------------------------------------------------------------------------------------------------
// Which system disk it is: when it was built, and its check sum.
function made(system) { var at = 40; return system.length > at + 4 ? new DataView(system.buffer, system.byteOffset, system.length).getInt32(at, true) : 0; }
// how: {system: the packed system disk, or a function that gives it; true: it is packed here, nothing: it stays out; sum: its check sum, if known; own: true = without the
// browser's packer; tell(0 to 1)}. then([parts of the file]) or then(null). The first part is the head.
function pack(shot, how, then) {
  var head = writer(), raw = {}, done = [], k = 0, sum = how.sum !== undefined ? how.sum : link.crc32(shot.system) | 0, all = 0, been = 0, p = shot.picture;
  raw.picture = new Uint8Array(4 + p.rgb.length); raw.picture.set([p.w & 255, p.w >> 8, p.h & 255, p.h >> 8]); raw.picture.set(p.rgb, 4);
  raw.state = writeState(shot.state); raw.pages = numbers(shot.pages); raw.memory = shot.memory; raw.chunks = numbers(shot.chunks); raw.disk = shot.disk; raw.system = shot.system;
  for (k = 0; k < PARTS.length; k++) all += raw[PARTS[k]].length; k = 0;
  function next(b) {
    if (b === null) { then(null); return; }
    if (b) { done.push(b); been += raw[PARTS[k]].length; k++; }
    if (how.tell) how.tell(been / all);
    if (k === PARTS.length) { finish(); return; }
    if (PARTS[k] === 'system' && how.system !== true) { b = typeof how.system === 'function' ? how.system() : how.system; next(b || new Uint8Array(0)); return; }
    deflate(raw[PARTS[k]], how.own ? 'own' : '', next);
  }
  function finish() {
    var i, h, o; [shot.when, shot.ram, shot.state.width, shot.state.height, made(shot.system), sum, shot.system.length, shot.sectors].forEach(head.i32);
    for (i = 0; i < PARTS.length; i++) { head.i32(raw[PARTS[i]].length); head.i32(done[i].length); head.i32(link.crc32(done[i])); }
    h = new Uint8Array(head.b); o = writer(); o.i32(VERSION | NEEDS << 16); o.i32(link.crc32(h)); then([new Uint8Array(MAGIC.concat(o.b, head.b))].concat(done));
  }
  next();
}
function is(b) { for (var i = 0; i < 8; i++) if (b[i] !== MAGIC[i]) return false; return true; }
// What is this file? {why: WHY} if it is of no use, else {when, ram, width, height, made, sum, systemBytes, sectors, size, system: it brings its system disk, parts}. Unpacks nothing.
function look(b) {
  var v, h, i, at = HEAD, a, k, p;
  if (b.length < 8 || !is(b)) return { why: WHY.NONE };
  if (b.length < 16) return { why: WHY.CUT };
  v = new DataView(b.buffer, b.byteOffset, b.length); if ((v.getInt32(8, true) & 65535) !== VERSION) return { why: WHY.NEWER };
  if (b.length < HEAD) return { why: WHY.CUT };
  if (link.crc32(b.subarray(16, HEAD)) !== v.getUint32(12, true)) return { why: WHY.DAMAGED };
  if (v.getInt32(8, true) >>> 16 > NEEDS) return { why: WHY.NEWER };
  h = { why: 0, size: b.length, parts: {} }; ['when', 'ram', 'width', 'height', 'made', 'sum', 'systemBytes', 'sectors'].forEach(function (n, i) { h[n] = v.getInt32(16 + i * 4, true); });
  for (i = 0; i < PARTS.length; i++) {
    p = { raw: v.getInt32(48 + i * 12, true), size: v.getInt32(52 + i * 12, true), sum: v.getUint32(56 + i * 12, true), at: at };
    k = PARTS[i]; a = { picture: SIDE * SIDE * 3 + 4, state: 4096, pages: RAM / PAGE * 4, memory: h.ram, chunks: SECTORS / 32, disk: h.sectors * 512, system: SYSTEM }[k];
    if (p.raw < 0 || p.raw > a || p.size < 0 || p.size > 2147483647 - at || p.raw > p.size * 1100 && (k !== 'system' || p.size)) return { why: WHY.DAMAGED };      // nothing can be packed to less than 1/1032
    at += p.size; h.parts[k] = p;
  }
  h.system = h.parts.system.size > 0;
  if (h.ram < 16777216 || h.ram > RAM || h.ram % 1048576 || h.width < 1 || h.height < 1 || h.width > 16384 || h.height > 16384 || h.sectors < 0 || h.sectors > SECTORS || h.sectors % 128 || h.parts.system.raw !== h.systemBytes || h.parts.memory.raw !== h.parts.pages.raw * (PAGE / 4) || h.parts.disk.raw !== h.parts.chunks.raw * (CHUNK / 4)) return { why: WHY.DAMAGED };
  if (at > b.length) return { why: WHY.CUT };
  if (at < b.length) return { why: WHY.DAMAGED };
  return h;
}
function part(b, h, k, own, then) { // one part, unpacked, or null
  var p = h.parts[k], d = b.subarray(p.at, p.at + p.size);
  if (link.crc32(d) !== p.sum) { setTimeout(function () { then(null); }, 0); return; }
  undeflate(d, p.raw, own ? 'own' : '', then);
}
function shown(b, h, then) { // the picture alone: {w, h, rgb} or null
  part(b, h, 'picture', false, function (d) { var w, k; if (d && d.length > 4) { w = d[0] | d[1] << 8; k = d[2] | d[3] << 8; if (w > 0 && k > 0 && w <= SIDE && k <= SIDE && d.length === 4 + w * k * 3) { then({ w: w, h: k, rgb: d.subarray(4) }); return; } } then(null); });
}
// All of it. how: {system: our own system disk, sum: its check sum, own, tell}. then(shot) or then({why}).
function unpack(b, how, then) {
  var h = look(b), got = {}, k = 0, sum, all = 0, been = 0;
  if (h.why) { then({ why: h.why }); return; }
  sum = how.sum !== undefined ? how.sum : how.system ? link.crc32(how.system) | 0 : 0;
  function same() { return how.system && how.system.length === h.systemBytes && sum === h.sum; }
  if (!h.system && !same()) { then({ why: WHY.SYSTEM }); return; }
  for (k = 0; k < PARTS.length; k++) all += h.parts[PARTS[k]].raw; k = 0;
  (function next() {
    var n = PARTS[k];
    if (how.tell) how.tell(been / all);
    if (k === PARTS.length) { finish(); return; }
    if (n === 'system' && same()) { got.system = how.system; k++; next(); return; }
    part(b, h, n, how.own, function (d) { if (!d) { then({ why: WHY.DAMAGED }); return; } got[n] = d; been += d.length; k++; next(); });
  })();
  function finish() {
    var s = readState(got.state, h), p = list(got.pages, h.ram / PAGE), c = list(got.chunks, h.sectors / 128);
    if (!s || !p || !c || link.crc32(got.system) !== h.sum >>> 0 && !same()) { then({ why: WHY.DAMAGED }); return; }
    then({ why: 0, when: h.when, ram: h.ram, state: s, pages: p, memory: got.memory, sectors: h.sectors, chunks: c, disk: got.disk, system: got.system, foreign: !same(), picture: null });
  }
}
module.exports = { take: take, into: into, back: back, state: state, unused: unused, empty: empty, disk: disk, picture: picture, pack: pack, look: look, is: is, shown: shown, unpack: unpack, squeeze: squeeze, crc32: link.crc32, WHY: WHY, MAGIC: MAGIC, HEAD: HEAD, PAGE: PAGE, CHUNK: CHUNK, PARTS: PARTS, NEEDS: NEEDS, VERSION: VERSION };
