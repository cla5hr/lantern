'use strict';
// The core of Flit against Node: language snippets, scripts that must be refused, damaged scripts, random programs, each also with a
// collection at nearly every allocation (--collect), under the memory checker (--check) and with every function translated
// from its second call on (--jit), and the engine as its host sees it. node tests/js/core.test.js [-v] [--all] [--seed N]: other random programs.
var fs = require('fs'), path = require('path'), R = require('./core_run.js'), W = require('./core_wrong.js'), rand = require('./core_rand.js'), hot = require('./core_hot.js'), wild = require('./core_wild.js'), M = require('./core_mutate.js');
var U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js'), ROOT = path.join(__dirname, '../..');
var args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, all = args.indexOf('--all') >= 0, seed = args.indexOf('--seed') >= 0 ? +args[args.indexOf('--seed') + 1] : 1000;
var t0 = Date.now(), bad = 0, words = [], hots = [];
function note(s) { if (verbose) console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s  ' + s); }
function report(what, list) {
  if (list.error) { bad++; console.log('THE ENGINE BROKE (' + what + '): ' + list.error); }
  list.slice(0, 5).forEach(function (b) { console.log('(' + what + ') ' + R.show(b, 6)); });
  bad += list.length;
}

// language
var snippets = [];
fs.readdirSync(path.join(__dirname, 'lang')).sort().forEach(function (f) { if (/\.js$/.test(f)) R.parts(fs.readFileSync(path.join(__dirname, 'lang', f), 'utf8')).forEach(function (p) { snippets.push({ name: f.slice(0, -3) + ': ' + p.name, src: p.src }); }); });
[['', {}], [' --jit', { jit: true }], [' --jit --collect', { collect: true, jit: true }], [' --jit --check', { check: true, jit: true }]].forEach(function (m) {
  var list = m[1].check && !all ? snippets.filter(function (s, i) { return i % 3 === seed % 3; }) : snippets;      // --all: every one under the checker, too, which is slow
  var l = R.compare(list, m[1]);
  report('snippets' + m[0], l); note('snippets' + m[0]);
  words.push((list.length - l.length) + ' of ' + list.length + ' snippets' + m[0]);
});

// scripts to refuse
var wrong = W.list(), got = R.flit(W.parts(wrong), {}), said = (got.get('w') || '').split('\n'), same = 0;
if (got.error) { bad++; console.log(got.error); }
wrong.forEach(function (s, i) { var n = W.node(s); if (said[i] === n) same++; else { bad++; console.log('(wrong script) ' + JSON.stringify(s) + '\n  node: ' + n + '\n  flit: ' + said[i]); } });
words.push(same + ' of ' + wrong.length + ' wrong scripts refused with the same message'); note('wrong scripts');

// damaged scripts: only parsed, both must agree which ones are JavaScript
[['', all ? 20000 : 5000, {}], [' --check', 400, { check: true }]].forEach(function (m, k) {
  var list = M.make(seed + k, m[1]), got = R.flit(W.parts(list), m[2]), l = M.differ(list, (got.get('w') || '').split('\n'));
  if (got.error) { bad++; console.log(got.error); }
  l.slice(0, 5).forEach(function (d) { console.log('(damaged script' + m[0] + ') ' + JSON.stringify(d.src) + '\n  node: ' + d.node + '\n  flit: ' + d.flit); });
  bad += l.length; note('damaged' + m[0]);
  words.push((list.length - l.length) + ' of ' + list.length + ' damaged scripts judged alike' + m[0]);
});

// random programs; the few that are not valid JavaScript are left out
[['', all ? 1000 : 220, {}], [' --collect', 50, { collect: true }], [' --check', 24, { check: true }], [' --interp', 20, { interp: true }]].forEach(function (m, k) {
  var parts = [];
  for (var i = 0; i < m[1]; i++) { var n = seed + k * 100000 + i, src = rand(n); try { new Function(src); } catch (e) { continue; } parts.push({ name: 'random ' + n, src: src }); }
  var l = R.compare(parts, m[2]);
  report('random programs' + m[0], l); note('random' + m[0]);
  words.push((parts.length - l.length) + ' of ' + parts.length + ' random programs' + m[0]);
});

// random programs that run hot with some values and then see others
[[' --jit', all ? 1200 : 120, { jit: true }], ['', all ? 300 : 30, {}], [' --jit --collect', all ? 300 : 24, { jit: true, collect: true }], [' --jit --check', all ? 150 : 12, { jit: true, check: true }]].forEach(function (m, k) {
  var parts = [];
  for (var i = 0; i < m[1]; i++) { var n = seed + k * 100000 + i, src = hot(n); try { new Function(src); } catch (e) { continue; } parts.push({ name: 'hot ' + n, src: src }); }
  while (parts.length) {
    var some = parts.splice(0, 40), l = R.compare(some, m[2]);
    report('hot programs' + m[0], l); hots[k] = [(hots[k] ? hots[k][0] : 0) + some.length - l.length, (hots[k] ? hots[k][1] : 0) + some.length];
  }
  words.push(hots[k].join(' of ') + ' hot programs' + m[0]); note('hot' + m[0]);
});

// random programs in which arrays, buffers, prototypes and objects change while built-in functions and translated code work on them
[[' --jit', all ? 1000 : 60, { jit: true }], ['', all ? 300 : 40, {}], [' --jit --collect', all ? 200 : 12, { jit: true, collect: true }], [' --jit --check', all ? 200 : 12, { jit: true, check: true }]].forEach(function (m, k) {
  for (var i = 0, good = 0; i < m[1]; i += 20) {
    var some = []; for (var j = i; j < Math.min(i + 20, m[1]); j++) some.push({ name: 'wild ' + (seed + k * 100000 + j), src: wild(seed + k * 100000 + j) });
    var l = R.compare(some, m[2]); good += some.length - l.length;
    report('wild programs' + m[0], l);
  }
  words.push(good + ' of ' + m[1] + ' wild programs' + m[0]); note('wild' + m[0]);
});

// tests written in Tallow
function tallow(file, args, opts, want) {
  var out = [], r = U.run(img, { root: ROOT, args: args, check: opts.check, ram: opts.ram, limit: 40000, out: function (b) { out.push(Buffer.from(b)); }, log: function (b) { out.push(Buffer.from(b)); } });
  var text = Buffer.concat(out).toString('utf8'), m = want.exec(text), ok = !r.error && r.code === 0 && m;
  if (!ok) { bad++; console.log('FAILED ' + file + ' ' + args + '\n' + text + (r.error ? r.error + '\n  ' + r.trace.slice(0, 10).join('\n  ') : '')); }
  note(file + ' ' + args);
  return ok ? m : null;
}
var img = C.compile('tests/js/core_host.tlw'), m;
m = tallow('tests/js/core_host.tlw', [], {}, /checks (\d+) bad 0/); if (m) words.push(m[1] + ' host checks');
m = tallow('tests/js/core_host.tlw', ['quick'], { check: true }, /checks (\d+) bad 0/); if (m) words.push(m[1] + ' host checks --check');

// scripts that never end or eat all memory: each in a process of its own must end by itself, and the engine must live on
var endless = 'tests/js/lib/endless.txt', many = fs.readFileSync(path.join(ROOT, endless), 'utf8').split('\n').filter(function (l) { return l.trim() && l.indexOf('//') !== 0; }).length, held = 0, tried = 0;
img = C.compile('tests/js/core_stop.tlw');
for (var e = all ? 0 : seed % 8; e < many; e += all ? 1 : 8) { tried++; if (tallow('tests/js/core_stop.tlw', [endless, '' + e, '' + (e + 1)], { check: e % 64 === 0 && !all, ram: 256 << 20 }, /scripts 1 slow \d broken 0/)) held++; }
words.push(held + ' of ' + tried + ' endless scripts stopped');
img = C.compile('tests/js/core_objects.tlw');
var o1 = tallow('tests/js/core_objects.tlw', [], {}, /^ok/m), o2 = tallow('tests/js/core_objects.tlw', ['stress'], { check: true }, /^ok/m);
words.push((!!o1 + !!o2) + ' of 2 object model runs');

console.log('js core: ' + words.join(', ') + '; ' + bad + ' failures, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
process.exit(bad ? 1 : 0);
