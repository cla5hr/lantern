'use strict';
// Listening in numbers. The sound calls of a game are caught with their times and turned into samples
// the way host/shell.js plays them: four voices, the wave forms of the browser, a gain that follows
// in 4 ms, a quarter of everything at the end. From the samples come levels as the ear weighs them.
//   node tests/os/games_sound.js [game...]      prints a table; nothing is written
var fs = require('fs'), Cpu = require('../../host/cpu.js').Cpu, G = require('./games_run.js'), RATE = 22050, calls = null, now = 0;
Object.defineProperty(Cpu.prototype, 'onSys', { configurable: true, get: function () { return this._sys || null; }, set: function (f) {
  this._sys = f && function (n) { var M = this.M32, c = n === 70 && calls ? [now, M[1], M[2], M[3], M[4] / 16] : null; f.call(this, n); if (n === 6) now = M[1]; if (c) calls.push(c); };
} });
function record(game, events, o) { calls = []; now = 0; var r = G.play(game, events, o), c = calls; calls = null; if (r.error) throw new Error(game + ': ' + r.error); c.end = now; return c; }
function tone(w, p) { return w === 0 ? (p < 0.5 ? 1 : -1) : w === 1 ? 1 - 4 * Math.abs(p - 0.5) : w === 2 ? 2 * p - 1 : Math.sin(2 * Math.PI * p); }
function render(list, voices) { // [[ms, voice, wave, vol, hz]...] -> samples
  var len = Math.ceil((list.end + 300) * RATE / 1000), out = new Float32Array(len), s = 9, noise = new Float32Array(RATE), k = 1 - Math.exp(-1 / (RATE * 0.004)); for (var i = 0; i < RATE; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; noise[i] = s / 2147483648 - 1; }
  for (var v = 0; v < 4; v++) {
    if (voices && voices.indexOf(v) < 0) continue;
    var q = list.filter(function (c) { return c[1] === v; }), at = 0, g = 0, want = 0, w = 0, hz = 1, p = 0; if (!q.length) continue;
    for (i = 0; i < len; i++) {
      while (at < q.length && q[at][0] * RATE / 1000 <= i) { if (q[at][2] !== w) { g = 0; w = q[at][2]; } hz = Math.max(1, Math.min(20000, q[at][4])); want = q[at][3] / 255 * (w === 1 || w === 4 ? 1 : 0.5); at++; }
      g += (want - g) * k; if (g < 1e-5) continue;
      if (w === 3) { p += Math.max(0.05, Math.min(hz / 2000, 4)); out[i] += noise[(p | 0) % RATE] * g * 0.25; } else { p += hz / RATE; p -= Math.floor(p); out[i] += tone(w, p) * g * 0.25; }
    }
  }
  return out;
}
var N = 2048, re = new Float64Array(N), im = new Float64Array(N), AW = []; for (var i = 1; i < N / 2; i++) { var f2 = Math.pow(i * RATE / N, 2), a = 148693636 * f2 * f2 / ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636)) * 1.2589; AW[i] = a * a; }
function fft() {
  for (var i = 1, j = 0; i < N; i++) { for (var b = N >> 1; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (var n = 2; n <= N; n <<= 1) { var c = Math.cos(-2 * Math.PI / n), s = Math.sin(-2 * Math.PI / n), h = n >> 1; for (i = 0; i < N; i += n) { var x = 1, y = 0; for (j = i; j < i + h; j++) { var u = re[j + h] * x - im[j + h] * y, w = re[j + h] * y + im[j + h] * x; re[j + h] = re[j] - u; im[j + h] = im[j] - w; re[j] += u; im[j] += w; t = x * c - y * s; y = x * s + y * c; x = t; } } }
}
function levels(x) { // dB(A) below full scale for every window of 93 ms that is not silent
  var out = []; for (var at = 0; at + N <= x.length; at += N) { var p = 0; for (var i = 0; i < N; i++) { re[i] = x[at + i] * (1 - Math.cos(2 * Math.PI * i / N)); im[i] = 0; p += Math.abs(x[at + i]); } if (p < 0.02) continue; fft(); p = 0; for (i = 1; i < N / 2; i++) p += (re[i] * re[i] + im[i] * im[i]) * AW[i]; out.push(10 * Math.log10(2 * p / N / N / 1.5 + 1e-12)); } return out;
}
function mean(l) { var s = 0; l.forEach(function (v) { s += Math.pow(10, v / 10); }); return l.length ? 10 * Math.log10(s / l.length) : -120; }
function part(l, k) { l = l.slice().sort(function (a, b) { return a - b; }); return l.length ? l[Math.min(l.length - 1, Math.floor(l.length * k))] : -120; }
function peak(x) { var m = 0; for (var i = 0; i < x.length; i++) { var a = Math.abs(x[i]); if (a > m) m = a; } return m; }
function rough(list) { // share of the time with two tones in which they are a half tone, a whole tone less than an octave or a tritone apart
  var on = [0, 0, 0, 0], at = 0, both = 0, bad = 0; list.concat([[list.end, 0, 0, 0, 0]]).forEach(function (c) { var h = on.filter(Boolean), d = c[0] - at; at = c[0]; if (h.length === 2) { var k = Math.abs(Math.round(12 * Math.log2(h[0] / h[1]))) % 12; both += d; if (k === 1 || k === 11 || k === 6) bad += d; } on[c[1]] = c[3] > 8 && c[2] !== 3 ? c[4] : 0; }); return both ? bad / both : 0;
}
function song(game) { // the song as it is written: parts, their lengths in steps, the order
  var src = fs.readFileSync(G.GAMES[game], 'utf8'), m = /const SONG = Song \{([^}]*)\}/.exec(src); if (!m) return null;
  function field(n) { return (new RegExp('\\b' + n + ': "([^"]*)"').exec(m[1]) || [])[1]; }
  function parts(t) { return t.split('/').map(function (p) { var len = 4, sum = 0, bad = null; p.split(/[\s|]+/).filter(Boolean).forEach(function (w) { var q = /^(?:_|[a-g][#b]?\d)(?::(\d+))?$/.exec(w); if (!q) { bad = w; return; } if (q[1]) len = +q[1]; sum += len; }); return { len: sum, bad: bad }; }); }
  function line(p, order) { return order.split('').map(function (c) { var q = c === '-' ? p[0] : p[c.charCodeAt(0) - 97]; return q ? q.len : -1; }); }
  var lead = parts(field('lead')), bass = parts(field('bass')); return { step: +/step: (\d+)/.exec(m[1])[1], lead: lead, bass: bass, over: line(lead, field('order')), under: line(bass, field('under')) };
}
function music(game, secs) { return record(game, [{ frames: secs * 50 }, { close: true }], { root: G.root('snd_' + game) }); }
function effects(game, n) { // the same random hands as in games_random.js, without music
  var d = G.root('snd_' + game); fs.writeFileSync(d + '/home/.games/player.txt', 'music 0\n'); var s = 5, ev = [{ frames: 1 }, { key: 'Enter' }, { frames: 2 }], keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'x', 'z', '1', '2', '3', 'e', 'h', 'd'];
  function r(k) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % k; }
  for (var i = 0; i < (n || 260); i++) { var p = [40 + r(G.SIZE[game][0] - 80), 50 + r(G.SIZE[game][1] - 90)]; if (r(3)) { var k = keys[r(keys.length)]; ev.push({ key: k }); if (r(2)) { var c = k.length === 1 ? k.charCodeAt(0) : { ArrowLeft: 256, ArrowRight: 257, ArrowUp: 258, ArrowDown: 259, Enter: 13 }[k]; ev.push({ raw: [1, 0, 0, 0, c, 0, 0, 0] }, { frames: 14 }, { raw: [2, 0, 0, 0, c, 0, 0, 0] }); } } else ev.push(r(2) ? { click: p } : { drag: p.concat([40 + r(G.SIZE[game][0] - 80), 50 + r(G.SIZE[game][1] - 90)]) }); ev.push({ frames: 6 }); }
  return record(game, ev.concat([{ close: true }]), { root: d });
}
function measure(game, secs, n) {
  var m = music(game, secs || 45), a = render(m), e = effects(game, n), b = render(e), la = levels(a), lb = levels(b);
  return { music: mean(la), peak: Math.max(peak(a), peak(b)), rough: rough(m), effects: part(lb, 0.9), loudest: part(lb, 1), calls: e.length };
}
module.exports = { record: record, render: render, levels: levels, mean: mean, song: song, measure: measure, rough: rough };
if (require.main === module) {
  var want = process.argv.slice(2); if (!want.length) want = Object.keys(G.GAMES).filter(function (g) { return g !== 'laurels'; });
  console.log('game        music dBA  effects dBA  loudest  peak   rough  calls'); want.forEach(function (g) { var r = measure(g); console.log(g.padEnd(12) + [r.music.toFixed(1), r.effects.toFixed(1), r.loudest.toFixed(1), r.peak.toFixed(2), (r.rough * 100).toFixed(1) + '%', r.calls].map(function (v) { return String(v).padStart(8); }).join('  ')); var s = song(g); console.log('            lead ' + s.over.join(' ') + ' | bass ' + s.under.join(' ')); });
}
