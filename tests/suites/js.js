'use strict';
// test262, the public JavaScript language tests, on Flit: node tests/suites/js.js [PATH-PART] [-v] [--all] [--jobs N]
// Without --all it runs every 12th file, which takes well under a minute; with a path part, all files that match.
// Differences go to build/suites/js-fails.txt (-v shows them). Which files are left out, and why, is in the list below and in
// the last line. The tests are data: their code runs only inside Flit, where it has print and $262 and no files.
var fs = require('fs'), path = require('path'), W = require('worker_threads'), os = require('os');
var ROOT = path.join(__dirname, '../..'), SUITE = path.join(ROOT, 'vendor/test262');

// Not part of the language Flit aims for (ES2025 without shared memory, plus the small additions of ES2026): proposals, and
// things only a host with several realms or threads has.
var LEFT_OUT = { 'after ES2025': ['source-phase-imports', 'source-phase-imports-module-source', 'import-defer', 'export-defer', 'import-text', 'import-bytes'], 'several realms': ['cross-realm', 'ShadowRealm'], 'shared memory': ['Atomics', 'SharedArrayBuffer', 'Atomics.waitAsync', 'Atomics.pause'],
  'after ES2025 ': ['Temporal', 'decorators', 'explicit-resource-management', 'immutable-arraybuffer', 'nonextensible-applies-to-private', 'await-dictionary', 'error-stack-accessor', 'Iterator.prototype.join', 'regexp-buffer-boundaries', 'iterator-chunking', 'iterator-includes', 'joint-iteration', 'legacy-regexp'],
  'proper tail calls (no browser but one has them)': ['tail-call-optimization'], 'document.all': ['IsHTMLDDA'] };
var why = Object.create(null); Object.keys(LEFT_OUT).forEach(function (k) { LEFT_OUT[k].forEach(function (f) { why[f] = k.trim(); }); });

function list(meta, key) {
  var m = new RegExp('^' + key + ':[ \\t]*\\[([^\\]]*)\\]', 'm').exec(meta); if (m) return m[1].split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  m = new RegExp('^' + key + ':[ \\t]*\\r?\\n((?:[ \\t]+-.*\\r?\\n?)+)', 'm').exec(meta); return m ? m[1].trim().split(/\r?\n/).map(function (s) { return s.replace(/^\s*-\s*/, '').trim(); }) : [];
}
function read(name) {                            // → {skip} or {tests: [{strict, src, includes, async, neg}]}
  var src = fs.readFileSync(path.join(SUITE, 'test', name), 'utf8'), a = src.indexOf('/*---'), meta = a < 0 ? '' : src.slice(a + 5, src.indexOf('---*/', a)), flags = list(meta, 'flags'), features = list(meta, 'features');
  if (flags.indexOf('CanBlockIsTrue') >= 0 || /\$262\.agent/.test(src)) return { skip: 'shared memory' };
  if (/createRealm/.test(src)) return { skip: 'several realms' };
  for (var i = 0; i < features.length; i++) if (why[features[i]]) return { skip: why[features[i]] };
  if (/[\ud800-\udfff]/.test(src) && src.indexOf('\ufffd') >= 0) return { skip: 'not UTF-8' };
  var raw = flags.indexOf('raw') >= 0, module = flags.indexOf('module') >= 0, isAsync = flags.indexOf('async') >= 0, neg = /^negative:[ \t]*\r?\n((?:[ \t]+.*\r?\n?)+)/m.exec(meta);
  if (neg) neg = { phase: /phase:\s*(\w+)/.exec(neg[1])[1], type: /type:\s*(\w+)/.exec(neg[1])[1] };
  var inc = raw ? [] : ['assert.js', 'sta.js'].concat(isAsync ? ['doneprintHandle.js'] : [], list(meta, 'includes')), modes = [];
  if (raw || flags.indexOf('onlyStrict') < 0) modes.push(false);
  if (!raw && flags.indexOf('noStrict') < 0) modes.push(true);
  if (module) modes = [false];
  return { tests: modes.map(function (s) { return { name: name, strict: s, src: (s ? '"use strict";\n' : '') + src, inc: inc, isAsync: isAsync, neg: neg, module: module, files: module || /\bimport\b/.test(src) }; }) };
}
function judge(t, status, said) {                // null = passed
  if (status === undefined) return 'did not finish';
  if (t.neg) { var m = /^threw ([^:]*):/.exec(status); return m && m[1] === t.neg.type ? null : 'should throw ' + t.neg.type + ' (' + t.neg.phase + '), but: ' + status; }
  if (status !== 'ok') return status;
  if (!t.isAsync) return null;
  if (said.indexOf('Test262:AsyncTestComplete') >= 0) return null;
  return 'async: ' + (said.filter(function (l) { return /AsyncTestFailure/.test(l); })[0] || 'never finished');
}

if (!W.isMainThread) {
  var U = require('../../host/usermode.js'), harness = {};
  var file = 'build/suites/js-' + process.pid + '-' + W.threadId + '.txt';
  function runs(tests, limit) {                  // → [{status, said}], up to the test that broke the engine, if any
    var need = {}, out = [], bufs = []; function rec(head, b) { b = Buffer.from(b); bufs.push(Buffer.from(head + ' ' + b.length + '\n'), b, Buffer.from('\n')); }
    tests.forEach(function (t) { t.inc.forEach(function (n) { need[n] = 1; }); });
    Object.keys(need).forEach(function (n) { if (harness[n] === undefined) harness[n] = fs.readFileSync(path.join(SUITE, 'harness', n), 'utf8'); rec('H ' + n, harness[n]); });
    var given = {}; function give(n) {             // the files next to a test that it may import
      if (given[n]) return; given[n] = 1; var full = path.join(SUITE, 'test', n); if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return;
      var b = fs.readFileSync(full); rec('F ' + n, b); if (/\.js$/.test(n)) near(n, b.toString('utf8'));
    }
    function near(n, src) { (src.match(/(['"])\.{1,2}\/[^'"\n]*\1/g) || []).forEach(function (q) { give(path.posix.join(path.posix.dirname(n), q.slice(1, -1))); }); }
    tests.forEach(function (t) { if (t.files) near(t.name, t.src); });
    tests.forEach(function (t, i) { rec((t.module ? 'M ' : 'T ') + i + ' ' + t.inc.concat(t.name).join(','), t.src); });
    fs.writeFileSync(path.join(ROOT, file), Buffer.concat(bufs));
    var parts = [], r = U.run(W.workerData, { args: ['/' + file], root: ROOT, limit: limit, ram: 192 << 20, out: function (b) { parts.push(Buffer.from(b)); }, log: function () { } }), at = -1;
    Buffer.concat(parts).toString('utf8').split('\n').forEach(function (l) {
      var m = /^== (\d+) (.*)$/.exec(l); if (m && +m[1] < tests.length) { if (m[2] === 'begin') { at = +m[1]; out[at] = { said: [] }; } else out[+m[1]].status = m[2]; } else if (l.slice(0, 2) === '> ' && at >= 0) out[at].said.push(l.slice(2));
    });
    return { out: out, at: at, error: r.error && r.error + ' < ' + r.trace.slice(0, 4).join(' < ') };
  }
  W.parentPort.on('message', function (names) {
    var tests = [], skipped = {}, bad = [], broke = [], res = [], from = 0;
    names.forEach(function (n) { var r = read(n); if (r.skip) skipped[r.skip] = (skipped[r.skip] || 0) + 1; else r.tests.forEach(function (t) { tests.push(t); }); });
    while (from < tests.length) {
      var r = runs(tests.slice(from), 60000); r.out.forEach(function (o, i) { res[from + i] = o; });
      if (!r.error) break;
      var at = from + Math.max(r.at, 0);         // the test that was running: once more, alone, before it is blamed
      var one = runs([tests[at]], 15000); res[at] = one.error ? { status: 'BROKE THE ENGINE: ' + one.error, said: [] } : one.out[0];
      if (!one.error && !/time limit/.test(r.error)) broke.push(tests[at].name + ' (only after other tests): ' + r.error);
      from = at + 1;
    }
    var files = {}; tests.forEach(function (t, i) { var e = judge(t, res[i] && res[i].status, res[i] ? res[i].said : []); if (!(t.name in files)) files[t.name] = true; if (e) { files[t.name] = false; bad.push([t.name, t.strict, e]); } });
    W.parentPort.postMessage({ runs: tests.length, files: files, bad: bad, broke: broke, skipped: skipped });
  });
  W.parentPort.on('close', function () { try { fs.unlinkSync(path.join(ROOT, file)); } catch (e) { } });
} else {
  if (!fs.existsSync(SUITE)) { console.log('test262: not downloaded (node tools/fetch-suites.js test262), nothing checked'); process.exit(0); }
  var args = process.argv.slice(2), opt = { jobs: +process.env.LANTERN_JOBS || Math.min(8, Math.max(2, os.cpus().length >> 1)) }, only = null;
  for (var i = 0; i < args.length; i++) if (args[i] === '-v') opt.v = true; else if (args[i] === '--all') opt.all = true; else if (args[i] === '--jobs') opt.jobs = +args[++i]; else only = args[i];
  var names = [], t0 = Date.now(), total = { files: 0, ok: 0, runs: 0, okRuns: 0 }, by = {}, bad = [], broke = [], skipped = {}, left = 0;
  (function walk(d) { fs.readdirSync(path.join(SUITE, 'test', d), { withFileTypes: true }).forEach(function (e) { var p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (/\.js$/.test(p) && !/_FIXTURE/.test(p)) names.push(p); }); return walk; })('language');
  ['built-ins', 'annexB'].forEach(function (top) { (function walk(d) { fs.readdirSync(path.join(SUITE, 'test', d), { withFileTypes: true }).forEach(function (e) { var p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (/\.js$/.test(p) && !/_FIXTURE/.test(p)) names.push(p); }); })(top); });
  var whole = names.length; names.sort();
  if (only) names = names.filter(function (n) { return n.indexOf(only) >= 0; }); else if (!opt.all) names = names.filter(function (n, i) { return i % 12 === 5; });
  var chunks = []; for (i = 0; i < names.length; i += 60) chunks.push(names.slice(i, i + 60)); var chunkCount = chunks.length; chunks.reverse();
  fs.mkdirSync(path.join(ROOT, 'build/suites'), { recursive: true });
  var img = require('../../toolchain/compile.js').compile('tests/suites/js_driver.tlw');
  for (i = 0; i < Math.min(opt.jobs, chunkCount); i++) (function () {
    var w = new W.Worker(__filename, { workerData: img }), now = null; left++;
    function next() { now = chunks.pop(); if (now) w.postMessage(now); else { w.postMessage([]); now = false; } }
    w.on('message', function (r) {
      if (now === false) { w.unref(); w.terminate(); if (--left === 0) done(); return; }
      total.runs += r.runs; total.okRuns += r.runs - r.bad.length; bad = bad.concat(r.bad); broke = broke.concat(r.broke);
      Object.keys(r.skipped).forEach(function (k) { skipped[k] = (skipped[k] || 0) + r.skipped[k]; });
      Object.keys(r.files).forEach(function (n) { var a = n.split('/').slice(0, 2).join('/'); by[a] = by[a] || [0, 0]; by[a][1]++; total.files++; if (r.files[n]) { by[a][0]++; total.ok++; } });
      next();
    });
    w.on('error', function (e) { console.log('worker: ' + e.stack); process.exit(1); });
    next();
  })();
}
function done() {
  bad.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  var text = bad.map(function (b) { return b[0] + (b[1] ? ' (strict)' : '') + '\n    ' + b[2]; }).join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'build/suites/js-fails.txt'), text);
  fs.readdirSync(path.join(ROOT, 'build/suites')).forEach(function (f) { if (f.indexOf('js-' + process.pid + '-') === 0) fs.unlinkSync(path.join(ROOT, 'build/suites', f)); });
  if (opt.v) console.log(text);
  Object.keys(by).sort().forEach(function (k) { if (by[k][0] < by[k][1]) console.log('  ' + k.padEnd(44) + String(by[k][0]).padStart(6) + ' of ' + by[k][1]); });
  var stopped = bad.filter(function (b) { return /^BROKE/.test(b[2]); }); stopped.concat(broke).slice(0, 10).forEach(function (b) { console.log('  engine stopped: ' + (Array.isArray(b) ? b[0] + ' ' + b[2] : b)); });
  var out = Object.keys(skipped).map(function (k) { return skipped[k] + ' ' + k; }).join(', ');
  console.log('test262: ' + total.ok + ' of ' + total.files + ' files passed (' + (100 * total.ok / Math.max(1, total.files)).toFixed(1) + ' %; ' + total.okRuns + ' of ' + total.runs + ' runs), chosen from ' + whole + ' files' + (only ? ' by "' + only + '"' : opt.all ? '' : ', every 12th') + '; left out: ' + (out || 'none') + '; ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  process.exit(stopped.length + broke.length ? 1 : 0);
}
