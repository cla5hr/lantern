'use strict';
// Runs every test: node tests/run.js [word…] [-v]. With words: only the tests whose name or file contains one of them.
// A test is any tests/**/*.test.js plus the engine and language checks listed here. Each runs
// in its own process, prints one summary line last and exits with 0 only if all is well. LANTERN_JOBS=N: N at a time.
// LANTERN_PATIENCE=N: every time limit N times as long, 4 without it. The limits are there to end what hangs, not to judge a busy computer.
var fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
var list = [
  ['cpu lockstep A', 'cpu/lockstep.js', '2000', '1000'], ['cpu lockstep B', 'cpu/lockstep.js', '2000', '50000'],
  ['language suite', 'lang/suite.js'], ['language fuzz A', 'lang/fuzz.js', '240', '1'], ['language fuzz B', 'lang/fuzz.js', '240', '7000'], ['float conversion', 'lang/floats.js', '20000'],
  ['public JavaScript tests', 'suites/js.js', '--jobs', '3'], ['public HTML tests', 'suites/html.js'], ['public layout tests', 'suites/layout.js', '--jobs', '3'], ['public C tests', 'suites/c.js']
];
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) { if (e.name !== 'vendor') walk(path.join(d, e.name), pre + e.name + '/'); } else if (/\.test\.js$/.test(e.name)) list.push([pre + e.name.slice(0, -8), pre + e.name]); }); })(__dirname, '');
var args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, words = args.filter(function (a) { return a !== '-v'; }), LIMIT = 1800, failed = [];
if (words.length) list = list.filter(function (t) { return words.some(function (w) { return (t[0] + ' ' + t[1]).indexOf(w) >= 0; }); });
if (!list.length) { console.log('No test has ' + words.join(' or ') + ' in its name.'); process.exit(1); }
var max = +process.env.LANTERN_JOBS || Math.min(6, Math.max(2, os.cpus().length >> 2)), next = 0, running = 0, t0 = Date.now(), env = Object.assign({}, process.env, { LANTERN_JOBS: process.env.LANTERN_JOBS || '3', LANTERN_PATIENCE: process.env.LANTERN_PATIENCE || '4' });
function step() {
  if (next === list.length && running === 0) { console.log('\n' + (failed.length ? 'FAILED: ' + failed.join(', ') + '\n' : '') + (list.length - failed.length) + ' of ' + list.length + ' test programs passed in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(failed.length ? 1 : 0); }
  while (running < max && next < list.length) (function (t) {
    running++; var s = Date.now();
    cp.execFile(process.execPath, [path.join(__dirname, t[1])].concat(t.slice(2)), { cwd: path.join(__dirname, '..'), env: env, timeout: LIMIT * 1000, maxBuffer: 1 << 26 }, function (err, out, errout) {
      running--; var lines = out.trim().split('\n'); if (err) failed.push(t[0]); if (err && err.killed) lines.push('ended after ' + LIMIT + ' s: it hangs, or the machine is very busy');
      console.log((err ? 'FAIL ' : 'ok   ') + t[0].padEnd(28) + lines[lines.length - 1].slice(0, 150) + '  [' + ((Date.now() - s) / 1000).toFixed(1) + ' s]');
      if (err || verbose) console.log((lines.slice(0, 40).join('\n') + '\n' + errout.slice(0, 3000)).replace(/^/gm, '     '));
      step();
    });
  })(list[next++]);
}
console.log('building…');
cp.execFile(process.execPath, [path.join(__dirname, '../tools/build.js'), '-q'], { cwd: path.join(__dirname, '..') }, function (err, out, e) { if (err) { console.log('FAIL build\n' + e); process.exit(1); } step(); });
