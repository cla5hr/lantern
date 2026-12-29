'use strict';
// The terminal of Burrow (apps/burrow/glass.tlw): what codes of a VT100 do, as a list of small cases, and then noise: random codes and bytes
// with the size changing in between, on a machine that checks every access to memory.   node tests/linux/glass.test.js [cases of noise] [seed]
var C = require('../../toolchain/compile.js'), run = require('../../host/usermode.js').run, fs = require('fs'), path = require('path');
var count = +process.argv[2] || 400, seed = +process.argv[3] || 1, dir = path.join(__dirname, '../../build/tmp-linux'), E = '\x1b[';
// [name, columns, rows, what comes, the rows (- = scrolled out at the top; the empty ones at the end may be left out), row and column of the cursor, more]
var CASES = [
  ['text', 20, 4, 'hello\r\nworld', ['|hello', '|world'], 1, 5],
  ['a full row, and one more', 20, 4, 'abcdefghijklmnopqrst' + 'u', ['|abcdefghijklmnopqrst', '|u'], 1, 1],
  ['a full row waits', 20, 4, 'abcdefghijklmnopqrst\r\nx', ['|abcdefghijklmnopqrst', '|x'], 1, 1],
  ['scrolls into the past', 20, 4, '1\r\n2\r\n3\r\n4\r\n5\r\n6', ['-1', '-2', '|3', '|4', '|5', '|6'], 3, 1],
  ['backspace, tab, return', 20, 4, 'abc\b\bX\tY\rZ', ['|ZXc     Y'], 0, 1],
  ['goes somewhere', 20, 4, E + '3;5Hx' + E + 'Hy' + E + '2;Hz', ['|y', '|z', '|    x'], 1, 1],
  ['moves stop at the edges', 20, 4, E + '99B' + E + '99Cx' + E + '99A' + E + '99Dy', ['|y', '|', '|', '|                   x'], 0, 1],
  ['clears the end of a row, its start, all of it', 20, 4, 'abcdef' + E + '3D' + E + 'K\r\nabcdef' + E + '3D' + E + '1K\r\nabcdef' + E + '2K', ['|abc', '|    ef'], 2, 6],
  ['clears below and above', 20, 4, 'a\r\nb\r\nc\r\nd' + E + '3;1H' + E + 'J' + E + '1;1H' + E + '1J', ['|', '|b'], 0, 0],
  ['all, and the past', 20, 4, '1\r\n2\r\n3\r\n4\r\n5' + E + '2J' + E + '3J', [], 3, 1],
  ['puts in and takes out letters', 20, 4, 'abcdef' + E + '1;3H' + E + '2@' + E + '5C' + E + 'P\r\nabcdef\r' + E + '3X', ['|ab  cde', '|   def'], 1, 0],
  ['puts in and takes out rows', 20, 5, 'a\r\nb\r\nc\r\nd' + E + '2;1H' + E + 'L' + E + '4;1H' + E + 'M', ['|a', '|', '|b', '|d'], 3, 0],
  ['a region scrolls, the rest stays', 20, 5, 'a\r\nb\r\nc\r\nd\r\ne' + E + '2;4r' + E + '4;1H\nX', ['|a', '|c', '|d', '|X', '|e'], 3, 1],
  ['a region from the top keeps the past', 20, 5, 'a\r\nb\r\nc\r\nd\r\ne' + E + '1;3r' + E + '3;1H\nX', ['-a', '|b', '|c', '|X', '|d', '|e'], 2, 1],
  ['backwards over the top', 20, 4, 'a\r\nb' + E + 'H\x1bMX', ['|X', '|a', '|b'], 0, 1],
  ['colours', 20, 4, E + '1;31mA' + E + '0;44mB' + E + '38;5;200mC' + E + '38;2;255;0;0;49mD' + E + '7mE' + E + 'mF', ['|{17,1,0}A{32,0,4}B{48,200,4}C{16,196,0}D{24,196,0}E{0,0,0}F'], 0, 6],
  ['bright colours', 20, 4, E + '91;102mA' + E + '39;49mB', ['|{48,9,10}A{0,0,0}B'], 0, 2],
  ['empty places take the background', 20, 4, E + '44mA' + E + 'K' + E + 'm', ['|{32,0,4}A'], 0, 1],
  ['notes the place', 20, 4, 'ab\x1b7' + E + '4;4Hc\x1b8d' + E + 's' + E + '3;3He' + E + 'uf', ['|abdf', '|', '|  e', '|   c'], 0, 4],
  ['the second screen', 20, 4, 'one' + E + '?1049h' + E + 'Htwo', ['|two'], 0, 3, { second: true }],
  ['and back', 20, 4, 'one' + E + '?1049htwo\r\n\n\n\n\n' + E + '?1049l!', ['|one!'], 0, 4],
  ['hidden, other arrows', 20, 4, E + '?25l' + E + '?1h', [], 0, 0, { hide: true, keys: true }],
  ['tells where it is', 20, 4, 'abc' + E + '6n' + E + '5n' + E + 'c', ['|abc'], 0, 3, { reply: 'ESC[1;4RESC[0nESC[?6c' }],
  ['Linux asks for the size like this', 80, 25, '\x1b7\x1b[r' + E + '999;999H' + E + '6n\x1b8', [], 0, 0, { reply: 'ESC[25;80R' }],
  ['lines', 20, 4, '\x1b(0lqk\x1b(Bq', ['|\u250c\u2500\u2510q'], 0, 4],
  ['other alphabets', 20, 4, 'gr\u00fc\u00df \u20ac \u0416', ['|gr\u00fc\u00df \u20ac \u0416'], 0, 8],
  ['wide signs take two places', 20, 4, '\u4f60\u597d!', ['|\u4f60\u597d!'], 0, 5],
  ['half of a wide sign goes with it', 20, 4, '\u4f60\u597d' + E + '1;2Hx', ['| x\u597d'], 0, 2],
  ['broken letters', 20, 4, Buffer.from([0x61, 0xc3, 0x41, 0xff, 0x80, 0x62]), ['|a\u2592A\u2592\u2592b'], 0, 6],
  ['a title, unknown codes and texts leave nothing', 20, 4, '\x1b]0;Name\x07a\x1b]8;;x\x1b\\b\x1bP1$r\x1b\\c' + E + '>4;2md' + E + '?9999he' + E + '12;34zf', ['|abcdef'], 0, 6, { title: 'Name' }],
  ['a code in pieces with a letter inside it', 20, 4, 'ab' + E + '1\r;2Hc', ['|ac'], 0, 2],
  ['rings', 20, 4, 'a\x07b', ['|ab'], 0, 2, { bell: true }],
  ['repeats', 20, 4, 'x' + E + '4b', ['|xxxxx'], 0, 5],
  ['no wrapping', 20, 4, E + '?7l' + 'abcdefghijklmnopqrstuvwxyz', ['|abcdefghijklmnopqrsz'], 0, 19],
  ['inserts', 20, 4, 'world\r' + E + '4hhello ' + E + '4l', ['|hello world'], 0, 6],
  ['tab stops', 20, 4, E + '3g' + E + '5G\x1bH\ra\tb\tc', ['|a   b              c'], 0, 19],
  ['starts anew', 20, 4, 'abc' + E + '31m\x1bcd', ['|d'], 0, 1]
];
function rng(s) { s = Math.imul(s, 0x9E3779B1) | 1; return function (n) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) % n; }; }
function noise(r) {
  var s = [], n = 200 + r(3000);
  function num() { return [0, 1, 2, r(30), r(300), 9999, 99999999][r(7)]; }
  while (s.length < n) {
    var t = r(12), k = '';
    if (t < 5) { for (k = '', t = r(40); t >= 0; t--) k += String.fromCharCode(32 + r(95)); } else if (t < 6) k = '\r\n'.repeat(1 + r(9)); else if (t < 7) k = ['\u4f60', '\u0416', '\u20ac', '\u0301', '\u{1f600}'][r(5)].repeat(1 + r(30));
    else if (t < 8) { for (t = r(9); t >= 0; t--) s.push(r(256)); continue; }
    else if (t < 9) k = '\x1b' + ['7', '8', 'D', 'E', 'M', 'H', 'c', '(0', '(B', ']0;abc\x07', 'Pxyz\x1b\\'][r(11)];
    else { k = E + (r(5) ? '' : '?'); for (t = r(4); t > 0; t--) k += num() + ';'; k += num() + 'ABCDEFGHJKLMPSTX@`abcdefghlmnrsu'[r(33)]; if (k[2] === '?') k = E + '?' + [1, 6, 7, 25, 47, 1047, 1048, 1049, 2004][r(9)] + 'hl'[r(2)]; }
    s.push.apply(s, Buffer.from(k));
  }
  return Buffer.from(s);
}
function pack(list) { return Buffer.concat(list.map(function (c) { var b = Buffer.from(c[2]), h = Buffer.alloc(12); h.writeInt32LE(c[0], 0); h.writeInt32LE(c[1], 4); h.writeInt32LE(b.length, 8); return Buffer.concat([h, b, Buffer.alloc(-b.length & 3)]); })); }
fs.mkdirSync(dir, { recursive: true });
var built = C.compile('tests/linux/glass.tlw'), good = 0, file = path.join(dir, 'glass-' + process.pid + '.bin');
function go(list, how) {
  fs.writeFileSync(file, pack(list)); var r = run(built, { args: [path.basename(file), how], root: dir, check: true, limit: 100000 });
  return { out: Buffer.from(r.out, 'latin1').toString(), bad: r.error || r.code ? (r.error || 'code ' + r.code) + '\n  ' + (r.trace || []).join('\n  ') : '' };
}
var a = go(CASES.map(function (c) { return [c[1], c[2], c[3]]; }), 'show'), parts = a.out.split(/^case \d+\n/m).slice(1);
CASES.forEach(function (c, i) {
  var m = c[7] || {}, l = (parts[i] || '').split('\n').filter(Boolean), end = l.pop(), rows = l.slice(); while (rows.length && rows[rows.length - 1] === '|') rows.pop();
  var want = c[4].slice(); while (want[want.length - 1] === '|') want.pop();
  var line = 'at ' + c[5] + ' ' + c[6] + ' ' + !!m.hide + ' ' + !!m.keys + ' ' + !!m.second + ' [' + (m.reply || '') + '] ' + !!m.bell + ' ' + (m.title || '');
  if (rows.join('\n') === want.join('\n') && end === line) good++; else console.log('FAIL ' + c[0] + '\n  should be ' + JSON.stringify(want) + ' ' + line + '\n  but it is ' + JSON.stringify(rows) + ' ' + end);
});
if (a.bad) console.log('FAIL ' + a.bad);
var r = rng(seed), list = []; for (var i = 0; i < count; i++) list.push([20 + r(100), 4 + r(40), noise(r)]);
var b = go(list, 'fuzz'), lived = !b.bad && b.out.indexOf(count + ' cases') >= 0; if (!lived) console.log('FAIL noise, seed ' + seed + ': ' + b.bad);
fs.unlinkSync(file);
console.log('burrow\'s terminal: ' + good + ' of ' + CASES.length + ' cases as they should be, ' + (lived ? count : 0) + ' of ' + count + ' texts of noise without harm'); process.exit(good === CASES.length && lived && !a.bad ? 0 : 1);
