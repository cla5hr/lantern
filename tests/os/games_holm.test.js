'use strict';
// Holm: every island that is offered was saved by the steward first; here many are made and played
// again, by the steward, by a careless one and by somebody who builds anything anywhere. Then the
// steward plays in the window to the end, and a day is played by hand, taken back and found again.
var cp = require('child_process'), fs = require('fs'), G = require('./games_run.js'), ok = G.ok, N = 60;
var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run', 'tests/os/games_holm.tlw', String(N)], { encoding: 'utf8' }), lines = r.stdout.trim().split('\n'), wise = 0, dull = [];
ok(lines.pop() === '0 problems', 'the rules: ' + r.stdout + r.stderr); ok(lines.length === 3, 'three settings');
lines.forEach(function (l) { var m = /islands (\d+), thrown away (\d+), wise (\d+), careless (\d+),.* lit on day (\d+)/.exec(l) || []; ok(+m[1] === N && +m[3] === N, 'not every island can be saved: ' + l); wise += +m[3]; dull.push(+m[4]); ok(+m[5] >= 14 && +m[5] <= 26, 'the light is finished on day ' + m[5]); });
ok(dull[0] > dull[2] && dull[1] < N * 0.4 && dull[2] < N * 0.2, 'who never looks at the sea saves ' + dull);
function run(d) { var f = d + '/home/.games/holm.run'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').map(function (l) { return l.split(' ').slice(1).map(Number); }) : null; }
var d = G.root('holm0'), s = G.run('holm', [{ frames: 2400 }].concat(G.key('q'), G.key('7'), G.shot('holm0'), [{ close: true }]), { root: d, args: ['0', '5', 'steward'] });
ok(+s.quiet1 > 100, 'the steward in the window: ' + JSON.stringify(s)); ok(run(d) === null, 'a finished island is still kept'); ok(/^holm first$/m.test(fs.readFileSync(d + '/home/.games/awards.txt', 'utf8')), 'no award');
ok(+s.quiet_name1 === 17 + 37 * 34 && G.saved(d, 'player').name === s.quiet_name1, 'the typed name Q7 is not in the list: ' + JSON.stringify(s));
// by hand: fields on every tile the pointer finds until the wood is gone
d = G.root('holm'); var ev = [[{ frames: 2 }], G.key('Enter', 2)];
for (var y = 120; y < 520; y += 40) for (var x = 60; x < 660; x += 60) { if (x % 180 === 60) ev.push([{ raw: [1, 0, 0, 0, 50, 50, 0, 0] }, { raw: [2, 0, 0, 0, 50, 50, 0, 0] }]); ev.push([{ click: [x, y], button: 0 }]); }
G.run('holm', G.flat(ev.concat([G.shot('holm1'), [{ close: true }]])), { root: d }); var a = run(d);
ok(a && a[0][2] === 1 && a[0][5] < a[1][5], 'building with the mouse: ' + (a && a[0].slice(0, 9) + ' / ' + a[1].slice(0, 9)));
G.run('holm', G.flat([[{ frames: 2 }], G.key('Enter', 2), G.key('u', 2), [{ close: true }]]), { root: d }); var b = run(d); ok(b && b[0].join() === b[1].join() && b[1].join() === a[1].join(), 'the day was not taken back');
G.run('holm', G.flat([[{ frames: 2 }], G.key('Enter', 2), G.key('e', 200), G.key('e', 200), G.shot('holm'), [{ close: true }]]), { root: d }); var c = run(d); ok(c && c[0][2] === 3 && c[0][4] < b[0][4], 'two nights: ' + (c && c[0].slice(0, 9)));
fs.writeFileSync(d + '/home/.games/holm.run', 'holm1 1 2 3\nholm1 9 9 9 9'); s = G.run('holm', G.flat([[{ frames: 2 }], G.key('Enter', 4), G.key('e', 200), [{ close: true }]]), { root: d }); ok(run(d) && run(d)[0][2] === 2, 'a broken file is not replaced by a new island');
G.end('Holm: ' + wise + ' of ' + 3 * N + ' islands saved by the steward, ' + dull.join(', ') + ' of ' + N + ' by a careless one');
