'use strict';
// Programs in programs/ against what a real Python 3.12 printed for them (.out, written by make.js). -v shows how long each took, names pick some.
var fs = require('fs'), path = require('path'), T = require('./run.js'), a = process.argv.slice(2), talk = a[0] === '-v', dir = path.join(__dirname, 'programs'), good = 0, bad = 0, lines = 0;
if (talk) a.shift();
fs.readdirSync(dir).filter(function (f) { return /\.py$/.test(f) && (!a.length || a.some(function (w) { return f.indexOf(w) >= 0; })); }).forEach(function (f) {
  var want = fs.readFileSync(path.join(dir, f.replace(/py$/, 'out')), 'utf8').replace(/\r/g, ''), r = T.text(f, fs.readFileSync(path.join(dir, f), 'utf8')), got = T.whole(r);
  if (got === want) { good++; lines += want.split('\n').length; } else { bad++; console.log('FAIL ' + f + ', ' + T.differ(want, got)); }
  if (talk) console.log(f + ' ' + r.ms + ' ms');
});
// the examples, with answers that lead somewhere or nowhere; the ones that draw are in turtle.test.js and end here when their window is closed
var ex = path.join(T.ROOT, 'share/python/examples'), all = a.length ? [] : fs.readdirSync(ex), fine = 0;
all.forEach(function (f) {
  var src = fs.readFileSync(path.join(ex, f), 'utf8'), draws = /turtle/.test(src), ok = true;
  [['50', '25', '75', 'n'], ['a', 'b', '', 'north', 'take lamp', 'go east', 'q'], ['1', '2', '3', '4']].forEach(function (w) {
    var said = ''; for (var i = 0; i < 60; i++) said += w[i % w.length] + '\n';
    var r = T.text(f, src, { stdin: said, check: !draws, events: draws ? [{ key: 'ArrowUp' }, { key: 'ArrowLeft' }, { close: 1 }] : [] });
    if (r.fault || r.err && !/\nEOFError: EOF when reading a line\n$/.test(r.err) || !draws && !r.out) { ok = false; console.log('FAIL example ' + f + ': ' + r.err + (r.fault || '')); }
  });
  if (ok) fine++; else bad++;
});
if (all.length) console.log(fine + ' of ' + all.length + ' examples run');
console.log(good + ' of ' + (good + bad) + ' programs do what Python 3.12 does, ' + lines + ' lines'); process.exitCode = bad ? 1 : 0;
