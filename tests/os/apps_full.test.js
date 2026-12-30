'use strict';
// A full disk: whatever can't be saved any more, the version saved before must still be there. A small disk, filled to
// the last block with files from outside, then every program that saves over a file of its own.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('full disk'), host = require('./kernel_host.js'), CTRL = 2, SHIFT = 1, ALT = 4, D = '/home/Downloads/';
t.user = new host.Store(6144);                              // 3 MB
t.start({ programs: { 'apps/tally.lx': 'apps/tally.tlw', 'apps/daybook.lx': 'apps/daybook.tlw', 'apps/writer.lx': 'apps/writer/main.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'bin/cp.lx': 'bin/cp.tlw' } }); t.key('Escape');
function raw(p) { return t.files().files[p] || null; }
function noise(n) { var b = Buffer.alloc(n), s = 12345, i; for (i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; b[i] = s >> 16; } return b; }
function drop(name, data) { t.h.m.give(Buffer.from(name), new Uint8Array(data), 900, 690); t.wait(300); return raw(D + name); }
function saveAs(name) { t.key('S', CTRL | SHIFT); t.wait(400); t.key('a', CTRL); t.type(name); t.key('Enter'); t.wait(700); return raw(name); }
function paste(line, n) { t.h.m.setClip(Buffer.from(Array(n + 1).join(line + '\n'))); t.key('v', CTRL); t.wait(600); }
var long = 'a line that is there only to take away room', n = 0, size, a, b;
// everything is saved once while there is room
t.launch('paint'); t.type('b'); t.stroke([[200, 200], [300, 250], [400, 200]]); var picture = saveAs('/home/Pictures/mine.png'), px = t.x, py = t.y;
t.launch('writer'); t.type('dear moth'); var letter = saveAs('/home/Documents/mine.leaf');
t.launch('tally'); t.type('one'); t.key('Enter'); var table = saveAs('/home/Documents/mine.csv');
t.launch('music'); var tune = saveAs('/home/Music/mine.tune'); t.key('F4', ALT); t.wait(300);
t.launch('daybook'); t.type('dear diary'); t.key('s', CTRL); t.wait(300);
var day = Object.keys(t.files().files).filter(function (k) { return /Daybook\/.*txt$/.test(k); })[0], page = raw(day);
t.check('saved once', [!!picture, /dear moth/.test(String(letter)), String(table), !!tune, String(page)], [true, true, 'one\n', true, 'dear diary']);
drop('small.txt', Buffer.from('precious')); drop('large/small.txt', noise(200000));
for (size = 1 << 20; size >= 4096; size >>= 1) while (n < 60) { var name = 'fill' + (n++) + '.bin', f = drop(name, noise(size)); if (!f || f.length !== size) break; }
t.wait(8000);                                               // the messages about it go away
// the same again, larger
t.find(); paste(long, 400); t.wait(2500); t.shot('daybook'); t.check('Daybook keeps the old page', String(raw(day)), 'dear diary');
t.key('F4', ALT); t.wait(400); t.shot('stay'); t.check('and asks before it closes', t.find(), true); t.key('Escape'); t.wait(300); t.key('Enter'); t.wait(300);
t.find(); paste(long, 400); t.key('s', CTRL); t.wait(500); t.shot('tally'); t.check('Tally keeps the old table', String(raw('/home/Documents/mine.csv')), 'one\n'); t.key('Enter'); t.wait(200);
t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(400);
t.find(); paste(long, 400); t.wait(5000); t.shot('writer'); t.key('s', CTRL); t.wait(500); t.shot('writer-save'); b = raw('/home/Documents/mine.leaf'); t.check('Writer keeps the old letter', !!b && b.equals(letter), true); t.key('Enter'); t.wait(200);
t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(400);
t.find(); t.type('a'); for (n = 0; n < 10; n++) t.stroke([[150 + n * 40, 150], [180 + n * 40, 300], [150 + n * 40, 450]]);
t.key('s', CTRL); t.wait(700); t.shot('paint'); b = raw('/home/Pictures/mine.png'); t.check('Paint keeps the old picture', !!b && b.equals(picture), true); t.key('Enter'); t.wait(200);
t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(400);
t.launch('terminal'); t.type('cp /home/Downloads/large/small.txt /home/Downloads/small.txt\n'); t.wait(700); t.shot('cp'); t.check('cp keeps what would have been replaced', String(raw(D + 'small.txt')), 'precious'); t.key('F4', ALT); t.wait(300);
// Files: replacing by a copy that does not fit
t.launch('files'); t.type('dow'); t.key('Enter'); t.wait(500); t.type('large'); t.key('Enter'); t.wait(400); t.type('small'); t.key('c', CTRL); t.key('Backspace'); t.wait(400); t.key('v', CTRL); t.wait(500); t.shot('replace');
t.key('Enter'); t.wait(900); t.shot('no-room'); t.check('Files keeps what would have been replaced', String(raw(D + 'small.txt')), 'precious'); t.key('Enter'); t.wait(200);
t.check('nothing half finished stays', Object.keys(t.files().files).filter(function (k) { return /\.(part|saving)-/.test(k); }), []);
// with room again, saving works again
a = raw('/home/.settings'); t.check('the settings are whole', /planted=yes/.test(String(a)), true);
t.type('fill0'); t.key('Delete', SHIFT); t.wait(300); t.key('Enter'); t.wait(700); t.check('Shift and Delete make room at once', raw(D + 'fill0.bin'), null); t.type('small'); t.wait(100); t.key('Enter'); t.wait(900); t.find(); t.type('very '); t.key('s', CTRL); t.wait(500);
t.check('room again', String(raw(D + 'small.txt')), 'very precious');
t.key('F4', ALT); t.wait(300);
// no room for both, but room for the new one without the old one
var fresh = noise(400000), old = Buffer.alloc(400000, 'old '); drop('two/new.bin', fresh); drop('new.bin', old); t.wait(500); t.check('two large files, and little room', [raw(D + 'two/new.bin').length, raw(D + 'new.bin').length], [400000, 400000]);
t.launch('files'); t.type('dow'); t.key('Enter'); t.wait(500); t.type('two'); t.key('Enter'); t.wait(400); t.type('new'); t.key('c', CTRL); t.key('Backspace'); t.wait(400); t.key('v', CTRL); t.wait(500); t.key('Enter'); t.wait(1500); t.shot('instead');
t.check('it takes the place of the old one', [raw(D + 'new.bin').equals(fresh), raw(D + 'two/new.bin').equals(fresh)], [true, true]); t.key('Escape');
var calm = t.pixel(600, 440); t.key('z', CTRL); t.wait(500); t.shot('undo'); t.check('undo says that the old one can not come back', [t.pixel(600, 440) !== calm, raw(D + 'new.bin')], [true, null]); t.key('Enter');
t.done();
