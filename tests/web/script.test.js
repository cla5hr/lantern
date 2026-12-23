'use strict';
// What scripts get besides the document: URLs, blobs, encodings, the window, timers, storage, history, the network.
// node tests/web/script.test.js [--check] [-v] [NAME…]   --check: with memory checks (slower)
var S = require('./script.js'), a = process.argv.slice(2), names = a.filter(function (x) { return x[0] !== '-'; });
var r = S.run(names.length ? names : ['data', 'window', 'net', 'streams', 'sound'], { check: a.indexOf('--check') >= 0, verbose: a.indexOf('-v') >= 0 });
console.log('script: ' + r.pass + ' passed, ' + r.fail + ' failed' + (a.indexOf('--check') >= 0 ? ' (with memory checks)' : ''));
process.exitCode = r.fail ? 1 : 0;
