'use strict';
// The public HTML tests: page trees (web-platform-tests, html/syntax/parsing/resources) and tokens (html5lib-tests).
// node tests/suites/html.js [-v] [FILE-PART]   -v shows every difference. Suites: see tools/fetch-suites.js.
// Not counted: the suites' expectations about parse errors (Moth doesn't report them).
var fs = require('fs'), path = require('path'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var ROOT = path.join(__dirname, '../..'), TREES = path.join(ROOT, 'vendor/wpt/html/syntax/parsing/resources'), TOKENS = path.join(ROOT, 'vendor/html5lib-tests/tokenizer');
var args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, only = args.filter(function (a) { return a !== '-v'; })[0] || '';
if (!fs.existsSync(TREES) || !fs.existsSync(TOKENS)) { console.log('html suites: not downloaded (node tools/fetch-suites.js all), nothing checked'); process.exit(0); }
function byName(a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }       // the suite's format has no order
var jobs = [], left = { 'needs a running script': 0, 'lone surrogates': 0 };

// ---- trees: a case without #script-on/#script-off must give the same tree either way
fs.readdirSync(TREES).filter(function (f) { return /\.dat$/.test(f) && f.indexOf(only) >= 0; }).forEach(function (f) {
  var lines = fs.readFileSync(path.join(TREES, f), 'utf8').split('\n'), c = null, sec = null, n = 0;
  function done() {
    if (!c) return; var t = c['#document']; if (!t) throw new Error(f + ': case without a tree');
    while (t.length && t[t.length - 1] === '') t.pop();
    if (/^scripted_/.test(f)) { left['needs a running script']++; return; }
    jobs.push({ suite: 'trees', name: f + ':' + c.line, kind: 'T', modes: c['#script-on'] ? [1] : c['#script-off'] ? [0] : [0, 1], extra: (c['#document-fragment'] || [''])[0], text: c['#data'].join('\n'), want: t.join('\n') });
  }
  lines.forEach(function (l, i) {
    if (l === '#data' && (sec === null || sec === '#document' || sec === '#description')) { done(); c = { line: i + 1 }; sec = l; c[l] = []; }
    else if (l === '#description' && c) { sec = l; c[l] = []; }
    else if (/^#(errors|new-errors|document-fragment|script-on|script-off|document)$/.test(l) && sec !== '#document') { sec = l; c[l] = []; }
    else if (c) c[sec].push(l);
  });
  done();
});
// ---- tokens
var STATES = { 'Data state': 0, 'RCDATA state': 1, 'RAWTEXT state': 2, 'Script data state': 3, 'PLAINTEXT state': 4, 'CDATA section state': 5 };
fs.readdirSync(TOKENS).filter(function (f) { return /\.test$/.test(f) && f !== 'xmlViolation.test' && f.indexOf(only) >= 0; }).forEach(function (f) {
  JSON.parse(fs.readFileSync(path.join(TOKENS, f), 'utf8')).tests.forEach(function (t, i) {
    function un(s) { return t.doubleEscaped && typeof s === 'string' ? s.replace(/\\u([0-9a-fA-F]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }) : s; }
    var text = un(t.input), want = [];
    if (/[\ud800-\udbff](?![\udc00-\udfff])|(?:^|[^\ud800-\udbff])[\udc00-\udfff]/.test(text)) { left['lone surrogates']++; return; }
    t.output.forEach(function (o) {
      if (o[0] === 'Character' && want.length && want[want.length - 1][0] === 'Character') { want[want.length - 1][1] += un(o[1]); return; }
      want.push(o[0] === 'StartTag' ? [o[0], un(o[1]), Object.keys(o[2]).map(function (k) { return [un(k), un(o[2][k])]; }).sort(byName)].concat(o[3] ? [true] : []) : o.map(un));
    });
    (t.initialStates || ['Data state']).forEach(function (s) {
      if (!(s in STATES)) throw new Error('unknown state ' + s);
      jobs.push({ suite: 'tokens', name: f + ' #' + (i + 1) + ' ' + t.description + ' (' + s + ')', kind: 'K', modes: [STATES[s]], extra: t.lastStartTag || '', text: text, want: JSON.stringify(want) });
    });
  });
});

var runs = []; jobs.forEach(function (j, k) { j.got = []; j.modes.forEach(function (m) { runs.push({ job: j, mode: m }); }); });
// the tokenizer is private to its file: a door for the test, only in memory
var door = { 'moth/html.tlw': fs.readFileSync(path.join(ROOT, 'moth/html.tlw'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'html_tokens.part'), 'utf8') };
var img = C.compile('tests/suites/html_driver.tlw', { extra: door }), dir = 'build/suites', from = 0, broken = [], t0 = Date.now();
fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
while (from < runs.length) {                     // again after a case that stops the program
  var file = dir + '/html-' + process.pid + '.txt';
  fs.writeFileSync(path.join(ROOT, file), Buffer.concat([].concat.apply([], runs.slice(from).map(function (r, i) { var a = Buffer.from(r.job.extra), b = Buffer.from(r.job.text); return [Buffer.from(r.job.kind + ' ' + (from + i) + ' ' + r.mode + ' ' + a.length + ' ' + b.length + '\n'), a, b, Buffer.from('\n')]; }))));
  var r = U.run(img, { args: ['/' + file], root: ROOT, limit: 60000 }), out = Buffer.from(r.out, 'latin1'), at = 0, last = from - 1;
  while (at < out.length) {
    var e = out.indexOf(10, at), h = out.toString('latin1', at, e).split(' '); at = e + 1;
    if (h[0] !== '==') break; last = +h[1]; if (h[2] === 'begin') continue;
    runs[last].got = out.toString('utf8', at, at + +h[2]); at += +h[2] + 1;
  }
  fs.unlinkSync(path.join(ROOT, file));
  if (!r.error) break;
  broken.push(runs[last].job.name + ': ' + r.error + ' ' + r.trace.slice(0, 3).join(' < ')); runs[last].got = 'STOPPED: ' + r.error; from = last + 1;
}
runs.forEach(function (r) {
  var got = r.got; if (got === undefined) got = '(did not run)';
  if (r.job.kind === 'K' && got[0] === '[') { var l = []; JSON.parse(got).forEach(function (o) { if (o[0] === 'StartTag') o[2].sort(byName); if (o[0] === 'Character' && l.length && l[l.length - 1][0] === 'Character') l[l.length - 1][1] += o[1]; else l.push(o); }); got = JSON.stringify(l); }
  else got = got.replace(/\n+$/, '');
  if (got !== r.job.want) { r.job.bad = (r.job.modes.length > 1 ? 'scripting ' + (r.mode ? 'on' : 'off') + ' ' : '') + '\n  want ' + r.job.want + '\n  got  ' + got; }
});
var by = {}, wrong = jobs.filter(function (j) { by[j.suite] = by[j.suite] || [0, 0]; by[j.suite][j.bad ? 1 : 0]++; return j.bad; });
broken.forEach(function (b) { console.log('STOPPED ' + b); });
wrong.slice(0, verbose ? 1e9 : 5).forEach(function (j) { console.log('FAIL ' + j.name + ' ' + JSON.stringify(j.text).slice(0, 300) + ' ' + j.bad.replace(/\n(?!  want|  got)/g, '\n       ')); });
console.log(Object.keys(by).map(function (s) { return s + ': ' + by[s][0] + ' of ' + (by[s][0] + by[s][1]) + ' passed'; }).join('; ') + '; not run: ' + Object.keys(left).filter(function (k) { return left[k]; }).map(function (k) { return left[k] + ' (' + k + ')'; }).join(', ') + '; ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
process.exit(broken.length ? 1 : 0);
