'use strict';
// The search of the launcher: names, settings, words in texts, pages, mistakes in typing, keys that open it; lib/finder.tlw.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('find');
t.start({ programs: { 'apps/settings.lx': 'apps/settings.tlw' }, files: { 'web/lamps.example/index.html': '<!DOCTYPE html><title>Lamps &amp; more</title><style>p{color:quince}</style><p>Our <b>quince</b> lamp is sold out.<p>Come again.' } });
t.key('Escape'); t.wait(200);
function area(x0, y0, x1, y1) { var o = 0; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) o = (o * 31 + t.h.pixel(x, y)) | 0; return o; }
function open() { t.h.key(' ', 2); t.wait(300); }
var shut = area(0, 200, 500, 600);
open(); t.check('Ctrl+Space opens the launcher', area(0, 200, 500, 600) !== shut, true); open(); t.check('and closes it', area(0, 200, 500, 600), shut);
t.h.click(700, 300); t.wait(200); t.type('calc'); t.wait(300); t.shot('from-the-desktop'); t.check('typing on the bare desktop searches', area(0, 200, 500, 600) !== shut, true); t.key('Enter'); t.wait(800);
t.check('and Enter opens the first', [t.find(), t.pixel(20, 20) !== 0], [true, true]); t.type('6*7'); t.key('Enter'); t.key('c', 2); t.wait(200); t.shot('calc'); t.key('F4', 4); t.wait(300);
// a text of one's own: the line with the word, in the editor
t.launch('editor'); t.type('one\ntwo\nthe heron sleeps\nfour'); t.key('s', 2); t.wait(400); t.key('a', 2); t.type('/home/Documents/pond.txt'); t.key('Enter'); t.wait(500); t.key('F4', 4); t.wait(300);
open(); t.type('HERON'); t.wait(700); t.shot('heron'); t.key('Enter'); t.wait(900); t.find(); t.shot('heron-open'); t.type('a '); t.key('s', 2); t.wait(400);
t.check('a word in a text opens it at its line', t.file('/home/Documents/pond.txt'), /^one\ntwo\n.*a .*\nfour$/); t.key('F4', 4); t.wait(300);
// settings, with a mistake
open(); t.type('walpaper'); t.wait(300); t.shot('mistake'); t.key('Enter'); t.wait(900); t.check('a setting is found in spite of a mistake', t.find(), true); t.shot('settings'); t.key('F4', 4); t.wait(300);
// a file by its name, in its own program
open(); t.type('moth dance'); t.wait(300); t.key('Enter'); t.wait(1000); t.check('a file by its name', t.find(), true); t.shot('music'); t.key('F4', 4); t.wait(300);
open(); t.type('pond'); t.wait(700); t.shot('pond'); t.key('Escape'); t.wait(300); t.check('Escape leaves it', area(0, 200, 500, 600), shut);
// it rests when it has read everything
open(); t.type('zzzqq'); t.wait(1500); t.shot('nothing'); var a = t.h.m.time(), r; do { r = t.h.m.run(5); } while (r === 0); t.check('then it rests', r > 200 || r < 0, true); t.key('Escape');
t.done();
