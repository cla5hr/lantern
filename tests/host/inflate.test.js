'use strict';
// host/inflate.js against data packed by Node's zlib in every way it offers, and against damaged data.
var zlib = require('zlib'), inflate = require('../../host/inflate.js').inflate, seed = 7, ok = 0, bad = 0, refused = 0, wrong = 0;
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
function sample(kind, n) { var b = Buffer.alloc(n), i; for (i = 0; i < n; i++) b[i] = kind === 0 ? rnd(256) : kind === 1 ? 65 + rnd(4) : kind === 2 ? (i % 97) + rnd(2) : kind === 3 ? 0 : i > 40 && rnd(9) ? b[i - 1 - rnd(40)] : rnd(256); return b; }
for (var round = 0; round < 400; round++) {
  var src = sample(round % 5, round < 20 ? round : rnd(round % 40 === 0 ? 300000 : 9000)), opt = { level: rnd(10), strategy: rnd(5), windowBits: 9 + rnd(7), memLevel: 1 + rnd(9) }, z = zlib.deflateRawSync(src, opt);
  try { if (Buffer.compare(Buffer.from(inflate(new Uint8Array(z), src.length)), src) === 0) ok++; else { bad++; console.log('differs', round, JSON.stringify(opt), src.length); } } catch (e) { bad++; console.log(e.message, round, JSON.stringify(opt), src.length); }
  if (z.length > 4) { var d = new Uint8Array(z); d[rnd(d.length)] ^= 1 << rnd(8); try { inflate(d, src.length); wrong++; } catch (e) { if (e.message === 'damaged data' || e instanceof RangeError) refused++; else { bad++; console.log('odd error', e.message); } } }
}
console.log('unpacking: ' + ok + ' of 400 alike; ' + (refused + wrong) + ' damaged pieces, ' + refused + ' refused, none hung' + (bad ? ', ' + bad + ' FAILED' : ''));
process.exitCode = bad ? 1 : 0;
