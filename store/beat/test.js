// The strokes are looked for in the sound itself: loud where it was quiet before.
function sound(t) { return [].concat.apply([], t.h.samples.tape.map(function (b) { return Array.from(new Int16Array(b.data.buffer.slice(0, b.data.length & ~1))); })); }
module.exports = async function (t) {
  t.h.samples.tape.length = 0; t.key(' '); await t.rest(3000); t.shot('beats'); var s = sound(t), max = 0, at = [], i, last = -9999; for (i = 0; i < s.length; i++) max = Math.max(max, Math.abs(s[i])); for (i = 0; i < s.length; i++) { if (Math.abs(s[i]) > max * 0.25) { if (i - last > 3000) at.push(i); last = i; } }
  var far = at.slice(1).map(function (x, k) { return x - at[k]; }); t.check('a stroke every 0.6 seconds, exact to a hair', far.length >= 4 && far.every(function (d) { return Math.abs(d - 22050 * 0.6) <= 40; }) || far, true);
  t.key('ArrowUp'); t.key('ArrowUp'); t.key(' '); await t.rest(200); t.check('the speed is remembered', t.kept('settings.txt'), '102 4 0 1 0 440\n');
  for (i = 0; i < 5; i++) { t.h.key('t'); t.h.wait(500); } await t.rest(200); t.check('tapping sets it', Math.abs(+t.kept('settings.txt').split(' ')[0] - 120) <= 6 || t.kept('settings.txt'), true);
  t.click(394, 27); t.h.samples.tape.length = 0; t.key('2'); await t.rest(1500); t.shot('notes'); t.picture(); s = sound(t).slice(-16000); var n = 0; for (i = 1; i < s.length; i++) if (s[i - 1] < 0 && s[i] >= 0) n++; t.check('the second string of a guitar is an A of 110 Hz', Math.abs(n / (s.length / 22050) / 110 - Math.round(n / (s.length / 22050) / 110)) < 0.05 && n > 60 || n, true);
  t.key('2'); await t.rest(300); await t.again(); t.key(' '); await t.rest(1000); t.shot('again');
};
