'use strict';
// Unpacks raw deflate data (RFC 1951). The page carries its system disk packed; this file also runs inside Moth, so it stays plain.
var LENS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
var DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// A table over 15 bits: entry = symbol << 4 | length of its code; bits come lowest first.
function table(lens, n) {
  var max = 0, i, count = new Int32Array(16), next = new Int32Array(16), code = 0;
  for (i = 0; i < n; i++) { count[lens[i]]++; if (lens[i] > max) max = lens[i]; }
  count[0] = 0;
  for (i = 1; i < 16; i++) { code = (code + count[i - 1]) << 1; next[i] = code; }
  var size = 1 << max, t = new Int32Array(size);
  for (i = 0; i < n; i++) {
    var l = lens[i]; if (l === 0) continue;
    var c = next[l]++, r = 0, k; for (k = 0; k < l; k++) { r = r << 1 | c & 1; c >>= 1; }
    for (k = r; k < size; k += 1 << l) t[k] = i << 4 | l;
  }
  return { t: t, mask: size - 1 };
}
function inflate(src, size) {
  var out = new Uint8Array(size), at = 0, p = 0, hold = 0, have = 0, last = false, i, fixL = null, fixD = null;
  function bits(n) { while (have < n) { hold |= src[p++] << have; have += 8; } var v = hold & (1 << n) - 1; hold >>>= n; have -= n; return v; }
  while (!last) {
    last = bits(1) === 1; var kind = bits(2), lt, dt;
    if (kind === 0) {
      p -= have >> 3; hold = 0; have = 0; var n = src[p] | src[p + 1] << 8; p += 4;
      if (at + n > size || p + n > src.length) throw new Error('damaged data'); out.set(src.subarray(p, p + n), at); at += n; p += n; continue;
    }
    if (kind === 1) {
      if (!fixL) { var a = new Uint8Array(288); for (i = 0; i < 288; i++) a[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; fixL = table(a, 288); var b = new Uint8Array(30); for (i = 0; i < 30; i++) b[i] = 5; fixD = table(b, 30); }
      lt = fixL; dt = fixD;
    } else if (kind === 2) {
      var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), all = new Uint8Array(320);
      for (i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
      var ct = table(cl, 19); i = 0;
      while (i < nl + nd) {
        while (have < 7) { hold |= src[p++] << have; have += 8; }
        var e = ct.t[hold & ct.mask], s = e >> 4; if (!(e & 15)) throw new Error('damaged data'); hold >>>= e & 15; have -= e & 15;
        if (s < 16) all[i++] = s; else { var v = s === 16 ? all[i - 1] : 0, r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r-- > 0) all[i++] = v; }
      }
      lt = table(all.subarray(0, nl), nl); dt = table(all.subarray(nl, nl + nd), nd);
    } else throw new Error('damaged data');
    var lit = lt.t, lm = lt.mask, dis = dt.t, dm = dt.mask;
    for (;;) {
      while (have < 15) { hold |= src[p++] << have; have += 8; }
      var x = lit[hold & lm], y = x & 15, sym = x >> 4; if (y === 0) throw new Error('damaged data'); hold >>>= y; have -= y;
      if (sym < 256) { if (at === size) throw new Error('damaged data'); out[at++] = sym; continue; }
      if (sym === 256) break;
      if (sym > 285) throw new Error('damaged data');         // not a length: such a block could go on for ever
      var len = LENS[sym - 257] + (LEXT[sym - 257] ? bits(LEXT[sym - 257]) : 0);
      while (have < 15) { hold |= src[p++] << have; have += 8; }
      x = dis[hold & dm]; y = x & 15; if (y === 0) throw new Error('damaged data'); hold >>>= y; have -= y; sym = x >> 4; if (sym > 29) throw new Error('damaged data');
      var ext = sym < 4 ? 0 : (sym >> 1) - 1, from = at - DIST[sym] - (ext ? bits(ext) : 0);
      if (from < 0 || at + len > size) throw new Error('damaged data');
      while (len-- > 0) out[at++] = out[from++];
    }
    if (p - (have >> 3) > src.length) throw new Error('damaged data');
  }
  if (at !== size) throw new Error('damaged data');
  return out;
}
exports.inflate = inflate;
