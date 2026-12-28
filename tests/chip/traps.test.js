'use strict';
// Traps, interrupts and user mode on the chip: small programs, each with what has to come out, and beside the reference as well.
var isa = require('../../host/isa.js'), asm = require('../../toolchain/asm.js'), Follow = require('../../chip/chip.js').Follow;
var CODE = isa.RAM_START, RAM = 16 << 20, TOP = isa.BASE + RAM, pass = 0, fail = 0, count = 0, reads = [];
var f = new Follow({ ram: RAM, portIn: function (p) { reads.push(p); if (p === 0x12) B.pending &= ~1; return p + 1000; } }), B = f.board;
function build(text) { // functions, each after a line "fn NAME", every one at a multiple of 16
  var parts = text.split(/^\s*fn\s+(\w+)\s*$/m), at = CODE, sym = {}, objs = [], words = [];
  for (var i = 1; i < parts.length; i += 2) { var o = asm.assemble(asm.parse(parts[i + 1], null, parts[i]), parts[i]); o.base = at; sym[parts[i]] = at; at += (o.size + 15) & -16; objs.push(o); }
  objs.forEach(function (o) {
    o.relocs.forEach(function (r) { var t = sym[r.sym]; if (r.call) o.words[r.at >> 2] = 0x57 | ((t - o.base - r.at) >> 2) << 8; else o.words[r.at >> 2] = t; });
    o.words.forEach(function (w, i) { words[((o.base - CODE) >> 2) + i] = w; });
  });
  for (i = 0; i < words.length; i++) words[i] |= 0; words.sym = sym; return words;
}
// want: {halt: cause or null for "sleeps", a0:, a1: … registers at the end, epc:}; when: {ticks: lines} interrupts from outside
function program(name, text, want, when) {
  [0, 5, 20].forEach(function (slow) {
    var w = build(text), end = 'ticks', times = Object.keys(when || {}).map(Number), i, got;
    B.M32.fill(0, 0, 40000); f.cpu.M32.fill(0, 0, 40000); f.load(CODE, w); B.R.fill(0); B.F.fill(0); B.R[30] = 0xA00000; B.pending = 0; reads.length = 0;
    B.sim.set('slow', slow); B.sim.set('rough', slow === 5 ? 1 : 0);
    try {
      f.start(CODE);
      times.concat(400000).forEach(function (t) { while (B.ticks < t && (end === 'ticks' || (end === 'idle' && t < 400000))) { if (end === 'idle') B.ticks = t; else end = f.run(t - B.ticks); } if (when && when[t]) { B.pending |= when[t]; if (end === 'idle') end = 'ticks'; } });
      if (end !== 'idle') f.compare(CODE, CODE + 0x4000);
      got = Object.keys(want).filter(function (k) {
        if (k === 'halt') return want.halt === null ? end !== 'idle' : end !== 'halt' || B.halted.cause !== want.halt;
        if (k === 'epc') return B.halted.epc !== (typeof want.epc === 'string' ? w.sym[want.epc] : want.epc); if (k === 'info') return B.halted.info !== want.info; if (k === 'info2') return B.halted.info2 !== want.info2;
        if (k === 'irqs') return f.irqs !== want.irqs; if (k === 'reads') return reads.join() !== want.reads; return B.R[isa.REGS.indexOf(k)] !== (want[k] | 0);
      });
      if (got.length) throw new Error(got.join(', ') + ' is wrong; end: ' + end + ' ' + JSON.stringify(B.halted) + ', a0 to a5: ' + Array.from(B.R.subarray(1, 7)).join(' ') + ', interrupts ' + f.irqs);
      pass++;
    } catch (e) { fail++; console.log('FAIL ' + name + ' (memory ' + slow + '): ' + (e.differs ? e.message : e.stack.slice(0, 400))); }
    count += f.count;
  });
}
var ON = 'fn main\n  li t0, &handler\n  wrs t0, 6\n', KEEP = 'fn handler\n  rds a0, 3\n  rds a1, 2\n  rds a2, 4\n  rds a3, 5\n  rds a4, 1\n  rds a5, 0\n  wrs zero, 6\n  brk 99\n';
// ---- every cause, without and with a handler ----
[['no instruction', '  .bad\n', 1], ['a load outside', '  li t1, 0x1000000\n  add t1, t1, t1\n  lw a0, 0(t1)\n', 2, 0x2000000], ['a store below', '  li t1, 8\n  sw t1, 4(t1)\n', 2, 12], ['a half beyond the end', '  li t1, ' + (TOP - 1) + '\n  sh t1, 0(t1)\n', 2, TOP - 1],
  ['a double beyond the end', '  li t1, ' + (TOP - 4) + '\n  fld f1, 0(t1)\n', 2, TOP - 4], ['a division by zero', '  li t1, 5\n  div t1, t1, zero\n', 3], ['a remainder by zero', '  li t1, 5\n  remu t1, t1, zero\n', 3],
  ['a wrong index', '  li t1, 9\n  li t2, 7\n  chk t1, t2\n', 4, 9, 7], ['brk', '  brk -3\n', 5, -3], ['sys', '  sys 12345\n', 6, 12345], ['a wild call', '  li t1, 0x12342\n  callr t1\n', 2, 0x12342]
].forEach(function (c) {
  var bad = c[1].indexOf('.bad') >= 0, text = bad ? '  brk 1\n' : c[1];
  function make(t) { if (!bad) return program.apply(null, t); var b = build; build = function (x) { var w = b(x); w[w.findIndex(function (v) { return v === (0x91 | 1 << 8); })] = 0x123456FF; return w; }; program.apply(null, t); build = b; }
  var info = bad ? 0x123456FF : c[3] === undefined ? 0 : c[3];
  make([c[0] + ', nobody cares', 'fn main\n  lis a0, 7\n' + text + '  lis a0, 8\n', { halt: c[2], a0: 7, info: info | 0, info2: c[4] | 0 }]);
  make([c[0] + ', a handler looks', ON + '  lis t1, 1\n  wrs t1, 0\n' + text + '  lis s0, 8\n' + KEEP, { halt: 5, a0: c[2], a2: info, a3: c[4] | 0, a4: 1, a5: 0, s0: 0 }]);
  make([c[0] + ' in user mode', ON + '  lis t1, 3\n  wrs t1, 1\n  li t1, &user\n  wrs t1, 2\n  eret\nfn user\n  lis s1, 4\n' + text + '  lis s0, 8\n' + KEEP, { halt: 5, a0: c[2], a4: 3, a5: 0, s0: 0, s1: 4 }]);
});
// ---- a handler that goes on ----
program('sys goes on behind it', ON + '  sys 3\n  addi s0, s0, 1\n  sys 4\n  addi s0, s0, 1\n  brk 1\nfn handler\n  rds a0, 4\n  rds a1, 3\n  seqi a1, a1, 6\n  beq a1, zero, over\n  add s1, s1, a0\n  eret\nover:\n  wrs zero, 6\n  brk 2\n', { halt: 5, info: 2, s0: 2, s1: 7 });
program('a handler steps over the fault', ON + '  li t1, 77\n  div s0, t1, zero\n  addi s1, s1, 1\n  lw s2, 0(zero)\n  addi s1, s1, 1\n  wrs zero, 6\n  brk 6\nfn handler\n  rds a0, 2\n  addi a0, a0, 4\n  wrs a0, 2\n  addi a5, a5, 1\n  eret\n', { halt: 5, info: 6, s0: 0, s1: 2, a5: 2 });
program('nothing behind a trap happens', ON + '  li t1, 0x900000\n  brk 1\n  sw t0, 0(t1)\n  lis s0, 1\n  mset t1, t0, t0\nfn handler\n  li t1, 0x900000\n  lw a0, 0(t1)\n  wrs zero, 6\n  brk 2\n', { halt: 5, a0: 0, s0: 0 });
program('nothing behind a trap is asked', ON + '  brk 1\n  in a0, zero, 0x30\n  in a1, zero, 0x31\nfn handler\n  in a2, zero, 0x32\n  wrs zero, 6\n  brk 2\n', { halt: 5, a0: 0, a1: 0, a2: 0x32 + 1000, reads: '50' });
program('the first instruction of the handler fails', ON + '  sys 5\n  nop\nfn handler\n  brk 7\n', { halt: 5, info: 7, epc: 'handler' });
program('the second one fails: again and again', ON + '  sys 5\n  nop\nfn handler\n  addi a0, a0, 1\n  slti a1, a0, 5\n  bne a1, zero, more\n  wrs zero, 6\nmore:\n  brk 7\n', { halt: 5, info: 7, a0: 5 });
program('a handler that is no memory', 'fn main\n  li t0, 0x7000000\n  wrs t0, 6\n  sys 5\n', { halt: 1, info: 0, epc: 0x7000000 });
// ---- user mode ----
['eret', 'wfi', 'in a0, zero, 1', 'out a0, zero, 1', 'rds a0, 0', 'wrs a0, 0'].forEach(function (op) {
  program('forbidden in user mode: ' + op, ON + '  lis t1, 2\n  wrs t1, 1\n  li t1, &user\n  wrs t1, 2\n  eret\nfn user\n  ' + op + '\n  lis s0, 8\n' + KEEP, { halt: 5, a0: 7, a1: CODE + build(ON + '  lis t1, 2\n  wrs t1, 1\n  li t1, &user\n  wrs t1, 2\n  eret\nfn user\n').sym.user - CODE, a4: 2, s0: 0, reads: '' });
});
// ---- interrupts ----
var LOOP = '  lis t1, 1\n  wrs t1, 0\n  li s0, 3000\nagain:\n  addi s1, s1, 1\n  addi s0, s0, -1\n  bne s0, zero, again\n  wrs zero, 0\n  wrs zero, 6\n  brk 1\n', RING = 'fn handler\n  wrs t0, 7\n  in a0, zero, 0x12\n  addi a1, a1, 1\n  rds a2, 3\n  rds t0, 7\n  eret\n';
program('the timer rings in a loop', ON + LOOP + RING, { halt: 5, s1: 3000, a1: 3, a2: 16, irqs: 3 }, { 500: 1, 1500: 1, 2500: 1 });
program('it rings, but nobody wants to hear', ON + LOOP.replace('lis t1, 1', 'lis t1, 0') + RING, { halt: 5, s1: 3000, a1: 0, irqs: 0 }, { 500: 1 });
program('of several the lowest line first', ON + LOOP + 'fn handler\n  rds a0, 3\n  rds a1, 11\n  wrs zero, 6\n  brk 4\n', { halt: 5, a0: 17, a1: 14 }, { 700: 14 });
program('straight on nobody interrupts', ON + '  lis t1, 1\n  wrs t1, 0\n' + '  addi s1, s1, 1\n  mul s2, s1, s1\n'.repeat(400) + '  wrs zero, 0\n  brk 1\n' + KEEP, { halt: 5, a0: 5, s1: 400, irqs: 0 }, { 700: 1 });
program('sleeping until it rings', ON + '  lis t1, 1\n  wrs t1, 0\n  wfi\n  addi s0, s0, 1\n  wfi\n  addi s0, s0, 1\n  wrs zero, 6\n  brk 1\n' + RING, { halt: 5, s0: 2, a1: 2, irqs: 2 }, { 3000: 1, 6000: 1 });
program('awake without a handler: interrupts are off', 'fn main\n  wfi\n  rds a0, 11\n  brk 1\n', { halt: 5, a0: 4, irqs: 0 }, { 2000: 4 });
program('sleeping for ever', 'fn main\n  lis a0, 5\n  wfi\n  lis a0, 6\n', { halt: null, a0: 5 });
program('interrupt in user mode', ON + '  lis t1, 3\n  wrs t1, 1\n  li t1, &user\n  wrs t1, 2\n  eret\nfn user\nagain:\n  addi s0, s0, 1\n  j again\n' + KEEP, { halt: 5, a0: 19, a4: 3, a5: 0, irqs: 1 }, { 900: 8 });
program('calls and returns are places for interrupts', ON + '  lis t1, 1\n  wrs t1, 0\n  li s0, 500\nagain:\n  call &g\n  li t2, &g\n  callr t2\n  addi s0, s0, -1\n  sgti t2, s0, 0\n  bne t2, zero, again\n  wrs zero, 0\n  wrs zero, 6\n  brk 1\nfn g\n  addi s1, s1, 1\n  ret\n' + RING, { halt: 5, s1: 1000, a1: 5, irqs: 5 }, { 401: 1, 802: 1, 1203: 1, 1604: 1, 2005: 1 });
// ---- instructions that change ----
program('a program writes a program', 'fn main\n  li t0, 0x20000\n  li t1, ' + (0x20 | 1 << 8 | 1 << 13 | 9 << 18) + '\n  lis s0, 20\nagain:\n  sw t1, 0(t0)\n  li t2, 0x5A\n  sw t2, 4(t0)\n  lis t2, 8\n  fencei t0, t2\n  callr t0\n  addi t1, t1, 0x40000\n  addi s0, s0, -1\n  bne s0, zero, again\n  brk 1\n'.replace('addi t1, t1, 0x40000', 'li t3, 0x40000\n  add t1, t1, t3'), { halt: 5, a0: 20 * 9 + 190 });
console.log('traps of the chip: ' + pass + ' of ' + (pass + fail) + ' small programs do what the specification says, ' + count + ' instructions beside the reference'); process.exitCode = fail ? 1 : 0;
