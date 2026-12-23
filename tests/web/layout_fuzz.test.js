'use strict';
// Random pages with random styles: laid out and painted with memory checks, at once and in tiles.
// Nothing may stop the program, take for ever or depend on how the window is cut up.
// Usage: node tests/web/layout_fuzz.test.js [seed [pages]]
var path = require('path'), fs = require('fs'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var first = +process.argv[2] || 1, many = +process.argv[3] || 40, page = require('./layout/random.js').page;
// Letters in a scaled box are drawn sharp only if nothing lies over them, which a tile can't always see (Moth doesn't paint
// in tiles): so does the page still depend on its tiles when nothing is scaled or turned?
function soft(i) {
  var h = page(i), k = h.replace(/transform:(rotate|scale)[^;"]*/g, 'transform:translate(20px,-50%)');
  return k !== h && /tiles 0\b/.test(U.run(img, { args: [], stdin: '300 200 ' + (i % 3 ? 0 : 150) + '\n---\n' + k + '\n', limit: 30000 }).out);
}
var scaled = 0, img = C.compile(path.join(__dirname, 'paint_probe.tlw')), again = C.compile(path.join(__dirname, 'layout_probe.tlw')), texts = 0, kept = 0, done = 0, bad = 0, t0 = Date.now(), slow = 0;
for (var s = first; s < first + many && (process.argv[3] || Date.now() - t0 < 30000); s += 5) {
  var list = [], input; for (var i = s; i < Math.min(s + 5, first + many); i++) list.push(i);
  input = list.map(function (i) { return '300 200 ' + (i % 3 ? 0 : 150) + '\n---\n' + page(i) + '\n'; }).join('@@@\n');
  var t = Date.now(), r = U.run(img, { args: [], check: true, stdin: input, limit: 30000 }), parts = r.out.split(/^case \d+\n/m).slice(1);
  slow = Math.max(slow, Date.now() - t);
  done += parts.length - (r.error ? 1 : 0);
  if (r.error) { bad++; console.log('FAIL page ' + list[parts.length - 1] + ': ' + r.error + '\n  ' + r.trace.slice(0, 8).join('\n  ')); }
  // a changed text: the layout that keeps the boxes must be the same as one from scratch
  var u = U.run(again, { args: [], check: true, stdin: list.map(function (i) { return '300 200\nagain 6\n---\n' + page(i) + '\n'; }).join('@@@\n'), limit: 50000 }), q = u.out.split(/^case \d+\n/m).slice(1);
  if (u.error) { bad++; console.log('FAIL page ' + list[q.length - 1] + ' with changed texts: ' + u.error + '\n  ' + u.trace.slice(0, 8).join('\n  ')); }
  q.forEach(function (p, i) { var m = /(\d+) texts, (\d+) kept, (\d+) differ/.exec(p); if (m) { texts += +m[1]; kept += +m[2]; if (+m[3]) { bad++; console.log('FAIL page ' + list[i] + ': changed texts, ' + m[0] + '\n' + p.slice(p.indexOf('? again'), p.indexOf(m[0])).slice(0, 900)); } } });
  parts.forEach(function (p, i) { var m = /(.*)tiles (\d+)/.exec(p); if (m && +m[2] && soft(list[i])) scaled++; else if (m && +m[2]) { bad++; console.log('FAIL page ' + list[i] + ': depends on the tiles, ' + m[0]); } });
}
if (process.argv[4]) fs.writeFileSync(process.argv[4], page(first));
console.log('layout fuzz: ' + done + ' random pages, ' + texts + ' changed texts (' + kept + ' without new boxes), ' + bad + ' failures, ' + scaled + ' depend on tiles only through scaled boxes, five pages took at most ' + slow + ' ms');
process.exitCode = bad ? 1 : 0;
