'use strict';
// Pictures for the Store: the front window of a machine that a test drives, made smaller where it is large, with 256 colours at most, so that a list with many of them stays small.
var zlib = require('zlib'), crc32 = require('../host/link.js').crc32;
// rgb: [[r, g, b] …] of w × h -> PNG with a palette
function small(px, w, h) {
  var count = {}, i, k, keys, boxes, pal = [], of = {}, rows = Buffer.alloc((w + 1) * h), plte;
  for (i = 0; i < px.length; i++) { k = (px[i][0] >> 2) << 12 | (px[i][1] >> 2) << 6 | px[i][2] >> 2; count[k] = (count[k] || 0) + 1; }
  keys = Object.keys(count).map(function (k) { return [k >> 12 & 63, k >> 6 & 63, k & 63, count[k], +k]; }); boxes = [keys];
  function wide(b) { var best = [0, 0], c, lo, hi; for (c = 0; c < 3; c++) { lo = 99; hi = -1; b.forEach(function (q) { lo = Math.min(lo, q[c]); hi = Math.max(hi, q[c]); }); if (hi - lo > best[0]) best = [hi - lo, c]; } return best; }
  while (boxes.length < 256) { // the box with the most dots times its width is cut in the middle
    var at = -1, most = 0, by = 0; boxes.forEach(function (b, n) { var v = wide(b), s = v[0] * Math.sqrt(b.reduce(function (a, q) { return a + q[3]; }, 0)); if (b.length > 1 && s > most) { most = s; at = n; by = v[1]; } }); if (at < 0) break;
    var b = boxes[at].sort(function (p, q) { return p[by] - q[by] || p[4] - q[4]; }), half = b.reduce(function (a, q) { return a + q[3]; }, 0) / 2, n = 0, cut = 0; while (cut < b.length - 1 && (n += b[cut][3]) < half) cut++; cut = Math.max(1, Math.min(b.length - 1, cut)); boxes.splice(at, 1, b.slice(0, cut), b.slice(cut));
  }
  boxes.forEach(function (b, n) { var s = [0, 0, 0], c = 0; b.forEach(function (q) { c += q[3]; for (var j = 0; j < 3; j++) s[j] += q[j] * q[3]; of[q[4]] = n; }); pal.push(s.map(function (v) { v = Math.round(v / c); return v << 2 | v >> 4; })); });
  for (i = 0; i < px.length; i++) { k = (px[i][0] >> 2) << 12 | (px[i][1] >> 2) << 6 | px[i][2] >> 2; rows[(i / w | 0) * (w + 1) + 1 + i % w] = of[k]; }
  function chunk(n, d) { var o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(n, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }
  plte = Buffer.from([].concat.apply([], pal)); var head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', plte), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function scaled(get, x0, y0, w, h, most) { var s = Math.min(1, most / w), W = Math.round(w * s), H = Math.round(h * s), out = [], x, y, i, j, a, n, p; for (y = 0; y < H; y++) for (x = 0; x < W; x++) { a = [0, 0, 0]; n = 0; for (j = Math.floor(y / s); j < Math.max(Math.floor(y / s) + 1, Math.floor((y + 1) / s)) && j < h; j++) for (i = Math.floor(x / s); i < Math.max(Math.floor(x / s) + 1, Math.floor((x + 1) / s)) && i < w; i++) { p = get(x0 + i, y0 + j); a[0] += p & 255; a[1] += p >> 8 & 255; a[2] += p >> 16 & 255; n++; } out.push(a.map(function (v) { return Math.round(v / n); })); } return small(out, W, H); }
// The inside of the front window; the kernel's variable _focus points to it (os/wm.tlw, struct Window).
function front(h) { var k = require('../tests/os/kernel_host.js').compile('os/kernel.tlw', 'k_start'), s = k.syms.filter(function (s) { return s.data && s.name === 'os/wm.tlw:_focus'; })[0], M = h.m.cpu.M32, w = M[(0x810000 + s.off - 65536) >> 2] - 65536 >> 2; return [M[w + 4], M[w + 5], M[w + 6], M[w + 7], M[w + 3]]; }
exports.front = front;
exports.window = function (h) { var r = front(h); return scaled(function (x, y) { return h.pixel(x, y); }, r[0], r[1], r[2], r[3], 480); };
exports.small = small;
