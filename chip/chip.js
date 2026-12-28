'use strict';
// The chip as an object for programs: Board has the same face as the processor in host/cpu.js (memory, registers, run, traps), so that
// host/machine.js, host/usermode.js and the tests can use either. Follow runs the reference beside it, instruction by instruction, and
// tells the first difference.
var fs = require('fs'), path = require('path'), Module = require('module'), sim = require('./sim.js'), isa = require('../host/isa.js');
var CORE = ['wick.v', 'alu.v', 'cache.v', 'block.v', 'float.v', 'rules.v'], made = {};
function files(more) { return CORE.concat(more).map(function (f) { return path.join(__dirname, f); }); }

// opts: ram (bytes), portIn, portOut, slow (ticks until the memory answers), rough (irregular memory), sim (another simulation of bench.v), keep (names of wires that one wants to see)
function Board(opts) {
  opts = opts || {};
  var words = (opts.ram || 16 << 20) >> 2;
  this.ram = words * 4;
  this.sim = opts.sim || made[words] || (made[words] = sim.load(files(['bench.v']), { top: 'bench', stop: 'stop', params: { WORDS: words }, keep: opts.keep || [] }));
  var m = this.sim.memory('ram'), b = m.buffer, at = m.byteOffset, r = this.sim.memory('cpu.regs'), f = this.sim.memory('cpu.fregs');
  this.M32 = new Int32Array(b, at, words); this.U8 = new Uint8Array(b, at, this.ram); this.F64 = new Float64Array(b, at, this.ram >> 3); this.F32 = new Float32Array(b, at, words);
  this.R = new Int32Array(r.buffer, r.byteOffset, 32); this.F = new Float64Array(f.buffer, f.byteOffset, 16); this.FB = new BigUint64Array(f.buffer, f.byteOffset, 16);
  this.portIn = opts.portIn || function () { return 0; };
  this.portOut = opts.portOut || function () { };
  this.pending = 0; this.pc = 0; this.halted = null; this.stop = false; this.ticks = 0;
  this.sim.set('slow', opts.slow === undefined ? 1 : opts.slow); this.sim.set('rough', opts.rough ? 1 : 0); this.sim.set('writing', 0);
}
var P = Board.prototype;
// Power on, and begin at pc. The registers keep what is in this.R and this.F, the memory too.
P.reset = function (pc) {
  var s = this.sim; this.pc = pc; this.halted = null; this.stop = false; this.ticks = 0;
  s.set('irq', 0); s.set('port_ack', 0); s.set('port_stale', 0); s.set('start', pc | 0); s.set('reset', 1); s.run(1); s.set('reset', 0); s.run(0);
};
// Runs up to n ticks, answers the devices. Returns why it stopped: 'ticks', 'halt', 'idle' (waits for an interrupt), 'full' (the diary), 'stop' (this.stop was set).
P.run = function (n) {
  var s = this.sim, k;
  for (this.stop = false; ;) {
    s.set('irq', this.pending);
    if (n <= 0) return 'ticks';
    k = s.run(n, true); n -= k; this.ticks += k;
    if (s.get('port_req')) {
      var p = s.get('port') | 0, v = s.get('port_out') | 0;
      if (s.get('port_write')) { this.portOut(p, v); s.set('port_stale', p >= 0x40 ? 1 : 0); } else s.set('port_in', this.portIn(p) | 0);
      s.set('irq', this.pending); s.set('port_ack', 1); s.run(1); s.set('port_ack', 0); s.set('port_stale', 0); s.run(0); n--; this.ticks++;
      if (this.stop) return 'stop'; continue;
    }
    if (s.get('halted')) { this.halted = { cause: s.get('halt_cause'), epc: s.get('halt_pc'), info: s.get('halt_info') | 0, info2: s.get('halt_info2') | 0 }; return 'halt'; }
    if (s.get('asleep') && !this.pending) return 'idle';
    if (s.get('entries') >= 4000) return 'full';
  }
};

// ---- beside the reference ----
var Single = null;
function single() { // host/cpu.js, but it stops before every instruction when `steps` is used up
  if (Single) return Single;
  var file = path.join(__dirname, '../host/cpu.js'), src = fs.readFileSync(file, 'utf8'), from = '    w = M[(pc - 65536) >> 2] | 0;\n', m = new Module(file + '#single', module);
  if (src.replace(/\r/g, '').split(from).length !== 2) throw new Error('host/cpu.js looks different from what chip.js expects');
  m.filename = file; m.paths = module.paths; // … and its hooks for the memory checker are on: they tell when a program touches the page where the reference keeps its registers
  m._compile(src.replace(/\r/g, '').replace(from, '    if (this.steps-- === 0) { this.pc = pc; return; }\n' + from).replace(/\/\*@|@\*\//g, ''), file + '#single');
  Single = m.exports.Cpu; Single.prototype.poisonCall = Single.prototype.poisonRet = function () { };
  return Single;
}
var SREG = isa.ST.SREG >> 2, BUDGET = isa.ST.BUDGET >> 2;
// opts as for Board. After start(pc), run(n) as for Board; it throws at the first difference. The two have separate memories: fill both with load().
// With opts.board, something that has a diary (boot.js), only check() and compare() are used: what a device answers is then taken from the diary, and
// opts.portOut does what devices do to the memory of the reference.
function Follow(opts) {
  var self = this, answers = this.answers = [], given = opts.portIn || function () { return 0; };
  this.board = opts.board || new Board(Object.assign({}, opts, { portIn: function (p) { var v = given(p) | 0; answers.push(v); return v; }, portOut: function (p, v) {
    var o = [p, v, null]; self.outs.push(o); if (opts.portOut) o[2] = opts.portOut(p, v);     // [address, bytes] if the device wrote into the memory
    if (o[2]) o[2] = [o[2][0], self.board.U8.slice(o[2][0] - isa.BASE, o[2][0] - isa.BASE + o[2][1])];
  } }));
  this.outs = [];
  this.cpu = new (single())({ ram: this.board.ram, portIn: opts.board ? function () { return self.value; } : function () {
    if (!answers.length) throw new Error('the reference asks a device, the chip did not'); return answers.shift();
  }, portOut: opts.board ? opts.portOut : function (p, v) { var o = self.outs.shift(); if (!o || o[0] !== p || o[1] !== v) throw self.differ('port ' + p + ' gets ' + v + ', from the chip ' + (o ? o.slice(0, 2).join(' gets ') : 'nothing')); if (o[2]) self.cpu.U8.set(o[2][1], o[2][0] - isa.BASE); } });
  // Two things a program must not do, because there each implementation may do as it likes: use the reserved page, and run instructions that were
  // written since the last fencei. From there on the two may differ, and `touched` says so.
  var fresh = this.fresh = new Uint32Array(this.board.ram >> 2); this.age = 1; this.touched = false;
  function seen(ea) { if (ea < 4096) self.touched = true; }
  this.cpu.shadow = { rd: seen, hint: function () { }, wr: function (ea, n) { seen(ea); if (n <= 4) { fresh[ea >> 2] = self.age; fresh[ea + n - 1 >> 2] = self.age; } else fresh.fill(self.age, ea >> 2, ea + n + 3 >> 2); } };
  this.count = 0; this.irqs = 0; this.traps = 0; this.last = [];
}
var F = Follow.prototype;
F.load = function (addr, words) { var i = (addr - isa.BASE) >> 2; this.board.M32.set(words, i); this.cpu.M32.set(words, i); };
F.start = function (pc) {
  var c = this.cpu, b = this.board; c.reset(pc); this.count = this.irqs = this.traps = 0; this.touched = false; this.age++; this.last = []; this.answers.length = this.outs.length = 0;
  for (var i = 1; i < 32; i++) c.M32[i] = b.R[i]; for (i = 0; i < 16; i++) c.F64[16 + i] = b.F[i];
  b.reset(pc); b.sim.set('writing', 1);
};
F.differ = function (why) {
  var c = this.cpu, pc = c.pc, w = c.M32[(pc - isa.BASE) >> 2];
  var e = new Error('after ' + this.count + ' instructions: ' + why + '\n  now at ' + isa.hex(pc) + '  ' + isa.disasm(w, pc, c.M32[((pc - isa.BASE) >> 2) + 1]) + '\n  before: ' + this.last.slice(-12).map(isa.hex).join(' '));
  e.differs = true; return e;
};
function same(a, b) { return a === b || (a !== a && b !== b); }
var f64 = new Float64Array(1), u64 = new BigUint64Array(f64.buffer);
F.check = function () { // the diary since the last time
  var s = this.board.sim, n = s.get('entries'), c = this.cpu, M = c.M32, pcs = s.memory('log_pc'), ys = s.memory('log_y'), fys = s.memory('log_fy'), w0 = s.memory('log_why0'), w1 = s.memory('log_why1'), what = s.memory('log_what'), i, k, r;
  for (i = this.skip | 0, this.skip = 0; i < n; i++) {
    k = what[i];
    if (pcs[i] !== c.pc >>> 0) throw this.differ('the reference is at ' + isa.hex(c.pc) + ', the chip at ' + isa.hex(pcs[i]) + (k & 256 ? ' (interrupt)' : ''));
    if (k & 256) { r = Number(w1[i] >> 32n) - 16; this.irqs++; if (!(M[SREG] & 1)) throw this.differ('an interrupt while they are off'); c.waiting = false; c.trap(16 + r, c.pc, 0, 0); continue; }
    this.last.push(c.pc); if (this.last.length > 100) this.last.splice(0, 80);
    this.value = ys[i] | 0; M[BUDGET] = 1e9; c.steps = 1; c.waiting = false; r = M[0]; var at = c.pc, w = M[(at - isa.BASE) >> 2];
    if (this.fresh[(at - isa.BASE) >> 2] === this.age || ((w & 255) === 0x2D && this.fresh[(at + 4 - isa.BASE) >> 2] === this.age)) this.touched = true;
    if ((w & 255) === 0x98 && !(k & 128)) this.age++;
    if ((w & 255) === 0x96 && w >> 13 === isa.SR.PENDING) c.pending = ys[i]; else c.pending = 1;
    c.interp(false); this.count++; if (this.touched) return;
    if (((w & 255) === 0x3B || (w & 255) === 0x47) && !(k & 128)) this.plain(w);
    if (!(k & 128)) { // the reference writes a register: did the chip as well, and the same one?
      var op = w & 255, kind = op === 0x57 || op === 0x58 ? 'I' : isa.byOp[op].kinds[0], to = op === 0x57 || op === 0x58 ? 31 : w >> 8 & 31;
      r = kind === 'I' && to !== 0 ? 32 | to : kind === 'F' ? 64 | to & 15 : 0;
      if ((k & 96) !== (r & 96) || (r && (k & (r & 32 ? 31 : 15)) !== (r & (r & 32 ? 31 : 15)))) { c.pc = at; throw this.differ('it should have written ' + (r ? (r & 32 ? isa.REGS[to] : 'f' + (to & 15)) : 'no register') + ', the chip ' + (k & 96 ? (k & 32 ? isa.REGS[k & 31] : 'f' + (k & 15)) : 'none')); }
    }
    if (k & 32) { r = k & 31; if (M[r] !== (ys[i] | 0)) { c.pc = at; throw this.differ(isa.REGS[r] + ' is ' + M[r] + ' (' + isa.hex(M[r]) + '), in the chip ' + (ys[i] | 0) + ' (' + isa.hex(ys[i]) + ')'); } }
    if (k & 64) { r = k & 15; u64[0] = fys[i]; if (!same(f64[0], c.F64[16 + r]) || (f64[0] === 0 && 1 / f64[0] !== 1 / c.F64[16 + r])) { c.pc = at; throw this.differ('f' + r + ' is ' + c.F64[16 + r] + ', in the chip ' + f64[0]); }
      if (f64[0] !== f64[0]) { M[32 + r * 2] = Number(fys[i] & 0xFFFFFFFFn); M[33 + r * 2] = Number(fys[i] >> 32n); } }   // the bits of "not a number" are free: take those of the chip
    if (k & 128) {
      this.traps++; var why = [Number(w1[i] >> 32n), Number(w1[i] & 0xFFFFFFFFn), Number(w0[i] >> 32n), Number(w0[i] & 0xFFFFFFFFn)].join(), h = c.halted;
      var ref = (h ? [h.cause, h.epc, h.info, h.info2] : [M[SREG + 3], M[SREG + 2], M[SREG + 4], M[SREG + 5]]).map(function (x) { return x >>> 0; }).join();
      if (ref !== why) { c.pc = at; throw this.differ('trap (cause, pc, two numbers) ' + ref + ', in the chip ' + why); }
    } else if (c.halted) throw this.differ('the reference halted, the chip did not');
  }
  s.set('rewind', 1); s.run(0); // forget the diary: takes effect with the next tick
  s.run(1); s.set('rewind', 0); s.run(0);
};
F.plain = function (w) { // the same for one that was stored with 32 bits
  var M = this.cpu.M32, a = w >> 8 & 15, b = w >> 13 & 31, x = this.cpu.F64[16 + a];
  if (x !== x) this.cpu.DV.setUint32((M[b] + ((w & 255) === 0x3B ? w >> 18 : M[w >> 18 & 31] << 2) - isa.BASE) >>> 0, 0x7FC00000, true);
};
F.run = function (n) {
  for (;;) { var t = this.board.ticks, r = this.board.run(n); n -= this.board.ticks - t; this.check(); if (this.touched) return 'touched'; if (r !== 'full') return r; }
};
// Everything at the end: all registers, and the memory from a to b.
F.compare = function (a, b) {
  var c = this.cpu, B = this.board, i;
  for (i = 0; i < 200; i++) B.sim.run(1);                       // what still waits on its way to the memory
  if (B.sim.get('broken')) throw this.differ('the rules of the way to the memory were broken ' + B.sim.get('broken') + ' times');
  for (i = 1; i < 32; i++) if (c.M32[i] !== B.R[i]) throw this.differ('at the end ' + isa.REGS[i] + ' is ' + c.M32[i] + ', in the chip ' + B.R[i]);
  for (i = 0; i < 16; i++) if (!Object.is(c.F64[16 + i], B.F[i])) throw this.differ('at the end f' + i + ' is ' + c.F64[16 + i] + ', in the chip ' + B.F[i]);
  for (i = (a - isa.BASE) >> 2, b = (b - isa.BASE) >> 2; i < b; i++) if (c.M32[i] !== B.M32[i]) throw this.differ('memory at ' + isa.hex(i * 4 + isa.BASE) + ' is ' + isa.hex(c.M32[i]) + ', in the chip ' + isa.hex(B.M32[i]));
};
module.exports = { Board: Board, Follow: Follow, files: files };
