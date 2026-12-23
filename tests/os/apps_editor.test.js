'use strict';
// The editor on the real desktop: writing, undo, find and replace, saving, the question about changes,
// a restart with the same user disk, and a file of 1 MB.    [--check] [-v] [--shots DIR]
var fs = require('fs'), t = require('./apps_host.js')('editor');
var big = ''; for (var i = 0; big.length < 1048576; i++) big += 'line ' + i + ' of a long text about moths and lamps\n';
var opts = { programs: { 'bin/sh.lx': 'bin/sh.tlw', 'bin/sleep.lx': 'bin/sleep.tlw', 'bin/tlw.lx': 'tests/os/messages.tlw' }, files: Object.assign({ 'share/big.txt': big }, (function () { var o = {}; fs.readdirSync('share/home/Documents').forEach(function (f) { o['share/home/Documents/' + f] = fs.readFileSync('share/home/Documents/' + f); }); ['apps.txt', 'games.txt'].forEach(function (f) { o['share/' + f] = fs.readFileSync('share/' + f); }); return o; })()) };
t.start(opts);
t.check('the tour is there at the start', t.find(), true); t.key('Escape');
t.launch('editor');
t.type('Dear moth,\nthe lamp is on.\nThe lamp is warm.\n'); t.shot('typed');
t.key('s', 2); t.wait(400); t.shot('save'); t.type('letter'); t.key('Enter'); t.wait(500);
t.check('a new text is saved', t.file('/home/Documents/letter.txt'), 'Dear moth,\nthe lamp is on.\nThe lamp is warm.\n');
t.type('x'); t.type('y'); t.key('z', 2); t.key('s', 2); t.wait(400);
t.check('undo takes back what was typed', t.file('/home/Documents/letter.txt').slice(-6), 'warm.\n');
t.key('y', 2); t.key('s', 2); t.wait(400); t.check('redo brings it back', t.file('/home/Documents/letter.txt').slice(-3), '\nxy'); t.key('z', 2);
t.key('h', 2); t.wait(300); t.type('lamp'); t.key('Tab'); t.type('lantern'); t.shot('replace'); t.click(446, 80); t.key('s', 2); t.wait(400);
t.check('replace all', t.file('/home/Documents/letter.txt'), 'Dear moth,\nthe lantern is on.\nThe lantern is warm.\n');
t.key('z', 2); t.key('s', 2); t.wait(400); t.check('is one step for undo', t.file('/home/Documents/letter.txt'), 'Dear moth,\nthe lamp is on.\nThe lamp is warm.\n');
t.key('Escape'); t.key('Home', 2); t.key('ArrowDown', 1); t.key('c', 2); t.key('End', 2); t.key('v', 2); t.key('v', 2); t.key('s', 2); t.wait(400);
t.check('copy and paste of a line', t.file('/home/Documents/letter.txt'), 'Dear moth,\nthe lamp is on.\nThe lamp is warm.\nDear moth,\nDear moth,\n');
t.key('Home', 2); t.key('d', 2); t.key('ArrowDown', 4); t.key('s', 2); t.wait(400);
t.check('double a line and move it down', t.file('/home/Documents/letter.txt').split('\n').slice(0, 4), ['Dear moth,', 'the lamp is on.', 'Dear moth,', 'The lamp is warm.']);
t.type('!'); t.key('F4', 4); t.wait(300); t.shot('question'); t.key('Escape'); t.wait(200);
t.check('Escape keeps the window', t.find(), true);
t.key('F4', 4); t.wait(300); t.key('Enter'); t.wait(500);
t.check('Save in the question saves', (t.file('/home/Documents/letter.txt').match(/!/g) || []).length, 1);
t.check('and closes', t.find(), false);
var kept = t.file('/home/Documents/letter.txt');

t.start(opts); t.key('Escape');
t.check('after a restart the text is still there', t.file('/home/Documents/letter.txt'), kept);
t.launch('letter'); t.shot('again'); t.key('End', 2); t.type('PS'); t.key('s', 2); t.wait(400);
t.check('the launcher finds it and the editor goes on with it', t.file('/home/Documents/letter.txt'), kept + 'PS');
t.key('F4', 4); t.wait(300);

// several texts in tabs, running programs, messages that lead to their place
function saveas(n) { t.key('s', 2); t.wait(400); t.type(n); t.key('Enter'); t.wait(500); }
t.launch('editor'); t.type('fn main() {\nlet a = (1 + 2) * [3];\noops();'); saveas('one.tlw');
t.check('a name with an ending of its own replaces the one offered', t.file('/home/Documents/one.tlw') !== null, true);
t.key('F5'); t.wait(900); t.shot('messages'); t.type('X'); t.key('s', 2); t.wait(300);
t.check('F5 goes to the first message', t.file('/home/Documents/one.tlw').split('\n')[2], /^ *Xoops/);
t.key('n', 4); t.type('echo hello from a script\nsleep 1\necho done'); saveas('two.sh'); t.key('F5'); t.wait(300); t.shot('running');
t.wait(1200); t.shot('script'); t.key('Tab', 2); t.type('Y'); t.key('s', 2); t.wait(300);
t.check('Ctrl+Tab goes to the other tab', t.file('/home/Documents/one.tlw').split('\n')[2], /^ *XYoops/);
t.check('and the script stays as it was', t.file('/home/Documents/two.sh'), 'echo hello from a script\nsleep 1\necho done');
t.key('Home', 2); t.key('F5'); t.wait(700); t.click(60, 400 - 29 + 25); t.type('Z'); t.key('s', 2); t.wait(300); t.shot('clicked');
t.check('a click on a message goes there', t.file('/home/Documents/one.tlw').split('\n')[2], /^ *XYZoops/);
t.key('End', 2); t.key('/', 2); t.key('s', 2); t.wait(300); t.check('Ctrl+/ makes a note of the line', t.file('/home/Documents/one.tlw').split('\n')[2], /^ *\/\/ XYZoops/); t.key('/', 2);
t.key('a', 2); t.type('{'); t.key('Enter'); t.type('x'); t.key('s', 2); t.wait(300); t.check('Enter after a bracket goes further in', t.file('/home/Documents/one.tlw'), '{\n    x');
t.key('a', 2); t.type('{}'); t.key('ArrowLeft'); t.key('Enter'); t.type('x'); t.shot('pair'); t.key('s', 2); t.wait(300); t.check('Enter between two brackets', t.file('/home/Documents/one.tlw'), '{\n    x\n}');
// replace all, then undo, wherever the keyboard is
t.key('a', 2); t.type('lamp lamp lamp'); t.key('s', 2); t.wait(300);
['bar', 'text', 'menu'].forEach(function (how) {
  t.key('h', 2); t.wait(200); t.type('lamp'); t.key('Tab'); t.key('a', 2); t.type('moth'); t.click(446, 80 + 30); t.key('s', 2); t.wait(300);
  t.check('replace all (' + how + ')', t.file('/home/Documents/one.tlw'), 'moth moth moth');
  if (how === 'text') { t.key('Escape'); t.key('z', 2); } else if (how === 'menu') { t.key('e', 4); t.wait(200); t.key('ArrowDown'); t.shot('undo-menu'); t.key('Enter'); } else t.key('z', 2);
  t.key('s', 2); t.wait(300); t.check('is undone (' + how + ')', t.file('/home/Documents/one.tlw'), 'lamp lamp lamp'); t.key('Escape');
});
t.type('!'); t.key('w', 4); t.wait(300); t.key('Tab'); t.key('Enter'); t.wait(300); t.type('#'); t.key('s', 2); t.wait(300);
t.check('a tab closes without saving, the other one is there', [t.file('/home/Documents/one.tlw'), (t.file('/home/Documents/two.sh').match(/#/g) || []).length], ['lamp lamp lamp', 1]);
t.key('F4', 4); t.wait(300); t.check('and the window closes', t.find(), false);

t.launch('editor'); t.key('o', 2); t.wait(400); t.type('/sys/share/big.txt'); t.key('Enter'); t.wait(900); t.shot('big');
t.type('no'); t.key('S', 3); t.wait(400); t.key('a', 2); t.type('/home/big.txt'); t.key('Enter'); t.wait(1500);
t.check('a file of the system stays as it is, a copy can be saved', t.file('/home/big.txt') === big, true);
t.key('End', 2); t.type('the end'); t.key('ArrowUp'); t.key('Home'); t.type('> '); t.key('s', 2); t.wait(1500); t.shot('big-saved');
var got = t.file('/home/big.txt') || '', cut = big.lastIndexOf('\n', big.length - 2) + 1, want = big.slice(0, cut) + '> ' + big.slice(cut) + 'the end';
t.check('1 MB: size', got.length, want.length); t.check('1 MB: the same text', got === want, true);
t.done();
