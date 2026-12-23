'use strict';
// The text engine under random edits (tests/os/apps_text.tlw), once fast and once with memory checks.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/apps_text.tlw'), bad = 0, said = [];
[false, true].forEach(function (check) {
  var r = U.run(img, { check: check }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log(r.out.slice(-3000), r.error || '', (r.trace || []).join('\n')); }
  said.push((m ? m[1] + ' of ' + m[2] : 'nothing') + (check ? ' with memory checks' : ''));
});
console.log('text engine: ' + said.join(', '));
process.exitCode = bad ? 1 : 0;
