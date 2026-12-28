'use strict';
// Makers of random Wick programs, for the tests that run two engines side by side: lockstep.js, wild.test.js, tests/chip.
// Each call gives a maker with a dice of its own; seed(n) sets it, and from then on everything is the same every time.
var isa = require('../../host/isa.js'), asm = require('../../toolchain/asm.js');

// Programs as a compiler would write them: functions, loops, switches, calls.
function compiled() {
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
  return { seed: function (n) { s = n >>> 0; }, rnd: rnd, pick: pick, program: program, link: link, CONST: CONST, DATA: DATA, DLEN: DLEN };
}

// Instructions that no compiler would write: jumps to anywhere, addresses at the ends of memory, instructions that write instructions.
function wild() {
  var s = 0;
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
  return { seed: function (n) { s = n >>> 0; }, rnd: rnd, pick: pick, word: word, program: program, handler: handler, EDGE: EDGE, FLOATS: FLOATS, RAM: RAM, TOP: TOP, CODE: CODE, DATA: DATA, SAVE: SAVE, HANDLER: HANDLER, WORDS: WORDS };
}
module.exports = { compiled: compiled, wild: wild };
