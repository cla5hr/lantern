'use strict';
// Minimal PNG writer for test screenshots (Node only). px: Uint8Array RGBA rows, stride in pixels.
var zlib = require('zlib');
function png(px, w, h, stride) {
  var raw = Buffer.alloc((w * 3 + 1) * h);
  for (var y = 0, o = 0; y < h; y++) { raw[o++] = 0; for (var x = 0, i = y * (stride || w) * 4; x < w; x++, i += 4) { raw[o++] = px[i]; raw[o++] = px[i + 1]; raw[o++] = px[i + 2]; } }
  function chunk(t, d) { var b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)) >>> 0, d.length + 8); return b; }
  var hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
module.exports = { png: png };
