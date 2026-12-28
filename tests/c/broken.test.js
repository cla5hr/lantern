'use strict';
// C programs with random damage: words left out, doubled, swapped, cut off. cc may say what it likes, but it must not fall, hang or use wrong memory.
// node tests/c/broken.test.js [programs] [seed]
var fs = require('fs'), os = require('os'), path = require('path'), cc = require('../../tools/cc.js'), DIR = path.join(__dirname, 'programs'), N = +process.argv[2] || 150, seed = +process.argv[3] || 1, x = seed * 7919 + 1;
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
fs.rmSync(tmp, { recursive: true });
console.log('damaged C programs: ' + (N - bad) + ' of ' + N + ' were answered properly (' + fine + ' had no mistake)');
process.exitCode = bad ? 1 : 0;
