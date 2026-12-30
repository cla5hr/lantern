'use strict';
// WebAssembly in Flit, with Node's as the judge: the interface (wasm_api.txt), random modules in every way they can run, damaged ones,
// modules that never end or want too much. node tests/js/wasm.test.js [all]
var A = require('./wasm_text.js'), G = require('./wasm_rand.js'), W = require('./wasm_run.js'), R = require('./core_run.js');
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), t0 = Date.now(), all = process.argv[2] === 'all';
var bad = 0, words = [], seed = all ? 1 : Math.floor(Date.now() / 1000) % 1000000;
function report(what, l) { if (l.error) { bad++; console.log('FAILED ' + what + ': ' + l.error); } l.slice(0, 3).forEach(function (b) { console.log('FAILED ' + what + '\n' + W.show(b)); }); bad += l.length; }
function wat(t) { return t.replace(/wat`([\s\S]*?)`/g, function (m, x) { return 'new Uint8Array([' + Array.from(A.assemble(x)).join() + '])'; }); }

// the interface; what Node's test context can't do has its answer written down
var api = R.parts(wat(fs.readFileSync(path.join(__dirname, 'wasm_api.txt'), 'utf8')));
[['', {}], [' --collect', { collect: true }], [' --check', { check: true }]].slice(0, all ? 3 : 2).forEach(function (m) { var l = R.compare(api, m[1]); report('interface' + m[0], l); words.push(api.length - l.length + ' of ' + api.length + ' of the interface' + m[0]); });
var FIXED = [
  ['promises', wat("var b = wat`(module (func (export \"f\") (result i32) (i32.const 42)))`, n = wat`(module (import \"a\" \"f\" (func)))`, W = WebAssembly;" +
    "W.compile(b).then(function (m) { print(1, m instanceof W.Module); return W.instantiate(m); }).then(function (i) { print(2, i instanceof W.Instance, i.exports.f()); });" +
    "W.instantiate(b).then(function (r) { print(3, Object.keys(r).join(), r.instance.exports.f(), r.module instanceof W.Module); });" +
    "W.compile(new Uint8Array([1])).catch(function (e) { print(4, e.name); }); W.instantiate(n, {}).catch(function (e) { print(5, e.name); }); W.instantiate(n).catch(function (e) { print(6, e.name); }); W.compile(5).catch(function (e) { print(7, e.name); }); W.instantiate(n, 5).catch(function (e) { print(8, e.name); });" +
    "print('first', W.compile(b) instanceof Promise);"), 'first true\n7 TypeError\n8 TypeError\n1 true\n3 module,instance 42 true\n4 CompileError\n5 TypeError\n6 TypeError\n2 true 42\n'],
  ['streams', wat("var b = wat`(module (func (export \"f\") (result i32) (i32.const 42)))`, W = WebAssembly; function answer(ok, kind) { return { ok: ok, status: ok ? 200 : 404, headers: { get: function () { return kind; } }, arrayBuffer: function () { return Promise.resolve(b.buffer); } }; }" +
    "W.instantiateStreaming(Promise.resolve(answer(true, 'application/wasm'))).then(function (r) { print(1, r.instance.exports.f()); }); W.compileStreaming(answer(true, 'Application/WASM; x=1')).then(function (m) { print(2, m instanceof W.Module); });" +
    "W.compileStreaming(answer(true, 'text/html')).catch(function (e) { print(3, e.name); }); W.compileStreaming(answer(false, 'application/wasm')).catch(function (e) { print(4, e.name); }); W.compileStreaming(5).catch(function (e) { print(5, e.name); }); W.compileStreaming(Promise.reject('no')).catch(function (e) { print(6, e); });"), null, 6],
  ['buffers stay', 'var m = new WebAssembly.Memory({ initial: 1 }); try { structuredClone(m.buffer, { transfer: [m.buffer] }); print("?"); } catch (e) { print(e.name); } try { m.buffer.transfer(); print("?"); } catch (e) { print(e.name); } print(m.buffer.byteLength);', 'DataCloneError\nTypeError\n65536\n'],
  ['a DataView', wat('var b = wat`(module)`, c = new Uint8Array(20); c.set(b, 5); print(WebAssembly.validate(new DataView(c.buffer, 5, b.length)), WebAssembly.validate(new DataView(c.buffer)));'), 'true false\n']
];
var got = R.flit(FIXED.map(function (f) { return { name: f[0], src: f[1] }; })), fine = 0;
FIXED.forEach(function (f) { var g = got.get(f[0]) || '', ok = f[2] === null ? g.trim().split('\n').sort().join() === '1 42,2 true,3 TypeError,4 TypeError,5 TypeError,6 no' : g === f[2]; if (ok) fine++; else { bad++; console.log('FAILED ' + f[0] + '\n' + g + (got.error || '')); } });
words.push(fine + ' of ' + FIXED.length + ' promises and buffers');

// random modules: every result, trap, call, global and the whole memory
var MODES = [['interpreted', ['--wasm-slow'], 40], ['translated', ['--wasm-fast'], 100], ['translated as large ones', ['--wasm-far'], 30], ['both', [], 40], ['translated --check', ['--wasm-fast'], 6, { check: true }], ['both, collecting', ['--collect'], 6], ['without the fast processor', ['--wasm-fast'], 3, { interp: true }]];
MODES.forEach(function (m, k) {
  var parts = [], n = m[2] * (all ? 12 : 1), good = 0;
  for (var i = 0; i < n; i++) { var x = G.make(seed + k * 100000 + i, [60, 12, 150, 30][i % 4]); if (!WebAssembly.validate(x.bytes)) { bad++; console.log('FAILED the generator made something wrong: ' + (seed + k * 100000 + i)); continue; } parts.push({ name: 'module ' + (seed + k * 100000 + i), src: W.source(x) }); }
  for (i = 0; i < parts.length; i += 100) { var some = parts.slice(i, i + 100), l = W.compare(some, Object.assign({ flags: m[1] }, m[3])); report('random modules, ' + m[0], l); good += some.length - l.length; }
  words.push(good + ' of ' + n + ' random modules ' + m[0]);
});

// damaged ones: accepted here exactly if Node accepts them, or refused because they ask for what came later
exports.damage = function (bytes, r) {
  var b = Array.from(bytes), e = r(2) ? 1 : 1 + r(3);
  for (var q = 0; q < e; q++) {
    var at = r(5) ? 8 + r(b.length - 8) : r(b.length), l;
    switch (r(7)) {
      case 0: b[at] = r(256); break; case 1: b[at] ^= 1 << r(8); break; case 2: b.splice(at, 1 + r(3)); break; case 3: b.splice(at, 0, r(256)); break; case 4: b = b.slice(0, Math.max(at, 9)); break;
      case 5: b[at] = [0, 1, 0x7F, 0x80, 0xFF, 0x40, 0x70, 0x6F, 0x0B, 0x05, 0x7E, 0x7D, 0x7C][r(13)]; break;
      default: l = r(20); at = Math.min(at, b.length); b.splice.apply(b, [at, l].concat(b.slice(e = r(b.length), e + l))); e = 1;
    }
  }
  return new Uint8Array(b);
};
// a null of a type of the module's own (typed function references) is newer than Flit, not wrong: it says so
(function () {
  var hex = '0061736d0100000001040160000003020100' + '0a07010500d0001a0b', got = W.flit([{ name: 'n', src: 'var h = "' + hex + '", b = new Uint8Array(h.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); try { new WebAssembly.Module(b); print("taken"); } catch (e) { print(e.message); }' }]), said = got.error || got.get('n') || '';
  if (!/^this kind of reference is not known here/.test(said)) { bad++; console.log('FAILED a newer reference: ' + said); } else words.push('newer references are told apart');
})();
(function () {
  var list = [], n = all ? 24000 : 4000, i, k; for (i = 0; list.length < n; i++) { var m = G.make(seed + 900000 + i, 12).bytes, r = G.rng(seed + i); for (k = 0; k < 40; k++) list.push(exports.damage(m, r)); }
  var node = list.map(function (b) { return WebAssembly.validate(b); }), same = 0, later = 0, yes = 0;
  var got = W.flit([{ name: 'w', src: 'var L = [' + list.map(function (b) { return '"' + Buffer.from(b).toString('hex') + '"'; }).join(',\n') + '], Y = "' + node.map(function (x) { return x ? 1 : 0; }).join('') + '"; L.forEach(function (h, i) { var b = _bytes(h); if (WebAssembly.validate(b)) print("yes"); else if (Y[i] === "0") print("no"); else try { new WebAssembly.Module(b); } catch (e) { print(e.message); } });' }]);
  if (got.error) { bad++; console.log('FAILED damaged modules: ' + got.error); }
  var f = (got.get('w') || '').split('\n');
  list.forEach(function (b, i) { if (node[i]) yes++; if (node[i] === (f[i] === 'yes')) same++; else if (node[i] && /not known here/.test(f[i])) later++; else if (bad++ < 5) console.log('FAILED damaged module, Node ' + node[i] + ', Flit ' + f[i] + ': ' + Buffer.from(b).toString('hex').slice(0, 400)); });
  words.push(same + ' of ' + n + ' damaged modules judged alike (' + yes + ' of them right, ' + later + ' newer than Flit)');
})();

// without end, too deep, too much: stopped from outside like a loop in JavaScript, or an exception
var LOOP = '(module (memory 1) (table $t 1 externref) (func (export "a") (loop $l (br $l))) (func (export "b") (param i32) (loop $l (local.set 0 (i32.add (local.get 0) (i32.const 1))) (br_if $l (i32.const 1)))) (func $c (export "c") (call $d)) (func $d (loop $l (call $e) (br $l))) (func $e)' +
  ' (func (export "f") (loop $l (memory.fill (i32.const 0) (i32.const 1) (i32.const 65536)) (br $l))) (func (export "g") (loop $l (drop (memory.grow (i32.const 1))) (br $l))) (func (export "h") (loop $l (drop (table.grow $t (ref.null extern) (i32.const 1000))) (br $l))) (func (export "i") (memory.grow (i32.const 2000)) (drop) (loop $l (memory.copy (i32.const 0) (i32.const 1) (i32.const 100000000)) (br $l)))' +
  ' (func $r (export "r") (call $r)) (func $s (export "s") (param i32) (result i32) (if (result i32) (local.get 0) (then (i32.add (call $s (i32.sub (local.get 0) (i32.const 1))) (call $s (i32.sub (local.get 0) (i32.const 1))))) (else (i32.const 1)))))';
var ends = ['a', 'b', 'c', 'f', 'g', 'h', 'i', 'r', 's'].map(function (f) { return wat('new WebAssembly.Instance(new WebAssembly.Module(wat`' + LOOP + '`)).exports.' + f + '(' + (f === 's' ? 40 : '') + ')'); });
ends.push(wat('var m = new WebAssembly.Module(wat`(module (memory 1000))`), l = []; for (;;) l.push(new WebAssembly.Instance(m))'), wat('var m = new WebAssembly.Module(wat`(module (memory 1000))`); for (;;) new WebAssembly.Instance(m)'), wat('var b = wat`' + LOOP + '`, l = []; for (;;) l.push(new WebAssembly.Instance(new WebAssembly.Module(b)))'),
  wat('var b = wat`' + LOOP + '`; for (;;) { try { new WebAssembly.Instance(new WebAssembly.Module(b)).exports.r(); } catch (e) {} }'), wat('var x = new WebAssembly.Instance(new WebAssembly.Module(wat`(module (import "a" "f" (func $f)) (func (export "g") (loop $l (call $f) (br $l))))`), { a: { f: function () {} } }); x.exports.g()'),
  wat('var x = new WebAssembly.Instance(new WebAssembly.Module(wat`(module (table 1 externref) (func (export "g") (param externref) (result i32) (if (i32.gt_u (table.grow 0 (local.get 0) (i32.const 200000)) (i32.const 9000000)) (then (unreachable))) (i32.const 1)))`)); for (;;) { try { [3, 1, 2, 9, 5].sort(function () { return x.exports.g({}); }); } catch (e) { x = new WebAssembly.Instance(new WebAssembly.Module(wat`(module (table 1 externref) (func (export "g") (param externref) (result i32) (if (i32.gt_u (table.grow 0 (local.get 0) (i32.const 200000)) (i32.const 9000000)) (then (unreachable))) (i32.const 1)))`)); } }'),
  'var l = []; for (;;) l.push(new WebAssembly.Memory({ initial: 100 }).buffer)', 'for (;;) new WebAssembly.Table({ element: "externref", initial: 1000000 })', 'for (;;) WebAssembly.compile(new Uint8Array([0, 0x61, 0x73, 0x6D, 1, 0, 0, 0]))', 'new Uint8Array(new WebAssembly.Memory({ initial: 3000 }).buffer).toString()');
(function () {
  var img = require('../../toolchain/compile.js').compile('tests/js/core_stop.tlw'), file = 'build/tmp-core/wasm-ends-' + process.pid + '.txt', held = 0, tried = 0;
  fs.mkdirSync(path.join(ROOT, 'build/tmp-core'), { recursive: true }); fs.writeFileSync(path.join(ROOT, file), ends.join('\n') + '\n');
  for (var e = 0; e < ends.length; e++) {
    if (!all && e % 5 !== seed % 5) continue;
    var out = [], r = require('../../host/usermode.js').run(img, { root: ROOT, args: [file, '' + e, '' + (e + 1)], ram: 256 << 20, limit: 20000, out: function (b) { out.push(Buffer.from(b)); }, log: function (b) { out.push(Buffer.from(b)); } });
    var t = Buffer.concat(out).toString('utf8'); tried++;
    if (!r.error && /scripts 1 slow 0 broken 0/.test(t)) held++; else { bad++; console.log('FAILED to stop: ' + t.slice(0, 200) + ' … ' + t.slice(-200) + (r.error ? r.error + '\n' + r.trace.slice(0, 8).join('\n') : '')); }
  }
  fs.unlinkSync(path.join(ROOT, file)); words.push(held + ' of ' + tried + ' endless ones stopped');
})();
console.log('js wasm: ' + words.join(', ') + '; ' + bad + ' failures, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
process.exitCode = bad ? 1 : 0;
