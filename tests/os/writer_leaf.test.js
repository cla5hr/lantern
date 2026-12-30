'use strict';
// The files of Writer (apps/writer/leaf.tlw, spec/leaf.md): random texts there and back, and thousands of damaged files.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), fs = require('fs'), path = require('path'), img = C.compile('tests/os/writer_leaf.tlw'), bad = 0, said = [];
var root = fs.mkdtempSync(path.join(require('os').tmpdir(), 'writer-')); fs.mkdirSync(path.join(root, 'tmp'));
[['400', false], ['15', true]].forEach(function (how) {
  var r = U.run(img, { args: [how[0]], check: how[1], root: root }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log(r.out.slice(-3000), r.error || '', (r.trace || []).join('\n')); }
  said.push((m ? m[1] + ' of ' + m[2] : 'nothing') + (how[1] ? ' with memory checks' : ''));
});
fs.rmSync(root, { recursive: true, force: true });
console.log('Writer, its files: ' + said.join(', '));
process.exitCode = bad ? 1 : 0;
