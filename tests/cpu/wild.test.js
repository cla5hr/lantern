'use strict';
// Random instructions that no compiler would write, on both engines: jumps to anywhere (into constants and tables too),
// addresses at the ends of memory, instructions that write instructions, privileged ones in user mode, traps in the middle
// of a block, interrupts at every place where they may come. Usage: node tests/cpu/wild.test.js [programs] [seed]
var isa = require('../../host/isa.js'), Cpu = require('../../host/cpu.js').Cpu, Jit = require('../../host/jit.js').Jit;
var N = +process.argv[2] || 2500, seed = +process.argv[3] || 1;
var G = require('./programs.js').wild(), rnd = G.rnd, pick = G.pick, word = G.word, RAM = G.RAM, TOP = G.TOP, CODE = G.CODE, DATA = G.DATA, HANDLER = G.HANDLER, WORDS = G.WORDS, EDGE = G.EDGE, FLOATS = G.FLOATS;
var a = new (require('../../host/check.js').checkedCpu())({ ram: RAM }), b = new Cpu({ ram: RAM, jit: Jit }), interrupts = 0;
b.portIn = function (p) { if (p === 0x12) { b.pending = 0; interrupts++; } return 0; };
// The first page is where each engine keeps its registers, and calls and returns leave registers undefined (spec/cpu.md):
// programs that do such things are left out.
var touched = false;
function seen(ea) { if (ea < 4096) touched = true; }
a.shadow = { rd: seen, wr: seen, hint: function () { } };
a.poisonCall = a.poisonRet = function () { touched = true; };
function put(cpu, at, words) { for (var i = 0; i < words.length; i++) cpu.M32[(at - isa.BASE >> 2) + i] = words[i]; }
function run(cpu, words, init, user, often) {
  cpu.reset(CODE);
  if (cpu.jit) { cpu.jit.invalidate(CODE, words.length * 4); cpu.count.fill(30, CODE >> 2, (CODE >> 2) + words.length); }
  put(cpu, CODE, words); put(cpu, DATA, init.slice(0, 600)); put(cpu, HANDLER, G.handler);
  cpu.M32.fill(0, (TOP - 64 - isa.BASE) >> 2, (TOP - isa.BASE) >> 2);
  for (var i = 1; i < 24; i++) cpu.M32[i] = init[600 + i];
  for (i = 0; i < 16; i++) cpu.F64[16 + i] = init[630 + i];
  cpu.M32[24] = DATA; cpu.M32[25] = 0x600000; cpu.M32[26] = 4; cpu.M32[27] = 300;
  cpu.M32[(isa.ST.SREG >> 2) + isa.SR.STATUS] = 1 + user; cpu.M32[(isa.ST.SREG >> 2) + isa.SR.EVEC] = HANDLER;
  var end = null, rounds = 0;
  cpu.onSys = function (n) { end = { cause: 6, epc: cpu.pc, info: n }; cpu.stop = true; };
  cpu.onTrap = function (cause, epc, info) { if (cause >= 16) return false; end = { cause: cause, epc: epc, info: info }; cpu.stop = true; return true; };
  while (!end && rounds++ < 4000) {
    if (often && rounds < 2000) cpu.pending = 1;
    if (cpu.run(often ? 1 + rounds % 40 * 7 : 4000) === 'idle') { end = { cause: 0, epc: cpu.pc, info: 0 }; }
  }
  return end;
}
var ends = {}, long = 0, behind = 0, inside = 0, compared = 0;
for (var n = 0; n < N; n++) {
  G.seed(Math.imul(seed + n, 2654435761));
  var wild = rnd(3) > 0, words = G.program(wild), init = [], user = rnd(4) === 0 ? 2 : 0, i, bad = null, often = rnd(2) === 0;
  for (i = 0; i < 700; i++) init.push(i >= 638 ? pick(FLOATS) || 0 : i >= 630 ? pick(FLOATS) : rnd(2) ? pick(EDGE) : word());
  // interrupts end a wfi and leave something to return to: programs that notice would differ
  if (often) words = words.map(function (w) { return (w & 255) === 0x93 || (w & 255) === 0x92 ? 0x91 : w; });
  touched = false;
  var ra = run(a, words, init, user, false);
  if (!ra || touched) { if (touched) inside++; else long++; a.U8.fill(0, 4096); b.U8.fill(0, 4096, RAM); continue; }
  // behind the end of memory lies the translator's own table (cpu.slotMap): there it doesn't notice
  if (ra.cause === 2 && (ra.info >>> 0) > TOP - 16 && (ra.info >>> 0) < TOP + (isa.CODE_END >> 2)) { behind++; a.U8.fill(0, 4096); b.U8.fill(0, 4096, RAM); continue; }
  var rb = run(b, words, init, user, often);
  ends[ra.cause] = (ends[ra.cause] || 0) + 1; compared++;
  if (!rb || ra.cause !== rb.cause || (ra.cause !== 2 && (ra.epc !== rb.epc || ra.info !== rb.info))) bad = 'end ' + JSON.stringify(ra) + ' vs ' + JSON.stringify(rb);
  // after a trap inside translated code registers may be stale, memory not
  if (!bad && (ra.cause === 0 || ra.cause === 1 || ra.cause > 4)) {
    for (i = 1; i < 32 && !bad; i++) if (a.M32[i] !== b.M32[i]) bad = isa.REGS[i] + ' ' + a.M32[i] + ' vs ' + b.M32[i];
    for (i = 0; i < 16 && !bad; i++) if (!Object.is(a.F64[16 + i], b.F64[16 + i])) bad = 'f' + i + ' ' + a.F64[16 + i] + ' vs ' + b.F64[16 + i];
  }
  [[DATA, 2600], [CODE >> 2, WORDS], [TOP - 64, 16]].forEach(function (m, k) {
    for (var j = 0, at = k === 1 ? (CODE - isa.BASE) >> 2 : (m[0] - isa.BASE) >> 2; j < m[1] && !bad; j++) {
      var x = a.M32[at + j], y = b.M32[at + j];
      if (x !== y) bad = 'memory at ' + isa.hex((at + j) * 4 + isa.BASE) + ': ' + isa.hex(x) + ' vs ' + isa.hex(y);
    }
  });
  if (bad) {
    console.log('MISMATCH program ' + (seed + n) + (often ? ' with interrupts' : '') + (user ? ' in user mode' : '') + ', which ends with ' + JSON.stringify(ra) + ': ' + bad);
    if (process.argv[4]) for (i = 0; i < words.length; i++) console.log((CODE + i * 4).toString(16) + '  ' + isa.disasm(words[i], CODE + i * 4, words[i + 1]));
    process.exit(1);
  }
}
if (b.jit.stats.refused) { console.log('the translator gave up: ' + b.jit.refusal.stack); process.exit(1); }
console.log('wild instructions: ' + compared + ' of ' + N + ' programs identical on both engines (' + long + ' skipped as too long, ' + behind + ' ran over the end of memory, ' + inside + ' undefined); ends by cause ' + JSON.stringify(ends) + ', ' + interrupts + ' interrupts, ' + b.jit.stats.regions + ' regions translated');
