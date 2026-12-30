'use strict';
// The Night sky of the Store against things that were seen or are known to come: the great conjunction of 2020, half and full moons, the solstice, and the pole star.
var cp = require('child_process'), path = require('path'), good = 0, bad = 0, ROOT = path.join(__dirname, '../..');
function near(what, got, want, by) { var ok = Math.abs(got - want) <= by; if (ok) good++; else { bad++; console.log('FAIL ' + what + ': ' + got + ', not ' + want); } }
function at(s) { return Date.parse(s) / 1000; }
var times = ['2020-12-21T18:20:00Z', '2026-12-24T01:28:00Z', '2020-12-21T23:41:00Z', '2024-04-08T18:21:00Z', '2026-12-21T20:50:00Z', '2003-08-27T09:50:00Z'].map(at);
var r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/tlw.js'), 'run', 'tests/os/store_sky.tlw'].concat(times.map(String)), { cwd: ROOT, encoding: 'utf8' }), all = r.stdout.trim().split('\n').map(function (l) { return l.split(' ').slice(1).map(function (v) { return v / 1000; }); });
if (all.length !== times.length * 9) { console.log('FAIL ' + r.stdout + r.stderr); process.exit(1); }
function T(i) { var a = all.slice(i * 9, i * 9 + 9); return { sun: a[0], moon: a[1], mercury: a[2], venus: a[3], mars: a[4], jupiter: a[5], saturn: a[6], pole: a[7], turned: a[8] }; }
var c = T(0), d = Math.hypot((c.jupiter[0] - c.saturn[0]) * Math.cos(c.jupiter[1] / 57.2958), c.jupiter[1] - c.saturn[1]); near('Jupiter and Saturn a tenth of a degree apart', d, 0.1, 0.03); near('in the right place', c.jupiter[0], 302.5, 0.1); near('and height', c.jupiter[1], -20.56, 0.1);
near('a full moon', T(1).moon[2], 180, 0.4); near('a half moon', T(2).moon[2], 90, 0.4); near('the eclipse of 2024: Moon before Sun', T(3).moon[0], T(3).sun[0], 0.9); near('and as high', T(3).moon[1], T(3).sun[1], 0.9); near('new moon', (T(3).moon[2] + 180) % 360, 180, 0.4);
near('the shortest day', T(4).sun[1], -23.44, 0.01); near('Mars as near as never before', T(5).mars[2], 0.3727, 0.0005); near('the pole star as high as the place is north', T(0).pole[0], 50, 0.8);
console.log('store_sky: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
