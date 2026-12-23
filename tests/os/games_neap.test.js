'use strict';
// Neap: the way that comes with every level is played by the game's own rules and has to take the
// pearl and reach the beacon; the solver has to find ways of its own, and none without the tide.
// Then some levels are played in the window, by the game itself and by hand.
var fs = require('fs'), G = require('./games_run.js'), ok = G.ok, N = require('./games_neap.js'), way = N.replay(), works = 0, tides = 0;
var text = fs.readFileSync(N.FILE, 'utf8').split('\n'), heads = text.filter(function (l) { return l[0] === '@'; });
ok(way.length >= 20 && way.length === heads.length, way.length + ' levels, ' + heads.length + ' titles');
way.forEach(function (l) { ok(l.out && l.pearl, 'level ' + l.no + ' cannot be done the way it says: ' + JSON.stringify(l)); if (l.out && l.pearl) works++; if (l.turns) tides++; });
ok(tides === way.length - 1, 'the tide is needed in ' + tides + ' levels');
text.forEach(function (l, i) { if (l[0] !== '@') return; var rows = text.slice(i + 1, i + 18), all = rows.join(''), h = l.split('|'); ok(rows.every(function (r) { return r.length === 30 && /^[#=^vSEoABVCRLK.-]+$/.test(r); }), l + ' is not 17 rows of 30'); ok(/^[^S]*S[^S]*$/.test(all) && /^[^E]*E[^E]*$/.test(all) && /^[^o]*o[^o]*$/.test(all), l + ' needs one start, one beacon and one pearl'); ok(+h[1] > +h[2], l + ': low water is not lower than high water'); });
[2, 7, 13, 19].forEach(function (n) { var a = N.run(['solve', n]); ok(/^[a-l]+$/.test(a[0]), 'the solver finds no way through level ' + n); a = N.run(['solve', n, 'dry', 250]); ok(/^none \d+ states/.test(a[0]), 'level ' + n + ' without the tide: ' + a[0]); });
// ---- in the window ----
[1, 9, 15, 24].forEach(function (n) { var s = G.run('neap', G.flat([[{ frames: 900 }], G.shot('neap' + n), [{ close: true }]]), { root: G.root('neap' + n), args: [String(n), 'demo'] }); ok(+s.watched === n && !s['time' + n], 'level ' + n + ' did not play itself: ' + JSON.stringify(s)); });
var d = G.root('neap'), ev = [G.key('Enter', 2), [{ raw: [1, 0, 0, 0, G.RIGHT, 0, 0, 0] }]]; // running and jumping gets one through the first level
for (var i = 0; i < 40; i++) ev.push([{ raw: [1, 0, 0, 0, 32, 32, 0, 0] }, { frames: 16 }, { raw: [2, 0, 0, 0, 32, 32, 0, 0] }, { frames: 7 }]);
var s = G.run('neap', G.flat(ev.concat([[{ frames: 90 }], G.shot('neap'), [{ close: true }]])), { root: d });
ok(+s.time1 > 200, 'the first level by hand: ' + JSON.stringify(s)); ok(/^neap first$/m.test(fs.existsSync(d + '/home/.games/awards.txt') ? fs.readFileSync(d + '/home/.games/awards.txt', 'utf8') : ''), 'no award');
G.end('Neap: ' + works + ' of ' + way.length + ' levels have a way that works, ' + tides + ' of them with the tide');
