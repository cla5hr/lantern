'use strict';
// Turns lib/font/signs.txt, the colour signs, into share/font/signs.bin for lib/glyph_sign.tlw. The way of writing them is
// explained at the head of that file. Called by tools/font.js; the table is the same as there. Code 0 holds the palette.
//
// A sign: 1 if it is in colour unless the text says otherwise, then operations  kind << 5 | n
//   0 colour n    1-5 an outline as in tools/font.js    6 a shape: 0 disc 1 ellipse 2 rectangle 3 text
//   7: 0 the sign C (u24)   1 C scaled and moved   2, 3 the same with a dark edge   4 the next outline is a line n wide
// A coordinate is a byte: (value + 14) * 2.
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
var INK = { K: '2c2a35', D: '5b6473', G: 'aab3bf', g: 'dfe4ea', W: 'ffffff', w: 'ffffff', y: 'efa428', Y: 'ffd34d', U: 'fbbf24', O: 'f58220', R: 'e23b3b', r: 'a82a2c', P: 'ffa8ab', p: 'ee5c98',
  V: '8d50c8', v: 'a97bdc', B: '3a7fdc', b: 'a6d5f5', C: '2ec3d6', N: '28407f', L: '58b548', l: 'b3da6a', E: '2f7c3c', M: '8a5a34', m: 'c9925a', H: '4a3124', T: 'f1d8b2', S: 'ffd04a', s: 'cf8f2c' };
var KEYS = Object.keys(INK);
function build(pack) {
  var parts = new Map(), signs = new Map(), lines = [];
  function codeOf(t, l) {
    if (/^\{.+\}$/.test(t)) { if (!parts.has(t)) parts.set(t, 0xE000 + parts.size); return parts.get(t); }
    if (Array.from(t).length !== 1) throw new Error('signs.txt: what is ' + t + ' in: ' + l.slice(0, 60)); return t.codePointAt(0);
  }
  function encode(text, l) {
    var out = [], uses = [];
    function bad(what) { throw new Error('signs.txt: ' + what + ' in: ' + l.slice(0, 80)); }
    function co(v) { var b = Math.round((v + 14) * 2); if (!(b >= 0 && b <= 255)) bad('out of the grid: ' + v); return b; }
    function nums(t, n) { var a = t.split(',').map(Number); if (a.some(isNaN) || (n && a.length !== n)) bad('numbers ' + t); return a; }
    text.split(' ; ').forEach(function (st) {
      var toks = st.trim().split(/\s+/).filter(Boolean), segs = [];
      while (toks.length && /^#[A-Za-z]$/.test(toks[0])) { var k = KEYS.indexOf(toks.shift()[1]); if (k < 0) bad('colour'); out.push(k); }
      if (!toks.length) return;
      var a, m, t = toks[0];
      if (t[0] === '@' || t[0] === '&') {
        m = /^[@&](\S[^\/]*)(?:\/(\S+))?$/.exec(t); if (!m || toks.length > 1) bad('reference ' + st); var c = codeOf(m[1], l); uses.push([c, m[1]]);
        out.push(7 << 5 | (t[0] === '&' ? 2 : 0) + (m[2] ? 1 : 0), c & 255, c >> 8 & 255, c >> 16);
        if (m[2]) { a = nums(m[2], 4); if (Math.abs(a[0]) > 127 || Math.abs(a[1]) > 127) bad('scale'); out.push(a[0] & 255, a[1] & 255, co(a[2]), co(a[3])); }
        return;
      }
      if (t === 'o') { a = nums(toks[1]); if (a.length === 3) out.push(6 << 5, co(a[0]), co(a[1]), a[2] * 2); else if (a.length === 4) out.push(6 << 5 | 1, co(a[0]), co(a[1]), a[2] * 2, a[3] * 2); else bad('disc'); if (toks.length > 2) bad('more'); return; }
      if (t === 'r') { a = nums(toks[1], 5); out.push(6 << 5 | 2, co(a[0]), co(a[1]), co(a[2]), co(a[3]), a[4] * 2); if (toks.length > 2) bad('more'); return; }
      if (t[0] === '=') { a = nums(toks[1], 3); var cs = Array.from(t.slice(1)); out.push(6 << 5 | 3, cs.length, co(a[0]), co(a[1]), a[2] * 2); cs.forEach(function (x) { x = x.codePointAt(0); out.push(x & 255, x >> 8); }); return; }
      if (/^w[\d.]+$/.test(t)) { out.push(7 << 5 | 4, +t.slice(1) * 2); toks.shift(); }
      toks.forEach(function (tok, i) { var q = /^([vhq]):(.*)$/.exec(tok); if (i === 0 && q) bad('start'); segs.push({ k: q ? q[1] : 'l', p: nums(q ? q[2] : tok, q && q[1] === 'q' ? 4 : 2) }); });
      if (!segs.length) bad('nothing');
      var i = 0, first = true;
      while (i < segs.length) {
        var k = segs[i].k, run = [segs[i++].p], want = k;
        while (i < segs.length && run.length < 31) { want = k === 'v' || k === 'h' ? (want === 'v' ? 'h' : 'v') : k; if (segs[i].k !== want) break; run.push(segs[i++].p); }
        out.push((k === 'l' ? first ? 1 : 2 : k === 'v' ? 3 : k === 'h' ? 4 : 5) << 5 | run.length); first = false;
        run.forEach(function (p) { p.forEach(function (v) { out.push(co(v)); }); });
      }
    });
    return { ops: out, uses: uses, name: l.slice(0, 40) };
  }
  fs.readFileSync(path.join(ROOT, 'lib/font/signs.txt'), 'utf8').split(/\r?\n/).forEach(function (l) {
    if (!l || l[0] === '#') return;
    var k = l.indexOf(' '), name = l.slice(0, k), c = codeOf(name, l), g = encode(l.slice(k + 1), l);
    if (signs.has(c)) throw new Error('signs.txt: twice: ' + name);
    g.adv = /^\p{Emoji_Presentation}$/u.test(name) ? 1 : 0; signs.set(c, g);
  });
  for (var h = 0; h < 24; h++) { // clocks: every full and every half hour
    var hour = h % 12 + 1, a = (hour + (h > 11 ? 0.5 : 0)) * Math.PI / 6, b = h > 11 ? 14 : 78, t = '#D o 50,46,46 ; #W o 50,46,39 ; #K w6 50,46 50,' + b + ' ; w7 50,46 ' + (50 + Math.sin(a) * 20).toFixed(1) + ',' + (46 + Math.cos(a) * 20).toFixed(1) + ' ; o 50,46,5', x = encode(t, t);
    x.adv = 1; signs.set(0x1F550 + h, x);
  }
  signs.forEach(function (g) { g.uses.forEach(function (u) { if (!signs.has(u[0])) throw new Error('signs.txt: missing ' + u[1] + ' in ' + g.name); }); });
  var pal = []; KEYS.forEach(function (k) { pal.push(parseInt(INK[k].slice(0, 2), 16), parseInt(INK[k].slice(2, 4), 16), parseInt(INK[k].slice(4), 16)); });
  signs.set(0, { adv: 0, ops: pal });
  signs.set(1, { adv: 0, ops: [KEYS.indexOf('S'), KEYS.indexOf('s'), KEYS.indexOf('H'), KEYS.indexOf('w'), KEYS.indexOf('G'), KEYS.indexOf('B'), parts.get('{looks}') & 255, parts.get('{looks}') >> 8] });     // skin, its edge, hair, white with an edge, that edge, the blue of keys, the part with eyes and mouth
  var b = pack(signs); fs.mkdirSync(path.join(ROOT, 'share/font'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'share/font/signs.bin'), b);
  return { signs: signs.size - parts.size - 2, signBytes: b.length };
}
module.exports = { build: build };
