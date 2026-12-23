'use strict';
// What form fields hold and how forms are packed (tests/web/page_forms.tlw), plain and with memory checks.
var U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js'), img = C.compile('tests/web/page_forms.tlw'), good = 0, bad = 0;
[false, true].forEach(function (check) {
  var r = U.run(img, { args: [], check: check, limit: 30000 }), m = /forms (\d+) (\d+)\s*$/.exec(r.out);
  if (r.error || !m || +m[2]) console.log((check ? '(checked) ' : '') + r.out + (r.error ? '\n' + r.error + '\n' + r.trace.join('\n') : ''));
  if (m) { good += +m[1]; bad += +m[2]; } if (!m || r.error) bad++;
});
console.log('forms: ' + good + ' checks passed, ' + bad + ' failed (plain and with memory checks)'); process.exitCode = bad ? 1 : 0;
