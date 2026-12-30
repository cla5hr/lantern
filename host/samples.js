'use strict';
// Sound made of samples: 16 streams, each a queue of numbers that is played at its own rate (ports 0x64 to 0x69).
// Where nothing can be heard (Node, or a page that nobody has clicked yet) time passes all the same, so that programs
// behave alike. Conservative JavaScript: it is part of the page. `tape`, a list, keeps what was played, for tests.
var N = 16, LONGEST = 30, ONCE = 120; // seconds that may wait in a stream, and that may come at once: one byte of a slow stream becomes 192 or more here
function Samples(now) { this.now = now; this.ctx = null; this.tape = null; this.asleep = false; this.reset(); }
var P = Samples.prototype;
P.reset = function () { var i; if (this.s) for (i = 0; i < N; i++) this.drop(i); this.s = []; for (i = 0; i < N; i++) this.s.push({ rate: 8000, kind: 0, vol: 255, pan: 128, end: 0, at: 0, pos: 0, last: [0, 0], src: [], gain: null, side: null }); };
// The first click or key: from now on it can be heard. It has a clock of its own, which stands while the page is hidden.
P.unlock = function (A) {
  if (this.ctx) { if (!this.asleep && this.ctx.state === 'suspended') this.ctx.resume(); return; }
  if (!A) return;
  try { this.ctx = new A(); } catch (e) { return; }
  this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
};
P.sleep = function (on) { this.asleep = on; if (this.ctx) { if (on) this.ctx.suspend(); else this.ctx.resume(); } };
P.live = function () { return this.ctx !== null && (this.asleep || this.ctx.state === 'running'); };
P.open = function (i, rate, kind) { // kind: 0 one byte (128 = silence), 1 sixteen bits, 2 sixteen bits left and right
  var s = this.s[i]; this.drop(i);
  s.rate = Math.max(1000, Math.min(rate, 96000)); s.kind = kind; s.pos = 0; s.last = [0, 0]; this.level(i, 255, 128);
};
P.level = function (i, vol, pan) {
  var s = this.s[i]; s.vol = vol; s.pan = pan;
  if (s.gain) { s.gain.gain.setTargetAtTime(vol / 255, this.ctx.currentTime, 0.005); if (s.side) s.side.pan.setTargetAtTime(Math.max(-1, (pan - 128) / 127), this.ctx.currentTime, 0.005); }
};
P.left = function (i) { // frames that still wait
  var s = this.s[i];
  return Math.floor((this.live() ? Math.max(0, s.at / this.ctx.sampleRate - this.ctx.currentTime) : Math.max(0, s.end - this.now()) / 1000) * s.rate);
};
P.write = function (i, b) { // → bytes taken: all or nothing
  var s = this.s[i], size = s.kind === 2 ? 4 : s.kind === 1 ? 2 : 1, n = Math.floor(b.length / size), t = this.now();
  if (!n || n > ONCE * s.rate || this.left(i) > LONGEST * s.rate) return 0;
  s.end = Math.max(s.end, t);
  if (this.tape) this.tape.push({ stream: i, at: s.end, rate: s.rate, kind: s.kind, vol: s.vol, pan: s.pan, data: new Uint8Array(b) });
  s.end += n / s.rate * 1000;
  if (this.live()) this.play(s, b, n);
  return n * size;
};
P.play = function (s, b, n) {
  var c = this.ctx, R = c.sampleRate, step = s.rate / R, two = s.kind === 2, m = Math.ceil((n - s.pos) / step), ch, k, q, x, x0, x1, f, src, buf, d, last;
  function at(j) { var o; if (s.kind === 0) return (b[j] - 128) / 128; o = (two ? j * 4 + ch * 2 : j * 2); return ((b[o] | b[o + 1] << 8) << 16 >> 16) / 32768; }
  if (m > 0) {
    buf = c.createBuffer(two ? 2 : 1, m, R);
    for (ch = 0; ch < (two ? 2 : 1); ch++) { // between two samples there is a straight line, also from one block to the next
      d = buf.getChannelData(ch); last = s.last[ch];
      for (k = 0; k < m; k++) { x = s.pos + k * step; q = Math.floor(x); f = x - q; x0 = q > 0 ? at(q - 1) : last; x1 = q < n ? at(q) : 0; d[k] = x0 + (x1 - x0) * f; }
      s.last[ch] = at(n - 1);
    }
    if (!s.gain) {
      s.gain = c.createGain(); s.gain.gain.value = s.vol / 255;
      if (c.createStereoPanner) { s.side = c.createStereoPanner(); s.side.pan.value = Math.max(-1, (s.pan - 128) / 127); s.gain.connect(s.side); s.side.connect(this.master); } else s.gain.connect(this.master);
    }
    src = c.createBufferSource(); src.buffer = buf; src.connect(s.gain);
    k = c.currentTime * R; if (s.at < k) s.at = Math.ceil(k + R * 0.008);
    src.start(s.at / R); s.at += m; s.src.push(src);
    src.onended = function () { var j = s.src.indexOf(src); if (j >= 0) s.src.splice(j, 1); };
  }
  s.pos = s.pos + m * step - n;
};
P.drop = function (i) { // what waits is forgotten
  var s = this.s[i], l = s.src; s.src = []; s.end = 0; s.at = 0; s.last = [0, 0];
  l.forEach(function (x) { try { x.stop(); } catch (e) { } });
};
module.exports = { Samples: Samples, N: N };
