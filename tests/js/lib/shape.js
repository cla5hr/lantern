// Walks all standard global objects and prints one line for each object and each property: kind, prototype, attributes,
// function names and lengths. Node and Flit must print the same, apart from what builtins.test.js lists as left out.
(function () {
  var seen = new Map(), out = [], g = globalThis;
  var NAMES = ['Object','Function','Array','String','Number','Boolean','Symbol','BigInt','Math','JSON','Date','RegExp','Map','Set','WeakMap','WeakSet','WeakRef','FinalizationRegistry','ArrayBuffer','Int8Array','Uint8Array','Uint8ClampedArray','Int16Array','Uint16Array','Int32Array','Uint32Array','Float32Array','Float64Array','BigInt64Array','BigUint64Array','DataView','Promise','Proxy','Reflect','Iterator','Error','TypeError','RangeError','SyntaxError','ReferenceError','EvalError','URIError','AggregateError','eval','parseInt','parseFloat','isNaN','isFinite','encodeURI','encodeURIComponent','decodeURI','decodeURIComponent','escape','unescape','globalThis','NaN','Infinity','undefined'];
  var gen = Object.getPrototypeOf(function* () {}), agen = Object.getPrototypeOf(async function* () {});
  var extra = { ArrayIterator: Object.getPrototypeOf([][Symbol.iterator]()), StringIterator: Object.getPrototypeOf(''[Symbol.iterator]()), MapIterator: Object.getPrototypeOf(new Map().keys()), SetIterator: Object.getPrototypeOf(new Set().keys()), RegExpStringIterator: Object.getPrototypeOf('a'.matchAll(/a/g)), Generator: Object.getPrototypeOf(Object.getPrototypeOf((function* () {})())), AsyncGenerator: Object.getPrototypeOf(Object.getPrototypeOf((async function* () {})())), TypedArray: Object.getPrototypeOf(Int8Array), WrapIterator: Object.getPrototypeOf(Iterator.from({ next() {} })), HelperIterator: Object.getPrototypeOf([].values().map(function (x) { return x; })), ThrowTypeError: Object.getOwnPropertyDescriptor(function () { 'use strict'; return arguments; }(), 'callee').get };
  function text(k) { return typeof k === 'symbol' ? k.toString() : k; }
  function describe(v) {
    if (typeof v === 'function') return 'function ' + JSON.stringify(v.name) + '/' + v.length;
    if (typeof v === 'object' && v) return 'object';
    return typeof v === 'symbol' ? v.toString() : typeof v + ' ' + String(v);
  }
  function walk(path, o) {
    if (seen.has(o)) return; seen.set(o, path);
    var p = Object.getPrototypeOf(o), line = path + ' : ' + typeof o + ' ' + Object.prototype.toString.call(o) + ' proto ' + (p === null ? 'null' : p === Object.prototype ? 'Object.prototype' : p === Function.prototype ? 'Function.prototype' : seen.get(p) || 'other') + (Object.isExtensible(o) ? '' : ' fixed');
    out.push(line);
    var keys = Reflect.ownKeys(o).map(function (k) { return [text(k), k]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    keys.forEach(function (e) {
      var d = Object.getOwnPropertyDescriptor(o, e[1]), a = (d.writable ? 'w' : '-') + (d.enumerable ? 'e' : '-') + (d.configurable ? 'c' : '-');
      out.push(path + '.' + e[0] + ' ' + a + ' ' + ('value' in d ? describe(d.value) : 'get ' + describe(d.get) + ' set ' + describe(d.set)));
      if (d.value && (typeof d.value === 'object' || typeof d.value === 'function')) walk(path + '.' + e[0], d.value);
      if (d.get) walk(path + '.get ' + e[0], d.get);
      if (d.set) walk(path + '.set ' + e[0], d.set);
    });
  }
  NAMES.forEach(function (n) { var d = Object.getOwnPropertyDescriptor(g, n); if (!d) { out.push(n + ' missing'); return; } out.push('global ' + n + ' ' + (d.writable ? 'w' : '-') + (d.enumerable ? 'e' : '-') + (d.configurable ? 'c' : '-') + ' ' + (n === 'globalThis' ? '' : describe(d.value))); });
  NAMES.forEach(function (n) { var v = g[n]; if (n !== 'globalThis' && v && (typeof v === 'object' || typeof v === 'function')) walk(n, v); });
  Object.keys(extra).forEach(function (n) { walk('%' + n, extra[n]); });
  out.forEach(function (l) { print(l); });
})();
