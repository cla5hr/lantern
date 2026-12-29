'use strict';
// Switchback in its window, part two: against the light of the best run, damaged files, pause.
var cp = require('child_process'), fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, close = [{ close: true }], tmp = 'build/tmp-games/switch_', SMALL = [{ resize: [320, 200] }], d, s, a, b, i;
// ---- against the clock: the light of a slow run is met and beaten, and the new run takes its place ----
d = G.root('switch2'); var old = Buffer.alloc(8 + 2 * 18, 0); old.write('SW', 0, 'latin1'); old[2] = 1; old[3] = 5; old.writeUInt32LE(4300, 4); for (i = 0; i < 18; i++) { old[8 + 2 * i] = 250; old[9 + 2 * i] = 16; }
fs.writeFileSync(path.join(d, 'home/.games/switchback.ghost6'), old); G.put(d, 'switchback.txt', 'best6 4300\n');
s = run('switchback', flat([SMALL, [{ frames: 900 }], G.shot('switch_ghost'), [{ frames: 2700 }], close]), { root: d, args: ['ride', '4', '5', 'clock'], limit: 100000 }); a = +s.best6; ok(a > 2600 && a < 3700 && /^switchback ghost$/m.test(G.read(d, 'awards.txt')), 'the light was not beaten: ' + JSON.stringify(s));
b = fs.readFileSync(path.join(d, 'home/.games/switchback.ghost6')); ok(b.toString('latin1', 0, 2) === 'SW' && b.readUInt32LE(4) === a && b.length > 200 && b.length < 6000, 'the light holds ' + b.length + ' bytes and the time ' + b.readUInt32LE(4) + ', not ' + a);
// ---- damaged files do no harm ----
var seed = 5; function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff; return (seed >> 8) % n; }
for (i = 0; i < 6; i++) {
  d = G.root('switch3'); var junk = Buffer.alloc([0, 5, 9, 700, 3000, 60000][i]); for (var j = 0; j < junk.length; j++) junk[j] = rnd(256); if (junk.length > 8) { junk[0] = 83; junk[1] = 87; junk[2] = 1; junk[3] = 5; }
  fs.writeFileSync(path.join(d, 'home/.games/switchback.ghost6'), junk); G.put(d, 'switchback.txt', ['road 99', 'best6 -5', 'medal1 77', 'hard 12\nroad -3', 'wins x', 'taught 1\n\n\0\0'][i] + '\n'); run('switchback', flat([SMALL, [{ frames: 170 }], close]), { root: d, args: ['ride', '4', '5', 'clock'], limit: 100000 });
}
// ---- by hand: Enter starts, Escape pauses and all stands still, Escape goes on ----
d = G.root('switch4'); run('switchback', flat([[{ frames: 40 }], key('Enter', 30), key('Enter', 60), [{ frames: 400 }], [{ shot: tmp + 'a.png' }], key('Escape', 30), [{ shot: tmp + 'b.png' }, { frames: 90 }, { shot: tmp + 'c.png' }], key('Escape', 90), [{ shot: tmp + 'd.png' }], close]), { root: d, limit: 100000 });
a = ['a', 'b', 'c', 'd'].map(function (n) { return G.pixels(tmp + n + '.png'); }); ok(G.differ(a[0], a[1]) > 0.1, 'Escape does not pause'); ok(G.differ(a[1], a[2]) < 0.002, 'the pause moves: ' + G.differ(a[1], a[2])); ok(G.differ(a[2], a[3]) > 0.1, 'it does not go on');
G.end('Switchback, its window');
