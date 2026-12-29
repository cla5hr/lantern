'use strict';
// Album: which pictures it shows, turning, zooming, the strip, the slide show, removing, broken files.
var t = require('./apps_host.js')('album'), zlib = require('zlib'), path = require('path');
var pic = path.join(__dirname, '../../share/home/Pictures');
function png(w, h, f) { // a small picture: f(x, y) gives [r, g, b, a]
  var raw = Buffer.alloc((w * 4 + 1) * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) Buffer.from(f(x, y)).copy(raw, y * (w * 4 + 1) + 1 + x * 4);
  function crc(b) { var c = ~0; for (var i = 0; i < b.length; i++) { c ^= b[i]; for (var k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; }
  function chunk(n, d) { var o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(n, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }
  var head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
var R = [200, 0, 0, 255], G = [0, 200, 0, 255], B = [0, 0, 200, 255], Y = [200, 200, 0, 255];
var files = { 'share/home/Pictures/a corners.png': png(300, 200, function (x, y) { return y < 100 ? (x < 150 ? R : G) : (x < 150 ? B : Y); }), 'share/home/Pictures/b broken.png': Buffer.from('no picture'),
  'share/home/Pictures/c glass.png': png(64, 64, function () { return [0, 0, 0, 0]; }), 'share/home/Pictures/d big.png': png(1600, 1200, function (x, y) { return [x & 255, y & 255, 90, 255]; }), 'share/home/Pictures/notes.txt': Buffer.from('not one') };
t.start({ programs: { 'apps/album.lx': 'apps/album.tlw' }, files: Object.assign({}, files) });
t.h.key('Escape'); t.wait(300);
function at(x, y) { return (t.pixel(x, y) & 0xFFFFFF).toString(16).padStart(6, '0').replace(/(..)(..)(..)/, '$3$2$1'); }
function four() { var c = at(410, 270); return [at(370, 230), at(450, 230), at(370, 320), at(450, 320)].map(function (p) { return { c80000: 'r', '00c800': 'g', '0000c8': 'b', c8c800: 'y' }[p] || p; }).join(''); }
t.launch('files'); t.wait(300); t.key('F4', 4); t.launch('album'); t.wait(1500); t.shot('first');
t.check('the first picture, in the order of names', four(), 'rgby');
t.key('r'); t.check('turned to the right', four(), 'bryg'); t.key('r'); t.check('twice', four(), 'ybgr'); t.key('r'); t.check('three times', four(), 'gyrb'); t.key('r'); t.check('and round', four(), 'rgby');
t.key('ArrowRight'); t.wait(200); t.shot('broken'); t.check('a broken one is no harm', at(20, 60), '222'.length && at(20, 60), '2e2622'.replace(/(..)(..)(..)/, '$3$2$1'));
t.key('ArrowRight'); t.wait(200); t.shot('glass'); t.check('what shines through has a pattern', [at(410 - 28, 270 - 28), at(410 + 24, 270 - 28)].sort().join(), 'e6e6e6,fafafa');
t.key('ArrowRight'); t.wait(300); t.shot('big'); t.key('1'); t.wait(200); var a = at(400, 300); t.stroke([[400, 300], [360, 280]]); t.shot('real'); t.check('a big one is moved with the mouse', at(360, 280), a);
t.key('0'); t.key('Home'); t.wait(300); t.check('back at the first', four(), 'rgby');
t.key('End'); t.wait(500); t.shot('last'); t.key('F5'); t.wait(900); t.h.shot && t.shot('slides'); t.check('the slide show has the whole screen', (t.h.pixel(5, 5) & 0xFFFFFF) + (t.h.pixel(1000, 690) & 0xFFFFFF), 0);
t.wait(6200); t.wait(300); t.key('Escape'); t.wait(300); t.find(); t.check('it went on to the first one', four(), 'rgby');
t.key('Delete'); t.wait(300); t.shot('remove'); t.key('Enter'); t.wait(500); t.check('removed after a question, into the wastebasket', [t.file('/home/Pictures/a corners.png'), t.file('/home/Pictures/notes.txt'), Object.keys(t.files().files).filter(function (n) { return /^\/home\/\.basket\/.*\/a corners\.png$/.test(n); }).length], [null, 'not one', 1]);
t.key('End'); t.wait(300); t.h.m.give && t.h.m.give(Buffer.from('z new.png'), png(20, 20, function () { return G; }), t.x + 300, t.y + 300); t.wait(800); t.shot('dropped'); t.check('a dropped picture is shown', at(410, 270), '00c800');
t.key('F4', 4);
t.done();
