'use strict';
// The canvas as scripts see it. The drawing itself is checked in canvas_raster.test.js.
// node tests/web/canvas.test.js [--check] [-v] [NAME…]   --check: with memory checks (slower)
var S = require('./script.js'), a = process.argv.slice(2), names = a.filter(function (x) { return x[0] !== '-'; });
var r = S.run(names.length ? names : ['canvas'], { check: a.indexOf('--check') >= 0, verbose: a.indexOf('-v') >= 0 });
console.log('canvas: ' + r.pass + ' passed, ' + r.fail + ' failed' + (a.indexOf('--check') >= 0 ? ' (with memory checks)' : ''));
process.exitCode = r.fail ? 1 : 0;
