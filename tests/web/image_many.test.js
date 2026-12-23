'use strict';
// A page with forty photographs: their pixels don't fit into the memory of the machine together, all of them must show.
// And a gzip file of many parts, each below the limit.
var path = require('path'), zlib = require('zlib'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var W = 1600, H = 1000, MANY = 40, parts = [], bad = 0, checks = 0;
function chunk(t, d) { var b = Buffer.concat([Buffer.from(t, 'latin1'), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(b) >>> 0); return Buffer.concat([n, b, c]); }
function colour(k) { return [k * 6, 255 - k * 5, k * 37 & 255]; }
function png(k) {
  var row = Buffer.alloc(W * 3 + 1), h = Buffer.alloc(13), c = colour(k); for (var x = 0; x < W; x++) { row[x * 3 + 1] = c[0]; row[x * 3 + 2] = c[1]; row[x * 3 + 3] = c[2]; }
  h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(H).fill(row)), { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}
function add(kind, b) { parts.push(Buffer.from(kind + ' ' + b.length + '\n'), b); }
for (var k = 0; k < MANY; k++) add('png', png(k));
add('gzip', Buffer.concat(Array(60).fill(zlib.gzipSync(Buffer.alloc(3e6))))); add('gzip', Buffer.concat([zlib.gzipSync(Buffer.alloc(2e6)), zlib.gzipSync(Buffer.alloc(2e6))]));
var r = U.run(C.compile(path.join(__dirname, 'image_many.tlw')), { args: [], stdin: Buffer.concat(parts), limit: 55000 }), out = r.out.trim().split('\n');
function check(name, ok) { checks++; if (!ok) { bad++; if (bad < 20) console.log('FAIL ' + name); } }
check('stopped: ' + r.error + '\n  ' + (r.trace || []).slice(0, 8).join('\n  '), !r.error);
for (k = 0; k < MANY; k++) check('picture ' + k + ': ' + out[k], out[k] === 'picture 1 ' + W + ' x ' + H);
check('sixty parts of 3 MB must stop at the limit: ' + out[MANY], out[MANY] === 'gzip false true'); check('two parts below the limit: ' + out[MANY + 1], out[MANY + 1] === 'gzip true true');
for (var i = 0; i < MANY * 2; i++) { k = MANY - 1 - i % MANY; check('drawn: ' + out[MANY + 2 + i] + ', want ' + colour(k), out[MANY + 2 + i] === k + ' ' + colour(k).join(' ')); }
check('memory: ' + out[MANY * 3 + 2], out[MANY * 3 + 2] === 'fits true');
console.log('many pictures: ' + (checks - bad) + ' of ' + checks + ' checks passed (' + MANY + ' pictures of ' + W + ' x ' + H + ')'); process.exitCode = bad ? 1 : 0;
