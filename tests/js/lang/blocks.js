//# a function in a block is also a var
print(typeof f); { print(typeof f, f()); function f() { return 1 } } print(typeof f, f());
(function () { print(typeof g); if (true) { function g() { return 2 } } print(g()); })();
(function () { print(typeof g); if (false) { function g() { } } print(typeof g); })();
(function () { print(typeof h); switch (1) { case 0: function h() { return "case" } } print(typeof h); })();
(function (p) { { function p() { } } print(typeof p); })(1);
(function () { { function q() { return 1 } q = 5; print(q); } print(typeof q); })();
(function () { { function arguments() { } } print(typeof arguments); })();
//# unless a let is in the way
(function () { { let f = 1; { function f() { } } print(f); } print(typeof f); try { f } catch (e) { print(e.message) } })();
(function () { for (let f of [1]) { { function f() { } } } print(typeof f); })();
(function () { for (let f in { a: 1 }) { { function f() { } } } print(typeof f); })();
(function () { for (let f = 0; f < 1; f++) { { function f() { } } } print(typeof f); })();
(function () { switch (0) { case 0: let f; { function f() { } } } print(typeof f); })();
(function () { try { throw {} } catch ({ f }) { { function f() { } } } print(typeof f); })();
(function () { try { throw 1 } catch (f) { { function f() { return 7 } } print(f); } print(f()); })();
(function () { let f = 1; { function f() { } } print(f); })();
(function () { { function f() { return 1 } { function f() { return 2 } } print(f()) } print(f()); })();
let top = 1; { function top() { } } print(top);
(function () { "use strict"; { function s() { } } print(typeof s); })();
(function () { { async function a() { } function* b() { } } print(typeof a, typeof b); })();
//# eval and functions in blocks
(function () { eval("{ function f() { return 1 } }"); print(f()); })();
(function () { let f = 2; eval("{ function f() { return 1 } }"); print(f); })();
(function () { var f = 2; eval("print(f); { function f() { return 1 } } print(f())"); print(f()); })();
(function (f) { eval("{ function f() { return 1 } }"); print(typeof f); })(3);
(function () { eval("let f = 5; { function f() { } } print(f)"); print(typeof f); })();
(function () { eval("for (let f of [1]) { { function f() { } } }"); print(typeof f); })();
(function () { { let f = 1; eval("{ function f() { } }"); print(f); } print(typeof f); })();
eval("{ function ge() { return 'global' } }"); print(ge(), Object.getOwnPropertyDescriptor(globalThis, "ge").configurable);
(0, eval)("if (1) { function gi() { return 'indirect' } }"); print(gi());
//# eval among the parameters
const t = f => { try { return f() } catch (e) { return e.name + ": " + e.message } };
print(t(function (a, b = eval("var a = 1; a")) { return a }));
print(t((b = eval("var arguments = 1; arguments")) => b));
print(t(function (b = eval("var c = 4; c")) { return b + typeof c }));
print(t(function (b = () => eval("var arguments = 1; arguments")) { return b() }));
//# eval in class fields
for (const s of ["arguments", "() => arguments", "function () { return arguments.length }"]) { class C { x = eval("(" + s + ")") } print(t(() => typeof new C().x)); }
class S { static y = 3; static z = eval("this.y + 1"); #p = 9; q = eval("this.#p") } print(S.z, new S().q);
print(eval(...["1 + 1", "2"]), eval(...[]), (function () { let v = 5; return eval(...["v + 1"]) })());
//# await is a name in functions inside a static block
class A { static { (() => { const await = 1; print(await) })(); (function await(await) { print(await) })(2); print((() => ({ await: 3 }))().await); var f = async () => { await 1; print("later") }; f(); } }
//# assigning to a call fails when it runs
let calls = 0; function k() { calls++ } for (const f of [() => { k() = 1 }, () => { k() += k() }, () => { k()++ }, () => { --k() }]) print(t(f), calls);
//# a generator that is left inside a pattern closes the iterator
const it = { [Symbol.iterator]() { return { i: 0, next() { return { value: this.i++, done: false } }, return() { print("closed"); return {} } } } };
function* one() { [{}[yield 1]] = it } let g = one(); print(g.next().value, JSON.stringify(g.return("r"))); g = one(); g.next(); print(JSON.stringify(g.next("k")));
g = one(); g.next(); try { g.throw("thrown") } catch (e) { print(e) }
function* two() { let [a = yield 1, b = yield 2] = [undefined, undefined]; print(a, b); [a, ...{}[yield 3]] = it } g = two(); print(g.next().value, g.next(5).value, g.next(6).value, g.return(7).value);
//# keys and this in super
class B { get v() { return "v of " + this.n } set v(x) { print("set", x) } m() { return "m" + this.n } }
class D extends B { n = 4; a() { return super["v"] + super["m"]() + super.m?.() } b() { super.v = 1; super["v"] += 2; super.v++ } }
const d = new D(); print(d.a()); d.b();
class E extends B { constructor() { try { super[print("key")] } catch (e) { print(e.message) } super(); } } new E();
const log = []; const key = { toString() { log.push("key"); return "x" } }; const ob = { x: 0 }; ob[key] ||= 1; ob[key] &&= 2; ob[key] ??= 3; print(ob.x);
//# global names are checked before any is made
print(t(() => (0, eval)("var fresh1 = 1; function undefined() {}")), typeof fresh1);
print(t(() => (0, eval)("var fresh2; function fresh3() {}; fresh3.name")), typeof fresh2, typeof fresh3);
//# half a surrogate pair in evaluated text
const half = "\uD83D", s1 = eval("'" + half + "x'"), s2 = eval("`" + half + "`"), r1 = eval("/" + half + "/"), s3 = eval("'\\" + half + "'");
print(s1.length, s1.charCodeAt(0).toString(16), s2 === half, r1.source === half, r1.test("a" + half), s3 === half, eval("'\uD83D\uDE00'").length);
print(eval("(function () { return '" + half + "' })").toString().charCodeAt(23).toString(16)); try { eval("var " + half) } catch (e) { print(e.message) }
//# functions made in the head of a loop
const fs = []; for (let i = 0, f = () => i; i < 3; i++) { if (!fs.length) fs.push(f); fs.push(() => i) } print(fs.map(f => f()).join());
for (let i = 0, up = () => { i++ }; i < 3; i++) { up(); fs.push(() => i) } print(fs.map(f => f()).join());
//# what a derived constructor may return
class D0 extends Object { constructor(v) { super(); try { return v } catch (e) { print("not here") } finally { print("left") } } }
for (const v of [undefined, { a: 1 }, 0, null]) { try { print(Object.keys(new D0(v)).join() || "itself") } catch (e) { print(e.name + ": " + e.message) } }
class D1 extends Object { constructor() { try { return } catch (e) { print("nor here") } } } try { new D1 } catch (e) { print(e.name) }
//# nested functions: nested one
(function () { { function f() { return 1 } { function f() { return 2 } } print(f()) } print(f()) })();
//# nested functions: nested, inner only runs first
(function () { print(typeof f); { { function f() { return 2 } } function f() { return 1 } print(f()) } print(f()) })();
//# nested functions: nested in if
(function () { { function g() { return 1 } if (true) { function g() { return 2 } } } print(g()) })();
//# nested functions: nested with let between
(function () { { function f() { return 1 } { let f = 3; { function f() { return 2 } } } } print(f()) })();
//# nested functions: nested in switch
(function () { switch (1) { case 1: function f() { return 1 } { function f() { return 2 } } } print(f()) })();
//# nested functions: three deep, global
{ function h() { return 1 } { function h() { return 2 } { function h() { return 3 } } } } print(h());
//# nested functions: eval
(function () { eval("{ function f() { return 1 } { function f() { return 2 } } }"); print(f()) })();
//# nested functions: async outer
(function () { { async function f() { return 1 } { function f() { return 2 } } } print(typeof f) })();
