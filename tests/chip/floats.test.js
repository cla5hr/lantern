'use strict';
// The float unit of the chip (chip/float.v) against the numbers of JavaScript itself: every float instruction, with random and with
// nasty values: halfway between two numbers, close to infinity, to the smallest number, to whole numbers, sums that cancel out.
//   node tests/chip/floats.test.js [cases per instruction] [seed]
var path = require('path'), sim = require('../../chip/sim.js'), isa = require('../../host/isa.js'), rint = require('../../host/cpu.js').rint;
var N = +process.argv[2] || 40000, s = (+process.argv[3] || 1) >>> 0, chip = sim.load([path.join(__dirname, '../../chip/float.v')], { top: 'wick_float', stop: 'done' });
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
var f = new Float64Array(1), u = new BigUint64Array(f.buffer), w = new Uint32Array(f.buffer), g = new Float32Array(1), gu = new Uint32Array(g.buffer);
function bits(hi, lo) { w[1] = hi; w[0] = lo; return f[0]; }
function word() { return (rnd(65536) << 16 | rnd(65536)) >>> 0; }
var NICE = [0, -0, 1, -1, 0.5, 1.5, 2.5, 3, 10, 0.1, Infinity, -Infinity, NaN, 5e-324, -5e-324, 2.2250738585072014e-308, 2.225073858507201e-308, 1.7976931348623157e308, -1.7976931348623157e308,
  4503599627370496, 4503599627370495.5, 9007199254740992, 9007199254740993, 2147483647, 2147483647.5, 2147483648, -2147483648, -2147483648.5, -2147483649, 4294967295, 4294967295.5, 4294967296, 18446744073709552000,
  3.4028234663852886e38, 3.4028235677973366e38, 1.401298464324817e-45, 7.006492321624085e-46, 1.1754943508222875e-38, 1.1754942106924411e-38, 16777217, 16777219, 1.0000001192092896, 1.0000000596046448];
function digits() { var k = rnd(6); return k < 2 ? [rnd(1 << 20), word()] : k === 2 ? [0, 0] : k === 3 ? [0xFFFFF, 0xFFFFFFFF - rnd(4)] : k === 4 ? [rnd(1 << 20) & rnd(1 << 20) & rnd(1 << 20), 0] : [0, rnd(4)]; }
function number(near) { // near: an exponent to stay close to, or -1
  var k = rnd(12), d = digits();
  if (k === 0) return NICE[rnd(NICE.length)];
  var e = near >= 0 && k < 9 ? near + rnd(120) - 60 : k < 3 ? rnd(2048) : k < 5 ? rnd(80) : k < 6 ? 2047 - rnd(80) : 1023 + rnd(140) - 70;
  return bits(((rnd(2) << 31) | Math.max(0, Math.min(2047, e)) << 20 | d[0]) >>> 0, d[1]);
}
function exponent(x) { f[0] = x; return w[1] >>> 20 & 2047; }
var ops = [
  ['fadd', 2, function (a, b) { return a + b; }], ['fsub', 2, function (a, b) { return a - b; }], ['fmul', 2, function (a, b) { return a * b; }], ['fdiv', 2, function (a, b) { return a / b; }],
  ['fmin', 2, Math.min], ['fmax', 2, Math.max], ['fsqrt', 1, Math.sqrt], ['fneg', 1, function (a) { return -a; }], ['fabs', 1, Math.abs], ['ffloor', 1, Math.floor], ['fceil', 1, Math.ceil], ['ftrunc', 1, Math.trunc],
  ['frint', 1, rint], ['fmov', 1, function (a) { return a; }], ['fsgl', 1, Math.fround], ['feq', 2, function (a, b) { return a === b ? 1 : 0; }], ['flt', 2, function (a, b) { return a < b ? 1 : 0; }], ['fle', 2, function (a, b) { return a <= b ? 1 : 0; }],
  ['fitod', 0, function (a) { return a | 0; }], ['futod', 0, function (a) { return a >>> 0; }],
  ['fdtoi', 1, function (a) { return (a !== a ? 0 : a >= 2147483647 ? 2147483647 : a <= -2147483648 ? -2147483648 : a | 0) >>> 0; }], ['fdtou', 1, function (a) { return a !== a || a <= 0 ? 0 : a >= 4294967295 ? 4294967295 : a >>> 0; }], ['fdtoim', 1, function (a) { return (a | 0) >>> 0; }],
  ['fsw', 1, function (a) { g[0] = a; return gu[0]; }]
];
var bad = 0, cases = 0, ticks = [];
function hex(x) { f[0] = x; return '0x' + u[0].toString(16) + ' (' + x + ')'; }
ops.forEach(function (o) {
  var code = isa.byName[o[0]].op, t0 = chip.ticks, whole = /^(feq|flt|fle|fdto)/.test(o[0]), i, n = o[0] === 'fmov' ? 1000 : N; chip.set('op', code);
  for (i = 0; i < n; i++) {
    var a = o[1] ? number(-1) : rnd(3) ? word() : [0, 1, -1, 0x80000000, 0x7FFFFFFF, 0xFFFFFFFF, 3][rnd(7)] >>> 0, b = o[1] === 2 ? number(rnd(4) ? exponent(a) : -1) : 0, x, y;
    if (o[0] === 'fmul' && rnd(3) === 0) { f[0] = a; b = bits((rnd(2) << 31 | Math.max(0, Math.min(2046, 1023 - (exponent(a) - 1023) - 1023 + rnd(60) - 40 + 1023 - 1023)) << 20 | rnd(1 << 20)) >>> 0, word()); }   // products around the smallest number
    if (o[0] === 'fsqrt' && rnd(4) === 0) { a = Math.abs(a); a = a * a; if (rnd(2)) { f[0] = a; u[0] += BigInt(rnd(3)); a = f[0]; } }                  // squares and their neighbours
    if (/^f(floor|ceil|trunc|rint|dto)/.test(o[0]) && rnd(2)) a = (word() - (rnd(2) ? 2147483648 : 0)) / Math.pow(2, rnd(34)) * (rnd(8) ? 1 : 1048576 * rnd(4096));
    chip.set('go', 1); if (o[1]) { f[0] = a; chip.set('a', u[0]); f[0] = b; chip.set('b', u[0]); } else chip.set('ia', a | 0);
    chip.run(100, true); y = o[2](a, b); cases++;
    if (whole) x = chip.get('iy'); else if (o[0] === 'fsw') { x = Number(chip.get('y')); if (y > 0x7F800000 && (y & 0x7FFFFFFF) > 0x7F800000) y = x > 0x7F800000 ? x : -1; } else { u[0] = chip.get('y'); x = f[0]; }
    if (!Object.is(x, y) && bad++ < 12) console.log('WRONG ' + o[0] + ' ' + (o[1] ? hex(a) : a) + (o[1] === 2 ? ', ' + hex(b) : '') + ' is ' + (whole || o[0] === 'fsw' ? y : hex(y)) + ', the chip says ' + (whole || o[0] === 'fsw' ? x : hex(x)));
    chip.set('go', 0); chip.run(1);
  }
  ticks.push(o[0].slice(1) + ' ' + ((chip.ticks - t0) / n).toFixed(1));
});
console.log(ticks.join(', ') + ' ticks');
console.log('floats of the chip: ' + (cases - bad) + ' of ' + cases + ' results equal to JavaScript, ' + ops.length + ' instructions');
process.exitCode = bad ? 1 : 0;
