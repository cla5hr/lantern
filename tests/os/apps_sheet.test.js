'use strict';
// The sums behind Tally: formulas, how numbers are shown, names of cells that move, files.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var img = C.compile('tests/os/apps_sheet.tlw'), check = process.argv.indexOf('--check') >= 0, bad = 0, n = 0;
function run(text) { var r = U.run(img, { stdin: text, check: check }); if (r.error) { console.log(r.error, r.trace.join('\n')); process.exit(1); } return Buffer.from(r.out, 'latin1').toString(); }
function is(what, got, want) { n++; if (got !== want) { bad++; if (bad < 30) console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); } }
var base = ['A1 3', 'A2 4', 'A3 1.50', 'A4 pears', 'A5 1,234.50', 'A6 12%', 'B1 =A1+A2', 'B2 =SUM(A1:A3)', 'B3 -7', "B4 '12", 'B5 Plums', 'B6 0.1'];
var F = [['=1+2*3', '7'], ['=(1+2)*3', '9'], ['=-2^2', '-4'], ['=2^3^2', '512'], ['=2^-1', '0.5'], ['=A1', '3'], ['=a1+a2', '7'], ['=B1*2', '14'], ['=B2', '8.50'], ['=A3*2', '3.00'], ['=A1/A2', '0.75'], ['=1/3', '0.3333333333'], ['=0.1+0.2', '0.3'], ['=A5', '1234.50'], ['=A6*100', '12'], ['=50%*A2', '2'],
  ['=SUM(A1:A4)', '8.50'], ['=SUM(A1:A3, 10, B1)', '25.50'], ['=AVERAGE(A1:A2)', '3.5'], ['=MIN(A1:B3)', '-7.00'], ['=MAX(A1:A3)', '4.00'], ['=COUNT(A1:A6)', '5'], ['=COUNTA(A1:A9)', '6'], ['=MEDIAN(3,1,2)', '2'], ['=MEDIAN(4,1,2,3)', '2.5'], ['=PRODUCT(2,3,4)', '24'], ['=SUM(D1:D9)', '0'],
  ['=IF(A1>2,"yes","no")', 'yes'], ['=IF(A1>5,"yes","no")', 'no'], ['=IF(A1>5,1)', '0'], ['=IF(A1=3, 1, 1/0)', '1'], ['=IF(A1=4, 1/0, 2)', '2'], ['=IF(A1=3, 1/0, 2)', '! divided by 0'], ['=IF(1/0, 1, 2)', '! divided by 0'], ['=A4&" and "&B5', 'pears and Plums'], ['="a ""b"""', 'a "b"'], ['=A1&A3', '31.50'], ['="a"="A"', '1'], ['="a"<"b"', '1'], ['=1<>1', '0'], ['=3>=3', '1'],
  ['=ROUND(2.345, 2)', '2.35'], ['=ROUND(-2.5, 0)', '-3'], ['=ROUND(1234, -2)', '1200'], ['=ROUND(2, 2)', '2.00'], ['=ABS(B3)', '7'], ['=SQRT(16)', '4'], ['=SQRT(-1)', '! root of a negative number'], ['=INT(-1.5)', '-2'], ['=MOD(7,3)', '1'], ['=MOD(-1,3)', '2'], ['=MOD(1,0)', '! divided by 0'], ['=AND(1,A1>2)', '1'], ['=OR(0,0)', '0'], ['=NOT(0)', '1'], ['=POWER(2,10)', '1024'], ['=LN(1)', '0'], ['=LOG(1000)', '3'], ['=LOG(8,2)', '3'], ['=SIN(PI()/2)', '1'], ['=COS(0)', '1'], ['=PI()', '3.141592654'],
  ['=LEN(A4)', '5'], ['=UPPER(A4)', 'PEARS'], ['=LOWER(B5)', 'plums'], ['=LEFT(A4,2)', 'pe'], ['=RIGHT(A4,2)', 'rs'], ['=MID(A4,2,3)', 'ear'], ['=LEFT(A4,99)', 'pears'], ['=RIGHT(A4,99)', 'pears'], ['=TRIM("  a ")', 'a'], ['=LEN("äö")', '2'], ['=LEFT("äöü",2)', 'äö'],
  ['=SUMIF(A1:A3,">2")', '7'], ['=SUMIF(A1:A2,">3",B1:B2)', '8.50'], ['=COUNTIF(A1:A6,">=3")', '3'], ['=COUNTIF(A4:B5,"pears")', '1'], ['=COUNTIF(A1:A2,"<>3")', '1'], ['=A9', '0'], ['=A9&"x"', 'x'], ['=B4', '12'], ['=B4+1', '13'], ['=A4+1', '! not a number'], ['=1/0', '! divided by 0'], ['=C1', '! it needs itself'], ['=NOPE(1)', '! unknown function'], ['=nope', '! unknown name'], ['=1+', '! not finished'], ['=(1', '! ) is missing'], ['="a', '! " is missing'], ['=1 2', '! I don\'t understand this'], ['=SUM()', '0'], ['=ABS()', '! something is missing in ( )'], ['=SUM(A1:', '! a range looks like A1:B9'], ['=AVERAGE(C5:C9)', '! nothing to average'],
  ['=$A$1+$A2', '7'], ['=ZZ1', '! no such cell'], ['=A3000', '! no such cell'], ['=1e3', '1000'], ['=1.2.3', '! not a number'], ['=123456789*1000', '123456789000'], ['=2^40', '1099511627776'], ['=-0.0000001', '-1E-7'.toLowerCase()], ['=999999999.999', '999999999.999'], ['=0*-1', '0'], ['=TRUE', '1'], ['=' + '('.repeat(5000) + '1', null], ['=' + '-'.repeat(5000) + '1', null], ['=' + 'ABS('.repeat(3000) + '1', null],
  ['7', '7'], ['1.50', '1.50'], ['1,234', '1234'], ['12%', '12%'], ['-5', '-5'], ['+5', '5'], ['3e5', '300000'], ['1,23', '1,23'], ['12-13', '12-13'], ['12:30', '12:30'], ['1e5-3', '1e5-3'], ['3E5', '300000'], ['-', '-'], ['.5', '0.5'], ['%', '%'], ['hello', 'hello'], ["'=1+1", '=1+1'], ['=', '=']];
var out = run(base.join('\n') + '\n' + F.map(function (f) { return 'C1 ' + f[0] + '\n?C1\n'; }).join('')).split('\n');
F.forEach(function (f, i) { if (f[1] === null) { n++; if (!/^! /.test(out[i])) { bad++; console.log('FAIL deep: ' + out[i]); } } else is(f[0].slice(0, 60), out[i], f[1]); });
// a chain, rings, and the order of cells doesn't matter
is('a long chain', run('A1 1\n' + Array.from({ length: 250 }, function (_, i) { return 'A' + (i + 2) + ' =A' + (i + 1) + '+1'; }).join('\n') + '\n?A251\n'), '251\n');
is('a chain from below', run('A1500 1\n' + Array.from({ length: 1499 }, function (_, i) { return 'A' + (i + 1) + ' =A' + (i + 2) + '+1'; }).join('\n') + '\n?A1200\n?A1\n'), '301\n1500\n');
is('a ring', run('A1 =B1\nB1 =C1\nC1 =A1\nD1 =A1+1\nE1 5\n?A1\n?B1\n?C1\n?D1\n?E1\nC1 2\n?D1\n'), '! it needs itself\n! it needs itself\n! it needs itself\n! it needs itself\n5\n3\n');
is('names move', run('>1 1 0 0 =A1+$A1+A$1+$A$1\n>-1 0 0 0 =A1+A2\n>1 0 3 0 =SUM(A1:A9)+A2+A3\n>-1 0 3 0 =A2+A3+A4\n>0 -1 0 2 =A1+B1+C1\n>1 1 0 0 ="A1"&LOG10&A1\n>1 1 0 0 plain A1\n'),
  '=B2+$A2+B$1+$A$1\n=gone+A1\n=SUM(A1:A10)+A2+A4\n=A2+gone+A3\n=A1+gone+B1\n="A1"&LOG10&B2\nplain A1\n');
is('a range keeps what is left of it', run('>-1 0 9 0 =SUM(A1:A9)\n>-1 0 1 0 =SUM(A1:$A$9)\n>-1 0 9 0 =SUM(A9:A1)\n>-3 0 5 0 =SUM(A2:B6)+A6\n>-9 0 1 0 =SUM(A2:A3)\n>0 -1 0 3 =SUM(A1:C4)\n>0 -1 0 1 =SUM(B1:C4)\n'),
  '=SUM(A1:A8)\n=SUM(A1:$A$8)\n=SUM(A8:A1)\n=SUM(A2:B4)+gone\n=SUM(gone:gone)\n=SUM(A1:B4)\n=SUM(A1:B4)\n');
// files
is('a file with two lines in a cell', run('<\na,"b\r\nc",d\n'), 'a,"b\nc",d\n');
is('a file', run('<\nname,price\n"Pears, ripe",1.50\n"a ""b""",=B2*2\n\n,,5\n'), 'name,price\n"Pears, ripe",1.50\n"a ""b""",=B2*2\n\n,,5\n');
is('semicolons', run('<\na;b,c;d\r\n1;2;3\r\n'), 'a,"b,c",d\n1,2,3\n');
is('tabs', run('<\na\tb\n1\t2'), 'a,b\n1,2\n');
is('with a mark in front', run('<\n\uFEFFa,b\n'), 'a,b\n');
is('no file at all', run('<\n'), '');
// noise: nothing may crash
var seed = 5; function rnd(k) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % k; }
var bits = ['A1', 'B2', 'C3', '$A$1', 'A1:C3', 'SUM(', 'IF(', 'MID(', 'LEFT(', 'COUNTIF(', 'ROUND(', 'MEDIAN(', ')', '(', ',', ';', '+', '-', '*', '/', '^', '&', '%', '=', '<', '>', '"', '"x"', '1', '2.5', '1e9', '1e300', ' ', '.', ':', 'é', "'"], lines = [];
for (var i = 0; i < 3000; i++) { var s = rnd(12) ? '=' : ''; for (var k = 1 + rnd(9); k--;) s += bits[rnd(bits.length)]; lines.push('ABC'[rnd(3)] + (1 + rnd(3)) + ' ' + s); if (i % 7 === 0) lines.push('?' + 'ABC'[rnd(3)] + (1 + rnd(3))); }
n++; run(lines.join('\n') + '\n');
console.log('sheet: ' + (n - bad) + ' of ' + n + ' checks passed');
process.exitCode = bad ? 1 : 0;
