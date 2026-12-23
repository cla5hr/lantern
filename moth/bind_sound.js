// The part of Web Audio that this computer can play: oscillators, gains and their curves. The machine has four voices that make
// a wave by themselves, so nothing is mixed here: about 80 times a second it is worked out how high and how loud each oscillator
// is at that moment, and the four loudest get a voice. What needs samples (buffers, filters, analysers) is not there at all.
'use strict';
const { DOMException, Event, EventTarget, performance, setTimeout } = window;
const S = Symbol('sound'), fail = (n, m) => new DOMException(m, n), WAVES = { square: 0, triangle: 1, sawtooth: 2, sine: 4 };
const num = (v, what) => { v = +v; if (!isFinite(v)) throw new TypeError(what + ' must be a number'); return v; };
const own = {};                                    // the constructors that scripts may not call themselves
class AudioParam {
  constructor(k, ctx, v, min, max) { if (k !== own) throw new TypeError('Illegal constructor'); Object.defineProperty(this, S, { value: { ctx, v, dflt: v, min, max, list: [], from: [] } }); }
  get value() { return at(this, this[S].ctx.currentTime); }
  set value(v) { this.setValueAtTime(num(v, 'The value'), this[S].ctx.currentTime); }
  get defaultValue() { return this[S].dflt; } get minValue() { return this[S].min; } get maxValue() { return this[S].max; }
  setValueAtTime(v, t) { return put(this, 'set', num(v, 'The value'), t); }
  linearRampToValueAtTime(v, t) { return put(this, 'line', num(v, 'The value'), t); }
  exponentialRampToValueAtTime(v, t) { v = num(v, 'The value'); if (v === 0) throw new RangeError('An exponential curve never gets to 0'); return put(this, 'exp', v, t); }
  setTargetAtTime(v, t, c) { c = num(c, 'The time constant'); if (c < 0) throw new RangeError('The time constant is negative'); return put(this, 'target', num(v, 'The value'), t, c); }
  setValueCurveAtTime(l, t, d) { l = Array.from(l, x => num(x, 'The value')); d = num(d, 'The duration'); if (l.length < 2) throw fail('InvalidStateError', 'A curve needs two values'); if (d <= 0) throw new RangeError('The duration must be more than 0'); return put(this, 'curve', l, t, d); }
  cancelScheduledValues(t) { t = num(t, 'The time'); const s = this[S]; s.list = s.list.filter(e => e.t < t); return this; }
  cancelAndHoldAtTime(t) { const v = at(this, num(t, 'The time')); this.cancelScheduledValues(t); return put(this, 'set', v, t); }
}
function put(p, how, v, t, c) {
  t = num(t, 'The time'); if (t < 0) throw new RangeError('The time is negative');
  const l = p[S].list; let i = l.length; while (i > 0 && l[i - 1].t > t) i--;
  if (i > 0 && l[i - 1].t === t && l[i - 1].how === how) l[i - 1] = { how, v, t, c }; else l.splice(i, 0, { how, v, t, c });
  while (l.length > 2 && l[1].t < p[S].ctx.currentTime - 1 && l[1].how !== 'target') p[S].v = end(l.shift(), p[S].v);         // long over
  return p;
}
const end = (e, was) => e.how === 'curve' ? e.v[e.v.length - 1] : e.how === 'target' ? was : e.v;
function at(p, t) {                                // the value of a parameter at a moment
  const s = p[S], l = s.list; let v = s.v, t0 = 0, i = 0;
  for (; i < l.length && l[i].t <= t; i++) {
    const e = l[i], next = i + 1 < l.length && l[i + 1].t <= t ? l[i + 1].t : t;
    if (e.how === 'target') v = e.c > 0 ? e.v + (v - e.v) * Math.exp(-(next - e.t) / e.c) : e.v;
    else if (e.how === 'curve') { const x = Math.min(1, (next - e.t) / e.c) * (e.v.length - 1), k = Math.min(Math.floor(x), e.v.length - 2); v = e.v[k] + (e.v[k + 1] - e.v[k]) * (x - k); }
    else v = e.v;
    t0 = e.t;
  }
  const e = l[i];
  if (e && t > t0 && e.how === 'line') v += (e.v - v) * (t - t0) / (e.t - t0); else if (e && t > t0 && e.how === 'exp' && v * e.v > 0) v *= Math.pow(e.v / v, (t - t0) / (e.t - t0));
  for (const n of s.from) v += signal(n, t, 0);     // vibrato: another oscillator moves it
  return Math.min(s.max, Math.max(s.min, v));
}
function signal(n, t, deep) {                      // what a node gives at a moment, as a number: only good for slow waves
  const s = n[S]; if (deep > 20) return 0;
  if (s.gain) { let v = 0; for (const x of s.from) v += signal(x, t, deep + 1); return v * at(s.gain, t); }
  if (!s.freq || s.t0 === null || t < s.t0 || t >= s.t1) return 0;
  const x = ((t - s.t0) * hertz(s, t)) % 1; return s.type === 'square' ? (x < .5 ? 1 : -1) : s.type === 'sawtooth' ? 2 * x - 1 : s.type === 'triangle' ? 1 - 4 * Math.abs(x - .5) : Math.sin(2 * Math.PI * x);
}
const hertz = (s, t) => at(s.freq, t) * Math.pow(2, at(s.detune, t) / 1200);
class AudioNode extends EventTarget {
  constructor(k, ctx, more) { super(); if (k !== own) throw new TypeError('Illegal constructor'); Object.defineProperty(this, S, { value: Object.assign({ ctx, to: [], from: [] }, more) }); }
  get context() { return this[S].ctx; } get numberOfInputs() { return this[S].freq ? 0 : 1; } get numberOfOutputs() { return this[S].end ? 0 : 1; }
  get channelCount() { return 2; } get channelCountMode() { return 'max'; } get channelInterpretation() { return 'speakers'; }
  connect(n) {
    if (!(n instanceof AudioNode) && !(n instanceof AudioParam)) throw new TypeError('This can only be connected to an AudioNode or an AudioParam');
    if (n[S].ctx !== this[S].ctx) throw fail('InvalidAccessError', 'The two belong to different contexts');
    if (!this[S].to.includes(n)) { this[S].to.push(n); n[S].from.push(this); }
    wake(this[S].ctx); return n instanceof AudioNode ? n : undefined;
  }
  disconnect(n) { const s = this[S]; if (n !== undefined && !s.to.includes(n)) throw fail('InvalidAccessError', 'It was not connected'); for (const x of n === undefined ? s.to.slice() : [n]) { s.to.splice(s.to.indexOf(x), 1); x[S].from.splice(x[S].from.indexOf(this), 1); } }
}
class AudioDestinationNode extends AudioNode { get maxChannelCount() { return 1; } }
class GainNode extends AudioNode {
  constructor(ctx, o) { super(own, check(ctx), { gain: null }); this[S].gain = new AudioParam(own, ctx, 1, -3.4e38, 3.4e38); if (o && o.gain !== undefined) this[S].gain.value = o.gain; }
  get gain() { return this[S].gain; }
}
class AudioScheduledSourceNode extends AudioNode {
  start(t = 0) { const s = this[S], c = s.ctx; t = num(t, 'The time'); if (t < 0) throw new RangeError('The time is negative'); if (s.t0 !== null) throw fail('InvalidStateError', 'It can only be started once'); s.t0 = Math.max(t, c.currentTime); c[S].live.add(this); if (c[S].state === 'suspended' && !c[S].held && N.acted()) c.resume(); wake(c); }
  stop(t = 0) { const s = this[S]; t = num(t, 'The time'); if (t < 0) throw new RangeError('The time is negative'); if (s.t0 === null) throw fail('InvalidStateError', 'It has not been started'); s.t1 = Math.max(t, s.ctx.currentTime); wake(s.ctx); }
  get onended() { return this[S].ended || null; } set onended(f) { const s = this[S]; if (!s.ended) this.addEventListener('ended', e => { if (s.ended) s.ended.call(this, e); }); s.ended = typeof f === 'function' ? f : null; }
}
class OscillatorNode extends AudioScheduledSourceNode {
  constructor(ctx, o) {
    super(own, check(ctx), { t0: null, t1: Infinity, type: 'sine', voice: -1 }); const s = this[S];
    s.freq = new AudioParam(own, ctx, 440, -24000, 24000); s.detune = new AudioParam(own, ctx, 0, -153600, 153600);
    if (o) { if (o.type !== undefined) this.type = o.type; if (o.frequency !== undefined) s.freq.value = o.frequency; if (o.detune !== undefined) s.detune.value = o.detune; }
  }
  get frequency() { return this[S].freq; } get detune() { return this[S].detune; } get type() { return this[S].type; }
  set type(v) { v = String(v); if (v === 'custom') throw fail('InvalidStateError', 'A wave of your own is not possible here'); if (v in WAVES) this[S].type = v; }
}
const check = c => { if (!(c instanceof BaseAudioContext)) throw new TypeError('The first argument must be an AudioContext'); return c; };
class BaseAudioContext extends EventTarget {
  constructor(k) { super(); if (k !== own) throw new TypeError('Illegal constructor'); Object.defineProperty(this, S, { value: { state: 'suspended', live: new Set(), passed: 0, since: 0, waits: [], timer: 0, held: false } }); this[S].out = new AudioDestinationNode(own, this, { end: true }); }
  get state() { return this[S].state; } get sampleRate() { return 48000; } get destination() { return this[S].out; }
  get currentTime() { const s = this[S]; return s.passed + (s.state === 'running' ? (performance.now() - s.since) / 1000 : 0); }
  createOscillator() { return new OscillatorNode(this); } createGain() { return new GainNode(this); }
}
const open = new Set();
class AudioContext extends BaseAudioContext {
  constructor() { super(own); open.add(this); if (N.acted()) turn(this, 'running'); }
  get baseLatency() { return .012; } get outputLatency() { return .012; }
  resume() { const s = this[S]; if (s.state === 'closed') return Promise.reject(fail('InvalidStateError', 'This context is closed')); s.held = false; if (s.state === 'running') return Promise.resolve(); return new Promise(y => { s.waits.push(y); if (N.acted()) turn(this, 'running'); else knock(); }); }
  suspend() { const s = this[S]; if (s.state === 'closed') return Promise.reject(fail('InvalidStateError', 'This context is closed')); s.held = true; turn(this, 'suspended'); return Promise.resolve(); }
  close() { if (this[S].state === 'closed') return Promise.reject(fail('InvalidStateError', 'This context is closed already')); turn(this, 'closed'); open.delete(this); return Promise.resolve(); }
  get onstatechange() { return this[S].on || null; } set onstatechange(f) { const s = this[S]; if (!s.on) this.addEventListener('statechange', e => { if (s.on) s.on.call(this, e); }); s.on = typeof f === 'function' ? f : null; }
}
function turn(c, state) {
  const s = c[S]; if (s.state === state) return;
  if (s.state === 'running') s.passed = c.currentTime;
  s.state = state; s.since = performance.now();
  if (state === 'running') { for (const y of s.waits.splice(0)) y(); } else for (const o of s.live) hush(o);
  N.task(() => N.fire(c, new Event('statechange'))); wake(c);
}
let knocking = false;                              // a page may make a sound once somebody has pressed something on it, not before
function knock() { if (knocking) return; knocking = true; const go = () => { if (!N.acted()) return; for (const t of ['mousedown', 'keydown', 'click']) window.removeEventListener(t, go, true); knocking = false; for (const c of open) if (c[S].state === 'suspended' && !c[S].held) turn(c, 'running'); }; for (const t of ['mousedown', 'keydown', 'click']) window.addEventListener(t, go, true); }

const voices = [null, null, null, null];
function hush(o) { const v = o[S].voice; if (v >= 0) { N.tone(v, 0, 0, 100); voices[v] = null; o[S].voice = -1; } }
function loud(n, t, deep) { let v = 0; if (n[S].end) return 1; if (deep > 20) return 0; for (const x of n[S].to) if (x instanceof AudioNode) v += loud(x, t, deep + 1) * (x[S].gain ? at(x[S].gain, t) : 1); return v; }
function wake(c) { const s = c[S]; if (s.state !== 'running' || s.timer || s.busy) return; tick(c); }
function tick(c) {
  const s = c[S], t = c.currentTime, on = []; let next = Infinity; s.timer = 0; s.busy = true;
  if (s.state === 'running') {
    for (const o of s.live) {
      const q = o[S];
      if (t >= q.t1) { hush(o); s.live.delete(o); N.task(() => N.fire(o, new Event('ended'))); continue; }
      if (t < q.t0) { next = Math.min(next, q.t0 - t); continue; }
      const v = Math.min(1, Math.abs(loud(o, t, 0))), hz = Math.abs(hertz(q, t)); next = .012;
      if (v > .002 && hz >= 16) on.push([v, hz, o]); else hush(o);
    }
    on.sort((a, b) => b[0] - a[0]); for (const x of on.splice(4)) hush(x[2]);
    for (const [v, hz, o] of on) { const q = o[S]; if (q.voice < 0) { q.voice = voices.indexOf(null); if (q.voice < 0) continue; voices[q.voice] = o; } N.tone(q.voice, WAVES[q.type], Math.max(1, Math.round(v * (q.type === 'square' || q.type === 'sawtooth' ? 150 : 230))), hz); }
  }
  s.busy = false; if (next < Infinity) s.timer = setTimeout(() => tick(c), Math.max(1, Math.min(next, 1) * 1000));
}
for (const C of [AudioParam, AudioNode, AudioDestinationNode, GainNode, AudioScheduledSourceNode, OscillatorNode, BaseAudioContext, AudioContext]) Object.defineProperty(C.prototype, Symbol.toStringTag, { value: C.name, configurable: true });
return { AudioContext, BaseAudioContext, AudioNode, AudioParam, AudioDestinationNode, AudioScheduledSourceNode, OscillatorNode, GainNode };
