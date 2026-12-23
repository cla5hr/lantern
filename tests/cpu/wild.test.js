'use strict';
// Random instructions that no compiler would write, on both engines: jumps to anywhere (into constants and tables too),
// addresses at the ends of memory, instructions that write instructions, privileged ones in user mode, traps in the middle
// of a block, interrupts at every place where they may come. Usage: node tests/cpu/wild.test.js [programs] [seed]
var isa = require('../../host/isa.js'), Cpu = require('../../host/cpu.js').Cpu, Jit = require('../../host/jit.js').Jit;
var N = +process.argv[2] || 2500, seed = +process.argv[3] || 1, s = 0;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
var RAM = 16 << 20, TOP = isa.BASE + RAM, CODE = isa.RAM_START, DATA = 0x900000, SAVE = 0xE00000, HANDLER = 0x700000, WORDS = 260;
var EDGE = [0, 1, -1, 4, 0xFFFF, 0x10000, 0x7FFFFFFF, -0x80000000, -0x7FFFFFFF, -4, -8, TOP, TOP - 1, TOP - 2, TOP - 4, TOP - 7, TOP - 8, TOP - 9, DATA, DATA + 3, DATA + 1, 65535, 31, 32, 255];
var FLOATS = [0, -0, 1, -1, 0.5, -0.5, 1.5, 2.5, -2.5, NaN, Infinity, -Infinity, 5e-324, 2.2250738585072014e-308, 1.7976931348623157e308, 2147483647, 2147483647.5, 2147483648, -2147483648, -2147483649, 4294967295, 4294967295.5, 4294967296, -0.99,
  4503599627370495.5, 4503599627370496, 9007199254740993, 1e300, 3.4028235e38, 3.5e38, 1e-46, 16777217, 0.1, 1e10, -1e10, 6442450944.75];
// registers: 24 = data, 25 = code address to change, 26 = 4, 27 = turns left; the others are free
function reg() { return rnd(24); }
function src() { return rnd(12) ? reg() : 24; }
function r3(op, a, b, c, d) { return op | a << 8 | b << 13 | c << 18 | (d | 0) << 23; }
function ri(op, a, b, i) { return op | a << 8 | b << 13 | i << 18; }
function imm14() { return rnd(3) ? rnd(200) - 100 : rnd(16384) - 8192; }
// The bits of a NaN are not the same on both engines (spec/cpu.md). So f8 to f15 never hold one, and only they are stored or taken apart.
function calm() { return 8 + rnd(8); }
function word() { for (;;) { var w = rnd(65536) << 16 | rnd(65536), op = w & 255; if (op < 0x38 || op > 0x7A || (op > 0x47 && op < 0x60)) return w; } }
function plain() { // one instruction that isn't a jump
  var k = rnd(100), o;
  if (k < 30) return r3(1 + rnd(0x1F), reg(), src(), src(), rnd(28));
  if (k < 50) return ri(pick([0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2A, 0x2B, 0x2E, 0x2F]), reg(), src(), imm14());
  if (k < 54) return 0x2C | reg() << 8 | (rnd(1 << 19) << 13);
  if (k < 74) { o = 0x30 + rnd(12); return ri(o, o < 0x38 ? reg() : o & 1 ? calm() : rnd(8), rnd(12) ? 24 : reg(), rnd(2000)); }
  if (k < 77) { o = 0x3C + rnd(12); return r3(o, o < 0x44 ? reg() : o & 1 ? calm() : rnd(8), rnd(6) ? 24 : reg(), reg()); }
  if (k < 83) return r3(0x60 + rnd(15), rnd(8) | (rnd(9) ? 0 : 16), rnd(16), rnd(16));   // a register number has five bits, for floats only four count
  if (k < 86) return r3(0x67 + rnd(8), calm(), calm(), 0);
  if (k < 89) return r3(0x70 + rnd(3), reg(), rnd(16), rnd(16));
  if (k < 91) return r3(0x73 + rnd(2), rnd(16), reg(), 0);
  if (k < 93) return r3(0x75 + rnd(3), reg(), rnd(16), 0);
  if (k < 94) return r3(0x78 + rnd(2), reg(), calm(), 0);
  if (k < 95) return r3(0x7A, rnd(16), src(), 26);              // the high half is 4: never a NaN
  if (k < 96) return r3(0x80, reg(), 24, 0);
  if (k < 98) return r3(0x81 + rnd(3), 24, rnd(3) ? 24 : reg(), 26);
  if (k < 99) return r3(0x99, reg(), reg(), rnd(4));
  return rnd(3) ? 0x20 : pick([0, 0x91 | 77 << 8, 0x92, 0x93, 0x96 | 5 << 8 | 8 << 13, 0xFF, 0x5F, 0x48]);
}
function program(wild) {
  var w = [], i = 0;
  function jump(from) { return wild && rnd(12) === 0 ? rnd(WORDS) - from : pick(at) - from; }
  var at = [0]; for (i = 1; i < 40; i++) at.push(rnd(WORDS / 5 | 0) * 5);
  while (w.length < WORDS) {
    i = w.length; var k = rnd(100), room = 4 - i % 5;           // groups of five words, so that most jumps meet whole instructions
    if (i % 5 === 0 && rnd(2)) { w.push(ri(0x20, 27, 27, -1), ri(0x53, 0, 27, WORDS - i - 1)); continue; }
    if (k < 70 || !room) { if (room && rnd(8) === 0) { w.push(0x2D | reg() << 8, rnd(2) ? pick(EDGE) : word()); } else w.push(plain()); }
    else if (k < 88) w.push(ri(0x50 + rnd(6), src(), src(), jump(i)));
    else if (k < 93) w.push(0x56 | jump(i) << 8);
    else if (room >= 3) {
      if (k < 97) { var t = 1 + rnd(3), x = reg(); if (room < 4) t = Math.min(t, 2); w.push(0x5B | x << 8 | t << 13); for (; t; t--) w.push(jump(i) * 4 + (wild && rnd(9) === 0 ? rnd(4) : 0)); }
      else if (room === 4) { var v = plain(); w.push(0x2D | 25 << 8, CODE + pick(at) * 4 + 4 * rnd(3), 0x2D | 23 << 8, v, 0x20); w[i + 4] = ri(0x35, 23, 25, 0); }
    }
    if (w.length % 5 === 0 && w.length > 4 && (w[w.length - 1] & 0x3FFFF) === (0x35 | 23 << 8 | 25 << 13)) w.push(r3(0x98, 25, 26, 0), ri(0x20, 0, 0, 0), ri(0x20, 0, 0, 0), ri(0x20, 0, 0, 0), ri(0x20, 0, 0, 0));
  }
  w.length = WORDS; w.push(0x90 | 1 << 8);
  return w;
}
// The interrupt handler saves everything, spoils everything, takes everything back.
var handler = (function () {
  var w = [ri(0x97, 28, 7 >> 5, 0) | 7 << 13, 0x2D | 28 << 8, SAVE], i;
  for (i = 1; i < 32; i++) if (i !== 28) w.push(ri(0x35, i, 28, i * 4));
  for (i = 0; i < 16; i++) w.push(ri(0x39, i, 28, 128 + i * 8));
  for (i = 1; i < 32; i++) if (i !== 28) w.push(0x2C | i << 8 | (-i * 99) << 13);
  for (i = 0; i < 16; i++) w.push(r3(0x73, i, 5, 0));
  w.push(ri(0x94, 0, 0, 0x12));
  for (i = 1; i < 32; i++) if (i !== 28) w.push(ri(0x30, i, 28, i * 4));
  for (i = 0; i < 16; i++) w.push(ri(0x38, i, 28, 128 + i * 8));
  w.push(0x96 | 28 << 8 | 7 << 13, 0x92);
  return w;
})();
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
  put(cpu, CODE, words); put(cpu, DATA, init.slice(0, 600)); put(cpu, HANDLER, handler);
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
  s = Math.imul(seed + n, 2654435761) >>> 0;
  var wild = rnd(3) > 0, words = program(wild), init = [], user = rnd(4) === 0 ? 2 : 0, i, bad = null, often = rnd(2) === 0;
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
