'use strict';
// Makes flit/b_libm.bin, the tables behind flit/b_libm.tlw, with exact integer arithmetic.
// node tests/js/lib/mklibm.js [OUT]
var fs = require('fs'), path = require('path');
var P = 1400n, ONE = 1n << P;                    // fixed point with 1400 bits
function mul(a, b) { return (a * b) >> P; }
function div(a, b) { return (a << P) / b; }
function atanInv(n) { var x = ONE / BigInt(n), n2 = BigInt(n * n), s = 0n, k = 1n, sg = 1n; while (x) { s += sg * (x / k); x /= n2; k += 2n; sg = -sg; } return s; }
var PI = 4n * (4n * atanInv(5) - atanInv(239));
function log1p(x) { var t = x, s = 0n, k = 1n; while (t) { s += t / k; t = -mul(t, x); k++; if (t === -1n) break; } return s; }       // |x| < 1/2
function atanhInv(n) { var x = ONE / BigInt(n), n2 = BigInt(n * n), s = 0n, k = 1n; while (x) { s += x / k; x /= n2; k += 2n; } return s; }
var LN2 = 2n * atanhInv(3);
function exp(x) { var t = ONE, s = 0n, k = 1n; while (t) { s += t; t = mul(t, x) / k; k++; if (t === -1n) break; } return s; }
function sincos(x) { var t = x, s = 0n, c = 0n, u = ONE, k = 1n; while (t || u) { c += u; s += t; u = -mul(t, x) / (k + 1n); t = mul(u, x) / (k + 2n); k += 2n; if (abs(t) < 2n && abs(u) < 2n) break; } return [s, c]; }
function abs(x) { return x < 0n ? -x : x; }
function atan(x) { // |x| <= 1, through halving the angle three times
  var h = 0; while (h < 4) { x = div(x, ONE + sqrt(ONE + mul(x, x))); h++; }
  var t = x, s = 0n, k = 1n, x2 = mul(x, x); while (abs(t) > 1n) { s += t / k; t = -mul(t, x2); k += 2n; } return s << 4n;
}
function sqrt(a) { var n = a << P, x = 1n << BigInt(n.toString(2).length + 1 >> 1); for (;;) { var y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }
function num(x) { // nearest double
  if (x === 0n) return 0; var neg = x < 0n; if (neg) x = -x; var len = x.toString(2).length, sh = len - 53; if (sh < 0) sh = 0;
  var q = x >> BigInt(sh), r = x - (q << BigInt(sh)), half = sh ? 1n << BigInt(sh - 1) : 1n; if (sh && (r > half || (r === half && (q & 1n)))) q++;
  var v = Number(q), e = sh - Number(P); while (e < -900) { v *= Math.pow(2, -900); e += 900; } v *= Math.pow(2, e); return neg ? -v : v;
}
function fix(d) { var f = 0; while (d !== Math.floor(d)) { d *= 2; f++; } return (BigInt(d) << P) >> BigInt(f); }
function dd(x) { var h = num(x); return [h, num(x - fix(h))]; }
function cut(x, bits) { var n = BigInt(abs(x).toString(2).length - bits); return num((x >> n) << n); }        // the leading bits of x
var out = [];
function add() { for (var i = 0; i < arguments.length; i++) out.push(arguments[i]); }
// 0: constants
var a = cut(LN2 / 64n, 32), b = LN2 / 64n - fix(a); add(a); add.apply(null, dd(b));                          // 0-2 ln2/64 in three parts
var h1 = cut(PI / 2n, 33), r1 = PI / 2n - fix(h1), h2 = cut(r1, 33), r2 = r1 - fix(h2); add(h1, h2); add.apply(null, dd(r2));   // 3-6 pi/2 in four parts
add.apply(null, dd(PI)); add.apply(null, dd(PI / 2n));                                                        // 7-10
add.apply(null, dd(div(ONE, LN2))); var LN10 = LN2 * 3n + log1p(ONE / 4n); add.apply(null, dd(div(ONE, LN10)));                   // 11-14
var l1 = cut(LN2, 40); add(l1); add.apply(null, dd(LN2 - fix(l1)));                                          // 15-17 ln2: 40 bits, then the rest
while (out.length < 20) out.push(0);
var i, t;
for (i = 0; i < 64; i++) add.apply(null, dd(exp(LN2 * BigInt(i) / 64n)));                                    // 20: 2^(i/64)
for (i = 0; i <= 128; i++) {                                                                                 // 148: for m in [0.6875, 1.375], i = (m - 0.6875) * 186..: see below
  var m = 0.6875 + (i + 0.5) * 0.6875 / 128, c = Math.round(256 / m) / 256; if (Math.abs(m - 1) < 0.0035) c = 1;
  add(c); add.apply(null, dd(-(c === 1 ? 0n : log1p(fix(c - 1)))));
}
for (i = 0; i <= 52; i++) { t = sincos(ONE * BigInt(i) / 64n); add.apply(null, dd(t[0])); add.apply(null, dd(t[1])); }            // 535
for (i = 0; i <= 64; i++) add.apply(null, dd(i ? atan(ONE * BigInt(i) / 64n) : 0n));                         // 747
var tables = Buffer.from(new Float64Array(out).buffer);
var TWO_PI = div(2n * ONE, PI), w = new Uint32Array(40);                                                     // 877: 2/pi, 32 bits a word, most significant first
for (i = 0; i < 40; i++) w[i] = Number((TWO_PI >> (P - 32n * BigInt(i + 1))) & 0xFFFFFFFFn);
var all = Buffer.concat([tables, Buffer.from(w.buffer)]);
fs.writeFileSync(process.argv[2] || path.join(__dirname, '../../../flit/b_libm.bin'), all);
console.log(out.length + ' numbers, ' + all.length + ' bytes');
