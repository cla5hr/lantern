'use strict';
// Bluster: the three computer opponents play each other often enough to see that each is stronger
// than the one before and that neither shore is better; then whole matches are played in the window.
var cp = require('child_process'), fs = require('fs'), G = require('./games_run.js'), ok = G.ok, N = 100;
var r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run', 'tests/os/games_bluster.tlw', String(N)], { encoding: 'utf8' }), won = {}, lines = r.stdout.trim().split('\n');
ok(lines.pop() === '0 problems', 'the pond: ' + r.stdout + r.stderr);
lines.forEach(function (l) { var a = l.split(' '); won[a[0] + ' ' + a[1]] = +a[2]; ok(+a[4] >= 25 && +a[4] <= 90, 'a match takes ' + a[4] + ' s: ' + l); });
ok(won['Fresh Calm'] >= 75, 'Fresh wins only ' + won['Fresh Calm'] + ' against Calm'); ok(won['Stormy Fresh'] >= 60, 'Stormy wins only ' + won['Stormy Fresh'] + ' against Fresh'); ok(won['Stormy Calm'] >= won['Fresh Calm'], 'Stormy is no better against Calm than Fresh is');
['Calm Calm', 'Fresh Fresh', 'Stormy Stormy'].forEach(function (k) { ok(won[k] > N * 0.33 && won[k] < N * 0.67, k + ': ' + won[k]); });
// ---- in the window ----
var d = G.root('bluster0'), s = G.run('bluster', [{ frames: 7000 }].concat(G.shot('bluster0'), [{ close: true }]), { root: d, args: ['watch', '2', '0', '3'] });
ok(+s.watched === 1 && Math.max(+s.left, +s.right) >= 1, 'a match of the computer against itself: ' + JSON.stringify(s));
// by hand against Calm: up and down the shore, a breath every second
d = G.root('bluster'); var ev = [G.key('Enter', 2)];
for (var i = 0; i < 150; i++) ev.push([{ raw: [1, 0, 0, 0, 100, 100, 0, 0] }], G.hold(i % 8 < 4 ? 259 : 258, 14), [{ frames: 10 }, { raw: [2, 0, 0, 0, 100, 100, 0, 0] }, { frames: 18 }]);
s = G.run('bluster', G.flat(ev.concat([[{ frames: 200 }], G.shot('bluster'), [{ close: true }]])), { root: d }); ok(+s.played === 1, 'a match by hand: ' + JSON.stringify(s));
// a friend: the rival button three times, then nobody touches a key; the spring decides
d = G.root('bluster2'); s = G.run('bluster', G.flat([[{ frames: 2 }], G.key('ArrowLeft'), G.key('Enter', 2), G.key('Enter', 2), G.key('Enter', 2), G.shot('bluster2a'), G.key('ArrowRight'), G.key('Enter', 2), [{ frames: 7000 }], G.shot('bluster2'), G.key('Enter', 30), G.key('Escape', 3), [{ close: true }]]), { root: d });
ok(+s.rival === 3, 'the rival is not a friend: ' + JSON.stringify(s)); ok(/^bluster friend$/m.test(fs.existsSync(d + '/home/.games/awards.txt') ? fs.readFileSync(d + '/home/.games/awards.txt', 'utf8') : ''), 'no award for a match with a friend');
G.end('Bluster: Fresh beats Calm ' + won['Fresh Calm'] + ', Stormy beats Fresh ' + won['Stormy Fresh'] + ' and Calm ' + won['Stormy Calm'] + ' times in ' + N);
