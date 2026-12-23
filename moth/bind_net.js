// Body of function (N, window): URL, fetch and its relatives, XMLHttpRequest, form data, blobs, text encodings,
// aborting. Runs when one of these names is first used. N: native helpers, see moth/bind_win.tlw.
'use strict';
const S = Symbol('state');
const { document, EventTarget, ProgressEvent, Event } = window;
const tag = (C, name) => Object.defineProperty(C.prototype, Symbol.toStringTag, { value: name, configurable: true });
const fail = (name, msg) => N.error(name, msg);
// on… properties for objects made here: the function takes part as a listener from the first time it is set
function handlers(proto, names) {
  for (const type of names.split(' ')) {
    Object.defineProperty(proto, 'on' + type, {
      get() { const h = this[S].on; return h && h[type] || null; },
      set(f) {
        const h = this[S].on || (this[S].on = {});
        if (!(type in h)) this.addEventListener(type, function (e) { if (typeof h[type] === 'function' && h[type].call(this, e) === false) e.preventDefault(); });
        h[type] = typeof f === 'function' ? f : null;
      }, enumerable: true, configurable: true
    });
  }
}
function iterable(C, pairs) {                     // entries, keys, values, forEach from a function giving [[k, v], …]
  const make = (pick, name) => ({ [name]() { const self = this; let i = 0; const it = { next() { const all = pairs(self); return i < all.length ? { value: pick(all[i++]), done: false } : { value: undefined, done: true }; }, [Symbol.iterator]() { return this; } }; return it; } })[name];
  const p = C.prototype, put = (k, f) => Object.defineProperty(p, k, { value: f, writable: true, configurable: true });
  put('entries', make(e => [e[0], e[1]], 'entries')); put('keys', make(e => e[0], 'keys')); put('values', make(e => e[1], 'values'));
  put(Symbol.iterator, p.entries);
  put('forEach', function forEach(f, self) { if (typeof f !== 'function') throw new TypeError('The callback is not a function'); for (const e of pairs(this)) f.call(self, e[1], e[0], this); });
}

// ---- URL ------------------------------------------------------------------------------------------------
const PARTS = ['href', 'protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash', 'origin', 'username', 'password'];
class URLSearchParams {
  constructor(init = '') {
    const list = [];
    this[S] = { list, url: null };
    if (init !== null && (typeof init === 'object' || typeof init === 'function')) {
      if (init[Symbol.iterator] != null) {
        for (const pair of init) { const e = Array.from(pair); if (e.length !== 2) throw new TypeError('Each pair must have a name and a value'); list.push([String(e[0]), String(e[1])]); }
      } else for (const k of Object.keys(init)) list.push([k, String(init[k])]);
    } else this[S].list = parse(String(init).replace(/^\?/, ''));
  }
  get size() { return this[S].list.length; }
  append(k, v) { if (arguments.length < 2) throw new TypeError('2 arguments required'); this[S].list.push([String(k), String(v)]); changed(this); }
  delete(k, v) { k = String(k); this[S].list = this[S].list.filter(e => e[0] !== k || (v !== undefined && e[1] !== String(v))); changed(this); }
  get(k) { k = String(k); const e = this[S].list.find(e => e[0] === k); return e ? e[1] : null; }
  getAll(k) { k = String(k); return this[S].list.filter(e => e[0] === k).map(e => e[1]); }
  has(k, v) { k = String(k); return this[S].list.some(e => e[0] === k && (v === undefined || e[1] === String(v))); }
  set(k, v) {
    k = String(k); v = String(v);
    let done = false;
    this[S].list = this[S].list.filter(e => { if (e[0] !== k) return true; if (done) return false; done = true; e[1] = v; return true; });
    if (!done) this[S].list.push([k, v]);
    changed(this);
  }
  sort() { this[S].list.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); changed(this); }
  toString() { return N.queryText(this[S].list.flat()); }
}
function parse(s) { const flat = N.query(s), out = []; for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]); return out; }
function changed(p) { const u = p[S].url; if (u) u[S].parts = N.urlSet(u[S].parts[0], 6, p.toString()) || u[S].parts; }
tag(URLSearchParams, 'URLSearchParams');
iterable(URLSearchParams, p => p[S].list);

const blobs = new Map();
class URL {
  constructor(url, base) {
    if (!arguments.length) throw new TypeError('1 argument required, but only 0 present');
    const parts = N.url(String(url), base === undefined ? undefined : String(base));
    if (!parts) throw new TypeError("Failed to construct 'URL': Invalid URL");
    this[S] = { parts, query: null };
  }
  get searchParams() { const s = this[S]; if (!s.query) { s.query = new URLSearchParams(s.parts[6]); s.query[S].url = this; } return s.query; }
  toString() { return this[S].parts[0]; }
  toJSON() { return this[S].parts[0]; }
  static canParse(url, base) { return !!N.url(String(url), base === undefined ? undefined : String(base)); }
  static parse(url, base) { try { return new URL(url, base); } catch (e) { return null; } }
  static createObjectURL(b) { if (!(b instanceof Blob)) throw new TypeError('The argument is not a Blob'); return 'data:' + (b.type || 'application/octet-stream') + ';base64,' + N.base64(b[S].bytes); }
  static revokeObjectURL() {}
}
PARTS.forEach((name, i) => {
  Object.defineProperty(URL.prototype, name, {
    get() { return this[S].parts[i]; },
    set: i === 8 ? undefined : function (v) {
      const s = this[S], next = N.urlSet(s.parts[0], i, String(v));
      if (next) s.parts = next; else if (i === 0) throw new TypeError('Invalid URL');
      if (s.query && (i === 6 || i === 0)) s.query[S].list = parse(s.parts[6].slice(1));
    }, enumerable: true, configurable: true
  });
});
tag(URL, 'URL');

// ---- aborting ------------------------------------------------------------------------------------------------
let making = false;
class AbortSignal extends EventTarget {
  constructor() { if (!making) throw new TypeError('Illegal constructor'); super(); this[S] = { aborted: false, reason: undefined, on: null }; }
  get aborted() { return this[S].aborted; }
  get reason() { return this[S].reason; }
  throwIfAborted() { if (this[S].aborted) throw this[S].reason; }
  static abort(reason) { const s = signal(); abort(s, reason); return s; }
  static timeout(ms) { const s = signal(); window.setTimeout(() => abort(s, fail('TimeoutError', 'signal timed out')), ms); return s; }
  static any(list) {
    const s = signal();
    for (const x of list) if (x.aborted) { abort(s, x.reason); return s; }
    for (const x of list) x.addEventListener('abort', () => abort(s, x.reason), { once: true });
    return s;
  }
}
handlers(AbortSignal.prototype, 'abort'); tag(AbortSignal, 'AbortSignal');
function signal() { making = true; try { return new AbortSignal(); } finally { making = false; } }
function abort(s, reason) {
  if (s[S].aborted) return;
  s[S].aborted = true;
  s[S].reason = reason === undefined ? fail('AbortError', 'signal is aborted without reason') : reason;
  N.fire(s, new Event('abort'));
}
class AbortController {
  constructor() { this[S] = signal(); }
  get signal() { return this[S]; }
  abort(reason) { abort(this[S], reason); }
}
tag(AbortController, 'AbortController');

// ---- bytes, blobs, text ---------------------------------------------------------------------------------------------
function bytesOf(v) {                             // ArrayBuffer or view → Uint8Array on the same memory; else null
  if (v instanceof ArrayBuffer) return new Uint8Array(v);
  if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  return null;
}
function join(list) { let n = 0; for (const b of list) n += b.length; const out = new Uint8Array(n); n = 0; for (const b of list) { out.set(b, n); n += b.length; } return out; }
const cleanType = t => { t = t === undefined ? '' : String(t); return /[^\x20-\x7e]/.test(t) ? '' : t.toLowerCase(); };
class Blob {
  constructor(parts, options) {
    const list = [];
    if (parts !== undefined) {
      if (parts === null || typeof parts !== 'object' || parts[Symbol.iterator] == null) throw new TypeError('The parts must be a sequence');
      for (const p of parts) list.push(p instanceof Blob ? p[S].bytes : bytesOf(p) || N.utf8(options && options.endings === 'native' ? String(p).replace(/\r\n?/g, '\n') : String(p)));
    }
    this[S] = { bytes: join(list), type: cleanType(options ? options.type : undefined) };
  }
  get size() { const s = this[S]; return s.size === undefined ? s.bytes.length : s.size; }
  get type() { return this[S].type; }
  slice(a, b, type) { const r = new Blob([this[S].bytes.slice(a === undefined ? 0 : a, b === undefined ? this.size : b)]); r[S].type = cleanType(type); return r; }
  async text() { return N.text(this[S].bytes, undefined, false, true); }
  async arrayBuffer() { return this[S].bytes.slice().buffer; }
  async bytes() { return this[S].bytes.slice(); }
  stream() { return stream(this[S].bytes); }
}
tag(Blob, 'Blob');
class File extends Blob {
  constructor(parts, name, options) {
    if (arguments.length < 2) throw new TypeError('2 arguments required');
    super(parts, options);
    this[S].name = String(name); this[S].time = options && options.lastModified !== undefined ? Number(options.lastModified) : Date.now();
  }
  get name() { return this[S].name; }
  get lastModified() { return this[S].time; }
  get webkitRelativePath() { return ''; }
}
tag(File, 'File');
class FileList { get length() { return this[S].length; } item(i) { return this[S][i >>> 0] || null; } }
tag(FileList, 'FileList'); FileList.prototype[Symbol.iterator] = Array.prototype[Symbol.iterator];
// The file chosen in an <input type=file>. It is read when somebody asks for its bytes, not before.
function chosen(el) {
  const q = N.picked(el), old = el[S];
  if (old && (q ? old.key === q.join('\n') : old.key === '')) return old;
  const l = Object.create(FileList.prototype), files = [];
  if (q) {
    const f = Object.create(File.prototype); let b = null;
    f[S] = { name: q[0], size: q[1], time: q[2], type: q[3], get bytes() { return b || (b = N.pickedBytes(el) || new Uint8Array(0)); } };
    files.push(f); l[0] = f;
  }
  l[S] = files; Object.defineProperty(el, S, { value: { key: q ? q.join('\n') : '', files: l }, configurable: true });
  return el[S];
}
N.hook('files', el => chosen(el).files);
N.hook('blob', (bytes, type) => new Blob([bytes], { type }));
function stream(bytes) { let at = 0; return new window.ReadableStream({ type: 'bytes', pull(c) { if (at < bytes.length) c.enqueue(bytes.slice(at, at += 65536)); if (at >= bytes.length) c.close(); } }); }
const streamed = b => typeof b === 'object' && b !== null && Object.prototype.toString.call(b) === '[object ReadableStream]' && b instanceof window.ReadableStream;
async function gather(t) { const r = t.getReader(), l = []; let n = 0; for (;;) { const { value, done } = await r.read(); if (done) break; if (!(value instanceof Uint8Array)) throw new TypeError('A body takes only bytes'); l.push(value); n += value.length; } const o = new Uint8Array(n); n = 0; for (const x of l) { o.set(x, n); n += x.length; } return o; }
class FileReader extends EventTarget {
  constructor() { super(); this[S] = { state: 0, result: null, error: null, on: null, run: 0 }; }
  get readyState() { return this[S].state; }
  get result() { return this[S].result; }
  get error() { return this[S].error; }
  readAsText(b, label) { start(this, b, x => N.text(x, label)); }
  readAsArrayBuffer(b) { start(this, b, x => x.slice().buffer); }
  readAsDataURL(b) { start(this, b, x => 'data:' + (b.type || 'application/octet-stream') + ';base64,' + N.base64(x)); }
  readAsBinaryString(b) { start(this, b, x => N.latin(x)); }
  abort() { const s = this[S]; if (s.state !== 1) { s.result = null; return; } s.state = 2; s.result = null; s.run++; progress(this, 'abort', 0, 0); progress(this, 'loadend', 0, 0); }
}
[['EMPTY', 0], ['LOADING', 1], ['DONE', 2]].forEach(([k, v]) => { for (const o of [FileReader, FileReader.prototype]) Object.defineProperty(o, k, { value: v, enumerable: true }); });
handlers(FileReader.prototype, 'loadstart progress load abort error loadend'); tag(FileReader, 'FileReader');
function progress(t, type, loaded, total) { N.fire(t, new ProgressEvent(type, { loaded, total, lengthComputable: total > 0 })); }
function start(r, b, f) {
  if (!(b instanceof Blob)) throw new TypeError('The argument is not a Blob');
  const s = r[S];
  if (s.state === 1) throw fail('InvalidStateError', 'The reader is busy');
  s.state = 1; s.result = null; s.error = null;
  const run = ++s.run, n = b.size;
  N.task(() => {
    if (run !== s.run) return;
    progress(r, 'loadstart', 0, n);
    if (run !== s.run) return;
    s.result = f(b[S].bytes); s.state = 2;
    progress(r, 'progress', n, n); progress(r, 'load', n, n);
    if (s.state === 2) progress(r, 'loadend', n, n);
  });
}

class TextEncoder {
  get encoding() { return 'utf-8'; }
  encode(s = '') { return N.utf8(String(s)); }
  encodeInto(s, to) {
    s = String(s);
    let read = 0, written = 0;
    for (const c of s) { const b = N.utf8(c); if (written + b.length > to.length) break; to.set(b, written); written += b.length; read += c.length; }
    return { read, written };
  }
}
tag(TextEncoder, 'TextEncoder');
const LABELS = { 'utf-8': 'utf-8 utf8 unicode-1-1-utf-8 unicode11utf8 unicode20utf8 x-unicode20utf8', 'windows-1252': 'windows-1252 ascii us-ascii iso-8859-1 iso8859-1 latin1 l1 cp1252 x-cp1252', 'utf-16le': 'utf-16le utf-16 ucs-2 unicode iso-10646-ucs-2', 'utf-16be': 'utf-16be' };
class TextDecoder {
  constructor(label = 'utf-8', options = {}) {
    const name = String(label).trim().toLowerCase(), known = Object.keys(LABELS).find(k => LABELS[k].split(' ').includes(name));
    if (!known) throw new RangeError("The encoding '" + label + "' is not known");
    this[S] = { name: known, fatal: !!options.fatal, bom: !!options.ignoreBOM, rest: null, begun: false };
  }
  get encoding() { return this[S].name; }
  get fatal() { return this[S].fatal; }
  get ignoreBOM() { return this[S].bom; }
  decode(input, options) {
    const s = this[S], more = !!(options && options.stream);
    let b = input === undefined ? new Uint8Array(0) : bytesOf(input);
    if (!b) throw new TypeError('The argument is not a buffer');
    if (s.rest) { b = join([s.rest, b]); s.rest = null; }
    if (more) { const k = tail(b, s.name); if (k) { s.rest = b.slice(b.length - k); b = b.subarray(0, b.length - k); } }
    let out;
    if (s.name === 'utf-8') { out = N.text(b, undefined, s.fatal, s.bom || s.begun); if (out === null) { s.begun = false; throw new TypeError('The bytes are not valid UTF-8'); } }
    else if (s.name === 'windows-1252') out = N.text(b, 'windows-1252');
    else { const be = s.name === 'utf-16be' ? 1 : 0, u = []; for (let i = 0; i + 1 < b.length; i += 2) u.push(b[i + be] | b[i + 1 - be] << 8); if (b.length & 1) u.push(0xfffd); if (u[0] === 0xfeff && !s.bom && !s.begun) u.shift(); out = ''; for (let i = 0; i < u.length; i += 4096) out += String.fromCharCode.apply(null, u.slice(i, i + 4096)); }
    s.begun = more && (s.begun || b.length > 0);
    return out;
  }
}
tag(TextDecoder, 'TextDecoder');
function tail(b, name) {                          // bytes at the end that belong to a character still incomplete
  const n = b.length;
  if (name === 'windows-1252') return 0;
  if (name !== 'utf-8') return n & 1;
  for (let k = 1; k <= 3 && k <= n; k++) { const c = b[n - k]; if (c < 0x80) return 0; if (c >= 0xc0) return (c >= 0xf0 ? 4 : c >= 0xe0 ? 3 : 2) > k ? k : 0; }
  return 0;
}

// ---- form data --------------------------------------------------------------------------------------------------------------
class FormData {
  constructor(form, by) {
    this[S] = { list: [] };
    if (form === undefined) return;
    if (!(form instanceof window.HTMLFormElement)) throw new TypeError('The argument is not a form');
    const flat = N.formEntries(form, by === undefined ? null : by);
    let k = 0;
    const inputs = flat.includes(true) ? Array.from(form.elements).filter(e => e.localName === 'input' && e.type === 'file' && e.name && !e.matches(':disabled')) : [];
    for (let i = 0; i < flat.length; i += 3) this[S].list.push([flat[i], flat[i + 2] ? (inputs[k] && chosen(inputs[k++]).files[0]) || new File([], '', { type: 'application/octet-stream' }) : flat[i + 1]]);
    N.fire(form, new window.FormDataEvent('formdata', { formData: this, bubbles: true }));
  }
  append(k, v, name) { if (arguments.length < 2) throw new TypeError('2 arguments required'); this[S].list.push([String(k), part(v, name)]); }
  delete(k) { k = String(k); this[S].list = this[S].list.filter(e => e[0] !== k); }
  get(k) { k = String(k); const e = this[S].list.find(e => e[0] === k); return e ? e[1] : null; }
  getAll(k) { k = String(k); return this[S].list.filter(e => e[0] === k).map(e => e[1]); }
  has(k) { k = String(k); return this[S].list.some(e => e[0] === k); }
  set(k, v, name) {
    k = String(k); v = part(v, name);
    let done = false;
    this[S].list = this[S].list.filter(e => { if (e[0] !== k) return true; if (done) return false; done = true; e[1] = v; return true; });
    if (!done) this[S].list.push([k, v]);
  }
}
const part = (v, name) => v instanceof Blob ? (v instanceof File && name === undefined ? v : new File([v], name === undefined ? 'blob' : name, { type: v.type })) : String(v);
tag(FormData, 'FormData'); iterable(FormData, f => f[S].list);
N.hook('formdata', (form, by) => {                // a form is being sent: what the page makes of its entries
  const out = [];
  for (const [k, v] of new FormData(form, by || undefined)[S].list) if (v instanceof File) out.push(k, v.name, v[S].bytes, v.type, null); else out.push(k, v, null);
  return out;
});
function multipart(f) {
  const line = '----moth' + Array.from(window.crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''), out = [];
  const q = s => s.replace(/\r\n?|\n/g, '%0D%0A').replace(/"/g, '%22');
  for (const [k, v] of f[S].list) {
    let head = '--' + line + '\r\nContent-Disposition: form-data; name="' + q(k) + '"';
    if (v instanceof Blob) out.push(N.utf8(head + '; filename="' + q(v.name) + '"\r\nContent-Type: ' + (v.type || 'application/octet-stream') + '\r\n\r\n'), v[S].bytes, N.utf8('\r\n'));
    else out.push(N.utf8(head + '\r\n\r\n' + v.replace(/\r\n?|\n/g, '\r\n') + '\r\n'));
  }
  out.push(N.utf8('--' + line + '--\r\n'));
  return { bytes: join(out), type: 'multipart/form-data; boundary=' + line };
}
function encodeBody(b) {                          // → { bytes, type }
  if (b === null || b === undefined) return { bytes: null, type: '' };
  if (streamed(b)) { if (b.locked || N.call('streamUsed', b)) throw new TypeError('This stream is being read'); return { bytes: new Uint8Array(0), type: '', source: b }; }
  if (b instanceof Blob) return { bytes: b[S].bytes, type: b.type };
  if (b instanceof FormData) return multipart(b);
  if (b instanceof URLSearchParams) return { bytes: N.utf8(b.toString()), type: 'application/x-www-form-urlencoded;charset=UTF-8' };
  const raw = bytesOf(b);
  if (raw) return { bytes: raw.slice(), type: '' };
  return { bytes: N.utf8(String(b)), type: 'text/plain;charset=UTF-8' };
}

// ---- Headers, Request, Response, fetch ------------------------------------------------------------------------------------------------
const NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const trim = v => String(v).replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
function check(k, v) { if (!NAME.test(k)) throw new TypeError("'" + k + "' is not a valid header name"); if (v !== undefined && /[\0\r\n]|[^\0-\xff]/.test(v)) throw new TypeError('The header value is not valid'); }
class Headers {
  constructor(init) {
    this[S] = { map: new Map() };
    if (init === undefined) return;
    if (init === null || typeof init !== 'object') throw new TypeError('The headers must be an object');
    if (init[Symbol.iterator] != null) for (const e of init) { const p = Array.from(e); if (p.length !== 2) throw new TypeError('Each header must have a name and a value'); this.append(p[0], p[1]); }
    else for (const k of Object.keys(init)) this.append(k, init[k]);
  }
  append(k, v) { k = String(k); v = trim(v); check(k, v); k = k.toLowerCase(); const m = this[S].map; m.set(k, m.has(k) ? m.get(k) + ', ' + v : v); }
  delete(k) { check(String(k)); this[S].map.delete(String(k).toLowerCase()); }
  get(k) { check(String(k)); const v = this[S].map.get(String(k).toLowerCase()); return v === undefined ? null : v; }
  has(k) { check(String(k)); return this[S].map.has(String(k).toLowerCase()); }
  set(k, v) { k = String(k); v = trim(v); check(k, v); this[S].map.set(k.toLowerCase(), v); }
  getSetCookie() { return []; }
}
tag(Headers, 'Headers');
iterable(Headers, h => Array.from(h[S].map).sort((a, b) => a[0] < b[0] ? -1 : 1));
function headersFrom(text) { const h = new Headers(); for (const line of text.split('\n')) { const i = line.indexOf(':'); if (i > 0 && !/^set-cookie$/i.test(line.slice(0, i))) try { h.append(line.slice(0, i), line.slice(i + 1)); } catch (e) {} } return h; }
const FORBIDDEN = /^(accept-charset|accept-encoding|access-control-request-headers|access-control-request-method|connection|content-length|cookie|cookie2|date|dnt|expect|host|keep-alive|origin|referer|set-cookie|te|trailer|transfer-encoding|upgrade|user-agent|via|proxy-.*|sec-.*)$/i;
const headerText = h => { let s = ''; for (const [k, v] of h) if (!FORBIDDEN.test(k)) s += k + ': ' + v + '\r\n'; return s; };

function body(C) {                                // what Request and Response share; state: bytes (null: none), used
  const take = async (self, f) => {
    const s = self[S];
    if (s.used || (s.stream && (s.stream.locked || N.call('streamUsed', s.stream)))) throw new TypeError('The body was already read');
    if (s.source) { s.used = true; s.bytes = await gather(s.source); }
    if (s.bytes !== null) s.used = true;
    return f(s.bytes || new Uint8Array(0), s);
  };
  const m = {
    text() { return take(this, b => N.text(b)); },
    json() { return take(this, b => JSON.parse(N.text(b))); },
    arrayBuffer() { return take(this, b => b.slice().buffer); },
    bytes() { return take(this, b => b.slice()); },
    blob() { return take(this, (b, s) => new Blob([b], { type: s.headers.get('content-type') || '' })); },
    formData() { return take(this, (b, s) => readForm(b, s.headers.get('content-type') || '')); }
  };
  for (const k of Object.keys(m)) Object.defineProperty(C.prototype, k, { value: m[k], writable: true, configurable: true, enumerable: true });
  Object.defineProperty(C.prototype, 'bodyUsed', { get() { const s = this[S]; return s.used || !!(s.stream && N.call('streamUsed', s.stream)); }, enumerable: true, configurable: true });
  Object.defineProperty(C.prototype, 'headers', { get() { return this[S].headers; }, enumerable: true, configurable: true });
  Object.defineProperty(C.prototype, 'body', { get() { const s = this[S]; if (s.bytes === null) return null; if (!s.stream) s.stream = s.source || stream(s.used ? new Uint8Array(0) : s.bytes); return s.stream; }, enumerable: true, configurable: true });
}
function readForm(b, type) {
  const f = new FormData();
  if (/^application\/x-www-form-urlencoded/i.test(type)) { f[S].list = parse(N.text(b)); return f; }
  const m = /^multipart\/form-data;.*boundary=("?)([^";]+)\1/i.exec(type);
  if (!m) throw new TypeError('The body is not form data');
  for (const p of N.latin(b).split('--' + m[2]).slice(1, -1)) {
    const at = p.indexOf('\r\n\r\n'), head = N.text(N.latin(p.slice(0, at))), data = N.latin(p.slice(at + 4, -2));
    const name = /name="([^"]*)"/i.exec(head), file = /filename="([^"]*)"/i.exec(head), ct = /content-type:\s*([^\r\n]+)/i.exec(head);
    if (name) f.append(name[1], file ? new File([data], file[1], { type: ct ? ct[1] : 'text/plain' }) : N.text(data));
  }
  return f;
}
class Request {
  constructor(input, init = {}) {
    if (!arguments.length) throw new TypeError('1 argument required, but only 0 present');
    const from = input instanceof Request ? input[S] : null;
    if (init === null) init = {};
    const s = this[S] = { method: 'GET', url: '', headers: null, bytes: null, used: false, mode: 'cors', credentials: 'same-origin', cache: 'default', redirect: 'follow', referrer: 'about:client', integrity: '', keepalive: false, signal: null };
    if (from) { Object.assign(s, from, { used: false, stream: null }); if (from.bytes && init.body === undefined) { if (from.used) throw new TypeError('The body was already read'); from.used = true; } }
    else {
      const u = N.url(String(input), document.baseURI);
      if (!u) throw new TypeError("Failed to parse URL from " + input);
      if (u[9] || u[10]) throw new TypeError('The address must not contain a user name or password');
      s.url = u[0];
    }
    if (init.method !== undefined) {
      const m = String(init.method);
      if (!NAME.test(m) || /^(connect|trace|track)$/i.test(m)) throw new TypeError("'" + m + "' is not a valid HTTP method");
      s.method = /^(delete|get|head|options|post|put)$/i.test(m) ? m.toUpperCase() : m;
    }
    for (const k of ['mode', 'credentials', 'cache', 'redirect', 'referrer', 'integrity', 'keepalive']) if (init[k] !== undefined) s[k] = init[k];
    if (init.signal !== undefined) s.signal = init.signal;
    s.headers = new Headers(init.headers !== undefined ? init.headers : from ? from.headers : undefined);
    if (init.body !== undefined && init.body !== null) {
      if (s.method === 'GET' || s.method === 'HEAD') throw new TypeError('Request with GET/HEAD method cannot have body');
      const e = encodeBody(init.body);
      s.bytes = e.bytes;
      if (e.type && !s.headers.has('content-type')) s.headers.set('content-type', e.type);
    }
    if (!s.signal) s.signal = signal();
  }
  clone() { if (this[S].used) throw new TypeError('The body was already read'); const r = new Request(this[S].url); r[S] = Object.assign({}, this[S], { headers: new Headers(this[S].headers), stream: null }); return r; }
}
for (const k of ['method', 'url', 'mode', 'credentials', 'cache', 'redirect', 'referrer', 'integrity', 'keepalive', 'signal']) Object.defineProperty(Request.prototype, k, { get() { return this[S][k]; }, enumerable: true, configurable: true });
body(Request); tag(Request, 'Request');
const TEXTS = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 206: 'Partial Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 410: 'Gone', 418: "I'm a teapot", 422: 'Unprocessable Content', 429: 'Too Many Requests', 500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
class Response {
  constructor(b = null, init = {}) {
    if (init === null) init = {};
    const status = init.status === undefined ? 200 : Number(init.status) | 0;
    if (status < 200 || status > 599) throw new RangeError('The status must be between 200 and 599');
    const none = status === 204 || status === 205 || status === 304;
    if (b !== null && b !== undefined && none) throw new TypeError('A response with this status has no body');
    const e = encodeBody(b);
    this[S] = { type: 'default', url: '', redirected: false, status, statusText: init.statusText === undefined ? '' : String(init.statusText), headers: new Headers(init.headers), bytes: e.bytes, used: false, source: e.source, stream: e.source };
    if (e.type && !this[S].headers.has('content-type')) this[S].headers.set('content-type', e.type);
  }
  get ok() { return this[S].status >= 200 && this[S].status < 300; }
  clone() {
    const s = this[S], r = new Response(); if (this.bodyUsed || (s.stream && s.stream.locked)) throw new TypeError('The body was already read');
    const two = s.source ? s.source.tee() : [null, null]; if (s.source) s.source = s.stream = two[0];
    r[S] = Object.assign({}, s, { headers: new Headers(s.headers), stream: two[1], source: two[1] }); return r;
  }
  static error() { const r = new Response(); r[S].type = 'error'; r[S].status = 0; return r; }
  static redirect(url, status = 302) { if (![301, 302, 303, 307, 308].includes(status)) throw new RangeError('This is not a redirect status'); const u = N.url(String(url), document.baseURI); if (!u) throw new TypeError('Invalid URL'); return new Response(null, { status, headers: { location: u[0] } }); }
  static json(v, init = {}) { const r = new Response(JSON.stringify(v), init); if (!new Headers(init.headers).has('content-type')) r[S].headers.set('content-type', 'application/json'); return r; }
}
for (const k of ['type', 'url', 'redirected', 'status', 'statusText']) Object.defineProperty(Response.prototype, k, { get() { return this[S][k]; }, enumerable: true, configurable: true });
body(Response); tag(Response, 'Response');
const CACHE = { reload: 1, 'no-store': 1, 'no-cache': 1, 'force-cache': 2, 'only-if-cached': 2 };
function fetch(input, init) {
  return new Promise((done, bad) => {
    const q = new Request(input, init), s = q[S], sig = s.signal;
    if (sig.aborted) return bad(sig.reason);
    if (s.mode === 'same-origin' && !/^(data|blob):/.test(s.url) && N.url(s.url)[8] !== window.location.origin) return bad(new TypeError('Failed to fetch: the address belongs to another site'));
    const id = N.send(s.method, s.url, headerText(s.headers), s.bytes, CACHE[s.cache] || 0, ([error, status, headers, bytes, url, readable]) => {
      sig.removeEventListener('abort', stop);
      if (error !== null) return bad(new TypeError('Failed to fetch: ' + error));
      if (s.redirect === 'error' && readable && url.split('#')[0] !== s.url.split('#')[0]) return bad(new TypeError('Failed to fetch: the answer was a redirect'));
      const r = new Response();
      if (!readable) {
        if (s.mode !== 'no-cors') return bad(new TypeError('Failed to fetch: the server does not allow this page to read the answer'));
        Object.assign(r[S], { type: 'opaque', status: 0, bytes: null });
        return done(r);
      }
      const same = N.url(url)[8] === window.location.origin || url.startsWith('data:');
      Object.assign(r[S], { type: same ? 'basic' : 'cors', url, redirected: url.split('#')[0] !== s.url.split('#')[0], status, statusText: TEXTS[status] || '', headers: headersFrom(headers), bytes: s.method === 'HEAD' || status === 204 || status === 304 ? null : bytes });
      done(r);
    }, s.credentials === 'include' ? 3 : s.credentials === 'omit' ? 1 : 2);
    const stop = () => { N.abort(id); bad(sig.reason); };
    sig.addEventListener('abort', stop, { once: true });
  });
}

// ---- XMLHttpRequest -------------------------------------------------------------------------------------------------------------------------
class XMLHttpRequestEventTarget extends EventTarget {}
handlers(XMLHttpRequestEventTarget.prototype, 'loadstart progress abort error load timeout loadend');
class XMLHttpRequestUpload extends XMLHttpRequestEventTarget { constructor() { super(); this[S] = { on: null }; } }
class XMLHttpRequest extends XMLHttpRequestEventTarget {
  constructor() {
    super();
    this[S] = { on: null, state: 0, method: '', url: '', async: true, headers: null, sent: false, id: 0, status: 0, answer: null, bytes: null, mime: '', type: '', timeout: 0, timer: 0, credentials: false, upload: new XMLHttpRequestUpload(), result: undefined, final: '' };
  }
  open(method, url, async = true) {
    const s = this[S], m = String(method);
    if (!NAME.test(m)) throw fail('SyntaxError', "'" + m + "' is not a valid HTTP method");
    if (/^(connect|trace|track)$/i.test(m)) throw fail('SecurityError', "'" + m + "' is not allowed");
    const u = N.url(String(url), document.baseURI);
    if (!u) throw fail('SyntaxError', 'Invalid URL');
    halt(s);
    s.method = /^(delete|get|head|options|post|put)$/i.test(m) ? m.toUpperCase() : m;
    s.url = u[0]; s.async = !!async; s.headers = new Headers(); s.sent = false; s.status = 0; s.answer = null; s.bytes = null; s.result = undefined; s.final = '';
    if (s.state !== 1) { s.state = 1; state(this); }
  }
  setRequestHeader(k, v) { const s = this[S]; if (s.state !== 1 || s.sent) throw fail('InvalidStateError', 'The request is not open'); k = String(k); v = trim(v); if (!NAME.test(k)) throw fail('SyntaxError', "'" + k + "' is not a valid header name"); if (!FORBIDDEN.test(k)) s.headers.append(k, v); }
  send(b = null) {
    const s = this[S];
    if (s.state !== 1 || s.sent) throw fail('InvalidStateError', 'The request is not open');
    let e = { bytes: null, type: '' };
    if (s.method !== 'GET' && s.method !== 'HEAD') {
      e = b instanceof window.Document ? { bytes: N.utf8(b.documentElement ? b.documentElement.outerHTML : ''), type: 'text/html;charset=UTF-8' } : encodeBody(b);
      if (e.type && !s.headers.has('content-type')) s.headers.set('content-type', e.type);
    }
    s.sent = true;
    if (!s.async) { got(this, N.send(s.method, s.url, headerText(s.headers), e.bytes, 0, null, s.credentials ? 3 : 2)); if (s.failed) throw fail('NetworkError', 'The request failed: ' + s.failed); return; }
    progress(this, 'loadstart', 0, 0);
    if (s.state !== 1 || !s.sent) return;
    s.id = N.send(s.method, s.url, headerText(s.headers), e.bytes, 0, a => got(this, a), s.credentials ? 3 : 2);
    if (s.timeout > 0) s.timer = window.setTimeout(() => { halt(s); end(this, 'timeout'); }, s.timeout);
  }
  abort() { const s = this[S], busy = s.sent && s.state < 4; halt(s); if (busy && s.state >= 1) end(this, 'abort'); if (s.state === 4) { s.state = 0; s.status = 0; } }
  getResponseHeader(k) { const s = this[S]; if (!s.answer || FORBIDDEN_ANSWER.test(k)) return null; return NAME.test(String(k)) ? s.answer.get(k) : null; }
  getAllResponseHeaders() { const s = this[S]; let t = ''; if (s.answer) for (const [k, v] of s.answer) t += k + ': ' + v + '\r\n'; return t; }
  overrideMimeType(m) { if (this[S].state > 2) throw fail('InvalidStateError', 'The answer is already here'); this[S].mime = String(m); }
  get readyState() { return this[S].state; }
  get status() { return this[S].status; }
  get statusText() { return TEXTS[this[S].status] || ''; }
  get responseURL() { return this[S].final; }
  get upload() { return this[S].upload; }
  get responseType() { return this[S].type; }
  set responseType(t) { if (this[S].state > 2) throw fail('InvalidStateError', 'The answer is already here'); t = String(t); if (['', 'arraybuffer', 'blob', 'document', 'json', 'text'].includes(t)) this[S].type = t; }
  get timeout() { return this[S].timeout; }
  set timeout(v) { this[S].timeout = Number(v) || 0; }
  get withCredentials() { return this[S].credentials; }
  set withCredentials(v) { this[S].credentials = !!v; }
  get responseText() { const s = this[S]; if (s.type !== '' && s.type !== 'text') throw fail('InvalidStateError', "The value is only there if responseType is '' or 'text'"); return s.state < 3 || !s.bytes ? '' : textOf(s); }
  get responseXML() { const s = this[S]; if (s.type !== '' && s.type !== 'document') throw fail('InvalidStateError', "The value is only there if responseType is '' or 'document'"); if (s.state !== 4 || !s.bytes) return null; if (s.xml === undefined) { const t = s.mime || s.answer.get('content-type') || ''; s.xml = s.type === 'document' || /xml|html/.test(t) ? new window.DOMParser().parseFromString(textOf(s), /html/.test(t) ? 'text/html' : 'text/xml') : null; } return s.xml; }
  get response() {
    const s = this[S];
    if (s.type === '' || s.type === 'text') return this.responseText;
    if (s.state !== 4 || !s.bytes) return null;
    if (s.result === undefined) {
      if (s.type === 'arraybuffer') s.result = s.bytes.slice().buffer;
      else if (s.type === 'blob') s.result = new Blob([s.bytes], { type: s.mime || s.answer.get('content-type') || '' });
      else if (s.type === 'document') return this.responseXML;
      else try { s.result = JSON.parse(N.text(s.bytes)); } catch (e) { s.result = null; }
    }
    return s.result;
  }
}
const FORBIDDEN_ANSWER = /^set-cookie2?$/i;
handlers(XMLHttpRequest.prototype, 'readystatechange');
[XMLHttpRequestEventTarget, XMLHttpRequestUpload, XMLHttpRequest].forEach(C => tag(C, C.name));
['UNSENT', 'OPENED', 'HEADERS_RECEIVED', 'LOADING', 'DONE'].forEach((k, v) => { for (const o of [XMLHttpRequest, XMLHttpRequest.prototype]) Object.defineProperty(o, k, { value: v, enumerable: true }); });
function textOf(s) { if (s.text === undefined || s.textOf !== s.bytes) { const m = /charset\s*=\s*"?([^\s;"]+)/i.exec(s.mime || s.answer.get('content-type') || ''); s.text = N.text(s.bytes, m ? m[1] : undefined); s.textOf = s.bytes; } return s.text; }
function state(x) { N.fire(x, new Event('readystatechange')); }
function halt(s) { if (s.id) N.abort(s.id); if (s.timer) window.clearTimeout(s.timer); s.id = 0; s.timer = 0; }
function end(x, type) {                           // finished without an answer
  const s = x[S];
  s.state = 4; s.sent = false; s.status = 0; s.answer = null; s.bytes = null;
  if (!s.async) return;
  state(x); progress(s.upload, type, 0, 0); progress(x, type, 0, 0); progress(x, 'loadend', 0, 0);
}
function got(x, [error, status, headers, bytes, url, readable]) {
  const s = x[S];
  s.id = 0; halt(s); s.failed = '';
  if (error !== null || !readable) { s.failed = error || 'this page may not read the answer'; end(x, 'error'); return; }
  s.status = status; s.answer = headersFrom(headers); s.final = url.split('#')[0]; s.xml = undefined;
  if (!s.async) { s.bytes = bytes; s.state = 4; s.sent = false; state(x); return; }
  const m = s.method, u = s.url, gone = () => s.state === 0 || s.state === 1 || s.method !== m || s.url !== u || !s.sent;
  s.state = 2; state(x); if (gone()) return;
  s.bytes = bytes; s.state = 3; state(x); if (gone()) return;
  progress(x, 'progress', bytes.length, bytes.length); if (gone()) return;
  s.state = 4; s.sent = false; state(x);
  if (s.state !== 4) return;
  progress(x, 'load', bytes.length, bytes.length);
  if (s.state === 4) progress(x, 'loadend', bytes.length, bytes.length);
}
N.hook('beacon', (url, data) => { const e = encodeBody(data), u = N.url(String(url), document.baseURI); if (!u) throw new TypeError('Invalid URL'); N.send('POST', u[0], e.type ? 'content-type: ' + e.type + '\r\n' : '', e.bytes, 0, () => {}, 3); return true; });
return { URL, URLSearchParams, AbortSignal, AbortController, Blob, File, FileList, FileReader, TextEncoder, TextDecoder, FormData, Headers, Request, Response, fetch, XMLHttpRequestEventTarget, XMLHttpRequestUpload, XMLHttpRequest };
