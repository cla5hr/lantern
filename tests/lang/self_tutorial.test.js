'use strict';
// The programs of the tutorial (share/tallow/tutorial.txt and .html) and the examples: do they compile, with both
// compilers, and do what the text says?
var fs = require('fs'), path = require('path'), L = require('./self_lib.js'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var ok = 0, bad = 0, dir = path.join(L.ROOT, 'share/tallow'), file = 'build/tmp-self/t' + process.pid + '.tlw', abs = path.join(L.ROOT, file);
function check(name, good, note) { if (good) ok++; else { bad++; console.log('FAIL ' + name + (note ? ': ' + note : '')); } }
var text = fs.readFileSync(path.join(dir, 'tutorial.txt'), 'utf8').replace(/\r/g, ''), progs = [], cur = null;
text.split('\n').forEach(function (l) { if (cur === null && /^    import /.test(l)) cur = []; if (cur) { if (l === '' || /^    /.test(l)) cur.push(l.slice(4)); else { progs.push(cur.join('\n').trim() + '\n'); cur = null; } } }); if (cur) progs.push(cur.join('\n').trim() + '\n');
var want = ['Hello!\n', '5 candles cost 6.25\n52 weeks and 1 day\n', '0 moths: none\n1 moths: one\n2 moths: a few\n3 moths: a few\n4 moths: several\n50 25 76 38 19 58 29 88 44 22 11 34 17 52 26 13 40 20 10 5 16 8 4 2 1 \n',
  '9 bytes, moon and light\nfound the moon\n1 candle, 2 candles, 3 candles, dark.\n', 'Spider has 7 legs\nHen has 1 legs\nThe hen says cluck\n', null, null, '1\n2\n3\n'];
check('there are eight programs', progs.length === 8, String(progs.length));
progs.forEach(function (p, i) {
  fs.writeFileSync(abs, p);
  var t = L.theirs(file), m = L.mine(file); check('program ' + (i + 1) + ' compiles', t.data && m.data && t.data.equals(m.data), t.text || m.text);
  if (!t.data) return;
  var r = U.run(C.compile(file), { root: L.ROOT, limit: 5000, check: want[i] !== null, frames: 5, events: [{ click: [150, 168] }, { close: true }] });
  check('program ' + (i + 1) + ' runs', !r.error && r.code === 0 && (want[i] === null || r.out === want[i]), (r.error || '') + ' ' + JSON.stringify(r.out));
});
// the message shown in part 8 is what the compiler says
fs.writeFileSync(abs, 'import "lib/std.tlw";\n\nfn main(args: []str) -> i32 {\n    let n: i32 = "five";\n    return 0;\n}\n');
var said = L.mine(file).text.split('\n'); check('the example of a message', text.indexOf('hello.tlw:' + said[0].split('.tlw:')[1]) > 0, said[0]);
if (fs.existsSync(path.join(dir, 'tutorial.html'))) {
  var html = fs.readFileSync(path.join(dir, 'tutorial.html'), 'utf8'), pages = (html.match(/<pre class="prog">[^]*?<\/pre>/g) || []).map(function (x) { return x.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim() + '\n'; });
  check('the page has the same programs', pages.length === progs.length && pages.every(function (p, i) { return p === progs[i]; }), pages.map(function (p, i) { return p === progs[i]; }).join(' '));
}
// examples that can run by themselves
function run(f, o) { return U.run(C.compile('share/tallow/' + f), Object.assign({ root: L.ROOT, limit: 5000, check: true }, o)); }
var r = run('examples/hello.tlw', { args: ['Ada'] }); check('hello', r.out === 'Hello, Ada!\n', r.out + r.error);
r = run('examples/words.tlw', { args: ['share/tallow/tutorial.txt', '3'] }); check('words', !r.error && /^\d+ different words\n +\d+  =+ \w+\n( +\d+  =+ \w+\n){2}$/.test(r.out), r.out + r.error);
['examples/clock.tlw', 'examples/mirrors.tlw', 'examples/fireflies.tlw', 'examples/crate.tlw', 'examples/jars.tlw', 'new/window.tlw'].forEach(function (f) {
  r = run(f, { events: [{ frames: 2 }, { click: [240, 196] }, { drag: [100, 100, 200, 120] }, { move: [120, 130, 1] }, { frames: 3 }, { close: true }] }); check(f, !r.error && r.code === 0, r.error);
});
fs.unlinkSync(abs);
console.log('Tallow tutorial and examples: ' + ok + ' passed, ' + bad + ' failed'); process.exitCode = bad ? 1 : 0;
