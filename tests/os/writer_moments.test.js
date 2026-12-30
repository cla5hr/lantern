'use strict';
// Writer at the wrong moment: a question left open while another window saves, a dialog that is cancelled, a rescued text that
// is older than its file, and what is on the screen without the mouse being moved.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('writer_moments'), CTRL = 2, SHIFT = 1, ALT = 4, A = '/home/Documents/a.leaf';
// The clock on the wall goes with the machine's own, also over a power cut: a test runs faster than the time in it.
var gone = 0, begun = Math.floor(Date.now() / 1000), OPTS = { programs: { 'apps/writer.lx': 'apps/writer/main.tlw' }, unix: function () { return begun + Math.floor((gone + (t.h ? t.h.m.time() : 0)) / 1000); } };
function light() { if (t.h) gone += t.h.m.time(); t.h = null; t.start(OPTS); t.key('Escape'); }      // the power fails, or it is switched on
function text(p) { var b = t.files().files[p]; return b === undefined ? null : b.toString().split('\n').filter(function (l) { return /^: /.test(l); }).map(function (l) { return l.slice(2); }).join('|'); }
function rescues() { return Object.keys(t.files().files).filter(function (k) { return k.indexOf('/home/.writer/rescue-') === 0; }); }
function saveAs(name) { t.key('S', CTRL | SHIFT); t.wait(400); t.key('a', CTRL); t.type(name); t.key('Enter'); t.wait(600); }
function to(n) { t.h.click(210 + 190 * n, 678); t.wait(500); t.find(); }                     // a window, by the bar below
function look(x0, y0, x1, y1) { var s = 0; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) s = Math.imul(s, 31) + t.pixel(x, y) | 0; return s; }
light();

// the question of one window is open while another one writes the same file
t.launch('writer'); t.type('One.'); saveAs(A); t.launch('a.leaf'); t.wait(500); t.type('Second. '); t.key('F4', ALT); t.wait(300);
to(0); t.key('End', CTRL); t.type(' A whole page.'); t.key('s', CTRL); t.wait(400); t.check('the first window has saved', text(A), 'One. A whole page.');
to(1); t.key('Enter'); t.wait(500); t.shot('asks'); t.check('the second one does not write over it without asking', text(A), 'One. A whole page.');
t.key('Escape'); t.wait(200); t.key('s', CTRL); t.wait(400); t.key('Enter'); t.wait(500); t.check('but does so when it is told to', text(A), 'Second. One.');
t.key('End', CTRL); t.type(' Two.'); t.key('s', CTRL); t.wait(400); t.check('and asks no more after that', text(A), 'Second. One. Two.'); t.key('F4', ALT); t.wait(300); to(0); t.key('F4', ALT); t.wait(300);

// "Don't save", and then the dialog that follows is cancelled: the text is still there, and so is its copy
t.launch('writer'); t.type('My long story'); t.wait(6000); t.check('a rescue copy', rescues().length, 1);
t.key('o', CTRL); t.wait(400); t.key('ArrowLeft'); t.key('Enter'); t.wait(400); t.key('Escape'); t.wait(6000); t.check('a cancelled dialog leaves the text and its rescue copy', rescues().map(text), ['My long story']);
light(); t.launch('writer'); t.wait(300); t.key('Enter'); t.wait(400); saveAs('/home/Documents/story.leaf'); t.check('so it survives a power cut', text('/home/Documents/story.leaf'), 'My long story'); t.key('F4', ALT); t.wait(300);

// a rescued text that is older than what was saved since
t.launch('a.leaf'); t.wait(300); t.key('End', CTRL); t.type(' Old.'); t.wait(6000); light(); t.launch('a.leaf'); t.wait(400); t.key('ArrowLeft'); t.key('ArrowLeft'); t.key('Enter'); t.wait(300);
t.key('End', CTRL); t.type(' Much newer.'); t.key('s', CTRL); t.wait(400); t.key('F4', ALT); t.wait(300); t.check('"Later", and the file is written on', text(A), 'Second. One. Two. Much newer.');
t.launch('writer'); t.wait(300); t.key('Enter'); t.wait(400); t.key('s', CTRL); t.wait(400); t.shot('older'); t.check('the old rescued text does not write over it without asking', text(A), 'Second. One. Two. Much newer.');
t.key('Escape'); t.wait(200); t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(300);

// a name with a dot in it
t.launch('writer'); t.h.m.give(Buffer.from('Minutes 1.2.txt'), new Uint8Array(Buffer.from('Hello')), t.x + 300, t.y + 300); t.wait(700); t.key('s', CTRL); t.wait(400); t.key('Enter'); t.wait(500);
t.check('a text from another program is offered its whole name', text('/home/Documents/Minutes 1.2.leaf'), 'Hello');

// a link that one thinks better of
t.key('a', CTRL); t.type('One word more'); t.key('k', CTRL); t.wait(300); t.key('Escape'); t.wait(200); t.type(' here'); t.key('s', CTRL); t.wait(400); t.check('a cancelled link leaves the word alone', text('/home/Documents/Minutes 1.2.leaf'), 'One word more here');

// what is on the screen when only keys are used
var seen = [], page = function () { return look(20, 124, 840, 560); };
t.key('a', CTRL); t.type('lamp, lamps\n\n\n\n'); t.key('s', CTRL); t.wait(300); t.key('h', CTRL); t.wait(200); t.type('lamps'); t.wait(300); seen.push(page()); t.h.move(t.x + 500, t.y + 500); t.wait(300); seen.push(page()); t.check('what is found is lit as soon as it is typed', seen[0], seen[1]);
t.key('Enter'); t.wait(300); seen = [page()]; t.h.move(t.x + 510, t.y + 500); t.wait(300); seen.push(page()); t.check('Enter shows the place', seen[0], seen[1]);
t.key('Tab'); t.type('moon'); t.key('Enter'); t.wait(300); seen = [page()]; t.h.move(t.x + 500, t.y + 500); t.wait(300); seen.push(page()); t.check('and what was put in its place', seen[0], seen[1]); t.key('Escape');
var long = ''; for (var i = 0; i < 400; i++) long += 'So it goes on and on. '; t.key('a', CTRL); t.h.m.setClip(Buffer.from(long)); t.key('v', CTRL); t.wait(300); t.key('End', CTRL); t.wait(200); var end = look(44, 596, 56, 616); t.key('Home', CTRL); t.wait(200); t.check('the page of the caret, also in a long paragraph', look(44, 596, 56, 616) !== end, true);
t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(300);

// a copy as Markdown puts its pictures beside it: not over a picture of somebody that is called the same
var png = require('../../host/png.js').png, D = '/home/Downloads/'; function pic(c) { return new Uint8Array(png(new Uint8Array(60 * 40 * 4).fill(255).map(function (v, i) { return i & 3 ? v : c; }), 60, 40)); }
function copyMd() { t.h.click(t.x + 26, t.y + 13); t.wait(300); t.h.click(t.x + 80, t.y + 270); t.wait(400); t.key('Enter'); t.wait(500); if (t.files().files[D + 'trip.md'] && again) { t.key('Enter'); t.wait(500); } t.key('Enter'); t.wait(300); } var again = false;
t.h.m.give(Buffer.from('trip-1.png'), pic(10), 700, 640); t.wait(700); t.launch('writer'); t.type('My trip '); saveAs(D + 'trip.leaf'); t.h.m.give(Buffer.from('lake.png'), pic(200), t.x + 300, t.y + 300); t.wait(900); copyMd(); again = true;
t.check('a picture of the same name stays as it was', Buffer.from(pic(10)).equals(t.files().files[D + 'trip-1.png'] || Buffer.alloc(0)), true); t.check('and the copy has its own', [t.file(D + 'trip.md').trim(), Buffer.from(pic(200)).equals(t.files().files[D + 'trip-2-1.png'] || Buffer.alloc(0))], ['My trip ![lake](trip-2-1.png)', true]);
copyMd(); t.check('made once more, the same files', Object.keys(t.files().files).filter(function (k) { return /trip.*png/.test(k); }).length, 2);

// a phone that lies on its side (932 x 480, as host/shell.js makes it): every dialog can be ended with a finger, and the window doesn't grow out of the screen
t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(300); OPTS.width = 932; OPTS.height = 480; light(); t.h.click(40, 460); t.wait(400); t.type('writer'); t.key('Enter'); t.wait(900); t.find(); t.type('hello');
function tap(x, y) { t.h.click(x, y); t.wait(300); } function format(up) { tap(180, 43); for (var i = 0; i < up; i++) t.key('ArrowUp'); t.key('Enter'); t.wait(300); }
var low = function () { return look(8, 382, 200, 406); }, foot = low(); format(2); t.shot('low-styles'); tap(284 + 9, 208 - 0); tap(624, 398); t.key('n', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(400); t.shot('low-new'); tap(626, 407);
t.check('the lower edge is still in the window', low(), foot); t.key('S', CTRL | SHIFT); t.wait(400); t.key('a', CTRL); t.type('/home/Documents/low.leaf'); t.shot('low-save'); tap(703, 400); t.check('styles, templates, saving: with a finger', [text('/home/Documents/low.leaf'), /^look text .*bold/m.test(t.file('/home/Documents/low.leaf') || '')], ['hello', true]);
t.done();
