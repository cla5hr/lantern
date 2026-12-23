'use strict';
// Daybook: writing pages, what is kept, turning them, looking for words, and the desktop's part: dots in its
// calendar, a click on a day, times that are called out. The clock begins at nine on 23 December 2026.
var t = require('./apps_host.js')('daybook'), CTRL = 2, ALT = 4, D = '/home/Daybook/2026-12-', base = Date.UTC(2026, 11, 23, 9, 0, 0) / 1000;
t.start({ programs: { 'apps/daybook.lx': 'apps/daybook.tlw' }, zone: 0, unix: function () { return base + (t.h ? Math.floor(t.h.m.time() / 1000) : 0); } });
t.h.key('Escape'); t.wait(300);
function names() { var f = t.files().files; return Object.keys(f).filter(function (p) { return /^\/home\/Daybook\/./.test(p); }).sort().map(function (p) { return p.slice(D.length, -4); }).join(); }
function orange(x0, y0, x1, y1) { var n = 0; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) if ((t.h.pixel(x, y) & 0xFFFFFF) === 0x2B77D9) n++; return n; }
t.launch('daybook'); t.shot('empty');
t.type('Snow in the garden.\nTwo moths at the lamp.'); t.wait(2500);
t.check('kept without being asked', [names(), t.file(D + '23.txt')], ['23', 'Snow in the garden.\nTwo moths at the lamp.']);
t.key('ArrowRight', ALT); t.type('10:00 water the primroses'); t.key('ArrowRight', ALT); t.wait(300);
t.check('turning the page keeps it', [names(), t.file(D + '24.txt')], ['23,24', '10:00 water the primroses']);
t.key('PageUp', CTRL); t.key('PageUp', CTRL); t.shot('today'); t.type('\nMore.'); t.key('s', CTRL); t.wait(300);
t.check('back again, writing goes on at the end', t.file(D + '23.txt'), 'Snow in the garden.\nTwo moths at the lamp.\nMore.');
t.key('f', CTRL); t.type('PRIM'); t.wait(300); t.shot('found'); t.click(100, 336); t.wait(300); t.key('a', CTRL); t.key('Backspace'); t.key('PageDown', CTRL); t.wait(300);
t.check('found and rubbed out: the page is gone', names(), '23');
t.click(14 + 32 * 3 + 16, 66 + 30 * 4 + 14); t.type('last day'); t.key('F4', ALT); t.wait(400); t.check('a click on a day, closing keeps the page', [names(), t.file(D + '31.txt')], ['23,31', 'last day']);
// the desktop: its calendar has a dot, and a click opens the day
t.h.click(975, 678); t.wait(400); t.shot('calendar'); var bar = [746, 314];      // its corner
function spot(i) { var c = 1 + i; return [bar[0] + 15 + c % 7 * 35, bar[1] + 146 + Math.floor(c / 7) * 30]; }      // December 2026 begins on a Tuesday
function dot(d) { var p = spot(d - 1); return orange(p[0] + 14, p[1] + 22, p[0] + 21, p[1] + 28) > 2; }
t.check('dots in the calendar', [dot(30), dot(31)], [false, true]);
var p = spot(30); t.h.click(p[0] + 17, p[1] + 10); t.wait(900); t.find(); t.shot('from-calendar'); t.key('End', CTRL); t.type('!'); t.key('s', CTRL); t.wait(300); t.check('a click opens the page', t.file(D + '31.txt'), 'last day!');
// a time that comes; others that are none
var min = new Date((base + Math.floor(t.h.m.time() / 1000) + 90) * 1000).toISOString().slice(11, 16);
t.key('Home', ALT); t.wait(200); t.key('End', CTRL); t.type('\n7:5 no time\n99:99 neither\n' + min + ' the kettle\n23:59 bed'); t.key('F4', ALT); t.wait(300);
var before = orange(680, 540, 700, 650); t.wait(130000); t.shot('called'); t.check('the desktop calls it out, and it stays', orange(680, 540, 700, 650) > before + 40, true);
t.h.click(850, 620); t.wait(1000); t.find(); t.shot('opened'); t.type('?'); t.key('s', CTRL); t.wait(300); t.check('a click on the message opens the page', t.file(D + '23.txt'), /23:59 bed\?$/);
t.done();
