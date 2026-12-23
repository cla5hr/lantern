'use strict';
// A page that scripts change must look like one that was made like that: random pages, random changes, compared pixel by pixel.
//   node tests/web/layout_change.test.js [first page [pages [check]]]
var path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), random = require('./layout/random.js');
var first = +process.argv[2] || 1, many = +process.argv[3] || 60, img = C.compile(path.join(__dirname, 'layout_change.tlw')), bad = 0, kept = 0, done = 0;
var styles = random.styles(60);
['color:red', 'background:gold', 'opacity:.5', 'transform:translate(3px,4px)', 'color:#08c;opacity:.9', 'visibility:hidden', 'display:none', 'width:50px', 'z-index:3', 'position:relative;left:3px'].forEach(function (s) { styles.push(s, s); });
function run(from, n, check) {
  var list = []; for (var i = from; i < from + n; i++) list.push('@@@\n' + random.page(i) + '\n');
  var r = U.run(img, { args: [], stdin: styles.join('\n') + '\n' + list.join(''), check: check, limit: 50000 });
  if (r.error) { bad++; console.log('FAIL pages from ' + from + ': ' + r.error + '\n  ' + r.trace.slice(0, 8).join('\n  ')); }
  r.out.split('\n').forEach(function (l) { var m = /^kept (\d+)/.exec(l); if (m) { kept += +m[1]; done++; } else if (/^page/.test(l)) { bad++; if (bad < 12) console.log('FAIL from ' + from + ', ' + l.slice(0, 300)); } });
}
if (process.argv[4] === 'check') run(first, many, true); else { for (var s = first; s < first + many; s += 20) run(s, Math.min(20, first + many - s), false); if (!process.argv[2]) run(1000, 2, true); }
console.log('changed pages: ' + done + ' random pages with 14 changes each, ' + kept + ' times the boxes were kept, ' + bad + ' differ from a layout from scratch');
process.exitCode = bad ? 1 : 0;
