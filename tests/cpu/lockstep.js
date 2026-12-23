'use strict';
// Generates random Wick programs and runs them on both engines, comparing the final
// registers, memory and trap. Usage: node tests/cpu/lockstep.js [programs] [seed]
// Large runs are split across worker processes with disjoint seed ranges.
var isa = require('../../host/isa.js'), asm = require('../../toolchain/asm.js');
var Cpu = require('../../host/cpu.js').Cpu, Jit = require('../../host/jit.js').Jit;
var N = +process.argv[2] || 400, seed = +process.argv[3] || 1;
if (N > 600 && !process.env.LOCKSTEP_CHILD) {
  var W = Math.min(+process.env.LANTERN_JOBS || 8, Math.ceil(N / 300)), per = Math.ceil(N / W), left = W, failed = false;
  for (var q = 0; q < W; q++) (function (q) {
    require('child_process').execFile(process.execPath, [__filename, per, seed + q * per],
      { env: Object.assign({}, process.env, { LOCKSTEP_CHILD: '1' }) }, function (err, out) {
        process.stdout.write(out); if (err) failed = true;
        if (--left === 0) process.exit(failed ? 1 : 0);
      });
  })(q);
  return;
}
var s = 0;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
var CONST = [0, 1, -1, 2, 7, 31, 32, 255, 256, 65535, 0x7fffffff, -0x80000000, 0x12345678, -12345];
var DATA = 0x900000, DLEN = 4096;
// registers a program may use freely: a0-a7, t0-t4, s0-s9; s10 = data base, s11 = loop counters
var ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
function rn() { return rnd(20) === 0 ? 0 : pick(ALL); }
function rf() { return rnd(14); }
var R3 = 'add sub mul mulh mulhu and or xor shl shr sar rotl seq sne slt sltu sle sleu min max'.split(' ');
var RI = 'addi muli andi ori xori shli shri sari slti sltui seqi snei sgti sgtui'.split(' ');
var R2 = 'clz ctz popc sxb sxh zxh'.split(' ');
var F3 = 'fadd fsub fmul fdiv fmin fmax'.split(' '), F2 = 'fsqrt fneg fabs ffloor fceil ftrunc frint fmov fsgl'.split(' ');
function program() {
  var out = [], label = 0, depth = 0, fnCount = 1 + rnd(3), inFn = 0;
  function p(x) { out.push(x); }
  function straight(n) {
    for (var i = 0; i < n; i++) {
      var k = rnd(100);
      if (k < 30) p({ op: pick(R3), a: rn(), b: rn(), c: rn() });
      else if (k < 50) p({ op: pick(RI), a: rn(), b: rn(), imm: rnd(2) ? rnd(64) - 32 : rnd(16384) - 8192 });
      else if (k < 54) p({ op: pick(R2), a: rn(), b: rn() });
      else if (k < 58) p({ op: 'li', a: rn(), imm: rnd(2) ? pick(CONST) : (rnd(65536) << 16 | rnd(65536)) });
      else if (k < 60) p({ op: 'lis', a: rn(), imm: rnd(524288) - 262144 });
      else if (k < 62) p({ op: 'sel', a: rn(), b: rn(), c: rn(), d: rn() });
      else if (k < 65) { var c = rn(); if (rnd(8)) p({ op: 'ori', a: c, b: c, imm: 1 }); if (c === 0 && rnd(6)) continue; p({ op: pick(['div', 'divu', 'rem', 'remu']), a: rn(), b: rn(), c: c }); }
      else if (k < 72) p({ op: pick(['lw', 'lh', 'lhu', 'lb', 'lbu']), a: rn(), b: 26, imm: rnd(DLEN - 8) });
      else if (k < 79) p({ op: pick(['sw', 'sh', 'sb']), a: rn(), b: 26, imm: rnd(DLEN - 8) });
      else if (k < 83) { var x = pick(ALL); p({ op: 'andi', a: x, b: x, imm: 255 }); p({ op: pick(['lwx', 'lhx', 'lhux', 'lbx', 'lbux', 'swx', 'shx', 'sbx']), a: rn(), b: 26, c: x }); }
      else if (k < 85) p({ op: pick(['fitod', 'futod']), a: rf(), b: rn() });
      else if (k < 90) p({ op: pick(F3), a: rf(), b: rf(), c: rf() });
      else if (k < 93) p({ op: pick(F2), a: rf(), b: rf() });
      else if (k < 95) p({ op: pick(['feq', 'flt', 'fle']), a: rn(), b: rf(), c: rf() });
      else if (k < 97) p({ op: pick(['fdtoi', 'fdtou', 'fdtoim']), a: rn(), b: rf() });
      else if (k < 98) p({ op: pick(['fst', 'fld', 'fsw', 'flw']), a: rf(), b: 26, imm: rnd(DLEN - 8) });
      else if (k < 99) { p({ op: 'addi', a: 9, b: 26, imm: rnd(1000) }); p({ op: 'addi', a: 10, b: 26, imm: rnd(1000) }); p({ op: 'lis', a: 11, imm: rnd(300) }); p({ op: pick(['mcpy', 'mset', 'msetw']), a: 9, b: 10, c: 11 }); }
      else { var y = pick(ALL); if (rnd(4)) p({ op: 'andi', a: y, b: y, imm: 63 }); p({ op: 'lis', a: 9, imm: 64 }); if (y !== 9) p({ op: 'chk', a: y, b: 9 }); }
    }
  }
  function body(d) {
    var n = 1 + rnd(4);
    for (var i = 0; i < n; i++) {
      straight(rnd(7));
      var k = rnd(12), l = 'L' + label++;
      if (d > 4) continue;
      if (k < 3) { p({ op: pick(['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu']), a: rn(), b: rn(), target: l }); body(d + 1); p({ label: l }); }
      else if (k < 5) { p({ op: pick(['beq', 'bne', 'blt', 'bge']), a: rn(), b: rn(), target: l }); body(d + 1); p({ op: 'j', target: l + 'e' }); p({ label: l }); body(d + 1); p({ label: l + 'e' }); }
      else if (k < 8) { // counted loop, counter kept in the frame
        var slot = 8 + d * 4;
        p({ op: 'lis', a: 27, imm: 1 + rnd(d > 1 ? 4 : 40) }); p({ op: 'sw', a: 27, b: 30, imm: slot });
        p({ label: l }); body(d + 1);
        if (rnd(4) === 0) p({ op: pick(['beq', 'blt']), a: rn(), b: rn(), target: l + 'x' });
        p({ op: 'lw', a: 27, b: 30, imm: slot }); p({ op: 'addi', a: 27, b: 27, imm: -1 }); p({ op: 'sw', a: 27, b: 30, imm: slot });
        p({ op: 'bne', a: 27, b: 0, target: l }); p({ label: l + 'x' });
      } else if (k < 9) {
        var x = pick(ALL), m = 1 + rnd(5), t = [];
        p({ op: 'andi', a: x, b: x, imm: 7 });
        for (var j = 0; j < m; j++) t.push(l + 'c' + rnd(m));
        p({ op: 'switch', a: x, table: t }); straight(2); p({ op: 'j', target: l + 'z' });
        for (j = 0; j < m; j++) { p({ label: l + 'c' + j }); straight(rnd(4)); if (rnd(3)) p({ op: 'j', target: l + 'z' }); }
        p({ label: l + 'z' });
      } else if (k < 11 && inFn + 1 < fnCount) {
        var callee = 'F' + (inFn + 1 + rnd(fnCount - inFn - 1));
        if (rnd(3)) p({ op: 'call', sym: callee }); else { p({ op: 'li', a: 11, sym: callee }); p({ op: 'callr', a: 11 }); }
        define(false);
      }
    }
  }
  function define(ret) { // give undefined registers a value again
    for (var i = 0; i < ALL.length; i++) if (ALL[i] < 16 && (ALL[i] > 2)) p({ op: 'addi', a: ALL[i], b: pick([1, 2, 16, 17, 18]), imm: i });
    for (i = 1; i < 8; i++) p({ op: 'fitod', a: i, b: 1 });
  }
  var fns = [];
  for (inFn = 0; inFn < fnCount; inFn++) {
    out = [];
    p({ op: 'addi', a: 30, b: 30, imm: -64 }); p({ op: 'sw', a: 31, b: 30, imm: 0 }); p({ op: 'sw', a: 27, b: 30, imm: 4 });
    for (var i = 9; i < 14; i++) p({ op: 'addi', a: i, b: 1 + rnd(8), imm: i });
    body(0);
    if (inFn === 0) { p({ op: 'sys', imm: 1 }); }
    p({ op: 'lw', a: 31, b: 30, imm: 0 }); p({ op: 'lw', a: 27, b: 30, imm: 4 }); p({ op: 'addi', a: 30, b: 30, imm: 64 }); p({ op: 'ret' });
    fns.push(out);
  }
  return fns;
}
function link(fns) {
  var base = isa.RAM_START, at = base, syms = {}, objs = [], words = [];
  fns.forEach(function (f, i) { var o = asm.assemble(f, 'F' + i); o.base = at; syms['F' + i] = at; at += (o.size + 15) & -16; objs.push(o); });
  objs.forEach(function (o) {
    o.relocs.forEach(function (r) { if (r.call) o.words[r.at >> 2] = 0x57 | ((syms[r.sym] - o.base - r.at) >> 2) << 8; else o.words[r.at >> 2] = syms[r.sym]; });
    o.words.forEach(function (w, i) { words[(o.base - base + i * 4) >> 2] = w; });
  });
  return words;
}
var a = new Cpu({ ram: 16 * 1024 * 1024 }), b = new Cpu({ ram: 16 * 1024 * 1024, jit: Jit });
function run(cpu, words, init, maxRounds) {
  cpu.reset(isa.RAM_START);
  if (cpu.jit) { cpu.jit.invalidate(isa.RAM_START, 0x40000); cpu.count.fill(200, isa.RAM_START >> 2, (isa.RAM_START + words.length * 4) >> 2); }
  for (var i = 0; i < words.length; i++) cpu.M32[(isa.RAM_START - isa.BASE >> 2) + i] = words[i] | 0;
  for (i = 0; i < DLEN / 4 + 600; i++) cpu.M32[(DATA - isa.BASE >> 2) + i] = init[i];
  for (i = 1; i < 26; i++) cpu.M32[i] = init[i + 100];
  for (i = 0; i < 16; i++) cpu.F64[16 + i] = init[i + 50] / 3;
  cpu.M32[26] = DATA; cpu.M32[27] = 0; cpu.M32[30] = 0xA00000; cpu.M32[31] = 0;
  var done = false;
  cpu.onSys = function () { done = true; cpu.stop = true; };
  var rounds = 0;
  while (!done && cpu.halted === null && rounds++ < maxRounds) cpu.run(20000);
  return { done: done, trap: cpu.halted, rounds: rounds };
}
var traps = 0, slow = 0, regions = 0;
for (var n = 0; n < N; n++) {
  s = Math.imul(seed + n, 2654435761) >>> 0;
  var fns = program(), words = link(fns), init = [];
  for (var i = 0; i < 2000; i++) init.push(rnd(3) === 0 ? pick(CONST) : (rnd(65536) << 16 | rnd(65536)));
  var ra = run(a, words, init, 600), rb = ra.done || ra.trap ? run(b, words, init, 200000) : null, bad = null; // the engines count budget differently
  if (!ra.done && !ra.trap) { slow++; continue; }
  if (ra.trap) {
    traps++;
    if (!rb.trap || rb.trap.cause !== ra.trap.cause || (ra.trap.cause !== 2 && (rb.trap.epc !== ra.trap.epc || rb.trap.info !== ra.trap.info))) bad = 'trap ' + JSON.stringify(ra) + ' vs ' + JSON.stringify(rb);
  } else {
    if (!rb.done) bad = 'did not finish ' + JSON.stringify(rb);
    for (i = 1; i < 32 && !bad; i++) if (i !== 28 && i !== 14 && i !== 15 && i !== 31 && a.M32[i] !== b.M32[i]) bad = 'r' + i + ' ' + a.M32[i] + ' vs ' + b.M32[i];
    for (i = 0; i < 16 && !bad; i++) if (!Object.is(a.F64[16 + i], b.F64[16 + i])) bad = 'f' + i + ' ' + a.F64[16 + i] + ' vs ' + b.F64[16 + i];
  }
  for (i = 0; i < DLEN / 4 && !bad; i++) { var o = (DATA - isa.BASE >> 2) + i; if (a.M32[o] !== b.M32[o] && !(a.F32[o] !== a.F32[o] && b.F32[o] !== b.F32[o]) && !(a.F64[o >> 1] !== a.F64[o >> 1] && b.F64[o >> 1] !== b.F64[o >> 1])) bad = 'mem+' + i * 4 + ' ' + isa.hex(a.M32[o]) + ' vs ' + isa.hex(b.M32[o]); }
  if (bad) {
    console.log('rounds: interpreter ' + ra.rounds + ', translator ' + rb.rounds);
    console.log('MISMATCH program ' + (seed + n) + ': ' + bad);
    if (process.argv[4]) for (i = 0; i < words.length; i++) if (words[i] !== undefined) console.log((isa.RAM_START + i * 4).toString(16) + '  ' + isa.disasm(words[i], isa.RAM_START + i * 4, words[i + 1]));
    process.exit(1);
  }
}
console.log('cpu lockstep: ' + (N - slow) + '/' + N + ' programs identical on both engines (' + traps + ' ended in the same trap, ' + slow + ' skipped as too long); ' + b.jit.stats.regions + ' regions translated');
