'use strict';
// Every program on the shelf, got as a Lantern gets it: from its package, with nothing beside it, made by the compiler on the machine; and its first words, or its window, come.   [-v]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), S = require('../../tools/store.js'), ROOT = path.join(__dirname, '../..'), verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0;
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : ': ' + JSON.stringify(more).slice(0, 900))); }
var files = {}, shelf = S.shelf('2026-12-30'), tasks = [], P = { 'apps/desktop.lx': 'tests/os/store_shelf.tlw', 'bin/tlw.lx': 'bin/tlw.tlw', 'bin/python.lx': 'bin/python.tlw' };
(function walk(d) { fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(d + '/' + e.name); else files['share/tallow/' + d + '/' + e.name] = fs.readFileSync(path.join(ROOT, d, e.name)); }); })('lib');
S.names().forEach(function (id) { var n = Object.keys(shelf).filter(function (f) { return /\.pack$/.test(f) && f.replace(/-\d+\.pack$/, '') === id; }); check(id + ' has one package', n.length === 1, n); files['share/' + id + '.pack'] = shelf[n[0]]; tasks.push('get|/sys/share/' + id + '.pack|store'); });
S.names().forEach(function (id) { tasks.push('run|' + id); }); tasks.push('list'); files['share/task.txt'] = tasks.join('\n');
var began = Date.now(), h = host.machine(P, { files: files, user: new host.Store(32768), limit: 300000 }); h.until(function () { return h.power !== null || h.halted; }, 300000);
var out = h.output, got = out.filter(function (l) { return /^get /.test(l); }), list = out.filter(function (l) { return /^list/.test(l); })[0] || '';
S.names().forEach(function (id, i) { check(id + ' is made on the machine', /^get 1 /.test(got[i]), got[i]); check(id + ' is there', list.indexOf(' ' + id + ':') > 0, list); });
check('all of them start', out.filter(function (l) { return l === 'run true'; }).length === S.names().length, out.slice(-30)); check('and none falls', !out.some(function (l) { return /^crash|Traceback|MEMORY/.test(l); }), out.filter(function (l) { return /crash|Traceback|MEMORY/.test(l); })); check('the machine goes on', !h.halted);
if (verbose) console.log(got.length + ' programs in ' + (Date.now() - began) + ' ms');
console.log('store_real: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
