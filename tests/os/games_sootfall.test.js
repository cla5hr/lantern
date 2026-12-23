'use strict';
// How hard Sootfall is: a careful player (looks at lamp, health and what stands near) and a careless
// one play whole runs with fixed seeds in all three nights. About one careful run in four is won in
// the middle one; care has to pay, every run has to end.
var cp = require('child_process'), N = 40, n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function play(how) { var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run', 'tests/os/games_sootfall.tlw', '0', String(N), how], { encoding: 'utf8' }), w = []; r.stdout.split('\n').forEach(function (l) { var m = /^night (\d): won (\d+) of (\d+),.* never ended (\d+)/.exec(l); if (m) { w[+m[1]] = +m[2]; ok(+m[3] === N && m[4] === '0', how + ': ' + l); } }); ok(w.length === 3, how + ': ' + r.stdout + r.stderr); return w; }
var c = play('careful'), d = play('dull');
ok(c[0] >= N * 0.7, 'the mild night is won ' + c[0] + ' times in ' + N); ok(c[1] >= N * 0.15 && c[1] <= N * 0.45, 'the dark night is won ' + c[1] + ' times in ' + N); ok(c[2] >= 1 && c[2] <= c[1], 'the black night is won ' + c[2] + ' times in ' + N);
ok(d[0] < c[0] && d[1] < c[1] && d[0] >= 4, 'without care ' + d);
console.log((n - bad) + ' of ' + n + ' checks passed: Sootfall won by a careful player ' + c.join(', ') + ', by a careless one ' + d.join(', ') + ' times in ' + N + ' (mild, dark, black)'); process.exitCode = bad ? 1 : 0;
