//# mapped arguments
function a(x, y) { arguments[0] = 9; y = 8; print(x, arguments[1], arguments.length, JSON.stringify(arguments), Object.keys(arguments).join(), [...arguments].join(), Array.prototype.slice.call(arguments).join()); } a(1, 2, 3); a(1); a();
function b(x) { x = 5; const f = () => { x++; return arguments[0]; }; print(f(), f()); delete arguments[0]; x = 7; print(arguments[0], 0 in arguments); arguments[0] = 1; print(x, arguments[0]); } b(1);
function c(x) { "use strict"; x = 2; print(arguments[0]); arguments[0] = 3; print(x); } c(1);
function d(x, y = 1) { x = 2; print(arguments[0]); } d(1); function e(x, x) { x = 4; print(arguments[0], arguments[1]); arguments[0] = 7; print(x); } e(1, 2);
function f(x) { Object.defineProperty(arguments, "0", { writable: false }); x = 3; print(arguments[0]); arguments[0] = 9; print(x, arguments[0]); } f(1); function g(x) { Object.defineProperty(arguments, "0", { value: 5 }); print(x); x = 6; print(arguments[0], JSON.stringify(Object.getOwnPropertyDescriptor(arguments, 0))); Object.freeze(arguments); x = 7; print(arguments[0]); } g(1);
function h(x) { eval("x = 2"); print(arguments[0]); eval("arguments[0] = 4"); print(x); } h(1); function i(x, y) { [x, y] = [y, x]; print(arguments[0], arguments[1]); for (x in { k: 1 }); print(arguments[0]); for (y of [3]); print(arguments[1]); x++; } i(1, 2); function j(x) { var x = 5; print(arguments[0]); } j(1); function k(x) { x = 1; for (const i in arguments) print(i, arguments[i]); return arguments; } const r = k(4, 5, 6); print(r[0], r.length, Object.prototype.toString.call(r)); r[0] = 3; r.length = 1; print(Array.from(r).join());
function l(x) { x = 2; return inner.apply(null, arguments); function inner() { return [].join.call(arguments); } } print(l(1, 7)); function m() { arguments[0] = 1; arguments[5] = 6; print(arguments[0], Object.keys(arguments).join()); } m(); m(3); function* n(x) { x = 2; yield arguments[0]; arguments[0] = 5; yield x; } print([...n(1)].join());
//# regex errors are early
for (const s of ["if (0) /(/", "function f() { return /a/gg; }", "/a/uv", "/[z-a]/i", "x = /a/ + /b{2,1}/", "/\\p{Foo}/u", "/a/v; 1"]) try { print(eval(s)); } catch (e) { print(e.name, e.message); }
//# half floats
const f = new Float16Array([1.5, 65504, 1e9, 0.1, -0]); print(f[0], f[1], f[2], f[3], Object.is(f[4], -0)); f[0] = 3.14159; f[1] = "2"; f[2] = NaN; print([...f].join()); try { f[0] = 1n; } catch (e) { print(e.name); }
//# for-in over proxies
const p = new Proxy({ a: 1, b: 2 }, new Proxy({}, { get(t, k) { print("trap", k); } })); for (const k in p) print(k);
//# for-in with a proxy as prototype
const P = new Proxy({ a: 1, b: 2, y: 3 }, new Proxy({}, { get(t, k) { print("trap", k); } })); const o = Object.create(P, { z: { value: 1, enumerable: true }, a: { value: 3, enumerable: false } }); for (const k in o) print(k);
const q = { a: 1, b: 2, c: 3 }; for (const k in q) { print(k); delete q.b; q.d = 1; } class A { get x() { return 1; } } A.prototype.y = 2; const i = new A(); i.w = 1; for (const k in i) print(k); for (const k in "ab") print(k); for (const k in new Uint8Array(2)) print(k); for (const k in [1, , 3]) print(k); for (const k in 5) print(k);
