'use strict';
// Writer in the real system: launcher, saving, Files, the closing question, a power cut, a damaged file, two windows with one
// file, export, and everything small under the mouse.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('writer'), png = require('../../host/png.js').png, CTRL = 2, SHIFT = 1, ALT = 4, W = '/home/Documents/letter.leaf';
var OPTS = { programs: { 'apps/writer.lx': 'apps/writer/main.tlw' } };
function raw(p) { return t.files().files[p] || null; }
function lines(p) { var b = raw(p); return b === null ? [] : b.toString().split('\n').filter(function (l) { return /^(p |: |table |hand |\+)/.test(l); }); }
function text(p) { return lines(p).filter(function (l) { return l[0] === ':'; }).map(function (l) { return l.slice(2); }).join('|'); }
function rescues() { return Object.keys(t.files().files).filter(function (k) { return k.indexOf('/home/.writer/rescue-') === 0; }).length; }
function saveAs(name) { t.key('S', CTRL | SHIFT); t.wait(400); t.key('a', CTRL); t.type(name); t.key('Enter'); t.wait(600); }
function look(x0, y0, x1, y1) { var s = 0; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) s = Math.imul(s, 31) + t.pixel(x, y) | 0; return s; }
function press(x, y) { t.h.move(t.x + x, t.y + y); t.wait(60); t.h.down(t.x + x, t.y + y); t.wait(60); t.h.up(t.x + x, t.y + y); t.wait(250); }
t.start(OPTS); t.key('Escape');

// writing, saving, closing, opening in Files
t.launch('writer'); t.shot('new'); t.type('Dear moth,\n- lamp\noil\n\nIt is lit.'); saveAs(W); t.shot('saved');
t.check('it is in the file', text(W), 'Dear moth,|lamp|oil|It is lit.'); t.check('with its list', lines(W).filter(function (l) { return /list=dots/.test(l); }).length, 2); t.check('no rescue copy is left', rescues(), 0);
t.key('F4', ALT); t.wait(300); t.check('it closes without a question', t.find(), false); t.launch('files'); t.type('doc'); t.key('Enter'); t.wait(400); t.type('letter'); t.key('Enter'); t.wait(1200); t.find(); t.shot('from-files');
t.key('End', CTRL); t.type(' Come!'); t.key('s', CTRL); t.wait(400); t.check('opened from Files, written on, saved', text(W), 'Dear moth,|lamp|oil|It is lit. Come!');

// the question before anything is lost
t.type(' More.'); t.key('F4', ALT); t.wait(300); t.shot('question'); t.key('Escape'); t.wait(200); t.key('s', CTRL); t.wait(300); t.check('Escape stays, nothing is lost', text(W), /Come! More\.$/);
t.type(' Never.'); t.key('F4', ALT); t.wait(300); t.key('ArrowLeft'); t.key('Enter'); t.wait(500); t.check('not saved if one says so', [text(W).slice(-5), rescues()], ['More.', 0]);

// the light goes out
t.launch('writer'); t.type('A long story that nobody has saved'); t.wait(6000); t.check('a rescue copy lies on the disk', rescues(), 1); t.type(' yet'); t.start(OPTS); t.key('Escape'); t.launch('writer'); t.wait(300); t.shot('rescued'); t.key('Enter'); t.wait(400); saveAs('/home/Documents/story.leaf');
t.check('after a power cut it is offered', text('/home/Documents/story.leaf'), 'A long story that nobody has saved'); t.check('and the copy goes when it is saved', rescues(), 0); t.key('F4', ALT); t.wait(300);

// a damaged file
var b = Buffer.from(raw(W)), at = b.indexOf('lamp'); b[at] = 76; t.h.m.give(Buffer.from('broken.leaf'), new Uint8Array(b), 900, 690); t.wait(500); t.launch('broken.leaf'); t.wait(500); t.shot('damaged'); t.key('Enter'); t.wait(200); t.key('s', CTRL); t.wait(400); t.key('a', CTRL); t.type('/home/Documents/mended.leaf'); t.key('Enter'); t.wait(500);
t.check('what is there of a damaged file is read', text('/home/Documents/mended.leaf'), /^Dear moth,\|Lamp\|oil/); t.check('the damaged one stays as it is', raw('/home/Downloads/broken.leaf').equals(b), true); t.key('F4', ALT); t.wait(300);

// two windows with the same file
t.launch('letter.leaf'); t.wait(500); t.launch('writer'); t.key('o', CTRL); t.wait(400); t.key('a', CTRL); t.type(W); t.key('Enter'); t.wait(700); t.find(); t.key('Home', CTRL); t.type('Second: '); t.key('s', CTRL); t.wait(400); t.check('the second window saves', text(W), /^Second: Dear/); t.key('F4', ALT); t.wait(700);
t.find(); t.shot('read-again'); t.key('End', CTRL); t.type(' First.'); t.key('s', CTRL); t.wait(400); t.check('the first one has read it again before it writes', text(W), /^Second: Dear.* First\.$/); t.key('F4', ALT); t.wait(300);

// other formats
t.launch('writer'); t.type('Night\n'); t.h.m.setClip(Buffer.from('Moth\tCount\nash\t12\nghost\t7\n')); t.key('v', CTRL); t.wait(200); t.key('End', CTRL); t.wait(100);
[['Save as PDF', 192, /^%PDF-1/], ['.docx', 218, /^PK/], ['web page', 244, /^<!DOCTYPE html>[^]*<table>/], ['Markdown', 270, /\| Moth \| Count \|\n\| --- \|/], ['plain text', 296, /^Night\nMoth\tCount/]].forEach(function (f, i) {
  var ext = ['pdf', 'docx', 'html', 'md', 'txt'][i], p = '/home/Documents/out.' + ext; press(26, 13); if (!i) t.shot('file-menu'); press(80, f[1]); t.wait(300); t.key('a', CTRL); t.type(p); t.key('Enter'); t.wait(600); t.key('Enter'); t.wait(200); t.check('a copy as ' + f[0], (raw(p) || Buffer.from('nothing')).toString('latin1'), f[2]);
});
t.key('z', CTRL); t.key('z', CTRL); t.wait(100);

// small things under the mouse
var T = '/home/Documents/mouse.leaf'; function kept() { t.key('s', CTRL); t.wait(300); return lines(T); }
t.key('a', CTRL); t.key('Delete'); t.type('one two'); saveAs(T); t.key('a', CTRL); press(288, 48); t.check('the sign for bold', kept().join(), /hand 1 bold/); press(588, 48); t.check('the sign for a list', kept().join(), /list=dots/);
press(135, 48); t.wait(200); press(120, 48 + 18 + 26 * 3 + 13); t.check('the choice of styles', kept().join(), /p head1/); t.key('0', CTRL | ALT); press(645, 48); t.check('ticks', kept().join(), /list=box/);
var hit = null; for (var y = 100; y < 300 && !hit; y++) for (var x = 60; x < 130; x++) if (t.pixel(x, y) !== 0xFFFFFFFF && t.pixel(x + 6, y) !== 0xFFFFFFFF && t.pixel(x + 3, y + 5) === 0xFFFFFFFF && y > 110) { hit = [x + 6, y + 6]; break; }
t.check('there is a box', !!hit, true); if (hit) { var shape = 0, seen = []; t.h.m.o.onCursor = function (n) { shape = n & 255; }; [[hit[0] + 300, hit[1]], hit].forEach(function (p) { t.h.move(t.x + p[0], t.y + p[1]); t.wait(60); seen.push(shape); }); t.check('the pointer over text and over a box', seen, [1, 2]); press(hit[0], hit[1]); t.check('a click ticks it', kept().join(), /list=ticked/); }
press(741, 48); t.wait(200); t.type('two'); var one = look(180, 80, 330, 105); t.shot('find'); press(313, 88); t.check('the find bar counts', look(120, 100, 700, 300) !== 0 && one !== 0, true); press(842, 88); t.wait(200); t.check('and its X closes it', look(300, 74, 330, 100) !== one, true);
var z = look(745, 595, 805, 618); press(825, 607); t.wait(200); t.check('the plus below', look(745, 595, 805, 618) !== z, true); press(737, 607); t.wait(200); var page = look(16, 90, 400, 300); press(707, 607); t.wait(200); t.check('pages and text only', look(16, 90, 400, 300) !== page, true); press(707, 607);
t.key('n', ALT); t.wait(500); t.shot('begin'); press(430, 200); t.wait(400); t.shot('letter'); saveAs('/home/Documents/begun.leaf'); t.check('a template with one click', text('/home/Documents/begun.leaf'), /^Your Name\|/); t.key('F4', ALT); t.wait(300);

// a picture and a table: scaled and moved with the mouse
t.launch('writer'); t.h.m.setClip(Buffer.from('a\tb\nc\td\n')); t.key('v', CTRL); t.wait(200); t.key('End', CTRL); var px = new Uint8Array(200 * 100 * 4).fill(255); for (var i = 0; i < px.length; i += 4) { px[i] = 40; px[i + 1] = 90; }
t.h.m.give(Buffer.from('blue.png'), new Uint8Array(png(px, 200, 100)), t.x + 300, t.y + 300); t.wait(900); var P = '/home/Documents/pic.leaf', r = null; saveAs(P);
for (y = 100; y < 560 && !r; y++) for (x = 100; x < 700; x++) if ((t.pixel(x, y) & 0xffffff) === 0xFF5A28) { r = [x, y]; break; }
function sizes() { t.key('s', CTRL); t.wait(300); return raw(P).toString('latin1').split('\n').filter(function (l) { return /^(hand|table)/.test(l); }).join(); }
t.check('a dropped picture is in the text', [!!r, sizes()], [true, 'table 1 widths=500,500,hand 1 thing=1 w=15000 h=7500']);
if (r) { press(r[0] + 60, r[1] + 40); t.stroke([[r[0] + 200, r[1] + 100], [r[0] + 260, r[1] + 120], [r[0] + 300, r[1] + 140]]); t.wait(200); t.shot('scaled'); t.check('its corner scales it', sizes(), /w=2(2499|2500) h=112(49|50)/); t.stroke([[424, r[1] - 25], [360, r[1] - 25], [300, r[1] - 25]]); t.wait(200); t.check('the border of a column moves', sizes(), /widths=(29\d|30\d),/); t.h.move(t.x + 330, t.y + r[1] - 25); t.wait(60); seen = [shape]; t.h.move(t.x + 300, t.y + r[1] - 25); t.wait(60); t.check('and the pointer shows it', seen.concat(shape), [1, 6]); }
t.key('F4', ALT); t.wait(300); t.done();
