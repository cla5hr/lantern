'use strict';
// C programs with random damage: words left out, doubled, swapped, cut off. cc may say what it likes, but it must not fall, hang or use wrong memory.
// node tests/c/broken.test.js [programs] [seed]
var fs = require('fs'), os = require('os'), path = require('path'), cc = require('../../tools/cc.js'), DIR = path.join(__dirname, 'programs'), N = +process.argv[2] || 110, seed = +process.argv[3] || 1, x = seed * 7919 + 1;
function rnd(n) { x = Math.imul(x, 1103515245) + 12345 | 0; return (x >>> 8) % n; }
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-c-')), from = fs.readdirSync(DIR).filter(function (f) { return /\.c$/.test(f); }).map(function (f) { return fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r/g, ''); }), bad = 0, fine = 0, small = ['(', ')', '{', '}', ';', ',', '*', '&', '[', ']', '=', '#', '##', '\\\n', '"', "'", '0x', '1e', '...', 'struct', 'int', 'sizeof', 'typedef', 'case', '__VA_ARGS__', '\n#define F(', '\n#if ', '\n#include ', '/*', '\0', '\xff', '99999999999', 'L"', 'static', 'enum', 'goto', '?', ':', '->', '.'];
for (var i = 0; i < N; i++) {
  var t = from[rnd(from.length)].split(/(\s+|\b)/), k = 1 + rnd(4);
  if (rnd(3) === 0) { var a = rnd(t.length), b = a + rnd(400); t = t.slice(0, 30).concat(t.slice(a, b)); }
  while (k--) { var p = rnd(t.length), q = rnd(t.length); switch (rnd(6)) { case 0: t.splice(p, 1 + rnd(4)); break; case 1: t.splice(p, 0, t[q]); break; case 2: var s = t[p]; t[p] = t[q]; t[q] = s; break; case 3: t.splice(p, 0, small[rnd(small.length)]); break; case 4: t[p] = small[rnd(small.length)]; break; default: if (rnd(4) === 0) t.length = p; } }
  var file = path.join(tmp, 'e.c'); fs.writeFileSync(file, t.join(''), 'latin1');
  var r = cc.cc(['check', cc.here(file)], { check: i % 4 === 0, ram: 64 << 20, limit: 20000, cwd: cc.here(tmp) });
  if (r.code === 0) fine++;
  if (r.error || (r.code !== 0 && !/error: /.test(r.out + r.log))) { bad++; fs.writeFileSync(path.join(__dirname, '../../build/broken' + i + '.c'), t.join(''), 'latin1'); console.log('program ' + i + ' (build/broken' + i + '.c): code ' + r.code + ' ' + (r.out + r.log).slice(0, 700)); }
}
// far too much of everything: an answer with a place, not a full stack or memory
function R(s, n) { return s.repeat(n); }
var K = 20000, deep = [R('(', K) + '1' + R(')', K), R('-(', K) + 'a' + R(')', K), 'a' + R('+a', K * 2), R('a=', K) + '0', R('f(', K) + '0' + R(')', K), R('p[', K) + '0' + R(']', K), R('({', K) + '1;' + R('})', K)].map(function (e) { return 'int f(int a) { int *p = &a; return ' + e + '; }'; }).concat([
  'void f(int a) {' + R('switch (a) { case 1:', K) + R('}', K) + '}', 'int ' + R('(', K * 2) + 'x' + R(')', K * 2) + ';', R('struct {', K * 2) + 'int a; ' + R('} x;', K * 2), '#if ' + R('(', K) + '1' + R(')', K) + '\n#endif\nint x;', '#define F(x) x\nint x = ' + R('F(', K) + '1' + R(')', K) + ';',
  '#define A0 1+1\n' + Array.from({ length: 40 }, function (x, i) { return '#define A' + (i + 1) + ' A' + i + '+A' + i + '\n'; }).join('') + 'int x = A40;', 'int a[100000000] = { [0 ... 99999999] = 1 };']), answered = 0;
deep.forEach(function (t, i) {
  var file = path.join(tmp, 'e.c'); fs.writeFileSync(file, t + '\n');
  var r = cc.cc(['check', cc.here(file)], { ram: 256 << 20, limit: 20000, cwd: cc.here(tmp) }), s = r.out + r.log;
  if (!r.error && (r.code === 0 || /:\d+:\d+: error: this /.test(s))) answered++; else { bad++; console.log('deep program ' + i + ': code ' + r.code + ' ' + s.slice(0, 300)); }
});
fs.rmSync(tmp, { recursive: true });
console.log('damaged C programs: ' + (N + deep.length - bad) + ' of ' + (N + deep.length) + ' were answered properly (' + fine + ' had no mistake, ' + answered + ' were nested deeply)');
process.exitCode = bad ? 1 : 0;
