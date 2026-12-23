'use strict';
// The calculator's sums: fixed examples, and the functions compared with JavaScript's.
var path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var img = C.compile('tests/os/apps_sum.tlw'), bad = 0, n = 0;
function run(lines, check) { var r = U.run(img, { stdin: lines.join('\n') + '\n', check: check }); if (r.error) { console.log(r.error, r.trace.join('\n')); process.exit(1); } return r.out.split('\n'); }
function fail(m) { if (++bad < 20) console.log('FAIL ' + m); }
var fixed = [['1+2*3', '7'], ['(1+2)*3', '9'], ['0.1+0.2', '0.3'], ['2^3^2', '512'], ['-2^2', '-4'], ['2^-1', '0.5'], ['200+10%', '220'], ['200-10%', '180'], ['200*10%', '20'], ['50%', '0.5'], ['5!', '120'], ['2π', '6.28318530718'],
  ['3(4+5)', '27'], ['√16+1', '5'], ['sqrt(2)^2', '2'], ['sin 30', '0.5'], ['cos(60)', '0.5'], ['tan(45)', '1'], ['sin(180)', '0'], ['asin(1)', '90'], ['log(1000)', '3'], ['ln(e)', '1'], ['7/0', 'infinite'], ['0/0', 'not a number'], ['1,5+1', '2.5'], ['1,000+1', '1001'], ['1,234,567.5', '1234567.5'], ['12,50*2', '25'], ['0,125', '0.125'], ['1,2345', '1.2345'], ['1234,567', '1234.567'], ['2*10,000', '20000'], ["1'000+1", '1001'],
  ['1e3+1', '1001'], ['2×3÷4−1', '0.5'], ['(2+3', '5'], ['~sin(pi/2)', '1'], ['12/3/2', '2'], ['2*-3', '-6'], ['--4', '4'], ['1/3', '0.333333333333'], ['123456789*1000', '123456789000'], ['', '?'], ['1+', '?'], ['abc', '?'], ['1..2', '?'], [')', '?'], ['2 3', '?'], ['('.repeat(500), '?'], ['-'.repeat(500) + '1', '?']];
var out = run(fixed.map(function (f) { return f[0]; }), true);
fixed.forEach(function (f, i) { n++; var got = out[i] === '?' ? '?' : out[i].slice(out[i].indexOf(' ') + 1); if (got !== f[1]) fail(f[0].slice(0, 40) + ' gave ' + got + ', not ' + f[1]); });
var seed = 9; function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
var F = { sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, asin: Math.asin, acos: Math.acos, ln: Math.log, exp: Math.exp }, lines = [], want = [], names = [];
Object.keys(F).forEach(function (f) { for (var i = 0; i < 60; i++) { var x = f === 'asin' || f === 'acos' ? rnd() * 2 - 1 : f === 'ln' ? Math.pow(10, rnd() * 40 - 20) : f === 'exp' ? rnd() * 60 - 30 : (rnd() * 2 - 1) * Math.pow(10, i % 4); x = +x.toFixed(9) || 0.5; lines.push('~' + f + '(' + x + ')'); want.push(F[f](x)); names.push(f + '(' + x + ')'); } });
for (var i = 0; i < 60; i++) { var a = +(rnd() * 20).toFixed(4) + 0.1, b = +(rnd() * 12 - 6).toFixed(4); lines.push('~' + a + '^' + b); want.push(Math.pow(a, b)); names.push(a + '^' + b); }
lines = lines.map(function (l) { return l.replace(/e([-+])/g, 'e$1'); });
run(lines, false).slice(0, lines.length).forEach(function (l, i) { n++; var v = +l.split(' ')[0], d = Math.abs(v - want[i]) / Math.max(Math.abs(want[i]), 1e-3); if (!(d < 1e-12)) fail(names[i] + ' = ' + v + ', not ' + want[i]); });
console.log((n - bad) + ' of ' + n + ' sums right');
process.exitCode = bad ? 1 : 0;
