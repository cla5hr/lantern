'use strict';
// What Python says when a program goes wrong: errors.txt (each program by itself, with its traceback) and syntax.txt (all in one go: message
// and place), against what a real 3.12 said (.out, written by make.js). A number after the name of the test runs only that one of errors.txt.
var fs = require('fs'), path = require('path'), T = require('./run.js'), only = process.argv[2], good = 0, bad = 0;
function read(f) { return fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r/g, ''); }
function same(want, got, name) { if (got === want) good++; else { bad++; console.log('FAIL ' + name + ', ' + T.differ(want, got)); } }
var want = T.parts('errors.out');
T.parts('errors.txt').forEach(function (p, i) { if (only === undefined || +only === i) same(want[i], T.whole(T.text('e.py', p, { stdin: 'line1\nline2\n' })), 'error ' + i + ': ' + p.trim().split('\n').slice(-1)[0]); });
if (only === undefined) {
  var r = T.text('syntax.py', read('syntax.py'), { stdin: read('syntax.txt') }), a = read('syntax.out').split(/^#--- /m), b = r.out.split(/^#--- /m);
  if (r.err || r.fault) { bad++; console.log('FAIL syntax.py: ' + r.err + r.fault); }
  a.forEach(function (l, i) { if (l) same(l, b[i] || '', 'syntax ' + l.split('\n')[0]); });
}
console.log(good + ' of ' + (good + bad) + ' mistakes are explained as Python 3.12 does it'); process.exitCode = bad ? 1 : 0;
