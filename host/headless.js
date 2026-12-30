'use strict';
// Runs the whole machine in Node with a virtual clock: when the machine is idle, time jumps
// to its next deadline, so scripted sessions finish quickly. Used by tools/boot.js and tests.
//   var h = new Headless(image, {interp, width, height, user, net, log, unix})
//   {thaw: what machine.freeze() or freeze.unpack() gave}: goes on with that one
//   h.wait(ms); h.click(x, y); h.type('text'); h.key('Enter', mods); h.shot('file.png'); h.output
var fs = require('fs'), path = require('path');
var Machine = require('./machine.js').Machine, Store = require('./machine.js').Store, Cpu = require('./cpu.js').Cpu, Symbols = require('./trace.js').Symbols, KEYS = require('./usermode.js').KEYS;
function Headless(img, opts) {
  var self = this; opts = opts || {}; this.opts = opts;
  var k = img.kernel, code = new Int32Array(k.bin.buffer.slice(k.bin.byteOffset, k.bin.byteOffset + k.codeBytes));
  this.skip = 0; this.output = []; this.symbols = {}; this.presented = 0; this.sounds = []; this.halted = null; this.power = null; this.cursor = 0; this.clip = null;
  this.user = opts.user || new Store(131072); this.hole = null; // where a page of the browser outside would show, with opts.outside = the names of such pages
  function now() { return performance.now() + self.skip; }
  this.now = now; this.samples = new (require('./samples.js').Samples)(now); this.samples.tape = [];      // h.samples.tape: every block of samples a program played
  var o = {
    Cpu: opts.check ? require('./check.js').checkedCpu() : Cpu, Jit: opts.interp || opts.check ? null : require('./jit.js').Jit, ram: opts.ram || 268435456, kernel: { code: code, data: k.bin.subarray(k.codeBytes), bss: k.bss, entry: k.entry }, system: img.system, user: this.user,
    width: opts.width || 1024, height: opts.height || 700, now: now, net: opts.net || null, unix: opts.unix, zone: opts.zone, samples: this.samples,
    outside: opts.outside || null, link: opts.link || null, wire: opts.wire || null, store: opts.store || null, carry: opts.carry || null, onCarry: opts.onCarry || null, onHole: function (h) { self.hole = h; },
    onPresent: function (x, y, w, h) { self.presented += w * h; }, onCursor: function (n) { self.cursor = n; }, onSound: function (v, w, a, f) { self.sounds.push([v, w, a, f]); }, onClip: function (b) { self.clip = Buffer.from(b).toString(); },
    onPower: function (m, s) { self.power = [m, s]; }, onConsole: function (l) { self.console(Buffer.from(l, 'latin1').toString()); },
    onHalt: function (t) { self.halted = t; var s = self.sym('kernel', 0x11000); self.console('MACHINE HALTED: cause ' + t.cause + ' info 0x' + (t.info >>> 0).toString(16) + '/' + t.info2); if (s) s.unwind(self.m.cpu, t.epc).forEach(function (l) { self.console('    at ' + l); }); }
  };
  this.m = opts.thaw ? require('./machine.js').thaw(o, opts.thaw) : new Machine(o); if (opts.thaw) this.user = this.m.o.user;
  if (opts.check) this.m.cpu.shadow = new (require('./check.js').Shadow)(this.m.cpu, function (msg, pc) {
    if (self.halted) return; self.halted = { cause: 0 }; self.console('MEMORY CHECK: ' + msg); self.traceAt(pc); self.m.on = false; self.m.cpu.stop = true;
  });
}
var H = Headless.prototype;
H.traceAt = function (pc) { // stack of whatever program (or the kernel) contains pc
  var best = this.sym('kernel', 0x11000), self = this;
  for (var id in this.symbols) { var s = this.symbols[id]; if (s[1] <= pc) { var t = this.sym(s[0], s[1]); if (t && pc < t.end) { best = t; this.console('  in ' + s[0]); } } }
  if (best) best.unwind(this.m.cpu, pc).forEach(function (l) { self.console('    at ' + l); });
};
H.sym = function (name, base) { // symbols from build/obj
  try { var j = JSON.parse(fs.readFileSync(path.join(__dirname, '../build/obj', name + '.json'), 'utf8')); return new Symbols({ syms: j.syms, code: { length: j.size[0] / 4 } }, base); } catch (e) { return null; }
};
H.console = function (l) {
  var m = /^start (\d+) \/sys\/(\S+) code (\w+)/.exec(l), self = this;
  if (m) { this.symbols[m[1]] = [m[2].replace(/[\/.]/g, '_'), parseInt(m[3], 16)]; if (!this.opts.verbose) return; }
  this.output.push(l); if (this.opts.log) this.opts.log(l);
  m = /^crash (\d+) .* pc (\w+) ra (\w+) sp (\w+)$/.exec(l);
  if (m && this.symbols[m[1]]) {
    var s = this.sym(this.symbols[m[1]][0], this.symbols[m[1]][1]); if (!s) return;
    var M = this.m.cpu.M32, keep = [M[30], M[31]]; M[30] = parseInt(m[4], 16) | 0; M[31] = parseInt(m[3], 16) | 0;
    s.unwind(this.m.cpu, parseInt(m[2], 16), 20).forEach(function (x) { x = '    at ' + x; self.output.push(x); if (self.opts.log) self.opts.log(x); });
    M[30] = keep[0]; M[31] = keep[1];
  }
};
// Lets the machine run for `ms` of its own time.
H.wait = function (ms) {
  var end = this.now() + ms, limit = Date.now() + (this.opts.limit || 60000) * (+process.env.LANTERN_PATIENCE || 1);
  while (this.m.on && this.now() < end) {
    var r = this.m.run(Math.min(20, end - this.now()));
    if (r === null) return false;
    if (r !== 0) { var left = end - this.now(); this.skip += Math.max(0, r < 0 ? left : Math.min(r, left)) + 0.01; }
    if (Date.now() > limit) throw new Error('headless run takes too long');
  }
  return this.m.on;
};
H.until = function (test, ms) { var end = this.now() + (ms || 10000); while (this.now() < end) { if (test()) return true; if (!this.wait(20)) return false; } return test(); };
H.move = function (x, y, held) { this.m.send(3, x, y, held | 0); return this.wait(20); };
H.down = function (x, y, b, mods) { this.m.send(3, x, y, 0); this.m.send(4, x, y, (b | 0) | (mods | 0) << 8); return this.wait(20); };
H.up = function (x, y, b, mods) { this.m.send(5, x, y, (b | 0) | (mods | 0) << 8); return this.wait(30); };
H.click = function (x, y, b, mods) { this.down(x, y, b, mods); return this.up(x, y, b, mods); };
H.double = function (x, y) { this.click(x, y); return this.click(x, y); };
H.drag = function (a, b, c, d) { this.down(a, b); for (var i = 1; i <= 5; i++) this.move(a + (c - a) * i / 5 | 0, b + (d - b) * i / 5 | 0, 1); return this.up(c, d); };
H.wheel = function (x, y, d) { this.m.send(6, x, y, d); return this.wait(20); };
// Game controller n: names of the buttons that are down, with blanks between them, and how far the sticks lean, -1 to 1: h.stick(0, 'A Left', { x: 0.5 }).
H.stick = function (n, buttons, at, ms) {
  var names = 'A B X Y L R L2 R2 Back Start LeftStick RightStick Up Down Left Right Home'.split(' '), b = 0, c = 0, o = at || {}, t = 0;
  if (buttons === null) { this.m.send(12, n, 0, 0); return this.wait(20); }
  buttons.split(' ').forEach(function (s) { if (s) b |= 1 << names.indexOf(s); });
  b |= Math.round((o.left || 0) * 127) << 17 | Math.round((o.right || 0) * 127) << 24;
  ['x', 'y', 'rx', 'ry'].forEach(function (k, i) { c |= (Math.round((o[k] || 0) * 127) & 255) << i * 8; });
  do { this.m.send(12, n | 256 | (o.kind || 0) << 4, b, c); this.wait(16); t += 16; } while (t < (ms || 0));
  return this.m.on;
};
H.key = function (k, mods) {
  var code = KEYS[k] || k.toLowerCase().codePointAt(0), ch = KEYS[k] ? 0 : k.codePointAt(0); mods = mods | 0;
  if (!KEYS[k] && code > 255 && code < 283) code = 0;      // letters whose numbers are those of other keys, as in shell.js
  this.m.send(1, code, mods & 6 ? 0 : ch, mods); this.m.send(2, code, 0, mods); return this.wait(20);
};
H.type = function (s) { for (var c of s) { if (c === '\n') this.key('Enter'); else this.key(c, /[A-Z]/.test(c) ? 1 : 0); } return this.m.on; };
H.pixel = function (x, y) { return this.m.cpu.M32[((this.m.fb - 65536) >> 2) + y * this.m.width + x] >>> 0; };
// How many pixels aren't opaque: a browser lets the page behind shine through there, a picture made by shot() doesn't show it.
H.holes = function () { for (var a = (this.m.fb - 65536) >> 2, e = a + this.m.width * this.m.height, n = 0; a < e; a++) if (this.m.cpu.M32[a] >>> 24 !== 255) n++; return n; };
H.shot = function (file) { var a = this.m.fb - 65536; fs.writeFileSync(file, require('./png.js').png(this.m.cpu.U8.subarray(a, a + this.m.width * this.m.height * 4), this.m.width, this.m.height)); };
module.exports = { Headless: Headless, Store: Store };
