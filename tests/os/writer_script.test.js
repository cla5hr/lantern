'use strict';
// What Writer writes (apps/writer/script.tlw): known and random changes, undone and done again, once fast and once with memory checks.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/writer_script.tlw'), bad = 0, said = [];
[['4000', false], ['250', true]].forEach(function (how) {
  var r = U.run(img, { args: [how[0]], check: how[1] }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log(r.out.slice(-3000), r.error || '', (r.trace || []).join('\n')); }
  said.push((m ? m[1] + ' of ' + m[2] : 'nothing') + (how[1] ? ' with memory checks' : ''));
});
console.log('Writer, the script: ' + said.join(', '));
process.exitCode = bad ? 1 : 0;
