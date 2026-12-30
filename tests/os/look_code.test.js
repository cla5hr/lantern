'use strict';
// lib/look_code.tlw writes instructions as host/isa.js does: every opcode with random operands.   node tests/os/look_code.test.js [show]
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), isa = require('../../host/isa.js'), fs = require('fs'), path = require('path');
var img = C.compile('tests/os/look_code.tlw'), dir = path.join(__dirname, '../../build'), file = path.join(dir, 'look_code.' + process.pid + '.bin'), seed = 11, w = [], bad = 0, good = 0;
function rnd() { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return seed >>> 5 ^ seed << 13; }
for (var op = 0; op < 256; op++) for (var i = 0; i < 40; i++) w.push(rnd() & ~255 | op);
w.push(0);
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, Buffer.from(Int32Array.from(w).buffer));
var show = process.argv[2] === 'show', r, lines;
r = U.run(img, { args: ['/' + path.basename(file)].concat(show ? ['x'] : []), root: dir, check: true });
if (r.error) console.log(r.error, r.trace);
fs.unlinkSync(file); lines = r.out.split('\n');
w.slice(0, -1).forEach(function (x, i) {
  var want = isa.disasm(x, 0x20000 + i * 4, w[i + 1]), got = show ? (lines[i] || '').split('  ; ')[0] : lines[i];
  if (show && i % 40 === 0 && got) console.log(lines[i]);
  if (want === got) good++; else if (bad++ < 5) console.log('FAIL ' + (x >>> 0).toString(16) + ': ' + got + ' instead of ' + want);
});
console.log('machine code as text: ' + good + ' of ' + (good + bad) + ' instructions as host/isa.js writes them');
process.exitCode = bad ? 1 : 0;
