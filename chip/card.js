#!/usr/bin/env node
'use strict';
// The card from which the chip starts: sector 0 says where everything is (see rom.txt), then the kernel, the system disk, the user's disk.
//   node chip/card.js OUT.img        writes it as a file, for a real SD card (all that was on the card is lost)
var SECTOR = 512, MAGIC = 0x4B434957;
// img: what tools/build.js gives. Returns {data: everything but the user's disk, which is empty, user: its first sector, sectors: of the whole card}
function make(img, userSectors) {
  var k = img.kernel, code = k.bin.subarray(0, k.codeBytes), data = k.bin.subarray(k.codeBytes), at = 1, parts = [], users = userSectors || 131072;
  function place(b) { var n = Math.ceil(b.length / SECTOR), here = at; parts.push([here * SECTOR, b]); at += n; return here; }
  var head = [MAGIC, place(code), code.length, place(data), data.length, k.bss, k.entry]; at = (at + 7) & -8;
  head.push(place(img.system), Math.ceil(img.system.length / SECTOR)); at = (at + 2047) & -2048; head.push(at, users);
  var out = Buffer.alloc(at * SECTOR); head.forEach(function (v, i) { out.writeUInt32LE(v >>> 0, i * 4); }); parts.forEach(function (p) { out.set(p[1], p[0]); });
  return { data: out, user: at, sectors: at + users };
}
module.exports = { make: make };
if (require.main === module) require('../tools/build.js').build({ programs: true, quiet: true }, function (err, img) {
  if (err) { console.error(err.message); process.exit(1); } if (!process.argv[2]) { console.log('node chip/card.js OUT.img'); process.exit(2); }
  var c = make(img), fs = require('fs'), f = fs.openSync(process.argv[2], 'w'); fs.writeSync(f, c.data); fs.ftruncateSync(f, c.sectors * SECTOR); fs.closeSync(f);
  console.log(process.argv[2] + ': ' + c.sectors + ' sectors of 512 bytes');
});
