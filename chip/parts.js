#!/usr/bin/env node
'use strict';
// Makes the files that fill memories of the chip: rom.hex from rom.txt, pointers.hex from pointers.txt.
//   node chip/parts.js            writes them; the tests look whether they are up to date
var fs = require('fs'), path = require('path');
function read(f) { return fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r/g, ''); }
function hex(words) { return words.map(function (w) { return (w >>> 0).toString(16).padStart(8, '0'); }).join('\n') + '\n'; }
function rom() {
  var asm = require('../toolchain/asm.js'), text = read('rom.txt');
  var o = asm.assemble(asm.parse(text, null, 'rom.txt'), 'rom.txt'); if (o.words.length > 256) throw new Error('rom.txt is too long'); if (o.relocs.length) throw new Error('rom.txt uses names from outside');
  while (o.words.length < 256) o.words.push(0); return hex(o.words);
}
function pointers() {
  var rows = read('pointers.txt').split('\n').filter(function (l) { return l && l[0] !== ';'; }), words = rows.map(function (l) {
    if (l.length !== 16) throw new Error('pointers.txt: a row with ' + l.length + ' points'); var w = 0; for (var i = 0; i < 16; i++) w |= '.#o'.indexOf(l[i]) << i * 2; return w;
  });
  if (rows.length !== 160) throw new Error('pointers.txt has ' + rows.length + ' rows'); while (words.length < 256) words.push(0); return hex(words);
}
var all = { 'rom.hex': rom, 'pointers.hex': pointers };
module.exports = { all: all };
if (require.main === module) Object.keys(all).forEach(function (f) { fs.writeFileSync(path.join(__dirname, f), all[f]()); console.log('chip/' + f); });
