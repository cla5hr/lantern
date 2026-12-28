'use strict';
// Every instruction of spec/cpu.md on the chip, one after the other, with the values that are most likely to go wrong, beside the reference.
// Loads and stores at all eight alignments and across the borders of cache lines; jumps forwards and backwards; words that are no instructions.
var isa = require('../../host/isa.js'), Follow = require('../../chip/chip.js').Follow, f = new Follow({ ram: 1 << 20, portIn: function (p) { return p * 1000003 | 0; } }), B = f.board;
var CODE = isa.RAM_START, DATA = 0x100000, done = {}, runs = 0, count = 0, fail = 0, s = 7;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function r3(op, a, b, c, d) { return op | a << 8 | b << 13 | c << 18 | (d | 0) << 23; }
function ri(op, a, b, i) { return op | a << 8 | b << 13 | i << 18; }
function li(r, v) { return [0x2D | r << 8, v | 0]; }
var INT = [0, 1, -1, 2, 3, 7, 31, 32, 33, 255, 0x8000, 0xFFFF, 0x10000, 0x7FFFFFFF, -0x80000000, -0x7FFFFFFF, 0x12345678, -12345, 0x55555555, 0xAAAAAAAA | 0];
var FL = [0, -0, 1, -1, 0.5, 1.5, 2.5, -2.5, NaN, Infinity, -Infinity, 5e-324, 2.2250738585072014e-308, 1.7976931348623157e308, 2147483647.5, -2147483649, 4294967295.5, 4503599627370495.5, 0.1, 3.4028235e38, 1e-46, -1e10, 1e300, 0.3333333333333333];
// Runs words from CODE on until the machine stops; data: what lies at DATA; wants: how it has to end
function run(names, words, want, setup) {
  words = words.concat([0x91 | 77 << 8]); runs++;
  B.M32.fill(0, 0, 1024); f.cpu.M32.fill(0, 0, 1024); f.load(CODE, words); var data = []; for (var i = 0; i < 600; i++) data.push(Math.imul(i + 3, 0x9E3779B1)); f.load(DATA, data);
  for (i = 0; i < 32; i++) B.R[i] = i ? Math.imul(i, 0x01010101) : 0; for (i = 0; i < 16; i++) B.F[i] = FL[i]; if (setup) setup();
  B.sim.set('slow', rnd(9)); B.sim.set('rough', rnd(2)); f.start(CODE);
  try {
    var end = f.run(3000000); if (end !== 'halt') throw f.differ('it ends with ' + end); f.compare(CODE, DATA + 4096);
    if (B.halted.cause !== (want || 5) || (!want && B.halted.info !== 77)) throw f.differ('it ends with ' + JSON.stringify(B.halted));
  } catch (e) { fail++; console.log('FAIL ' + names + ': ' + (e.differs ? e.message : e.stack)); }
  count += f.count; names.split(' ').forEach(function (n) { done[n] = true; });
}
function pairs(g) { var w = []; INT.forEach(function (a) { INT.forEach(function (b) { w = w.concat(li(9, a), li(10, b), g(a, b)); }); }); return w; }
isa.T.forEach(function (t) {
  var op = t[0], n = t[1], k = t[3], w = [], i;
  if (t[2] === 'abc' && k === 'Iii' && op < 0x20) run(n, pairs(function (a, b) { return /^(div|rem)/.test(n) && b === 0 ? [] : [r3(op, 11, 9, 10), r3(op, 9, 9, 10), r3(op, 10, 10, 9 + (b === 0 || a === 0 ? 1 : 0) * (/^(div|rem)/.test(n) ? 0 : 1)), r3(op, 0, 9, 10), r3(0x01, 12, 0, 0)].slice(0, /^(div|rem)/.test(n) ? 1 : 5); }));
  else if (t[2] === 'ab' && k === 'Ii') { INT.forEach(function (a) { w = w.concat(li(9, a), [r3(op, 11, 9, 0), r3(op, 9, 9, 0), r3(op, 0, 9, 0)]); }); for (i = 0; i < 32; i++) w = w.concat(li(9, 1 << i), [r3(op, 11, 9, 0)], li(9, -1 << i), [r3(op, 11, 9, 0)], li(9, -1 >>> i), [r3(op, 11, 9, 0)]); run(n, w); }
  else if (n === 'sel') run(n, pairs(function () { return [r3(op, 11, 9, 10, 5), r3(op, 11, 0, 10, 9), r3(op, 9, 10, 9, 10), r3(op, 0, 9, 10, 9)]; }));
  else if (t[2] === 'abi' && k === 'Ii' && op < 0x30) { INT.forEach(function (a) { w = w.concat(li(9, a)); [0, 1, -1, 5, 31, 32, 63, 255, 4095, 8191, -8192, -33].forEach(function (i) { w.push(ri(op, 11, 9, i), ri(op, 0, 9, i)); }); w.push(ri(op, 9, 9, 3), ri(op, 9, 9, -3)); }); run(n, w); }
  else if (n === 'lis') run(n, [0, 1, -1, 262143, -262144, 77].map(function (i) { return op | 9 << 8 | i << 13; }));
  else if (n === 'li') run(n, [].concat.apply([], INT.map(function (a) { return li(9, a).concat(li(0, a), li(10, a), [r3(1, 11, 10, 9)]); })));
  else if (t[2] === 'mem') { // every alignment, over the border of a line, and the next instruction needs the value at once
    for (i = 24; i < 72; i++) w.push(ri(op, 9, 20, i), k[0] === 'I' ? r3(1, 11, 9, 9) : r3(0x60, 3, 9, 9), ri(0x30, 12, 20, i & ~3), ri(op, 9, 20, i + 256)); w.push(ri(op, 10, 20, -8192), ri(op, 0, 20, 8191));
    run(n, li(20, DATA + 8192 - 8192 + 2048).concat(li(20, DATA), li(9, 0x8899AABB)).concat(w.slice(0, -2)));
  } else if (t[2] === 'abc' && op >= 0x3C && op < 0x48) { for (i = 8; i < 56; i++) w = w.concat(li(10, i), [r3(op, 9, 20, 10), r3(op, 9, 20, 0), ri(0x30, 12, 20, i * 4)]); run(n, li(20, DATA + 1).concat(li(9, 0x8899AABB), w, li(20, DATA), w)); }
  else if (t[2] === 'bra') run(n, pairs(function (a, b) { return [ri(op, 9, 10, 2), ri(0x20, 11, 11, 1), ri(op, 10, 9, 2), ri(0x20, 11, 11, 2)]; }).concat([0x2C | 9 << 8, 0x2C | 10 << 8 | 9 << 13, ri(0x20, 9, 9, 1), ri(op, 9, 10, 2), 0x56 | 2 << 8, 0x56 | 3 << 8, ri(0x54, 9, 10, -4), 0x20]));  // the last eight: a loop
  else if (/^f(add|sub|mul|div|min|max)$/.test(n)) { FL.forEach(function (a, i) { FL.forEach(function (b, j) { w.push(ri(0x38, 1, 20, i * 8), ri(0x38, 2, 20, j * 8), r3(op, 3, 1, 2), r3(op, 1, 1, 2), r3(op, 2, 3, 1)); }); }); floats(n, w); }
  else if (/^f(eq|lt|le)$/.test(n)) { FL.forEach(function (a, i) { FL.forEach(function (b, j) { w.push(ri(0x38, 1, 20, i * 8), ri(0x38, 2, 20, j * 8), r3(op, 9, 1, 2), r3(op, 0, 1, 2)); }); }); floats(n, w); }
  else if (k === 'Ff' || k === 'If') { FL.forEach(function (a, i) { if (/^fget/.test(n) && a !== a) return; w.push(ri(0x38, 1, 20, i * 8), r3(op, 9, 1, 0), r3(op, 1, 1, 0)); }); floats(n, w); }
  else if (n === 'fitod' || n === 'futod') run(n, [].concat.apply([], INT.map(function (a) { return li(9, a).concat([r3(op, 3, 9, 0), r3(0x60, 4, 3, 3)]); })));
  else if (n === 'fmake') run(n, [r3(op, 3, 9, 10), r3(0x78, 11, 3, 0), r3(0x79, 12, 3, 0)]);
  else if (n === 'chk') { run(n, li(9, 5).concat(li(10, 6), [r3(op, 9, 10, 0)], li(10, -1), [r3(op, 9, 10, 0)])); [[5, 5], [6, 5], [-1, 5], [0, 0], [3, -1 - 0x7FFFFFFF]].forEach(function (p) { run(n, li(9, p[0]).concat(li(10, p[1]), [r3(op, 9, 10, 0)]), (p[0] >>> 0) < (p[1] >>> 0) ? 5 : 4); }); }
  else if (/^m(cpy|setw?)$/.test(n)) { [0, 1, 3, 4, 31, 32, 33, 100].forEach(function (c) { for (i = 0; i < 4; i++) w = w.concat(li(1, DATA + 64 + i), li(2, DATA + 70 - c + i * 7), li(3, c), [r3(op, 1, 2, 3), ri(0x30, 9, 1, 0)]); }); run(n, w); }
});
function floats(n, w) { f.load(DATA + 2048, Array.from(new Int32Array(Float64Array.from(FL).buffer))); var l = f.load; f.load = function (a, d) { if (a === DATA) return; l.call(f, a, d); }; run(n, li(20, DATA + 2048).concat(w)); f.load = l; }
// ---- jumps ----
var F1 = CODE + 256; // a function at a multiple of 16: adds 3 to a0
function withF(w) { while (w.length < 63) w.push(0x20); return w.slice(0, 63).concat([0x91 | 77 << 8, ri(0x20, 1, 1, 3), 0x5A]); }
run('j call ret', withF([0x56 | 2 << 8, 0, 0x57 | 62 << 8, 0x57 | 61 << 8, ri(0x20, 1, 1, 100), 0x57 | 59 << 8]));
run('callr jr', withF(li(9, F1).concat([0x58 | 9 << 8, 0x58 | 9 << 8], li(10, CODE + 40 + 3), [0x59 | 10 << 8, 0, 0, 0])));
[F1 + 4, F1 + 1, 0x810000, -16, 0x7FFFFFF0].forEach(function (t) { run('callr', withF(li(9, t).concat([0x58 | 9 << 8])), 2); });
run('callr', li(9, 0).concat([0x58 | 9 << 8]), 1); run('jr', li(9, 0x12345678).concat([0x59 | 9 << 8]), 1); run('ret', li(31, -4).concat([0x5A]), 1);
[0, 1, 2, 3, 4, -1].forEach(function (v) { run('switch', li(9, v).concat([0x5B | 9 << 8 | 4 << 13, 20, 28, 36, 40, ri(0x20, 1, 1, 1), 0x56 | 6 << 8, ri(0x20, 1, 1, 2), 0x56 | 4 << 8, ri(0x20, 1, 1, 4), ri(0x20, 1, 1, 8)])); });
run('switch', [0x2C | 9 << 8 | 3 << 13, ri(0x20, 9, 9, -1), 0x5B | 9 << 8 | 3 << 13, 16, -4, -4, 0x20]);            // backwards
// ---- those of the system ----
run('sys', [0x90 | 1234 << 8], 6); run('sys', [0x90 | -1 << 8], 6); run('brk', [0x91 | -5 << 8], 5); run('hint', [ri(0x99, 9, 10, 1), ri(0x99, 9, 10, 4)]);
run('in out', [ri(0x94, 9, 0, 5), ri(0x94, 9, 9, 7), ri(0x94, 0, 0, 6), ri(0x95, 9, 0, 1), ri(0x95, 9, 9, -1), ri(0x35, 9, 20, 0), ri(0x95, 9, 0, 0x44), ri(0x30, 10, 20, 0)], 0, function () { B.R[20] = DATA; });
var regs = []; for (var q = 0; q < 11; q++) regs = regs.concat(li(9, q === 0 ? 0 : 0x01010101 * (q + 1)), [0x97 | 9 << 8 | q << 13, 0x96 | 10 << 8 | q << 13]); for (q = 0; q < 12; q++) regs.push(0x96 | 11 << 8 | q << 13); run('rds wrs', regs.concat(li(9, 0), [0x97 | 9 << 8 | 6 << 13]));
run('eret', li(9, CODE + 40).concat([0x97 | 9 << 8 | 2 << 13], li(9, 4), [0x97 | 9 << 8 | 1 << 13, 0x92, 0, 0, 0, 0x96 | 10 << 8 | 0 << 13]));
B.pending = 1; run('wfi', [0x93, ri(0x20, 1, 1, 1)]); B.pending = 0;
run('fencei', [ri(0x56, 0, 0, 0) | 6 << 8, 0, 0, 0, 0, 0].concat(li(9, CODE + 13 * 4), li(10, ri(0x20, 1, 1, 50)), [ri(0x35, 10, 9, 0), r3(0x98, 9, 20, 0), 0x20, 0], [ri(0x20, 1, 1, 1)]));
// ---- what is no instruction ----
for (var x = 0, none = 0; x < 256; x++) if (!isa.byOp[x]) { none++; run('', [0x12345600 | x], 1); }
var missing = isa.T.map(function (t) { return t[1]; }).filter(function (n) { return !done[n]; }); if (missing.length) { fail++; console.log('FAIL not tested: ' + missing.join(' ')); }
console.log('instructions of the chip: ' + (isa.T.length - missing.length) + ' of ' + isa.T.length + ' and ' + none + ' unknown words, ' + runs + ' programs with ' + count + ' instructions beside the reference, ' + fail + ' failed'); process.exitCode = fail ? 1 : 0;
