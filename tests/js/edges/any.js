// Every built-in function there is, called with anything as `this` and as arguments. Exceptions are fine. Words: seed, number of calls
for (var k of ['write', 'append', 'remove', 'makeFolder', 'files', 'ask', 'read', 'bytes', 'leave', 'wait', 'setInterval', 'setTimeout', 'parse']) delete globalThis[k];       // nothing that reaches out of here
var seed = +scriptArgs[0], count = +scriptArgs[1], fns = [], seen = new Set, P = print, ap = Reflect.apply, co = Reflect.construct;
function R(n) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n }
function walk(o, path, d) {
  if (o === null || typeof o !== 'object' && typeof o !== 'function' || seen.has(o) || d > 5) return;
  seen.add(o); if (typeof o === 'function' && !/print|console/.test(path)) fns.push([path, o]);
  for (var k of Reflect.ownKeys(o)) { var D = Object.getOwnPropertyDescriptor(o, k); for (var x of ['get', 'set', 'value']) if (D[x]) walk(D[x], path + '.' + String(k), d + 1) }
  walk(Object.getPrototypeOf(o), path + '.^', d + 1);
}
walk(globalThis, '', 0);
for (var x of [[].values(), new Map().entries(), new Set().values(), 'a'[Symbol.iterator](), 'a'.matchAll(/a/g), (function* () { })(), (async function* () { })(), [1].values().map(x => x), Iterator.from({ next() { return { done: true } } }), new Intl.NumberFormat('en').format, new Intl.DateTimeFormat('en').format]) walk(x, 'made', 3);
function pool() {
  var b = new ArrayBuffer(16, { maxByteLength: 64 }), gone = new ArrayBuffer(8), view = new Int16Array(gone), r = Proxy.revocable({}, {}); gone.transfer(); r.revoke();
  return [undefined, null, true, 0, -1, 1.5, NaN, 7, 1e10, -0, Infinity, 2 ** 53, '', 'abc', '10', 'length', '\ud83d', 'x'.repeat(300), 5n, -(2n ** 70n), Symbol.iterator, Symbol('q'), {}, { length: 3, 0: 1 }, { length: -1 }, { valueOf() { return 3 } }, { toString() { throw 1 } }, [], [1, 2, 3], [, 1, , 'a'], [[1, 2], [3, 4]], Object.freeze([1, 2]),
    function () { return 1 }, x => x, class A { }, function* () { yield 1 }, async () => 1, new Map([[1, 2]]), new Set([1, 'a']), new WeakMap, new WeakSet, new WeakRef({}), new Date(0), new Date(NaN), /a(b)?/g, /(?<n>x)|y/uy, new Error('e'), Promise.resolve(1), new Proxy([1, 2], {}), new Proxy(function () { }, {}), r.proxy, b, new Uint8Array(b), new Float64Array(3), new BigInt64Array(2), new Uint8ClampedArray([1, 2]), new DataView(b, 2), view,
    (function* () { yield 1; yield 2 })(), [1, 2].values(), new Map([[1, 2]]).entries(), 'ab'[Symbol.iterator](), new String('str'), new Number(3), Object(1n), Object(Symbol.iterator), (function () { return arguments })(1, 2), new Intl.NumberFormat('en'), new Intl.DateTimeFormat('en'), new Intl.RelativeTimeFormat('en'), new Intl.ListFormat('en'), Object.create(null), new FinalizationRegistry(() => 0), JSON, Math, Reflect];
}
var p = pool();
for (var i = 0; i < count; i++) {
  if (i % 150 === 0) { try { p = pool() } catch (e) { } }         // the calls may have changed what it uses
  var f = fns[R(fns.length)], args = []; for (var n = R(5); n > 0; n--) args.push(p[R(p.length)]);
  try { var r = R(6) ? ap(f[1], p[R(p.length)], args) : co(f[1], args); if (typeof r === 'object' && R(4) === 0) p[R(p.length)] = r } catch (e) { }
}
P('done', fns.length > 500);
