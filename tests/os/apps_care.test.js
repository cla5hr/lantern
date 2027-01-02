'use strict';
// Care with what people made: files changed by somebody else, tables that are too long, names that are too long, parts moved
// off the sheet, turning off with unsaved work, questions in tiny windows.    [--check] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), t = require('./apps_host.js')('care'), CTRL = 2, SHIFT = 1, ALT = 4, D = '/home/Downloads/';
var P = { 'apps/tally.lx': 'apps/tally.tlw', 'apps/daybook.lx': 'apps/daybook.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'bin/cp.lx': 'bin/cp.tlw', 'bin/touch.lx': 'bin/touch.tlw', 'bin/kill.lx': 'bin/kill.tlw' };
function raw(p) { var f = t.files().files[p]; return f === undefined ? null : String(f); }
function drop(name, data) { t.h.m.give(Buffer.from(name), new Uint8Array(Buffer.from(data)), 1000, 690); t.wait(400); }
function outside(cmd) { t.launch('terminal'); t.type(cmd + '\n'); t.wait(300); t.key('F4', ALT); t.wait(400); }      // the window before comes to the front again
function saveAs(name) { t.key('S', CTRL | SHIFT); t.wait(400); t.key('a', CTRL); t.type(name); t.key('Enter'); t.wait(700); }
function shut() { t.key('F4', ALT); t.wait(300); }
function leave() { shut(); if (t.find()) { t.key('ArrowLeft'); t.key('Enter'); t.wait(300); } }      // without saving
t.start({ programs: P }); t.key('Escape');

// ---- the editor and a file that somebody else writes to ----
drop('c.txt', 'first'); t.launch('c.txt'); t.type('MINE '); outside('echo theirs >> /home/Downloads/c.txt'); t.find(); t.shot('changed'); t.key('Escape'); t.wait(200); t.key('s', CTRL); t.wait(400);
t.check('Escape decides nothing: saving asks before it replaces the other text', raw(D + 'c.txt'), 'firsttheirs\n'); t.key('Enter'); t.wait(400); t.check('and what was typed is still there', raw(D + 'c.txt'), 'MINE first'); t.type('x'); outside('echo again >> /home/Downloads/c.txt'); t.find(); t.key('Enter'); t.wait(200); t.key('s', CTRL); t.wait(400);
t.check('so does Enter', raw(D + 'c.txt'), 'MINE xfirst'); t.type('y'); outside('echo theirs > /home/Downloads/c.txt'); t.find(); t.key('Tab'); t.key('Enter'); t.wait(300); t.key('Home', CTRL); t.type('z'); t.key('s', CTRL); t.wait(400);
t.check('Read again takes the other text', raw(D + 'c.txt'), 'ztheirs\n'); leave();
drop('mix.txt', 'one\r\ntwo\nthree\r\n'); t.launch('mix.txt'); t.type('x'); t.key('s', CTRL); t.wait(400); t.check('both kinds of line ends stay', raw(D + 'mix.txt'), 'xone\r\ntwo\nthree\r\n'); leave();
drop('dos.txt', 'one\r\ntwo\r\n'); t.launch('dos.txt'); t.type('x\n'); t.key('s', CTRL); t.wait(400); t.check('one kind goes on', raw(D + 'dos.txt'), 'x\r\none\r\ntwo\r\n'); leave();
var long = Array(60).join('n') + '.txt'; drop(long, 'hello'); long = Object.keys(t.files().files).filter(function (k) { return /nnnn/.test(k); })[0]; t.launch('nnnn'); t.type('x'); t.key('s', CTRL); t.wait(400); t.check('the longest name can be saved', raw(long), 'xhello'); leave();

// ---- letters whose numbers are those of keys (host/shell.js sends them without a key code) ----
function letters(s) { Array.from(s).forEach(function (c) { var n = c.codePointAt(0), k = n > 255 && n < 283 ? 0 : n; t.h.m.send(1, k, n, 0); t.h.m.send(2, k, 0, 0); t.h.wait(20); }); t.wait(200); }
t.launch('editor'); letters('žlutá čeština, zażółć gęślą, đak, ēī'); saveAs(D + 'letters.txt'); t.check('letters are letters', raw(D + 'letters.txt'), 'žlutá čeština, zażółć gęślą, đak, ēī'); leave();

// ---- the table ----
for (var l = [], i = 0; i < 2500; i++) l.push('row ' + i + ',' + i);
drop('big.csv', l.join('\n') + '\n'); t.launch('big.csv'); t.wait(300); t.shot('cut'); t.key('Enter'); t.wait(200); t.type('X'); t.key('Enter'); t.key('s', CTRL); t.wait(500); t.shot('cut-save'); t.key('Escape'); t.wait(200);
t.check('a table that is too long is not cut on the disk', raw(D + 'big.csv'), l.join('\n') + '\n'); leave();
drop('lines.csv', 'a,"two\nlines",3\n'); t.launch('lines.csv'); t.key('End', CTRL); t.key('Tab'); t.type('4'); t.key('Enter'); t.key('s', CTRL); t.wait(400); t.shot('lines'); t.check('a cell with two lines stays', raw(D + 'lines.csv'), 'a,"two\nlines",3,4\n'); leave();

// ---- the drawing program ----
t.launch('paint'); t.type('s'); t.stroke([[120, 100], [150, 120], [180, 140]]); for (i = 0; i < 9; i++) t.key('ArrowLeft', SHIFT);
t.key('p', ALT); t.wait(200); t.type('c'); t.key('Enter'); t.wait(300); t.shot('crop'); t.key('Enter'); saveAs('/home/Pictures/cat.jpg');
var pic = Object.keys(t.files().files).filter(function (k) { return /Pictures\/cat/.test(k); }); t.check('a kind that Paint can\'t write gets another ending', pic, ['/home/Pictures/cat.jpg.png']);
var b = t.files().files[pic[0]]; t.check('a part beside the sheet does not take the picture away', b && [b.readUInt32BE(16), b.readUInt32BE(20)], [720, 440]); leave();

// ---- Files ----
drop('a.txt', 'small'); drop('A.txt', 'LARGE'); t.launch('a.txt'); leave();
t.launch('files'); t.type('dow'); t.key('Enter'); t.type('a.txt'); t.wait(200); t.shot('before'); t.key('F2'); t.wait(300); t.key('a', CTRL); t.type(raw(D + 'a.txt') === 'small' ? 'A.txt' : ''); t.key('Enter'); t.wait(400); t.shot('rename'); t.key('Escape'); t.wait(200); t.key('Escape');
t.check('no name takes the place of one that differs in size only', [raw(D + 'a.txt'), raw(D + 'A.txt')], ['small', 'LARGE']); shut();

// ---- with a finger ----
t.h.m.look |= 2; t.launch('files'); t.h.click(t.x + 246, t.y + 44 + 26 + 4 + 14 + 28 * 2); t.h.click(t.x + 246, t.y + 44 + 26 + 4 + 14 + 28 * 2); t.wait(500); t.shot('tap');      // Downloads opens; a second tap opens nothing in it
t.key('F2'); t.wait(200); t.key('End'); t.type('-x'); t.key('Enter'); t.wait(300); t.check('one tap opens a folder, and only that', Object.keys(t.files().files).filter(function (k) { return /-x$/.test(k); }).map(function (k) { return k.slice(0, D.length); }), [D]); t.h.m.look &= ~2; shut();

// ---- the album sees that a picture has changed ----
t.key('Escape'); outside('cp "/home/Pictures/Small moth.png" /home/Downloads/p.png'); t.launch('p.png'); t.wait(500); t.shot('album-1');
function sum() { for (var n = 0, y = 60; y < 400; y += 7) for (var x = 20; x < 780; x += 7) n = (n * 31 + t.pixel(x, y)) >>> 0; return n; }
var one = sum(), ax = t.x, ay = t.y; t.wait(1500); outside('cp /home/Pictures/cat.jpg.png /home/Downloads/p.png'); t.x = ax; t.y = ay; t.wait(500); t.shot('album-2'); t.check('the album shows the new picture', sum() !== one, true); t.find(); shut();

// ---- small files that ask for more memory than there is: a picture (4000 x 4000, 16 bits a colour) and an archive ----
var zlib = require('zlib');
function part(n, d) { var b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(n, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)) >>> 0, d.length + 8); return b; }
function hugePng() { var i = Buffer.alloc(13); i.writeUInt32BE(4000, 0); i.writeUInt32BE(4000, 4); i[8] = 16; i[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', i), part('IDAT', zlib.deflateSync(Buffer.alloc(32001 * 4000), { level: 1 })), part('IEND', Buffer.alloc(0))]); }
function hugeZip() { var d = Buffer.alloc(100e6), c = zlib.deflateRawSync(d, { level: 1 }), h = Buffer.alloc(31), e = Buffer.alloc(47), z = Buffer.alloc(22); h.writeUInt32LE(0x04034B50, 0); e.writeUInt32LE(0x02014B50, 0); [[h, 4], [e, 6]].forEach(function (q) { q[0].writeUInt16LE(20, q[1]); q[0].writeUInt16LE(8, q[1] + 4); q[0].writeUInt32LE(zlib.crc32(d) >>> 0, q[1] + 10); q[0].writeUInt32LE(c.length, q[1] + 14); q[0].writeUInt32LE(d.length, q[1] + 18); q[0].writeUInt16LE(1, q[1] + 22); }); h[30] = e[46] = 122; z.writeUInt32LE(0x06054B50, 0); z.writeUInt16LE(1, 8); z.writeUInt16LE(1, 10); z.writeUInt32LE(47, 12); z.writeUInt32LE(31 + c.length, 16); return Buffer.concat([h, c, e, z]); }
function crashes() { return t.h.output.filter(function (l) { return /^crash|panic/.test(l); }); }
if (process.argv.indexOf('--check') < 0) {                   // 128 MB, too much for the slow engine
drop('huge.png', hugePng()); drop('huge.zip', hugeZip());
t.launch('huge.zip'); t.wait(500); t.key('Escape'); t.wait(200); t.shot('huge-zip'); t.key('F4', ALT); t.wait(200); t.launch('files'); t.type('dow'); t.key('Enter'); t.wait(300); t.type('huge.zip'); t.key('Enter'); t.wait(800); t.shot('huge-zip'); t.key('Enter'); t.wait(200); t.key('Escape'); shut();
t.launch('terminal'); t.type('echo wallpaper=/home/Downloads/huge.png >> /home/.settings\n'); t.wait(2500); t.shot('huge-paper'); t.check('neither ends a program or the desktop', crashes(), []);
} else t.launch('terminal');
t.type('touch /tmp/.paper; kill desktop\n'); t.wait(2500); t.shot('new-desktop'); t.check('a picture that ended the desktop is not tried again', t.setting('wallpaper'), 'dusk'); t.find(); shut();

// ---- a question in a tiny window at the edge of the screen ----
t.launch('editor'); t.type('work'); var W = 780, x = t.x, y = t.y;
t.h.drag(x - 3, y + 200, x + W - 170, y + 200); t.wait(300); t.h.drag(x + W - 100, y - 32, x + W - 100, y + 460); t.wait(300); t.shot('tiny'); shut(); t.shot('tiny-question');
function near(c) { for (var n = 0, y = 0; y < 656; y++) for (var x = 0; x < 1024; x += 2) if ((t.h.pixel(x, y) & 0xFFFFFF) === c) n++; return n; }
t.check('the whole question can be seen', near(0x2B77D9) > 800, true); t.key('Escape'); t.wait(300);

// ---- turning off ----
t.launch('daybook'); t.type('late words'); t.h.click(58, 678); t.wait(500); t.shot('launcher'); t.h.click(425, 628); t.wait(500); t.shot('off-question');
t.check('it asks', [t.h.power, near(0x2B77D9) > 1200], [null, true]); t.key('Escape'); t.wait(300); t.key('Escape'); t.wait(300); t.check('and goes on', [t.h.power, t.h.m.on], [null, true]);
t.launch('daybook'); t.key('F4', ALT); t.wait(300); t.launch('daybook'); t.type('!'); t.h.click(58, 678); t.wait(400); t.h.click(425, 628); t.wait(400); t.shot('off-now'); t.key('Enter'); t.h.wait(1500);
t.check('it is off', t.h.power, [0, 0]); t.check('what the Daybook had not written yet is there', Object.keys(t.files().files).filter(function (k) { return /Daybook\/.*txt$/.test(k); }).map(raw), ['late words!']);

// ---- the launcher shows everything where the screen has room ----
fs.readdirSync(path.join(__dirname, '../../apps')).concat('taper').forEach(function (n) { n = n.replace(/\.tlw$/, ''); if (!P['apps/' + n + '.lx'] && n !== 'desktop' && n !== 'notice') P['apps/' + n + '.lx'] = 'apps/calc.tlw'; });
function ink(x, y, w, h) { for (var n = 0, j = y; j < y + h; j++) for (var i = x; i < x + w; i++) if ((t.h.pixel(i, j) & 0xFFFFFF) === 0x20242B) n++; return n; }
t.start({ programs: P, width: 1280, height: 800 }); t.key('Escape'); t.h.click(58, 778); t.wait(500); t.shot('launcher-1280'); t.check('the last name at 1280 x 800', ink(18, 661, 86, 22) > 20, true);
t.start({ programs: P, width: 800, height: 600 }); t.key('Escape'); t.h.click(58, 578); t.wait(500); t.shot('launcher-800'); t.check('and at 800 x 600', ink(378, 455, 86, 22) > 20, true);
t.done();
