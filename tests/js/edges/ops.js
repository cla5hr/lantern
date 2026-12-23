// Operations on a state S that stays from one to the next. The tests in edges.test.js stop them in the middle, in every place where that can
// happen: for want of memory, or because the host has had enough. S must be sound afterwards.
var S;
var ops = {
  map: () => { for (var i = 0; i < 30; i++) S.map.set('k' + i, [i]); for (var i = 0; i < 20; i++) S.map.delete('k' + i); S.map.set({}, 1) },
  set: () => { for (var i = 0; i < 30; i++) S.set.add('k' + i); S.set = S.set.union(new Set([1, 2, 3])).difference(new Set([2])) },
  weak: () => { for (var i = 0; i < 20; i++) S.weak.set(S.keys[i % 5], [i]); S.wset.add(S.keys[0]); S.ref = new WeakRef(S.keys[1]); new FinalizationRegistry(x => x).register(S.keys[2], 1) },
  arr: () => { S.arr = S.arr.slice(-30); for (var i = 0; i < 20; i++) S.arr.push([i]); S.arr.unshift(1, 2, 3); S.arr.shift(); S.arr.splice(2, 3, 'a', 'b', 'c', 'd'); S.arr = S.arr.concat(S.arr).slice(1); S.arr.sort(); S.arr.reverse(); S.arr.length = 20; S.arr.fill(0, 3, 30) },
  sparse: () => { S.arr[1e7 * (1 + S.n++ % 50)] = [1]; for (var i = 0; i < 30; i++) S.arr[50000000 + i * 77] = [i]; for (var i = 0; i < 20; i++) delete S.arr[50000000 + i * 77]; Object.defineProperty(S.arr, 3, { get() { return 1 }, configurable: true }) },
  props: () => { for (var i = 0; i < 40; i++) S.obj['p' + i] = [i]; for (var i = 0; i < 30; i += 2) delete S.obj['p' + i]; for (var i = 0; i < 10; i++) S.obj['q' + i] = [i] },
  taken: () => { S.obj.a1 = [1]; S.obj.a2 = [2]; S.obj.a3 = [3]; delete S.obj.a1; S.obj.a3 = { x: 1 }; delete S.obj.a2; S.obj.a3 = { y: 2 }; S.obj.a4 = [4]; delete S.obj.a3 },
  attrs: () => { Object.defineProperty(S.obj, 'b' + S.n++ % 9, { value: [1], configurable: true, enumerable: false, writable: true }); Object.defineProperty(S.obj, 'acc', { get() { return [1] }, configurable: true }); Object.defineProperty(S.obj, 'acc', { value: [2], configurable: true, writable: true }); Object.setPrototypeOf(S.obj, { up: [1] }); Object.setPrototypeOf(S.obj, Object.prototype) },
  strings: () => { S.str = ('ab' + S.str + '\u00e9\u1234'.repeat(20)).slice(-300); S.str.split(''); S.str.replace(/b/g, 'cc'); S.str.normalize('NFD'); S.str.toUpperCase(); S.str.padStart(400, 'xy'); S.rope = S.str + S.str; S.rope.charCodeAt(400) },
  regex: () => { var r = new RegExp('(a|b)+(?<n' + S.n++ % 20 + '>c)\\1?(?=d)|[x-z]{2,3}', 'dg'); 'ababcd xyz'.replace(r, (m, ...a) => a.length); [...'ababcd'.matchAll(r)]; 'a,b'.split(/(,)/); 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaa'.match(/(?:a|aa)+$/); /\p{Lu}[\p{L}--[a-z]]/v.exec('aBC') },
  patient: () => { /(?:a|aa)+b/.test('a'.repeat(2e5)) },          // long enough for the matcher to begin its list of places it has been to
  json: () => { var t = JSON.stringify({ a: [1, 'x', { b: null }], c: S.arr.slice(0, 5) }, null, 2); S.parsed = JSON.parse(t, (k, v) => typeof v === 'number' ? v + 1 : v); JSON.stringify(S.parsed, ['a', 'b']); JSON.stringify([{ toJSON() { return [1] } }]) },
  join: () => { S.cyc[1] = S.cyc; S.cyc.join(); String([[1, [2, [3]]], { toString() { return 'x' + [1, 2] } }]); [1, 2].toLocaleString() },
  funcs: () => { eval('var zz = 1; (function () { return zz })()'); S.fn = new Function('a', 'b', 'return a + b * ' + S.n++ % 10); S.fn(1, 2); class A { #x = 1; static s = [1]; get x() { return this.#x } } class B extends A { constructor() { super(); this.y = [super.x] } } S.b = new B().x; (function () { arguments[0] = 2; return arguments })(1) },
  gens: () => { function* g() { try { for (var i = 0; ; i++) yield [i] } finally { S.fin = 1 } } S.gen ??= g(); S.gen.next(); if (S.n++ % 5 == 4) { S.gen.return(1); S.gen = null } for (var [x] of g()) if (x > 5) break; [...function* () { yield* [1, 2, 3] }()] },
  asyncs: () => { (async () => { for await (var x of (async function* () { yield 1; yield 2 })()) S.last = x; await null; S.last = [1] })().catch(() => { }); Promise.all([1, Promise.resolve(2)]).then(x => S.all = x, () => { }).catch(() => { }) },
  typed: () => { S.ta = new Uint8Array(S.ta.map(x => x + 1)); S.ta.sort((a, b) => b - a); new Float64Array([1, 2, 3]).toSorted(); S.rb = new ArrayBuffer(8, { maxByteLength: 64 }); S.view = new Uint16Array(S.rb); S.rb.resize(32); S.dv = new DataView(S.rb, 4); S.rb2 = S.rb.transfer(); new Uint8Array(S.rb2).set([1, 2, 3], 2) },
  big: () => { S.big = (S.big * 12345678901234567890n + 7n) % (1n << 300n); S.big.toString(7); BigInt.asIntN(64, S.big); -S.big / 77n; BigInt('0x' + 'f'.repeat(50)) },
  errors: () => { try { null.foo } catch (e) { S.err = e.stack + e.message } try { S.nope() } catch (e) { S.err2 = e } new AggregateError([1], 'x', { cause: 2 }) },
  proxies: () => { var p = new Proxy(S.obj, { get(t, k, r) { return Reflect.get(t, k, r) }, ownKeys(t) { return Reflect.ownKeys(t) }, has() { return true } }); p.x1 = [1]; Object.keys(p); 'q' in p; ({ ...p }); var r = Proxy.revocable([], {}); r.revoke() },
  symbols: () => { for (var i = 0; i < 20; i++) S.sym = Symbol.for('s' + S.n++); Symbol.keyFor(S.sym); S.obj[S.sym] = [1]; delete S.obj[S.sym] },
  clone: () => { S.cl = structuredClone({ m: new Map([[1, S.arr.slice(0, 3)]]), d: new Date(0), r: /x/g, b: new Uint8Array(3).buffer, s: new Set([1]) }); Object.groupBy([1, 2, 3], x => x % 2); new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format(1234.5) },
  iters: () => { [...new Map([[1, 2]]).entries()]; [1, 2, 3].values().map(x => x * 2).filter(x => x > 2).toArray(); for (var k in S.obj) S.k = k; var { a, ...rest } = { a: 1, b: [2], c: 3 }; S.rest = rest; [S.x, ...S.y] = [1, 2, 3]; Math.max(...[1, 2, 3]) },
  hot: () => { function f(a, b) { var s = 0; for (var i = 0; i < 2500; i++) { s += a[i & 3] * b; s %= 1000 } return s } S.hf = [f([1, 2, 3, 4], 1.5), f([1, 2, 3, 4], 2)] },
};
function fresh() { return { map: new Map, set: new Set, weak: new WeakMap, wset: new WeakSet, keys: [{}, {}, {}, {}, {}], arr: [], obj: {}, str: '', n: 0, cyc: [1], ta: new Uint8Array([3, 1, 2]), big: 3n, y: [] } }
function look(v, d) {                            // touches everything there is in v
  var t = typeof v; if (v === null || t !== 'object' && t !== 'function') return t === 'symbol' ? 'sym' : String(v).slice(0, 20); if (d > 3) return '.';
  var r = ''; if (v instanceof Map) { v.forEach((x, k) => r += look(k, d + 1) + look(x, d + 1)); v.get('nope') } if (v instanceof Set) v.forEach(x => r += look(x, d + 1));
  if (Array.isArray(v)) { for (var i = 0, n = Math.min(v.length + 1, 60); i < n; i++) r += look(v[i], d + 1); v.indexOf(77.5, v.length - 20) }
  if (t === 'object') for (var k of Reflect.ownKeys(v).slice(0, 80)) { var D = Object.getOwnPropertyDescriptor(v, k); r += String(k); if (D && 'value' in D) r += look(D.value, d + 1) }
  return r.length > 3000 ? r.length + '' : r;
}
function sound() { gc(); look(S, 0); gc(); look(S, 0); if ([[1], [2, [3]]].join() + 'aaab'.match(/(?:a|aa)+b/) !== '1,2,3aaab') throw new Error('something was left behind'); }
S = fresh();
