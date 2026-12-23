//# numbers that stop being whole
function f(a, b) { return a + b } function g(a, b) { return a - b } function h(a, b) { return a * b } function k(x) { x++; return x } function m(x) { x--; return x }
function s(x) { return x - (-2147483648) } function t(x) { return x + -2147483648 } function u(x) { return (x - (-2147483648)) | 0 } function n(x) { return -x }
var all = [f, g, h], one = [k, m, s, t, u, n], v = [1, 2, 2147483647, -2147483648, 0, -0, 0.5, 1e300, NaN, Infinity, "7", null, undefined, true, "x"];
for (var i = 0; i < 500; i++) { for (var q of all) q(i, 3); for (q of one) q(-i - 1) }
for (q of all) for (var x of v) print(q.name, x, v.map(y => Object.is(q(x, y), -0) ? "-0" : String(q(x, y))).join());
for (q of one) print(q.name, v.map(y => Object.is(q(y), -0) ? "-0" : String(q(y))).join());
try { f(1n, 1) } catch (e) { print(e.message) } print(f(1n, 2n), h(3n, 4n), n(5n), k(6n));
//# shifts and masks
function a(x, y) { return [x << y, x >> y, x >>> y, x & y, x | y, x ^ y, ~x] } function b(x) { return (x >>> 0) + 1 } function c(x) { return (x >>> 31) * 2 } function d(x, y) { return x >>> y > 5 ? x >>> y : -(x >>> y) }
for (var i = 0; i < 300; i++) { a(i, 3); b(i); c(i); d(i, 1) }
for (var x of [-1, 2147483648, -2147483649, 4294967296.5, 1e20, "0x10", null, NaN]) print(x, a(x, 33).join(), a(7, x).join(), b(x), c(x), d(x, 0));
//# every kind of array in one loop
var kinds = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, Array];
function put(a, i, v) { a[i] = v; return a[i] } function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s }
for (var K of kinds) {
  let mine = new Function("return function (a, i, v) { a[i] = v; return a[i] }")(), add = new Function("return function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s }")();
  var a = new K(16).fill(0); for (var i = 0; i < 400; i++) { mine(a, i & 15, i * 3 - 100); add(a) }
  print(K.name, add(a), [0.5, 1.5, 2.5, -0.5, -1, 255, 256, 300.7, 70000, -2147483649, 4294967295, 1e10, NaN, Infinity, "12", null, true].map(v => mine(a, 3, v)).join(), add(a));
  print(mine(a, 16, 5), mine(a, -1, 5), a.length, mine(a, "3", 9), mine(a, 1.5, 9), add([1, 2, , 4]), add([1, "b", 2]), add("123"));
}
for (var j = 0; j < 300; j++) for (K of kinds) put(new K(2), 1, j);
print(kinds.map(K => put(new K(2), 1, 1000.75)).join(), kinds.map(K => sum(new K(3).fill(2))).join());
//# holes, frozen arrays, setters on the way
function get(a, i) { return a[i] } function set(a, i, v) { a[i] = v }
var a = [1, 2, 3, 4]; for (var i = 0; i < 300; i++) { get(a, i & 3); set(a, i & 3, i) }
print(get([1, , 3], 1), get(a, 9), get(a, -1), get("abc", 1), get({ 1: "x" }, 1)); set(a, 6, "six"); print(a.length, 5 in a, String(a));
var z = Object.freeze([1, 2]); set(z, 0, 9); print(z[0]); var r = [1, , 3]; Object.defineProperty(Array.prototype, 1, { get() { return "proto" }, set(v) { print("setter", v) }, configurable: true }); print(get(r, 1)); set(r, 1, 5); delete Array.prototype[1]; print(get(r, 1), 1 in r);
(function () { "use strict"; function s(a, i, v) { a[i] = v } for (var i = 0; i < 300; i++) s(a, i & 3, i); try { s(z, 0, 1) } catch (e) { print(e.message) } try { s(null, 0, 1) } catch (e) { print(e.message) } })();
//# objects that change their shape
function P(x) { this.x = x; this.y = 1 } P.prototype.sum = function () { return this.x + this.y }; P.prototype.add = function (n) { this.x += n; return this };
function run(p) { return p.add(2).sum() } var p = new P(1); for (var i = 0; i < 400; i++) run(p); print(p.x);
print(run(new P(0.5)), run(new P("s")), run({ x: 1, y: 2, sum() { return "own" }, add() { return this } })); var q = new P(5); q.z = 1; delete q.y; print(run(q)); P.prototype.y = 100; print(run(q));
P.prototype.sum = function () { return "new" }; print(run(p)); Object.defineProperty(p, "x", { get() { return 42 }, set(v) { print("set", v) } }); print(run(p)); try { run(null) } catch (e) { print(e.message) } try { run({}) } catch (e) { print(e.message) }
//# classes
class A { #n = 0; static made = 0; constructor(x) { this.x = x; this.t = new.target.name; A.made++ } get() { return this.x } up() { return ++this.#n } static s() { return "As" } get n() { return this.#n } }
class B extends A { constructor(x, y) { super(x); this.y = y } get() { return super.get() * 2 } static s() { return super.s() + "B" } } class C extends B { constructor(x) { super(x); return x === 3 ? { get() { return "own" } } : undefined } }
class D extends A { constructor(x) { if (x > 5) super(x) } } class E extends Array { constructor(n) { super(n); this.q = 1 } } function F(a) { this.a = a } class G extends F { constructor() { super(...[7]) } } class H extends null { constructor() { super() } }
var out = []; for (var i = 0; i < 90; i++) { var c = new C(i % 9), b = new B(i); b.up(); b.up(); var l = [c.get(), c.t, b.get(), b.y, b.n, B.s(), new E(i).length, new G().a]; for (var w of [() => new D(i % 9), () => new H, () => B(1), () => A.prototype.up.call({}), () => new (class extends F { x = this.a })(8).x]) try { l.push(typeof w()) } catch (e) { l.push(e.name + e.message) } if (i % 10 < 4) out.push(l.join()) }
print(out.join("\n"), A.made);
//# exceptions out of hot code
function thr(x) { if (x > 90) throw x; return x } function tr(x) { var r = 0; try { r = 1; r += thr(x); r = 5 } catch (e) { r = "c" + e + r } finally { r += "f" } return r } var o = []; for (var i = 0; i < 100; i++) o.push(tr(i)); print(o.slice(85).join());
function loop(n) { var s = 0; for (var i = 0; i < n; i++) { try { if (i % 7 === 3) continue; if (i > 60) break; s += thr(i * 2) } catch (e) { s -= e } } return s } for (i = 0; i < 80; i += 9) print(loop(i));
//# names that aren't ready yet, and changing outer variables
function late(k) { if (k > 50) return typeof w2 === "undefined" ? 1 : w2; return 0 } let w2 = 7; for (var i = 0; i < 60; i++) late(i); print(late(60)); function tdz(k) { if (k) return q9; return 1 } for (i = 0; i < 60; i++) tdz(0); try { tdz(1) } catch (e) { print(e.message) } let q9 = 3; print(tdz(1));
var fs = []; for (let i = 0; i < 200; i++) { let k = i * 2; fs.push(() => k++ + i) } var t = 0; for (var r = 0; r < 3; r++) for (var f of fs) t += f(); print(t); function count() { var n = 0; return { up() { return n++ }, set(v) { n = v } } } var cn = count(); for (i = 0; i < 300; i++) cn.up(); print(cn.up()); cn.set(2147483647); print(cn.up(), cn.up()); cn.set("5"); print(cn.up(), cn.up()); cn.set(1n); print(cn.up(), cn.up());
//# switch on what comes
function sw(x) { switch (x) { case 0: return "zero"; case 1: return "one"; case 2: return "two"; case 3: return "three"; case 4: x = 9; case 5: return "five" + x; default: return "other" } } function sm(x) { switch (x & 7) { case 0: return 0; case 1: return 10; case 2: return 20; case 3: return 30; case 4: return 40; case 6: return 60 } return -1 }
for (var i = 0; i < 200; i++) { sw(i % 7); sm(i) } print([0, 1, 4, 5, 6, -1, -0, 2.5, 3.0, "1", null, undefined, NaN, true, 4294967297, 2n].map(x => sw(x) + "/" + (typeof x === "bigint" ? "" : sm(x))).join());
//# comparisons and truth
function cm(a, b) { return [a < b, a <= b, a > b, a >= b, a == b, a != b, a === b, a !== b] } function br(a, b) { var s = ""; if (a < b) s += "l"; if (!(a >= b)) s += "n"; if (a == b) s += "e"; if (a !== b) s += "d"; if (a) s += "t"; if (!b) s += "f"; return s + (a && b) + (a || b) + (a ?? b) }
var v = [0, -0, 1, 2.5, NaN, Infinity, "", "0", "a", null, undefined, true, false, 1n]; for (var i = 0; i < 300; i++) { cm(i, 150); br(i, 150) } for (var x of v) print(v.map(y => cm(x, y).map(Number).join("") + br(x, y)).join());
//# nested calls, arguments, and depth
function ack(m, n) { return m === 0 ? n + 1 : n === 0 ? ack(m - 1, 1) : ack(m - 1, ack(m, n - 1)) } print(ack(2, 9), ack(3, 4)); function few(a, b, c) { return [a, b, c, arguments.length].join() } for (var i = 0; i < 200; i++) few(1, 2); print(few(), few(1), few(1, 2, 3, 4)); function deep(n) { return n ? 1 + deep(n - 1) : 0 } for (i = 0; i < 60; i++) deep(20); print(deep(3000)); function never() { return never() + 1 } for (i = 0; i < 3; i++) try { never() } catch (e) { print(e instanceof RangeError) }
print([3, 1, 2].sort((a, b) => a - b).map(x => x * 2).filter(x => x > 2).reduce((a, b) => a + b)); var re = 0; function back(n) { return n > 0 ? [n].map(x => back(x - 1) + 1)[0] : 0 } for (i = 0; i < 40; i++) re += back(30); print(re);
//# texts in hot loops
function join(a, b) { return a + b } for (var i = 0; i < 300; i++) join("a" + i, i); print(join("x", 1), join(1, "x"), join("a", 0.5), join(null, "b"), join("a", [1, 2]), join({}, "c"), join(1, 2), join("a", undefined), join("", ""), join("\u20ac", 5)); try { join("a", Symbol()) } catch (e) { print(e.message) }
var s = ""; for (i = 0; i < 5000; i++) { s += i + ","; if (i % 1000 === 0) s += `[${i / 7 | 0}|${i & 1}]` } var h = 0; for (i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; print(s.length, h, s.slice(-20));
//# destructuring and iteration
function de(a) { var [x, y = 5, ...z] = a; var { length: n, 0: f = "none" } = a; return [x, y, z.length, n, f].join() } for (var i = 0; i < 200; i++) de([i, 2, 3, 4]); print(de([1]), de([]), de([1, 2, 3]), de("wxyz"), de([, 7])); try { de(null) } catch (e) { print(e.message) } try { de(5) } catch (e) { print(e.message) }
function it(a) { var s = 0; for (var x of a) { if (x === 9) continue; if (x === 77) break; s += x } return s } for (i = 0; i < 200; i++) it([1, 2, 9, 3]); print(it([1, , 3]), it(new Set([4, 5])), it([1, 77, 5]), it("ab"), it(new Uint8Array(3).fill(2))); function* gen() { try { yield 1; yield 77; yield 5 } finally { print("closed") } } print(it(gen())); function sp(...a) { return a.length + Math.max(...a) } for (i = 0; i < 200; i++) sp(1, ...[2, 3], i); print(sp(...[1, 2]), sp(..."123"), [...[1, 2], ...new Set([3])].join());
//# text elements
var w = 'a\u20acbc\ud83d\ude00o', t = 'plain old text', r = ('ro' + 'pe'.repeat(20)) + 'end';
function at(s, i) { return s[i] } function cc(s, i) { return s.charCodeAt(i) } function eq(a, b) { return a === b } function cnt(s, c) { var n = 0; for (var i = 0; i < s.length; i++) if (s[i] === c) n++; return n } function h(s) { var x = 0; for (var i = 0; i < s.length; i++) x = x * 31 + s.charCodeAt(i) | 0; return x }
for (var i = 0; i < 400; i++) { at(t, i % 14); cc(t, i % 14); eq('a' + (i & 3), 'a1'); cnt(t, 'l'); h(t) }
for (var s of [w, t, r, '', 'x']) print(cnt(s, 'e'), h(s), [0, 1, 3, 6, 50, -1, -0, 1.5, NaN, '0', 'length', undefined].map(k => at(s, k) + ':' + cc(s, k)).join(), eq(s, s.slice(0)), eq(s, s + ''), eq(s + '1', s + '2'));
print(at([1, 2], 1), at({ 1: 'q' }, 1), at(new String('obj'), 1), cc(new String('obj'), 1), eq('ab', 'a' + 'b'), eq('ab', null), eq(1, '1')); try { cc(null, 1) } catch (e) { print(e.message) } try { at(undefined, 1) } catch (e) { print(e.message) }
String.prototype.charCodeAt = function (i) { return 'mine' + i }; print(cc('abc', 1), h('ab')); var own = { charCodeAt(i) { return -i } }; print(cc(own, 5));
//# iterators read directly
var m = new Map([['a', 1], ['b', 2], [{}, 3]]), st = new Set([4, 5, 4]); function all(it) { var o = []; for (var x of it) o.push(String(x)); return o.join('|') }
function* g(n) { try { for (var i = 0; i < n; i++) { var got = yield i; if (got) print('got', got) } return 'end' } finally { print('fin') } } function* outer() { yield* g(2); yield* [7, 8]; yield* new Set('xy'); for (var [k, v] of m) yield k + v; return 5 }
for (var i = 0; i < 90; i++) { all(m); all(st); all('abc'); all([1, 2].entries()) }
print(all(m), all(m.keys()), all(m.values()), all(st), all(st.entries()), all('a\ud83d\ude00b'), all([5, , 6].entries()), all([5, 6].keys()), all([1, , 2]), all(new Uint8Array(3).entries()), all(outer()));
var it = m[Symbol.iterator](); print(JSON.stringify(it.next()), JSON.stringify(it.next().value), it.next().done, JSON.stringify(it.next())); var [p, q, z] = g(9); print(p, q, z); var [a1, ...rest] = st; print(a1, rest.join());
for (var x of g(5)) { if (x === 2) break; for (var y of g(2)) print(x, y) } for (var e of m) { m.delete('b'); print(String(e)); if (m.size < 5) m.set('n' + m.size, 0) }
var ge = g(3); ge.next(); print(JSON.stringify(ge.next('hi')), JSON.stringify([...ge]), JSON.stringify(ge.next())); var getter = { get length() { for (var q of [1, 2].entries()) print('inner', String(q)); return 2 }, 0: 'z', 1: 'y' }; print([...Array.prototype.values.call(getter)].join());
var mp = Object.getPrototypeOf(new Map()[Symbol.iterator]()), old = mp.next; mp.next = function () { var r = old.call(this); if (!r.done) r.value = 'w' + r.value[1]; return r }; print(all(m)); mp.next = old; print(all(m).length > 0); class Q extends Map { *[Symbol.iterator]() { yield 1; yield* super.entries() } } print(all(new Q([[1, 2]])));
function thr() { throw new Error('t') } function* bad() { yield 1; thr() } try { all(bad()) } catch (e) { print(e.message) } print(all(st)); try { for (var x of st) { for (var y of m) throw y } } catch (e) { print(String(e)) } print(JSON.stringify(st.values().next()));
