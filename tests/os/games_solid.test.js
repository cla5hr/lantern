'use strict';
// lib/solid.tlw: random faces against a slow and exact way to draw them, unpleasant numbers, pictures whose sums must stay the same, land without gaps.
// The plain interpreter and the translator must draw the same pictures. After a wanted change of the pictures: put the new sums here, and look at
// share/tallow/examples/crate.tlw.
var cp = require('child_process'), n = 0, bad = 0, SUMS = '9131c1d3 9c495ff9 81176c0c 1e8eaf68 f131feb2';
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function run(args, flags) { var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run'].concat(flags || [], ['tests/os/games_solid.tlw'], args), { encoding: 'utf8' }); return r.stdout + r.stderr; }
for (var seed = 1; seed <= 6; seed++) {
  var o = run(['150', String(seed)]), m = /(\d+) pixels, (\d+) on a face, (\d+) faces cut/.exec(o) || [];
  ok(/^0 problems$/m.test(o), 'seed ' + seed + ':\n' + o); ok(+m[1] > 1e6 && +m[3] > 100, 'seed ' + seed + ' looked at ' + m[1] + ' pixels'); ok(o.indexOf('pictures: ' + SUMS) >= 0, 'the pictures have changed: ' + (/pictures.*/.exec(o) || [o])[0]);
}
var c = run(['4', '9'], ['--check']); ok(/^0 problems$/m.test(c) && c.indexOf(SUMS) >= 0, 'with checked memory:\n' + c);
console.log((n - bad) + ' of ' + n + ' checks passed: the library for bodies in space'); process.exitCode = bad ? 1 : 0;
