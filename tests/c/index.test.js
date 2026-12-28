'use strict';
// Is share/c/lib/index, by which cc finds the parts of its library, as the files are? And does every header stand alone, with everything it promises?
var fs = require('fs'), path = require('path'), os = require('os'), cc = require('../../tools/cc.js'), ROOT = path.join(__dirname, '../..'), INC = path.join(ROOT, 'share/c/include'), bad = 0, n = 0;
var index = fs.readFileSync(path.join(ROOT, 'share/c/lib/index'), 'utf8').replace(/\r/g, ''), now = require('../../tools/cindex.js').make();
if (index !== now) { bad++; console.log('share/c/lib/index is old: node tools/cindex.js'); }
var have = new Set(now.split(/\s+/)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-c-')), heads = [];
(function walk(d, pre) { fs.readdirSync(d).sort().forEach(function (f) { var p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, pre + f + '/'); else heads.push(pre + f); }); })(INC, '');
heads.forEach(function (h) {
  n++; var file = path.join(dir, 'h.c'); fs.writeFileSync(file, '#include <' + h + '>\n#include <' + h + '>\n');
  var r = cc.cc(['check', cc.here(file)], { interp: true, ram: 32 << 20 }); if (r.code || /warning/.test(r.log)) { bad++; console.log(h + ': ' + r.out + r.log); }
  // the functions it declares: the names before ( in what is left of it after the preprocessor
  var text = cc.cc(['pre', cc.here(file)], { interp: true, ram: 32 << 20 }).out.replace(/\{[^{}]*\}/g, '').replace(/typedef[^;]*;/g, '');
  text.replace(/(\w+) \(( [^()]|[^()]|\([^()]*\))*\) ?;/g, function (all, name) { if (!/^(sizeof|__attribute__)$/.test(name) && !have.has(name)) { bad++; console.log(h + ' promises ' + name + ', but the library has no such thing'); } return ''; });
});
fs.rmSync(dir, { recursive: true });
console.log('C library: ' + n + ' headers, ' + (have.size - now.split('\n').length) + ' names in its index' + (bad ? ', ' + bad + ' FAULTS' : ', all as it should be'));
process.exitCode = bad ? 1 : 0;
