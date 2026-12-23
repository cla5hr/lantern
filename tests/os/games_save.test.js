'use strict';
// Plays Sootfall, Vesper and Weather Jar, leaves and comes back: what was saved has to be there.
var fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, hold = G.hold, shot = G.shot, close = [{ close: true }], d, s, i, ev, one, two, file;
// ---- Sootfall: explore, leave, come back, climb down, burn out ----
d = G.root('sootfall'); var file = path.join(d, 'home/.games/sootfall.run');
function state() { var b = fs.readFileSync(file); return { floor: b.readInt32LE(16), turn: b.readInt32LE(20), oil: b.readInt32LE(40) }; }
run('sootfall', flat([key('Enter', 2), key('x', 120), key('x', 120), close]), { root: d }); one = state();
ok(one.turn > 5 && one.floor >= 1 && one.oil > 0, 'Sootfall kept ' + JSON.stringify(one));
run('sootfall', flat([key(' ', 9), key(' ', 9), key(' ', 9), close]), { root: d }); two = state();
ok(two.turn === one.turn + 3 && two.floor === one.floor, 'Sootfall went on: ' + JSON.stringify(one) + ' ' + JSON.stringify(two));
// down to the third floor by the shortest way, read from the saved run; whoever stands in the way is struck
function way() { // steps from the player to the stairs
  var b = fs.readFileSync(file), at = b.readInt32LE(28) * 44 + b.readInt32LE(24), from = {}, q = [at], D = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -44, ArrowDown: 44 }; from[at] = null;
  while (q.length) { var c = q.shift(); if (b[116 + c] === 4) { for (var o = []; from[c]; c = from[c][0]) o.unshift(from[c][1]); return o; } for (var k in D) { var e = c + D[k], t = b[116 + e]; if (!(e in from) && t !== 0 && t < 5) { from[e] = [c, k]; q.push(e); } } }
  return [];
}
d = G.root('sootfall2'); file = path.join(d, 'home/.games/sootfall.run'); run('sootfall', close, { root: d, args: ['12'] });
for (i = 0; i < 24 && fs.existsSync(file) && state().floor < 3; i++) run('sootfall', flat([[{ frames: 30 }]].concat(way().slice(0, 14).map(function (k) { return key(k, 8); }), [key(state().oil < 60 ? '1' : '3', 8), key('1', 8), shot('gift'), close])), { root: d });
ok(fs.existsSync(file) && state().floor === 3, 'Sootfall: did not get down to the third floor in ' + i + ' sittings: ' + (fs.existsSync(file) ? JSON.stringify(state()) : 'died'));
if (process.argv[2] === '-v') console.log('third floor after', i, 'sittings', JSON.stringify(state()));
ev = []; for (i = 0; i < 9; i++) ev.push(key('f', 9)); for (i = 0; i < 90; i++) ev.push(key(' ', 7)); // flares eat the oil, the rest burns down
s = run('sootfall', flat(ev.concat([[{ frames: 60 }], shot('sootfall'), close])), { root: d });
ok(+s.deepest === 3 && +s.best1 >= 100 && !fs.existsSync(file), 'Sootfall ended: ' + JSON.stringify(s));
// ---- Vesper: a flight on a fixed island, then landing ----
d = G.root('vesper');
s = run('vesper', flat([[{ resize: [320, 200] }], key('Enter', 220), hold(G.LEFT, 30), key(' ', 30), key('p', 3), key('ArrowLeft', 1), key('Enter', 3), close]), { root: d, args: ['3', 'demo'] });
ok(+s.best1 > 0, 'Vesper saved ' + JSON.stringify(s));
// ---- Weather Jar: sand and water stay in the jar ----
d = G.root('weatherjar'); file = path.join(d, 'home/.games/weatherjar.dat');
function jar() { var b = fs.readFileSync(file), c = {}, t = 0; for (var p = 5; p + 3 <= b.length; p += 3) { c[b[p + 1]] = (c[b[p + 1]] || 0) + b[p]; t += b[p]; } return { cells: t, of: c, head: b.toString('latin1', 0, 4) }; }
run('weatherjar', flat([key('Enter', 2), close]), { root: d }); one = jar();
run('weatherjar', flat([key('Enter', 2), key('1', 1), [{ raw: [4, 0, 300, 160, 0, 0, 0, 0] }, { frames: 40 }, { raw: [3, 0, 420, 170, 0, 0, 0, 1] }, { frames: 40 }, { raw: [5, 0, 420, 170, 0, 0, 0, 0] }, { frames: 60 }], close]), { root: d }); two = jar();
ok(one.cells === 200 * 118 && two.cells === one.cells && one.head === 'WJ1\n', 'the jar holds ' + one.cells + ' and ' + two.cells + ' cells');
ok(Object.keys(two.of).some(function (m) { return two.of[m] > (one.of[m] || 0) + 100; }), 'nothing was poured: ' + JSON.stringify(one.of) + ' ' + JSON.stringify(two.of));
run('weatherjar', close, { root: d }); s = jar(); ok(JSON.stringify(s.of) === JSON.stringify(two.of), 'the jar changed while closed: ' + JSON.stringify(two.of) + ' ' + JSON.stringify(s.of));
// ---- Thaw: a deal that was begun waits ----
d = G.root('thaw'); file = path.join(d, 'home/.games/thaw.run'); var opt = { root: d, args: ['5'] };
run('thaw', flat([key('Enter', 3)].concat('12345678123456'.split('').map(function (k) { return key(k, 12); }), [close])), opt); one = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; ok(/^\d+ \d \d ([a-j]{2})+$/.test(one), 'Thaw kept ' + one);
run('thaw', flat([key('Enter', 3), close]), { root: d }); two = fs.readFileSync(file, 'utf8'); ok(two === one, 'Thaw changed the deal: ' + one + ' / ' + two);
run('thaw', flat([key('Enter', 3), key('u', 12), close]), { root: d }); two = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; ok(two.split(' ')[2] === '1' && two.split(' ')[3] === one.split(' ')[3].slice(0, -2), 'Thaw takes a move back: ' + one + ' / ' + two);
fs.writeFileSync(file, '5 0 0 zzzz'); run('thaw', flat([key('Enter', 3), key('1', 12), close]), { root: d });
G.end('Sootfall, Vesper, Weather Jar and Thaw');
