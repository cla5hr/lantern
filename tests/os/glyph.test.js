'use strict';
// Letters and signs (tests/os/glyph.tlw), once fast and once with memory checks.
var fs = require('fs');
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/glyph.tlw'), bad = 0, said = [];
[false, true].forEach(function (check) {
  var r = U.run(img, { check: check, args: check ? ['short'] : [] }), m = /(\d+) of (\d+) checks passed/.exec(r.out);
  if (r.error || !m || m[1] !== m[2]) { bad++; console.log(r.out.slice(-3000), r.error || '', (r.trace || []).join('\n')); }
  said.push((m ? m[1] + ' of ' + m[2] : 'nothing') + (check ? ' with memory checks' : ''));
});
// The tables: in order, inside the file, and small enough for the part that every program carries.
var core = fs.readFileSync('lib/font/core.bin'), n = 0;
['lib/font/core.bin', 'share/font/more.bin', 'share/font/signs.bin'].forEach(function (name) {
  var b = fs.readFileSync(name), k = b.readUInt32LE(0), last = -1;
  for (var i = 0; i < k; i++) {
    var c = b.readUInt32LE(4 + i * 12), cnt = b.readUInt16LE(8 + i * 12), at = 4 + k * 12 + b.readUInt16LE(10 + i * 12) * 2, base = b.readUInt32LE(12 + i * 12);
    if (c <= last) { bad++; console.log(name + ': ranges out of order at ' + c.toString(16)); }
    last = c + cnt - 1; n += cnt;
    for (var j = 0; j < cnt; j++) if (b.readUInt16LE(at + j * 2 + 2) < b.readUInt16LE(at + j * 2) || base + b.readUInt16LE(at + j * 2 + 2) > b.length) { bad++; console.log(name + ': bad entry ' + (c + j).toString(16)); }
  }
});
[0x41, 0x2C6F, 0xA792, 0xA793].forEach(function (c) { for (var i = 0, k = core.readUInt32LE(0), has = false; i < k; i++) { var a = core.readUInt32LE(4 + i * 12); if (c >= a && c < a + core.readUInt16LE(8 + i * 12)) has = true; } if (!has) { bad++; console.log('no drawing for ' + c.toString(16)); } });
if (core.length > 60000) { bad++; console.log('core.bin has grown to ' + core.length + ' bytes'); }
var signs = new Set(fs.readFileSync('lib/font/signs.txt', 'utf8').split('\n').map(function (l) { return l.codePointAt(0); })), none = [];
for (var e = 0x2100; e < 0x1FB00; e++) if (/\p{Emoji_Presentation}/u.test(String.fromCodePoint(e)) && !signs.has(e) && !(e >= 0x1F1E6 && e <= 0x1F1FF) && !(e >= 0x1F3FB && e <= 0x1F3FF) && !(e >= 0x1F550 && e <= 0x1F567)) none.push(e.toString(16));
if (none.length > 8) { bad++; console.log('signs without a drawing: ' + none.join(' ')); }     // what a newer Unicode adds may be missing
console.log('letters and signs: ' + said.join(', ') + '; ' + n + ' entries in the tables, ' + core.length + ' bytes in every program');
process.exitCode = bad ? 1 : 0;
