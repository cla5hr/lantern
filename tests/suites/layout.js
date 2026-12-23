'use strict';
// Public layout tests (web-platform-tests, chosen css folders): pairs of pages that must look the same.
// node tests/suites/layout.js [PATH-PART] [-v] [--jobs N]   Differences: build/suites/layout-fails.txt (-v shows them).
// Only pairs that stand alone are used: both pages on disk, no scripts, style sheet files, pictures, or test font (Ahem).
// A pair where the page tested shows nothing at all is counted apart: two empty pages prove little.
var fs = require('fs'), path = require('path'), W = require('worker_threads');
var ROOT = path.join(__dirname, '../..'), SUITE = path.join(ROOT, 'vendor/wpt');
if (!W.isMainThread) {
  var U = require('../../host/usermode.js'), D = W.workerData, from = 0, res = [], file = 'build/suites/layout-' + process.pid + '-' + W.threadId + '.txt';
  while (from < D.pairs.length) {
    fs.writeFileSync(path.join(ROOT, file), Buffer.concat([].concat.apply([], D.pairs.slice(from).map(function (p, i) { var a = fs.readFileSync(path.join(SUITE, p.test)), b = fs.readFileSync(path.join(SUITE, p.ref)); return [Buffer.from('P ' + (from + i) + ' ' + a.length + ' ' + b.length + '\n'), a, b, Buffer.from('\n')]; }))));
    var r = U.run(D.img, { args: ['/' + file], root: ROOT, limit: 45000 }), last = from - 1;
    r.out.split('\n').forEach(function (l) { var m = /^== (\d+) (.*)$/.exec(l); if (!m) return; last = +m[1]; if (m[2] !== 'begin') res[last] = m[2].split(' ').map(Number); });
    if (!r.error) break;
    res[last] = r.error + ' < ' + r.trace.slice(0, 4).join(' < '); from = last + 1;
  }
  try { fs.unlinkSync(path.join(ROOT, file)); } catch (e) { }
  W.parentPort.postMessage(res);
} else {
  if (!fs.existsSync(SUITE)) { console.log('layout tests: not downloaded (node tools/fetch-suites.js wpt), nothing checked'); process.exit(0); }
  var args = process.argv.slice(2), verbose = false, only = '', jobs = +process.env.LANTERN_JOBS || 4, t0 = Date.now(), pairs = [], left = {}, all = 0;
  for (var i = 0; i < args.length; i++) if (args[i] === '-v') verbose = true; else if (args[i] === '--jobs') jobs = +args[++i]; else only = args[i];
  (function walk(d) {
    fs.readdirSync(path.join(SUITE, d), { withFileTypes: true }).forEach(function (e) {
      var f = d + '/' + e.name; if (e.isDirectory()) return walk(f);
      if (!/\.html$/.test(f)) return; var s = fs.readFileSync(path.join(SUITE, f), 'utf8'), m = /<link\b[^>]*\brel=["']?(match|mismatch)\b[^>]*>/i.exec(s); if (!m) return; all++;
      var h = /\bhref=["']?([^"'\s>]+)/i.exec(m[0]), ref = h && (h[1][0] === '/' ? h[1].slice(1) : path.posix.join(d, h[1])), why = null, r = ref && fs.existsSync(path.join(SUITE, ref)) ? fs.readFileSync(path.join(SUITE, ref), 'utf8') : null;
      [s, r].forEach(function (x) { if (why || x === null) return; why = /<script/i.test(x) ? 'scripts' : /rel=["']?stylesheet|@import/i.test(x) ? 'style sheet files' : /<img|<iframe|<object|<video|<canvas|<embed|url\(/i.test(x) ? 'pictures and frames' : /ahem|@font-face/i.test(x) ? 'the test font' : null; });
      if (r === null) why = 'a page that is not here';
      if (why) { left[why] = (left[why] || 0) + 1; return; }
      if (f.indexOf(only) < 0) return;
      var z = /<meta\s+name=["']?fuzzy["']?\s+content=["']?(?:[^"'>]*:)?\s*(?:maxDifference=)?(?:\d+-)?(\d+)\s*;\s*(?:totalPixels=)?(?:\d+-)?(\d+)/i.exec(s);
      pairs.push({ test: f, ref: ref, not: /mismatch/i.test(m[1]), off: z ? +z[1] : 0, px: z ? +z[2] : 0 });
    });
  })('css');
  if (!pairs.length) { console.log('no usable pair matches'); process.exit(1); }
  fs.mkdirSync(path.join(ROOT, 'build/suites'), { recursive: true });
  jobs = Math.min(jobs, pairs.length);
  var img = require('../../toolchain/compile.js').compile('tests/suites/layout_driver.tlw'), open = jobs, by = {}, bad = [], ok = 0, blank = 0, stopped = 0;
  for (i = 0; i < jobs; i++) (function (k) {
    var mine = pairs.filter(function (p, n) { return n % jobs === k; }), w = new W.Worker(__filename, { workerData: { img: img, pairs: mine } });
    w.on('error', function (e) { console.log('worker: ' + e.stack); process.exit(1); });
    w.on('message', function (res) {
      mine.forEach(function (p, n) {
        var r = res[n], d = p.test.split('/')[1], b = by[d] = by[d] || [0, 0, 0]; b[1]++;
        if (!Array.isArray(r)) { stopped++; bad.push(p.test + '\n    STOPPED ' + r); return; }
        var same = r[0] === 0 || r[0] <= p.px && r[1] <= p.off; if (p.not) same = !same;
        if (same && r[4]) { b[2]++; blank++; bad.push(p.test + '\n    shows nothing, like ' + p.ref); } else if (same) { b[0]++; ok++; }
        else bad.push(p.test + '\n    ' + (p.not ? 'must differ from ' : r[0] + ' pixels differ, first at ' + r[2] + ',' + r[3] + ', by up to ' + r[1] + ', from ') + p.ref);
      });
      if (--open) return;
      bad.sort(); fs.writeFileSync(path.join(ROOT, 'build/suites/layout-fails.txt'), bad.join('\n') + '\n'); if (verbose) console.log(bad.join('\n'));
      Object.keys(by).sort().forEach(function (d) { console.log('  ' + d.padEnd(16) + String(by[d][0]).padStart(5) + ' of ' + by[d][1] + (by[d][2] ? ' (and ' + by[d][2] + ' empty on both sides)' : '')); });
      console.log('layout pairs: ' + ok + ' of ' + pairs.length + ' look the same (' + blank + ' more are empty on both sides' + (stopped ? ', ' + stopped + ' STOPPED the program' : '') + '), chosen from ' + all + '; left out for needing: ' + Object.keys(left).map(function (k) { return left[k] + ' ' + k; }).join(', ') + '; ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
      process.exit(stopped ? 1 : 0);
    });
  })(i);
}
