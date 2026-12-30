'use strict';
// How fast is WebAssembly in Flit? The same work in JavaScript next to it, and a check that both get the same result.
// node tests/js/wasm_speed.js [--slow]     (a tool, not a test: tests/run.js only runs *.test.js)
var A = require('./wasm_text.js'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
var WAT = `(module (memory (export "mem") 64)
 (func $fib (export "fib") (param $n i32) (result i32)
  (if (result i32) (i32.lt_s (local.get $n) (i32.const 2)) (then (local.get $n)) (else (i32.add (call $fib (i32.sub (local.get $n) (i32.const 1))) (call $fib (i32.sub (local.get $n) (i32.const 2)))))))
 (func (export "sieve") (param $n i32) (result i32) (local $i i32) (local $k i32) (local $count i32)
  (memory.fill (i32.const 0) (i32.const 1) (local.get $n))
  (local.set $i (i32.const 2))
  (loop $next
   (if (i32.load8_u (local.get $i)) (then
    (local.set $count (i32.add (local.get $count) (i32.const 1)))
    (local.set $k (i32.shl (local.get $i) (i32.const 1)))
    (block $out (br_if $out (i32.ge_s (local.get $k) (local.get $n)))
     (loop $strike (i32.store8 (local.get $k) (i32.const 0)) (local.set $k (i32.add (local.get $k) (local.get $i))) (br_if $strike (i32.lt_s (local.get $k) (local.get $n)))))))
   (local.set $i (i32.add (local.get $i) (i32.const 1)))
   (br_if $next (i32.lt_s (local.get $i) (local.get $n))))
  (local.get $count))
 (func (export "matrix") (param $n i32) (result f64) (local $i i32) (local $j i32) (local $k i32) (local $s f64) (local $row i32) (local $a i32) (local $b i32)
  (local $size i32) (local.set $row (i32.shl (local.get $n) (i32.const 3))) (local.set $size (i32.mul (local.get $row) (local.get $n)))
  (loop $f (f64.store (i32.shl (local.get $i) (i32.const 3)) (f64.convert_i32_s (i32.and (i32.mul (local.get $i) (i32.const 7)) (i32.const 63))))
   (br_if $f (i32.lt_s (local.tee $i (i32.add (local.get $i) (i32.const 1))) (i32.shl (i32.mul (local.get $n) (local.get $n)) (i32.const 1)))))
  (local.set $i (i32.const 0))
  (loop $li (local.set $j (i32.const 0))
   (loop $lj (local.set $k (i32.const 0)) (local.set $s (f64.const 0)) (local.set $a (i32.mul (local.get $i) (local.get $row))) (local.set $b (i32.add (local.get $size) (i32.shl (local.get $j) (i32.const 3))))
    (loop $lk (local.set $s (f64.add (local.get $s) (f64.mul (f64.load (local.get $a)) (f64.load (local.get $b)))))
     (local.set $a (i32.add (local.get $a) (i32.const 8))) (local.set $b (i32.add (local.get $b) (local.get $row)))
     (br_if $lk (i32.lt_s (local.tee $k (i32.add (local.get $k) (i32.const 1))) (local.get $n))))
    (f64.store (i32.add (i32.shl (local.get $size) (i32.const 1)) (i32.add (i32.mul (local.get $i) (local.get $row)) (i32.shl (local.get $j) (i32.const 3)))) (local.get $s))
    (br_if $lj (i32.lt_s (local.tee $j (i32.add (local.get $j) (i32.const 1))) (local.get $n))))
   (br_if $li (i32.lt_s (local.tee $i (i32.add (local.get $i) (i32.const 1))) (local.get $n))))
  (f64.load (i32.sub (i32.mul (local.get $size) (i32.const 3)) (i32.const 8))))
 (func (export "mandel") (param $w i32) (param $h i32) (param $most i32) (result i32) (local $x i32) (local $y i32) (local $n i32) (local $sum i32) (local $a f64) (local $b f64) (local $c f64) (local $d f64) (local $aa f64) (local $bb f64)
  (loop $ly (local.set $x (i32.const 0)) (local.set $d (f64.sub (f64.div (f64.mul (f64.convert_i32_s (local.get $y)) (f64.const 2)) (f64.convert_i32_s (local.get $h))) (f64.const 1)))
   (loop $lx (local.set $c (f64.sub (f64.div (f64.mul (f64.convert_i32_s (local.get $x)) (f64.const 3)) (f64.convert_i32_s (local.get $w))) (f64.const 2)))
    (local.set $a (f64.const 0)) (local.set $b (f64.const 0)) (local.set $aa (f64.const 0)) (local.set $bb (f64.const 0)) (local.set $n (i32.const 0))
    (block $out (loop $l (br_if $out (i32.ge_s (local.get $n) (local.get $most))) (br_if $out (f64.gt (f64.add (local.get $aa) (local.get $bb)) (f64.const 4)))
      (local.set $b (f64.add (f64.mul (f64.mul (local.get $a) (local.get $b)) (f64.const 2)) (local.get $d))) (local.set $a (f64.add (f64.sub (local.get $aa) (local.get $bb)) (local.get $c)))
      (local.set $aa (f64.mul (local.get $a) (local.get $a))) (local.set $bb (f64.mul (local.get $b) (local.get $b))) (local.set $n (i32.add (local.get $n) (i32.const 1))) (br $l)))
    (local.set $sum (i32.add (local.get $sum) (local.get $n)))
    (br_if $lx (i32.lt_s (local.tee $x (i32.add (local.get $x) (i32.const 1))) (local.get $w))))
   (br_if $ly (i32.lt_s (local.tee $y (i32.add (local.get $y) (i32.const 1))) (local.get $h))))
  (local.get $sum))
 (func (export "random64") (param $n i32) (result i32) (local $s i64)
  (local.set $s (i64.const 88172645463325252))
  (loop $l (local.set $s (i64.xor (local.get $s) (i64.shl (local.get $s) (i64.const 13)))) (local.set $s (i64.xor (local.get $s) (i64.shr_u (local.get $s) (i64.const 7)))) (local.set $s (i64.xor (local.get $s) (i64.shl (local.get $s) (i64.const 17))))
   (br_if $l (local.tee $n (i32.sub (local.get $n) (i32.const 1)))))
  (i32.wrap_i64 (i64.mul (local.get $s) (i64.const 2685821657736338717))))
 (func $mix (param $a i32) (param $b i32) (result i32) (i32.xor (i32.mul (local.get $a) (i32.const 31)) (i32.shr_u (local.get $b) (i32.const 3))))
 (func (export "calls") (param $n i32) (result i32) (local $h i32) (loop $l (local.set $h (call $mix (local.get $h) (local.get $n))) (br_if $l (local.tee $n (i32.sub (local.get $n) (i32.const 1))))) (local.get $h)))`;
var JS = `
var js = {
  fib: function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); },
  sieve: function (n) { var m = new Uint8Array(n).fill(1), count = 0; for (var i = 2; i < n; i++) if (m[i]) { count++; for (var k = i * 2; k < n; k += i) m[k] = 0; } return count; },
  matrix: function (n) { var a = new Float64Array(n * n), b = new Float64Array(n * n), c = new Float64Array(n * n), i, j, k; for (i = 0; i < n * n; i++) { a[i] = i * 7 & 63; b[i] = (i + n * n) * 7 & 63; }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) { var s = 0; for (k = 0; k < n; k++) s += a[i * n + k] * b[k * n + j]; c[i * n + j] = s; } return c[n * n - 1]; },
  mandel: function (w, h, most) { var sum = 0; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var c = x * 3 / w - 2, d = y * 2 / h - 1, a = 0, b = 0, aa = 0, bb = 0, n = 0; while (n < most && aa + bb <= 4) { b = a * b * 2 + d; a = aa - bb + c; aa = a * a; bb = b * b; n++; } sum += n; } return sum; },
  random64: function (n) { var s = 88172645463325252n; for (; n > 0; n--) { s ^= BigInt.asUintN(64, s << 13n); s ^= s >> 7n; s ^= BigInt.asUintN(64, s << 17n); } return Number(BigInt.asIntN(32, s * 2685821657736338717n)); },
  calls: function (n) { function mix(a, b) { return Math.imul(a, 31) ^ b >>> 3; } var h = 0; for (; n; n--) h = mix(h, n); return h; }
};`;
var RUNS = [['fib', [30]], ['sieve', [2000000]], ['matrix', [160]], ['mandel', [320, 240, 200]], ['random64', [100000]], ['calls', [20000000]]];
if (require.main === module) {
  var src = 'var b = new Uint8Array([' + Array.from(A.assemble(WAT)).join() + ']);\nvar t0 = performance.now(), w = new WebAssembly.Instance(new WebAssembly.Module(b)).exports;' + JS +
    RUNS.map(function (r) { return '(function () { var a = ' + JSON.stringify(r[1]) + ', best = [1e9, 1e9], x, y; for (var i = 0; i < 3; i++) { var t = performance.now(); x = w.' + r[0] + '.apply(null, a); best[0] = Math.min(best[0], performance.now() - t); t = performance.now(); y = js.' + r[0] + '.apply(null, a); best[1] = Math.min(best[1], performance.now() - t); }\n' +
      'print("' + (r[0] + '          ').slice(0, 10) + '", (best[0].toFixed(1) + " ms wasm").padStart(16), (best[1].toFixed(1) + " ms JavaScript").padStart(22), ((best[1] / best[0]).toFixed(1) + "x").padStart(8), x === y ? "" : "DIFFERENT " + x + " " + y); })();'; }).join('\n');
  if (process.argv[2] === '--node') { global.print = console.log; (0, eval)(src); return; }
  fs.mkdirSync(path.join(ROOT, 'build/tmp-core'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'build/tmp-core/wasm-speed.js'), src);
  var img = require('../../toolchain/compile.js').compile('bin/flit.tlw');
  var r = require('../../host/usermode.js').run(img, { root: ROOT, args: (process.argv[2] === '--slow' ? ['--wasm-slow'] : []).concat(['build/tmp-core/wasm-speed.js']), limit: 100000, out: function (x) { process.stdout.write(Buffer.from(x)); }, log: function (x) { process.stdout.write(Buffer.from(x)); } });
  if (r.error) console.log(r.error, r.trace.slice(0, 10).join('\n'));
}
