'use strict';
// Makes baseline JPEG files out of random frequencies, in the unusual ways the format allows, and works out with plain
// arithmetic what they must look like: { file, px (rgba), w, h }.
var rng = require('./webp.js').rng;
var ZIG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
// the tables of the standard, which files may leave out
function hex(s) { return s.match(/../g).map(function (x) { return parseInt(x, 16); }); }
var STD = {
  dc: [{ n: [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], v: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }, { n: [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], v: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }],
  ac: [{ n: [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125], v: hex('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa') },
    { n: [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119], v: hex('0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ', '')) }]
};
function codes(t) { var c = 0, k = 0, r = {}; t.n.forEach(function (n, l) { while (n--) r[t.v[k++]] = [c++, l + 1]; c <<= 1; }); return r; }
// o: seed, w, h, comps: [[h, v], …], adobe: transform or undefined, ids, apart: a scan for each component, restart, late: height at the
// end, bare: no Huffman tables, wide: 16 bit steps, fill: extra FF before markers, again: new steps for the second scan, rich
module.exports = function (o) {
  var r = rng(o.seed), w = o.w, h = o.h, cs = o.comps, hm = 0, vm = 0, out = [], q = [[], []], i;
  cs.forEach(function (c) { hm = Math.max(hm, c[0]); vm = Math.max(vm, c[1]); });
  for (i = 0; i < 64; i++) { q[0].push(1 + r(o.wide ? 300 : 12)); q[1].push(1 + r(20)); }
  var mw = Math.ceil(w / (8 * hm)), mh = Math.ceil(h / (8 * vm));
  function mark(m, d) { if (o.fill) out.push(255, 255); out.push(255, m, d.length + 2 >> 8, d.length + 2 & 255); d.forEach(function (x) { out.push(x); }); }
  function steps(t, k) { mark(0xDB, [(o.wide && !k ? 16 : 0) | t]. concat([].concat.apply([], q[k].map(function (x, j) { x = q[k][ZIG[j]]; return o.wide && !k ? [x >> 8, x & 255] : [x]; })))); }
  out.push(255, 0xD8); if (o.adobe !== undefined) mark(0xEE, [65, 100, 111, 98, 101, 0, 100, 0, 0, 0, 0, o.adobe]);
  steps(0, 0); if (!o.again) steps(1, 1);
  mark(0xC0, [8, (o.late ? 0 : h) >> 8, (o.late ? 0 : h) & 255, w >> 8, w & 255, cs.length].concat([].concat.apply([], cs.map(function (c, k) { return [o.ids ? o.ids[k] : k + 1, c[0] << 4 | c[1], o.again ? 0 : k ? 1 : 0]; }))));
  if (!o.bare) [0, 1].forEach(function (k) { mark(0xC4, [k].concat(STD.dc[k].n, STD.dc[k].v)); mark(0xC4, [16 | k].concat(STD.ac[k].n, STD.ac[k].v)); });
  if (o.restart) mark(0xDD, [o.restart >> 8, o.restart & 255]);
  var data = cs.map(function (c, k) {              // blocks of frequencies, and their pixels
    var bw = mw * c[0], bh = mh * c[1], b = [], px = new Float64Array(bw * bh * 64), qt = q[k ? 1 : 0];
    for (var y = 0; y < bh; y++) for (var x = 0; x < bw; x++) {
      var f = new Int32Array(64), n = r(o.rich || 12); f[0] = Math.round((r(1200) - 600) / qt[0]); while (n--) { var at = r(3) ? r(10) : r(64); f[ZIG[at]] = Math.round((r(160) - 80) / qt[ZIG[at]]); } b.push(f);
      var t = new Float64Array(64), u, v, s; for (u = 0; u < 8; u++) for (i = 0; i < 8; i++) { s = 0; for (v = 0; v < 8; v++) s += (v ? 1 : Math.SQRT1_2) * f[v * 8 + u] * qt[v * 8 + u] * Math.cos((2 * i + 1) * v * Math.PI / 16); t[i * 8 + u] = s / 2; }
      for (i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { s = 0; for (u = 0; u < 8; u++) s += (u ? 1 : Math.SQRT1_2) * t[i * 8 + u] * Math.cos((2 * j + 1) * u * Math.PI / 16); px[(y * 8 + i) * bw * 8 + x * 8 + j] = Math.max(0, Math.min(255, Math.round(s / 2 + 128))); }
    }
    return { bw: bw, bh: bh, b: b, px: px, cw: Math.ceil(Math.ceil(w * c[0] / hm) / 8), ch: Math.ceil(Math.ceil(h * c[1] / vm) / 8) };
  });
  function scan(list) {
    var acc = 0, n = 0, pred = list.map(function () { return 0; }), count = 0, rst = 0;
    mark(0xDA, [list.length].concat([].concat.apply([], list.map(function (k) { return [o.ids ? o.ids[k] : k + 1, k ? 17 : 0]; })), [0, 63, 0]));
    function put(v, l) { while (l--) { acc = acc << 1 | v >> l & 1; if (++n === 8) { out.push(acc); if (acc === 255) out.push(0); acc = 0; n = 0; } } }
    function flush() { while (n) put(1, 1); }
    function value(t, run, v) { var a = Math.abs(v), l = a ? 32 - Math.clz32(a) : 0, c = t[run << 4 | l]; put(c[0], c[1]); if (l) put(v < 0 ? v + (1 << l) - 1 : v, l); }
    function block(j, f) {
      var k = list[j], dc = codes(STD.dc[k ? 1 : 0]), ac = codes(STD.ac[k ? 1 : 0]), run = 0; value(dc, 0, f[0] - pred[j]); pred[j] = f[0];
      for (var i = 1; i < 64; i++) { var v = f[ZIG[i]]; if (!v) { run++; continue; } while (run > 15) { put(ac[0xF0][0], ac[0xF0][1]); run -= 16; } value(ac, run, v); run = 0; }
      if (run) put(ac[0][0], ac[0][1]);
    }
    var one = list.length === 1, d0 = data[list[0]], W = one ? d0.cw : mw, H = one ? d0.ch : mh;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (o.restart && count === o.restart) { flush(); out.push(255, 0xD0 + (rst++ & 7)); pred = pred.map(function () { return 0; }); count = 0; } count++;
      if (one) block(0, d0.b[y * d0.bw + x]); else list.forEach(function (k, j) { var c = cs[k], d = data[k]; for (var v = 0; v < c[1]; v++) for (var u = 0; u < c[0]; u++) block(j, d.b[(y * c[1] + v) * d.bw + x * c[0] + u]); });
    }
    flush();
  }
  if (o.apart) cs.forEach(function (c, k) { if (k === 1 && o.again) steps(0, 1); scan([k]); if (!k && o.late) mark(0xDC, [h >> 8, h & 255]); }); else { scan(cs.map(function (c, k) { return k; })); if (o.late) mark(0xDC, [h >> 8, h & 255]); }
  out.push(255, 0xD9);
  // colours; smaller planes are stretched between the middles of their dots
  var px = Buffer.alloc(w * h * 4, 255);
  function at(k, x, y) {
    var c = cs[k], d = data[k], uw = Math.ceil(w * c[0] / hm), uh = Math.ceil(h * c[1] / vm), fx = Math.max(0, (x + .5) * c[0] / hm - .5), fy = Math.max(0, (y + .5) * c[1] / vm - .5), x0 = Math.min(Math.floor(fx), uw - 1), y0 = Math.min(Math.floor(fy), uh - 1), x1 = Math.min(x0 + 1, uw - 1), y1 = Math.min(y0 + 1, uh - 1), kx = fx - Math.floor(fx), ky = fy - Math.floor(fy), s = d.bw * 8, p = d.px;
    return (p[y0 * s + x0] * (1 - kx) + p[y0 * s + x1] * kx) * (1 - ky) + (p[y1 * s + x0] * (1 - kx) + p[y1 * s + x1] * kx) * ky;
  }
  function c8(v) { return Math.max(0, Math.min(255, Math.round(v))); }
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var s = cs.map(function (c, k) { return at(k, x, y); }), p, ycc = cs.length === 3 ? o.adobe !== 0 && !(o.adobe === undefined && o.ids && String.fromCharCode.apply(null, o.ids) === 'RGB') : cs.length === 4 && o.adobe === 2;
    if (cs.length === 1) p = [s[0], s[0], s[0]]; else p = ycc ? [s[0] + 1.402 * (s[2] - 128), s[0] - .344136 * (s[1] - 128) - .714136 * (s[2] - 128), s[0] + 1.772 * (s[1] - 128)] : s.slice(0, 3);
    p = p.map(c8); if (cs.length === 4) p = p.map(function (v) { return o.adobe === undefined ? (255 - v) * (255 - s[3]) / 255 : v * s[3] / 255; });
    px.set(p.map(c8), (y * w + x) * 4);
  }
  return { file: Buffer.from(out), px: px, w: w, h: h, grey: cs.length === 1 };
};
module.exports.STD = STD;
