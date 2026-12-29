'use strict';
// Switchback: first the roads and rules alone (games_switchback.tlw: every road can be finished, medals from easy to hard, the rivals, the same keys give the
// same race, two sides stay equal), then the game in its window: a race, the light of the best run, pause, focus, fingers, damaged files, checked memory.
//   node tests/os/games_switchback.test.js [-v]       -v: with pictures in build/tmp-games
// After a change of the rules or roads record the best runs again, one line for each road:
//   node tools/tlw.js run --limit 100000 tests/os/games_switchback.tlw record 0 1 2 3 4 5 6 7 > tests/os/switchback_runs.txt
var cp = require('child_process'), fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, close = [{ close: true }], tmp = 'build/tmp-games/switch_', SMALL = [{ resize: [320, 200] }], d, s, a, b, i;
var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run', '--limit', '100000', 'tests/os/games_switchback.tlw', 'test', 'tests/os/switchback_runs.txt'], { encoding: 'utf8' });
ok(/^0 problems$/m.test(r.stdout), 'the roads: ' + r.stdout + r.stderr); if (process.argv[2] === '-v') console.log(r.stdout);
function files(dir) { return fs.readdirSync(path.join(dir, 'home/.games')); }
// ---- a whole race on Thimble Steps, driven by the game's own driver ----
d = G.root('switch1'); s = run('switchback', flat([SMALL, [{ frames: 3440 }], G.shot('switch_end'), close]), { root: d, args: ['ride', '4', '5'], limit: 100000 });
ok(+s.rides === 1 && +s.best6 > 2600 && +s.best6 < 3700, 'the race: ' + JSON.stringify(s)); ok(+s.medal6 >= 1 && /^switchback first$/m.test(G.read(d, 'awards.txt')), 'no medal or no award: ' + JSON.stringify(s) + G.read(d, 'awards.txt'));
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
// ---- without the focus: silent and still ----
var S = require('./games_sound.js'), blur = [{ raw: [10, 0, 0, 0, 0, 0, 0, 0] }], mark = [];
function heard(ev) { return S.record('switchback', flat([SMALL, [{ frames: 500 }], ev, [{ frames: 300 }], close]), { root: G.root('switch5'), args: ['ride', '4', '0'], limit: 100000 }); }
a = heard([]); b = heard(blur); function last(l) { return l.reduce(function (m, x) { return x[3] > 0 ? Math.max(m, x[0]) : m; }, 0); } ok(a.length > b.length && last(a) > last(b) + 1000, 'sounds go on without the focus: ' + a.length + ' ' + b.length + ', last at ' + last(a) + ' ' + last(b));
// ---- a phone: pulling to a side, with a finger or the mouse, steers like the key of that side ----
d = G.root('switch6'); s = run('switchback', flat([[{ resize: [480, 800] }, { frames: 40 }], [{ frames: 300 }], G.shot('switch_phone'), [{ frames: 60 }], close]), { root: d, args: ['ride', '4', '6'], limit: 100000 });
function turn(name, ev) { run('switchback', flat([[{ resize: [320, 480] }, { frames: 40 }], key('Enter', 1), [{ frames: 330 }], ev, [{ frames: 26 }, { shot: tmp + name + '.png' }], close]), { root: G.root('switch8'), limit: 100000 }); return G.pixels(tmp + name + '.png'); }
function pull(dx) { return turn('pull', [{ raw: [4, 0, 160, 300, 0, 0, 0, 0] }, { raw: [3, 0, 160 + dx, 300, 0, 0, 0, 1] }]); }
function press(k) { return turn('press', [{ raw: [1, 0, 0, 0, k, 0, 0, 0] }]); }
var pl = pull(-54), pr = pull(54), kl = press(G.LEFT), kr = press(G.RIGHT), far = [G.differ(pl, kl), G.differ(pl, kr), G.differ(pr, kr), G.differ(pr, kl)];
ok(far[1] > far[0] * 1.5 && far[3] > far[2] * 1.5, 'pulling is not steering: ' + far.map(function (v) { return v.toFixed(2); }));
// ---- a few seconds with every access to memory checked, in a small window ----
var t = Date.now(); r = G.play('switchback', flat([[{ resize: [200, 130] }, { frames: 250 }], close]), { root: G.root('switch7'), args: ['ride', '4', '5'], check: true, limit: 200000 }); ok(!r.error, 'with checked memory: ' + r.error + (r.trace ? '\n  ' + r.trace.join('\n  ') : '')); if (process.argv[2] === '-v') console.log('checked', Date.now() - t, 'ms');
G.end('Switchback');
