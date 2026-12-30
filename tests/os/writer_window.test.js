'use strict';
// The window of Writer under a stream of senseless keys, clicks and drags, in several sizes: it may do anything but stop.    [seeds]
var fs = require('fs'), os = require('os'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var img = C.compile('apps/writer/main.tlw'), seeds = +process.argv[2] || 9, bad = 0, steps = 0, whole = 0, s;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % n; }
var WORDS = ['The keeper ', 'wrote it down. ', '- ', '1. ', '[] ', 'שלום לעולם ', 'السلام ', '漢字 ', '\n', '\n', '---\n', 'a-long-word-that-goes-on ', '42\t'];
var CTRL = 'zyxcvabiueljrvz.,'.split('').concat(['Enter', ' ', '+', '-', '0', 'Home', 'End', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Delete']), PLAIN = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Backspace', 'Delete', 'Enter', 'Escape', 'F3'];
var SIZES = [[860, 620], [360, 640], [480, 800], [1200, 500], [300, 260]];
function events(seed) {
  var e = [], i, w = 860, h = 620, r; s = seed * 7919 + 1;
  for (i = 0; i < 260; i++) {
    r = rnd(40);
    if (r < 10) e.push({ text: WORDS[rnd(WORDS.length)] }); else if (r < 17) e.push({ key: PLAIN[rnd(PLAIN.length)], mods: rnd(4) === 0 ? 1 : 0 }); else if (r < 24) e.push({ key: CTRL[rnd(CTRL.length)], mods: 2 | (rnd(4) === 0 ? 1 : 0) });
    else if (r < 27) e.push({ click: [rnd(w), 70 + rnd(h - 70)], button: rnd(8) === 0 ? 2 : 0 }, { frames: 1 }); else if (r < 31) e.push({ drag: [rnd(w), 90 + rnd(h - 90), rnd(w), 90 + rnd(h - 90)] }); else if (r < 34) e.push({ click: [rnd(w), 48] }, { frames: 1 }, rnd(2) ? { key: 'ArrowDown' } : { key: 'Escape' }, { key: 'Enter' });
    else if (r < 36) e.push({ click: [40 + rnd(230), 13] }, { frames: 1 }, { click: [40 + rnd(260), 30 + rnd(300)] }, { frames: 1 }, { key: 'Enter' }, { key: 'Escape' }); else if (r < 37) e.push({ wheel: rnd(400) - 200, at: [200, 300], mods: rnd(3) === 0 ? 2 : 0 });
    else if (r < 38) { r = SIZES[rnd(SIZES.length)]; w = r[0]; h = r[1]; e.push({ resize: r }); } else if (r < 39) e.push({ key: 'f', mods: 2 }, { text: 'the' }, { key: 'Enter' }, { key: 'Escape' }); else e.push({ key: String(rnd(4)), mods: 6 });
  }
  return e;
}
for (var k = 0; k < seeds; k++) {
  var root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-')); ['home', 'home/Documents', 'home/Pictures', 'tmp'].forEach(function (d) { fs.mkdirSync(path.join(root, d)); });
  var end = path.join(root, 'end.png'), list = events(k).concat([{ shot: end }]), r = U.run(img, { args: [], root: root, events: list, check: k % 3 === 0, stack: 256 << 10, frames: 1 }); steps += list.length;
  if (r.error || r.code !== 0) { bad++; console.log('seed ' + k + ': ' + r.code + ' ' + r.error + '\n' + (r.trace || []).slice(0, 14).join('\n')); }
  if (fs.existsSync(end)) whole++;                 // the others were closed by a command
  fs.rmSync(root, { recursive: true, force: true });
}
console.log('Writer, its window: ' + (seeds - bad) + ' of ' + seeds + ' runs went through, ' + whole + ' to the end, ' + steps + ' steps');
process.exitCode = bad ? 1 : 0;
