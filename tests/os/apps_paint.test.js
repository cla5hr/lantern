'use strict';
// Paint on the real desktop. The pictures it saves are decoded here (PNG with Node's zlib, our own
// format and BMP by hand) and compared with what was drawn.    [--check] [-v] [--shots DIR]
var zlib = require('zlib'), t = require('./apps_host.js')('paint');
function raw(p) { return t.files().files[p] || null; }
function png(b) { // {w, h, at(x, y) -> 0xRRGGBB}; 8-bit RGB or RGBA
  if (!b || b.toString('latin1', 1, 4) !== 'PNG') return null;
  var i = 8, w, h, n, z = [], out, y, x, k; while (i < b.length) { var l = b.readUInt32BE(i), ty = b.toString('latin1', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + l); if (ty === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); n = d[9] === 6 ? 4 : 3; if (d[8] !== 8) return null; } if (ty === 'IDAT') z.push(d); i += l + 12; }
  var r = zlib.inflateSync(Buffer.concat(z)), row = w * n; out = Buffer.alloc(row * h);
  for (y = 0; y < h; y++) for (x = 0; x < row; x++) { var f = r[y * (row + 1)], v = r[y * (row + 1) + 1 + x], a = x >= n ? out[y * row + x - n] : 0, u = y ? out[(y - 1) * row + x] : 0, c = x >= n && y ? out[(y - 1) * row + x - n] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); out[y * row + x] = v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0); }
  return { w: w, h: h, at: function (x, y) { k = y * row + x * n; return out[k] << 16 | out[k + 1] << 8 | out[k + 2]; } };
}
function glow(b) {
  if (!b || b.toString('latin1', 0, 6) !== 'GLOW1\n') return null;
  var w = b.readInt32LE(6), h = b.readInt32LE(10), px = [], i = 14; while (px.length < w * h) { var n = b[i++], m = n < 128 ? n + 1 : n - 126, c = 0; for (var k = 0; k < m; k++) { if (n < 128 || k === 0) { c = b[i] << 16 | b[i + 1] << 8 | b[i + 2]; i += 3; } px.push(c); } }
  return { w: w, h: h, at: function (x, y) { return px[y * w + x]; }, end: i === b.length };
}
function bmp(b) { if (!b || b.toString('latin1', 0, 2) !== 'BM') return null; var at = b.readUInt32LE(10), w = b.readInt32LE(18), h = b.readInt32LE(22), n = b.readUInt16LE(28) / 8, row = (w * n + 3) & -4; return { w: w, h: Math.abs(h), at: function (x, y) { var k = at + (h > 0 ? h - 1 - y : y) * row + x * n; return b[k + 2] << 16 | b[k + 1] << 8 | b[k]; } }; }
function hex(n) { return n === undefined || n === null ? n : n.toString(16).padStart(6, '0'); }
function save(name) { t.key('S', 3); t.wait(400); t.key('a', 2); t.type(name); var old = raw(name); t.key('Enter'); t.wait(900); if (old) { t.check('asks before it replaces a file', raw(name).equals(old), true); t.key('Enter'); t.wait(900); } return raw(name); }
// the sheet is 720 x 440 and begins at (106, 82) in the window: 860 x 608, 84 for tools, bars and a margin
var SX = 106, SY = 82; function P(l) { return l.map(function (q) { return [q[0] + SX, q[1] + SY]; }); }
function colour(i) { t.click(96 + 11 + i % 14 * 25, 608 - 62 + 18 + (i / 14 | 0) * 24); }

t.start(); t.key('Escape'); t.launch('paint'); t.shot('empty');
t.check('the sheet is where the test expects it', [hex(t.pixel(SX, SY) & 0xFFFFFF), hex(t.pixel(SX - 1, SY) & 0xFFFFFF)], ['ffffff', 'b9b2ae']);
colour(6); t.type('r'); t.click(84 + 40 + 45 + 200 + 105, 49); t.stroke(P([[50, 40], [80, 60], [149, 99]]));       // filled box, red
colour(17); t.type('f'); t.click(SX + 400, SY + 300);                                                               // fill around it
colour(9); t.type('o'); t.stroke(P([[300, 100], [350, 150], [399, 199]]));                                          // filled oval, yellow
colour(0); t.type('l'); t.stroke(P([[500, 50], [560, 100], [600, 50]])); t.shot('drawn');
var a = png(save('/home/Pictures/test.png'));
t.check('PNG: size', a && [a.w, a.h], [720, 440]);
t.check('PNG: box, ground, oval, line', a && [[50, 40], [149, 99], [49, 40], [150, 99], [10, 430], [350, 150], [304, 104], [550, 50]].map(function (q) { return hex(a.at(q[0], q[1])); }), ['c0392f', 'c0392f', 'cbe39a', 'cbe39a', 'cbe39a', 'f7c948', 'cbe39a', '2b2238']);
var b = glow(save('/home/Pictures/test.glow')), c = bmp(save('/home/Pictures/test.bmp')), same = true, x, y;
for (y = 0; y < 440 && b && c; y++) for (x = 0; x < 720; x++) if (a.at(x, y) !== b.at(x, y) || a.at(x, y) !== c.at(x, y)) same = false;
t.check('our own format and BMP hold the same picture', [!!b && b.end, !!c, same], [true, true, true]);
t.key('z', 2); t.key('z', 2); a = png(save('/home/Pictures/undone.png'));
t.check('undo takes back the line and the oval, not the box', [hex(a.at(550, 50)), hex(a.at(350, 150)), hex(a.at(100, 70))], ['cbe39a', 'cbe39a', 'c0392f']);
t.key('y', 2); a = png(save('/home/Pictures/undone.png')); t.check('redo', [hex(a.at(550, 50)), hex(a.at(350, 150))], ['cbe39a', 'f7c948']);
t.type('s'); t.stroke(P([[40, 30], [90, 60], [159, 109]])); t.stroke(P([[100, 70], [150, 170], [200, 270]])); t.key('Enter'); a = png(save('/home/Pictures/moved.png')); t.shot('moved');
t.check('a part can be moved', [hex(a.at(100, 70)), hex(a.at(200, 270)), hex(a.at(150, 240)), hex(a.at(249, 299))], ['ffffff', 'c0392f', 'c0392f', 'c0392f']);
// the menus by keyboard: Alt and a letter, then the first letters of an entry
function menu(bar, item) { t.key(bar, 4); t.wait(200); t.type(item); t.key('Enter'); t.wait(300); }
menu('p', 'm'); a = png(save('/home/Pictures/mirror.png')); t.shot('mirror');
t.check('mirror', [hex(a.at(719 - 200, 270)), hex(a.at(719 - 350, 150)), hex(a.at(100, 70)), hex(a.at(619, 70))], ['c0392f', 'f7c948', 'cbe39a', 'ffffff']);
menu('p', 'tt'); a = png(save('/home/Pictures/left.png')); t.check('turn left', [a.w, a.h, hex(a.at(270, 719 - (719 - 200)))], [440, 720, 'c0392f']);
t.key('z', 2); t.key('z', 2); a = png(save('/home/Pictures/back.png')); t.check('undo of a turn and a mirror', [a.w, a.h, hex(a.at(200, 270))], [720, 440, 'c0392f']);
t.type('s'); t.stroke(P([[150, 240], [200, 270], [249, 299]])); t.key('c', 2); t.key('Escape'); t.key('v', 2); t.wait(300); t.key('Enter'); a = png(save('/home/Pictures/paste.png')); t.shot('paste');
t.check('a copied part is pasted at the corner', [hex(a.at(0, 0)), hex(a.at(99, 59)), hex(a.at(200, 270))], ['c0392f', 'c0392f', 'c0392f']);
t.type('t'); t.click(SX + 400, SY + 350); t.wait(300); t.type('Lamp'); t.key('Enter'); t.wait(300); t.key('Enter'); a = png(save('/home/Pictures/text.png')); t.shot('text');
var dark = 0; for (y = 320; y < 380; y++) for (x = 400; x < 520; x++) if (a.at(x, y) === 0x2b2238) dark++; t.check('text in the picture', dark > 200 && dark < 3000, true);
t.type('s'); t.stroke(P([[300, 100], [350, 150], [399, 199]])); menu('p', 'c'); a = png(save('/home/Pictures/crop.png')); t.check('crop', [a.w, a.h, hex(a.at(50, 50)), hex(a.at(2, 2))], [100, 100, 'f7c948', 'cbe39a']);
menu('p', 'ss'); t.key('a', 2); t.type('50 x 40'); t.key('Enter'); t.wait(300); a = png(save('/home/Pictures/small.png')); t.check('stretch', [a.w, a.h, hex(a.at(25, 20))], [50, 40, 'f7c948']);
t.key('F4', 4); t.wait(400); t.check('closes without a question when all is saved', t.find(), false);

t.start(); t.key('Escape'); t.launch('moved.png'); t.key('e'); t.wait(900); t.find(); t.shot('again'); colour(6);
t.check('after a restart the picture opens again', hex(t.pixel(SX + 200, SY + 270) >>> 0 & 0xFFFFFF), '2f39c0');
t.type('b'); t.stroke(P([[600, 400], [650, 380], [700, 400]])); t.key('F4', 4); t.wait(400); t.shot('question'); t.key('Enter'); t.wait(900);
a = png(raw('/home/Pictures/moved.png')); t.check('the question about changes saves', [hex(a.at(600, 400)), hex(a.at(200, 270)), t.find()], ['c0392f', 'c0392f', true]);
t.done();
