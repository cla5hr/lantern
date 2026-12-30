'use strict';
// Lines, pages and the caret of Writer (apps/writer/sheet.tlw, view.tlw) under known and random texts, and that a key press in a long text is quick.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/writer_sheet.tlw'), bad = 0, said = [];
[['900', false], ['40', true]].forEach(function (how) {
  var r = U.run(img, { args: [how[0]], check: how[1] }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log(r.out.slice(-3000), r.error || '', (r.trace || []).join('\n')); }
  said.push((m ? m[1] + ' of ' + m[2] : 'nothing') + (how[1] ? ' with memory checks' : ''));
});
var t = U.run(img, { args: ['0', '200'] }), us = /a key at the beginning: (\d+)/.exec(t.out);
if (!us || +us[1] > 16000) { bad++; console.log('a key press takes too long:', t.out); }      // a picture's time, on a computer that does other things as well
console.log('Writer, the pages: ' + said.join(', ') + '; a key press on 200 pages: ' + (us ? us[1] : '?') + ' us');
process.exitCode = bad ? 1 : 0;
