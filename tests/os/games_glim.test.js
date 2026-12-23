'use strict';
// Glim: every garden the game makes has exactly one answer, judged by a second solver that shares
// nothing with the game's own, and the easy ones need no trying out. Then one is solved in the window.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), G = require('./games_run.js'), ok = G.ok, D = [[-1, 0], [1, 0], [0, -1], [0, 1]], PER = +process.argv[3] || 24;
function gardens(from, n, check) { var r = U.run(C.compile('tests/os/games_glim.tlw'), { args: [String(from), String(n)], check: check, limit: 100000 }); ok(!r.error, 'the maker: ' + r.error); return r.out.trim().split('\n').map(parse); }
function parse(l) {
  var p = l.split(' '), n = +p[2], clues = [], re = /\.|([LRUDZN])(\d+)/g, m, c = 0;
  while ((m = re.exec(p[3]))) { if (m[1]) clues.push({ x: c % n, y: c / n | 0, dir: 'LRUD'.indexOf(m[1]), sleeps: m[1] === 'Z', far: +m[2] }); c++; }
  function counts(s) { return Array.from(s).map(function (k) { return k === '-' ? -1 : +k; }); }
  return { level: +p[0], seed: +p[1], n: n, cells: c, clues: clues, row: counts(p[4]), col: counts(p[5]), answer: p[6], hard: +p[7], ways: +p[8] };
}
function solve(g) { // all answers, at most two: decides moth after moth, then the squares that are left
  var n = g.n, found = {};
  function put(a, x, y, v) { // false if it can't be
    if (x < 0 || y < 0 || x >= n || y >= n) return v === 2; var i = y * n + x; if (a[i]) return a[i] === v; a[i] = v; if (v === 2) return true;
    for (var dy = -1; dy < 2; dy++) for (var dx = -1; dx < 2; dx++) if ((dx || dy) && !put(a, x + dx, y + dy, 2)) return false; return true;
  }
  function lines(a) { for (var k = 0; k < n; k++) for (var s = 0; s < 2; s++) { var want = s ? g.col[k] : g.row[k], on = 0, open = 0; if (want < 0) continue; for (var i = 0; i < n; i++) { var v = a[s ? i * n + k : k * n + i]; if (v === 1) on++; else if (!v) open++; } if (on > want || on + open < want) return false; } return true; }
  function options(a, c) { // what can be true about one moth
    var list = [], b, d, k, e, j, fine;
    if (c.sleeps) { b = a.slice(); fine = put(b, c.x, c.y, 2); for (d = 0; d < 4; d++) for (k = 1; k < n; k++) fine = fine && put(b, c.x + D[d][0] * k, c.y + D[d][1] * k, 2); return fine && lines(b) ? [b] : []; }
    for (d = 0; d < 4; d++) { if (c.dir >= 0 && c.dir !== d) continue; for (k = c.far || 1; k <= (c.far || n - 1); k++) {
      var x = c.x + D[d][0] * k, y = c.y + D[d][1] * k; if (x < 0 || y < 0 || x >= n || y >= n) break; b = a.slice(); fine = put(b, c.x, c.y, 2) && put(b, x, y, 1);
      for (e = 0; e < 4; e++) for (j = 1; j <= k; j++) if (j < k || (e !== d && c.dir >= 0)) fine = fine && put(b, c.x + D[e][0] * j, c.y + D[e][1] * j, 2);
      if (fine && lines(b)) list.push(b);
    } } return list;
  }
  (function go(a, left) {
    if (Object.keys(found).length > 1) return;
    if (left.length) { var best = null, at = 0; left.forEach(function (c, i) { var o = options(a, c); if (!best || o.length < best.length) { best = o; at = i; } }); var rest = left.slice(); rest.splice(at, 1); best.forEach(function (b) { go(b, rest); }); return; }
    var i = a.indexOf(0); if (i < 0) { if (lines(a)) found[a.map(function (v) { return v === 1 ? 1 : 0; }).join('')] = 1; return; }
    [1, 2].forEach(function (v) { var b = a.slice(); if (put(b, i % n, i / n | 0, v) && lines(b)) go(b, []); });
  })(new Array(n * n).fill(0), g.clues);
  return Object.keys(found);
}
var all = gardens(1, PER), one = 0, seen = {}, tried = 0;
all.forEach(function (g) {
  var a = solve(g), name = 'garden ' + g.level + '/' + g.seed;
  ok(a.length === 1 && a[0] === g.answer, name + ' has ' + a.length + ' answers' + (a.length === 1 ? ', not the game\'s' : '')); if (a.length === 1) one++;
  ok(g.cells === [6, 7, 8, 8, 10][g.level] * g.n && g.ways === 1, name + ': the game counts ' + g.ways); ok(g.hard === 1 || (g.level > 2 && g.hard === 2), name + ' is of grade ' + g.hard); if (g.hard === 2) tried++;
  ok(!seen[g.answer], name + ' is there twice'); seen[g.answer] = 1;
});
ok(tried > PER / 2, 'only ' + tried + ' of the hard gardens need thinking ahead');
ok(JSON.stringify(gardens(7, 1)) === JSON.stringify(all.filter(function (g) { return g.seed === 7; })), 'the same seed gives another garden');
gardens(3, 1, true); // the maker with memory checks
// ---- in the window: marked with keys, interrupted and finished ----
var g = all.filter(function (q) { return q.level === 2 && q.seed === 5; })[0], dir = G.root('glim'), x = g.n >> 1, y = g.n >> 1, keys = [];
function to(c) { var tx = c % g.n, ty = c / g.n | 0; for (; x < tx; x++) keys.push('ArrowRight'); for (; x > tx; x--) keys.push('ArrowLeft'); for (; y < ty; y++) keys.push('ArrowDown'); for (; y > ty; y--) keys.push('ArrowUp'); }
Array.from(g.answer).forEach(function (v, c) { if (v === '1') { to(c); keys.push('Enter'); } });
var half = keys.length >> 1; while (keys[half - 1] !== 'Enter') half++;
G.run('glim', G.flat([G.key('Enter', 2)].concat(keys.slice(0, half).map(function (k) { return G.key(k, 1); }), [[{ close: true }]])), { root: dir, args: ['2', '5'] });
var kept = require('fs').readFileSync(dir + '/home/.games/glim.run', 'utf8'); ok(/^2 5 0 \d+ 0 [012]{64}$/.test(kept), 'the garden was not kept: ' + kept);
x = y = g.n >> 1; var rest = []; Array.from(g.answer).forEach(function (v, c) { if (v === '1' && kept.slice(-64)[c] !== '1') { keys = []; to(c); keys.push('Enter'); rest = rest.concat(keys); } });
var s = G.run('glim', G.flat([[{ frames: 60 }], G.key('Enter', 2)].concat(rest.map(function (k) { return G.key(k, 1); }), [[{ frames: 200 }], G.shot('glim'), G.key('b', 2), G.key('Enter', 60), [{ close: true }]])), { root: dir });
ok(+s.solved === 1 && +s.best1 > 0 && +s.level3 === 1 && +s.best_name1 === 2, 'Glim saved ' + JSON.stringify(s));
ok(!require('fs').existsSync(dir + '/home/.games/glim.run'), 'a solved garden was kept'); ok(/^glim first$/m.test(require('fs').readFileSync(dir + '/home/.games/awards.txt', 'utf8')), 'no award');
G.end('Glim: ' + one + ' of ' + all.length + ' gardens have exactly one answer, ' + tried + ' need thinking ahead');
