'use strict';
// The terminal as a person uses it: keys, mouse and clipboard go in, the text on the glass (selected
// and copied like anybody would) comes out.
//   node tests/os/term_ui.test.js [--check|--interp] [-v] [--shots DIR]
var fs = require('fs'), host = require('./kernel_host.js');
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null;
var progs = { 'apps/desktop.lx': 'tests/os/term_ui.tlw', 'apps/terminal.lx': 'apps/terminal.tlw' };
fs.readdirSync(__dirname + '/../../bin').forEach(function (f) { if (/\.tlw$/.test(f) && f !== 'flit.tlw') progs['bin/' + f.replace('.tlw', '.lx')] = 'bin/' + f; });
var user = new host.Store(16384), good = 0, bad = 0, slow = arg.indexOf('--check') >= 0 ? 3 : 1;
function start() {
  var h = host.machine(progs, { user: user, check: arg.indexOf('--check') >= 0, interp: arg.indexOf('--interp') >= 0, files: { 'share/help.txt': fs.readFileSync(__dirname + '/../../share/help.txt'), 'share/long name.txt': 'spaced\n', 'share/half.txt': 'a\u{1F319}\x1b[2D-\n', 'share/lines.txt': Array.from({ length: 300 }, function (_, i) { return 'line ' + (i + 1); }).join('\n') + '\n' } });
  // The machine's clock includes real time, which says little on a busy computer: after every longer wait it may finish
  // what it is doing, unless that never ends.
  var wait = h.wait; h.wait = function (ms) { var r = wait.call(h, ms); if (ms >= 50) { var end = Date.now() + 1500 * slow; while (h.m.on && h.m.run(20) === 0 && Date.now() < end); } return r; };
  h.wait(1000 * slow);
  return h;
}
var h = start(), X = 116, Y = 108, CW = 8, CH = 21, CTRL = 2, SHIFT = 1;     // where the window opens
function at(col, row) { return [X + 8 + col * CW + 1, Y + 8 + row * CH + 10]; }
function select(c0, r0, c1, r1) { var a = at(c0, r0), b = at(c1, r1); h.drag(a[0], a[1], b[0], b[1]); }
function copied() { h.clip = null; h.key('c', CTRL); for (var i = 0; i < 20 * slow && h.clip === null; i++) h.wait(50); return h.clip; }
function glass(rows) { h.wait(420); select(0, 0, 90, (rows || 24) - 1); var t = copied(); return (t || '').replace(/\n+$/, ''); }
function go(line, ms) { h.type(line + '\n'); h.wait((ms || 250) * slow); }
function check(name, got, want) {
  var ok = want instanceof RegExp ? want.test(got) : got === want;
  if (ok) good++; else bad++;
  if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '\n  got ' + JSON.stringify(got) + '\n want ' + (want instanceof RegExp ? want : JSON.stringify(want))));
}
var shots = 0;
function shot(name) { if (dir) h.shot(dir + '/' + String(++shots).padStart(2, '0') + '-' + name + '.png'); }
function clear() { h.key('u', CTRL); h.key('l', CTRL); h.wait(60 * slow); }
var P = '~ ▶ ';                                    // the prompt

check('prompt', glass(), P.trim());
go('echo hello'); check('a command', glass(), P + 'echo hello\nhello\n' + P.trim());
clear(); check('Ctrl+L', glass(), P.trim());
// editing the line
h.type('ello'); h.key('Home'); h.type('ech h'); h.key('ArrowLeft'); h.key('ArrowLeft'); h.type('o'); h.key('End'); h.type('!x'); h.key('Backspace'); go('');
check('editing', glass(), P + 'echo hello!\nhello!\n' + P.trim());
clear(); h.type('echo one two three'); h.key('w', CTRL); h.type('3'); h.key('a', CTRL); h.key('Delete'); h.type('e'); h.key('e', CTRL); h.type('4'); go('');
check('Ctrl+W, A, E and Delete', glass(), P + 'echo one two 34\none two 34\n' + P.trim());
clear(); h.type('rubbish'); h.key('u', CTRL); h.type('echo ab cd'); h.key('ArrowLeft', CTRL); h.key('k', CTRL); h.type('ef'); go('');
check('Ctrl+U, K and arrow', glass(), P + 'echo ab ef\nab ef\n' + P.trim());
// history
clear(); h.key('ArrowUp'); h.key('ArrowUp'); h.key('ArrowDown'); go(''); check('history', glass(), P + 'echo ab ef\nab ef\n' + P.trim());
clear(); h.type('echo o'); h.key('ArrowUp'); go(''); check('history with a beginning', glass(), P + 'echo one two 34\none two 34\n' + P.trim());
clear(); h.type('echo he'); h.wait(50); shot('ghost'); h.key('ArrowRight'); go(''); check('the grey suggestion', glass(), P + 'echo hello!\nhello!\n' + P.trim());
// completion
clear(); h.type('hist'); h.key('Tab'); h.wait(100); check('a command completed', glass(), P + 'history');
clear(); h.type('cat /sys/sh'); h.key('Tab'); h.wait(50); h.type('lo'); h.key('Tab'); h.wait(50); go(''); check('a name with a space', glass(), P + 'cat /sys/share/long\\ name.txt\nspaced\n' + P.trim());
clear(); h.type('he'); h.key('Tab'); h.wait(100); shot('list'); h.key('Tab'); h.key('ArrowDown'); h.key('Enter'); h.wait(100); check('chosen from the list', glass(), P + 'hearth');
clear(); go('mkdir -p /tmp/deep/er; cd /tmp/deep'); clear(); h.type('ls e'); h.key('Tab'); h.wait(60); check('relative to the directory', glass(), '/tmp/deep ▶ ls er/');
clear(); go('cd'); clear();
// Ctrl+C
h.type('half a line'); h.key('c', CTRL); h.wait(100 * slow); check('Ctrl+C drops the line', glass(), P + 'half a line^C\n' + P.trim());
clear(); go('sleep 100', 200); h.key('c', CTRL); h.wait(200 * slow); go('echo $?'); check('Ctrl+C ends a program', glass(), P + 'sleep 100\n^C\n130 ' + P + 'echo $?\n130\n' + P.trim());
clear(); go('while true; do true; done', 300); h.key('c', CTRL); h.wait(300 * slow); go('echo back'); check('Ctrl+C ends a loop', glass(), P + 'while true; do true; done\n^C\n130 ' + P + 'echo back\nback\n' + P.trim());
clear(); go('read x', 200); h.key('c', CTRL); h.wait(300 * slow); go('echo free'); check('Ctrl+C ends read', glass(), P + 'read x\n^C\n130 ' + P + 'echo free\nfree\n' + P.trim());
clear(); go('read x y', 200); go('two  words here'); go('echo "$y"'); check('read', glass(), P + 'read x y\ntwo  words here\n' + P + 'echo "$y"\nwords here\n' + P.trim());
clear(); go('yes', 400); h.key('c', CTRL); h.wait(500 * slow); clear(); go('echo calm'); check('Ctrl+C stops a flood', glass(), '130 ' + P + 'echo calm\ncalm\n' + P.trim());
// input for a program
clear(); go('cat'); go('to cat'); h.key('d', CTRL); h.wait(150 * slow); go('echo after'); check('typing to a program, Ctrl+D', glass(), P + 'cat\nto cat\nto cat\n' + P + 'echo after\nafter\n' + P.trim());
clear(); go('for i in 1 2'); check('a command over several lines', glass(), /^~ ▶ for i in 1 2\n.*$/); go('do echo $i'); go('done'); check('and its result', glass().split('\n').slice(-3).join('\n'), '1\n2\n' + P.trim());
clear(); h.type('sleep 0.3\necho ahead\n'); h.wait(800 * slow); check('typing ahead', glass().split('\n').slice(-3).join('\n'), P + 'echo ahead\nahead\n' + P.trim());
// stopping programs and going on with them
function last(n) { return glass().split('\n').slice(-n).join('\n'); }
clear(); go('sleep 30', 200); h.key('z', CTRL); h.wait(200 * slow); check('Ctrl+Z stops a program', glass(), P + 'sleep 30\n^Z\n[1] stopped  sleep 30\n' + P.trim()); go('ps | grep -c stopped; jobs'); check('jobs', last(3), '1\n[1] stopped  sleep 30\n' + P.trim());
clear(); go('bg'); go('sleep 40 &'); check('bg and &', glass(), P + 'bg\n[1] runs     sleep 30\n' + P + 'sleep 40 &\n[2] runs     sleep 40\n' + P.trim());
clear(); go('kill %1; fg 2', 300); h.key('c', CTRL); h.wait(300 * slow); go('jobs'); shot('jobs'); check('kill %1, fg and Ctrl+C', glass(), /^~ ▶ kill %1; fg 2\n\[1\] code 130 sleep 30\nsleep 40\n\^C\n130 ~ ▶ jobs\n~ ▶$/);
clear(); go('maze', 1500); h.key('z', CTRL); h.wait(300 * slow); check('a program with the whole screen', last(2), /^\[1\] stopped  maze\n~ ▶$/); go('echo between'); go('fg', 300); check('comes back as it was', glass(24).split('\n').pop(), /0 steps/); h.type('q'); h.wait(300 * slow); check('and ends', last(3), P + 'fg\nmaze\n' + P.trim());
clear(); go('cat &'); go('seq 5 | cat > /tmp/five & cat | cat', 300); h.type('x\n'); h.wait(200 * slow); h.key('z', CTRL); h.wait(200 * slow); go('fg', 300); h.type('y\n'); h.wait(200 * slow); h.key('d', CTRL); h.wait(300 * slow); go('wc -l < /tmp/five'); check('pipes can be stopped, too', glass(), /x\nx\n\^Z\n\[\d\] stopped  cat \| cat\n(\[.*\n)*~ ▶ fg\ncat \| cat\ny\ny\n(.*\n)*~ ▶ wc -l < \/tmp\/five\n +5\n~ ▶$/);
clear(); go('cat <<E'); go('one'); go('E'); check('here-document typed line by line', last(2), 'one\n' + P.trim());
// the pager gets its keys from the terminal, whatever its input is
clear(); go('seq 200 | more', 400); check('more: first page', glass(24).split('\n').filter(function (l, i) { return i === 0 || i > 21; }).join('|'), /^1\|23\|\s*1-23.*$/); h.type(' '); h.wait(150 * slow); check('more: next page', glass(24).split('\n')[0], '24'); h.type('/77\n'); h.wait(200 * slow); check('more: search', glass(24).split('\n')[0], '77'); shot('more'); h.type('G'); h.wait(300 * slow); check('more: the end', glass(24).split('\n')[22], '200'); h.type('q'); h.wait(200 * slow); check('more: and back', glass(), P + 'seq 200 | more\n' + P.trim());
clear(); go('help shell', 400); shot('help'); clear(); go('help', 400); shot('help-all'); check('help uses it', glass(24).split('\n')[0], 'Files'); h.type('q'); h.wait(200 * slow);
// tabs
clear(); go('cd /tmp; sleep 1; echo from one', 100); h.key('t', 4); h.wait(500 * slow); shot('tabs'); Y += 30; check('Alt+T: a new tab', glass(23), P.trim()); go('echo two'); h.wait(900 * slow); h.key('1', 4); h.wait(200 * slow); check('the other one went on', glass(23), P + 'cd /tmp; sleep 1; echo from one\nfrom one\n/tmp ▶');
h.key('Tab', CTRL); h.wait(100 * slow); check('Ctrl+Tab', glass(23), P + 'echo two\ntwo\n' + P.trim()); go('exit', 300); Y -= 30; check('exit closes only the tab', glass(), P + 'cd /tmp; sleep 1; echo from one\nfrom one\n/tmp ▶'); go('cd'); 
// links
clear(); go('echo "see (http://moth.test/a?b=1), or /sys/share/lines.txt:3."'); h.wait(200 * slow); h.move(at(10, 1)[0], at(10, 1)[1], CTRL << 8); h.wait(200 * slow); shot('link');
function blue(col, row) { var a = at(col, row), n = 0; for (var y = -10; y < 11; y++) for (var x = 0; x < 7; x++) if ((h.pixel(a[0] + x, a[1] + y) & 0xFFFFFF) === 0xF5B886) n++; return n > 5; }
check('Ctrl shows a link, without what stands around it', [blue(4, 1), blue(5, 1), blue(26, 1), blue(27, 1)].join(), 'false,true,true,false'); h.move(at(40, 1)[0], at(40, 1)[1], CTRL << 8); h.wait(100 * slow); check('and a file with its line', [blue(5, 1), blue(35, 1), blue(54, 1), blue(55, 1)].join(), 'false,true,true,false'); h.move(at(60, 10)[0], at(60, 10)[1]); h.wait(60 * slow); check('only while Ctrl is held', blue(40, 1), false);
// scrolling and selection
go('cat /sys/share/lines.txt', 500); check('long output', glass().split('\n').slice(-3).join('\n'), 'line 299\nline 300\n' + P.trim());
h.key('PageUp', SHIFT); h.wait(50); check('Shift+Page up', glass().split('\n')[0], 'line 255'); h.key('PageDown', SHIFT); h.wait(50);
h.m.send(6, X + 200, Y + 200, -210); h.wait(50); check('the wheel', glass().split('\n')[0], 'line 271'); h.key('PageDown', SHIFT); h.wait(50);
clear(); go('echo one two-three four'); var p = at(6, 1); h.double(p[0], p[1]); check('double click takes a word', copied(), 'two-three'); h.click(p[0], p[1]); h.click(p[0], p[1]); h.click(p[0], p[1]); h.wait(500);
h.click(p[0], p[1]); h.click(p[0], p[1]); h.click(p[0], p[1]); check('three clicks take a line', copied(), /^one two-three four\n?$/);
select(2, 1, 7, 1); check('part of a line', copied(), 'e two');
// paste
h.click(at(40, 10)[0], at(40, 10)[1]); clear(); h.type('echo '); h.key('v', CTRL); h.wait(100 * slow); go(''); check('paste', glass(), P + 'echo e two\ne two\n' + P.trim());
// a full-screen program gets keys at once
clear(); go('maze', 2500); check('separate screen', glass(24).split('\n').pop(), /0 steps/); shot('maze'); h.type('q'); h.wait(200 * slow); check('and back', glass(), P + 'maze\n' + P.trim());
clear(); go('seq 60 | while read i; do echo "$i ąč"; done | more', 700); h.type('/'); Array.from('9 ąč').forEach(function (c) { var n = c.codePointAt(0); h.m.send(1, n > 255 ? 0 : n, n, 0); h.wait(40); }); h.key('Enter'); h.wait(300 * slow); check('more finds letters that have the number of a key', glass(1), '9 ąč'); h.type('q'); h.wait(300 * slow);
clear(); go('worm', 300); h.key('c', CTRL); h.wait(300 * slow); check('Ctrl+C there', glass(), P + 'worm\n130 ' + P.trim());
// long lines are cut anew when the letters change size
clear(); go('echo ' + 'abcdefghij'.repeat(12)); var wide = glass(); check('a wrapped line stays one line', wide.split('\n')[1], 'abcdefghij'.repeat(12)); shot('wrap');
h.key('=', CTRL); h.key('=', CTRL); h.key('=', CTRL); h.wait(100 * slow); shot('bigger'); h.wait(420); select(0, 0, 90, 20); check('bigger letters keep the top row', (copied() || '').slice(0, 20), wide.slice(0, 20)); h.key('0', CTRL); h.wait(100 * slow); check('after another size', glass(), wide);
// letters of two cells, marks, signs made of several characters: copied out as they came, everything after them in its column
function whole(s) { Array.from(s).forEach(function (c) { var n = c.codePointAt(0); h.m.send(1, n, n, 0); h.m.send(2, n, 0, 0); h.wait(5); }); }
clear(); whole("echo 'a\u{1F319}b e\u0301x \u{1F44D}\u{1F3FD}|'"); go(''); go('echo 12345678901'); check('wide letters and marks', glass(), P + "echo 'a\u{1F319}b e\u0301x \u{1F44D}\u{1F3FD}|'\na\u{1F319}b e\u0301x \u{1F44D}\u{1F3FD}|\n" + P + 'echo 12345678901\n12345678901\n' + P.trim());
select(1, 1, 3, 1); check('the sign takes two cells', copied(), '\u{1F319}'); select(3, 1, 4, 1); check('what follows comes after them', copied(), 'b'); select(5, 1, 6, 1); check('a letter and its mark take one', copied(), 'e\u0301');
clear(); whole('echo \u{1F319}\u{1F319}cd'); h.key('ArrowLeft'); h.key('ArrowLeft'); h.key('Backspace'); h.type('-'); h.wait(100); shot('wide'); go(''); check('editing between them', glass(), P + 'echo \u{1F319}-cd\n\u{1F319}-cd\n' + P.trim());
clear(); go('cat /sys/share/half.txt'); check('half of one overwritten', glass().split('\n')[1], 'a-');
// files for and from the computer around us, a message, a picture of the screen
clear(); go('give /sys/share/lines.txt'); check('nobody takes files', glass(), /nobody around us/); go('bring'); check('nobody has any', glass(), /nobody around us to ask/);
var given = null, asked = 0; h.m.o.onFile = function (n, parts) { given = [n, Buffer.concat(parts.map(function (p) { return Buffer.from(p); })).toString()]; }; h.m.o.onAsk = function (k) { asked = k; h.m.coming++; };
clear(); go("mkdir /tmp/in; echo 'for you' > /tmp/out.txt; give /tmp/out.txt nothere"); check('give', JSON.stringify(given), '["out.txt","for you\\n"]'); check('and a file that is not there', glass(), /nothere/);
clear(); go('bring /tmp/in', 300); check('bring asks', asked, 1); h.m.coming--; h.m.give(Buffer.from('a b.txt'), Buffer.from('from outside'), -1, -1); h.wait(700 * slow); go("cat '/tmp/in/a b.txt'; echo; ls /tmp/in"); check('and brings', glass(), /from outside\na b\.txt\n/);
clear(); go('tell'); check('tell needs words', glass(), /usage|tell title/); go('tell Tea is ready; echo $?'); check('tell', glass(), /\n0\n/);
clear(); go('shot /tmp/s.png; info /tmp/s.png; hex /tmp/s.png | head -n 1', 1500); check('shot', glass(), /\/tmp\/s\.png\n[^]*89 50 4e 47/i); clear();
// the window itself changes size: maximised (the button beside the X) and back
h.click(X + 695, Y - 15); h.wait(300 * slow); shot('maximised'); go('seq 60 | tail -n 1; echo wide', 300); shot('maximised-2');
h.double(300, 14); h.wait(400 * slow); shot('restored'); check('after maximising and back', glass().split('\n').slice(-4).join('\n'), P + 'seq 60 | tail -n 1; echo wide\n60\nwide\n' + P.trim());
// the end
check('nothing left running', h.output.filter(function (l) { return l[0] === '@'; }).pop(), '@1 windows, 3 programs');
go('exit', 300); check('exit closes the window', h.output.filter(function (l) { return l[0] === '@'; }).pop(), '@0 windows, 1 programs');
if (h.halted) { bad++; console.log(h.output.slice(-20).join('\n')); }
var odd = h.output.filter(function (l) { return !/^(@|Hearth)/.test(l); }); check('nothing in the log', odd.slice(0, 10).join('\n'), '');
h = start(); h.key('ArrowUp'); h.wait(50); check('history after a restart', glass(), P + 'exit');
h.key('u', CTRL); go('sleep 50 & sleep 60', 200); h.click(X + 723, Y - 15); h.wait(300 * slow); check('closing the window ends all', h.output.filter(function (l) { return l[0] === '@'; }).pop(), '@0 windows, 1 programs');
console.log('terminal: ' + good + ' of ' + (good + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
