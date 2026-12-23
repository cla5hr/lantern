'use strict';
// Makes WebP files for the tests. lossless(): any picture, with all changes, codes, copies and the colour cache the format
// has; it must come back exactly. lossy(): valid files of random modes, coefficients and settings; what they look like was
// compared once with another decoder and is kept as check sums in webps.json.
var fs = require('fs'), path = require('path');
function rng(seed) { var s = seed * 2654435761 >>> 0 || 1; return function (n) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n; }; }

// ---- container
function chunk(name, data) { var n = data.length, b = Buffer.alloc(8 + n + (n & 1)); b.write(name, 0, 'latin1'); b.writeUInt32LE(n, 4); Buffer.from(data).copy(b, 8); return b; }
function riff(parts) { var d = Buffer.concat([Buffer.from('WEBP')].concat(parts)), h = Buffer.alloc(8); h.write('RIFF', 0); h.writeUInt32LE(d.length, 4); return Buffer.concat([h, d]); }
function u24(v) { return [v & 255, v >> 8 & 255, v >> 16 & 255]; }
function vp8x(flags, w, h) { return chunk('VP8X', [flags, 0, 0, 0].concat(u24(w - 1), u24(h - 1))); }
function animated(w, h, plays, frames) {           // frames: { x, y, w, h, ms, clear, replace, parts }
  return riff([vp8x(0x12, w, h), chunk('ANIM', [0, 0, 0, 0, plays & 255, plays >> 8])].concat(frames.map(function (f) {
    return chunk('ANMF', Buffer.concat([Buffer.from([].concat(u24(f.x / 2), u24(f.y / 2), u24(f.w - 1), u24(f.h - 1), u24(f.ms), [(f.clear ? 1 : 0) | (f.replace ? 2 : 0)]))].concat(f.parts)));
  })));
}

// ---- lossless
function Bits() { this.out = []; this.acc = 0; this.n = 0; }
Bits.prototype.put = function (v, k) { for (var i = 0; i < k; i++) { this.acc |= (v >>> i & 1) << this.n; if (++this.n === 8) { this.out.push(this.acc); this.acc = 0; this.n = 0; } } };
Bits.prototype.end = function () { if (this.n) { this.out.push(this.acc); this.acc = 0; this.n = 0; } return Buffer.from(this.out); };
function lengths(freq, most) {                     // code lengths, not longer than most
  for (var div = 1; ; div *= 2) {
    var q = []; freq.forEach(function (f, i) { if (f) q.push({ f: Math.ceil(f / div), s: [i] }); });
    var len = freq.map(function () { return 0; }); if (q.length === 1) { len[q[0].s[0]] = 1; return len; }
    while (q.length > 1) { q.sort(function (a, b) { return a.f - b.f; }); var a = q.shift(), b = q.shift(), s = a.s.concat(b.s); s.forEach(function (i) { len[i]++; }); q.push({ f: a.f + b.f, s: s }); }
    if (Math.max.apply(null, len) <= most) return len;
  }
}
function codes(len) { var c = 0, r = len.map(function () { return 0; }), m = Math.max.apply(null, len); for (var l = 1; l <= m; l++) { len.forEach(function (x, i) { if (x === l) { var v = 0; for (var k = 0; k < l; k++) v |= (c >> k & 1) << l - 1 - k; r[i] = v; c++; } }); c <<= 1; } return r; }
var ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function writeCode(b, freq, o) {                   // returns put(symbol)
  var used = []; freq.forEach(function (f, i) { if (f) used.push(i); });
  if (!used.length) used = [0];
  if (used.length <= 2 && used[used.length - 1] < 256 && !o.normal) {
    b.put(1, 1); b.put(used.length - 1, 1); b.put(used[0] > 1 ? 1 : 0, 1); b.put(used[0], used[0] > 1 ? 8 : 1); if (used.length === 2) b.put(used[1], 8);
    return function (s) { if (used.length === 2) b.put(s === used[1] ? 1 : 0, 1); };
  }
  if (used.length === 1) { freq = freq.slice(); freq[used[0]] = 1; }
  var len = lengths(freq, o.most || 15), seq = [], i = 0, prev = 8, end = len.length;
  if (o.short) while (end > 2 && !len[end - 1]) end--;
  while (i < end) {
    var v = len[i], n = 1; while (i + n < end && len[i + n] === v) n++;
    if (v === 0 && n >= 11) { n = Math.min(n, 138); seq.push([18, n - 11, 7]); } else if (v === 0 && n >= 3) { n = Math.min(n, 10); seq.push([17, n - 3, 3]); }
    else if (v !== 0 && v === prev && n >= 3) { n = Math.min(n, 6); seq.push([16, n - 3, 2]); } else { n = 1; seq.push([v, 0, 0]); if (v) prev = v; }
    i += n;
  }
  var cf = []; for (i = 0; i < 19; i++) cf.push(0); seq.forEach(function (s) { cf[s[0]]++; });
  var cl = lengths(cf, 7), cc = codes(cl), last = 19; while (last > 4 && !cl[ORDER[last - 1]]) last--;
  b.put(0, 1); b.put(last - 4, 4); for (i = 0; i < last; i++) b.put(cl[ORDER[i]], 3);
  if (o.short) { var m = seq.length; if (m < 2) { seq.push([0, 0, 0]); m = 2; } var k = 0; while (m - 2 >= 1 << 2 + 2 * k) k++; b.put(1, 1); b.put(k, 3); b.put(m - 2, 2 + 2 * k); } else b.put(0, 1);
  var one = cl.filter(Boolean).length === 1;
  seq.forEach(function (s) { if (!one) b.put(cc[s[0]], cl[s[0]]); b.put(s[1], s[2]); });
  var lc = codes(len), single = used.length === 1;
  return function (s) { if (!single) b.put(lc[s], len[s]); };
}
function split(v) { v--; if (v < 4) return [v, 0, 0]; var k = 31 - Math.clz32(v), s = 2 * k + (v >> k - 1 & 1); return [s, v & (1 << k - 1) - 1, k - 1]; }      // a length or distance: symbol, extra bits
function hash(c, bits) { return Math.imul(c, 0x1E35A7BD) >>> 32 - bits; }
var NEAR = {}; (function () { var l = []; for (var y = 0; y < 8; y++) for (var x = -7; x < 9; x++) if (y || x > 0) l.push([x, y]); l.sort(function (a, b) { return a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || Math.abs(a[0]) - Math.abs(b[0]) || b[0] - a[0]; }); l.forEach(function (p, i) { NEAR[p] = i + 1; }); })();
function pixels(b, px, w, h, top, o) {             // px: 0xAARRGGBB
  var cb = o.cache && (top || o.r(2)) ? o.cache : 0, ops = [], i, n = px.length, last = {}, cache = new Uint32Array(1 << cb);
  b.put(cb ? 1 : 0, 1); if (cb) b.put(cb, 4);
  for (i = 0; i < n;) {
    var best = 0, dist = 0;
    if (o.copy) [last[px[i]], i - 1, i - w, i - w + 1, i - w - 1].forEach(function (q) { if (q === undefined || q < 0 || q >= i) return; var l = 0; while (i + l < n && l < 4096 && px[q + l] === px[i + l]) l++; if (l > best) { best = l; dist = i - q; } });
    if (best >= 3) {
      var y = Math.floor(dist / w), x = dist - y * w, d = NEAR[[x, y]] || NEAR[[x - w, y + 1]] || dist + 120; if (o.far) d = dist + 120;
      ops.push({ at: i, l: split(best), d: split(d) }); for (var k = 0; k < best; k++) { last[px[i]] = i; if (cb) cache[hash(px[i], cb)] = px[i]; i++; }
    } else { var hh = cb ? hash(px[i], cb) : 0; if (cb && cache[hh] === px[i]) ops.push({ at: i, c: hh }); else ops.push({ at: i, p: px[i] }); if (cb) cache[hh] = px[i]; last[px[i]] = i; i++; }
  }
  var pb = 0, map = null, groups = 1, mw = 0;
  if (top) {
    if (o.groups) { pb = o.groupBits || 2; mw = Math.ceil(w / (1 << pb)); map = []; for (i = 0; i < mw * Math.ceil(h / (1 << pb)); i++) map.push((o.r(o.groups) << 8 | 0xFF000000) >>> 0); map[0] = (o.groups - 1 << 8 | 0xFF000000) >>> 0; groups = o.groups; b.put(1, 1); b.put(pb - 2, 3); pixels(b, map, mw, map.length / mw, false, o); }
    else b.put(0, 1);
  }
  function group(at) { return map ? map[(Math.floor(at / w) >> pb) * mw + (at % w >> pb)] >>> 8 & 0xFFFF : 0; }
  var f = []; for (i = 0; i < groups; i++) f.push([280 + (cb ? 1 << cb : 0), 256, 256, 256, 40].map(function (m) { var a = []; while (a.length < m) a.push(0); return a; }));
  ops.forEach(function (q) { var g = f[group(q.at)]; if (q.l) { g[0][256 + q.l[0]]++; g[4][q.d[0]]++; } else if (q.c !== undefined) g[0][280 + q.c]++; else { g[0][q.p >> 8 & 255]++; g[1][q.p >> 16 & 255]++; g[2][q.p & 255]++; g[3][q.p >>> 24]++; } });
  var put = f.map(function (g) { return g.map(function (t) { return writeCode(b, t, o); }); });
  ops.forEach(function (q) { var g = put[group(q.at)]; if (q.l) { g[0](256 + q.l[0]); b.put(q.l[1], q.l[2]); g[4](q.d[0]); b.put(q.d[1], q.d[2]); } else if (q.c !== undefined) g[0](280 + q.c); else { g[0](q.p >> 8 & 255); g[1](q.p >> 16 & 255); g[2](q.p & 255); g[3](q.p >>> 24); } });
}
function each(f) { var r = 0; for (var s = 0; s < 32; s += 8) r |= (f(s) & 255) << s; return r >>> 0; }
function c8(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
function minus(a, b) { return each(function (s) { return (a >>> s & 255) - (b >>> s & 255); }); }
function avg(a, b) { return each(function (s) { return (a >>> s & 255) + (b >>> s & 255) >> 1; }); }
function guess(m, l, t, tl, tr) {
  function p(c, s) { return c >>> s & 255; }
  switch (m) {
    case 0: return 0xFF000000; case 1: return l; case 2: return t; case 3: return tr; case 4: return tl;
    case 5: return avg(avg(l, tr), t); case 6: return avg(l, tl); case 7: return avg(l, t); case 8: return avg(tl, t); case 9: return avg(t, tr); case 10: return avg(avg(l, tl), avg(t, tr));
    case 11: var a = 0, b = 0; [0, 8, 16, 24].forEach(function (s) { var e = p(l, s) + p(t, s) - p(tl, s); a += Math.abs(e - p(l, s)); b += Math.abs(e - p(t, s)); }); return a < b ? l : t;
    case 12: return each(function (s) { return c8(p(l, s) + p(t, s) - p(tl, s)); });
    default: var q = avg(l, t); return each(function (s) { var d = p(q, s) - p(tl, s); return c8(p(q, s) + (d < 0 ? -(-d >> 1) : d >> 1)); });
  }
}
function i8(v) { return v << 24 >> 24; }
// rgba: bytes; o: { seed, changes: 'palette predict mix green' in any order, cache, copy, far, groups, groupBits, normal, short, most, modes }
function stream(b, px, w, h, o) {
  var pw = w;
  (o.changes || []).forEach(function (c) {
    var bits = 2 + o.r(3), tw = Math.ceil(pw / (1 << bits)), th = Math.ceil(h / (1 << bits)), t = [], i, x, y, q;
    b.put(1, 1); b.put({ predict: 0, mix: 1, green: 2, palette: 3 }[c], 2);
    if (c === 'green') px = px.map(function (v) { var g = v >> 8 & 255; return ((v & 0xFF00FF00) | ((v >> 16 & 255) - g & 255) << 16 | (v & 255) - g & 255) >>> 0; });
    if (c === 'predict') {
      for (i = 0; i < tw * th; i++) t.push(((o.modes ? o.modes[o.r(o.modes.length)] : o.r(14)) << 8 | 0xFF000000) >>> 0);
      q = px.slice();
      for (y = 0; y < h; y++) for (x = 0; x < pw; x++) { i = y * pw + x; q[i] = minus(px[i], !i ? 0xFF000000 : !y ? px[i - 1] : !x ? px[i - pw] : guess(t[(y >> bits) * tw + (x >> bits)] >> 8 & 15, px[i - 1], px[i - pw], px[i - pw - 1], px[i - pw + 1])); }
      px = q; b.put(bits - 2, 3); pixels(b, t, tw, th, false, o);
    }
    if (c === 'mix') {
      for (i = 0; i < tw * th; i++) t.push((0xFF000000 | o.r(1 << 24)) >>> 0);
      px = px.map(function (v, k) { var m = t[(Math.floor(k / pw) >> bits) * tw + (k % pw >> bits)], g = i8(v >> 8), r = v >> 16 & 255; return ((v & 0xFF00FF00) | (r - (i8(m) * g >> 5) & 255) << 16 | (v & 255) - (i8(m >> 8) * g >> 5) - (i8(m >> 16) * i8(r) >> 5) & 255) >>> 0; });
      b.put(bits - 2, 3); pixels(b, t, tw, th, false, o);
    }
    if (c === 'palette') {
      var pal = [], at = {}; px.forEach(function (v) { if (at[v] === undefined) { at[v] = pal.length; pal.push(v); } });
      if (pal.length > 256) throw new Error('too many colours');
      var k = pal.length > 16 ? 0 : pal.length > 4 ? 1 : pal.length > 2 ? 2 : 3, e = 8 >> k, nw = Math.ceil(pw / (1 << k)); q = [];
      for (i = 0; i < nw * h; i++) q.push(0);
      px.forEach(function (v, j) { x = j % pw; q[Math.floor(j / pw) * nw + (x >> k)] |= at[v] << (x & (1 << k) - 1) * e; });
      b.put(pal.length - 1, 8); pixels(b, pal.map(function (v, j) { return j ? minus(v, pal[j - 1]) : v; }), pal.length, 1, false, o);
      px = q.map(function (v) { return (0xFF000000 | v << 8) >>> 0; }); pw = nw;
    }
  });
  b.put(0, 1);
  pixels(b, px, pw, h, true, o);
}
function lossless(rgba, w, h, o) {                 // the part VP8L
  o = Object.assign({}, o); o.r = rng(o.seed || 1);
  var px = [], clear = 0; for (var i = 0; i < w * h; i++) { px.push((rgba[i * 4 + 3] << 24 | rgba[i * 4] << 16 | rgba[i * 4 + 1] << 8 | rgba[i * 4 + 2]) >>> 0); if (rgba[i * 4 + 3] < 255) clear = 1; }
  var b = new Bits(); b.put(0x2F, 8); b.put(w - 1, 14); b.put(h - 1, 14); b.put(clear, 1); b.put(0, 3);
  stream(b, px, w, h, o);
  return chunk('VP8L', b.end());
}
function alpha(a, w, h, how, filter, o) {          // the part ALPH; how: 0 as it is, 1 lossless
  var q = Buffer.alloc(w * h), x, y, i;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; var l = a[i - 1], u = a[i - w]; q[i] = a[i] - (!filter || !i ? 0 : !y ? l : !x ? u : filter === 1 ? l : filter === 2 ? u : c8(l + u - a[i - w - 1])); }
  if (!how) return chunk('ALPH', Buffer.concat([Buffer.from([filter << 2]), q]));
  o = Object.assign({}, o); o.r = rng(o.seed || 1);
  var b = new Bits(); b.put(1 | filter << 2, 8); stream(b, Array.from(q, function (v) { return (0xFF000000 | v << 8) >>> 0; }), w, h, o); return chunk('ALPH', b.end());
}

// ---- lossy
var T = null;
function tables() {
  if (T) return T;
  var s = fs.readFileSync(path.join(__dirname, '../../../moth/image_vp8_tab.tlw'), 'latin1'); T = {};
  ['COEF', 'UPDATE', 'MODES'].forEach(function (n) { T[n] = /=\s*\[([^\]]*)\]/.exec(s.slice(s.indexOf('const VP8_' + n)))[1].split(',').map(Number); }); return T;
}
function Coder() { this.out = []; this.low = 0; this.range = 255; this.count = 24; }
Coder.prototype.bit = function (v, p) {            // after the description of the format: carries run back through what is written
  var split = 1 + ((this.range - 1) * p >> 8);
  if (v) { this.low += split * 1; this.range -= split; } else this.range = split;
  while (this.range < 128) { this.range *= 2; this.shift(); }
  return v;
};
Coder.prototype.shift = function () {              // low has 8 bits to compare and up to 24 below them that are out already
  this.low *= 2; this.bits = (this.bits || 0) + 1; if (this.bits < 8) return; this.bits = 0;
  var hi = Math.floor(this.low / 256); this.low = this.low % 256; this.byte(hi);
};
Coder.prototype.byte = function (v) { if (v > 255) { var i = this.out.length - 1; while (this.out[i] === 255) this.out[i--] = 0; this.out[i]++; v -= 256; } this.out.push(v); };
Coder.prototype.num = function (v, k) { while (k--) this.bit(v >> k & 1, 128); };
Coder.prototype.opt = function (v, k) { if (this.bit(v ? 1 : 0, 128)) { this.num(Math.abs(v), k); this.bit(v < 0 ? 1 : 0, 128); } };
Coder.prototype.end = function () { for (var i = 0; i < 32; i++) { this.low *= 2; this.bits = (this.bits || 0) + 1; if (this.bits === 8) { this.bits = 0; var hi = Math.floor(this.low / 256); this.low %= 256; this.byte(hi); } } return Buffer.from(this.out); };
var BAND = [0, 1, 2, 3, 6, 4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 7, 0], CAT = [[173, 148, 140], [176, 155, 140, 135], [180, 157, 141, 134, 130], [254, 254, 243, 230, 196, 177, 153, 140, 133, 130, 129]];
function lossy(seed, w, h, o) {                    // the part VP8
  o = o || {}; var t = tables(), r = rng(seed), mw = w + 15 >> 4, mh = h + 15 >> 4, d = new Coder(), i, k;
  function pick(v, other) { return v === undefined ? other : v; }
  d.num(0, 1); d.num(r(2), 1);
  var seg = pick(o.segments, r(2)), segp = [255, 255, 255];
  if (d.bit(seg, 128)) {
    d.bit(1, 128); d.bit(1, 128); var abs = d.bit(r(2), 128);
    for (i = 0; i < 4; i++) d.opt(abs ? r(128) : r(41) - 20, 7);
    for (i = 0; i < 4; i++) d.opt(abs ? r(64) : r(31) - 15, 6);
    for (i = 0; i < 3; i++) if (d.bit(r(4) ? 1 : 0, 128)) { segp[i] = 1 + r(255); d.num(segp[i], 8); }
  }
  d.bit(pick(o.simple, r(3) ? 0 : 1), 128); d.num(pick(o.level, r(64)), 6); d.num(pick(o.sharp, r(8)), 3);
  if (d.bit(r(2), 128) && d.bit(r(2), 128)) for (i = 0; i < 8; i++) d.opt(r(2) ? r(41) - 20 : 0, 6);
  var np = pick(o.parts, r(4)); d.num(np, 2); var part = []; for (i = 0; i < 1 << np; i++) part.push(new Coder());
  d.num(pick(o.q, r(128)), 7); for (i = 0; i < 5; i++) d.opt(r(3) ? 0 : r(31) - 15, 4);
  d.bit(r(2), 128);
  var prob = t.COEF.slice(), often = pick(o.update, r(3)); for (i = 0; i < 1056; i++) if (o.guess && i === o.guess[0]) { prob[i] = o.guess[1]; if (d.bit(o.guess[2], t.UPDATE[i])) d.num(prob[i], 8); } else if (d.bit(typeof often === 'function' ? (often(i) ? 1 : 0) : often === 0 ? 0 : r(often === 1 ? 20 : 2) ? 0 : 1, t.UPDATE[i])) { prob[i] = 1 + r(255); d.num(prob[i], 8); }
  var sp = -1; if (d.bit(r(4) ? 1 : 0, 128)) { sp = 1 + r(255); d.num(sp, 8); }
  var above = [], left, nt = [], nl; for (i = 0; i < mw * 4; i++) above.push(0); for (i = 0; i < mw * 9; i++) nt.push(0);
  var rich = pick(o.rich, r(16));
  function block(c, kind, ctx, from) {             // random coefficients; is there one?
    var n = from, at = kind * 264 + BAND[n] * 33 + ctx * 11, end = r(3) ? from + r(rich + 1) : from; end = Math.min(end, 16);
    while (n < 16) {
      if (!c.bit(n < end ? 1 : 0, prob[at])) return n > from ? 1 : 0;
      while (r(3) === 0 && n < 15 || n + 1 < end && r(4) === 0) { c.bit(0, prob[at + 1]); n++; at = kind * 264 + BAND[n] * 33; }
      c.bit(1, prob[at + 1]);
      var v = o.large ? 1 + r(r(3) ? 80 : 2048) : r(3) ? 1 + r(2) : 1 + r(r(6) ? 12 : 100), next = kind * 264 + BAND[n + 1] * 33;
      if (!c.bit(v > 1 ? 1 : 0, prob[at + 2])) next += 11;
      else {
        next += 22;
        if (!c.bit(v > 4 ? 1 : 0, prob[at + 3])) { if (c.bit(v > 2 ? 1 : 0, prob[at + 4])) c.bit(v - 3, prob[at + 5]); }
        else if (!c.bit(v > 10 ? 1 : 0, prob[at + 6])) { if (!c.bit(v > 6 ? 1 : 0, prob[at + 7])) c.bit(v - 5, 159); else { c.bit(v - 7 >> 1, 165); c.bit(v - 7 & 1, 145); } }
        else { var q = v < 19 ? 0 : v < 35 ? 1 : v < 67 ? 2 : 3; c.bit(q >> 1, prob[at + 8]); c.bit(q & 1, prob[at + 9 + (q >> 1)]); var e = v - 3 - (8 << q); CAT[q].forEach(function (p, j) { c.bit(e >> CAT[q].length - 1 - j & 1, p); }); }
      }
      c.bit(r(2), 128); at = next; n++;
    }
    return 1;
  }
  for (var y = 0; y < mh; y++) {
    left = [0, 0, 0, 0]; nl = [0, 0, 0, 0, 0, 0, 0, 0, 0]; var c = part[y & (1 << np) - 1];
    for (var x = 0; x < mw; x++) {
      if (seg) { var s = r(4); d.bit(s >> 1, segp[0]); d.bit(s & 1, segp[1 + (s >> 1)]); }
      var skip = sp >= 0 ? d.bit(r(3) ? 0 : 1, sp) : 0, whole = pick(o.whole, r(2)), up = x * 4;
      d.bit(whole, 145);
      if (whole) { var m = r(4); if (m < 2) { d.bit(0, 156); d.bit(m, 163); } else { d.bit(1, 156); d.bit(m - 2, 128); } m = [0, 2, 3, 1][m]; for (i = 0; i < 4; i++) { above[up + i] = m; left[i] = m; } }
      else for (i = 0; i < 16; i++) {
        var b = r(10), p = (above[up + (i & 3)] * 10 + left[i >> 2]) * 9; above[up + (i & 3)] = b; left[i >> 2] = b;
        [[0], [1, 0], [1, 1, 0], [1, 1, 1, 0, 0], [1, 1, 1, 0, 1, 0], [1, 1, 1, 0, 1, 1], [1, 1, 1, 1, , , 0], [1, 1, 1, 1, , , 1, 0], [1, 1, 1, 1, , , 1, 1, 0], [1, 1, 1, 1, , , 1, 1, 1]][b].forEach(function (v, j) { d.bit(v, t.MODES[p + j]); });
      }
      m = r(4); d.bit(m ? 1 : 0, 142); if (m) { d.bit(m > 1 ? 1 : 0, 114); if (m > 1) d.bit(m - 2, 183); }
      var a = x * 9;
      if (skip) { for (i = 0; i < (whole ? 9 : 8); i++) { nt[a + i] = 0; nl[i] = 0; } continue; }
      if (whole) nt[a + 8] = nl[8] = block(c, 1, nt[a + 8] + nl[8], 0);
      for (i = 0; i < 16; i++) nt[a + (i & 3)] = nl[i >> 2] = block(c, whole ? 0 : 3, nt[a + (i & 3)] + nl[i >> 2], whole ? 1 : 0);
      for (k = 4; k < 8; k += 2) for (i = 0; i < 4; i++) nt[a + k + (i & 1)] = nl[k + (i >> 1)] = block(c, 2, nt[a + k + (i & 1)] + nl[k + (i >> 1)], 0);
    }
  }
  var first = d.end(), bodies = part.map(function (q) { return q.end(); }), head = Buffer.alloc(10), sizes = Buffer.alloc((bodies.length - 1) * 3);
  head.writeUIntLE(first.length << 5 | 16, 0, 3); head.set([0x9D, 1, 0x2A], 3); head.writeUInt16LE(w, 6); head.writeUInt16LE(h, 8);
  bodies.slice(0, -1).forEach(function (q, j) { sizes.writeUIntLE(q.length, j * 3, 3); });
  return chunk('VP8 ', Buffer.concat([head, first, sizes].concat(bodies)));
}
module.exports = { rng: rng, chunk: chunk, riff: riff, vp8x: vp8x, animated: animated, lossless: lossless, alpha: alpha, lossy: lossy, near: NEAR };
