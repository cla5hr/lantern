'use strict';
// The Music box and the calculator on the real desktop: drawing notes, what reaches the sound
// device and when, saving and loading, the tunes that come with it.    [--check] [-v] [--shots DIR]
var fs = require('fs'), t = require('./apps_host.js')('music');
// the grid: 15 rows and 16 steps between (256, 85) and (850, 460) in the 860 x 560 window
function step(s) { return 256 + (s + 0.5) * 594 / 16 | 0; } function row(n, of) { return 85 + ((of || 15) - n + 0.5) * 375 / (of || 15) | 0; }
function save(name) { t.key('S', 3); t.wait(400); t.key('a', 2); t.type(name); t.key('Enter'); t.wait(600); return (t.file(name) || '').split('\n'); }
t.start(); t.key('Escape'); t.launch('music'); t.shot('empty');
t.click(step(0), row(1)); t.click(step(4), row(3)); t.stroke([[step(8), row(5)], [step(9), row(5)], [step(11), row(5)]]); t.click(step(14), row(8)); t.click(step(14), row(8));
t.type('4'); t.click(step(0), row(1, 12)); t.click(step(8), row(6, 12)); t.shot('drawn');
var f = save('/home/Music/test.tune');
t.check('the head of the file', f.slice(0, 8), ['tune 1', 'tempo 108', 'swing 0', 'key C five', 'voice lamp 200 0', 'voice reed 130 0', 'voice bass 220 0', 'voice drums 170 0']);
t.check('notes, a long note, one taken away again', f[9], '1 . . .  3 . . .  5 - - -  . . . .');
t.check('drums', f[12], '1 . . .  . . . .  6 . . .  . . . .');
t.wait(600); t.h.sounds.length = 0; var t0 = t.h.now(), log = [], old = t.h.sounds.push; t.h.sounds.push = function (e) { log.push([t.h.now() - t0].concat(e)); };
t.key(' '); t.h.wait(2100); t.key(' '); t.wait(300);
var on = [], last = {}; log.forEach(function (e) { if (e[1] === 0) { if (e[3] > 0 && (last.hz !== e[4] || last.v === 0)) on.push([e[0], e[4] / 16]); last = { hz: e[4], v: e[3] }; } });
t.check('the notes that sound first: C, E, A', on.slice(0, 3).map(function (n) { return Math.round(n[1]); }), [262, 330, 440]);
var gap = on.length > 2 ? [on[1][0] - on[0][0], on[2][0] - on[1][0]] : []; t.check('a beat apart at 108 to the minute (556 ms, within 60)', gap.map(function (g) { return Math.abs(g - 555.6) < 60; }), [true, true]);
t.check('silent after stop', [0, 1, 2, 3].map(function (v) { var l = log.filter(function (e) { return e[1] === v; }).pop(); return l ? l[3] : 0; }), [0, 0, 0, 0]);
var n = log.length; t.h.wait(1000); t.check('and stays so', log.length, n);
t.key('z', 2); f = save('/home/Music/test2.tune'); t.check('undo takes one note back', f[12], '1 . . .  . . . .  . . . .  . . . .');
t.click(210, 560 - 92 + 24); t.wait(500); t.click(210, 560 - 92 + 24); t.type('1'); t.click(step(2), row(2)); t.click(92 + 32 + 14, 560 - 92 + 64); f = save('/home/Music/test3.tune'); t.shot('two');
t.check('a second pattern in the tune', [f.indexOf('pattern C') > 0, f[f.length - 2]], [true, 'order A C']);
t.key('F4', 4); t.wait(400); t.check('closes', t.find(), false);
fs.readdirSync('share/home/Music').forEach(function (m) { // open, save under another name: nothing may get lost
  t.launch(m.slice(0, -5)); var g = save('/home/copy of ' + m).join('\n'), w = fs.readFileSync('share/home/Music/' + m, 'utf8');
  t.check(m + ' comes back as it was', g, w); t.key('F4', 4); t.wait(300);
});
t.launch('calc'); t.type('12*(3+4)'); t.key('Enter'); t.type('/2'); t.key('Enter'); t.key('c', 2); t.wait(200); t.shot('calc'); t.check('the calculator goes on with a result', t.h.clip, '42');
t.key('Escape'); [[2, 1], [2, 2]].forEach(function (k) { t.click(8 + k[1] * 60 + 28 - 60, 220 + 2 * 42 + 19); }); t.click(8 + 3 * 60 + 28, 220 + 3 * 42 + 19); t.click(8 + 28, 220 + 2 * 42 + 19); t.click(8 + 4 * 60 + 28, 220 + 5 * 42 + 19); t.key('c', 2); t.wait(200); t.shot('keys');
t.check('and works with its keys: 78 x 7', t.h.clip, '546');
t.done();
