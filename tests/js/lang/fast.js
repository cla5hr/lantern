//# two fields of one number
var odd = [0x12345678, -1, 2 ** 31, 2 ** 40 + 5, 1.9, -1.9, "77", "x", null, undefined, true, [9], { valueOf() { return 1023 } }, NaN, Infinity];
function two(w) { var a = (w >> 8) & 31, b = (w >> 3) & 65535; return a + "," + b }
function same(w) { w = (w >> 2) & 255; var b = (w >> 3) & 7; return w + "," + b }
function three(w) { var a = (w >> 4) & 15, b = (w >> 8) & 15, c = (w >> 12) & 15, d = (w >>> 28) & 15, e = (w >> 1) & 0x1ffff; return [a, b, c, d, e].join() }
function sum(w) { return ((w >> 4) & 15) * 100 + ((w >> 8) & 15) + (w & 3) }
function jump(w, q) { var a = (w >> 4) & 15, b = 0; if (q) { b = (w >> 8) & 15 } return a + b }
for (const w of odd) print(two(w), same(w), three(w), sum(w), jump(w, 0), jump(w, 1));
//# fields of things that are not numbers
var log = []; const o = { valueOf() { log.push("v"); return 0x345 } };
var a = (o >> 4) & 15, b = (o >> 8) & 15; print(a, b, log.join());
function f(w) { var a = 7, b = 8; try { a = (w >> 4) & 15; b = (w >> 8) & 15 } catch (e) { print(e.name, a, b) } return a + b }
print(f(Symbol.iterator)); print(f(5n));
let n = 0; const p = { valueOf() { if (++n == 2) throw "second"; return 255 } };
function g(w) { var a = 1, b = 2; a = (w >> 4) & 15; try { b = (w >> 2) & 15 } catch (e) { print(e, a, b) } return a + b }
print(g(p));
//# elements at a shifted index
const kinds = [new Int32Array([5, -6, 7]), new Uint32Array([5, 4294967295, 7]), new Uint8Array([1, 255, 3]), new Int8Array([1, -1, 3]), new Int16Array([1, -2, 3]), new Uint16Array([1, 65535, 3]), new Uint8ClampedArray([300, 2, 3]), new Float64Array([1.5, 2 ** 33, -0]), new Float32Array([1.5, NaN, 0.1]), [1, 2.5, "7"], [1, , 3], "abc", { 0: "zero", 1: 1 }, { 1: { valueOf() { return 9 } } }];
for (const a of kinds) { let s = []; for (let i = -4; i < 16; i += 3) { s.push(a[i >> 2], a[i >> 2] | 0, a[i & 3] | 0, a[i / 4 | 0], a[i >> 1], a[i >>> 2]) } print(s.map(x => Object.is(x, -0) ? "-0" : String(x)).join()) }
//# elements at an index that is not a number
const a = [10, 20, 30]; for (const i of ["4", 8.9, null, undefined, true, { valueOf() { return 4 } }, 2 ** 33 + 4, -4]) { print(a[i >> 2], a[i >> 2] | 0) }
print(a["1"] | 0, a.length | 0, a["length"] | 0, a[1.5] | 0);
for (const f of [() => null[1 >> 2], () => undefined[4 >> 2] | 0, () => a[1n >> 2], () => a[Symbol() >> 2] | 0, () => [1n][0] | 0, () => [Symbol()][0 >> 2] | 0]) { try { print(f()) } catch (e) { print(e.name + ": " + e.message) } }
//# an element read whose value throws leaves the variable alone
let x = 5; const bad = [{ valueOf() { throw "no" } }]; try { x = bad[0] | 0 } catch (e) { print(e, x) } try { x = bad[1 >> 2] | 0 } catch (e) { print(e, x) }
print(null?.[1 >> 2] | 0, [7]?.[1 >> 2] | 0);
//# big and small bigints from elements
const b = new BigInt64Array([5n, -1n]); print(b[4 >> 2], b[0]); try { b[0] | 0 } catch (e) { print(e.name, e.message) }
//# loops that end in x += number
function count(n) { var i = 0, s = 0; for (;;) { if (i > n) return s; s ^= i; i += 3; continue } }
print(count(100), count(1e5));
function mixed(i) { var r = []; for (;;) { if (r.length > 4) return r.join(); r.push(i); if (r.length == 2) { i += 5; continue } if (r.length == 3) { i -= 1; continue } i += 1 } }
for (const v of [0, 0.5, "s", 2147483645, -2147483649, true, null, undefined]) print(mixed(v));
function big(i) { for (var k = 0; ;) { if (k++ > 2) return i; i++; continue } } print(big(5n));
try { (function (i) { for (;;) { i += 1; } })(5n) } catch (e) { print(e.message) }
function skip(q) { var i = 0; for (;;) { if (i > 9) return i; if (q) i += 4; continue; } } print(skip(1));
//# unsigned shifts past 2^31
const r = []; for (const a of [-1, -2147483648, 5, 2 ** 31]) for (const s of [0, 1, 31, 32, 33]) { r.push(a >>> s); r.push((a >>> s) + 1); r.push(a >>> s | 0) } print(r.join());
let u = -1 >>> 0; print(u, u === 4294967295, typeof u, u + 1, u | 0, u >> 1, u >>> 1, -u, u % 10, [u].indexOf(4294967295), new Map([[u, 1]]).get(4294967295));
//# float elements
const f = new Float64Array(6); f[0] = 1; f[1] = -0; f[2] = 0.1; f[3] = NaN; f[4] = "2.5"; f[5] = { valueOf() { return 7 } }; f[6] = 1;
for (let i = 0; i < 7; i++) print(Object.is(f[i], -0) ? "-0" : f[i], f[i] === (f[i] | 0), i in f);
let t = 0; for (let i = 0; i < 6; i++) if (f[i] == f[i]) t += f[i] * 1.5; print(t); f[0] = f[2] * 3; print(f[0], f[0] - 0.3); f[1] = 2147483648; print(f[1], f[1] | 0);
//# Math.imul
const im = Math.imul; const l = []; for (const a of [3, -5, 2 ** 31, 1.9, "4", null, undefined, 65537]) for (const b of [7, 65539, -1, "x"]) l.push(Math.imul(a, b), im(a, b)); print(l.join());
print(Math.imul(3), Math.imul(), Math.imul(2, 3, 4), Math.imul.call(null, 5, 6), [1, 2].map(Math.imul).join()); try { Math.imul(1n, 2) } catch (e) { print(e.message) }
Math.imul = (a, b) => a + "?" + b; print(Math.imul(2, 3), im(2, 3));
//# spreading plain objects, sorting numbers, comparing texts
const sh = o => JSON.stringify(o) + Object.keys(o).join(); const o = { x: 1, s: 'q' }; class P { #p = 1; constructor() { this.a = 1; this.b = 2; } }
print(sh({ ...o }), sh({ ...o, y: 1 }), sh({ y: 1, ...o }), sh({ x: 5, ...o, x: 7 }), sh({ ...o, ...o }), sh({ ...new P }), Object.getPrototypeOf({ ...new P }) === Object.prototype);
const c = { ...o }; c.x = 9; c.z = 1; print(o.x, sh(o), sh(c)); const f = Object.freeze({ a: 1 }); const g = { ...f }; g.a = 2; g.b = 3; print(sh(g), Object.isFrozen(g)); const h = Object.defineProperty({ a: 1, k: 2 }, 'a', { enumerable: false }); print(sh({ ...h }), sh({ a: 0, ...h }));
print(sh({ ...{ get q() { return 5; }, w: 1 } }), sh({ get x() { return 0; }, ...o }), sh({ __proto__: null, ...o }), sh({ ...{ __proto__: { z: 1 }, a: 1 } }), sh({ ...{ 1: 2, a: 3 } }), sh({ ...[1, 2] }), Object.getOwnPropertySymbols({ ...{ [Symbol.iterator]: 1, a: 1 } }).length);
const { x, ...r } = { x: 1, y: 2, z: 3 }; print(x, sh(r)); const { ['y']: yy, ...r2 } = { x: 1, y: 2, 3: 4 }; print(sh(r2)); const big = {}; for (let i = 0; i < 200; i++) big['k' + i] = i; print(Object.keys({ ...big }).length, { ...big, q: 1 }.k77, Object.keys({ ...big, q: 1 }).length); const { k3, ...most } = big; print(Object.keys(most).length, 'k3' in most, most.k199);
const N = Array.from({ length: 500 }, (_, i) => (i * 7919 % 101) / (i % 3 ? 1 : 2)); const up = N.slice().sort((a, b) => a - b), dn = N.toSorted((a, b) => b - a); print(up.join(), dn.join()); print([3, 1, undefined, 2, , 5, 4, 0, -0, 9, 8].sort((a, b) => a - b).map(x => Object.is(x, -0) ? '-0' : x).join('|')); print(['10', 9, 8, 7, 6, 5, 4, '3', 1].sort((a, b) => a - b).join(), [1n, 5, 4n, 3, 2, 9, 7, 8, 6].sort((a, b) => a > b ? 1 : -1).join()); print([5, Infinity, 1, -Infinity, 3, 2, Infinity, 9, 7].sort((a, b) => b - a).join(), new Float64Array([3, 1, 2, 9, 8, 7, 6, 5]).sort((a, b) => b - a).join());
const W = ['b', 'a', 'B', 'A', 'ab', 'aB', 'Ab', 'abc', 'a b', 'a-b', '', 'a1', 'a10', 'a2', 'résumé', 'resume', 'Resume', 'resumes', 'z', 'a\u0001', 'a\u0001b']; const pairs = []; for (const p of W) for (const q of W) pairs.push(Math.sign(p.localeCompare(q))); print(pairs.join('')); print(W.slice().sort((p, q) => p.localeCompare(q)).join('|')); print(W.slice().sort(new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare).join('|'));
