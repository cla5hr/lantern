'use strict';
// What spec/, the tutorial and the built-in internet say about this computer, held against the computer: instructions, system calls, the
// rules of the language, names of functions and files, numbers in the Almanac, keys, sites, pages in a narrow window.
//   node tests/docs/truth.test.js [-v]
var fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm'), ROOT = path.join(__dirname, '../..'), good = 0, bad = 0, verbose = process.argv.indexOf('-v') >= 0;
process.chdir(ROOT);
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), isa = require('../../host/isa.js');
function check(name, ok, note) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || note === undefined ? '' : ': ' + String(note).slice(0, 400))); }
function read(f) { return fs.readFileSync(f, 'utf8').replace(/\r/g, ''); }
function all(dir, re) { var out = []; fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) { var p = dir + '/' + e.name; if (e.isDirectory()) out = out.concat(all(p, re)); else if (re.test(e.name)) out.push(p); }); return out; }
function same(name, a, b) { check(name, a.join() === b.join(), 'only in the first: ' + a.filter(function (x) { return b.indexOf(x) < 0; }).join(' ') + ' | only in the second: ' + b.filter(function (x) { return a.indexOf(x) < 0; }).join(' ')); }

// ---- the processor ----
var cpu = read('spec/cpu.md'), said = [];
cpu.split('\n').forEach(function (l) { // | 01–03 | `add/sub/mul a,b,c` | or | 04,05 | …
  var m = /^\| ([0-9A-F]{2})(?:([–,])([0-9A-F]{2}))? \| `([a-z0-9\/]+)/.exec(l); if (!m) return;
  var first = parseInt(m[1], 16), last = m[3] ? parseInt(m[3], 16) : first, names = m[4].split('/'); check('instructions in "' + l.slice(0, 40) + '"', names.length === last - first + 1);
  names.forEach(function (n, i) { said.push((first + i).toString(16) + ' ' + n); });
});
same('the table of instructions', said, isa.byOp.map(function (e, i) { return e && i.toString(16) + ' ' + e.name; }).filter(Boolean));

// ---- the system ----
var os = read('spec/os.md'), kernel = read('os/kernel.tlw'), calls = [], arms = [], from = kernel.indexOf('match n {'), arm = /^        (\d+(?:, \d+)*) => /gm, m;
os.slice(os.indexOf('## 3.')).split('\n').forEach(function (l) { var a = /^\| (\d+) \| `(\w+)\((.*)$/.exec(l), re = / (\d+) `\w+\(/g, b; if (!a) return; calls.push(+a[1]); while ((b = re.exec(a[3]))) calls.push(+b[1]); });
arm.lastIndex = from; while ((m = arm.exec(kernel)) && m.index < kernel.indexOf('unknown call', from)) m[1].split(', ').forEach(function (n) { arms.push(+n); });
function up(a, b) { return a - b; } same('the list of system calls', calls.sort(up), arms.sort(up));
var types = read('lib/sys_types.tlw'), kinds = /enum Ev \{ ([^}]*) \}/.exec(types)[1].trim().split(', '), at = 0;
kinds.forEach(function (k) { var v = k.split(' = '); at = v[1] ? +v[1] : at + 1; var i = at - 1, n = v[0].replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase(); check('event ' + n, new RegExp('\\b' + (i + 1) + '\\s+' + n + '\\b').test(os.replace(/\n/g, ' '))); });

// ---- the language ----
var dir = 'build/tmp-truth' + process.pid; fs.mkdirSync(dir, { recursive: true });
function compile(text) { fs.writeFileSync(dir + '/x.tlw', text); try { return { img: C.compile(dir + '/x.tlw') }; } catch (e) { return { why: e.message }; } }
var language = read('spec/language.md'), taste = compile(language.slice(language.indexOf('```') + 4, language.indexOf('```', language.indexOf('```') + 3))), r = taste.img ? U.run(taste.img, { limit: 5000, check: true }) : { out: taste.why };
check('the first example of language.md', r.out === 'best: lamp of 2\n', r.out);
r = U.run(C.compile('tests/docs/language.tlw'), { limit: 10000, check: true }); check('the rules of language.md', !r.error && !/WRONG/.test(r.out) && /done\n$/.test(r.out), r.error || r.out);
var M = 'fn main(args: []str) -> i32 { ';
[['let is not assigned again', M + 'let x = 5; x = 6; return 0; }', /cannot be assigned/], ['i of a range is read only', M + 'for i in 0..3 { i = 1; } return 0; }', /cannot be assigned/],
  ['i32 < u32', M + 'let a: i32 = 1; let b: u32 = 2; return a < b ? 1 : 0; }', /cast one side/], ['i32 / u32', M + 'let a: i32 = 1; let b: u32 = 2; return (a / b) as i32; }', /cast one side/],
  ['f64 to i32 without as', M + 'let a: i32 = 1.5; return a; }', /expected i32/], ['pointer to pointer without as', M + 'var x: i32; let a: *u8 = &x; return 0; }', /expected \*u8/], ['number to bool', M + 'let a = 2 as bool; return 0; }', /expected bool/],
  ['1 < x < 5', M + 'let x = 3; return 1 < x < 5 ? 1 : 0; }', /chained/], ['a function without a result', 'fn f(x: i32) -> i32 { if x > 0 { return 1; } }\n' + M + 'return f(1); }', /without returning/],
  ['== on structs', 'struct P { a: i32 }\n' + M + 'let a = P { a: 1 }; return a == a ? 1 : 0; }', /cannot compare/], ['== on slices', M + 'return args == args ? 1 : 0; }', /cannot compare/],
  ['a constant index', M + 'let a: [3]i32 = [1, 2, 3]; return a[3]; }', /outside/], ['braces', M + 'if true return 1; return 0; }', /expected '\{'/], ['closures', M + 'let f = fn(x: i32) -> i32 { return x; }; return 0; }', /expected an expression/],
  ['a private name', M + 'return _class(3); }', /unknown function/], ['a reserved word', M + 'let type = 1; return 0; }', /expected a name/], ['a number of a system call that is not constant', M + 'return sys(args.len); }', /must be constant/]
].forEach(function (c) { r = compile('import "lib/std.tlw";\n' + c[1]); check('refused: ' + c[0], !r.img && c[2].test(r.why), r.why || 'it compiles'); });
fs.rmSync(dir, { recursive: true, force: true });

// ---- names of functions and files ----
var defs = Object.create(null), where = Object.create(null);
['lib', 'flit', 'moth', 'apps/moth'].forEach(function (d) { all(d, /\.tlw$/).forEach(function (f) { var re = /^\s*(?:asm )?fn (\w+)/gm, x, t = read(f); while ((x = re.exec(t))) { defs[x[1]] = true; (where[f] = where[f] || {})[x[1]] = true; } }); });
language.slice(language.indexOf('## The libraries')).split('\n').forEach(function (l) { // | `core.tlw` | text: `str_eq str_cmp`; `Vec<T>` (`push …`)
  var f = /^\| `(\w+\.tlw)` \|(.*)/.exec(l); if (!f) return; var own = where['lib/' + f[1]]; check('lib/' + f[1], fs.existsSync('lib/' + f[1]));
  f[2].split('`').forEach(function (t, i) { if (i % 2 && /^[a-z_0-9 ]+$/.test(t)) t.split(' ').forEach(function (n) { if (n !== 'len') check(n + ' in lib/' + f[1], own && own[n]); }); });
});
var OTHER = { fn: 1, read: 1, now: 1, gc: 1, print: 1 };
['spec/flit.md', 'spec/web.md'].forEach(function (d) { var re = /`([^`]*)`/g, x; while ((x = re.exec(read(d)))) (x[1].match(/\b[a-z]\w*(?=\()/g) || []).forEach(function (n) { if (!OTHER[n]) check(n + '() of ' + d, defs[n]); }); });
all('spec', /\.md$/).concat('README.md', 'docs/GUIDE.md').forEach(function (d) {
  (read(d).match(/`(?:flit|moth|lib|apps|bin|tests|host|tools|os|relay|toolchain|spec|share)\/[\w.\/]*`/g) || []).forEach(function (f) { f = f.slice(1, -1); check(f + ' of ' + d, /NAME|FILE/.test(f) || fs.existsSync(f)); });
  (read(d).match(/\bnode [a-z]+\/[\w\/.-]+\.js/g) || []).forEach(function (f) { check(f + ' of ' + d, fs.existsSync(f.slice(5))); });
});
var tutorial = read('share/tallow/tutorial.txt'), ui = where['lib/ui.tlw'];
(/controls \(([a-z, \n]*)\) are/.exec(tutorial) || ['', 'none'])[1].split(/,\s*/).forEach(function (n) { check('the control ' + n + ' of the tutorial', ui[n] || ui[n.replace(/s$/, '')] || n === 'menus' && /fn \w*menu/.test(read('lib/ui.tlw'))); });
(tutorial.match(/^  (\w+\.tlw)  /gm) || []).forEach(function (f) { check('example ' + f.trim(), fs.existsSync('share/tallow/examples/' + f.trim())); });

// ---- the built-in internet ----
function page(p) { return read('web/' + p).replace(/\s+/g, ' '); }
var sites = fs.readdirSync('web'), front = page('wickfinder.example/index.html'), list = page('wickfinder.example/directory.html'), NUMBER = { 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen' };
sites.forEach(function (s) { check(s + ' in the directory', list.indexOf('href="http://' + s + '/"') > 0); if (s !== 'wickfinder.example') check(s + ' on the front page of Wickfinder', front.indexOf('href="http://' + s + '/"') > 0); });
check('the number of sites', list.indexOf('there are ' + NUMBER[sites.length] + ' of them') > 0 && page('almanac.example/network.html').toLowerCase().indexOf(NUMBER[sites.length] + ' computers') > 0);
var articles = fs.readdirSync('web/almanac.example').filter(function (f) { return /^[a-z]\w*\.html$/.test(f) && f !== 'index.html'; }), menu = page('almanac.example/_top.html');
check('the number of articles', page('almanac.example/index.html').toLowerCase().indexOf(NUMBER[articles.length] + ' articles') > 0, articles.length); articles.forEach(function (f) { check('article ' + f + ' in the menu', menu.indexOf('"/' + f + '"') > 0); });
function inWords(n) { if (n > 99) return 'a hundred' + (n > 100 ? ' and ' + inWords(n - 100) : ''); if (n < 20) return ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'][n]; return ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'][n / 10 | 0] + (n % 10 ? '-' + ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n % 10] : ''); }
check('the number of system calls in the Almanac', page('almanac.example/hearth.html').indexOf('has ' + inWords(calls.length) + ' entries') > 0, inWords(calls.length));
check('the sizes of crumbs in the Almanac', page('almanac.example/memory.html').indexOf('forty-eight sizes') > 0 === /_bins: \[48\]/.test(read('lib/heap.tlw')));
check('more than 120 instructions', isa.byOp.filter(Boolean).length > 120);
var lines = 0; ['apps', 'bin', 'flit', 'lib', 'moth', 'os', 'tlw', 'cc', 'py'].forEach(function (d) { all(d, /\.tlw$/).forEach(function (f) { lines += read(f).split('\n').length; }); }); check('more than a hundred thousand lines', lines > 100000 && lines < 140000, lines);
var sentences = JSON.parse(read('web/longtable.example/_first.json')).rules.reduce(function (n, x) { return n + x[2].length; }, 0); check('about two dozen sentences', page('longtable.example/house.html').indexOf('two dozen') > 0 === (sentences > 20 && sentences < 29), sentences);
if (fs.existsSync('build/lantern.html')) { var size = fs.statSync('build/lantern.html').size; check('about eleven and a half million letters', size > 11.2e6 && size < 11.9e6 && page('lantern.example/switch-on.html').indexOf('about eleven and a half million letters') > 0, size); }
// The keys for tabs: the browser around Lantern closes the whole computer with Ctrl+W.
var keys = page('almanac.example/moth.html'); check('no Ctrl+W, T, N, Tab in the table of keys', !/<kbd>Ctrl\+([WTN]|Tab|Page Down)</.test(keys)); ['T', 'W', 'N'].forEach(function (k) { check('Alt+' + k, keys.indexOf('<kbd>Alt+' + k + '<') > 0 && read('apps/moth/main.tlw').indexOf('Alt+' + k) > 0); });
// The night bus at its own time of day.
var bus = /<script[^>]*>([^]*?)<\/script>/.exec(read('web/lodgings.example/~nightbus/index.html'))[1];
[[0, 19, '1 min'], [0, 20, 'NOW'], [0, 21, '23 h 59 min'], [23, 50, '30 min'], [12, 0, '12 h 20 min']].forEach(function (t) {
  var e = {}; vm.runInNewContext(bus, { document: { getElementById: function () { return e; } }, setInterval: function () { }, Math: Math, Date: function () { this.getHours = function () { return t[0]; }; this.getMinutes = function () { return t[1]; }; } });
  check('the bus at ' + t[0] + ':' + t[1], e.innerHTML.indexOf(t[2]) > 0 && (t[2] !== '1 min' || /in 1 min/.test(e.innerHTML)), e.innerHTML);
});
// Pages in a narrow window: nothing to scroll sideways.
var narrow = ['wickfinder.example/', 'oddlamp.example/', 'oddlamp.example/about.html', 'mossandladle.example/', 'mossandladle.example/calendar.html', 'longtable.example/', 'commonbook.example/', 'duskcourier.example/', 'almanac.example/wick.html', 'insideout.example/', 'lantern.example/'];
r = cp.spawnSync(process.execPath, [].concat.apply(['tools/tlw.js', 'run', '--limit', '50000', 'tests/web/page_run.tlw', 'size 540,700'], narrow.map(function (u) { return ['open http://' + u, 'page']; })), { encoding: 'utf8' });
var widths = (r.stdout.match(/^page \d+/gm) || []); check('all narrow pages open', widths.length === narrow.length, r.stdout + r.stderr); widths.forEach(function (w, i) { check(narrow[i] + ' fits into 540 pixels', w === 'page 540', w); });
// The runner of the tests: a word that fits no test is a mistake, not a success.
r = cp.spawnSync(process.execPath, ['tests/run.js', 'no such test'], { encoding: 'utf8' }); check('a wrong word for tests/run.js', r.status === 1 && /^No test has/.test(r.stdout), r.stdout);

// Part 1 of the tutorial, by hand on the machine: the editor, Ctrl+S, F5, and what it says about the terminal.
var step = /in a terminal you would write\n\n((?:  .*\n)+)/.exec(tutorial), hello = /    import[^]*?\n    }\n/.exec(tutorial)[0].replace(/^ {4}/gm, '');
require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) check('the machine is built', false, err.message);
  else {
    var h = new (require('../../host/headless.js').Headless)(img, { log: null });
    // The machine's clock includes real time: let it finish, let time pass, let it finish what came of that.
    var settle = function () { var end = Date.now() + 40000; while (h.m.run(20) === 0 && h.m.on && Date.now() < end) { } }, wait = function (ms) { settle(); h.wait(ms); settle(); };
    var type = function (t) { h.type(t); wait(500); }, key = function (k, m) { h.key(k, m); wait(500); };
    wait(2500); h.click(772, 108); wait(300); h.double(58, 320); wait(1500); type('editor\n'); wait(1000);      // away with the welcome, a terminal, the editor
    type(hello); key('s', 2); type('hello.tlw\n'); key('F5'); wait(3000); key('F4', 4);
    type('clear; ' + step[1].trim().replace(/\s*\n\s*/g, '; ') + '\n'); wait(3000);
    h.down(188, 134); for (var i = 1; i < 5; i++) h.move(188 + i * 180, 134 + i * 125, 1); h.up(915, 640); wait(200); h.clip = null; key('c', 2);
    check('the first program of the tutorial, from the editor to the terminal', /^Hello!$/m.test(h.clip || ''), h.clip);
  }
  console.log('documents and pages: ' + good + ' statements hold, ' + bad + ' do not'); process.exitCode = bad ? 1 : 0;
});
