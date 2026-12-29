'use strict';
// Programs in programs/ against what a real Python 3.12 printed for them (.out, written by make.js). -v shows how long each took, names pick some.
var fs = require('fs'), path = require('path'), T = require('./run.js'), a = process.argv.slice(2), talk = a[0] === '-v', dir = path.join(__dirname, 'programs'), good = 0, bad = 0, lines = 0;
if (talk) a.shift();
fs.readdirSync(dir).filter(function (f) { return /\.py$/.test(f) && (!a.length || a.some(function (w) { return f.indexOf(w) >= 0; })); }).forEach(function (f) {
  var want = fs.readFileSync(path.join(dir, f.replace(/py$/, 'out')), 'utf8').replace(/\r/g, ''), r = T.text(f, fs.readFileSync(path.join(dir, f), 'utf8')), got = T.whole(r);
  if (got === want) { good++; lines += want.split('\n').length; } else { bad++; console.log('FAIL ' + f + ', ' + T.differ(want, got)); }
  if (talk) console.log(f + ' ' + r.ms + ' ms');
});
console.log(good + ' of ' + (good + bad) + ' programs do what Python 3.12 does, ' + lines + ' lines'); process.exitCode = bad ? 1 : 0;
