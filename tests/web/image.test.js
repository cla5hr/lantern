'use strict';
// Pictures: PNG, GIF, BMP and ICO files are made here (all kinds, filters, interlacing) and must come out exactly;
// JPEG files are in image/jpegs.json with their pixels; WebP files are made by image/webp.js. Compressed data for lib/inflate.tlw comes from node.
// Then thousands of damaged files, with memory checks. Usage: node tests/web/image.test.js [rounds]
var fs = require('fs'), path = require('path'), zlib = require('zlib'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var W = 29, H = 23, files = [], checks = 0, bad = 0;
function fail(n, w) { bad++; if (bad < 40) console.log('FAIL ' + n + ': ' + w); }
// the drawing: r g b a at x, y
function dot(x, y) { return [x * 255 / (W - 1) | 0, y * 255 / (H - 1) | 0, x > 5 && x < 14 && y > 5 && y < 12 ? 240 : (x * y) % 97, Math.min(255, (x + y) * 6)]; }
function add(name, bytes, want, o) { files.push(Object.assign({ name: name, bytes: Buffer.from(bytes), want: want, w: W, h: H, off: 0 }, o)); }
function pixels(f, w, h) { var o = Buffer.alloc((w || W) * (h || H) * 4), i = 0; for (var y = 0; y < (h || H); y++) for (var x = 0; x < (w || W); x++) { var p = f(x, y); o[i++] = p[0]; o[i++] = p[1]; o[i++] = p[2]; o[i++] = p[3]; } return o; }

// ---- PNG
function chunk(t, d) { var b = Buffer.concat([Buffer.from(t, 'latin1'), Buffer.from(d)]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(b) >>> 0); return Buffer.concat([n, b, c]); }
var PASSES = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];
function png(kind, depth, get, o) {                // get(x, y): samples of a pixel
  o = o || {};
  var ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind], bpp = Math.max(1, depth * ch >> 3), w = o.w || W, h = o.h || H, rows = [], n = 0;
  (o.inter ? PASSES : [[0, 0, 1, 1]]).forEach(function (p) {
    var prev = null;
    for (var y = p[1]; y < h; y += p[3]) {
      var bits = [];
      for (var x = p[0]; x < w; x += p[2]) get(x, y).forEach(function (s) { for (var b = depth - 1; b >= 0; b--) bits.push(s >> b & 1); });
      if (!bits.length) continue;
      var line = Buffer.alloc(bits.length + 7 >> 3); bits.forEach(function (b, i) { if (b) line[i >> 3] |= 128 >> (i & 7); });
      prev = prev || Buffer.alloc(line.length);
      var f = o.filter === undefined ? n++ % 5 : o.filter, out = Buffer.alloc(line.length + 1); out[0] = f;
      for (var i = 0; i < line.length; i++) {
        var l = i >= bpp ? line[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0, q = l + u - c, a = Math.abs(q - l), b2 = Math.abs(q - u), d = Math.abs(q - c);
        out[i + 1] = line[i] - [0, l, u, l + u >> 1, a <= b2 && a <= d ? l : b2 <= d ? u : c][f];
      }
      rows.push(out); prev = line;
    }
  });
  var head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = depth; head[9] = kind; head[12] = o.inter ? 1 : 0;
  var data = zlib.deflateSync(Buffer.concat(rows), { level: o.level === undefined ? 6 : o.level }), parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)];
  if (o.pal) parts.push(chunk('PLTE', Buffer.concat(o.pal.map(function (p) { return Buffer.from(p.slice(0, 3)); }))));
  if (o.trns) parts.push(chunk('tRNS', Buffer.from(o.trns)));
  for (var at = 0; at < data.length; at += o.cut || data.length) parts.push(chunk('IDAT', data.subarray(at, at + (o.cut || data.length))));
  parts.push(chunk('tEXt', Buffer.from('Comment\0made by a test')), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
[0, 1].forEach(function (inter) {
  var o = { inter: inter }, t = inter ? ' interlaced' : '';
  function grey(d) { return function (x, y) { return [dot(x, y)[0] >> 8 - d]; }; }
  add('png rgb' + t, png(2, 8, function (x, y) { return dot(x, y).slice(0, 3); }, o), pixels(function (x, y) { var p = dot(x, y); p[3] = 255; return p; }));
  add('png rgba' + t, png(6, 8, dot, o), pixels(dot));
  add('png rgb 16' + t, png(2, 16, function (x, y) { return dot(x, y).slice(0, 3).map(function (v) { return v * 257; }); }, o), pixels(function (x, y) { var p = dot(x, y); p[3] = 255; return p; }));
  add('png rgba 16' + t, png(6, 16, function (x, y) { return dot(x, y).map(function (v) { return v * 257; }); }, o), pixels(dot));
  add('png grey alpha' + t, png(4, 8, function (x, y) { var p = dot(x, y); return [p[0], p[3]]; }, o), pixels(function (x, y) { var p = dot(x, y); return [p[0], p[0], p[0], p[3]]; }));
  [1, 2, 4, 8].forEach(function (d) {
    var k = 255 / ((1 << d) - 1), pal = []; for (var i = 0; i < 1 << d; i++) pal.push([i * 37 & 255, 255 - i, i * 91 & 255]);
    add('png grey ' + d + t, png(0, d, grey(d), o), pixels(function (x, y) { var v = (dot(x, y)[0] >> 8 - d) * k; return [v, v, v, 255]; }));
    add('png palette ' + d + t, png(3, d, grey(d), Object.assign({ pal: pal }, o)), pixels(function (x, y) { var c = pal[dot(x, y)[0] >> 8 - d]; return [c[0], c[1], c[2], 255]; }));
    add('png palette, see-through ' + d + t, png(3, d, grey(d), Object.assign({ pal: pal, trns: [0, 100] }, o)), pixels(function (x, y) { var v = dot(x, y)[0] >> 8 - d, c = pal[v]; return [c[0], c[1], c[2], v === 0 ? 0 : v === 1 ? 100 : 255]; }));
  });
  add('png grey 16' + t, png(0, 16, function (x, y) { return [dot(x, y)[0] * 257]; }, o), pixels(function (x, y) { var v = dot(x, y)[0]; return [v, v, v, 255]; }));
  add('png colour key' + t, png(2, 8, function (x, y) { return x < 4 ? [1, 2, 3] : [9, 9, 9]; }, Object.assign({ trns: [0, 1, 0, 2, 0, 3] }, o)), pixels(function (x) { return x < 4 ? [1, 2, 3, 0] : [9, 9, 9, 255]; }));
});
for (var f = 0; f < 5; f++) add('png filter ' + f, png(6, 8, dot, { filter: f }), pixels(dot));
add('png in many pieces', png(6, 8, dot, { cut: 7 }), pixels(dot)); add('png not compressed', png(6, 8, dot, { level: 0 }), pixels(dot));
for (var s = 1; s < 9; s++) add('png interlaced ' + s + ' x ' + (9 - s), png(6, 8, dot, { inter: 1, w: s, h: 9 - s }), pixels(dot, s, 9 - s), { w: s, h: 9 - s });

// ---- GIF
function lzw(px, bits) {                           // real codes that grow, with a clear now and then
  var out = [], acc = 0, n = 0, clear = 1 << bits, size = bits + 1, next = clear + 2, dict = {}, cur = '';
  function put(c) { acc |= c << n; n += size; while (n >= 8) { out.push(acc & 255); acc >>>= 8; n -= 8; } }
  function code(s) { return s.length === 1 ? s.charCodeAt(0) : dict[s]; }
  put(clear);
  px.forEach(function (p) {
    var s = cur + String.fromCharCode(p);
    if (s.length === 1 || dict[s] !== undefined) { cur = s; return; }
    put(code(cur));
    if (next < 4096) { dict[s] = next++; if (next - 1 === 1 << size && size < 12) size++; } else { put(clear); dict = {}; size = bits + 1; next = clear + 2; }
    cur = String.fromCharCode(p);
  });
  if (cur) put(code(cur)); put(clear + 1); if (n) out.push(acc & 255);
  var blocks = [bits]; for (var i = 0; i < out.length; i += 255) { var b = out.slice(i, i + 255); blocks.push(b.length); blocks = blocks.concat(b); } blocks.push(0);
  return blocks;
}
function gif(bits, get, o) {
  o = o || {};
  var pal = [], px = [], w = o.w || W, h = o.h || H, ys = [], i; for (i = 0; i < 1 << bits; i++) pal.push(i * 37 & 255, 255 - i, i * 91 & 255);
  if (o.inter) [[0, 8], [4, 8], [2, 4], [1, 2]].forEach(function (p) { for (var y = p[0]; y < h; y += p[1]) ys.push(y); }); else for (i = 0; i < h; i++) ys.push(i);
  ys.forEach(function (y) { for (var x = 0; x < w; x++) px.push(get(x, y)); });
  var x0 = o.x || 0, y0 = o.y || 0;
  return [71, 73, 70, 56, 57, 97, W, 0, H, 0, 0xF0 | bits - 1, 0, 0].concat(pal, o.key === undefined ? [] : [33, 249, 4, 1, 0, 0, o.key, 0], [33, 254, 3, 97, 98, 99, 0], [44, x0, 0, y0, 0, w, 0, h, 0, o.inter ? 64 : 0], lzw(px, Math.max(bits, 2)), [59]);
}
function gp(v) { return [v * 37 & 255, 255 - v, v * 91 & 255, 255]; }
[1, 2, 4, 8].forEach(function (d) { [0, 1].forEach(function (inter) { add('gif ' + d + (inter ? ' interlaced' : ''), gif(d, function (x, y) { return dot(x, y)[2] >> 8 - d; }, { inter: inter }), pixels(function (x, y) { return gp(dot(x, y)[2] >> 8 - d); })); }); });
add('gif see-through', gif(4, function (x) { return x & 15; }, { key: 3 }), pixels(function (x) { return (x & 15) === 3 ? [0, 0, 0, 0] : gp(x & 15); }));
add('gif part of its screen', gif(2, function (x, y) { return x + y & 3; }, { x: 3, y: 5, w: 10, h: 7 }), pixels(function (x, y) { return x >= 3 && x < 13 && y >= 5 && y < 12 ? gp(x - 3 + y - 5 & 3) : [0, 0, 0, 0]; }));

// ---- BMP and ICO
function bmp(bits, get, o) {
  o = o || {};
  var line = (W * bits + 31 >> 5) * 4, n = bits <= 8 ? 1 << bits : 0, off = (o.ico ? 0 : 14) + 40 + n * 4, b = Buffer.alloc(off + line * H + (o.ico ? 4 * H : 0)), at = o.ico ? 0 : 14;
  if (!o.ico) { b.write('BM', 0); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(off, 10); }
  b.writeUInt32LE(40, at); b.writeInt32LE(W, at + 4); b.writeInt32LE(o.ico ? H * 2 : o.down ? -H : H, at + 8); b.writeUInt16LE(1, at + 12); b.writeUInt16LE(bits, at + 14);
  for (var i = 0; i < n; i++) b.set([i * 91 & 255, 255 - i, i * 37 & 255, 0], at + 40 + i * 4);
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var r = off + (o.down ? y : H - 1 - y) * line, v = get(x, y);
    if (bits >= 24) { b[r + x * bits / 8] = v[2]; b[r + x * bits / 8 + 1] = v[1]; b[r + x * bits / 8 + 2] = v[0]; if (bits === 32) b[r + x * 4 + 3] = v[3]; }
    else b[r + (x * bits >> 3)] |= v << 8 - bits - (x * bits & 7);
  }
  if (o.ico) for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (o.hole && o.hole(x, y)) b[off + line * H + (H - 1 - y) * 4 + (x >> 3)] |= 128 >> (x & 7);
  return b;
}
function solid(x, y) { var p = dot(x, y); p[3] = 255; return p; }
add('bmp 24', bmp(24, dot), pixels(solid)); add('bmp 24 top down', bmp(24, dot, { down: 1 }), pixels(solid)); add('bmp 32', bmp(32, dot), pixels(solid));
[1, 4, 8].forEach(function (d) { add('bmp ' + d, bmp(d, function (x, y) { return dot(x, y)[2] >> 8 - d; }), pixels(function (x, y) { return gp(dot(x, y)[2] >> 8 - d); })); });
function head(size, bits, comp, extra, data, o) {     // a BMP with any header; extra: masks and colours
  o = o || {}; var b = Buffer.alloc(14 + size), w = o.w || W, h = o.h || H; b.write('BM', 0); b.writeUInt32LE(size, 14);
  if (size === 12) { b.writeUInt16LE(w, 18); b.writeUInt16LE(h, 20); b.writeUInt16LE(1, 22); b.writeUInt16LE(bits, 24); } else { b.writeInt32LE(w, 18); b.writeInt32LE(o.down ? -h : h, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(bits, 28); b.writeUInt32LE(comp, 30); (o.masks || []).forEach(function (m, i) { b.writeUInt32LE(m, 54 + i * 4); }); if (o.used) b.writeUInt32LE(o.used, 46); }
  b.writeUInt32LE(b.length + extra.length, 10); return Buffer.concat([b, Buffer.from(extra), Buffer.from(data)]);
}
function le(list) { var b = Buffer.alloc(list.length * 4); list.forEach(function (v, i) { b.writeUInt32LE(v >>> 0, i * 4); }); return b; }
function rows(bytes, get, down) { var line = Math.ceil(W * bytes / 4) * 4, b = Buffer.alloc(line * H); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) b.writeUIntLE(get(x, y) >>> 0, (down ? y : H - 1 - y) * line + x * bytes, bytes); return b; }
function up(v, n) { return Math.floor(v * 255 / ((1 << n) - 1)); }
add('bmp 16, 5 bits each', head(40, 16, 0, [], rows(2, function (x, y) { var p = dot(x, y); return p[0] >> 3 << 10 | p[1] >> 3 << 5 | p[2] >> 3; })), pixels(function (x, y) { var p = dot(x, y); return [up(p[0] >> 3, 5), up(p[1] >> 3, 5), up(p[2] >> 3, 5), 255]; }), { off: 1 });
add('bmp 16, 5 6 5', head(40, 16, 3, le([0xF800, 0x7E0, 0x1F]), rows(2, function (x, y) { var p = dot(x, y); return p[0] >> 3 << 11 | p[1] >> 2 << 5 | p[2] >> 3; })), pixels(function (x, y) { var p = dot(x, y); return [up(p[0] >> 3, 5), up(p[1] >> 2, 6), up(p[2] >> 3, 5), 255]; }), { off: 1 });
add('bmp 32 with transparency', head(108, 32, 3, [], rows(4, function (x, y) { var p = dot(x, y); return p[3] * 16777216 + (p[2] << 16 | p[1] << 8 | p[0]); }, 1), { down: 1, masks: [255, 0xFF00, 0xFF0000, 0xFF000000] }), pixels(dot));
add('bmp 24, old header', head(12, 24, 0, [], rows(3, function (x, y) { var p = dot(x, y); return p[0] << 16 | p[1] << 8 | p[2]; })), pixels(solid));
(function () {
  var pal = [], pal4 = [], i; for (i = 0; i < 256; i++) pal.push(i * 91 & 255, 255 - i, i * 37 & 255, 0); for (i = 0; i < 16; i++) pal4.push(i * 91 & 255, 255 - i, i * 37 & 255);
  function v(x, y) { return x < 9 ? 5 : x < 20 ? x * 3 + y & 15 : 7; }
  var a = [], b = [], want = pixels(function (x, y) { return y === H - 4 ? (x < 6 ? [0, 0, 0, 0] : gp(7)) : gp(v(x, y)); });
  for (var y = H - 1; y >= 0; y--) {
    if (y === H - 4) { a.push(0, 2, 6, 0, W - 6, 7, 0, 0); b.push(0, 2, 6, 0, W - 6, 0x77, 0, 0); continue; }      // a jump leaves a gap
    a.push(9, 5, 0, 11); b.push(9, 0x55, 0, 11); for (var x = 9; x < 20; x++) a.push(v(x, y)); a.push(0); for (x = 9; x < 20; x += 2) b.push(v(x, y) << 4 | (x < 19 ? v(x + 1, y) : 0)); a.push(W - 20, 7, 0, 0); b.push(W - 20, 0x77, 0, 0);
  }
  a.push(0, 1); b.push(0, 1);
  add('bmp in runs', head(40, 8, 1, pal, a), want); add('bmp in runs, 16 colours', head(40, 4, 2, pal.slice(0, 64), b, { used: 16 }), want);
  var line = Math.ceil(W / 2 / 4) * 4, d = Buffer.alloc(line * H); for (y = 0; y < H; y++) for (x = 0; x < W; x++) d[(H - 1 - y) * line + (x >> 1)] |= v(x, y) << (x & 1 ? 0 : 4);
  add('bmp 16 colours, old header', head(12, 4, 0, pal4, d), pixels(function (x, y) { return gp(v(x, y)); }));
})();
function ico(list) {
  var h = Buffer.from([0, 0, 1, 0, list.length, 0]), at = 6 + 16 * list.length, e = [];
  list.forEach(function (p) { var b = Buffer.alloc(16); b[0] = p.w; b[1] = p.h; b[4] = 1; b[6] = 32; b.writeUInt32LE(p.b.length, 8); b.writeUInt32LE(at, 12); at += p.b.length; e.push(b); });
  return Buffer.concat([h].concat(e, list.map(function (p) { return p.b; })));
}
var small = png(6, 8, dot, { w: 8, h: 8 });
add('ico with png', ico([{ w: 8, h: 8, b: small }, { w: W, h: H, b: png(6, 8, dot) }]), pixels(dot));
add('ico with bmp', ico([{ w: W, h: H, b: bmp(32, dot, { ico: 1 }) }, { w: 8, h: 8, b: small }]), pixels(dot));
add('ico 24 with mask', ico([{ w: W, h: H, b: bmp(24, dot, { ico: 1, hole: function (x, y) { return x < y; } }) }]), pixels(function (x, y) { var p = dot(x, y); p[3] = x < y ? 0 : 255; return p; }));

[1, 4, 8].forEach(function (d) { add('ico ' + d, ico([{ w: W, h: H, b: bmp(d, function (x, y) { return dot(x, y)[2] >> 8 - d; }, { ico: 1, hole: function (x, y) { return (x + y) % 5 === 0; } }) }]), pixels(function (x, y) { return (x + y) % 5 === 0 ? [0, 0, 0, 0] : gp(dot(x, y)[2] >> 8 - d); })); });
(function () { var c = ico([{ w: W, h: H, b: bmp(32, dot, { ico: 1 }) }]); c[2] = 2; add('mouse pointer file', c, pixels(dot)); })();

// ---- JPEG
var J = JSON.parse(fs.readFileSync(path.join(__dirname, 'image/jpegs.json'), 'utf8')).pictures;
function turned(rgb, t) {                          // upright pixels as EXIF orientation t shows the stored picture
  var w = 61, h = 47, sw = t > 4 ? h : w, sh = t > 4 ? w : h, o = Buffer.alloc(w * h * 4);
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var q = { 1: [x, y], 2: [w - 1 - x, y], 3: [w - 1 - x, h - 1 - y], 4: [x, h - 1 - y], 5: [y, x], 6: [h - 1 - y, x], 7: [h - 1 - y, w - 1 - x], 8: [y, w - 1 - x] }[t], i = (y * w + x) * 3, k = (q[1] * sw + q[0]) * 4;
    o[k] = rgb[i]; o[k + 1] = rgb[i + 1]; o[k + 2] = rgb[i + 2]; o[k + 3] = 255;
  }
  return { w: sw, h: sh, px: o };
}
Object.keys(J).forEach(function (n) { var e = J[n], r = turned(zlib.inflateSync(Buffer.from((e.same ? J[e.same] : e).pixels, 'base64')), e.turn || 1); add('jpeg ' + n, Buffer.from(e.file, 'base64'), r.px, { w: r.w, h: r.h, off: 3 }); });

(function () {
  var make = require('./image/jpeg.js'), one = [[1, 1]], full = [[1, 1], [1, 1], [1, 1]], half = [[2, 2], [1, 1], [1, 1]];
  function j(name, o, off) { var e = make(Object.assign({ seed: files.length, w: 37, h: 29 }, o)); add('jpeg ' + name, e.file, e.px, { w: e.w, h: e.h, off: off || (e.grey ? 2 : 3) }); }
  j('grey', { comps: one }); j('grey, sampling 2 x 2', { comps: [[2, 2]] }); j('colour', { comps: full }); j('half', { comps: half }, 4); j('4:2:2', { comps: [[2, 1], [1, 1], [1, 1]] }, 4); j('4:4:0', { comps: [[1, 2], [1, 1], [1, 1]] }, 4); j('4:1:1', { comps: [[4, 1], [1, 1], [1, 1]] }, 4); j('4:1:0', { comps: [[4, 2], [1, 1], [1, 1]] }, 4);
  j('colour finer than light', { comps: [[1, 1], [2, 2], [2, 1]] }, 4); j('three and two', { comps: [[3, 1], [2, 1], [1, 1]] }, 4);
  j('scans apart', { comps: half, apart: 1 }, 4); j('other steps for the second scan', { comps: full, apart: 1, again: 1 }); j('scans apart, restarts', { comps: half, apart: 1, restart: 3 }, 4); j('restarts', { comps: full, restart: 2 });
  j('height at the end', { comps: half, late: 1 }, 4); j('height after the first of three scans', { comps: full, late: 1, apart: 1 }); j('without its tables', { comps: half, bare: 1 }, 4); j('steps of 16 bits', { comps: full, wide: 1 }); j('padded marks', { comps: full, fill: 1 });
  j('rgb by its names', { comps: full, ids: [82, 71, 66] }); j('rgb by the Adobe mark', { comps: full, adobe: 0 }); j('ycc by the Adobe mark', { comps: full, adobe: 1, ids: [82, 71, 66] }); j('any names', { comps: full, ids: [0, 7, 255] });
  j('cmyk', { comps: [[1, 1], [1, 1], [1, 1], [1, 1]] }, 3); j('cmyk, Adobe', { comps: [[1, 1], [1, 1], [1, 1], [1, 1]], adobe: 0 }, 3); j('ycck, half', { comps: [[2, 2], [1, 1], [1, 1], [2, 2]], adobe: 2 }, 5);
  j('one pixel', { comps: half, w: 1, h: 1 }, 4); j('one row', { comps: half, w: 50, h: 1 }, 4); j('one column', { comps: half, w: 1, h: 50 }, 4);
})();

// ---- WebP
var WP = require('./image/webp.js'), KEPT = JSON.parse(fs.readFileSync(path.join(__dirname, 'image/webps.json'), 'utf8')).files;
KEPT.forEach(function (e) { add('webp lossy ' + e[0] + ' ' + JSON.stringify(e[3]), WP.riff([WP.lossy(e[0], e[1], e[2], e[3])]), e[4], { w: e[1], h: e[2] }); });
function wpx(seed, w, h, few) {                    // pixels with repeats, few colours or many
  var r = WP.rng(seed), pal = [], px = Buffer.alloc(w * h * 4); for (var i = 0; i < few; i++) pal.push([r(256), r(256), r(256), r(3) ? 255 : r(256)]);
  for (i = 0; i < w * h; i++) { var x = i % w, y = i / w | 0; px.set(few ? pal[r(4) ? (x >> 2) * 7 % few : r(few)] : r(8) ? [x * 4 & 255, y * 4 & 255, x + y & 255, 255 - x & 255] : [r(256), r(256), r(256), 255], i * 4); }
  return px;
}
function less(name, w, h, few, o) { var px = wpx(files.length, w, h, few); add('webp lossless: ' + name, WP.riff([WP.lossless(px, w, h, Object.assign({ seed: files.length }, o))]), px, { w: w, h: h, exact: 1 }); }
less('as it is', 31, 17, 0, {}); less('copies', 40, 40, 9, { copy: 1 }); less('far copies', 40, 40, 9, { copy: 1, far: 1 }); less('normal codes only', 20, 20, 3, { normal: 1 }); less('short tables', 20, 20, 40, { normal: 1, short: 1 });
for (var q = 0; q < 14; q++) less('predictor ' + q, 23, 19, 0, { changes: ['predict'], modes: [q] });
[1, 2, 3, 4, 5, 16, 17, 256].forEach(function (n) { less(n + ' colours', 27, 21, n, { changes: ['palette'], copy: n & 1 }); });
[1, 5, 11].forEach(function (n) { less('cache ' + n, 40, 30, 60, { cache: n, copy: 1 }); }); less('mix', 33, 20, 0, { changes: ['mix'] }); less('green', 33, 20, 0, { changes: ['green'] });
less('many codes', 50, 40, 0, { groups: 7, cache: 4, copy: 1 }); less('everything', 50, 40, 90, { changes: ['palette', 'predict', 'green', 'mix'], groups: 5, cache: 6, copy: 1 }); less('everything, other order', 50, 40, 0, { changes: ['mix', 'green', 'predict'], groups: 3, cache: 9, copy: 1 });
less('one pixel', 1, 1, 0, {}); less('one row', 60, 1, 0, { changes: ['predict'] }); less('one column', 1, 60, 0, { changes: ['predict', 'mix'], copy: 1 });
for (q = 0; q < 8; q++) (function (e, how, filter) {
  var a = Buffer.alloc(e[1] * e[2]), r = WP.rng(q + 3); for (var i = 0; i < a.length; i++) a[i] = r(6) ? i * 5 & 255 : r(256);
  add('webp transparency ' + how + ' ' + filter, WP.riff([WP.vp8x(16, e[1], e[2]), WP.alpha(a, e[1], e[2], how, filter, { seed: q, copy: 1, changes: ['predict'] }), WP.lossy(e[0], e[1], e[2], e[3])]), a, { w: e[1], h: e[2], alpha: 1 });
})(KEPT[q], q >> 2, q & 3);

// ---- moving pictures: frames { x, y, w, h, ms, off: 0 stays 1 cleared 2 taken back, replace, px: rgba }
function film(seed, soft) {
  var r = WP.rng(seed), n = 2 + r(5), l = []; for (var i = 0; i < n; i++) {
    var x = i ? r(8) * 2 : 0, y = i ? r(6) * 2 : 0, w = i ? 1 + r(W - x) : W, h = i ? 1 + r(H - y) : H, px = Buffer.alloc(w * h * 4), c = []; for (var k = 0; k < 4; k++) c.push([k * 37 & 255, 255 - k, k * 91 & 255, k === 2 ? 0 : soft && k === 3 ? 100 : 255]);
    for (k = 0; k < w * h; k++) px.set(c[r(4)], k * 4); l.push({ x: x, y: y, w: w, h: h, ms: 20 + r(9) * 10, off: r(3), replace: r(2), px: px });
  }
  return l;
}
function shown(l, kind) {                          // what must be seen after each frame
  var c = Buffer.alloc(W * H * 4), out = [], back = null;
  l.concat(l[0]).forEach(function (f, i) {
    var p = i && l[i - 1]; if (i === l.length) c = Buffer.alloc(W * H * 4);
    else if (p && p.off === 2 && i > 1) c = back; else if (p && p.off) for (var y = 0; y < p.h; y++) c.fill(0, ((p.y + y) * W + p.x) * 4, ((p.y + y) * W + p.x + p.w) * 4);
    back = Buffer.from(c); c = Buffer.from(c);
    for (var k = 0; k < f.w * f.h; k++) {
      var d = ((f.y + (k / f.w | 0)) * W + f.x + k % f.w) * 4, s = f.px.subarray(k * 4, k * 4 + 4), a = s[3], b = c[d + 3] * (255 - a) / 255;
      if (kind !== 'gif' && f.replace) { c.set(s, d); continue; } if (a) for (var j = 0; j < 3; j++) c[d + j] = Math.round((s[j] * a + c[d + j] * b) / (a + b)); c[d + 3] = Math.round(a + b);
    }
    out.push({ ms: f.ms, px: Buffer.from(c) });
  });
  return out;
}
var films = [];
function movie(kind, seed, plays) {
  var l = film(seed, kind !== 'gif'), file;
  if (kind === 'webp') { l.forEach(function (f) { if (f.off === 2) f.off = 0; }); file = WP.animated(W, H, plays, l.map(function (f, i) { return { x: f.x, y: f.y, w: f.w, h: f.h, ms: f.ms, clear: f.off === 1, replace: f.replace, parts: [WP.lossless(f.px, f.w, f.h, { seed: i + 1, copy: 1, changes: ['green'] })] }; })); }
  if (kind === 'gif') {
    file = [71, 73, 70, 56, 57, 97, W, 0, H, 0, 0xF1, 0, 0]; for (var i = 0; i < 4; i++) file.push(i * 37 & 255, 255 - i, i * 91 & 255);
    if (plays !== 1) file = file.concat([33, 255, 11], Array.from(Buffer.from('NETSCAPE2.0')), [3, 1, plays ? plays - 1 : 0, 0, 0]);
    l.forEach(function (f) { var px = []; for (var k = 0; k < f.w * f.h; k++) px.push(f.px[k * 4 + 3] ? f.px[k * 4] / 37 : 2); file = file.concat([33, 249, 4, 1 | [1, 2, 3][f.off] << 2, f.ms / 10, 0, 2, 0], [44, f.x, 0, f.y, 0, f.w, 0, f.h, 0, 0], lzw(px, 2)); }); file.push(59);
  }
  if (kind === 'png') {
    var seq = 0, parts = [];
    l.forEach(function (f, i) {
      var one = png(6, 8, function (x, y) { return Array.from(f.px.subarray((y * f.w + x) * 4, (y * f.w + x) * 4 + 4)); }, { w: f.w, h: f.h, cut: i & 1 ? 40 : 0, inter: seed >> 1 & 1 }), c = Buffer.alloc(26);
      if (!i) { var a = Buffer.alloc(8); a.writeUInt32BE(l.length, 0); a.writeUInt32BE(plays, 4); parts.push(one.subarray(0, 33), chunk('acTL', a)); if (seed & 1) parts.push(chunk('IDAT', zlib.deflateSync(Buffer.alloc((W * 4 + 1) * H, 77)).subarray(0))); }
      c.writeUInt32BE(seq++, 0); c.writeUInt32BE(f.w, 4); c.writeUInt32BE(f.h, 8); c.writeUInt32BE(f.x, 12); c.writeUInt32BE(f.y, 16); c.writeUInt16BE(f.ms / 10, 20); c.writeUInt16BE(i & 1 ? 100 : 0, 22); c[24] = f.off; c[25] = f.replace ? 0 : 1; parts.push(chunk('fcTL', c));
      for (var at = 33; at < one.length;) { var n = one.readUInt32BE(at); if (one.toString('latin1', at + 4, at + 8) === 'IDAT') { var d = one.subarray(at + 8, at + 8 + n), sq = Buffer.alloc(4); if (i || seed & 1) { sq.writeUInt32BE(seq++); parts.push(chunk('fdAT', Buffer.concat([sq, d]))); } else parts.push(chunk('IDAT', d)); } at += n + 12; }
    });
    parts.push(chunk('IEND', [])); file = Buffer.concat(parts);
  }
  films.push({ name: 'moving ' + kind + ' ' + seed, bytes: Buffer.from(file), want: shown(l, kind), n: l.length, plays: plays, off: kind === 'gif' ? 0 : 1 });
}
for (q = 0; q < 12; q++) { movie('gif', q + 1, q % 3); movie('png', q + 40, q % 3); movie('webp', q + 80, q % 3); }

// ---- SVG: sizes and a few dots here (what it looks like is tested with whole pages in paint.test.js), files made to do harm below
function svg(inner, attrs) { return Buffer.from('<?xml version="1.0"?><!-- a comment --><svg xmlns="http://www.w3.org/2000/svg" ' + attrs + '>' + inner + '</svg>'); }
function dots(name, bytes, w, h, want) { add('svg ' + name, bytes, want, { w: w, h: h, dots: 1 }); }
var ALL = '<rect width="100%" height="100%" fill="#ff0000"/>';
dots('size', svg(ALL, 'width="20" height="10"'), 20, 10, [[0, 0, 255, 0, 0, 255], [19, 9, 255, 0, 0, 255]]);
dots('size in units', svg(ALL, 'width="1in" height="36pt"'), 96, 48, [[95, 47, 255, 0, 0, 255]]);
dots('only a view box: the usual size, in its ratio', svg('<rect width="20" height="10" fill="#00ff00"/>', 'viewBox="0 0 40 20"'), 300, 150, [[149, 74, 0, 255, 0, 255], [150, 74, 0, 0, 0, 0]]);
dots('only a square view box', svg('<rect width="12" height="12" fill="#00ff00"/>', 'viewBox="0 0 24 24"'), 150, 150, [[74, 74, 0, 255, 0, 255], [75, 75, 0, 0, 0, 0]]);
dots('width and ratio', svg(ALL, 'width="60" viewBox="0 0 40 20"'), 60, 30, [[59, 29, 255, 0, 0, 255]]);
dots('no size at all', svg(ALL, ''), 300, 150, [[299, 149, 255, 0, 0, 255]]);
dots('see-through', svg('<circle cx="10" cy="10" r="10" fill="#0000ff" fill-opacity=".5"/>', 'width="20" height="20"'), 20, 20, [[0, 0, 0, 0, 0, 0], [10, 10, 0, 0, 255, 128]]);
dots('half a pixel', svg('<rect width="10.5" height="20" fill="#000"/>', 'width="20" height="20"'), 20, 20, [[9, 5, 0, 0, 0, 255], [10, 5, 0, 0, 0, 128], [11, 5, 0, 0, 0, 0]]);
var SVGS = ['shapes', 'badge', 'filters'].map(function (n) { return fs.readFileSync(path.join(__dirname, 'image/' + n + '.svg')); });

// ---- things that aren't pictures
[['empty', []], ['text', Buffer.from('<html>no picture</html>')], ['png head only', png(6, 8, dot).subarray(0, 33)], ['png of no size', png(6, 8, dot, { w: 1, h: 1 }).fill(0, 16, 24)], ['png too big', png(6, 8, dot).fill(255, 17, 20)], ['jpeg head only', Buffer.from([255, 216, 255])], ['gif head only', gif(2, function () { return 0; }).slice(0, 13)]].forEach(function (p) { add(p[0], p[1], null); });

function record(kind, b) { var h = Buffer.alloc(5); h[0] = kind.charCodeAt(0); h.writeUInt32LE(b.length, 1); return Buffer.concat([h, b]); }
var img = C.compile(path.join(__dirname, 'image_probe.tlw'));
function run(args, records, check) {
  var r = U.run(img, { args: args, stdin: Buffer.concat(records), check: check, limit: 50000 });
  if (r.error) fail(args.join(' ') + ' (memory checks: ' + check + ')', r.error + '\n  ' + r.trace.slice(0, 6).join('\n  '));
  return r.out.split('\n');
}
var pics = files.map(function (f) { return record('p', f.bytes); });
[false, true].forEach(function (check) {
  var out = run(['show'], pics, check);
  files.forEach(function (f, i) {
    checks++;
    var p = (out[i] || '').split(' '), worst = 0, at = 0;
    if (f.want === null) { if (p[1] !== '2') fail(f.name, 'should be refused, got ' + p.slice(0, 4)); return; }
    if (p[1] !== '1' || +p[2] !== f.w || +p[3] !== f.h) return fail(f.name, 'got ' + p.slice(0, 4).join(' ') + ', want ' + f.w + ' ' + f.h);
    var g = Buffer.from(p[4], 'hex');
    if (typeof f.want === 'number') { if (zlib.crc32(g) >>> 0 !== f.want) fail(f.name, 'other pixels'); return; }
    if (f.alpha) { for (k = 0; k < f.want.length; k++) if (g[k * 4 + 3] !== f.want[k]) return fail(f.name, 'transparency ' + g[k * 4 + 3] + ' want ' + f.want[k] + ' at ' + k); return; }
    if (f.dots) { f.want.forEach(function (d) { var i = (d[1] * f.w + d[0]) * 4, q = Array.from(g.subarray(i, i + 4)); if (q.some(function (v, k) { return Math.abs(v - d[2 + k]) > 1; })) fail(f.name, 'at ' + d.slice(0, 2) + ' got ' + q + ', want ' + d.slice(2)); }); return; }
    if (f.exact) { if (!g.equals(f.want)) fail(f.name, 'other pixels'); return; }
    for (var k = 0; k < f.want.length; k++) { if ((k & 3) < 3 && f.want[k | 3] === 0) continue; var d = Math.abs(g[k] - f.want[k]); if (d > worst) { worst = d; at = k; } }
    if (g.length !== f.want.length || worst > f.off) fail(f.name, 'off by ' + worst + ' at ' + (at >> 2) % f.w + ',' + ((at >> 2) / f.w | 0));
  });
});

films.forEach(function (f, i) { f.rec = record('m', f.bytes); });
[false, true].forEach(function (check) {
  var out = run(['show'], films.map(function (f) { return f.rec; }), check);
  films.forEach(function (f, i) {
    checks++;
    var t = (out[i] || '').split(' clock '), p = t[0].split(' ');
    if (p[0] !== 'moves' || +p[1] !== W || +p[2] !== H || +p[3] !== f.n || +p[4] !== f.plays) return fail(f.name, 'got ' + p.slice(0, 5).join(' ') + ', want ' + [W, H, f.n, f.plays]);
    var want = f.plays === 1 ? f.want.slice(0, f.n) : f.want; if (p.length !== 5 + want.length) return fail(f.name, (p.length - 5) + ' frames, want ' + want.length);
    want.forEach(function (w, j) {
      var q = p[5 + j].split(':'), g = Buffer.from(q[1], 'hex'), worst = 0, at = 0; if (+q[0] !== w.ms) return fail(f.name, 'frame ' + j + ' takes ' + q[0] + ', want ' + w.ms);
      for (var k = 0; k < g.length; k++) { if ((k & 3) < 3 && w.px[k | 3] === 0 && g[k | 3] === 0) continue; var d = Math.abs(g[k] - w.px[k]); if (d > worst) { worst = d; at = k; } } if (worst > f.off) fail(f.name, 'frame ' + j + ' off by ' + worst + ' at ' + (at >> 2) % W + ',' + ((at >> 2) / W | 0));
    });
    // the clock: -1 before it was ever painted, then the time of each frame, a change each time; the end after the last round
    var all = ['-1'], rounds = f.plays || 99, steps = Math.min(f.n * 3, f.n * rounds - 1); for (var j = 0; j < steps; j++) all.push(f.want[j % f.n].ms + '+' + (j + 1) % f.n);
    if (steps < f.n * 3) all.push(f.want[steps % f.n].ms + '-' + steps % f.n, '-1');
    var got = t[1].trim().split(' ').slice(0, all.length); if (got.join() !== all.slice(0, f.n * 3 + 1).join()) fail(f.name, 'clock ' + got.join(' ') + ', want ' + all.join(' '));
  });
});

// ---- drawings that want to take for ever, or all the memory: every one must end soon
(function () {
  function many(t, n) { return new Array(n + 1).join(t); }
  function chain(name, first, step) { var t = first; for (var i = 1; i < 12; i++) t += step(name + i, name + (i - 1)); return t; }
  var evil = {
    'copies of copies': chain('a', '<g id="a0"><rect width="1" height="1"/></g>', function (n, p) { return '<g id="' + n + '">' + many('<use href="#' + p + '"/>', 10) + '</g>'; }),
    'patterns in patterns': chain('p', '<pattern id="p0" width="1" height="1"><rect width="1" height="1"/></pattern>', function (n, p) { return '<pattern id="' + n + '" width=".1" height=".1">' + many('<rect width="1" height="1" fill="url(#' + p + ')"/>', 5) + '</pattern>'; }) + '<rect width="9" height="9" fill="url(#p11)"/>',
    'masks in masks': chain('m', '<mask id="m0"><rect width="1" height="1" fill="#fff"/></mask>', function (n, p) { return '<mask id="' + n + '">' + many('<rect width="9" height="9" fill="#fff" mask="url(#' + p + ')"/>', 5) + '</mask>'; }) + '<rect width="9" height="9" mask="url(#m11)"/>',
    'deep groups': many('<g opacity=".9">', 20000), 'tiny dashes': '<path d="M0 5H10000000" stroke="red" stroke-dasharray=".0001"/>', 'long dashes': '<path d="M0 5H10000000" stroke="red" stroke-dasharray=".3"/>',
    'huge numbers': '<path d="M1e300 1e300L-1e300 5e200C1e99 1e99 3 3 1e308 9e999" stroke="red" stroke-width="1e200"/><rect width="1e308" height="1e308" rx="1e300" transform="scale(1e200) rotate(1e90)"/>',
    'giant filter': '<filter id="f" x="-1e9" width="1e10"><feOffset dx="1e12" dy="-1e12"/><feGaussianBlur stdDeviation="1e9"/><feMorphology operator="dilate" radius="1e6"/><feTurbulence baseFrequency="1e9" numOctaves="1000000"/></filter><rect width="5" height="5" filter="url(#f)"/>',
    'many arcs': '<path stroke="#000" d="M0 0' + many('a5 3 20 1 0 3 1', 20000) + '"/>', 'a ring of clips': '<clipPath id="a" clip-path="url(#b)"><rect width="9" height="9"/></clipPath><clipPath id="b" clip-path="url(#a)"><rect width="9" height="9"/></clipPath><rect width="9" height="9" clip-path="url(#a)"/>'
  };
  Object.keys(evil).forEach(function (n) { checks++; var o = run(['show'], [record('p', svg(evil[n], 'width="100" height="100" viewBox="0 0 10 10"'))], false)[0].split(' '); if (o[1] !== '1' || o[2] !== '100') fail('svg with ' + n, o.slice(0, 4).join(' ')); });
})();

// ---- scaling
[false, true].forEach(function (check) { checks++; var o = run(['scale', check ? '60' : '1500'], [], check)[0].split(' ').map(Number); if (!(o[1] > 0 && o[2] <= 2 && o[3] <= 8)) fail('scaling', 'off by ' + o[2] + ' (noise) and ' + o[3] + ' (soft pictures)'); });

// ---- inflate
var seed = 5; function rnd(n) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }
var texts = [['source text', fs.readFileSync(path.join(__dirname, '../../toolchain/lowerfn.js'))], ['noise', Buffer.from(Array.from({ length: 70000 }, function () { return rnd(256); }))], ['repeats', Buffer.alloc(100000, 'abcab')], ['zeros', Buffer.alloc(300000)], ['nothing', Buffer.alloc(0)], ['one', Buffer.from('x')]];
var recs = [], want = [];
texts.forEach(function (t) {
  [0, 1, 6, 9].forEach(function (l) { [['r', zlib.deflateRawSync], ['z', zlib.deflateSync], ['g', zlib.gzipSync]].forEach(function (k) { recs.push(record(k[0], k[1](t[1], { level: l }))); want.push([t[0] + ' ' + k[0] + l, 'data true ' + t[1].length + ' ' + (zlib.crc32(t[1]) >>> 0)]); }); });
  recs.push(record('r', zlib.deflateRawSync(t[1], { strategy: zlib.constants.Z_FIXED }))); want.push([t[0] + ' fixed codes', 'data true ' + t[1].length + ' ' + (zlib.crc32(t[1]) >>> 0)]);
});
run(['show'], recs, false).slice(0, want.length).forEach(function (l, i) { checks++; if (l.replace(/ -(\d+)$/, function (m, v) { return ' ' + (4294967296 - v); }) !== want[i][1]) fail('inflate ' + want[i][0], l + ' want ' + want[i][1]); });

// ---- damaged files, every access checked
var rounds = +process.argv[2] || 10, total = 0, t0 = Date.now(), n = 0;
var few = SVGS.map(function (b) { return record('p', b); }).concat(pics, films.map(function (f) { return f.rec; }), recs.filter(function (r) { return r.length < 5000; }));
while (n < 3 && Date.now() - t0 < 12000) for (var part = (n++, 0); part < 3; part++) { checks++; var o = /accepted (\d+) refused (\d+)/.exec(run(['fuzz', '' + rounds, '' + (n * 7919 + part)], few.filter(function (x, i) { return i % 3 === part; }), true).join('\n')); if (o) { total += +o[1] + +o[2]; if (!+o[1] || !+o[2]) fail('fuzz', o[0]); } else fail('fuzz', 'no answer'); }
console.log('image: ' + (checks - bad) + ' of ' + checks + ' checks passed (' + files.length + ' pictures, ' + films.length + ' moving ones, ' + want.length + ' compressed texts, ' + total + ' damaged files)');
process.exitCode = bad ? 1 : 0;
