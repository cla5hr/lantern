'use strict';
// Lantern's own sign, the lantern of the start menu (lib/icons.tlw) in front of the evening of its first desktop picture (lib/wallpaper.tlw),
// drawn at any size for phones and web pages. Shapes with soft edges, nothing else.
//   icon.draw(size, {back: 'round' | 'full' | null, lamp: 0.86, glow: true, ink: null}) -> RGBA bytes
//     back: the evening with round corners, to the edges, or none (clear); lamp: height of the lantern as a share of the picture, 0: none;
//     ink: everything in this one colour (0xRRGGBB), a silhouette
//   icon.png(rgba, w, h) -> bytes of a PNG file with clear places
var zlib = require('zlib');
function draw(size, o) {
  var px = new Float64Array(size * size * 4), x, y, i, out, k, ox, oy, t, c, sky = [0x1D1B3A, 0x3A2C5A, 0x7D4A6B, 0xD9795A, 0xF6C177];
  function rgb(v) { return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function put(at, col, a) { // one dot over what is there
    var b = px[at + 3], n = a + b * (1 - a), j; if (a <= 0) return;
    for (j = 0; j < 3; j++) px[at + j] = (col[j] * a + px[at + j] * b * (1 - a)) / n;
    px[at + 3] = n;
  }
  function shape(far, col, a) { // far(x, y): distance to the edge in dots, less than 0 inside
    var x, y, d; if (o.ink !== undefined && o.ink !== null) { col = o.ink; if (a !== undefined && a < 1) return; }
    col = rgb(col);
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) { d = 0.5 - far(x + 0.5, y + 0.5); if (d > 0) put((y * size + x) * 4, col, Math.min(1, d) * (a === undefined ? 1 : a)); }
  }
  function boxAt(cx, cy, hw, hh, r) { return function (x, y) { var a = Math.abs(x - cx) - hw + r, b = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; }; }
  function hill(x, seed) { function bump(v) { var t = v - Math.floor(v), s = t < 0.5 ? t * 2 : 2 - t * 2; return s * s * (3 - 2 * s); } return bump(x + seed) * 0.6 + bump(x * 2.3 + seed * 3) * 0.3 + bump(x * 5.1 + seed * 7) * 0.1; }
  if (o.back) {
    for (y = 0; y < size; y++) {
      t = Math.min(y / (size * 0.86), 0.9999) * 4; c = mix(rgb(sky[t | 0]), rgb(sky[(t | 0) + 1]), t - (t | 0));
      for (x = 0; x < size; x++) put((y * size + x) * 4, c, 1);
    }
    [[0.70, 0.16, 0.3, 0x6B3F63], [0.80, 0.13, 2.0, 0x47305A], [0.90, 0.10, 3.7, 0x241C3C]].forEach(function (h) { shape(function (x, y) { return h[0] * size - hill(x / size * 0.8, h[2]) * h[1] * size - y; }, h[3]); });
  }
  if (o.lamp) {                                          // 24 units as in lib/icons.tlw; the lantern takes 1 to 20 of them in height
    k = size * o.lamp / 19.4; ox = size / 2 - 12 * k; oy = size / 2 - 10.4 * k;
    var disc = function (x, y, r) { return function (a, b) { return Math.hypot(a - ox - x * k, b - oy - y * k) - r * k; }; };
    var box = function (x, y, w, h, r) { return boxAt(ox + (x + w / 2) * k, oy + (y + h / 2) * k, w * k / 2, h * k / 2, r * k); };
    var line = function (a, b, c, d, w) { return function (x, y) { var px = (x - ox) / k - a, py = (y - oy) / k - b, vx = c - a, vy = d - b, f = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy))); return (Math.hypot(px - vx * f, py - vy * f) - w / 2) * k; }; };
    if (o.glow) for (i = 0; i < 24; i++) shape(disc(12, 12.6, 11.5 - i * 0.36), 0xFFC860, 0.032);
    shape(line(8.6, 4.4, 12, 1.5, 1.4), 0x2A1E2E); shape(line(12, 1.5, 15.4, 4.4, 1.4), 0x2A1E2E);
    if (o.ink !== undefined && o.ink !== null) { // the frame only, so that the glass stays clear
      shape(function (x, y) { return Math.max(box(7, 6, 10, 14, 3)(x, y), -box(9, 8, 6, 10, 2)(x, y)); }, 0);
    } else { shape(box(7, 6, 10, 14, 3), 0x2A1E2E); shape(box(9, 8, 6, 10, 2), 0xFFC860); shape(disc(12, 14, 2.9), 0xFFE2A0, 0.6); }
    shape(disc(12, 14, 2), 0xFFF6DC);
    shape(box(5, 4, 14, 2, 1), 0x2A1E2E);
  }
  out = new Uint8Array(size * size * 4);
  var edge = o.back === 'round' ? boxAt(size / 2, size / 2, size / 2, size / 2, size * 0.22) : null;
  for (y = i = 0; y < size; y++) for (x = 0; x < size; x++, i += 4) {
    t = px[i + 3]; if (edge) t *= Math.max(0, Math.min(1, 0.5 - edge(x + 0.5, y + 0.5)));
    out[i] = Math.round(px[i]); out[i + 1] = Math.round(px[i + 1]); out[i + 2] = Math.round(px[i + 2]); out[i + 3] = Math.round(t * 255);
  }
  return out;
}
function png(px, w, h) {
  var raw = Buffer.alloc((w * 4 + 1) * h), y, hd = Buffer.alloc(13);
  for (y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 1; for (var x = 0; x < w * 4; x++) raw[y * (w * 4 + 1) + 1 + x] = px[y * w * 4 + x] - (x < 4 ? 0 : px[y * w * 4 + x - 4]); }       // each dot as the difference to its neighbour: smaller
  function chunk(t, d) { var b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)) >>> 0, d.length + 8); return b; }
  hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
module.exports = { draw: draw, png: png };
