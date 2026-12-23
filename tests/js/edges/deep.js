// Everything that goes down recursively, called with any amount of stack left: a RangeError is fine, the end of the program isn't
var nest = []; for (var i = 0; i < 3000; i++) nest = [nest];
var deepo = {}; for (var i = 0; i < 3000; i++) deepo = { a: deepo };
var px = {}; for (var i = 0; i < 2000; i++) px = new Proxy(px, {});
var pf = function () { return 1 }; for (var i = 0; i < 2000; i++) pf = new Proxy(pf, {});
var bf = function () { return 1 }; for (var i = 0; i < 2000; i++) bf = bf.bind(null);
var rope = 'a'; for (var i = 0; i < 20000; i++) rope = rope + 'b'; var rope2 = 'a'; for (var i = 0; i < 20000; i++) rope2 = 'b' + rope2;
var err = new Error('x'); for (var i = 0; i < 2000; i++) err = new Error('y', { cause: err });
var ops = {
  flat: () => nest.flat(Infinity), stringify: () => JSON.stringify(nest), objects: () => JSON.stringify(deepo), parse: () => JSON.parse('['.repeat(3000) + ']'.repeat(3000), (k, v) => v), text: () => String(nest), clone: () => structuredClone(nest),
  get: () => px.x, set: () => { px.x = 1 }, has: () => 'x' in px, keys: () => Object.keys(px), call: () => pf(), make: () => new pf, bound: () => bf(), boundnew: () => new bf, inst: () => ({}) instanceof bf, proto: () => Object.getPrototypeOf(px), define: () => Object.defineProperty(px, 'q', { value: 1, configurable: true }), isarr: () => Array.isArray(px), frozen: () => Object.isFrozen(px),
  rope: () => (rope + 'x').charCodeAt(5), rope2: () => ('x' + rope2).charCodeAt(5), parens: () => new Function('('.repeat(500) + '1' + ')'.repeat(500)), lists: () => (0, eval)('[1,'.repeat(500) + '1' + ']'.repeat(500)), sum: () => (0, eval)('1' + '+1'.repeat(5000)), blocks: () => (0, eval)('{'.repeat(900) + '}'.repeat(900)),
  groups: () => new RegExp('('.repeat(490) + 'a' + ')'.repeat(490)), loops: () => new RegExp('(?:'.repeat(200) + 'abc' + ')+'.repeat(200)), classes: () => new RegExp('['.repeat(190) + 'a' + ']'.repeat(190), 'v'), choice: () => /^(?:(a|b)*)*c/.exec('ababababababab'), replace: () => 'aaa'.replace(/a/g, () => 'b'), sort: () => [3, 2, 1].sort((a, b) => a - b + 0),
  date: () => new Date(0).toLocaleString(), number: () => (1.1e300).toString(7) + (123.456).toFixed(20), big: () => (3n ** 200n).toString(), norm: () => 'e\u0301'.normalize('NFC'), gen: () => [...(function* () { yield* [1, 2] })()], cls: () => { class A { #x = 1; get x() { return this.#x } } class B extends A { } return new B().x }, errs: () => { try { null.x } catch (e) { return e.stack } }, collect: () => gc(), cause: () => String(err), typed: () => new Uint8Array([1, 2, 3]).map(x => x + 1),
};
for (var name in ops) {
  var op = ops[name], cnt = 0, other = {};
  (function rec() { try { [1].forEach(rec) } catch (e) { } if (cnt < 60) { cnt++; try { op() } catch (e) { if (!/^(Maximum call stack size exceeded|Maximum nesting depth exceeded|Invalid regular expression.*too large)$/.test(e.message)) other[e.name + ': ' + e.message] = cnt } } })();
  print(name, JSON.stringify(other));
}
