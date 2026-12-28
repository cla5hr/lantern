#!/usr/bin/env node
'use strict';
// Switches the chip on, in simulation: the whole computer of system.v with memory, card and screen (desk.v). It needs only Node.
//   node chip/boot.js [--ms 6000] [--shot F.png] [--beside] [--dark] [--mhz 40] [-e "code" | script.js]
//     --ms      milliseconds of the chip's own time; the desktop stands after about 5000, which takes some minutes to simulate
//     --shot    a picture of the pretended screen at the end
//     --beside  runs the reference (host/cpu.js) beside it and stops at the first difference
//     --dark    no screen: faster. Pictures then come from the memory from which the screen would read
//     --other   not our own simulator but the one of Yosys, made by chip/build.js: node chip/build.js desk --tools FOLDER
//   The script sees h: h.wait(ms) h.click(x, y) h.type('text\n') h.key('Enter') h.shot('F.png') h.until(function () { … }, ms) h.output
var fs = require('fs'), path = require('path'), C = require('./chip.js'), sim = require('./sim.js'), isa = require('../host/isa.js'), KEYS = require('../host/usermode.js').KEYS, make = require('./card.js').make;
var SHOWN = 496 * 65536, W = 640, H = 480;     // as in system.v

// A card: an image and what was written since
function Card(image) { this.image = image; this.fresh = new Map(); }
Card.prototype.read = function (n) { return this.fresh.get(n) || this.image.subarray(n * 512, n * 512 + 512); };
Card.prototype.write = function (n, d) { this.fresh.set(n, Uint8Array.from(d)); };

// opts: mhz, dark, hurry, beside, log(line), image {data} of the card
function Desk(opts) {
  this.o = opts; this.mhz = opts.mhz || 40; this.sim = opts.sim || sim.load(C.files(['system.v', 'screen.v', 'desk.v', 'board/sdram.v']), { top: 'desk', stop: 'stop', params: { MHZ: this.mhz }, keep: opts.keep || ['box.base0', 'box.base1', 'box.ms', 'box.us', 'box.fb'] });
  var s = this.sim, m = s.memory('chips.ram'); this.ram = 496 << 16; this.M32 = new Int32Array(m.buffer, m.byteOffset, m.length); this.U8 = new Uint8Array(m.buffer, m.byteOffset, m.length * 4);
  this.box = s.memory('sector'); this.card = new Card(opts.image.data); this.sectors = [0, 0];
  var r = s.memory('box.cpu.regs'), f = s.memory('box.cpu.fregs'); this.R = new Int32Array(r.buffer, r.byteOffset, r.length); this.F = new Float64Array(f.buffer, f.byteOffset, f.length);
  this.output = []; this.line = ''; this.ticks = 0; this.on = true; this.halted = null; this.t0 = Date.now();
  for (var i = 0; i < this.M32.length; i++) this.M32[i] = Math.imul(i, 0x9E3779B1);                                 // what is in a memory at power-on: anything
  s.set('screen_on', opts.dark ? 0 : 1); s.set('hurry', opts.hurry === false ? 0 : 1); s.set('unix', opts.unix || 1767261600); s.set('zone', 0); s.set('writing', 0);
  s.set('card_ok', 0); s.set('event_new', 0); s.set('reset', 1); s.run(3); s.set('reset', 0); s.run(0);
  if (opts.beside) this.follow();
}
var D = Desk.prototype;
D.follow = function () { // the reference: its devices are the diary of the chip, and a card of its own
  var self = this, card = new Card(this.o.image.data), base = [0, 0, 0], d = {}, B = isa.BASE;
  var beside = new C.Follow({ board: this, ram: this.ram, portOut: function (p, v) {
    var c = beside.cpu, i, at = (d[0x42] - B) >>> 0; d[p] = v; if (p === 0x47) base[d[0x40]] = v;
    if (p !== 0x44 || (v !== 1 && v !== 2)) return;
    for (i = 0; i < d[0x43]; i++) { var n = base[d[0x40]] + d[0x41] + i, u = c.U8.subarray(at + i * 512, at + i * 512 + 512); if (v === 1) u.set(card.read(n)); else card.write(n, u); }
  } });
  // The first program lies where the reference keeps its registers. So the reference begins together with the kernel, with the memory as it is then.
  var s = this.sim, pcs = s.memory('log_pc'), n = 0; s.set('writing', 1);
  for (;;) {
    this.ticks += s.run(1); this.serve(); n = s.get('entries');
    if (n && pcs[n - 1] >= isa.RAM_START) break; if (n > 3000) { s.set('rewind', 1); this.ticks += s.run(1); s.set('rewind', 0); }
  }
  var c = beside.cpu, i; c.reset(pcs[n - 1]); c.U8.set(this.U8.subarray(0, this.ram)); c.M32.fill(0, 0, 1024); for (i = 1; i < 32; i++) c.M32[i] = this.R[i]; for (i = 0; i < 16; i++) c.F64[16 + i] = this.F[i];
  beside.skip = n - 1; [0, 1].forEach(function (k) { base[k] = s.get('box.base' + k); }); this.beside = beside;
};
D.say = function (l) { this.output.push(l); if (this.o.log) this.o.log(l, this); };
D.now = function () { return this.sim.get('box.ms') + this.sim.get('box.us') % 1000 / 1000; };
// Runs until the chip's own clock says `ms`.
D.until_ms = function (ms) {
  var s = this.sim;
  while (this.on && s.get('box.ms') < ms) {
    this.ticks += s.run(20000, true); this.serve(); if (this.o.progress) this.o.progress(this);
  }
  if (this.beside) this.check();
  return this.on;
};
// Waits for a moment in which the processor sleeps, and compares the whole memory with that of the reference: how many words are the same, or false if it never sleeps.
D.compare = function () {
  var s = this.sim, a = this.beside.cpu.M32, b = this.M32, n = this.ram >> 2, i, t;
  for (t = 0; t < 4e6 && this.on; t++) {
    this.ticks += s.run(1); this.serve(); if (!s.get('asleep')) continue;
    for (i = 0; i < 100 && s.get('asleep'); i++) this.ticks += s.run(1); if (i < 100) continue;
    this.check(); for (i = 1024; i < n; i++) if (a[i] !== b[i]) throw this.beside.differ('memory at ' + isa.hex(i * 4 + isa.BASE) + ' is ' + isa.hex(a[i]) + ', in the chip ' + isa.hex(b[i]));
    return n - 1024;
  }
  return false;
};
D.check = function () { this.beside.check(); if (this.beside.touched) throw this.beside.differ('the system uses the page of the machine, or runs new instructions without fencei'); };
D.serve = function () { // somebody outside has to do something
  var s = this.sim, c, n;
  if (this.beside && s.get('entries') >= 4000) this.check();
  if (s.get('text_new')) { c = s.get('text'); if (c === 10) { this.say(Buffer.from(this.line, 'latin1').toString()); this.line = ''; } else this.line += String.fromCharCode(c); this.ticks += s.run(1); }
  if (s.get('card_wish')) {
    n = s.get('card_number'); this.sectors[s.get('card_write')]++; var u = new Uint8Array(this.box.buffer, this.box.byteOffset, 512);
    if (s.get('card_write')) this.card.write(n, u); else { u.fill(0); u.set(this.card.read(n)); }
    s.set('card_ok', 1); this.ticks += s.run(1); s.set('card_ok', 0); s.run(0);
  }
  if (s.get('halted')) { var w = s.get('halt_why'); this.halted = { cause: Number(w >> 96n), epc: Number(w >> 64n & 0xFFFFFFFFn), info: Number(w >> 32n & 0xFFFFFFFFn) }; this.on = false; this.say('HALTED: cause ' + this.halted.cause + ' at ' + isa.hex(this.halted.epc) + ', ' + isa.hex(this.halted.info)); }
  if (s.get('off')) { this.on = false; this.say('switched off, status ' + s.get('test_status')); }
};
D.wait = function (ms) { return this.until_ms(this.sim.get('box.ms') + ms); };
D.until = function (test, ms) { var end = this.sim.get('box.ms') + (ms || 10000); while (this.on && this.sim.get('box.ms') < end) { if (test()) return true; this.wait(20); } return test(); };
D.event = function (t, a, b, c) { var s = this.sim; s.set('event_type', t); s.set('event_a', a); s.set('event_b', b); s.set('event_c', c); s.set('event_new', 1); this.ticks += s.run(1); s.set('event_new', 0); s.run(0); this.serve(); };
D.move = function (x, y, held) { this.event(3, x, y, held | 0); return this.wait(30); };
D.click = function (x, y, b) { this.event(3, x, y, 0); this.event(4, x, y, b | 0); this.wait(40); this.event(5, x, y, b | 0); return this.wait(40); };
D.double = function (x, y) { this.click(x, y); return this.click(x, y); };
D.key = function (k, mods) { var code = KEYS[k] || k.toLowerCase().codePointAt(0), ch = KEYS[k] ? 0 : k.codePointAt(0); mods = mods | 0; this.event(1, code, mods & 6 ? 0 : ch, mods); this.wait(20); this.event(2, code, 0, mods); return this.wait(20); };
D.type = function (s) { for (var c of s) { if (c === '\n') this.key('Enter'); else this.key(c, /[A-Z]/.test(c) ? 1 : 0); } return this.on; };
D.picture = function () { // what the screen shows, 4 bytes per point
  if (!this.o.dark) { var g = this.sim.memory('glass'); return Uint8Array.from(new Uint8Array(g.buffer, g.byteOffset, W * H * 4)); }
  var p = new Uint16Array(this.U8.buffer, this.U8.byteOffset + SHOWN, W * H), out = new Uint8Array(W * H * 4), i, v;
  for (i = 0; i < p.length; i++) { v = p[i]; out[i * 4] = v >> 11 << 3 | v >> 13; out[i * 4 + 1] = v >> 5 << 2 & 255 | v >> 9 & 3; out[i * 4 + 2] = v << 3 & 255 | v >> 2 & 7; out[i * 4 + 3] = 255; }
  return out;
};
D.shot = function (file) { fs.writeFileSync(file, require('../host/png.js').png(this.picture(), W, H)); };
module.exports = { Desk: Desk, Card: Card };

if (require.main === module) {
  var args = process.argv.slice(2), o = { mhz: 40 }, ms = 6000, shot = null, script = null;
  while (args.length) {
    var a = args.shift();
    if (a === '--ms') ms = +args.shift(); else if (a === '--shot') shot = args.shift(); else if (a === '--beside') o.beside = true; else if (a === '--dark') o.dark = true; else if (a === '--mhz') o.mhz = +args.shift();
    else if (a === '--other') o.other = true; else if (a === '-e') script = args.shift(); else script = fs.readFileSync(a, 'utf8');
  }
  require('../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
    if (err) { console.error(err.message); process.exit(1); }
    var said = 0; o.image = make(img);
    function line(h, l) { console.log(((Date.now() - h.t0) / 1000).toFixed(1).padStart(6) + ' s | chip ' + h.now().toFixed(1).padStart(7) + ' ms ' + (h.ticks / 1e6).toFixed(1).padStart(6) + ' M ticks ' + (h.sim.get('finished') / 1e6).toFixed(1).padStart(5) + ' M instructions | ' + l); }
    o.log = function (l, h) { line(h, l); }; o.progress = function (h) { if (h.ticks > said + 1e7) { said = h.ticks; line(h, '…'); } };
    if (o.other) o.sim = new (require('./build.js').Other)(path.join(__dirname, '../build/chip/desk.wasm'), { stop: 'stop' });
    var h = new Desk(o);
    var equal = 0;
    try { if (script) new Function('h', 'require', script)(h, require); else h.until_ms(ms); if (h.beside) equal = h.compare(); } catch (e) { console.log(e.differs ? e.message : e.stack); process.exitCode = 1; }
    if (shot) h.shot(shot);
    var s = h.sim, f = s.get('finished'), wrong = [];
    if (s.get('broken')) wrong.push(s.get('broken') + ' times the rules of the way to the memory were broken'); if (s.get('rudeness')) wrong.push(s.get('rudeness') + ' times those of the memory chip'); if (s.get('wrong')) wrong.push(s.get('wrong') + ' pictures were not whole');
    line(h, 'end; ' + h.sectors[0] + ' sectors read, ' + h.sectors[1] + ' written, ' + (h.ticks / f).toFixed(2) + ' ticks per instruction, memory busy ' + (100 * s.get('mem_ticks') / h.ticks).toFixed(0) + ' %, ' + s.get('pictures') + ' pictures on the screen');
    if (wrong.length) { console.log('WRONG: ' + wrong.join(', ')); process.exitCode = 1; }
    if (h.beside) console.log('beside the reference: ' + h.beside.count + ' instructions, ' + h.beside.traps + ' traps and ' + h.beside.irqs + ' interrupts identical' + (equal ? ', and all ' + equal + ' words of the memory' : equal === false ? '; the memory was not compared: it never sleeps' : ''));
    if (h.halted) process.exitCode = 1;
  });
}
