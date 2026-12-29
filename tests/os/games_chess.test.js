'use strict';
// Chess without its window: the number of games that are possible from known and from random positions, the special rules, the ends, the
// names of the moves, random games; the mind finds mates, takes what hangs and keeps to its time, and each level is stronger than the one
// before; two friends on a slow wire always see the same game, whatever crosses on the way.    [-v]
var cp = require('child_process'), G = require('./games_run.js'), ok = G.ok, checks = 0, talk = process.argv[2] === '-v';
function run(args, opt) {
  var t = Date.now(), r = cp.spawnSync(process.execPath, ['tools/tlw.js', 'run'].concat(opt || [], 'tests/os/games_chess.tlw', args.split(' ')), { encoding: 'utf8', maxBuffer: 1 << 26 }), m = /(\d+) checks, (\d+) wrong/.exec(r.stdout); if (talk) console.log(args, (opt || []).join(' '), Date.now() - t, 'ms', m ? m[0] : '');
  if (m) checks += +m[1]; ok(r.status === 0, args + ': ' + r.stdout.slice(0, 1500) + r.stderr.slice(0, 800)); return r.stdout.replace(/\r/g, '').trim().split('\n');
}
run('rules 4 60'); run('mind 8'); var time = run('time')[0]; run('friends 600'); run('rules 2 2', ['--check', '--limit', '40000']); run('friends 12', ['--check', '--limit', '40000']);

// ---- a second opinion: the same rules once more, written in another way (squares 0-63, a copy for each move, attacks looked up from the square that is attacked) ----
function parse(t) { var a = t.split(' '), b = []; a[0].split('/').reverse().forEach(function (row) { Array.from(row).forEach(function (c) { if (c > '0' && c < '9') for (var i = 0; i < +c; i++) b.push(''); else b.push(c); }); }); return { b: b, w: a[1] === 'w', c: a[2], e: a[3] === '-' ? -1 : (a[3].charCodeAt(1) - 49) * 8 + a[3].charCodeAt(0) - 97 }; }
function white(c) { return c < 'a'; }
function ray(b, s, dx, dy, far, see) { var x = s % 8 + dx, y = (s >> 3) + dy; for (var i = 0; i < far && x >= 0 && x < 8 && y >= 0 && y < 8; i++, x += dx, y += dy) { see(y * 8 + x, b[y * 8 + x]); if (b[y * 8 + x]) return; } }
var ALL = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
function hit(b, s, w) { // does White (w) or Black attack s?
  var yes = false;
  ALL.forEach(function (d, i) { ray(b, s, d[0], d[1], 8, function (t, c) { if (!c || white(c) !== w) return; var k = c.toUpperCase(), near = Math.max(Math.abs(t % 8 - s % 8), Math.abs((t >> 3) - (s >> 3))) === 1; if (k === 'Q' || k === (i < 4 ? 'R' : 'B') || near && (k === 'K' || k === 'P' && i > 3 && (t < s) === w)) yes = true; }); });
  JUMP.forEach(function (d) { ray(b, s, d[0], d[1], 1, function (t, c) { if (c && white(c) === w && c.toUpperCase() === 'N') yes = true; }); }); return yes;
}
function next(p) { // all positions after one move
  var out = [], b = p.b;
  function go(s, t, as) {
    var n = b.slice(), c = p.c, k = b[s].toUpperCase(), e = -1; n[t] = as || b[s]; n[s] = '';
    if (k === 'P' && t === p.e) n[t + (p.w ? -8 : 8)] = ''; if (k === 'P' && Math.abs(t - s) === 16) e = (s + t) / 2;
    if (k === 'K') { c = c.replace(p.w ? /[KQ]/g : /[kq]/g, ''); if (t - s === 2) { n[t - 1] = n[t + 1]; n[t + 1] = ''; } if (s - t === 2) { n[t + 1] = n[t - 2]; n[t - 2] = ''; } }
    [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']].forEach(function (r) { if (s === r[0] || t === r[0]) c = c.replace(r[1], ''); });
    if (!hit(n, n.indexOf(p.w ? 'K' : 'k'), !p.w)) out.push({ b: n, w: !p.w, c: c, e: e });
  }
  b.forEach(function (c, s) {
    if (!c || white(c) !== p.w) return; var k = c.toUpperCase(), up = p.w ? 1 : -1;
    function step(t, o) { if (!o || white(o) !== p.w) go(s, t); }
    if (k === 'N') JUMP.forEach(function (d) { ray(b, s, d[0], d[1], 1, step); }); else if (k !== 'P') ALL.forEach(function (d, i) { if (k === 'R' && i > 3 || k === 'B' && i < 4) return; ray(b, s, d[0], d[1], k === 'K' ? 1 : 8, step); });
    else { var on = function (t) { if (t > 55 || t < 8) ['Q', 'R', 'B', 'N'].forEach(function (q) { go(s, t, p.w ? q : q.toLowerCase()); }); else go(s, t); }; ray(b, s, 0, up, (s >> 3) === (p.w ? 1 : 6) ? 2 : 1, function (t, o) { if (!o) on(t); }); [-1, 1].forEach(function (d) { ray(b, s, d, up, 1, function (t, o) { if (o ? white(o) !== p.w : t === p.e) on(t); }); }); }
    if (k === 'K' && !hit(b, s, !p.w)) { var K = p.w ? 'K' : 'k', Q = p.w ? 'Q' : 'q'; if (p.c.indexOf(K) >= 0 && !b[s + 1] && !b[s + 2] && !hit(b, s + 1, !p.w)) go(s, s + 2); if (p.c.indexOf(Q) >= 0 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !hit(b, s - 1, !p.w)) go(s, s - 2); }
  });
  return out;
}
function count(p, d) { return next(p).reduce(function (n, q) { return n + (d > 1 ? count(q, d - 1) : 1); }, 0); }
var asked = run('list 5 160'), t0 = Date.now(); ok(asked.length === 160, 'positions out of random games: ' + asked.length);
asked.forEach(function (l) { var a = l.split('|'), p = parse(a[0]); [1, 2, 3].forEach(function (d) { if (+a[d] || d < 3) ok(count(p, d) === +a[d], a[0] + ': ' + count(p, d) + ' games of ' + d + ' moves, not ' + a[d]); }); }); if (talk) console.log('second opinion', Date.now() - t0, 'ms');

// ---- the levels against each other ----
var won = [[1, 0, 24, 15], [2, 1, 20, 16], [3, 2, 4, 3]].map(function (l) { var r = run('levels ' + l.slice(0, 3).join(' '))[0].split(' ').map(Number); ok(r[2] >= l[3], 'level ' + (l[0] + 1) + ' wins only ' + r[2] + ' of ' + l[2] + ' games against level ' + (l[0])); return r[2] + ':' + r[4]; });
console.log(checks + ' checks inside, levels ' + won.join(', ') + ', ' + time); G.end('Chess: rules, mind and wire');
