// Prints any value in one line, the same way in every engine. Runs in front of every generated test script.
var show = (function () {
  var ownKeys = Reflect.ownKeys, desc = Object.getOwnPropertyDescriptor, protoOf = Object.getPrototypeOf, str = JSON.stringify, tagOf = Object.prototype.toString;
  var TA = protoOf(Int8Array), isNaN_ = Number.isNaN;
  function key(k) { return typeof k === 'symbol' ? '[' + String(k) + ']' : /^[A-Za-z_$][\w$]*$/.test(k) ? k : str(k); }
  function props(o, seen, depth, skip) {
    var out = [];
    ownKeys(o).forEach(function (k) {
      if (skip && skip(k)) return;
      var d = desc(o, k), mark = '';
      if (!d) return;
      if (!d.enumerable) mark += '~';
      if ('value' in d) { if (!d.writable) mark += '='; if (!d.configurable) mark += '!'; out.push(mark + key(k) + ': ' + show(d.value, seen, depth + 1)); }
      else { if (!d.configurable) mark += '!'; out.push(mark + key(k) + ': <' + (d.get ? 'get' : '') + (d.set ? 'set' : '') + '>'); }
    });
    return out;
  }
  function show(v, seen, depth) {
    seen = seen || []; depth = depth || 0;
    switch (typeof v) {
      case 'undefined': return 'undefined';
      case 'number': return v === 0 && 1 / v < 0 ? '-0' : String(v);
      case 'string': return str(v);
      case 'boolean': return String(v);
      case 'bigint': return v + 'n';
      case 'symbol': return String(v);
      case 'function': return '[function ' + str(v.name) + ' ' + v.length + ']';
    }
    if (v === null) return 'null';
    var at = seen.indexOf(v);
    if (at >= 0) return '<circle ' + (seen.length - at) + '>';
    if (depth > 6) return '…';
    seen = seen.concat([v]);
    var t = tagOf.call(v).slice(8, -1), list;
    if (Array.isArray(v)) {
      list = [];
      for (var i = 0; i < v.length && i < 200; i++) list.push(i in v ? show(v[i], seen, depth + 1) : '-');
      if (v.length > 200) list.push('… ' + v.length);
      list = list.concat(props(v, seen, depth, function (k) { return k === 'length' || typeof k === 'string' && String(k >>> 0) === k; }));
      return (Object.isFrozen(v) && v.length ? 'frozen ' : '') + '[' + list.join(', ') + ']';
    }
    if (v instanceof Error) return v.name + '(' + str(v.message) + (('cause' in v) ? ', cause ' + show(v.cause, seen, depth + 1) : '') + (v.errors ? ', ' + show(v.errors, seen, depth + 1) : '') + ')';
    if (v instanceof Map) { list = []; v.forEach(function (x, k) { list.push(show(k, seen, depth + 1) + ' => ' + show(x, seen, depth + 1)); }); return 'Map{' + list.join(', ') + '}'; }
    if (v instanceof Set) { list = []; v.forEach(function (x) { list.push(show(x, seen, depth + 1)); }); return 'Set{' + list.join(', ') + '}'; }
    if (v instanceof RegExp) return String(v) + (v.lastIndex ? '@' + v.lastIndex : '');
    if (v instanceof Date) return 'Date(' + (isNaN_(v.getTime()) ? 'invalid' : v.toISOString()) + ')';
    if (v instanceof ArrayBuffer) return 'ArrayBuffer(' + Array.from(new Uint8Array(v)).join(' ') + ')';
    if (v instanceof DataView) return 'DataView(' + v.byteOffset + ' ' + v.byteLength + ')';
    if (v instanceof TA) return v.constructor.name + '[' + Array.prototype.map.call(v, function (x) { return show(x); }).join(', ') + ']';
    if (v instanceof Promise) return 'Promise';
    list = props(v, seen, depth);
    var p = protoOf(v), name = p === null ? 'null ' : p === Object.prototype ? '' : (p.constructor && p.constructor.name || '?') + ' ';
    return name + (t !== 'Object' ? '<' + t + '>' : '') + '{' + list.join(', ') + '}';
  }
  return function (v) { return show(v); };
})();
function failure(e) { return 'throws ' + (e instanceof Error ? String(e.name + ': ' + e.message).replace(/\n/g, '\\n') : show(e)); }
function check(n, f) { var r; try { r = show(f()); } catch (e) { r = failure(e); } print(n + '\t' + r); }
var later = [];
function checkAsync(n, f) { later.push([n, f]); }
async function runLater() { for (var x of later) { var r; try { r = show(await x[1]()); } catch (e) { r = failure(e); } print(x[0] + '\t' + r); } }
// Small tools for the checks
function log() { var l = []; var f = function (x) { l.push(x); return x; }; f.list = l; return f; }
function gen(...xs) { return (function* () { yield* xs; })(); }
function attrs(o, k) { var d = Object.getOwnPropertyDescriptor(o, k); return d && [d.writable, d.enumerable, d.configurable, typeof d.get, typeof d.set].join(); }
function spy(target, l) { return new Proxy(target, new Proxy({}, { get: function (_, trap) { return function (...a) { l.push(trap + (typeof a[1] === 'string' || typeof a[1] === 'symbol' ? ' ' + String(a[1]) : '')); return Reflect[trap](...a); }; } })); }
