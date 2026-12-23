// Plays notes through Web Audio, or, where a browser has none, silently.
const HAVE = typeof AudioContext === 'function', hz = n => 440 * Math.pow(2, (n - 69) / 12);
export const BAND = [
  { name: 'Whistle', about: 'plays the tune and knows it', wave: 'triangle', colour: '#e0a526', level: .8, bend: true, soft: .02 },
  { name: 'Squeezebox', about: 'long notes, short temper', wave: 'sine', colour: '#7fb0e8', level: .55, soft: .07 },
  { name: 'Tub bass', about: 'one string, two notes, no doubts', wave: 'triangle', colour: '#ee6a5c', level: .95, soft: .01, pluck: true },
  { name: 'Music box', about: 'was here before the others', wave: 'sine', colour: '#8fcf9a', level: .5, soft: .005, pluck: true }];
let ctx = null;
export const sound = () => HAVE;
export function clock() { return ctx ? ctx.currentTime : performance.now() / 1000; }
export function wake() { if (HAVE && !ctx) ctx = new AudioContext(); return ctx ? Promise.race([ctx.resume(), new Promise(y => setTimeout(y, 300))]) : Promise.resolve(); }
export function strike(who, n, at, long) {         // returns something that can be stopped
  const b = BAND[who]; if (!ctx || b.level <= 0) return { stop() {} };
  const o = new OscillatorNode(ctx, { type: b.wave, frequency: hz(n) }), g = new GainNode(ctx, { gain: 0 }), end = at + long;
  g.gain.setValueAtTime(.002, at); g.gain.linearRampToValueAtTime(b.level, at + b.soft);
  if (b.pluck) g.gain.setTargetAtTime(b.level * .08, at + b.soft, .16); else g.gain.setValueAtTime(b.level * .85, Math.max(at + b.soft, end - .05));
  g.gain.setTargetAtTime(0, end, .025); o.connect(g).connect(ctx.destination);
  if (b.bend && long > .35) { const v = new OscillatorNode(ctx, { frequency: 5.5 }), d = new GainNode(ctx, { gain: hz(n) * .007 }); v.connect(d); d.connect(o.frequency); v.start(at + .22); v.stop(end + .1); }
  o.start(at); o.stop(end + .12);
  return { stop() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .02); o.stop(ctx.currentTime + .1); } catch (e) { } } };
}
