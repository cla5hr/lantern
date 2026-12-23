'use strict';
// The document through scripts: tree, attributes, events, ranges, forms, observers, geometry.
// node tests/web/dom.test.js [--check] [-v] [NAME…]   --check: with memory checks (slower)
var S = require('./script.js'), a = process.argv.slice(2), names = a.filter(function (x) { return x[0] !== '-'; });
var r = S.run(names.length ? names : ['tree', 'attrs', 'events', 'range', 'forms', 'watch', 'boxes', 'zoom', 'again', 'shadow'], { check: a.indexOf('--check') >= 0, verbose: a.indexOf('-v') >= 0 });
console.log('dom: ' + r.pass + ' passed, ' + r.fail + ' failed' + (a.indexOf('--check') >= 0 ? ' (with memory checks)' : ''));
process.exitCode = r.fail ? 1 : 0;
