'use strict';
// Sound from samples: host/samples.js with a make-believe browser, and the way there through the kernel.
var S = require('../../host/samples.js').Samples, host = require('../os/kernel_host.js'), good = 0, bad = 0;
function ok(x, what) { if (x) good++; else { bad++; console.log('FAIL ' + what); } }
// a browser that writes down what is played, frame by frame
function Browser(rate) {
  var out = this.out = new Float64Array(rate * 3), self = this; this.sampleRate = rate; this.currentTime = 0; this.state = 'running'; this.playing = 0; this.destination = {};
  this.resume = function () { self.state = 'running'; }; this.suspend = function () { self.state = 'suspended'; };
  this.createGain = function () { var g = { gain: { value: 1, setTargetAtTime: function (v) { g.gain.value = v; } }, connect: function () { } }; return g; };
  this.createBuffer = function (ch, n) { var d = []; while (d.length < ch) d.push(new Float32Array(n)); return { n: n, getChannelData: function (i) { return d[i]; } }; };
  this.createBufferSource = function () { return { connect: function () { }, start: function (t) { var f = Math.round(t * rate), d = this.buffer.getChannelData(0), i; ok(Math.abs(t * rate - f) < 1e-3, 'starts between two frames'); this.at = f; for (i = 0; i < d.length; i++) out[f + i] += d[i]; self.playing++; }, stop: function () { var i; for (i = 0; i < this.buffer.n; i++) if (this.at + i > self.currentTime * rate) out[this.at + i] = 0; self.playing--; } }; };
}
var t = 0, s = new S(function () { return t; }), b, i, x, worst = 0, from;
s.open(3, 11025, 1); ok(s.write(3, tone(0, 1000)) === 2000 && s.left(3) === 1000, 'takes what it is given'); t += 50; ok(Math.abs(s.left(3) - 449) < 2, 'time passes without a loudspeaker: ' + s.left(3));
function tone(at, n) { var d = Buffer.alloc(n * 2), k; for (k = 0; k < n; k++) d.writeInt16LE(Math.round(Math.sin((at + k) * 0.05) * 20000), k * 2); return new Uint8Array(d); }
s.unlock(function () { b = new Browser(48000); return b; }); ok(b && s.live(), 'unlocked');
s.open(3, 11025, 1); for (i = 0; i < 11025; i += x) { x = 100 + i % 37; s.write(3, tone(i, x)); }
from = 0; while (!b.out[from]) from++;
for (i = 0; i < 40000; i++) { x = Math.sin((i - 1) * 11025 / 48000 * 0.05 - 0.05) * 20000 / 32768; worst = Math.max(worst, Math.abs(b.out[from + i] - x)); }
var best = 1; for (var shift = -8; shift <= 8; shift += 0.25) { var w = 0; for (i = 200; i < 40000; i++) w = Math.max(w, Math.abs(b.out[from + i] - Math.sin((i + shift) * 11025 / 48000 * 0.05) * 20000 / 32768)); best = Math.min(best, w); }
ok(best < 0.004, 'blocks don\'t fit together: ' + best);
b.currentTime = 0.5; ok(Math.abs(s.left(3) - 5600) < 200, 'the clock of the loudspeaker: ' + s.left(3)); s.sleep(true); ok(b.state === 'suspended' && s.live(), 'sleeps'); s.unlock(); ok(b.state === 'suspended', 'a hidden page stays quiet'); s.sleep(false); ok(b.state === 'running', 'wakes');
s.drop(3); ok(b.playing === 0 && s.left(3) === 0, 'stops'); for (x = 0, i = 24001; i < 90000; i++) x += Math.abs(b.out[i]); ok(x === 0, 'silence after the stop');
s.open(4, 22050, 2); x = Buffer.alloc(4 * 22050 * 20); ok(s.write(4, x) === x.length && s.write(4, x) === x.length && s.write(4, x) === 0, 'at most 30 seconds wait'); s.open(5, 1000, 0); ok(s.write(5, Buffer.alloc(200000)) === 0 && s.left(5) === 0 && s.write(5, Buffer.alloc(100000)) === 100000, 'and at most two minutes come at once: slow ones take 200 times their room'); s.drop(5);
// through the kernel
var h = host.machine({ 'apps/desktop.lx': 'tests/host/samples.tlw', 'bin/samples.lx': 'tests/host/samples.tlw' });
h.until(function () { return h.output.indexOf('end') >= 0 || h.halted; }, 20000);
if (process.argv[2]) console.log(h.output.join("\n"));
var c = host.tally(h, 17), tape = h.samples.tape; good += c[0]; bad += c[1];
ok(tape.length > 300 && tape[0].rate === 8000 && tape[0].data.length === 800 && tape[0].data[0] === 28 && Math.abs(tape[1].at - tape[0].at - 100) < 1 && tape[2].vol === 100 && tape[2].pan === 0, 'what the host got');
console.log('samples: ' + good + ' of ' + (good + bad) + ' as they should be');
process.exitCode = bad ? 1 : 0;
