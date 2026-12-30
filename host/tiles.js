'use strict';
// The picture of a screen in few bytes, tile by tile (host/show.js sends them). A tile has 32 x 32 points, fewer at the right and lower edge; a point is a word 0xFFBBGGRR.
//   exact(px, w, h, most)   every point as it is: letters, windows, lines. Null if that takes more than `most` bytes.
//   rough(px, w, h, fine)   for pictures and games: 8 x 8 points at a time as waves, small ones left out; fine 0 to 3, 3 is the best.
//   decode(kind, bytes, w, h, px)   both back again. The bytes are a stranger's: whatever they are, it does a bounded amount of work and writes w * h points.
// Both write yes and no answers with a coder that learns how likely each is: an answer that was expected costs a small part of a bit.
var SIDE = 32, EXACT = 1, ROUGH = 2;

// ---- answers ----
// The coder keeps an interval, low to high, cuts it where the odds say, and goes on with one of the parts. Bytes in which both ends agree are finished.
function Odds(n) { this.p = new Uint16Array(n); this.n = new Uint8Array(n); this.clear(); }
Odds.prototype.clear = function () { this.p.fill(32768); this.n.fill(0); };
var PACE = [2, 3, 3, 4, 4, 4, 4, 4, 5];               // how fast an answer changes the odds: the first ones most
function learn(o, c, bit) { var n = o.n[c], s = PACE[n]; if (n < 8) o.n[c] = n + 1; if (bit) o.p[c] += 65535 - o.p[c] >> s; else o.p[c] -= o.p[c] >> s; }
function cut(o, c, low, high) { var r = high - low >>> 0, p = o.p[c] >> 4; if (p < 24) p = 24; else if (p > 4071) p = 4071; return low + (r >>> 12) * p + ((r & 4095) * p >>> 12) >>> 0; }
var out = new Uint8Array(16384), at = 0, low = 0, high = 0, most = 0;
function begin(limit) { at = 0; low = 0; high = 0xFFFFFFFF; most = Math.min(limit, out.length - 8); }
function put(o, c, bit) {
  var m = cut(o, c, low, high); learn(o, c, bit);
  if (bit) high = m; else low = m + 1 >>> 0;
  while (((low ^ high) & 0xFF000000) === 0) { if (at < out.length) out[at] = high >>> 24; at++; low = low << 8 >>> 0; high = (high << 8 | 255) >>> 0; }
}
function finish() { // enough of one number in the interval to tell it
  if (at + 4 > out.length) return null;
  if (low > 0) { var v = low + (high - low >>> 1) >>> 0, k; for (k = 24; k > 0; k -= 8) { var t = v >>> k << k >>> 0; if (t >= low && t <= high) { v = t; break; } } while (v) { out[at++] = v >>> 24; v = v << 8 >>> 0; } }
  return out.slice(0, at);
}
var inp = null, pos = 0, code = 0;
function open(b) { inp = b; low = 0; high = 0xFFFFFFFF; code = 0; for (pos = 0; pos < 4; pos++) code = (code << 8 | (pos < b.length ? b[pos] : 0)) >>> 0; }
function get(o, c) {
  var m = cut(o, c, low, high), bit = code <= m ? 1 : 0; learn(o, c, bit);
  if (bit) high = m; else low = m + 1 >>> 0;
  while (((low ^ high) & 0xFF000000) === 0) { low = low << 8 >>> 0; high = (high << 8 | 255) >>> 0; code = (code << 8 | (pos < inp.length ? inp[pos] : 0)) >>> 0; pos++; }
  return bit;
}
// A number from 0 to 1023: first how many bits it has, one answer for each, then these without the first; the highest of them learn, too. c: 26 places for odds.
function putNumber(o, c, v) { var n = 0, k; while (v >> n) n++; for (k = 0; k < n; k++) put(o, c + k, 1); if (n < 10) put(o, c + n, 0); for (k = n - 2; k >= 0; k--) put(o, c + 10 + (k === n - 2 ? n : 11 + Math.min(k, 3)), v >> k & 1); }
function getNumber(o, c) { var n = 0, k, v; while (n < 10 && get(o, c + n)) n++; if (!n) return 0; v = 1; for (k = n - 2; k >= 0; k--) v = v << 1 | get(o, c + 10 + (k === n - 2 ? n : 11 + Math.min(k, 3))); return v; }
function fold(d) { return d < 0 ? -2 * d - 1 : 2 * d; }
function unfold(v) { return v & 1 ? -(v + 1 >> 1) : v >> 1; }

// ---- exactly ----
// Each point: is it like the one on the left? Above? Above on the right or left? One of the last colours? Else how far it is from what the neighbours let expect.
var SAME = 0, NEW = 512, FAR = 640, exactOdds = new Odds(1024), last = new Int32Array(16);
function around(px, w, x, y, i) { // the neighbours; outside of the tile: black, or what is nearest
  n1 = x > 0 ? px[i - 1] : y > 0 ? px[i - w] : -16777216; n2 = y > 0 ? px[i - w] : n1; n3 = y > 0 && x > 0 ? px[i - w - 1] : n2; n4 = y > 0 && x < w - 1 ? px[i - w + 1] : n2;
  n5 = x > 1 ? px[i - 2] : n1;
}
var n1 = 0, n2 = 0, n3 = 0, n4 = 0, n5 = 0;
function context() { return (n1 === n2 ? 1 : 0) | (n1 === n3 ? 2 : 0) | (n2 === n4 ? 4 : 0) | (n2 === n3 ? 8 : 0) | (n1 === n5 ? 16 : 0); }
function guess(a, b, c, s) { a = a >> s & 255; b = b >> s & 255; c = c >> s & 255; return c >= Math.max(a, b) ? Math.min(a, b) : c <= Math.min(a, b) ? Math.max(a, b) : a + b - c; }      // a: left, b: above, c: between them
function exact(px, w, h, limit) {
  var o = exactOdds, x, y, i = 0, k, c, v, dg, dr, db, was = 0, q; o.clear(); last.fill(0); begin(limit);
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++, i++) {
      c = px[i] | -16777216; around(px, w, x, y, i); q = context() | was << 5;
      if (c === n1) { put(o, SAME + q, 1); was = 0; continue; } put(o, SAME + q, 0);
      if (n2 !== n1) { if (c === n2) { put(o, SAME + 128 + q, 1); was = 1; continue; } put(o, SAME + 128 + q, 0); }
      if (n4 !== n1 && n4 !== n2) { if (c === n4) { put(o, SAME + 256 + q, 1); was = 1; continue; } put(o, SAME + 256 + q, 0); }
      if (n3 !== n1 && n3 !== n2 && n3 !== n4) { if (c === n3) { put(o, SAME + 384 + q, 1); was = 1; continue; } put(o, SAME + 384 + q, 0); }
      for (k = 0; k < 16; k++) if (last[k] === c) break;
      if (k < 16) { put(o, NEW + was, 1); for (v = 1, q = 3; q >= 0; q--) { put(o, NEW + 8 + v, k >> q & 1); v = v << 1 | k >> q & 1; } while (k > 0) { last[k] = last[k - 1]; k--; } last[0] = c; was = 2; continue; }
      put(o, NEW + was, 0); for (k = 15; k > 0; k--) last[k] = last[k - 1]; last[0] = c; was = 3;
      dg = wrap((c >> 8 & 255) - guess(n1, n2, n3, 8)); dr = wrap((c & 255) - guess(n1, n2, n3, 0) - dg); db = wrap((c >> 16 & 255) - guess(n1, n2, n3, 16) - dg);
      v = fold(dg); putNumber(o, FAR, v); k = v < 3 ? 0 : 1; putNumber(o, FAR + 32 + k * 32, fold(dr)); putNumber(o, FAR + 96 + k * 32, fold(db));
    }
    if (at > most) return null;
  }
  return finish();
}
function wrap(d) { return d << 24 >> 24; }
function unexact(px, w, h) {
  var o = exactOdds, x, y, i = 0, k, c, v, dg, dr, db, was = 0, q; o.clear(); last.fill(0);
  for (y = 0; y < h; y++) for (x = 0; x < w; x++, i++) {
    around(px, w, x, y, i); q = context() | was << 5;
    if (get(o, SAME + q)) { px[i] = n1; was = 0; continue; }
    if (n2 !== n1 && get(o, SAME + 128 + q)) { px[i] = n2; was = 1; continue; }
    if (n4 !== n1 && n4 !== n2 && get(o, SAME + 256 + q)) { px[i] = n4; was = 1; continue; }
    if (n3 !== n1 && n3 !== n2 && n3 !== n4 && get(o, SAME + 384 + q)) { px[i] = n3; was = 1; continue; }
    if (get(o, NEW + was)) { for (v = 1, q = 3; q >= 0; q--) v = v << 1 | get(o, NEW + 8 + v); k = v & 15; c = last[k]; while (k > 0) { last[k] = last[k - 1]; k--; } was = 2; }
    else {
      v = getNumber(o, FAR); dg = unfold(v); k = v < 3 ? 0 : 1; dr = unfold(getNumber(o, FAR + 32 + k * 32)); db = unfold(getNumber(o, FAR + 96 + k * 32));
      c = guess(n1, n2, n3, 0) + dr + dg & 255 | (guess(n1, n2, n3, 8) + dg & 255) << 8 | (guess(n1, n2, n3, 16) + db + dg & 255) << 16; for (k = 15; k > 0; k--) last[k] = last[k - 1]; was = 3;
    }
    px[i] = last[0] = c | -16777216;
  }
}

// ---- roughly ----
// Brightness for every point, two colour differences for every fourth. Each 8 x 8 points become 64 waves (a cosine transform); the coarse ones say most.
var WAVE = new Float32Array(64), ORDER = new Uint8Array(64), STEP = [[34, 60, 2.2], [20, 36, 1.3], [11, 20, 0.7], [5, 9, 0.25]], roughOdds = new Odds(1400), plane = [new Float32Array(1024), new Float32Array(256), new Float32Array(256)], block = new Float32Array(64), temp = new Float32Array(64);      // STEP: how coarse, for brightness and colour, and how much coarser with each finer wave
(function () { var i, k, n = 0, s, x, y; for (k = 0; k < 8; k++) for (i = 0; i < 8; i++) WAVE[k * 8 + i] = Math.cos((2 * i + 1) * k * Math.PI / 16) * (k ? 0.5 : Math.SQRT1_2 / 2); for (s = 0; s < 15; s++) for (i = 0; i <= s; i++) { x = s & 1 ? i : s - i; y = s - x; if (x < 8 && y < 8) ORDER[n++] = y * 8 + x; } })();
// The first half of each wave mirrors the second, so half of the multiplications are enough.
function forward() { turn(block, temp, 8, 1); turn(temp, block, 1, 8); }
function turn(from, to, line, step) {
  var j, k, p, a, b, c, d, e, f, g, h, w = WAVE;
  for (j = 0; j < 8; j++) {
    p = j * line; a = from[p]; h = from[p + 7 * step]; e = a - h; a += h; b = from[p + step]; h = from[p + 6 * step]; f = b - h; b += h; c = from[p + 2 * step]; h = from[p + 5 * step]; g = c - h; c += h; d = from[p + 3 * step]; k = from[p + 4 * step]; h = d - k; d += k;
    for (k = 0; k < 64; k += 16) { to[p + (k >> 3) * step] = a * w[k] + b * w[k + 1] + c * w[k + 2] + d * w[k + 3]; to[p + ((k >> 3) + 1) * step] = e * w[k + 8] + f * w[k + 9] + g * w[k + 10] + h * w[k + 11]; }
  }
}
function backward(any) { var i, s; if (!any) { s = block[0] / 8; for (i = 0; i < 64; i++) block[i] = s; return; } back(block, temp, 1, 8); back(temp, block, 8, 1); }
function back(from, to, line, step) {
  var j, i, p, a, b, c, d, e, f, g, h, x, y, w = WAVE;
  for (j = 0; j < 8; j++) {
    p = j * line; a = from[p]; b = from[p + step]; c = from[p + 2 * step]; d = from[p + 3 * step]; e = from[p + 4 * step]; f = from[p + 5 * step]; g = from[p + 6 * step]; h = from[p + 7 * step];
    if (b === 0 && c === 0 && d === 0 && e === 0 && f === 0 && g === 0 && h === 0) { x = a * w[0]; for (i = 0; i < 8; i++) to[p + i * step] = x; continue; }
    for (i = 0; i < 4; i++) { x = a * w[i] + c * w[16 + i] + e * w[32 + i] + g * w[48 + i]; y = b * w[8 + i] + d * w[24 + i] + f * w[40 + i] + h * w[56 + i]; to[p + i * step] = x + y; to[p + (7 - i) * step] = x - y; }
  }
}
function stepOf(fine, colour, n) { return STEP[fine][colour ? 1 : 0] * (1 + (n >> 3) * STEP[fine][2] / 4); }
var PLACE = [0, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5]; function place(n) { return n < 16 ? PLACE[n] : n < 32 ? 6 : 7; }
function rough(px, w, h, fine) {
  var o = roughOdds, x, y, i, c, r, g, b, p, side, bx, by, k, n, v, end, before, base, was, blocks = 0; o.clear(); begin(out.length); out[0] = fine; at = 1;
  plane[1].fill(0); plane[2].fill(0);
  for (y = 0; y < SIDE; y++) for (x = 0; x < SIDE; x++) { c = px[Math.min(y, h - 1) * w + Math.min(x, w - 1)]; r = c & 255; g = c >> 8 & 255; b = c >> 16 & 255; plane[0][y * 32 + x] = (r + 2 * g + b) / 4 - 128; i = (y >> 1) * 16 + (x >> 1); plane[1][i] += (r - b) / 8; plane[2][i] += (2 * g - r - b) / 16; }
  for (p = 0; p < 3; p++) {
    side = p ? 16 : 32; before = 0; base = p ? 700 : 0;
    for (by = 0; by < side; by += 8) for (bx = 0; bx < side; bx += 8, blocks++) {
      for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) block[y * 8 + x] = plane[p][(by + y) * side + bx + x];
      forward(); end = 0; for (n = 0; n < 64; n++) { v = block[ORDER[n]] / stepOf(fine, p, n); v = v < 0 ? Math.ceil(v - 0.5 + (n ? 0.12 : 0)) : Math.floor(v + 0.5 - (n ? 0.12 : 0)); temp[n] = Math.max(-500, Math.min(500, v)); if (n && temp[n]) end = n; }
      v = temp[0] - before; before = temp[0]; putNumber(o, base, Math.min(1023, fold(v))); if (fold(v) > 1023) before = before - v + unfold(1023);
      for (n = 1, was = 0; n < 64; n++) { // is there more in this block? if so: is it this one, and how much
        if (was !== 1) { put(o, base + 30 + place(n), end >= n ? 1 : 0); if (end < n) break; }
        v = temp[n]; if (!v) { put(o, base + 40 + place(n) * 3 + was, 0); was = 1; if (n === 63) break; continue; }
        put(o, base + 40 + place(n) * 3 + was, 1); put(o, base + 70, v < 0 ? 1 : 0); putNumber(o, base + 80 + (n < 3 ? 0 : n < 10 ? 30 : 60), Math.abs(v) - 1); was = 2;
      }
    }
  }
  return finish();
}
function unrough(b, w, h, px) {
  var o = roughOdds, fine = b.length ? b[0] & 3 : 0, x, y, i, p, side, bx, by, n, v, before, base, was, any, l, r, g, c, d; o.clear(); open(b.subarray(1));
  for (p = 0; p < 3; p++) {
    side = p ? 16 : 32; before = 0; base = p ? 700 : 0;
    for (by = 0; by < side; by += 8) for (bx = 0; bx < side; bx += 8) {
      block.fill(0); before = Math.max(-2000, Math.min(2000, before + unfold(getNumber(o, base)))); block[0] = before * stepOf(fine, p, 0); any = false;
      for (n = 1, was = 0; n < 64; n++) {
        if (was !== 1 && !get(o, base + 30 + place(n))) break;
        if (!get(o, base + 40 + place(n) * 3 + was)) { was = 1; continue; }
        v = get(o, base + 70); i = getNumber(o, base + 80 + (n < 3 ? 0 : n < 10 ? 30 : 60)) + 1; block[ORDER[n]] = (v ? -i : i) * stepOf(fine, p, n); any = true; was = 2;
      }
      backward(any); for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) plane[p][(by + y) * side + bx + x] = block[y * 8 + x];
    }
  }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { // the colours between the few that were sent are mixed
    l = plane[0][y * 32 + x] + 128; c = between(plane[1], x, y) * 2; d = between(plane[2], x, y) * 2; g = l + d / 2; r = l - d / 2 + c / 2; v = l - d / 2 - c / 2;
    px[y * w + x] = clamp(r) | clamp(g) << 8 | clamp(v) << 16 | -16777216;
  }
}
function between(q, x, y) { var a = x - 1 >> 1, b = y - 1 >> 1, u = x & 1 ? 0.25 : 0.75, v = y & 1 ? 0.25 : 0.75, a0 = Math.max(a, 0), a1 = Math.min(a + 1, 15), b0 = Math.max(b, 0) * 16, b1 = Math.min(b + 1, 15) * 16; return (q[b0 + a0] * (1 - u) + q[b0 + a1] * u) * (1 - v) + (q[b1 + a0] * (1 - u) + q[b1 + a1] * u) * v; }
function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v + 0.5 | 0; }
function decode(kind, b, w, h, px) { if (kind === EXACT) { open(b); unexact(px, w, h); } else unrough(b, w, h, px); }
// Is there more than one colour? How many, up to `most`.
function colours(px, n, many) { var l = [], i, c, k = 0, j; for (i = 0; i < n; i++) { c = px[i]; if (i && c === px[i - 1]) continue; for (j = 0; j < k; j++) if (l[j] === c) break; if (j === k) { if (k === many) return many + 1; l[k++] = c; } } return k; }
module.exports = { SIDE: SIDE, EXACT: EXACT, ROUGH: ROUGH, exact: exact, rough: rough, decode: decode, colours: colours };
