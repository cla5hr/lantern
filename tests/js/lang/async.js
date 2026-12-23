//# order of microtasks
print("1"); Promise.resolve().then(() => print("5")).then(() => print("8"));
(async () => { print("2"); await null; print("6"); await 0; print("9"); })();
queueMicrotask(() => print("7")); print("3");
async function f() { return 1; } f().then(v => print("then", v)); print("4");
//# await values and thenables
async function f() {
  print(await 5, await "s", await Promise.resolve(7), await { then(ok) { ok("thenable"); } }, await { x: 1 }.x);
  try { await Promise.reject(new Error("no")); } catch (e) { print("caught", e.message); }
  try { await { then(ok, no) { no(3); } }; } catch (e) { print("caught", e); }
  try { await { then() { throw new TypeError("t"); } }; } catch (e) { print("caught", e.name); }
  try { await { get then() { throw 9; } }; } catch (e) { print("caught", e); }
  return "end";
}
f().then(print); print(f.name, f.length, typeof f, f.prototype, Object.prototype.toString.call(f));
//# return and finally
async function a() { try { return "try"; } finally { await null; print("finally"); } }
async function b() { try { throw 1; } catch (e) { return await Promise.resolve(e + 1); } finally { print("b finally"); } }
async function c() { for (let i = 0; i < 3; i++) { try { if (i == 1) continue; await i; print("i", i); } finally { await null; print("f", i); } } return "c"; }
async function d() { try { return Promise.reject(new Error("rejected")); } catch (e) { return "not caught here"; } }
async function e() { try { return await Promise.reject(new Error("rejected")); } catch (e) { return "caught here"; } }
a().then(print); b().then(print); c().then(print); d().then(print, x => print("d", x.message)); e().then(print);
//# ticks taken
let log = []; const p = Promise.resolve();
(async () => { await p; log.push("await promise"); })();
(async () => { return p; })().then(() => log.push("return promise"));
(async () => 1)().then(() => log.push("return value"));
(async () => { await (async () => { })(); log.push("await async"); })();
p.then(() => log.push("t1")).then(() => log.push("t2")).then(() => log.push("t3")).then(() => log.push("t4")).then(() => print(log.join("|")));
//# arrows, methods, this
const o = { v: 4, async m(x) { return this.v + await x; }, async *g() { yield this.v; }, a: async x => x * 2, async ["k" + 1]() { return "k1"; }, async: 5, get await() { return 6; } };
o.m(3).then(print); o.a(4).then(print); o.k1().then(print); print(o.async, o.await); o.g().next().then(r => print(r.value, r.done));
class A { static async s() { return this.name; } async #p() { return "private"; } q() { return this.#p(); } async inherited() { return "base " + this.x; } x = 1; }
class B extends A { async inherited() { const f = async () => await super.inherited(); return "sub " + await f(); } }
A.s().then(print); new A().q().then(print); new B().inherited().then(print);
(async function () { print(await Promise.all([1, 2, 3].map(async x => { await null; return x * x; }))); print(arguments.length); })(1, 2);
var async = 3; print(async, async
+ 1); async function
await_() { } print(typeof await_);
//# parameters
async function f(a, b = a + 1, ...r) { return [a, b, r.length]; } f(1).then(v => print(v.join())); f(1, 5, 6, 7).then(v => print(v.join()));
async function g(a = (() => { throw new Error("param"); })()) { print("never"); } g().catch(e => print("rejected", e.message));
async function h({ x }) { return x; } h().catch(e => print(e.name)); h({ x: 3 }).then(print);
//# for await
async function f() {
  for await (const x of [1, Promise.resolve(2), 3]) print(x);
  async function* g() { try { yield 1; yield Promise.resolve(2); yield 3; } finally { print("closed"); } }
  for await (const x of g()) { print("g", x); if (x == 2) break; }
  try { for await (const x of [Promise.reject(new Error("bad"))]) print("never"); } catch (e) { print(e.message); }
  const it = { [Symbol.asyncIterator]() { let n = 0; return { async next() { return { value: n, done: n++ >= 2 }; }, async return(v) { print("return", v); return {}; } }; } };
  for await (const x of it) print("it", x);
  for await (const x of it) { print("it", x); break; }
  outer: for await (const x of it) for await (const y of it) { print(x, y); continue outer; }
  try { for await (const x of it) throw new Error("body"); } catch (e) { print(e.message); }
  try { for await (const x of 5) ; } catch (e) { print(e.name); }
  for await (const [a, b = 2] of [[1], [3, 4]]) print(a, b);
  return "done";
}
f().then(print);
//# async generators
async function* g(x) { print("start", x); try { const a = yield 1; print("a", a); const b = yield Promise.resolve(2); print("b", b); return "r"; } catch (e) { print("caught", e); yield "after"; } finally { print("fin"); } }
const i = g("x"); print(Object.prototype.toString.call(i), typeof i.next, i[Symbol.asyncIterator]() === i);
i.next("ignored").then(r => print(JSON.stringify(r))); i.next("A").then(r => print(JSON.stringify(r))); i.next("B").then(r => print(JSON.stringify(r))); i.next().then(r => print(JSON.stringify(r)));
const j = g("y"); j.next().then(r => print("j", JSON.stringify(r))); j.throw("T").then(r => print("j", JSON.stringify(r))); j.return("R").then(r => print("j", JSON.stringify(r))); j.next().then(r => print("j", JSON.stringify(r)));
const k = g("z"); k.return(Promise.resolve("early")).then(r => print("k", JSON.stringify(r))); k.throw(new Error("late")).catch(e => print("k", e.message)); k.next().then(r => print("k", JSON.stringify(r)));
//# async delegation
async function* inner() { try { yield 1; yield 2; return "inner result"; } finally { print("inner closed"); } }
async function* outer() { const r = yield* inner(); print(r); yield* [10, Promise.resolve(20)]; try { yield* (async function* () { yield 5; throw new Error("from inner"); })(); } catch (e) { print(e.message); } }
(async () => { const l = []; for await (const x of outer()) l.push(x); print(l.join()); const o = outer(); await o.next(); print(JSON.stringify(await o.return("bye"))); print(JSON.stringify(await o.next())); })();
//# rejected yields and returns
async function* g() { try { yield Promise.reject(new Error("y")); } catch (e) { print("inside", e.message); } return Promise.reject(new Error("r")); }
(async () => { const i = g(); try { print(JSON.stringify(await i.next())); } catch (e) { print("outside", e.message); } print(JSON.stringify(await i.next())); })();
//# wrong receivers
const g = (async function* () { })(); const n = g.next;
n.call({}).catch(e => print(e.name)); n.call(undefined).catch(e => print(e.name));
try { new (async () => { })(); } catch (e) { print(e.message); } try { new (async function f() { })(); } catch (e) { print(e.message); }
//# many at once
(async () => { let s = 0; const work = async n => { for (let i = 0; i < n; i++) { await null; s += i; } return n; }; const r = await Promise.all(Array.from({ length: 20 }, (_, i) => work(i))); print(r.join(), s); })();
(async function deep(n) { return n ? 1 + await deep(n - 1) : 0; })(200).then(print);
//# promise helpers
const w = (ms, v) => new Promise(r => { let n = ms; (function t() { n-- ? queueMicrotask(t) : r(v); })(); });
(async () => { print(await Promise.race([w(9, "slow"), w(2, "fast")]), await Promise.any([Promise.reject(1), w(3, "any")])); print(JSON.stringify(await Promise.allSettled([1, Promise.reject(2)]))); const { promise, resolve } = Promise.withResolvers(); resolve("with"); print(await promise); await Promise.reject(4).finally(() => print("finally")).catch(e => print("still", e)); })();
//# errors keep their stack across await
async function f() { await null; null.x; } f().catch(e => print(e.message, /at f/.test(e.stack)));
//# kinds of functions
const kinds = [function () { }, function* () { }, async function () { }, async function* () { }, () => { }, async () => { }, { m() { } }.m, class { }];
for (const f of kinds) { const p = Object.getPrototypeOf(f); print(Object.prototype.toString.call(f), p === Function.prototype, p.constructor.name, "prototype" in f, Object.getOwnPropertyNames(f).filter(k => k !== "arguments" && k !== "caller").join()); }
const G = Object.getPrototypeOf(function* () { }).constructor; const g = new G("a", "yield a; yield a * 2;"); print([...g(4)].join(), String(g)); const AF = Object.getPrototypeOf(async () => { }).constructor; new AF("a", "return await a + 1")(5).then(print);
//# values of ordinary iterators that fail
const log = []; const bad = () => { const p = Promise.resolve(1); Object.defineProperty(p, 'constructor', { get() { throw new RangeError('ctor'); } }); return p; };
const it = (value, done, more) => ({ [Symbol.iterator]() { return { next() { return { value: value(), done }; }, return(v) { log.push('return ' + v); return {}; }, ...more }; } });
async function each(name, x) { try { for await (const v of x) { log.push(name + ' got ' + v); break; } log.push(name + ' end'); } catch (e) { log.push(name + ' ' + e); } }
async function* pass(x) { return yield* x; }
async function first(name, x, how, v) { const g = pass(x); try { const r = await g.next(); log.push(name + ' ' + r.value + r.done); if (how) { const q = await g[how](v); log.push(name + ' ' + q.value + q.done); } } catch (e) { log.push(name + ' ' + e); } }
(async () => {
  await each('rejected', it(() => Promise.reject(new Error('no')), false)); await each('rejected at the end', it(() => Promise.reject(new Error('no')), true));
  await each('constructor', it(bad, false)); await each('constructor at the end', it(bad, true)); await each('fine', it(() => Promise.resolve(5), false));
  await first('yield* rejected', it(() => Promise.reject(7), false)); await first('yield* constructor', it(bad, false));
  await first('no throw', it(() => 1, false), 'throw', 'x'); await first('throw', it(() => 1, false, { throw(e) { return { value: Promise.reject('t' + e), done: false }; } }), 'throw', 'x');
  await first('return', it(() => 1, false), 'return', Promise.resolve('r'));
  await first('no return', it(() => 1, false, { return: undefined }), 'return', 'r'); await first('odd return', it(() => 1, false, { return() { return 5; } }), 'return', 'x');
  await first('odd result', { [Symbol.iterator]() { return { next() { return 5; } }; } });
  print(log.join('\n'));
})();
