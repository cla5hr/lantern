//# literals
print(/a+b/.test("caab"), /[/]\/x/.source, String(/a/gimsuyd), /(?<y>\d{4})-(?<m>\d\d)/.exec("on 2020-12").groups.y); const f = () => /x/; print(f() === f(), f().lastIndex);
for (let i = 0; i < 2; i++) { const r = /o/g; r.test("foo"); print(r.lastIndex); }
//# regex or division
var a = 8, g = 2, i = 1; print(a /g/ i, a / 2 / 2, (a) / 2, [4][0] / 2); if (a) /x/.test("x"); var o = { a: 1 }; print(o.a / 2, a++ / 2, `${a}` / 3); { } /y/.test("y"); print(typeof /x/ + 1, +/1/.exec("1"), !/a/.test("b"), [/a/, /b/].length, (() => { return /z/.source; })(), a ? /q/.source : /r/.source);
//# in functions of strings
print("a1b22".replace(/\d+/g, d => `<${d}>`), "x-y_z".split(/[-_]/).join(), "aXbX".search(/X/), [..."a1b2".matchAll(/[a-z](\d)/g)].map(m => m[1]).join(), "John Smith".replace(/(?<f>\w+) (?<l>\w+)/, "$<l>, $<f>"));
//# wrong ones
for (const s of ["/(/", "/a/gg", "/a/x", "/[b-a]/", "/a**/", "/\\u{110000}/u", "/(?<n>a)(?<n>b)/", "/a", "/a\n/"]) try { eval(s); print("fine", s); } catch (e) { print(e.name, e.message); }
//# classes extending built-ins
class L extends Array { sum() { return this.reduce((a, b) => a + b, 0); } } const l = L.from([1, 2, 3]); print(l.sum(), l.map(x => x * 2) instanceof L, l.length, l.filter(x => x > 1).sum(), Array.isArray(l), new L(3).length);
class E extends TypeError { constructor(m) { super(m); this.name = "E"; } get code() { return 42; } } try { throw new E("my"); } catch (e) { print(String(e), e instanceof TypeError, e instanceof E, e.code, e.stack.includes("my")); }
class M extends Map { get(k) { return super.get(k) ?? "none"; } } const m = new M([[1, 2]]); print(m.get(1), m.get(2), m.size); class P extends Promise { } print(P.resolve(1) instanceof P, P.resolve(1).then(() => { }) instanceof P); class F extends Function { } print(new F("a", "return a + 1")(2), new F() instanceof F); class R extends RegExp { test(s) { return !super.test(s); } } print(new R("a").test("b")); class S extends String { up() { return this.toUpperCase(); } } print(new S("abc").up(), new S("abc")[1], new S("abc").length); class U extends Uint8Array { } print(new U(3).length, new U([1, 300])[1], new U(4).subarray(1) instanceof U); class D extends Date { y() { return this.getUTCFullYear(); } } print(new D(0).y()); class B extends Object { constructor() { super(); this.a = 1; } } print(new B().a, new B() instanceof B); class N extends null { static x = 1; } print(N.x); try { new N(); } catch (e) { print(e.name); }
//# new.target through natives
function T() { print(new.target === T, new.target === undefined); this.r = Reflect.construct(function () { return { t: new.target.name }; }, [], Map).t; } print(new T().r);
class A { constructor() { const a = [3, 1, 2].sort(function (x, y) { if (new.target) throw 1; return x - y; }); this.t = new.target.name; this.a = a.join(); } } class C extends A { } const c = new C(); print(c.t, c.a);
class V extends Array { constructor(...a) { print("V", new.target.name, a.length); super(...a); } } class W extends V { } print(new W(1, 2).map(x => x).constructor.name); print(Reflect.construct(Array, [2], W) instanceof W, Reflect.construct(Date, [0], V).getTime !== undefined);
const o = { toString() { return new String("a") + "b"; } }; class X { constructor(a) { this.a = `${a}`; this.b = new.target === X; } } print(new X(o).a, new X(o).b); print(new String({ toString() { return new X(1).a; } }) instanceof String);
