'use strict';
// Switchback: the roads and rules alone (games_switchback.tlw: every road can be finished, medals from easy to hard, the rivals, the same keys give the
// same race, two sides stay equal), then a whole race in its window. More of the window: games_switchback_window, games_switchback_hands, games_switchback_roads; six people: games_switchback_crowd.
//   node tests/os/games_switchback.test.js [-v]       -v: with pictures in build/tmp-games
// After a change of the rules or roads record the best runs again, one line for each road:
//   node tools/tlw.js run --limit 100000 tests/os/games_switchback.tlw record 0 1 2 3 4 5 6 7 8 9 10 11 > tests/os/switchback_runs.txt
var cp = require('child_process'), fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, close = [{ close: true }], tmp = 'build/tmp-games/switch_', SMALL = [{ resize: [320, 200] }], d, s, a, b, i;
var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run', '--limit', '100000', 'tests/os/games_switchback.tlw', 'test', 'tests/os/switchback_runs.txt'], { encoding: 'utf8' });
ok(/^0 problems$/m.test(r.stdout), 'the roads: ' + r.stdout + r.stderr); if (process.argv[2] === '-v') console.log(r.stdout);
// ---- a whole race on Thimble Steps, driven by the game's own driver ----
d = G.root('switch1'); s = run('switchback', flat([SMALL, [{ frames: 3440 }], G.shot('switch_end'), close]), { root: d, args: ['ride', '4', '5'], limit: 100000 });
ok(+s.rides === 1 && +s.best6 > 2600 && +s.best6 < 3700, 'the race: ' + JSON.stringify(s)); ok(+s.medal6 >= 1 && /^switchback first$/m.test(G.read(d, 'awards.txt')), 'no medal or no award: ' + JSON.stringify(s) + G.read(d, 'awards.txt'));
G.end('Switchback');
