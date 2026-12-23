'use strict';
// The JavaScript engine's foundation: objects, shapes, strings and the collector.
var cp = require('child_process'), path = require('path');
var runs = [[[], 'sum 249750000\n'], [['--check'], 'sum 95000\n']], bad = 0, left = runs.length;
var rest = '1048576 233 2006741756\n5000 4999 true 0 true\n\u00e9\u{1F600}\ntrue';
runs.forEach(function (r) {
  var args = [path.join(__dirname, '../../tools/tlw.js'), 'run'].concat(r[0], ['tests/js/objects.tlw'], r[0].length ? ['small'] : []);
  cp.execFile(process.execPath, args, { cwd: path.join(__dirname, '../..'), timeout: 120000 }, function (err, out, e) {
    if (err || out.replace(/\r/g, '').trim() !== r[1] + rest) { bad++; console.log('FAIL ' + r[0] + '\n' + out + e); }
    if (--left === 0) { console.log('engine objects: ' + (runs.length - bad) + ' of ' + runs.length + ' runs give the expected output'); process.exit(bad ? 1 : 0); }
  });
});
