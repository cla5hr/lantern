'use strict';
// The puzzle promises: every Taper level can be solved in the number of steps it states, every
// deal of Thaw can be won, and every floor of Sootfall can be walked. Taper and Thaw are judged
// by rules written a second time here in JavaScript.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), T = require('./games_taper.js'), bad = 0;
function fail(m) { if (++bad < 20) console.log('FAIL ' + m); }
function run(file, args, stdin, check) { var r = U.run(C.compile(file), { args: args, stdin: stdin || '', check: check }); if (r.error) { fail(file + ': ' + r.error + '\n  ' + r.trace.join('\n  ')); } return r.out.replace(/\n$/, '').split('\n'); }
// ---- Taper ----
var levels = T.load('apps/taper/levels.txt'), D = { L: 0, R: 1, U: 2, D: 3 };
function walker(l) { // one step at a time; shares nothing with the solvers
  var g = l.rows.map(function (r) { return r.split(''); }), lamps = [], ice = [], slabs = [], col = [-1, -1], s = { x: 0, y: 0, f: l.burn, lit: 0, ice: 0, slab: 0 };
  g.forEach(function (r, y) { r.forEach(function (c, x) { var k = x + ',' + y; if (c === '@') { s.x = x; s.y = y; } if (/[o12]/.test(c)) { if (c !== 'o') col[+c - 1] = lamps.length; lamps.push(k); } if (c === 'I') ice.push(k); if (c === ':') slabs.push(k); }); });
  function has(set, list, k) { return !!(set & 1 << list.indexOf(k)); }
  return { s: s, all: (1 << lamps.length) - 1, w: g[0].length, go: function (m) {
    var x = s.x + (m === 'L' ? -1 : m === 'R' ? 1 : 0), y = s.y + (m === 'U' ? -1 : m === 'D' ? 1 : 0), c = g[y][x], k = x + ',' + y, had = s.f;
    if (c === '#') return; if (c === ':' && has(s.slab, slabs, k)) return;
    if (/[AB]/.test(c) && !(s.lit >> col[c === 'A' ? 0 : 1] & 1)) return; if (/[ab]/.test(c) && s.lit >> col[c === 'a' ? 0 : 1] & 1) return;
    if (c === 'I' && !has(s.ice, ice, k)) { if (had) { s.ice |= 1 << ice.indexOf(k); s.f = 0; } return; }
    if (g[s.y][s.x] === ':') s.slab |= 1 << slabs.indexOf(s.x + ',' + s.y);
    s.x = x; s.y = y; s.f = Math.max(0, had - 1);
    if (c === '@') s.f = l.burn; if (c === '~') s.f = 0;
    if (/[o12]/.test(c)) { if (had) s.lit |= 1 << lamps.indexOf(k); if (has(s.lit, lamps, k)) s.f = l.burn; }
  } };
}
function wins(l, way) { var w = walker(l); for (var i = 0; i < way.length; i++) { if (w.s.lit === w.all) return false; w.go(way[i]); } return w.s.lit === w.all; }
var seed = 11; function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; }
var walks = [], text = '';
levels.forEach(function (l, i) { for (var k = 0; k < 6; k++) { var way = T.solve(T.parse(l.rows, l.burn)) || '', m = way.slice(0, rnd(way.length)); for (var j = 0; j < 60; j++) m += 'LRUD'[rnd(4)]; walks.push([l, m]); text += i + ' ' + m + '\n'; } });
var out = run('tests/os/games_taper.tlw', [], text), solved = 0, seenRows = {};
if (levels.length < 40) fail('only ' + levels.length + ' levels');
levels.forEach(function (l, i) {
  var way = T.solve(T.parse(l.rows, l.burn)), game = out[i].split(' '), key = l.rows.join(), ok = true;
  function no(m) { ok = false; fail('level ' + l.no + ': ' + m); }
  if (l.no !== i + 1) no('has the wrong number'); if (seenRows[key]) no('appears twice'); seenRows[key] = 1;
  if (!way) no('cannot be solved'); else { if (way.length !== l.par) no('takes ' + way.length + ' steps, not ' + l.par); if (!wins(l, way)) no('the found way does not win'); }
  if (+game[0] !== l.no || +game[1] !== l.burn || +game[2] !== l.par || +game[3] !== l.par || !wins(l, game[4])) no('the game thinks ' + out[i]);
  if (ok) solved++;
});
var steps = 0;
walks.forEach(function (q, i) {
  var w = walker(q[0]), got = out[levels.length + i].trim().split(' ');
  for (var j = 0; j < q[1].length; j++) { w.go(q[1][j]); steps++; var s = w.s, want = [s.y * w.w + s.x, s.f, s.lit, s.ice, s.slab].join(); if (got[j] !== want) { fail('level ' + q[0].no + ', walk ' + q[1].slice(0, j + 1) + ': ' + got[j] + ', not ' + want); break; } }
});
// ---- Thaw ----
function shuffled(seed) { var s = (Math.imul(seed, 2654435761) ^ 0x2545F491) >>> 0 || 1, c = []; for (var i = 0; i < 48; i++) c.push(i); for (i = 47; i > 0; i--) { s = (s ^ s << 13) >>> 0; s = (s ^ s >>> 17) >>> 0; s = (s ^ s << 5) >>> 0; var j = Number(BigInt(s) * BigInt(i + 1) >> 32n), t = c[i]; c[i] = c[j]; c[j] = t; } return c; }
function fits(top, c, down) { if (top < 0) return true; var d = ((c % 12 - top % 12) * (down ? -1 : 1) + 12) % 12; return d >= 1 && d <= (Math.floor(top / 12) === Math.floor(c / 12) ? 3 : 2); }
function thaw(line) { // null if the printed way wins, else what is wrong
  var p = line.split(' '), n = +p[0], cards = Array.from(p[2]).map(function (c) { return c.charCodeAt(0) - 48; }), want = shuffled(n * 41 + +p[1]), cols = [], top = [-1, -1], pocket = [-1, -1], piled = 0;
  if (+p[1] < 0) return 'has no deal that can be won'; if (cards.join() !== want.join()) return 'was shuffled differently'; if (cards.slice().sort(function (a, b) { return a - b; }).some(function (c, i) { return c !== i; })) return 'is not a full pack';
  for (var i = 0; i < 8; i++) cols.push(cards.slice(i * 6, i * 6 + 6));
  for (i = 0; i < p[3].length; i += 2) {
    var from = +p[3][i], to = +p[3][i + 1], c = from < 8 ? cols[from].pop() : pocket[from - 8];
    if (!(c >= 0)) return 'move ' + i / 2 + ' takes nothing'; if (from > 7) pocket[from - 8] = -1;
    if (to < 2) { if (!fits(top[to], c, to === 1)) return 'move ' + i / 2 + ' is not allowed'; top[to] = c; piled++; } else { if (from > 7 || pocket[to - 2] >= 0) return 'move ' + i / 2 + ' to a full pocket'; pocket[to - 2] = c; }
  }
  return piled === 48 ? null : 'leaves cards behind';
}
var DEALS = 80, won = 0; out = run('tests/os/games_thaw.tlw', [String(DEALS), 'steps']);
var table = out.shift(), at = 0, odd = 0;
for (var pile = 0; pile < 2; pile++) for (var top = -1; top < 48; top++) for (var c = 0; c < 48; c++) if (table[at++] > '0' !== fits(top, c, pile === 1)) { if (!odd++) fail('Thaw: ' + c + ' on ' + top + ', pile ' + pile); }
if (at !== table.length) fail('Thaw: ' + table.length + ' steps');
out.forEach(function (l) { var e = thaw(l); if (e) fail('deal ' + l.split(' ')[0] + ' ' + e); else won++; });
if (won !== DEALS) fail('only ' + won + ' deals of ' + DEALS);
// ---- Sootfall ----
var soot = run('tests/os/games_sootfall.tlw', ['240', '0']); if (!/^0 problems/.test(soot[soot.length - 1])) fail(soot.join('\n'));
var soot2 = run('tests/os/games_sootfall.tlw', ['8', '0'], '', true); if (!/^0 problems/.test(soot2[soot2.length - 1])) fail('checked: ' + soot2.join('\n'));
console.log(solved + ' of ' + levels.length + ' Taper levels solvable at par by two solvers, ' + steps + ' steps alike; ' + won + ' of ' + DEALS + ' Thaw deals won, ' + (at - odd) + ' of ' + at + ' card steps alike; Sootfall ' + soot[soot.length - 1]);
process.exitCode = bad ? 1 : 0;
