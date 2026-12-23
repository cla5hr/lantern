//# numbers
print(1, -1, 0, -0, 1 / -0, 1.5, 1e21, 1e-7, 123456789012345680000, 0xff, 0b101, 0o17, 1_000_000, .5, 5., 0.1 + 0.2);
print(7 % 3, -7 % 3, 7 % -3, -4 % 2, 1 / (-4 % 2), 5.5 % 2, 1 % 0, 2 ** 10, 2 ** -1, (-2) ** 3, 2 ** 3 ** 2);
print(1 / 0, -1 / 0, 0 / 0, 2147483647 + 1, -2147483648 - 1, 65536 * 65536, 46341 * 46341, -0 + 0, 1 / (0 * -1), 1 / (-1 * 0));
print(5 & 3, 5 | 3, 5 ^ 3, ~5, 1 << 31, 1 << 32, -1 >>> 0, -1 >>> 28, -8 >> 1, 4294967296 | 0, 4294967295 | 0, 1e10 | 0, NaN | 0, 2.9 | 0, -2.9 | 0);
var a = 5; a += 2; a -= 1; a *= 3; a /= 2; a %= 5; a **= 2; a <<= 3; a >>= 1; a >>>= 1; a &= 7; a |= 8; a ^= 1; print(a);
var i = 5; print(i++, i, ++i, i--, --i, -i, +i, - -i); var h = 0.5; h++; print(h, -h, h--); var s = "5"; print(s++, s, typeof s); var m = 2147483647; m++; print(m); m = -2147483648; m--; print(m);
//# strings
print("a" + "b", 'c' + 1 + 2, 1 + 2 + "c", "x" + null + undefined + true, "\x41\u0042\u{43}\n\t\\\'\"".length, "a\
b", "é", "日本", "😀".length, "😀"[0] === "\ud83d");
print("abc"[1], "abc"[5], "abc".length, "a" < "b", "a" < "B", "10" < "9", "10" < 9, "abc" == "abc", "abc" === "ab" + "c", "" + [] === "");
var t = ""; for (var i = 0; i < 50; i++) t += i; print(t, t.length); print(`a${1 + 1}b${"c"}${`d${3}`}`, `line
two`, `\``, `${1}`, ``);
//# equality
print(1 == 1, 1 == "1", 1 === "1", null == undefined, null === undefined, null == 0, NaN == NaN, NaN != NaN, true == 1, true == "1", false == "", "" == 0, "0" == false, 0 === -0, undefined == 0);
var o = {}; print(o == o, o == {}, o === o, [] == "", [1] == 1, ({}) == "[object Object]"); print(1 < 2, 2 <= 2, 3 > 4, 4 >= 4, NaN < 1, NaN >= 1, undefined < 1, null < 1, null >= 0, "b" > "a", undefined <= undefined);
print(!0, !1, !"", !"a", !null, !undefined, !NaN, !{}, !![], !0n, !1n, !-0);
//# typeof
print(typeof 1, typeof "", typeof true, typeof undefined, typeof null, typeof {}, typeof [], typeof function () { }, typeof (() => 1), typeof class { }, typeof 1n, typeof Symbol(), typeof nope, typeof typeof 1); print(void 0, void "x");
//# logic
print(1 && 2, 0 && 2, 1 || 2, 0 || 2, null ?? 3, 0 ?? 3, undefined ?? null, (null || undefined) ?? "z", 1 ? 2 : 3, 0 ? 2 : 3, (1, 2, 3));
var a = null; a ??= 4; a &&= 5; a ||= 6; print(a); var b = { x: 0, get y() { print("read"); return 1; } }; b.x ||= 7; b.x &&= 8; b.y ??= 9; print(b.x); const c = 1; c ||= 2; try { c &&= 2; } catch (e) { print(e.message); }
if (!(1 && 0) || nope) print("ok"); if ((0 || 1) && !(null ?? 0)) print("ok2"); var x = !(1 < 2) || 3; print(x); while (false || 0); do { var q = 1; } while (q > 1 && q); print(q);
//# optional chaining
var o = { a: { b: 1, f() { return this.b; } }, n: null }; print(o?.a?.b, o.n?.x, o.n?.x.y.z, o.zz?.(), o.a.f?.(), o.a?.f(), o?.["a"]["b"], o.n?.[nope()], (o.n?.x)?.y, delete o?.a.b, o.a.b, delete o.n?.q);
try { o.n?.x; (o.n?.x).y; } catch (e) { print(e.message); } try { o.a.zip(); } catch (e) { print(e.message); } print((o.a?.f)() === undefined);
//# assignment order
var log = []; function f(n) { log.push(n); return n; } var o = { get a() { log.push("get a"); return { set b(v) { log.push("set b " + v); } }; } };
o.a.b = f(1); f(o)[f("k")] = f("v"); print(log.join()); var arr = [1, 2, 3], i = 0; arr[i++] = i++; print(arr.join(), i); arr[i] = i = 0; print(arr.join(), i); var x = 1; x += (x = 5, 2); print(x); var y = 1; y = y++ + ++y; print(y); var z = 3; print(z + (z = 4) + z, z * (z++, z));
//# if while do for
var r = []; for (var i = 0; i < 5; i++) { if (i % 2) continue; r.push(i); } while (r.length < 5) r.push("w"); do { r.push("d"); } while (r.length < 7); print(r.join());
outer: for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) { if (j == 1) continue outer; if (i == 2) break outer; print(i, j); } } for (; ;) { break; } blk: { print("in"); break blk; print("no"); } a: b: for (var k = 0; k < 2; k++) { continue a; } print(k);
for (var i = 0, n = 3; i < n; i++, n--) print(i, n); for (let i = 0; i < 2; i++) { let i = 9; print(i); } var c = 3; while (c--) print(c); for (const q of [1, 2]) { print(q); }
//# switch
function f(x) { switch (x) { case 1: return "one"; case 2: case 3: return "two or three"; case "a": return "string a"; default: return "default"; case 10: return "ten"; } } print(f(1), f(2), f(3), f("a"), f(10), f(99), f("1"), f(-0), f(NaN));
function g(x) { var r = ""; switch (x) { case 0: r += 0; case 1: r += 1; case 2: r += 2; break; default: r += "d"; case 3: r += 3; case 4: r += 4; } return r; } print(g(0), g(1), g(2), g(3), g(4), g(5), g(-1), g(1.0), g(1.5), g("1"), g(-0));
function h(x) { switch (true) { case x < 0: return "neg"; case x > 100: return "big"; } return "mid"; } print(h(-1), h(101), h(50)); switch (1) { case 1: let z = 5; print(z); } switch (3) { } switch (1) { default: print("d"); }
function k(x) { switch (x) { case 100: return 1; case 101: return 2; case 103: return 3; case 104: return 4; case 107: return 5; } return 0; } var s = ""; for (var i = 98; i < 110; i++) s += k(i); print(s, k(100.5), k(undefined));
for (var i = 0; i < 4; i++) { switch (i) { case 1: continue; case 2: break; } print("after", i); }
//# var hoisting
print(typeof f, typeof g, v); var v = 1; function f() { } { function g() { return 1; } } print(typeof g, g()); print(h()); function h() { return typeof inner; var inner = 1; } function dup() { return 1; } function dup() { return 2; } print(dup()); var dup2 = 1; var dup2; print(dup2);
if (true) { function cond() { return "c"; } } print(cond()); (function () { print(typeof q); { function q() { } } print(typeof q); })();
//# tdz
try { x; let x = 1; } catch (e) { print(e.name, e.message); } try { (() => y)(); let y; } catch (e) { print(e.message); } let z; print(z); try { typeof w; let w; } catch (e) { print(e.message); } try { q = 1; let q; } catch (e) { print(e.message); }
try { const c = 1; c = 2; } catch (e) { print(e.name, e.message); } try { let a = a; } catch (e) { print(e.message); } function f(a = b, b) { } try { f(); } catch (e) { print(e.message); } try { class A extends A { } } catch (e) { print(e.message); } const k = 5; try { k++; } catch (e) { print(e.message, k); }
//# closures per iteration
var fs = []; for (let i = 0; i < 3; i++) { fs.push(() => i++); } print(fs[0](), fs[0](), fs[1](), fs[2]()); fs = []; for (let i = 0, n = 3; i < n; i++) { fs.push(() => i); i += 0; } print(fs[0](), fs[2]());
fs = []; for (const x of [1, 2, 3]) fs.push(() => x); print(fs[0](), fs[1](), fs[2]()); fs = []; for (const k in { a: 1, b: 2 }) fs.push(() => k); print(fs[0](), fs[1]()); fs = []; for (var v = 0; v < 2; v++) { let w = v * 2; fs.push(() => w + v); } print(fs[0](), fs[1]()); fs = []; var n = 0; while (n < 2) { let m = n++; fs.push(() => m++); } print(fs[0](), fs[0](), fs[1]());
for (let i = 0, inc = () => i++; i < 3; inc()) { print("x" + i); if (i == 0) { i = 5; } } function counter() { let c = 0; return { inc() { return ++c; }, dec: () => --c }; } var a = counter(), b = counter(); print(a.inc(), a.inc(), b.inc(), a.dec());
//# with
var o = { a: 1, b: 2 }; var a = 10, c = 30; with (o) { print(a, b, c); a = 5; c = 6; var d = 7; b++; print(typeof a, typeof zzz); } print(o.a, o.b, a, c, d, o.c); with ({ f() { return this.q; }, q: 3 }) { print(f()); var g = () => q; } print(g()); with ([1, 2, 3]) print(length); (function () { var x = 1; with ({ x: 2 }) { (function () { x = 3; })(); print(x); } print(x); })();
with ({ x: 1, [Symbol.unscopables]: { x: true } }) { try { print(typeof x); } catch (e) { print(e.message); } }
//# delete and in
var o = { a: 1, b: 2, 5: 3 }; print(delete o.a, o.a, "a" in o, "b" in o, 5 in o, delete o[5], 5 in o, delete o.nope, "toString" in o); var arr = [1, 2, 3]; print(delete arr[1], arr.length, 1 in arr, arr[1]); (function () { "use strict"; try { delete Object.freeze({ a: 1 }).a; } catch (e) { print(e.message); } })();
try { 1 in 2; } catch (e) { print(e.message); } try { "a" in "abc"; } catch (e) { print(e.message); } var gl = 1; print(delete gl, typeof gl); gl2 = 2; print(delete gl2, typeof gl2);
//# for in
var s = ""; for (var k in { x: 1, y: 2, 3: 3, 1: 1 }) s += k + " "; print(s); s = ""; for (k in [5, 6]) s += typeof k + k; print(s); for (k in "ab") print(k); for (k in null) print("no"); for (k in undefined) print("no"); for (k in 5) print("no"); var p = Object.create({ inherited: 1, own: 2 }); p.own = 3; p.z = 4; s = ""; for (k in p) s += k + " "; print(s);
var o = { a: 1, b: 2, c: 3 }; for (k in o) { print(k); delete o.b; o.d = 4; } for (let [a, b] in { xy: 1 }) print(a, b); var ob = {}; for (ob.k in { q: 1 }); print(ob.k); Object.defineProperty(o, "hid", { value: 1, enumerable: false }); s = ""; for (k in o) s += k; print(s);
//# comma and void
var a = (1, 2), b = [1, , 3], c = [, ], d = [1, 2, ,]; print(a, b.length, 1 in b, c.length, d.length); print([, 1].length, [...[1, , 2]].length, 1 in [...[1, , 2]]);
//# asi
var a = 1
var b = a
++b
print(a, b)
var f = function () { return
  1 }
print(f())
var c = a
+ b
print(c); { print("x") } if (1) print("y"); else print("z")
do print("d"); while (0) print("after")
let let_ = 1; var yield_ = 2; print(let_ + yield_); var async = 3; print(async); var of = 4, get = 5, set = 6, static_ = 7; print(of, get, set); async
print("next")
//# labels and blocks
l1: { l2: { break l1; } print("no"); } print("yes"); var n = 0; x: while (true) { while (true) { n++; if (n > 3) break x; continue x; } } print(n); foo: for (var i of [1, 2, 3]) { for (var j of [1, 2, 3]) { if (j == 2) continue foo; if (i == 3) break foo; print(i, j); } }
//# bigint
print(1n + 2n, 2n ** 64n, 10n / 3n, -10n % 3n, 5n & 3n, 5n | 3n, 5n ^ 3n, ~5n, 1n << 70n, -1n >> 1n, 1n < 2, 2n == 2, 2n === 2, 1n == "1", typeof 1n, -(-3n), 0x10n); try { 1n + 1; } catch (e) { print(e.message); } try { +1n; } catch (e) { print(e.message); } try { 1n >>> 0n; } catch (e) { print(e.message); } try { 1n / 0n; } catch (e) { print(e.name, e.message); } var b = 5n; b++; b += 2n; b--; print(b, b++, ++b, -b);
