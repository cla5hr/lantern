'use strict';
// Writer and files made to take all time and memory (tests/os/writer_foreign.tlw): zips that swell, tables in tables, endless signs, huge numbers.
var fs = require('fs'), os = require('os'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-')), r = U.run(C.compile('tests/os/writer_foreign.tlw'), { args: ['1', '4'], root: root, stack: 256 << 10, ram: 256 << 20 }), m = /(\d+) of (\d+) checks passed/.exec(r.out), good = !r.error && m && m[1] === m[2];
fs.rmSync(root, { recursive: true, force: true }); if (!good) console.log(Buffer.from(r.out, 'latin1').toString().slice(-3000), r.error || '', (r.trace || []).slice(0, 12).join('\n'));
console.log('Writer, floods: ' + (m ? m[1] + ' of ' + m[2] : 'nothing') + ' checks passed with 256 MB'); process.exitCode = good ? 0 : 1;
