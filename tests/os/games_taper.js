'use strict';
// Taper's rules, solver and level maker, written independently of the game (apps/taper/rules.tlw).
//   node tests/os/games_taper.js make CHAPTER SECONDS SEED   finds levels for one chapter -> build/tmp-games/taperN.json
//   node tests/os/games_taper.js join                        writes apps/taper/levels.txt
// Tiles: # wall, . floor, @ hearth and start, o lamp, 1 2 lamps that move shutters, A B open when lamp 1 2
// burns, a b close when it burns, I ice, : cracked slab, ~ draught.
var fs = require('fs'), path = require('path');
function parse(rows, burn) {
  var h = rows.length, w = rows[0].length, L = { w: w, h: h, burn: burn, cell: new Uint8Array(w * h), no: new Uint8Array(w * h), start: -1, lamps: 0, ice: 0, slabs: 0, col: [-1, -1] };
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var c = rows[y][x], i = y * w + x; L.cell[i] = c.charCodeAt(0);
    if (c === '@') L.start = i; else if (c === 'o' || c === '1' || c === '2') { if (c !== 'o') L.col[+c - 1] = L.lamps; L.no[i] = L.lamps++; } else if (c === 'I') L.no[i] = L.ice++; else if (c === ':') L.no[i] = L.slabs++;
  }
  return L;
}
var TAB = new Int32Array(1 << 21), PREV = new Int32Array(1 << 20), MOVE = new Uint8Array(1 << 20), QUE = new Int32Array(1 << 20), STAMP = new Int32Array(1 << 21), stamp = 0;
// Shortest solution as a string of LRUD, or null. State: cell 7 bits, flame 4, lamps 6, ice 5, slabs 9.
function solve(L, limit) {
  if (L.start < 0 || L.lamps > 6 || L.ice > 5 || L.slabs > 9 || L.w * L.h > 128) return null;
  var N = L.burn, all = (1 << L.lamps) - 1, D = [-1, 1, -L.w, L.w], n = 0, head = 0, mask = TAB.length - 1; stamp++;
  limit = Math.min(limit || 400000, QUE.length - 1); solve.seen = 0;
  function add(s, from, m) {
    var h = Math.imul(s, 0x9E3779B1) >>> 11;
    while (STAMP[h] === stamp) { if (TAB[h] === s) return; h = (h + 1) & mask; }
    STAMP[h] = stamp; TAB[h] = s; QUE[n] = s; PREV[n] = from; MOVE[n] = m; n++;
  }
  add(L.start | N << 7, -1, 0);
  while (head < n && n < limit) {
    var s = QUE[head], p = s & 127, f = s >> 7 & 15, lit = s >> 11 & 63, ice = s >> 17 & 31, slab = s >>> 22;
    if (lit === all) { var out = ''; for (var k = head; PREV[k] >= 0; k = PREV[k]) out = 'LRUD'[MOVE[k]] + out; solve.seen = n; return out; }
    for (var d = 0; d < 4; d++) {
      var q = p + D[d], c = L.cell[q], nf = f > 0 ? f - 1 : 0, nl = lit, ns = slab, nq = q, ni = ice;
      if (c === 35) continue;
      if (c === 58 && slab >> L.no[q] & 1) continue;
      if (c === 65 || c === 66) { if (!(lit >> L.col[c - 65] & 1)) continue; }
      if (c === 97 || c === 98) { if (lit >> L.col[c - 97] & 1) continue; }
      if (c === 73 && !(ice >> L.no[q] & 1)) { if (!f) continue; ni |= 1 << L.no[q]; nf = 0; nq = p; }
      else {
        if (c === 64) nf = N;
        if (c === 111 || c === 49 || c === 50) { if (f > 0) nl |= 1 << L.no[q]; if (nl >> L.no[q] & 1) nf = N; }
        if (c === 126) nf = 0;
        if (L.cell[p] === 58) ns |= 1 << L.no[p];
      }
      add(nq | nf << 7 | nl << 11 | ni << 17 | ns << 22, head, d);
    }
    head++;
  }
  solve.seen = n; return null;
}
function rnd(seed) { var s = seed >>> 0 || 1; return function (n) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return Math.floor(s / 4294967296 * n); }; }
// what each chapter uses: size from … to, burn, tile counts
var CH = [
  { w: [7, 9], h: [6, 7], burn: [4, 6], lamps: [2, 4], par: [9, 30], use: {} },
  { w: [8, 10], h: [6, 8], burn: [5, 7], lamps: [2, 4], par: [18, 46], use: { I: [1, 4] } },
  { w: [8, 10], h: [7, 8], burn: [5, 7], lamps: [3, 5], par: [18, 48], use: { ':': [3, 8] } },
  { w: [9, 11], h: [7, 8], burn: [5, 8], lamps: [3, 5], par: [20, 52], use: { '~': [2, 6], I: [0, 2] } },
  { w: [9, 12], h: [7, 9], burn: [6, 8], lamps: [3, 5], par: [24, 60], use: { A: [1, 2], a: [1, 2], I: [0, 2] } },
  { w: [10, 13], h: [8, 9], burn: [6, 9], lamps: [4, 5], par: [34, 86], use: { A: [1, 2], a: [0, 2], B: [1, 1], b: [0, 1], I: [1, 3], ':': [2, 5], '~': [1, 3] } }
];
function lerp(r, t) { return Math.round(r[0] + (r[1] - r[0]) * t); }
function make(ch, t, r, ms) {
  var C = CH[ch], w = lerp(C.w, t) + 0, h = lerp(C.h, t), burn = lerp(C.burn, t) - (r(3) === 0 ? 1 : 0), best = null, end = Date.now() + ms, want = [], par = lerp(C.par, t);
  var nl = lerp(C.lamps, t), use = {}, k; for (k in C.use) use[k] = C.use[k][0] + r(C.use[k][1] - C.use[k][0] + 1);
  if (t < 0.3) for (k in use) use[k] = C.use[k][0];
  if (use.A || use.a) want.push('1'); if (use.B || use.b) want.push('2'); while (want.length < nl) want.push('o');
  for (k in use) for (var i = 0; i < use[k]; i++) want.push(k);
  function blank() {
    var g = []; for (var i = 0; i < w * h; i++) { var x = i % w, y = i / w | 0; g.push(x === 0 || y === 0 || x === w - 1 || y === h - 1 || r(100) < 34 ? '#' : '.'); }
    ['@'].concat(want).forEach(function (c) { put(g, c); }); return g;
  }
  function put(g, c) { for (var n = 0; n < 200; n++) { var i = r(w * h), x = i % w, y = i / w | 0; if (x > 0 && y > 0 && x < w - 1 && y < h - 1 && (g[i] === '.' || g[i] === '#')) { g[i] = c; return; } } }
  function rows(g) { var o = []; for (var y = 0; y < h; y++) o.push(g.slice(y * w, y * w + w).join('')); return o; }
  function worth(g, deep) {
    var L = parse(rows(g), burn), s = solve(L, 60000); if (!s) return -1;
    var v = 100 - Math.abs(par - s.length) * 2 + Math.min(12, Math.log(solve.seen) * 1.2);
    // squares nobody needs look untidy; big empty rooms are dull
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { var i = y * w + x; if (g[i] !== '#' && g[i + 1] !== '#' && g[i + w] !== '#' && g[i + w + 1] !== '#') v -= 1.2; }
    // tiles the shortest way really touches
    var p = L.start, used = {}, D = { L: -1, R: 1, U: -w, D: w };
    for (var m of s) { var q = p + D[m]; if (/[I:~AaBb12]/.test(g[q])) used[q] = 1; if (g[q] !== 'I' || used['m' + q]) p = q; if (g[q] === 'I') used['m' + q] = 1; }
    for (var u in used) if (u[0] !== 'm') v += 3;
    if (deep) for (var j = 0; j < g.length; j++) if (/[I:~AaBb]/.test(g[j])) { // a special tile has to matter
      var was = g[j]; g[j] = '.'; var a = solve(parse(rows(g), burn), 60000); g[j] = '#'; var b = solve(parse(rows(g), burn), 60000); g[j] = was;
      if (a && a.length === s.length) v -= b && b.length === s.length ? 9 : 3;
    }
    return v;
  }
  while (Date.now() < end) {
    var g = blank(), v = worth(g, false), fail = 0, top = v, keep = g;
    for (var turn = 0; fail < 260 && Date.now() < end; turn++) {
      var o = g.slice(), n = 1 + r(3);
      while (n--) {
        var a = r(w * h), b = r(w * h), ax = a % w, ay = a / w | 0, bx = b % w, by = b / w | 0;
        if (!ax || !ay || ax === w - 1 || ay === h - 1) continue;
        if (g[a] === '#') g[a] = '.'; else if (g[a] === '.') g[a] = '#';
        else if (bx && by && bx < w - 1 && by < h - 1) { var z = g[a]; g[a] = g[b]; g[b] = z; }
      }
      var u = worth(g, false), heat = 6 * Math.exp(-turn / 500);
      if (u > 0 && (u >= v || r(1000) < 1000 * Math.exp((u - v) / heat))) { if (u > v) fail = 0; v = u; if (v > top) { top = v; keep = g.slice(); } } else { g = o; fail++; }
    }
    g = keep; v = top > 0 ? worth(g, true) : -1;
    if (v > 0 && (!best || v > best.v)) best = { v: v, rows: tidy(rows(g), burn), burn: burn, par: 0 };
  }
  if (best) { var s = solve(parse(best.rows, burn)); best.par = s.length; best.way = s; best.seen = solve.seen; }
  return best;
}
// Turns floor nobody can reach into wall and cuts empty borders.
function tidy(rows, burn) {
  var g = rows.map(function (r) { return r.split(''); }), h = g.length, w = g[0].length, seen = {}, q = [], x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[y][x] === '@') q.push([x, y]);
  while (q.length) { var p = q.pop(), k = p[0] + ',' + p[1]; if (seen[k] || g[p[1]][p[0]] === '#') continue; seen[k] = 1; q.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]); }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (!seen[x + ',' + y]) g[y][x] = '#';
  function solid(r) { return r.every(function (c) { return c === '#'; }); }
  while (solid(g[0]) && solid(g[1])) g.shift(); while (solid(g[g.length - 1]) && solid(g[g.length - 2])) g.pop();
  function col(i) { return g.map(function (r) { return r[i]; }); }
  while (solid(col(0)) && solid(col(1))) g.forEach(function (r) { r.shift(); }); while (solid(col(g[0].length - 1)) && solid(col(g[0].length - 2))) g.forEach(function (r) { r.pop(); });
  return g.map(function (r) { return r.join(''); });
}
function load(file) { // [{no, burn, par, rows}]
  var out = [], cur = null;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach(function (l) { var m = /^= (\d+) (\d+) (\d+)/.exec(l); if (m) { cur = { no: +m[1], burn: +m[2], par: +m[3], rows: [] }; out.push(cur); } else if (cur && l && l[0] !== '/') cur.rows.push(l); });
  return out;
}
module.exports = { parse: parse, solve: solve, load: load };
if (require.main === module) {
  var cmd = process.argv[2], dir = path.join(__dirname, '../../build/tmp-games');
  if (cmd === 'make') {
    var ch = +process.argv[3], secs = +process.argv[4], r = rnd(+process.argv[5] || 1), f = path.join(dir, 'taper' + ch + '.json'), have = []; try { have = JSON.parse(fs.readFileSync(f)); } catch (e) { }
    for (var i = 0; i < 8; i++) { var b = make(ch, i / 7, r, secs * 1000 / 8); if (b && (!have[i] || b.v > have[i].v)) have[i] = b; }
    fs.writeFileSync(f, JSON.stringify(have));
    have.forEach(function (b, i) { console.log(ch + '.' + i, 'value', b.v.toFixed(1), 'burn', b.burn, 'par', b.par, 'states', b.seen, b.way); if (process.argv[6]) console.log(b.rows.join('\n')); });
  } else if (cmd === 'join') {
    var all = [], txt = ''; for (ch = 0; ch < 6; ch++) { var c = JSON.parse(fs.readFileSync(path.join(dir, 'taper' + ch + '.json'))).filter(Boolean); c.sort(function (a, b) { return a.par + Math.log(a.seen) * 2 - b.par - Math.log(b.seen) * 2; }); all = all.concat(c); }
    all.forEach(function (b, i) { txt += '= ' + (i + 1) + ' ' + b.burn + ' ' + b.par + '\n' + b.rows.join('\n') + '\n'; });
    fs.writeFileSync(path.join(__dirname, '../../apps/taper/levels.txt'), '// number, steps a flame lasts, fewest steps to solve (made and checked by tests/os/games_taper.js)\n' + txt); console.log(all.length + ' levels');
  }
}
