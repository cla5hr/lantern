'use strict';
// The machine in a page: isa.js and cpu.js as page scripts run tiny.tlw and must arrive at the picture Node arrives at, read
// back from the canvas; then the page tools/page.js builds must start, show pictures and hear the pointer and the keys.
// node tests/web/script_finale.test.js
var F = require('./finale.js'), S = require('./script.js'), pass = 0, fail = 0, N = 12, said = '';
function ok(name, v, more) { if (v) pass++; else { fail++; console.log('FAIL ' + name + (more ? ': ' + more : '')); } }
new Function('say', 'window', 'setTimeout', F.script(N))(function (l) { said += l + '\n'; }, {}, function (f) { f(); });
var r = S.open(F.page(N), { limit: 50000, ms: 45000 }), one = /^picture (\w+)$/m.exec(said), two = /^picture (\w+)$/m.exec(r.out);
ok('no error', !r.error && !/error:/.test(r.out), r.error || r.out.slice(0, 300));
ok('it speaks', /The tiny machine is on\.\nFirst picture: 160 x 100\n/.test(r.out));
ok('the same picture as in Node', one && two && one[1] === two[1], (one && one[1]) + ' and ' + (two && two[1]));
ok('the same work', /units (\d+)/.exec(said)[1] === (/units (\d+)/.exec(r.out) || [])[1]);
var log = console.log, out = ''; process.stdout.write = (function (w) { return function (s) { if (log.on) { out += s; return true; } return w.apply(process.stdout, arguments); }; })(process.stdout.write);
log.on = true; try { F.whole(null, 5000); } finally { log.on = false; }
ok('the whole page starts', /engine: interpreter/.test(out) && /First picture: 160 x 100 on 800 x 600/.test(out), out.slice(0, 400)); ok('no error in it', !/error|panic/.test(out), out.slice(0, 400));
ok('the pointer arrives', /Click at 390, 160/.test(out)); ok('keys arrive', /Key 97/.test(out)); ok('pictures', +(/pictures (\d+)/.exec(out) || [])[1] > 5);
console.log('finale: ' + pass + ' passed, ' + fail + ' failed'); process.exitCode = fail ? 1 : 0;
