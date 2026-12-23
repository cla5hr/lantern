'use strict';
// The canvas' filling, stroking, clipping, composite modes and PNG writer against slow, simple versions of the same.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var seed = +process.argv[2] || 7; function rnd(n) { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) % n; }
var W = 48, H = 40, N = 16, jobs = [];
function add(line, check) { jobs.push([line, check]); }
function cross(rings, evenodd, x, y) {           // is the point inside?
  var w = 0;
  rings.forEach(function (r) { for (var i = 0; i < r.length; i++) { var a = r[i], b = r[(i + 1) % r.length]; if ((a[1] <= y) !== (b[1] <= y) && x < a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) w += b[1] > a[1] ? 1 : -1; } });
  return evenodd ? w & 1 : w !== 0;
}
function cover(inside, line, tol) {              // the share of each pixel's samples that lie inside, against the alpha values printed
  return function (got) {
    if (got.length !== W * H * 2) return 'wrong length ' + got.length;
    var worst = 0, at = '';
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var k = 0; for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) if (inside(x + (i + 0.5) / N, y + (j + 0.5) / N)) k++;
      var want = k * 255 / (N * N), g = parseInt(got.substr((y * W + x) * 2, 2), 16);
      if (Math.abs(want - g) > worst) { worst = Math.abs(want - g); at = x + ',' + y + ' want ' + want.toFixed(0) + ' got ' + g; }
    }
    return worst > tol ? 'off by ' + worst.toFixed(1) + ' at ' + at : '';
  };
}
function pt(q) { return [rnd(q * (W + 16)) / q - 8, rnd(q * (H + 16)) / q - 8]; }
function text(rings) { return rings.map(function (r) { return r.map(function (p) { return p.join(' '); }).join(' '); }).join(' | '); }
for (var n = 0; n < 60; n++) {
  var rings = [], q = [1, 2, 8, 64][n & 3];
  for (var r = rnd(3); r >= 0; r--) { var ring = []; for (var k = 3 + rnd(n < 40 ? 4 : 14); k > 0; k--) ring.push(pt(q)); rings.push(ring); }
  ['nz', 'eo'].forEach(function (rule) { add(rule + ' ' + text(rings), cover(cross.bind(null, rings, rule === 'eo'), rule, 26)); });
}
function near(pts, closed, r) {                  // round caps and joins: everything within r of the line
  return function (x, y) {
    for (var i = 0; i < pts.length - (closed ? 0 : 1); i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
      var ex = x - a[0] - t * dx, ey = y - a[1] - t * dy; if (ex * ex + ey * ey <= r * r) return true;
    }
    return false;
  };
}
for (n = 0; n < 40; n++) {
  var pts = []; for (k = 2 + rnd(5); k > 0; k--) pts.push(pt(4));
  var wide = [0.5, 1, 2, 3.5, 7, 12][n % 6], closed = n & 1 && pts.length > 2;
  add((closed ? 'loop ' : 'stroke ') + wide + ' 1 1 ' + text([pts]), cover(near(pts, closed, wide / 2), 'stroke', 26));
}
// square corners: a rectangle's outline, miter joined, and single lines with butt and square caps
add('loop 4 0 0 10 10 30 10 30 25 10 25', cover(function (x, y) { return x > 8 && x < 32 && y > 8 && y < 27 && !(x > 12 && x < 28 && y > 12 && y < 23); }, '', 2));
add('stroke 5 0 0 10.5 20 30.5 20', cover(function (x, y) { return x > 10.5 && x < 30.5 && y > 17.5 && y < 22.5; }, '', 2));
add('stroke 5 2 0 10.5 20 30.5 20', cover(function (x, y) { return x > 8 && x < 33 && y > 17.5 && y < 22.5; }, '', 2));
add('stroke 6 0 2 10 30 25 30 25 10', cover(function (x, y) { return (x > 10 && x < 25 && y > 27 && y < 33) || (x > 22 && x < 28 && y > 10 && y < 30) || (x >= 25 && y >= 30 && (x - 25) + (y - 30) < 3); }, '', 10));
for (n = 0; n < 12; n++) (function () {
  var ring = []; for (var k = 3 + rnd(5); k > 0; k--) ring.push(pt(8));
  var inside = cross.bind(null, [ring], false);
  add('clip ' + text([ring]), cover(function (x, y) { return x > 2.5 && x < 43.5 && y > 1.25 && y < 37.75 && inside(x, y); }, '', 60));     // two edges in one pixel multiply, so the tolerance is wide
})();
// Composite modes, from the formulas of the compositing standard with real numbers
var OPS = 'over in out atop dover din dout datop lighter copy xor multiply screen overlay darken lighten dodge burn hard soft difference exclusion hue saturation color luminosity'.split(' ');
function lum(c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }
function sat(c) { return Math.max.apply(null, c) - Math.min.apply(null, c); }
function setLum(c, l) { var d = l - lum(c); c = c.map(function (v) { return v + d; }); var L = lum(c), n = Math.min.apply(null, c), x = Math.max.apply(null, c); if (n < 0) c = c.map(function (v) { return L + (v - L) * L / (L - n); }); if (x > 1) c = c.map(function (v) { return L + (v - L) * (1 - L) / (x - L); }); return c; }
function setSat(c, s) { var n = Math.min.apply(null, c), x = Math.max.apply(null, c); return c.map(function (v) { return x > n ? (v - n) * s / (x - n) : 0; }); }
function hard(b, s) { return s <= 0.5 ? b * 2 * s : b + (2 * s - 1) - b * (2 * s - 1); }
var B = { multiply: function (b, s) { return b * s; }, screen: function (b, s) { return b + s - b * s; }, overlay: function (b, s) { return hard(s, b); }, darken: Math.min, lighten: Math.max, dodge: function (b, s) { return b === 0 ? 0 : s === 1 ? 1 : Math.min(1, b / (1 - s)); }, burn: function (b, s) { return b === 1 ? 1 : s === 0 ? 0 : 1 - Math.min(1, (1 - b) / s); }, hard: hard,
  soft: function (b, s) { return s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * ((b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b)) - b); }, difference: function (b, s) { return Math.abs(b - s); }, exclusion: function (b, s) { return b + s - 2 * b * s; } };
var B3 = { hue: function (b, s) { return setLum(setSat(s, sat(b)), lum(b)); }, saturation: function (b, s) { return setLum(setSat(b, sat(s)), lum(b)); }, color: function (b, s) { return setLum(s, lum(b)); }, luminosity: function (b, s) { return setLum(b, lum(s)); } };
var PD = { over: [1, 'as'], in: ['b', 0], out: ['-b', 0], atop: ['b', 'as'], dover: ['-b', 1], din: [0, 'a'], dout: [0, 'as'], datop: ['-b', 'a'], copy: [1, 0], xor: ['-b', 'as'] };
function comp(op, d, s) {                        // [r, g, b, a] each 0..1
  var ab = d[3], as = s[3], cs = s.slice(0, 3), cb = d.slice(0, 3), f = PD[op], v = function (x) { return x === 'b' ? ab : x === '-b' ? 1 - ab : x === 'a' ? as : x === 'as' ? 1 - as : x; };
  if (op === 'lighter') { var a = Math.min(1, as + ab); return cs.map(function (c, i) { return a ? Math.min(1, Math.min(1, c * as + cb[i] * ab) / a) : 0; }).concat(a); }
  if (!f) { var m = B3[op] ? B3[op](cb, cs) : cs.map(function (c, i) { return B[op](cb[i], c); }); cs = cs.map(function (c, i) { return (1 - ab) * c + ab * m[i]; }); f = PD.over; }
  var fa = v(f[0]), fb = v(f[1]), o = as * fa + ab * fb;
  return cs.map(function (c, i) { return o ? (c * as * fa + cb[i] * ab * fb) / o : 0; }).concat(o);
}
OPS.forEach(function (op, k) {
  for (var n = 0; n < 40; n++) (function () {
    var pick = function () { return [0, 255, rnd(256), rnd(256)][rnd(4)]; }, d = [pick(), pick(), pick(), [0, 255, rnd(256)][n % 3]], s = [pick(), pick(), pick(), [0, 255, rnd(256), rnd(256)][rnd(4)]];
    var num = function (c, a) { return ((a << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0); };
    add('comp ' + k + ' ' + num(d, d[3]) + ' ' + num(s, 255) + ' ' + s[3], function (got) {
      var w = comp(op, d.map(function (v) { return v / 255; }), s.map(function (v) { return v / 255; })).map(function (v) { return Math.max(0, Math.min(1, v)) * 255; }), g = [0, 2, 4, 6].map(function (i) { return parseInt(got.substr(i, 2), 16); });
      var tol = w[3] < 4 ? 255 : 2 + 300 / w[3];     // colours with little alpha are rounded coarsely
      if (Math.abs(w[3] - g[3]) > 1.01 || (g[3] && w.slice(0, 3).some(function (v, i) { return Math.abs(v - g[i]) > tol; }))) return op + ' ' + s + ' on ' + d + ': want ' + w.map(Math.round) + ' got ' + g;
      return '';
    });
  })();
});
// PNG files, read back with Node's zlib
function png(w, h, kind) {
  add('png ' + [w, h, kind, rnd(1e6)].join(' '), function (got) {
    var p = got.split(' '), b = Buffer.from(p[0], 'hex'), px = Buffer.from(p[1] || '', 'hex'), at = 8, dat = [], names = [];
    if (b.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') return 'signature';
    while (at < b.length) { var n = b.readUInt32BE(at), t = b.slice(at + 4, at + 8).toString(), body = b.slice(at + 8, at + 8 + n); if (zlib.crc32 && zlib.crc32(b.slice(at + 4, at + 8 + n)) >>> 0 !== b.readUInt32BE(at + 8 + n)) return 'checksum of ' + t; if (t === 'IDAT') dat.push(body); if (t === 'IHDR' && (body.readUInt32BE(0) !== w || body.readUInt32BE(4) !== h || body[8] !== 8)) return 'header'; if (t === 'IHDR') var type = body[9]; names.push(t); at += 12 + n; }
    if (names[0] !== 'IHDR' || names[names.length - 1] !== 'IEND') return 'chunks ' + names;
    var raw = zlib.inflateSync(Buffer.concat(dat)), bpp = type === 6 ? 4 : 3, s = w * bpp, prev = Buffer.alloc(s);
    if (raw.length !== (s + 1) * h) return 'size of the data ' + raw.length;
    for (var y = 0; y < h; y++) {
      var f = raw[y * (s + 1)], row = Buffer.from(raw.slice(y * (s + 1) + 1, (y + 1) * (s + 1)));
      for (var x = 0; x < s; x++) { var a = x >= bpp ? row[x - bpp] : 0, u = prev[x], c = x >= bpp ? prev[x - bpp] : 0, pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); row[x] += [0, a, u, a + u >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; }
      for (x = 0; x < w; x++) for (var k = 0; k < 4; k++) if ((k < bpp ? row[x * bpp + k] : 255) !== px[(y * w + x) * 4 + k]) return 'pixel ' + x + ',' + y + ' channel ' + k;
      prev = row;
    }
    return kind === 1 && w * h > 100 && b.length > w * h ? 'poorly packed: ' + b.length : '';
  });
}
[[1, 1], [2, 3], [17, 5], [64, 64], [200, 3]].forEach(function (s) { for (var k = 0; k < 3; k++) png(s[0], s[1], k); });
png(300, 260, 2);
var dir = path.join(__dirname, '../../build/tmp-bind'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'raster.txt'), jobs.map(function (j) { return j[0]; }).join('\n') + '\n');
var r = U.run(C.compile('tests/web/canvas_raster.tlw'), { args: ['/build/tmp-bind/raster.txt'], root: path.join(__dirname, '../..'), check: process.argv[3] !== 'fast', limit: 100000 }), out = r.out.split('\n'), pass = 0, bad = 0;
if (r.error) { bad++; console.log('FAIL ' + r.error + '\n' + (r.trace || []).join('\n')); }
if (/^leaked/.test(out[jobs.length])) { bad++; console.log('FAIL ' + out[jobs.length]); }
jobs.forEach(function (j, i) { var e = out[i] === undefined ? 'no output' : j[1](out[i]); if (!e) pass++; else { bad++; if (bad < 20) console.log('FAIL ' + j[0].slice(0, 150) + '\n  ' + e); } });
console.log('Canvas drawing: ' + pass + ' passed, ' + bad + ' failed (with memory checks)'); process.exit(bad ? 1 : 0);
