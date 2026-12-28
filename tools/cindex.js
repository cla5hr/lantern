#!/usr/bin/env node
'use strict';
// Writes share/c/lib/index: which file of the C library has which function or variable. bin/cc.tlw reads only the files a program needs.
//   node tools/cindex.js [--check]
var fs = require('fs'), path = require('path'), cc = require('./cc.js'), dir = path.join(__dirname, '..', 'share', 'c', 'lib'), file = path.join(dir, 'index');
function make() {
  return fs.readdirSync(dir).filter(function (f) { return /\.c$/.test(f); }).sort().map(function (f) {
    var r = cc.cc(['names', '/sys/share/c/lib/' + f]); if (r.code) throw new Error(r.log); return f + ':' + r.out;
  }).join('');
}
module.exports = { make: make };
if (require.main === module) {
  if (process.argv[2] !== '--check') fs.writeFileSync(file, make());
  else { var same = fs.readFileSync(file, 'utf8') === make(); console.log(same ? 'the index is right' : 'the index is old: node tools/cindex.js'); process.exitCode = same ? 0 : 1; }
}
