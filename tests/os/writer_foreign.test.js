'use strict';
// Writer and the files of others (apps/writer/docx.tlw, web.tlw, mark.tlw): there and back, and damaged ones. The ones made to take all time and memory: writer_floods.test.js.
var fs = require('fs'), os = require('os'), path = require('path');
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/writer_foreign.tlw'), bad = 0, good = 0, all = 0;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-'));
// rounds, what (see the program), with memory checks, megabytes
[[1, 6, true], [200, 0], [200, 1], [200, 2], [300, 3], [8, 0, true], [8, 1, true], [8, 2, true], [12, 3, true], [1, 5, true]].forEach(function (t) {
  var r = U.run(img, { args: [String(t[0]), String(t[1])], root: root, check: !!t[2], stack: 256 << 10, ram: (t[3] || 160) << 20 }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log('what ' + t[1] + ':\n' + Buffer.from(r.out, 'latin1').toString().slice(-3000), r.error || '', (r.trace || []).slice(0, 12).join('\n')); }
  if (m) { good += +m[1]; all += +m[2]; }
});
fs.rmSync(root, { recursive: true, force: true });
console.log('Writer, files of others: ' + good + ' of ' + all + ' checks passed');
process.exitCode = bad ? 1 : 0;
