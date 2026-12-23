// The body of a function (N, window): see jb_lib in bind_core.tlw, and bind_far.tlw for what crosses between pages.
// Every value goes over as five plain ones: a tag, and what it needs.
//   v value | b digits (BigInt) | s name how (Symbol) | w world (a window) | o world document number kind (an object there)
const ME = N.frame(1), HERE = N.frame(9), OBJ = 0, FN = 1, ARR = 2;
const mine = [window], ids = new Map([[window, 0]]), theirs = new Map(), far = new WeakMap(), windows = new Map();
const known = {}; for (const k of Object.getOwnPropertyNames(Symbol)) if (typeof Symbol[k] === 'symbol') known[k] = Symbol[k];
const fail = (name, text) => new window.DOMException(text, name);
const other = () => fail('SecurityError', 'Blocked: this window belongs to a page of another origin');

function enc(v, out) {
  const t = typeof v;
  if (t === 'bigint') { out.push('b', String(v), 0, 0, 0); return; }
  if (t === 'symbol') {
    for (const k in known) if (known[k] === v) { out.push('s', k, 1, 0, 0); return; }
    const k = Symbol.keyFor(v); out.push('s', k === undefined ? v.description || '' : k, k === undefined ? 2 : 0, 0, 0); return;
  }
  if (v === null || (t !== 'object' && t !== 'function')) { out.push('v', v, 0, 0, 0); return; }
  if (v === window) { out.push('w', ME, 0, 0, 0); return; }
  const f = far.get(v);
  if (f) { if (f.h === 0) out.push('w', f.w, 0, 0, 0); else out.push('o', f.w, f.s, f.h, f.k); return; }
  let i = ids.get(v);
  if (i === undefined) { i = mine.length; mine.push(v); ids.set(v, i); }
  out.push('o', ME, HERE, i, t === 'function' ? FN : Array.isArray(v) ? ARR : OBJ);
}
function dec(a, i) {
  const x = a[i + 1];
  switch (a[i]) {
    case 'v': return x;
    case 'b': return BigInt(x);
    case 's': return a[i + 2] === 1 ? known[x] : a[i + 2] === 2 ? Symbol(x) : Symbol.for(x);
    case 'w': return windowOf(x);
  }
  if (x === ME) { if (a[i + 2] !== HERE) throw fail('InvalidStateError', 'This object belongs to a page that is gone'); return mine[a[i + 3]]; }
  const key = x + '.' + a[i + 2] + '.' + a[i + 3];
  let p = theirs.get(key);
  if (!p) { p = stand({ w: x, s: a[i + 2], h: a[i + 3], k: a[i + 4] }); theirs.set(key, p); }
  return p;
}
function ask(o, op, ...values) {                    // does it over there; what is thrown there is thrown here
  const q = [op, o.h, o.s];
  for (const v of values) enc(v, q);
  const r = N.cross(o.w, q);
  if (r[0] === 'keys') return r.slice(1);
  if (r[0] === 'none') return undefined;
  if (r[0] === 'desc') { const d = { enumerable: r[1], configurable: true }; if (r[2]) { d.get = dec(r, 4); d.set = dec(r, 9); } else { d.value = dec(r, 4); d.writable = r[3]; } return d; }
  const v = dec(r, 1);
  if (r[0] === 'throw') throw v;
  return v;
}
N.hook('cross', q => {
  const r = [], done = (how, v) => { r.length = 0; r.push(how); enc(v, r); return r; };
  try {
    if (q[1] !== 0 && q[2] !== HERE) throw fail('InvalidStateError', 'This object belongs to a page that is gone');
    const o = mine[q[1]], a = [];
    for (let i = 3; i < q.length; i += 5) a.push(dec(q, i));
    switch (q[0]) {
      case 'get': return done('ok', Reflect.get(o, a[0]));
      case 'set': return done('ok', Reflect.set(o, a[0], a[1]));
      case 'has': return done('ok', Reflect.has(o, a[0]));
      case 'del': return done('ok', Reflect.deleteProperty(o, a[0]));
      case 'call': return done('ok', Reflect.apply(o, a[0], a.slice(1)));
      case 'new': return done('ok', Reflect.construct(o, a));
      case 'proto': return done('ok', Reflect.getPrototypeOf(o));
      case 'keys': return ['keys', ...Reflect.ownKeys(o).filter(k => typeof k === 'string')];
      case 'frame': return done('ok', N.frame(10, a[0]));
      case 'define': return done('ok', Reflect.defineProperty(o, a[0], a[1] ? { enumerable: a[2], configurable: a[3], get: a[4], set: a[5] } : { enumerable: a[2], configurable: a[3], value: a[4], writable: a[5] }));
      case 'desc': { const d = Reflect.getOwnPropertyDescriptor(o, a[0]); if (!d) return ['none']; const by = !('value' in d); r.push('desc', d.enumerable, by, !!d.writable); enc(by ? d.get : d.value, r); enc(by ? d.set : 0, r); return r; }
    }
  } catch (e) { return done('throw', e); }
  return done('ok', undefined);
});
const traps = f => ({
  get: (t, k) => ask(f, 'get', k),
  set: (t, k, v) => ask(f, 'set', k, v),
  has: (t, k) => ask(f, 'has', k),
  deleteProperty: (t, k) => ask(f, 'del', k),
  apply: (t, self, args) => ask(f, 'call', self, ...args),
  construct: (t, args) => ask(f, 'new', ...args),
  getPrototypeOf: () => ask(f, 'proto'),
  setPrototypeOf: () => false,
  preventExtensions: () => false,
  ownKeys: t => { const k = ask(f, 'keys'); return f.k === ARR && !k.includes('length') ? [...k, 'length'] : k; },
  getOwnPropertyDescriptor: (t, k) => { if (f.k === ARR && k === 'length') { t.length = ask(f, 'get', k); return Reflect.getOwnPropertyDescriptor(t, k); } return ask(f, 'desc', k); },
  defineProperty: (t, k, d) => { const by = 'get' in d || 'set' in d; return ask(f, 'define', k, by, !!d.enumerable, d.configurable !== false, by ? d.get : d.value, by ? d.set : d.writable !== false); }
});
function stand(f) {                                 // the stand-in for an object of another page
  const p = new Proxy(f.k === FN ? function () {}.bind() : f.k === ARR ? [] : {}, traps(f));
  far.set(p, f);
  return p;
}

// ---- windows --------------------------------------------------------------------------------------------------
// The window of a frame stays the same whatever page is in it. A page of another origin may do little with it.
function windowOf(id) {
  if (id === ME) return window;
  let p = windows.get(id);
  if (p) return p;
  const f = { w: id, s: 0, h: 0, k: OBJ }, near = () => N.frame(6, id), t = traps(f);
  const place = new Proxy({}, { set: (o, k, v) => { if (k !== 'href') throw other(); N.goFrame(id, String(v), false); return true; }, get: (o, k) => { if (k === 'replace') return u => N.goFrame(id, String(u), true); if (typeof k === 'symbol' || k === 'then') return undefined; throw other(); }, has: () => { throw other(); }, ownKeys: () => { throw other(); }, getOwnPropertyDescriptor: () => { throw other(); }, getPrototypeOf: () => null });
  const open = {
    postMessage(v, target, moved) { send(id, v, arguments.length > 1 ? target : '/'); }, close() {}, focus() {}, blur() {},
    get closed() { return N.frame(7, id); }, get length() { return N.frame(4, id); }, get opener() { return null; }, get location() { return place; },
    get parent() { return windowOf(N.frame(2, id)); }, get top() { return windowOf(N.frame(3, id)); }, get self() { return p; }, get window() { return p; }, get frames() { return p; }
  };
  p = new Proxy({}, {
    ...t,
    get(o, k) {
      if (k === 'postMessage' || k === 'closed') return open[k];
      if (typeof k === 'string' && /^\d+$/.test(k)) { const w = N.frame(5, id, +k); return w ? windowOf(w) : undefined; }
      if (near()) return ask(f, 'get', k);
      if (Object.hasOwn(open, k)) return open[k];
      if (typeof k === 'symbol' || k === 'then') return undefined;
      const w = N.frame(11, id, k); if (w) return windowOf(w);
      throw other();
    },
    set(o, k, v) { if (k === 'location') { N.goFrame(id, String(v), false); return true; } if (near()) return ask(f, 'set', k, v); throw other(); },
    has: (o, k) => { if (near()) return t.has(o, k); if (Object.hasOwn(open, k)) return true; if (typeof k === 'symbol') return false; throw other(); },
    ownKeys: o => near() ? t.ownKeys(o) : Object.keys(open),
    getOwnPropertyDescriptor: (o, k) => { if (near()) return t.getOwnPropertyDescriptor(o, k); if (Object.hasOwn(open, k)) return { value: open[k], writable: false, enumerable: false, configurable: true }; if (typeof k === 'symbol') return undefined; throw other(); },
    getPrototypeOf: o => near() ? t.getPrototypeOf(o) : null,
    defineProperty: (o, k, d) => { if (!near()) throw other(); return t.defineProperty(o, k, d); },
    deleteProperty: (o, k) => { if (!near()) throw other(); return t.deleteProperty(o, k); }
  });
  far.set(p, f); windows.set(id, p);
  return p;
}
N.hook('window', windowOf);
N.hook('element', () => ask({ w: N.frame(2, ME), s: 0, h: 0 }, 'frame', ME));

// ---- messages: a copy of the value as text --------------------------------------------------------------------
function pack(v) {
  const list = [], seen = new Map();
  const bytes = b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 4096) s += String.fromCharCode.apply(null, a.subarray(i, i + 4096)); return s; };
  const one = v => {
    switch (typeof v) {
      case 'string': case 'boolean': return v;
      case 'number': return Number.isFinite(v) && !Object.is(v, -0) ? v : { n: Object.is(v, -0) ? '-0' : String(v) };
      case 'undefined': return { u: 1 };
      case 'bigint': return { b: String(v) };
    }
    if (v === null) return null;
    if (seen.has(v)) return { r: seen.get(v) };
    const i = list.length, kind = Object.prototype.toString.call(v).slice(8, -1); seen.set(v, i); list.push(0);
    const all = o => Object.keys(o).map(k => [k, one(o[k])]);
    if (Array.isArray(v)) list[i] = ['a', v.length, all(v)];
    else if (v instanceof Date) list[i] = ['d', one(v.getTime())];
    else if (v instanceof RegExp) list[i] = ['x', v.source, v.flags];
    else if (v instanceof Map) list[i] = ['m', Array.from(v, ([a, b]) => [one(a), one(b)])];
    else if (v instanceof Set) list[i] = ['e', Array.from(v, one)];
    else if (v instanceof ArrayBuffer) list[i] = ['B', bytes(v)];
    else if (ArrayBuffer.isView(v)) list[i] = ['t', kind, one(v.buffer), v.byteOffset, v instanceof DataView ? v.byteLength : v.length];
    else if (v instanceof Error) list[i] = ['E', v.name, v.message];
    else if (v instanceof Boolean || v instanceof Number || v instanceof String || v instanceof BigInt) list[i] = ['w', one(v.valueOf())];
    else if (kind === 'ImageData') list[i] = ['i', one(v.data), v.width];
    else if (kind === 'Object' || Object.getPrototypeOf(v) === null) list[i] = ['o', all(v)];
    else throw fail('DataCloneError', kind + ' object could not be sent to another window');
    return { r: i };
  };
  const top = one(v);
  return JSON.stringify([top, list]);
}
// The text comes from the other page, and that page may have written it itself: it must not be able to name anything but these.
const VIEWS = { __proto__: null, Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, Float16Array, DataView };
const ERRORS = { __proto__: null, EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError };
function unpack(text) {
  const [top, list] = JSON.parse(text), made = [];
  const one = v => {
    if (v === null || typeof v !== 'object') return v;
    if ('n' in v) return Number(v.n);
    if ('u' in v) return undefined;
    if ('b' in v) return BigInt(v.b);
    const i = v.r >>> 0;
    if (i in made) return made[i];
    const q = list[i], put = x => made[i] = x, all = (o, l) => { for (const [k, x] of l) Object.defineProperty(o, k, { value: one(x), writable: true, enumerable: true, configurable: true }); return o; };
    switch (q[0]) {
      case 'a': return all(put(new Array(q[1])), q[2]);
      case 'o': return all(put({}), q[1]);
      case 'd': return put(new Date(one(q[1])));
      case 'x': return put(new RegExp(q[1], q[2]));
      case 'm': { const m = put(new Map()); for (const [k, x] of q[1]) m.set(one(k), one(x)); return m; }
      case 'e': { const s = put(new Set()); for (const x of q[1]) s.add(one(x)); return s; }
      case 'B': { const a = new Uint8Array(q[1].length); for (let k = 0; k < a.length; k++) a[k] = q[1].charCodeAt(k); return put(a.buffer); }
      case 't': return put(new VIEWS[q[1]](one(q[2]), q[3], q[4]));
      case 'E': { const C = ERRORS[q[1]] || Error; return put(new C(q[2])); }
      case 'w': return put(Object(one(q[1])));
      case 'i': return put(new window.ImageData(one(q[1]), q[2]));
    }
  };
  return one(top);
}
function send(id, v, target) {
  if (target && typeof target === 'object') target = target.targetOrigin;
  if (target === undefined || target === null || target === '/') target = N.frame(8);
  else if (target !== '*') { const u = N.url(String(target)); if (!u) throw fail('SyntaxError', "'" + target + "' is not a valid origin"); target = u[8]; }
  N.post(id, pack(window.structuredClone(v)), target);
}
N.hook('mail', (text, origin, from) => N.fire(window, new window.MessageEvent('message', { data: unpack(text), origin, source: N.frame(7, from) ? null : windowOf(from) })));
return {};
