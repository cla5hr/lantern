'use strict';
// The Editor at the wrong moment: the question of one window is open while another one saves the same file.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('editor_moments'), CTRL = 2, ALT = 4, A = '/home/Documents/a.txt', begun = 1798000000;
t.start({ unix: function () { return begun + Math.floor((t.h ? t.h.m.time() : 0) / 1000); } }); t.key('Escape');      // the clock on the wall goes with the machine's own
function to(n) { t.h.click(210 + 190 * n, 678); t.wait(500); t.find(); }
t.launch('editor'); t.type('One.'); t.key('S', 3); t.wait(400); t.key('a', CTRL); t.type(A); t.key('Enter'); t.wait(600); t.check('saved', t.file(A), 'One.');
t.launch('a.txt'); t.wait(600); t.type('Second. '); t.key('F4', ALT); t.wait(400); t.shot('question');
to(0); t.key('End', CTRL); t.type(' A whole page.'); t.key('s', CTRL); t.wait(500); t.check('the first window has saved', t.file(A), 'One. A whole page.');
to(1); t.key('Enter'); t.wait(600); t.shot('asks'); t.check('the second one does not write over it without asking', t.file(A), 'One. A whole page.');
t.key('Escape'); t.wait(300); t.check('nor when the question is waved away', t.file(A), 'One. A whole page.');
t.key('s', CTRL); t.wait(400); t.key('Enter'); t.wait(600); t.check('but does so when it is told to', t.file(A), 'Second. One.');
t.key('End', CTRL); t.type(' Two.'); t.key('s', CTRL); t.wait(500); t.check('and asks no more after that', t.file(A), 'Second. One. Two.');
t.done();
