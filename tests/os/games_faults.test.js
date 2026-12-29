'use strict';
// Faults that players met, each with the case that showed it: a victory that never ended, Escape that did not pause,
// keys of the fight that wrote a name, games that did not see the pointer move, a jar without its tools.
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), G = require('./games_run.js'), scene = null;
var ok = G.ok, run = G.run, key = G.key, flat = G.flat, put = G.put, has = G.has, read = G.read, meanwhile = G.meanwhile, pixels = G.pixels, differ = G.differ, close = [{ close: true }], tmp = 'build/tmp-games/fault_', d, s, i, k, ev;
function stage(dir, what) { var r = U.run(scene = scene || C.compile('tests/os/games_scene.tlw'), { root: dir, args: [what] }); ok(!r.error, 'the scene: ' + r.error); return +r.out; }
// ---- Sootfall: whoever defeats the king has to see it, with a flare as well, and the last blow writes no name ----
['f', 'side'].forEach(function (how) {
  var dir = G.root('fault_king'); put(dir, 'player.txt', 'name 5\n'); var side = stage(dir, 'king'); k = how === 'f' ? 'f' : 'adws'[side];
  s = run('sootfall', flat([[{ frames: 20 }], key(k, 120), key('b', 3), key('Enter', 30), key(' ', 9), close]), { root: dir });
  ok(+s.won === 1 && +s.best_name1 === 2, 'the end after "' + k + '" does not take a name: ' + JSON.stringify(s)); ok(has(dir, 'sootfall.run'), 'no new run after the victory with "' + k + '"');
  dir = G.root('fault_king'); put(dir, 'player.txt', 'name 5\n'); stage(dir, 'king'); s = run('sootfall', flat([[{ frames: 20 }], key(k, 120), close]), { root: dir }); ok(+s.best_name1 === 5, '"' + k + '" was written as a name: ' + s.best_name1);
});
// ---- Sootfall: on the landing Escape chooses nothing, Enter and the numbers do, a key pressed too early does not ----
function floor(dir) { return fs.readFileSync(path.join(dir, 'home/.games/sootfall.run')).readInt32LE(16); }
[['Escape', 40, 1], ['Enter', 40, 2], ['2', 40, 2], ['2', 2, 1]].forEach(function (c) { d = G.root('fault_stairs'); stage(d, 'stairs'); run('sootfall', flat([[{ frames: c[1] }], key(c[0], 9), close]), { root: d }); ok(floor(d) === c[2], c[0] + ' on the landing after ' + c[1] + ' frames leads to floor ' + floor(d)); });
// ---- Escape pauses every game, and it stays paused ----
['taper', 'lariat', 'thaw', 'sootfall', 'vesper', 'weatherjar', 'glim', 'neap', 'bluster', 'switchback', 'holm', 'chess'].forEach(function (g) {
  run(g, flat([[{ frames: 40 }], key('Enter', 60), [{ shot: tmp + 'a.png' }], key('Escape', 30), [{ shot: tmp + 'b.png' }], key('Enter', 20), [{ shot: tmp + 'c.png' }], close]), { root: G.root('fault_esc') });
  var a = pixels(tmp + 'a.png'), b = pixels(tmp + 'b.png'), c = pixels(tmp + 'c.png'); ok(differ(a, b) > 0.1 && differ(b, c) > 0.1, g + ': Escape does not pause, ' + differ(a, b).toFixed(2) + ' ' + differ(b, c).toFixed(2));
});
// ---- the pointer counts where it is, not only where a button is: Holm pulls down what is under it, the bellows of Bluster follow it ----
function fields(dir) { return read(dir, 'holm.run').split('\n')[0].split(' ').slice(43).map(function (v, i) { return Math.floor(v / 100) % 10 === 2 ? i : -1; }).filter(function (i) { return i >= 0; }); }
d = G.root('fault_holm'); var first = null; run('holm', flat([[{ frames: 9 }], key('Enter', 3), key('2', 3), [{ click: [350, 300] }], meanwhile(function () { first = fields(d); }), [{ click: [340, 340] }], key('2', 3), [{ move: [350, 300] }, { frames: 2 }], key('x', 3), close]), { root: d, args: ['0', '5'] });
s = fields(d); ok(first.length === 1 && s.length === 1 && s[0] !== first[0], 'Holm pulled down another place than the one under the pointer: first ' + first + ', left ' + s);
ev = [[{ frames: 9 }], key('Enter', 3)]; for (i = 0; i < 20; i++) ev.push([{ move: [400, 300 + i * 10] }, { frames: 4 }]); run('bluster', flat(ev.concat([[{ shot: tmp + 'a.png' }], close])), { root: G.root('fault_blow') }); s = pixels(tmp + 'a.png');
for (k = 0, i = 26 * 40; i < 46 * 40; i++) if (s.at(i / 40 | 0, 470 + i % 40) > 330) k++; ok(k > 100, 'the bellows do not follow the pointer: ' + k);
// ---- Weather Jar: what stands around the glass stays when nothing happens there ----
run('weatherjar', flat([[{ frames: 10 }], key('Enter', 5), [{ shot: tmp + 'a.png' }], close]), { root: G.root('fault_jar') }); s = pixels(tmp + 'a.png'); ok(s.at(4, 300) < 200 && s.at(300, 575) < 200, 'the jar loses its frame and its tools');
G.end('faults that were met');
