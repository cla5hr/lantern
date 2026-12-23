'use strict';
// Several pages in one program: moth/page_world.tlw swaps the variables that lie between two markers. Is every variable on
// the right side of them, in the browser and in the test programs? And do two pages run side by side without touching?
//   node tests/web/page_worlds.test.js [-v]
var path = require('path'), fs = require('fs'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var ROOT = path.join(__dirname, '../..'), dir = path.join(ROOT, 'build/tmp-net/worlds-' + process.pid), verbose = process.argv.indexOf('-v') >= 0, pass = 0, bad = 0;
process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); }); // a folder of its own: several of these may run at once
function check(name, ok, more) { if (ok) pass++; else { bad++; console.log('FAIL ' + name + (more ? '\n  ' + more : '')); } if (verbose && ok) console.log('ok   ' + name); }
process.chdir(ROOT);
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'home'), { recursive: true }); fs.mkdirSync(path.join(dir, 'tmp'));
// Files whose variables all belong to one side. What isn't named here may be on either (tables that are filled once, room for scratch work).
var OWN = /^(flit\/|moth\/(bind|events|page_input|page_module))/, SHARED = /^(lib\/(heap|gfx|glyph|ui)|moth\/(http|url|layout\w*|paint\w*|image\w*)\.tlw)/;
var OWN_NAMES = ['pg', 'jb', 'the_vm', 'js_console', 'js_dialog', 'page_new_doc', 'page_acted'], SHARED_NAMES = ['worlds', 'heap_bytes', 'http_visit', 'http_origin', 'net_private', 'cookies', 'jb_stores', 'lay', 'css_valid', 'page_pictures', 'jb_voices', 'http_passive'];
['apps/moth/main.tlw', 'tests/web/page_run.tlw', 'tests/web/script_run.tlw', 'tests/web/worlds_run.tlw'].forEach(function (file) {
  var img = C.compile(file), zone = 0, wrong = [], n = [0, 0, 0], where = {};
  img.syms.filter(function (s) { return s.data && s.off >= img.data.length; }).sort(function (a, b) { return a.off - b.off; }).forEach(function (s) {
    if (s.name === 'moth/page_world.tlw:_first') { zone = 1; return; } if (s.name === 'moth/page_world.tlw:_last') { zone = 2; return; }
    n[zone]++; where[s.name] = zone;
    if (OWN.test(s.name) && zone !== 1) wrong.push(s.name + ' belongs to a page'); if (SHARED.test(s.name) && zone === 1) wrong.push(s.name + ' belongs to all');
  });
  OWN_NAMES.forEach(function (w) { if (w in where && where[w] !== 1) wrong.push(w + ' belongs to a page'); }); SHARED_NAMES.forEach(function (w) { if (w in where && where[w] !== 0) wrong.push(w + ' belongs to all'); });
  check(file + ': both markers', n[0] > 50 && n[1] > 50, n.join(' ')); check(file + ': every variable on its side', !wrong.length, wrong.join('\n  '));
});
var img = C.compile('tests/web/worlds_run.tlw');
[false, true].forEach(function (c) {
  var r = U.run(img, { args: [], root: dir, check: c, limit: 60000 }), want = 'both count true true true\nnone in place true size below 64 KB true\nzoom of its own true\nbusy 2\nclosed 1\ngoes on true\nworlds 0 no growth true\n';
  check('two pages' + (c ? ' (checked)' : ''), !r.error && r.out === want, r.out.replace(/\n/g, '\n  ') + (r.error ? r.error + '\n' + r.trace.join('\n') : ''));
});
console.log('worlds: ' + pass + ' of ' + (pass + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
