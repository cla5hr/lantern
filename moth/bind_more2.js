// Body of a function (N, window): streams, crypto.subtle.digest and idle time. Loaded when one of the names is first used.
'use strict';
const { DOMException, Event, EventTarget } = window;
const S = Symbol('state'), tag = (C, name) => Object.defineProperty(C.prototype, Symbol.toStringTag, { value: name, configurable: true });
const promise = () => { let y, n; const p = new Promise((a, b) => { y = a; n = b; }); p.catch(() => {}); return { p, y, n }; };
const callable = (o, k) => { const f = o[k]; if (f !== undefined && typeof f !== 'function') throw new TypeError(k + ' is not a function'); return f; };

// ---- reading ------------------------------------------------------------------------------------------------------
// state: 'readable' 'closed' 'errored'; queue: [[chunk, size], …]; asks: reads that wait
class ReadableStream {
  constructor(source = {}, how = {}) {
    const s = this[S] = { state: 'readable', error: undefined, queue: [], size: 0, asks: [], reader: null, closing: false, pulling: false, again: false, started: false, used: false, source, bytes: source.type === 'bytes' };
    if (source.type !== undefined && !s.bytes) throw new TypeError('The type of a stream can only be "bytes"');
    s.pull = callable(source, 'pull'); s.cancel = callable(source, 'cancel'); s.of = how.size || (() => 1); s.high = how.highWaterMark === undefined ? s.bytes ? 0 : 1 : +how.highWaterMark;
    if (Number.isNaN(s.high) || s.high < 0) throw new RangeError('The highWaterMark is not valid');
    const c = s.ctl = Object.create(ReadableStreamDefaultController.prototype); c[S] = this;
    const begun = callable(source, 'start'), r = begun ? begun.call(source, c) : undefined;
    Promise.resolve(r).then(() => { s.started = true; pull(this); }, e => fall(this, e));
  }
  get locked() { return this[S].reader !== null; }
  getReader(o) { return new ReadableStreamDefaultReader(this); }
  cancel(why) { return this.locked ? Promise.reject(new TypeError('The stream is being read')) : stop(this, why); }
  tee() {
    const r = this.getReader(), out = [], gone = [false, false], why = [], all = promise(); let busy = false;
    const more = () => { if (busy) return; busy = true; return r.read().then(({ value, done }) => { busy = false; out.forEach((c, i) => { if (!gone[i]) done ? c.close() : c.enqueue(value); }); if (done && !(gone[0] && gone[1])) all.y(); }, e => out.forEach(c => c.error(e))); };
    const half = i => new ReadableStream({ start(c) { out[i] = c; }, pull: more, cancel(e) { gone[i] = true; why[i] = e; if (gone[0] && gone[1]) all.y(r.cancel(why)); return all.p; } });
    return [half(0), half(1)];
  }
  async pipeTo(to, { preventClose, preventAbort, preventCancel, signal } = {}) {
    const r = this.getReader(), w = to.getWriter();
    const halt = signal && (() => { if (!preventAbort) w.abort(signal.reason); if (!preventCancel) r.cancel(signal.reason); });
    if (signal) { if (signal.aborted) { halt(); throw signal.reason; } signal.addEventListener('abort', halt, { once: true }); }
    try {
      for (;;) {
        await w.ready;
        let x; try { x = await r.read(); } catch (e) { if (!preventAbort) await w.abort(e); throw e; }
        if (signal && signal.aborted) throw signal.reason;
        if (x.done) break;
        try { await w.write(x.value); } catch (e) { if (!preventCancel) await r.cancel(e); throw e; }
      }
      if (!preventClose) await w.close();
    } finally { if (signal) signal.removeEventListener('abort', halt); r.releaseLock(); w.releaseLock(); }
  }
  pipeThrough(pair, how) { this.pipeTo(pair.writable, how).catch(() => {}); return pair.readable; }
  values({ preventCancel } = {}) {
    const r = this.getReader(); let over = false;
    return { async next() { if (over) return { value: undefined, done: true }; const x = await r.read(); if (x.done) { over = true; r.releaseLock(); } return x; }, async return(v) { if (!over) { over = true; if (!preventCancel) await r.cancel(v); r.releaseLock(); } return { value: v, done: true }; }, [Symbol.asyncIterator]() { return this; } };
  }
  static from(list) { const it = list[Symbol.asyncIterator] ? list[Symbol.asyncIterator]() : list[Symbol.iterator](); return new ReadableStream({ async pull(c) { const { value, done } = await it.next(); if (done) c.close(); else c.enqueue(await value); }, async cancel(e) { if (it.return) await it.return(e); } }, { highWaterMark: 0 }); }
}
ReadableStream.prototype[Symbol.asyncIterator] = ReadableStream.prototype.values;
function pull(t) {
  const s = t[S];
  if (!s.started || s.state !== 'readable' || s.closing || !s.pull || !(s.asks.length || s.high - s.size > 0)) return;
  if (s.pulling) { s.again = true; return; }
  s.pulling = true;
  let r; try { r = s.pull.call(s.source, s.ctl); } catch (e) { fall(t, e); return; }
  Promise.resolve(r).then(() => { s.pulling = false; if (s.again) { s.again = false; pull(t); } }, e => fall(t, e));
}
function shut(t) { const s = t[S]; s.state = 'closed'; for (const a of s.asks.splice(0)) a.y({ value: undefined, done: true }); if (s.reader) s.reader[S].over.y(); }
function fall(t, e) { const s = t[S]; if (s.state !== 'readable') return; s.state = 'errored'; s.error = e; s.queue = []; s.size = 0; for (const a of s.asks.splice(0)) a.n(e); if (s.reader) s.reader[S].over.n(e); }
function stop(t, why) {
  const s = t[S]; s.used = true;
  if (s.state === 'closed') return Promise.resolve();
  if (s.state === 'errored') return Promise.reject(s.error);
  s.queue = []; s.size = 0; shut(t);
  try { return Promise.resolve(s.cancel && s.cancel.call(s.source, why)).then(() => undefined); } catch (e) { return Promise.reject(e); }
}
class ReadableStreamDefaultController {
  get desiredSize() { const s = this[S][S]; return s.state === 'errored' ? null : s.state === 'closed' ? 0 : s.high - s.size; }
  get byobRequest() { return null; }
  enqueue(x) {
    const t = this[S], s = t[S];
    if (s.state !== 'readable' || s.closing) throw new TypeError('The stream is closed');
    if (s.bytes && !ArrayBuffer.isView(x)) throw new TypeError('A stream of bytes takes only bytes');
    if (s.asks.length) s.asks.shift().y({ value: x, done: false });
    else { let n; try { n = s.bytes ? x.byteLength : +s.of(x); if (!(n >= 0) || n === Infinity) throw new RangeError('The size of a chunk is not valid'); } catch (e) { fall(t, e); throw e; } s.queue.push([x, n]); s.size += n; }
    pull(t);
  }
  close() { const t = this[S], s = t[S]; if (s.state !== 'readable' || s.closing) throw new TypeError('The stream is closed'); s.closing = true; if (!s.queue.length) shut(t); }
  error(e) { fall(this[S], e); }
}
class ReadableStreamDefaultReader {
  constructor(t) {
    if (!(t instanceof ReadableStream)) throw new TypeError('The argument is not a ReadableStream');
    if (t.locked) throw new TypeError('The stream is already being read');
    const s = t[S], over = promise(); this[S] = { t, over }; s.reader = this;
    if (s.state === 'closed') over.y(); else if (s.state === 'errored') over.n(s.error);
  }
  get closed() { return this[S].over.p; }
  read() {
    const t = this[S].t; if (!t) return Promise.reject(new TypeError('The reader has let go of its stream'));
    const s = t[S]; s.used = true;
    if (s.queue.length) { const [x, n] = s.queue.shift(); s.size -= n; if (s.closing && !s.queue.length) shut(t); else pull(t); return Promise.resolve({ value: x, done: false }); }
    if (s.state === 'closed') return Promise.resolve({ value: undefined, done: true });
    if (s.state === 'errored') return Promise.reject(s.error);
    const a = promise(); s.asks.push(a); pull(t); return a.p;
  }
  cancel(e) { const t = this[S].t; return t ? stop(t, e) : Promise.reject(new TypeError('The reader has let go of its stream')); }
  releaseLock() { const r = this[S], t = r.t; if (!t) return; r.t = null; const e = new TypeError('The reader has let go of its stream'); for (const a of t[S].asks.splice(0)) a.n(e); t[S].reader = null; r.over.n(e); }
}

// ---- writing ------------------------------------------------------------------------------------------------------
class WritableStream {
  constructor(sink = {}, how = {}) {
    const s = this[S] = { state: 'writable', error: undefined, queue: [], size: 0, writer: null, busy: true, sink, of: how.size || (() => 1), high: how.highWaterMark === undefined ? 1 : +how.highWaterMark, ready: promise(), closed: promise(), signal: new window.AbortController() };
    s.ready.y(); const ctl = s.ctl = Object.create(WritableStreamDefaultController.prototype); ctl[S] = this;
    Promise.resolve(sink.start && sink.start(ctl)).then(() => { s.busy = false; flow(this); }, e => wreck(this, e));
  }
  get locked() { return this[S].writer !== null; }
  getWriter() { return new WritableStreamDefaultWriter(this); }
  abort(e) { return this.locked ? Promise.reject(new TypeError('The stream has a writer')) : abort(this, e); }
  close() { return this.locked ? Promise.reject(new TypeError('The stream has a writer')) : finish(this); }
}
class WritableStreamDefaultController { error(e) { wreck(this[S], e); } get signal() { return this[S][S].signal.signal; } }
function wreck(t, e) { const s = t[S]; if (s.state === 'errored' || s.state === 'closed') return; s.state = 'errored'; s.error = e; for (const q of s.queue.splice(0)) q.p.n(e); s.ready.n(e); s.ready = promise(); s.ready.n(e); s.closed.n(e); }
function flow(t) {
  const s = t[S]; if (s.busy || !s.queue.length || s.state === 'errored') return;
  const q = s.queue[0], end = q.end; s.busy = true;
  let r; try { r = end ? s.sink.close && s.sink.close(s.ctl) : s.sink.write && s.sink.write(q.x, s.ctl); } catch (e) { wreck(t, e); return; }
  Promise.resolve(r).then(() => { s.busy = false; if (s.state === 'errored') { q.p.n(s.error); return; } s.queue.shift(); s.size -= q.n; q.p.y(); if (end) { s.state = 'closed'; s.closed.y(); return; } if (s.state === 'writable' && s.high - s.size > 0) s.ready.y(); flow(t); }, e => wreck(t, e));
}
function write(t, x) {
  const s = t[S]; if (s.state === 'errored') return Promise.reject(s.error); if (s.state !== 'writable') return Promise.reject(new TypeError('The stream is closed'));
  let n; try { n = +s.of(x); } catch (e) { wreck(t, e); return Promise.reject(e); }
  const p = promise(); s.queue.push({ x, n, p }); s.size += n; if (s.high - s.size <= 0) { s.ready.y(); s.ready = promise(); } flow(t); return p.p;
}
function finish(t) { const s = t[S]; if (s.state !== 'writable') return Promise.reject(s.state === 'errored' ? s.error : new TypeError('The stream is closed')); s.state = 'closing'; const p = promise(); s.queue.push({ end: true, n: 0, p }); s.ready.y(); flow(t); return p.p; }
async function abort(t, e) { const s = t[S]; if (s.state === 'closed' || s.state === 'errored') return; s.signal.abort(e); wreck(t, e); if (s.sink.abort) await s.sink.abort(e); }
class WritableStreamDefaultWriter {
  constructor(t) { if (!(t instanceof WritableStream)) throw new TypeError('The argument is not a WritableStream'); if (t.locked) throw new TypeError('The stream already has a writer'); this[S] = t; t[S].writer = this; }
  get closed() { return this[S][S].closed.p; } get ready() { return this[S][S].ready.p; } get desiredSize() { const s = this[S][S]; return s.state === 'errored' ? null : s.high - s.size; }
  write(x) { return this[S] ? write(this[S], x) : Promise.reject(new TypeError('The writer has let go of its stream')); }
  close() { return this[S] ? finish(this[S]) : Promise.reject(new TypeError('The writer has let go of its stream')); }
  abort(e) { return this[S] ? abort(this[S], e) : Promise.reject(new TypeError('The writer has let go of its stream')); }
  releaseLock() { if (this[S]) { this[S][S].writer = null; this[S] = null; } }
}
class TransformStream {
  constructor(how = {}, wq, rq) {
    let ctl; const room = { p: null };
    const readable = new ReadableStream({ start(c) { ctl = c; }, pull() { if (room.p) { room.p.y(); room.p = null; } }, cancel(e) { wreck(writable, e); } }, rq || { highWaterMark: 0 });
    const c = Object.create(TransformStreamDefaultController.prototype); c[S] = { enqueue: x => ctl.enqueue(x), size: () => ctl.desiredSize, error: e => { ctl.error(e); wreck(writable, e); }, end: () => { if (readable[S].state === 'readable' && !readable[S].closing) ctl.close(); wreck(writable, new TypeError('The stream has ended')); } };
    const writable = new WritableStream({
      start: () => how.start && how.start(c),
      async write(x) { if (!(ctl.desiredSize > 0) && !readable[S].asks.length) { room.p = promise(); await room.p.p; } try { if (how.transform) await how.transform(x, c); else ctl.enqueue(x); } catch (e) { ctl.error(e); throw e; } },
      async close() { try { if (how.flush) await how.flush(c); } catch (e) { ctl.error(e); throw e; } if (readable[S].state === 'readable' && !readable[S].closing) ctl.close(); },
      abort(e) { ctl.error(e); }
    }, wq);
    this[S] = { readable, writable };
  }
  get readable() { return this[S].readable; } get writable() { return this[S].writable; }
}
class TransformStreamDefaultController { get desiredSize() { return this[S].size(); } enqueue(x) { this[S].enqueue(x); } error(e) { this[S].error(e); } terminate() { this[S].end(); } }
class TextDecoderStream extends TransformStream { constructor(label, o) { const d = new window.TextDecoder(label, o); super({ transform(b, c) { const t = d.decode(b, { stream: true }); if (t) c.enqueue(t); }, flush(c) { const t = d.decode(); if (t) c.enqueue(t); } }); this.encoding = d.encoding; } }
class TextEncoderStream extends TransformStream { constructor() { const e = new window.TextEncoder(); super({ transform(t, c) { t = String(t); if (t) c.enqueue(e.encode(t)); } }); this.encoding = 'utf-8'; } }
class CountQueuingStrategy { constructor({ highWaterMark }) { this.highWaterMark = highWaterMark; } size() { return 1; } }
class ByteLengthQueuingStrategy { constructor({ highWaterMark }) { this.highWaterMark = highWaterMark; } size(x) { return x.byteLength; } }

// ---- crypto.subtle.digest: SHA-1 and the SHA-2 family, worked out from the first bits of roots of primes ------------
const primes = []; for (let n = 2; primes.length < 80; n++) if (primes.every(p => n % p)) primes.push(n);
function root(p, cube, bits) {                      // the first `bits` bits after the point of the square or cube root of p
  const k = cube ? 3n : 2n, x = BigInt(p) << (BigInt(bits) * k); let lo = 0n, hi = 32n << BigInt(bits);
  while (hi - lo > 1n) { const m = (lo + hi) >> 1n; if (m ** k <= x) lo = m; else hi = m; }
  return lo & ((1n << BigInt(bits)) - 1n);
}
let K32 = null, K64 = null;
function padded(b, block) {
  const n = b.length, len = Math.ceil((n + 1 + block / 8) / block) * block, m = new Uint8Array(len); m.set(b); m[n] = 128;
  new DataView(m.buffer).setBigUint64(len - 8, BigInt(n) * 8n); return new DataView(m.buffer);
}
function sha1(b) {
  const m = padded(b, 64), h = [0x67452301, 0xEFCDAB89 | 0, 0x98BADCFE | 0, 0x10325476, 0xC3D2E1F0 | 0], w = new Int32Array(80), rol = (x, n) => x << n | x >>> 32 - n;
  for (let at = 0; at < m.byteLength; at += 64) {
    for (let i = 0; i < 80; i++) w[i] = i < 16 ? m.getInt32(at + i * 4) : rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) { const t = rol(a, 5) + e + w[i] + (i < 20 ? (b & c | ~b & d) + 0x5A827999 : i < 40 ? (b ^ c ^ d) + 0x6ED9EBA1 : i < 60 ? (b & c | b & d | c & d) + 0x8F1BBCDC : (b ^ c ^ d) + 0xCA62C1D6) | 0; e = d; d = c; c = rol(b, 30); b = a; a = t; }
    [a, b, c, d, e].forEach((x, i) => { h[i] = h[i] + x | 0; });
  }
  const o = new DataView(new ArrayBuffer(20)); h.forEach((x, i) => o.setInt32(i * 4, x)); return o.buffer;
}
function sha256(b) {
  K32 = K32 || Int32Array.from(primes.slice(0, 64), p => Number(root(p, true, 32)));
  const m = padded(b, 64), h = Int32Array.from(primes.slice(0, 8), p => Number(root(p, false, 32))), w = new Int32Array(64), r = (x, n) => x >>> n | x << 32 - n;
  for (let at = 0; at < m.byteLength; at += 64) {
    for (let i = 0; i < 64; i++) if (i < 16) w[i] = m.getInt32(at + i * 4); else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (r(x, 7) ^ r(x, 18) ^ x >>> 3) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ y >>> 10); }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) { const t = k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K32[i] + w[i] | 0, u = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & b ^ a & c ^ b & c) | 0; k = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0; }
    [a, b, c, d, e, f, g, k].forEach((x, i) => { h[i] += x; });
  }
  const o = new DataView(new ArrayBuffer(32)); h.forEach((x, i) => o.setInt32(i * 4, x)); return o.buffer;
}
function sha512(b, bits) {
  K64 = K64 || primes.map(p => root(p, true, 64));
  const M = (1n << 64n) - 1n, m = padded(b, 128), h = primes.slice(bits === 384 ? 8 : 0, bits === 384 ? 16 : 8).map(p => root(p, false, 64)), w = [], r = (x, n) => (x >> n | x << 64n - n) & M;
  for (let at = 0; at < m.byteLength; at += 128) {
    for (let i = 0; i < 80; i++) if (i < 16) w[i] = m.getBigUint64(at + i * 8); else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (r(x, 1n) ^ r(x, 8n) ^ x >> 7n) + w[i - 7] + (r(y, 19n) ^ r(y, 61n) ^ y >> 6n) & M; }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 80; i++) { const t = k + (r(e, 14n) ^ r(e, 18n) ^ r(e, 41n)) + (e & f ^ (M ^ e) & g) + K64[i] + w[i], u = (r(a, 28n) ^ r(a, 34n) ^ r(a, 39n)) + (a & b ^ a & c ^ b & c); k = g; g = f; f = e; e = d + t & M; d = c; c = b; b = a; a = t + u & M; }
    [a, b, c, d, e, f, g, k].forEach((x, i) => { h[i] = h[i] + x & M; });
  }
  const o = new DataView(new ArrayBuffer(64)); h.forEach((x, i) => o.setBigUint64(i * 8, x)); return o.buffer.slice(0, bits / 8);
}
class SubtleCrypto {
  async digest(how, data) {
    const name = String(how && typeof how === 'object' ? how.name : how).toUpperCase();
    if (!ArrayBuffer.isView(data) && !(data instanceof ArrayBuffer)) throw new TypeError('The data must be an ArrayBuffer or a view of one');
    const b = ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice() : new Uint8Array(data.slice(0));
    switch (name) { case 'SHA-1': return sha1(b); case 'SHA-256': return sha256(b); case 'SHA-384': return sha512(b, 384); case 'SHA-512': return sha512(b, 512); }
    throw new DOMException("The algorithm '" + name + "' is not known here", 'NotSupportedError');
  }
}
const subtle = new SubtleCrypto();
for (const [C, n] of Object.entries({ ReadableStream, ReadableStreamDefaultReader, ReadableStreamDefaultController, WritableStream, WritableStreamDefaultWriter, WritableStreamDefaultController, TransformStream, TransformStreamDefaultController, TextDecoderStream, TextEncoderStream, SubtleCrypto })) tag(n, C);
N.hook('subtle', () => subtle); N.hook('streamUsed', s => s[S].used);
return { ReadableStream, ReadableStreamDefaultReader, ReadableStreamDefaultController, WritableStream, WritableStreamDefaultWriter, WritableStreamDefaultController, TransformStream, TransformStreamDefaultController, TextDecoderStream, TextEncoderStream, CountQueuingStrategy, ByteLengthQueuingStrategy, SubtleCrypto };
