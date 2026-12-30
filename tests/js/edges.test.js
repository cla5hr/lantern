'use strict';
// What happens when a script is left in the middle of a built-in function: because the memory is full (at every single allocation), because the
// host stops it, or because the stack is used up. In all cases the engine must live on and nothing may be half changed.
// node tests/js/edges.test.js [-v] [--seed N] [--check]: other random calls; with the memory checker, too, which takes some minutes.
var fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '../..'), C = require('../../toolchain/compile.js');
var verbose = process.argv.indexOf('-v') >= 0, check = process.argv.indexOf('--check') >= 0, t0 = Date.now(), bad = 0, words = [];
function text(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'); }
function put(s, a, b) { if (s.split(a).length !== 2) throw new Error('edges.test.js: this line is not in the source any more: ' + a); return s.replace(a, function () { return b; }); }

// The host, but with memory given out as the kernel does it: the first place that is large enough, and what comes back joins its neighbours
var host = (function () {
  var file = path.join(ROOT, 'host/usermode.js'), s = text('host/usermode.js'), m = new Module(file + '#joined', module);
  s = put(s, 'var f = freed.get(n), p;\n    if (f && f.length) { p = f.pop(); U8.fill(0, p - B, p - B + n); } else { if (heapAt + n > B + cpu.ram - 8192 && !join(n)) return 0; f = freed.get(n); if (f && f.length) { p = f.pop(); U8.fill(0, p - B, p - B + n); } else { p = heapAt; heapAt += n; } }',
    'var p = 0; if (!holes) holes = [[heapAt, B + cpu.ram - 8192]];\n    for (var q = 0; q < holes.length && !p; q++) if (holes[q][1] - holes[q][0] >= n) { p = holes[q][0]; holes[q][0] += n; }\n    if (!p) return 0; U8.fill(0, p - B, p - B + n);');
  s = put(s, 'if (!freed.has(n)) freed.set(n, []); freed.get(n).push(a);', 'holes.push([a, a + n]); holes = holes.filter(function (h) { return h[0] < h[1]; }).sort(function (x, y) { return x[0] - y[0]; }).reduce(function (l, h) { var e = l[l.length - 1]; if (e && e[1] === h[0]) e[1] = h[1]; else l.push(h); return l; }, []);');
  s = put(s, 'var tp = heapAt;', 'var holes = null, tp = heapAt;');
  m.filename = file; m.paths = module.paths; m._compile(s, file); return m.exports;
})();
function run(what, img, args, opts) {            // → the lines it prints. opts.any: the exit code may be 1, because of a promise that nobody listens to
  var out = [], t = Date.now(), r = host.run(img, Object.assign({ root: ROOT, args: args, limit: 170000, out: function (b) { out.push(Buffer.from(b)); }, log: function (b) { out.push(Buffer.from(b)); } }, opts));
  var lines = Buffer.concat(out).toString('utf8').trim().split('\n');
  if (r.error || r.code && !opts.any) { bad++; console.log('(' + what + ') ENDED THE PROGRAM after "' + lines.slice(-3).join(' / ').slice(0, 600) + '": ' + (r.error || 'code ' + r.code) + (r.trace || []).slice(0, 12).map(function (l) { return '\n    ' + l; }).join('')); }
  if (verbose) console.log(what + ' ' + (Date.now() - t) + ' ms\n  ' + lines.join('\n  '));
  return lines;
}
function script(name, files) { var f = 'build/tmp-core/edges-' + process.pid + '-' + name; fs.mkdirSync(path.join(ROOT, 'build/tmp-core'), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), files.map(function (n) { return text('tests/js/edges/' + n); }).join('')); made.push(f); return f; }
var made = [], names = Array.from(text('tests/js/edges/ops.js').matchAll(/^  (\w+): \(/gm)).map(function (m) { return m[1]; });
function clean(what, lines, want) { var ok = lines.filter(function (l) { return / \{\}$/.test(l); }).length; lines.forEach(function (l) { if (!/ \{\}$/.test(l)) { bad++; console.log('(' + what + ') ' + l.slice(0, 500)); } }); if (lines.length !== want) bad++; return ok; }

try {
  // the stack: from the end of a deep recursion upwards
  var plain = C.compile('bin/flit.tlw'), deep = script('deep.js', ['deep.js']), n = (text('tests/js/edges/deep.js').match(/\w+: \(\) =>/g) || []).length;
  words.push(clean('stack', run('stack', plain, [deep], {}), n) + ' of ' + n + ' operations at the end of the stack');

  // any function with anything
  var any = script('any.js', ['any.js']), first = process.argv.indexOf('--seed') > 0 ? +process.argv[process.argv.indexOf('--seed') + 1] : 1, calls = 0;
  [[12000, {}, []], [12000, {}, ['--jit']], [4000, {}, ['--collect']], [3000, { check: true }, []]].forEach(function (m, i) {
    var l = run('any function, seed ' + (first + i) + ' ' + m[2] + (m[1].check ? ' --check' : ''), plain, m[2].concat([any, '' + (first + i), '' + m[0]]), Object.assign({ any: true }, m[1])); calls += m[0];
    if (l.indexOf('done true') < 0) { bad++; console.log('(any function, seed ' + (first + i) + ') ' + l.slice(-3).join(' / ').slice(0, 500)); }
  });
  words.push(calls + ' calls of any function with anything');

  // memory: allocation number N fails, for N = 1, 2 … Between them the collector runs now and then and overwrites what it frees
  var x = {}, tool = text('flit/tool.tlw'), full = script('full.js', ['ops.js', 'full.js']);
  x['lib/heap.tlw'] = put(text('lib/heap.tlw'), 'fn rt_alloc(n: i32) -> *u8 {', 'var fail_n: i32; var fail_at: i32;\nfn rt_alloc(n: i32) -> *u8 {\n    if fail_at != 0 { fail_n++; if fail_n == fail_at && rt_full != null { fail_at = -1; rt_full(n); } }');
  x['flit/gc.tlw'] = put(text('flit/gc.tlw'), 'fn gc_alloc(kind: i32, bytes: i32) -> *Cell {    // zeroed except for the kind', 'var fail_gc: i32;\nfn gc_alloc(kind: i32, bytes: i32) -> *Cell {\n    if fail_at != 0 && !gc_dire { fail_n++; fail_gc++; if fail_gc % 61 == 0 && gc_off == 0 { gc_run(); } if fail_n == fail_at && gc_full != null { fail_at = -1; gc_full(); } }');
  tool = put(tool, 'fn _gc(vm: *Vm, this: Val, args: []Val) -> Val {', 'fn _fail_at(vm: *Vm, this: Val, args: []Val) -> Val { fail_n = 0; fail_at = as_int(arg(args, 0)); gc_wipe = true; return undef(); }\nfn _allocs(vm: *Vm, this: Val, args: []Val) -> Val { return js_int(fail_at == -1 ? -1 : fail_n); }\nfn _gc(vm: *Vm, this: Val, args: []Val) -> Val {');
  x['flit/tool.tlw'] = put(tool, 'method(vm, g, "gc", 0, _gc);', 'method(vm, g, "gc", 0, _gc); method(vm, g, "failAt", 1, _fail_at); method(vm, g, "allocs", 0, _allocs);');
  var failing = C.compile('bin/flit.tlw', { extra: x });
  words.push(clean('no memory', run('no memory', failing, [full], {}).filter(function (l) { return !/^(Uncaught|RangeError|    at) /.test(l); }), names.length) + ' of ' + names.length + ' operations without memory at every allocation');

  // the memory really full
  var hold = script('hold.js', ['hold.js']), got = ['things', 'map', 'set', 'symbols'].map(function (w) { return run('full: ' + w, plain, [hold, w], { ram: 64 << 20 }).join('; '); }).join('; '), want = 'tiny 4; small 4; buffer 4; map 4; object 4; text 4; regexp 4; code 4; long 4; weak 4; map true 1; set true true; symbols a77';
  if (got !== want) { bad++; console.log('(full memory) ' + got.slice(0, 600)); }
  words.push('13 kinds of things until the memory was full');

  // the host stops the script at question number N
  x = put(text('flit/vm.tlw'), '    vm.credit -= 1000 - vm.fuel;\n    vm.fuel = 1000; ', '    if stop_at != 0 { vm.fuel = 2; stop_n++; if stop_n == stop_at { stop_at = 0; vm.credit = 0; vm.stop = true; } else { return true; } }\n    vm.credit -= 1000 - vm.fuel;\n    vm.fuel = 1000; ') + '\nvar stop_at: i32; var stop_n: i32;\n';
  var stopping = C.compile('tests/js/edges/stop.tlw', { extra: { 'flit/vm.tlw': x } }), ops = script('ops.js', ['ops.js']), l = run('stopped', stopping, [ops].concat(names), {}), stops = 0;
  l.forEach(function (s) { var m = /^\w+ stopped (\d+)$/.exec(s); if (m) stops += +m[1]; else { bad++; console.log('(stopped) ' + s); } });
  words.push(stops + ' times stopped by the host');
  if (check) { run('no memory --check', failing, [full], { check: true, limit: 900000 }); run('stopped --check', stopping, [ops].concat(names), { check: true, limit: 900000 }); words.push('the last two with --check'); }
} finally { made.forEach(function (f) { fs.unlinkSync(path.join(ROOT, f)); }); }
console.log('js edges: ' + words.join(', ') + '; ' + bad + ' failures, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
process.exit(bad ? 1 : 0);
