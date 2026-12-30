'use strict';
// Runs tests/lang/ok/*.tlw on the translator, the reference engine with memory checks and
// without inlining, and as debuggers want them, comparing output with the `//> ` lines; checks error messages in bad/.
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var pass = 0, fail = 0;
fs.readdirSync(path.join(__dirname, 'ok')).filter(function (f) { return /\.tlw$/.test(f); }).sort().forEach(function (f) {
  var file = path.join(__dirname, 'ok', f), src = fs.readFileSync(file, 'utf8'), want = src.split('\n').filter(function (l) { return l.startsWith('//> '); }).map(function (l) { return l.slice(4); }).join('\n');
  [['translator', {}, {}], ['checked', {}, { check: true }], ['no inlining', { noinline: true }, {}], ['for debuggers', { look: true }, {}], ['for debuggers, checked', { look: true }, { check: true }]].forEach(function (m) {
    var got;
    try { var r = U.run(C.compile(file, m[1]), Object.assign({ limit: 20000 }, m[2])); got = Buffer.from(r.out, 'latin1').toString('utf8').replace(/\n$/, ''); if (r.error) got += '\n' + r.error + '\n' + r.trace.join('\n'); } catch (e) { got = e.message; }
    if (got === want) pass++; else { fail++; console.log('FAIL ' + f + ' (' + m[0] + ')'); var a = want.split('\n'), b = got.split('\n'); for (var i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { console.log('  line ' + (i + 1) + '\n    want ' + a[i] + '\n    got  ' + b[i]); if (process.argv[2] !== '-v') break; } }
  });
});
fs.readdirSync(path.join(__dirname, 'bad')).sort().forEach(function (f) {
  var file = path.join(__dirname, 'bad', f), want = /^\/\/! (.*)$/m.exec(fs.readFileSync(file, 'utf8'))[1], got = 'compiled without an error';
  try { C.compile(file); } catch (e) { got = e.message; }
  if (got.indexOf(want) >= 0) pass++; else { fail++; console.log('FAIL bad/' + f + ': want "' + want + '", got ' + got); }
});
console.log('language suite: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
