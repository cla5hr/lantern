'use strict';
// The compiler in Tallow compiles itself, and what comes out does it again.
var L = require('./self_lib.js'), ok = 0, bad = 0;
function check(name, good, note) { if (good) ok++; else { bad++; console.log('FAIL ' + name + (note ? ': ' + note : '')); } }
var file = 'bin/tlw.tlw', theirs = L.theirs(file), one = L.mine(file), two, three;
check('tlw compiles itself', one.data, one.text);
if (one.data) {
  check('as the compiler in JavaScript does', one.data.equals(theirs.data), L.differ(one.data, theirs.data, file));
  two = L.mine(file, [], { img: L.image(one.data) }); check('the result compiles itself', two.data, two.text);
  if (two.data) { check('to the same file', two.data.equals(one.data)); three = L.mine('bin/wc.tlw', [], { img: L.image(two.data) }); check('and other programs', three.data && three.data.equals(L.theirs('bin/wc.tlw').data), three.text); }
}
// memory used correctly?
['bin/wc.tlw', 'apps/calc.tlw'].forEach(function (f) { var r = L.mine(f, [], { check: true }); check('memory checks, ' + f, r.data && r.data.equals(L.theirs(f).data), r.text.slice(0, 400)); });
// Moth is the biggest program; the limit is 200 MB
var big = L.mine('apps/moth/main.tlw', [], { ram: 128 << 20 }); check('Moth in 128 MB', big.data, big.text.slice(0, 400));
// the other commands
var r = L.tlw(['check', 'bin/wc.tlw']); check('check', r.code === 0 && r.out === 'bin/wc.tlw is fine\n', r.out);
r = L.tlw(['asm', 'bin/wc.tlw', 'main']); check('asm', r.code === 0 && /^    addi    sp, sp, -\d+ /.test(r.out) && /call    &cli_start/.test(r.out), r.out.slice(0, 200));
r = L.tlw(['asm', 'bin/wc.tlw', 'nothere']); check('asm of nothing', r.code === 1 && /nothere is not in the program/.test(r.log), r.log);
r = L.mine('tests/lang/self_twins/main.tlw'); check('two private types with one name', r.data && r.data.equals(L.theirs('tests/lang/self_twins/main.tlw').data) && !r.text, r.text);
r = L.tlw(['nonsense']); check('unknown command', r.code === 2 && /^tlw: there is no command "nonsense"/.test(r.log), r.log);
r = L.tlw(['build', '--what', 'x']); check('unknown option', r.code === 2 && /^tlw: there is no option "--what"/.test(r.log), r.log);
r = L.tlw([]); check('usage', r.code === 2 && /^usage: tlw run/.test(r.out), r.out);
r = L.tlw(['build', 'nothere']); check('missing file', r.code === 1 && r.log === "error: cannot find 'nothere'\n", r.log);
console.log('tlw itself: ' + ok + ' passed, ' + bad + ' failed' + (one.data ? ' (' + one.data.length + ' bytes, ' + (one.ms | 0) + ' ms; again ' + (two.ms | 0) + ' ms)' : '')); process.exitCode = bad ? 1 : 0;
