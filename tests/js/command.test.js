'use strict';
// bin/flit.tlw as a command: scripts, files, modules, switches, and the prompt with keys typed into it. The cases and what they
// have to print are in tests/js/lib/command.txt.   node tests/js/command.test.js [--check] [--write]
// A case is "=== name | arguments", then what is typed (<stay>: without the last Enter), then "---" and the output. For the prompt this is the
// separate screen (24 rows of 80) as it was when it ended, a line "[row,column]" for the cursor, "---" and what the normal one shows.
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), DIR = path.join(ROOT, 'build/js-command'), U = require('../../host/usermode.js');
var FILE = path.join(__dirname, 'lib/command.txt'), check = process.argv.indexOf('--check') > 0, write = process.argv.indexOf('--write') > 0;
var img = require('../../toolchain/compile.js').compile('bin/flit.tlw'), good = 0, bad = 0;
var KEYS = { up: '\x1b[A', down: '\x1b[B', right: '\x1b[C', left: '\x1b[D', home: '\x1b[H', end: '\x1b[F', del: '\x1b[3~', pgup: '\x1b[5~', pgdn: '\x1b[6~', esc: '\x1b', tab: '\t', bs: '\b' };
function run(args, input) {
  var out = [], r = U.run(img, { args: args, root: DIR, limit: 60000, check: check, stdin: input, out: function (x) { out.push(Buffer.from(x)); }, log: function () { } });
  return Buffer.concat(out).toString('utf8') + (r.error ? 'BROKE: ' + r.error + ' < ' + r.trace.slice(0, 5).join(' < ') + '\n' : r.code ? '(exit code ' + r.code + ')\n' : '');
}
function keys(t) { return t.replace(/<stay>\n$/, '').replace(/<(\w+)>/g, function (m, k) { return KEYS[k] || (/^c[a-z]$/.test(k) ? String.fromCharCode(k.charCodeAt(1) & 31) : m); }).replace(/\n/g, '\r'); }
function screens(t) {                             // a small terminal
  var scr = null, main = '', left = '', x = 0, y = 0, cx = 0, cy = 0, wrong = [], i, m, n;
  for (i = 0; i < t.length; i++) {
    m = /^\x1b\[(\??)([\d;]*)([A-Za-z])/.exec(t.slice(i, i + 20));
    if (m) {
      i += m[0].length - 1; n = m[2].split(';').map(Number);
      if (m[1] && n[0] === 1 && m[3] === 'h') { scr = Array.from({ length: 24 }, function () { return Array(80).fill(' '); }); x = y = 0; }
      else if (m[1] && n[0] === 1) { left = scr.map(function (r) { return r.join('').trimEnd(); }).join('\n').trimEnd() + '\n[' + cy + ',' + cx + ']\n'; scr = null; }
      else if (m[1]) { if (m[3] === 'h') { cx = x; cy = y; } }
      else if (scr && m[3] === 'H') { y = (n[0] || 1) - 1; x = (n[1] || 1) - 1; }
      else if (scr && m[3] === 'J') scr.forEach(function (r) { r.fill(' '); });
      else if (scr && m[3] === 'K') scr[y].fill(' ', n[0] === 2 ? 0 : x);
      else if (m[3] !== 'm') wrong.push('unknown code ' + JSON.stringify(m[0]));
    }
    else if (!scr) main += t[i];
    else if (t[i] < ' ') { if (t[i] === '\x1b') while (t[i] !== '\x07') i++; else wrong.push('control character ' + t.charCodeAt(i)); }
    else if (x >= 80) wrong.push('row ' + y + ' is too long');
    else scr[y][x++] = t[i];
  }
  return left + wrong.map(function (w) { return w + '\n'; }).join('') + '---\n' + main;
}
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR + '/home', { recursive: true });
var text = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n'), made = text.slice(0, text.search(/^=== /m));
text.split(/^=== /m).slice(1).forEach(function (t) {
  var head = t.slice(0, t.indexOf('\n')).split(' | '), body = t.slice(t.indexOf('\n') + 1), cut = ('\n' + body).indexOf('\n---\n'), input = cut < 0 ? body : body.slice(0, cut), want = cut < 0 ? '' : body.slice(cut + 4), got;
  if (head[1] === 'file') { fs.writeFileSync(path.join(DIR, head[0]), input); made += '=== ' + t; return; }
  if (head[1] === 'prompt') got = screens(run(['--prompt'], keys(input))); else got = run((head[1] || '-').split(' '), input);
  made += '=== ' + head.join(' | ') + '\n' + input + '---\n' + got;
  if (got === want) { good++; return; }
  bad++; if (write) return;
  console.log('FAIL ' + head[0]); var g = got.split('\n'), w = want.split('\n');
  for (var i = 0, n = 0; i < Math.max(g.length, w.length) && n < 5; i++) if (g[i] !== w[i]) { n++; console.log('  line ' + (i + 1) + ': ' + JSON.stringify(g[i]) + ' should be ' + JSON.stringify(w[i])); }
});
if (write) fs.writeFileSync(FILE, made);
console.log('command: ' + good + ' of ' + (good + bad) + ' cases print what they should' + (check ? ' --check' : ''));
process.exitCode = bad ? 1 : 0;
