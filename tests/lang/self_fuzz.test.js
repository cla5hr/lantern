'use strict';
// A few of the random and broken programs of self_fuzz.js, new ones every day.
var cp = require('child_process'), path = require('path'), day = Date.now() / 864e5 | 0, left = 2, failed = false, out = [];
[['random', 40, day * 1000], ['broken', 200, day * 1000]].forEach(function (a) {
  cp.execFile(process.execPath, [path.join(__dirname, 'self_fuzz.js')].concat(a.map(String)), { maxBuffer: 1 << 24 }, function (err, text) { if (err) { failed = true; console.log(text || String(err)); } out.push(text.trim().split('\n').pop()); if (!--left) { console.log('both compilers on programs nobody wrote: ' + out.sort().join('; ')); process.exitCode = failed ? 1 : 0; } });
});
