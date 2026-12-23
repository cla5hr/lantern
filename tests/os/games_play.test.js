'use strict';
// Plays Taper, Thaw and Lariat with a script, from the first card to a saved result.
var fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, hold = G.hold, shot = G.shot, close = [{ close: true }], d, s, i, ev, T = require('./games_taper.js');
// ---- Taper: three vaults by their shortest way, with a detour taken back ----
d = G.root('taper'); var L = T.load('apps/taper/levels.txt'), A = { L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown' };
function vault(i, detour) { var way = T.solve(T.parse(L[i].rows, L[i].burn)); return flat((detour ? [key(A[way[0]], 14), key('z', 3)] : []).concat(Array.from(way).map(function (m) { return key(A[m], 10); }), [[{ frames: 10 }]])); }
s = run('taper', flat([key('Enter', 2), vault(0, true), key('Enter', 2), vault(1), shot('taper'), key('Enter', 2), key('l', 5), shot('levels'), close]), { root: d });
ok(+s.best1 === L[0].par && +s.best2 === L[1].par && !s.best3, 'Taper saved ' + JSON.stringify(s));
s = run('taper', flat([key('Enter', 2), key('h', 5), vault(2), close]), { root: d }); // starts where one left off
ok(+s.best3 === L[2].par, 'Taper went on with the third vault: ' + JSON.stringify(s));
s = run('taper', flat([key('Enter', 2), key('l', 5), key('ArrowRight', 2), key('ArrowDown', 2), key('ArrowUp', 2), key('Enter', 3), vault(4), close]), { root: d }); // the fifth vault, chosen with the keys
ok(+s.best5 === L[4].par && !s.best4, 'Taper: a vault chosen with the keys: ' + JSON.stringify(s));
// ---- Thaw: a deal won by dragging the cards ----
d = G.root('thaw'); var U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js'), deal = U.run(C.compile('tests/os/games_thaw.tlw'), { args: ['3'] }).out.split('\n')[2].split(' ');
var W = 860, H = 600, CH = Math.max(70, Math.min(Math.floor((H - 116) * 100 / 330), 210)), CW = Math.floor(CH * 72 / 100); if (8 * (CW + 12) > W - 16) { CW = Math.floor((W - 16) / 8) - 12; CH = Math.floor(CW * 100 / 72); }
var LAP = Math.max(18, Math.min(Math.floor(CH * 27 / 100), Math.floor((H - 110 - 2 * CH) / 5))), ox = (W - 8 * (CW + 12) + 12) >> 1, left = [6, 6, 6, 6, 6, 6, 6, 6];
function spot(i) { return i < 8 ? [ox + i * (CW + 12), 62 + CH + 34 + Math.max(0, left[i] - 1) * LAP] : i < 10 ? [ox + (i - 8) * (CW + 12), 62] : [W / 2 + 16 + (i === 10 ? -CW - 14 : 14), 62]; }
ev = [key('Enter', 60), key('h', 4)];
for (i = 0; i < deal[3].length; i += 2) { var from = +deal[3][i], to = +deal[3][i + 1], a = spot(from), b = spot(to < 2 ? 10 + to : 6 + to); ev.push([{ drag: [a[0] + 9, a[1] + 9, b[0] + 12, b[1] + 12] }, { frames: 2 }]); if (from < 8) left[from]--; if (i === 20) { ev.push(key('z', 2)); ev.push([{ drag: [a[0] + 9, a[1] + 9, b[0] + 12, b[1] + 12] }, { frames: 2 }]); } }
s = run('thaw', flat(ev.concat([[{ frames: 60 }], shot('thaw'), close])), { root: d, args: ['3'] });
ok(+s.wins === 1 && +s.best >= 730, 'Thaw saved ' + JSON.stringify(s));
// ---- Lariat: rounds to the left and right, then giving up ----
d = G.root('lariat'); ev = [key('Enter', 2)];
function rounds() { var e = []; for (var i = 0; i < 156; i++) e.push(hold(i % 52 < 26 ? G.RIGHT : G.LEFT, 4), [{ frames: 2 }]); return flat(e); }
function spiral() { var e = []; for (var i = 0; i < 90; i++) e.push(hold(G.RIGHT, 34), [{ frames: 7 }]); return flat(e); } // drifting circles
ev.push(rounds());
s = run('lariat', flat(ev.concat([key('p', 3), key('ArrowLeft', 1), key('Enter', 90), shot('lariat'), key('Enter', 2), spiral(), key('p', 3), key('ArrowLeft', 1), key('Enter', 60), close])), { root: d }); // Enter on the last card starts again
ok(+s.best1 > 0 && +s.best2 > 0, 'Lariat saved ' + JSON.stringify(s));
G.end('Taper, Thaw and Lariat');
