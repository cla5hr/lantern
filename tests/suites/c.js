'use strict';
// The public c-testsuite: small C programs, each with the output it must give.
// node tests/suites/c.js [-v] [FILE-PART]   -v shows every difference. The suite: node tools/fetch-suites.js c
// C_TESTSUITE=FOLDER takes it from somewhere else.
var fs = require('fs'), os = require('os'), path = require('path'), cc = require('../../tools/cc.js');
var DIR = path.join(process.env.C_TESTSUITE || path.join(__dirname, '../../vendor/c-testsuite'), 'tests/single-exec');
var args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, only = args.filter(function (a) { return a !== '-v'; })[0] || '';
if (!fs.existsSync(DIR)) { console.log('c-testsuite: not downloaded (node tools/fetch-suites.js c), nothing checked'); process.exit(0); }
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-suite-'));      // some programs write files
var good = 0, all = 0, wrong = [], ms = 0;
fs.readdirSync(DIR).filter(function (f) { return /\.c$/.test(f) && f.indexOf(only) >= 0; }).sort().forEach(function (f) {
  var file = path.join(DIR, f), want = fs.readFileSync(file + '.expected', 'latin1').replace(/\r/g, ''), b = cc.build([cc.here(file)], { interp: false }), r = null, why = '';
  all++; ms += b.ms;
  if (!b.img) why = 'does not compile: ' + b.log.split('\n').slice(0, 3).join('\n    ');
  else {
    r = cc.run(b.img, { cwd: cc.here(tmp), limit: 20000, ram: 32 << 20, log: function (x) { r = r || {}; r.log = (r.log || '') + Buffer.from(x); } });
    if (r.error) why = r.error + '\n    at ' + r.trace.join('\n    at '); else if (r.code) why = 'code ' + r.code; else if (r.out !== want) why = 'other output: ' + JSON.stringify(r.out.slice(0, 200)) + '\n    instead of ' + JSON.stringify(want.slice(0, 200));
  }
  if (!why) good++; else { wrong.push(f); console.log(f + ': ' + why.slice(0, verbose ? 100000 : 400)); }
});
fs.rmSync(tmp, { recursive: true });
console.log('c-testsuite: ' + good + ' of ' + all + ' programs right (' + (ms / all).toFixed(0) + ' ms to compile one)');
process.exitCode = good === all ? 0 : 1;
