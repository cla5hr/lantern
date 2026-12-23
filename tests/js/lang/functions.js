//# parameters
function f(a, b = a + 1, ...r) { return [a, b, r.length, r.join("-"), f.length, arguments.length].join(); } print(f(1), f(1, 2), f(1, undefined, 3, 4), f());
print(((a, b) => a + b)(1, 2), (a => { return a; })(5), (() => ({ x: 1 }))().x, (async () => { }).name, (function () { return arguments.length; })(1, 2, 3), ((...a) => a.length)(1, 2));
function g({ a, b: { c = 5 } = {} } = {}, [d, , e = d] = [7]) { return [a, c, d, e].join(); } print(g(), g({ a: 1, b: { c: 2 } }, [3, 4]), g({ b: {} }, "xyz")); function h(a, a2 = () => a) { a = 9; return a2(); } print(h(1)); print((function (a, b) { }).length, (function (a, b = 1, c) { }).length, (function (...a) { }).length);
function many(a, b, c) { return a + "," + b + "," + c; } print(many(1), many(1, 2, 3, 4, 5, 6)); print((function (a, a) { return a; })(1, 2));
//# arguments
function f(a) { arguments[1] = 5; print(arguments.length, arguments[0], arguments[1], arguments[9]); var s = 0; for (var i = 0; i < arguments.length; i++) s += arguments[i]; return s; } print(f(1, 2, 3)); print((function () { return (() => arguments[0])(); })("outer"));
print((function () { return typeof arguments; })(), (function () { "use strict"; try { arguments.callee; } catch (e) { return e.name; } })(), (function () { return arguments.callee === f2; }).call !== undefined); function f2() { return arguments.callee === f2; } print(f2()); (function (a, b) { print([...arguments].join()); for (var x of arguments) print(x); })(1, 2); (function () { var arguments = 5; print(arguments); })(1);
//# this
var o = { f() { return this === o; }, g: () => this === globalThis, h() { return (() => this === o)(); } }; print(o.f(), o.g(), o.h(), (0, o.f)(), (o.f)()); function s() { "use strict"; return this; } function l() { return typeof this; } print(s(), s.call(5), l.call(5), l.call("x"), typeof s.call("x"), l() === "object", (function () { return this === globalThis; })()); print(this === globalThis);
//# new
function P(x) { this.x = x; } P.prototype.get = function () { return this.x; }; var p = new P(4); print(p.x, p.get(), p instanceof P, p.constructor === P, new P().x, Object.getPrototypeOf(p) === P.prototype); function R() { return { r: 1 }; } print(new R().r, new R instanceof R); function T() { return 5; } print(typeof new T()); function N() { return new.target; } print(N(), new N() !== undefined, new (class { constructor() { this.t = new.target.name; } })().t === "");
try { new (() => 1)(); } catch (e) { print(e.message); } try { new ({ m() { } }).m(); } catch (e) { print(e.message); } try { new 5; } catch (e) { print(e.message); } var q = {}; try { new q.x(); } catch (e) { print(e.message); } print(new (function () { this.a = 1; })().a, new Array(3).length, new Array(1, 2).length); function Outer() { return (() => new.target === Outer)(); } print(typeof new Outer());
//# call errors
var x = 5, o = { a: {} }; try { x(); } catch (e) { print(e.name, e.message); } try { o.b(); } catch (e) { print(e.message); } try { o.a.c(1, 2); } catch (e) { print(e.message); } try { o.a.b.c(); } catch (e) { print(e.message); } try { o["a"]["z"](); } catch (e) { print(e.message); } try { (1, x)(); } catch (e) { print(e.message); } try { null(); } catch (e) { print(e.message); } try { undefined.foo; } catch (e) { print(e.message); } try { o.b.c = 1; } catch (e) { print(e.message); } try { o.a[Symbol.iterator](); } catch (e) { print(e.message); } try { null[1]; } catch (e) { print(e.message); } try { (() => { })()(); } catch (e) { print(e.message); } try { let [a] = 5; } catch (e) { print(e.message); } try { let { a } = null; } catch (e) { print(e.message); } try { for (const z of 5); } catch (e) { print(e.message); } try { [...o]; } catch (e) { print(e.message); } try { x.y.z; } catch (e) { print(e.message); } try { let { q: { r } } = {}; } catch (e) { print(e.message); }
//# names
var a = function () { }, b = () => 1, c = class { }, d = function named() { }, { e = () => 2 } = {}, [f = function () { }] = []; print(a.name, b.name, c.name, d.name, e.name, f.name); var o = { m() { }, get g() { return 1; }, p: function () { }, ["x" + 1]: () => 1, [Symbol.iterator]: function () { }, "quoted key": () => 1, 5: () => 1 }; print(o.m.name, Object.getOwnPropertyDescriptor(o, "g").get.name, o.p.name, o.x1.name, o[Symbol.iterator].name, o["quoted key"].name, o[5].name); let z; z = () => 1; print(z.name, (() => 1).name === "", (function () { }).name === ""); o.q = () => 1; print(o.q.name === ""); class S { static name = "own"; } print(S.name); class T2 { static name() { } } print(typeof T2.name);
//# function expression names
var f = function g(n) { return n ? g(n - 1) + 1 : 0; }; print(f(5), typeof g); (function me() { me = 5; print(typeof me); })(); (function me() { "use strict"; try { me = 5; } catch (e) { print(e.message); } })(); (function me() { var me = 1; print(me); })();
//# recursion depth
function r(n) { return n ? r(n - 1) + 1 : 0; } print(r(5000)); function inf() { return inf() + 1; } try { inf(); } catch (e) { print(e.name, e.message); } var o = { get a() { return this.a; } }; try { o.a; } catch (e) { print(e.name); } var n = 0; function count() { n++; count(); } try { count(); } catch (e) { print(n > 1000); } print(r(100)); var t = { toString() { return "" + t; } }; try { "" + t; } catch (e) { print(e.name); }
//# closures
function make() { var x = 0; return { inc: function () { x++; return this; }, get: () => x, nest: () => () => () => ++x }; } var m = make(); m.inc().inc(); print(m.get(), m.nest()()(), m.get()); function outer(a) { return function (b) { return function (c) { return a + b + c; }; }; } print(outer(1)(2)(3)); var fns = {}; for (const n of ["a", "b"]) fns[n] = x => n + x; print(fns.a(1), fns.b(2)); function p(a) { { let a2 = a; var g = () => a2 + a; } a = 10; return g(); } print(p(1));
//# getters and setters
var o = { _v: 1, get v() { return this._v * 2; }, set v(x) { this._v = x; }, get only() { return 1; }, set wo(x) { } }; o.v = 5; print(o.v, o._v, o.wo); o.only = 3; print(o.only); (function () { "use strict"; try { o.only = 3; } catch (e) { print(e.message); } })(); o.v++; print(o.v); var c = Object.create(o); c.v = 7; print(c._v, o._v, Object.keys(c).join()); print(Object.keys(o).join());
//# strict mode
(function () { "use strict"; try { undeclared = 1; } catch (e) { print(e.name, e.message); } try { Object.freeze({ a: 1 }).a = 2; } catch (e) { print(e.message); } try { Object.freeze([1])[0] = 2; } catch (e) { print(e.message); } try { "abc".length = 1; } catch (e) { print(e.message); } try { (5).x = 1; } catch (e) { print(e.message); } try { Object.freeze({}).b = 1; } catch (e) { print(e.message); } })(); Object.freeze({ a: 1 }).a = 2; "abc".x = 1; undefined = 1; NaN = 2; print("sloppy ok");
//# toString of functions
function f(a, b) { return a /* c */ + b; } print(f, (x) => x * 2, class A { m() { } }, { m(a) { return 1; } }.m, { get x() { return 1; } }.x, async function* g() { }); print(Object.getOwnPropertyDescriptor({ get  x() { return 1; } }, "x").get); print(function () { }.toString(), new Function("a", "b", "return a + b"));
//# function constructor
var f = new Function("a", "b", "return a * b"); print(f(6, 7), f.name, f.length); print(new Function("return this === globalThis")(), Function("...a", "return a.length")(1, 2, 3)); try { new Function("return ]"); } catch (e) { print(e.name, e.message); }
//# spread
function f() { return arguments.length + ":" + [...arguments].join(); } var a = [1, 2]; print(f(...a), f(0, ...a, 3, ...[4]), f(...[]), f(...""), f(..."ab"), new Array(...a).length, [...a, ...a].join()); var o = { m(...x) { return this === o && x.length; } }; print(o.m(...a, ...a)); var big = []; for (var i = 0; i < 5000; i++) big[i] = i; print(f(...big).length, (function () { return arguments[4999]; })(...big)); print(((a, b, c) => a + b + c)(...[1, 2, 3, 4]));
//# tagged templates
function t(s, ...v) { return s.join("|") + "#" + v.join("|") + "#" + s.raw.join("|"); } print(t`a${1}b${2}c`, t``, t`\n${0}\x41`, t`\u{zz}${1}`); function id(s) { return s; } function get() { return id`x${1}y`; } print(get() === get(), id`x` === id`x`, Object.getOwnPropertyDescriptor(get(), 0).writable); var o = { t(s) { return this === o; } }; print(o.t`x`, new (function (s) { this.s = s; })`x`.s === undefined); print((() => t)()`q`);
//# variables of parameters and of the body
var x = 'outside', out = [];
(function (_ = out.push(() => x)) { var x = 'inside'; out.push(() => x); })();
(function (x, f = () => x) { var x; out.push(() => x + f()); x = 2; })(1);
(function (x, f = () => x) { var x = 5; out.push(() => x + f()); })(1);
(function (x, f = () => x) { out.push(() => x + f()); x = 7; })(1);
(function (x, f = () => x) { out.push(() => typeof x + f()); function x() {} })(1);
(function (a = arguments) { var arguments; out.push(() => arguments === a, () => arguments.length); })(undefined, 2);
(function (a = () => arguments) { var arguments; out.push(() => arguments === a()); arguments = 3; out.push(() => a().length); })();
(function (a = arguments) { function arguments() {} out.push(() => typeof arguments + a.length); })(undefined, 1, 2);
(function (a = arguments) { let arguments = 4; out.push(() => arguments + a.length); })(undefined, 1, 2);
(function (a = () => arguments) { let arguments = 4; out.push(() => arguments + a().length); })(undefined, 1, 2);
(function* (x, f = () => x) { var x = 9; out.push(() => [x, f()].join()); yield 1; })(1).next();
(async function (x, f = () => x) { var x = 9; out.push(() => [x, f()].join()); })(1);
(function ({ x, y: [z] }, f = () => x + z) { var x = 9, z; z++; out.push(() => [x, z, f()].join()); })({ x: 1, y: [5] });
(function (x, f = () => x) { var a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12, x = 3; out.push(() => [x, f()].join()); })(1);
((x, f = () => x) => { var x = 9; { function x2() {} } for (var x of [1, 2, 3]); out.push(() => [x, f()].join()); })(1);
(function (a, b = () => { a++; return a; }) { var a; b(); b(); out.push(() => [a, b()].join()); })(10);
(function (a, b = 1) { var a, b; a++; b++; out.push(() => [a, b, arguments[0]].join()); })(10);
(function (f = () => typeof y, y2 = 1) { let y = 1; const z = 2; class Q {} out.push(() => f()); })();
class A { static async *m(a) { } static get g() { return 1; } static /* c */ s() {} static ['x' + 1]() {} static #p() {} static p() { return this.#p.toString(); } }
print(A.m, A.s, Object.getOwnPropertyDescriptor(A, 'g').get, A.x1, A.p());
for (const f of out) { try { print(f()); } catch (e) { print(e.name); } }
//# arguments whose attributes change
(function (a, b) { arguments[0] = 5; print(a); a = 6; print(arguments[0], JSON.stringify(Object.getOwnPropertyDescriptor(arguments, 0)));
  Object.defineProperty(arguments, 0, { enumerable: false }); a = 7; print(arguments[0], Object.keys(arguments)); arguments[0] = 8; print(a, b); b = 3; print(arguments[1]);
  print(delete arguments[0], arguments[0], a); a = 9; print(arguments[0]); Object.defineProperty(arguments, 1, { configurable: false }); print(delete arguments[1]); b = 4; print(arguments[1]);
  Object.defineProperty(arguments, 1, { writable: false }); b = 5; print(arguments[1]); arguments[1] = 1; print(b, arguments[1]); })(1, 2, 3);
(function (a, b) { Object.freeze(arguments); a = 7; print(arguments[0], a, Object.isFrozen(arguments)); })(1, 2);
(function (a, b) { Object.defineProperty(arguments, 0, { get: () => 'g' }); a = 7; b = 8; print(arguments[0], arguments[1], [...arguments], Array.prototype.join.call(arguments)); })(1, 2);
(function (a, b) { Object.defineProperty(arguments, 0, { value: 'v', writable: false }); print(a); b = 8; print(arguments[0], arguments[1]); arguments[7] = 1; print(Object.keys(arguments)); a = 2; for (const k in arguments) print(k, arguments[k]); })(1, 2);
(function (a) { a = 2; arguments[5e6] = 1; a = 3; print(arguments[0], Object.keys(arguments)); arguments.length = 0; a = 4; print(arguments[0]); })(1);
//# stacks
const at = s => String(s).replace(/\(?[^ ()]*:\d+:\d+\)?/g, '@').split('\n').filter(l => !/^ {4}at (@|\S*\.)|<anonymous>/.test(l)).join('|');
function A() { Error.captureStackTrace(this, A); } function f() { return new A; }
print(at(f().stack)); const plain = {}; Error.captureStackTrace(plain); print(at(plain.stack), Object.keys(plain).length);
class E extends Error { constructor(m) { super(m); this.name = 'E'; Error.captureStackTrace(this, E); } }
print(at(new E('x').stack)); Error.stackTraceLimit = 1; (() => { print(at(new Error('q').stack)); })(); Error.stackTraceLimit = 0; print(new TypeError('none').stack); Error.stackTraceLimit = 50;
let deep = n => n ? deep(n - 1) : new Error('d'); print(deep(30).stack.split('\n').length > 30); Error.stackTraceLimit = 10;
function other() {} Error.captureStackTrace(plain, other); print(at(plain.stack));
Error.prepareStackTrace = (e, s) => { new Error('inner').stack; return s; };
const o = { m() { return new Error('z').stack; } }; let s = o.m();
print(Array.isArray(s), s[0].getFunctionName(), s[0].getTypeName(), s[0].getMethodName(), at(s[0]), s[0].isToplevel(), s[0].isConstructor(), s[0].isNative(), s[0].isEval(), s[0].getThis() === o, s[0].getFunction() === o.m);
print(typeof s[0].getFileName(), s[0].getLineNumber(), s[0].getColumnNumber() > 1, Object.keys(s[0]).length, Object.getPrototypeOf(s[0]).constructor.name);
function T() { this.s = new Error('t').stack; } s = new T().s; print(s[0].isConstructor(), s[0].getFunctionName(), at(s[0]));
(function () { 'use strict'; const s = new Error().stack; print(s[0].getThis(), s[0].getFunction(), s[0].getTypeName(), s[0].isToplevel()); })();
Error.prepareStackTrace = (e, s) => e.name + '|' + e.message + '|' + (s.length > 0); Error.stackTraceLimit = 2; try { null.x; } catch (e) { print(e.stack); }
Error.prepareStackTrace = undefined; print(at(new Error('last').stack.split('\n')[0]));
//# arguments handed on
function swap(a) { var t = a[0]; a[0] = a[1]; a[1] = t; } function f(x, y) { swap(arguments); return x + ',' + y; } print(f(1, 2));
function g(x) { Object.defineProperty(arguments, '0', { value: 9 }); return x; } print(g(1)); function h(x) { delete arguments[0]; swap(arguments); return x; } print(h(1, 2));
function k(x) { 'use strict'; swap(arguments); return x; } print(k(1, 2)); function m(x, y = 1) { swap(arguments); return x; } print(m(1, 2));
function n(x) { return (() => { swap(arguments); return x; })(); } print(n(1, 2)); function p(x) { x = 5; return Array.from(arguments).join(); } print(p(1, 2));
function q(x) { return Math.max.apply(null, arguments) + x; } print(q(1, 7)); function r(x) { new swap(arguments); return x; } print(r(1, 2)); function s(x) { (0, swap)(arguments); return x; } print(s(1, 2));
