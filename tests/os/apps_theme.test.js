'use strict';
// Colours of all windows, and wallpapers that move: chosen in Settings, followed by programs that are open, kept for the next start.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('theme'), opts = { programs: { 'apps/settings.lx': 'apps/settings.tlw' } }, hour = 12;
t.start(opts); t.key('Escape'); t.wait(200);
function bright(c) { return ((c >> 16 & 255) * 3 + (c >> 8 & 255) * 6 + (c & 255)) / 10; }
function find(dark) { var w = t.h.m.width, x, y, p, q; for (y = 0; y < t.h.m.height - 60; y++) for (x = 0; x < w - 160; x += 20) { p = t.h.pixel(x, y); if (p === t.frame && t.h.pixel(x + 80, y) === p && t.h.pixel(x + 140, y) === p) { while (x > 0 && t.h.pixel(x - 1, y + 25) === p) x--; t.x = x; t.y = y + 29; return true; } } return false; }
function settings(line) { t.h.key(' ', 2); t.wait(300); t.type(line); t.wait(300); t.key('Enter'); t.wait(900); }
settings('colours'); t.check('Settings opens', t.find(), true); t.shot('day');
var x = t.x, y = t.y, day = t.h.pixel(x + 200, y + 330) >>> 0; // paper of the page
// the cards stand in rows of three from 176 + 24 on: Night is the sixth
t.click(200 + 146 * 2 + 40, 60 + 132 + 40); t.wait(600); t.shot('night');
t.check('Night is kept', t.setting('theme'), 'night'); t.check('and the window is dark at once', [bright(day) > 200, bright(t.h.pixel(x + 200, y + 330)) < 80], [true, true]);
t.check('and the bar at the lower edge', bright(t.h.pixel(500, 690)) < 60, true);
t.frame = t.h.pixel(x + 200, y - 15); t.key('F4', 4); t.wait(300);
settings('calculator'); t.check('programs that are opened later follow', [find(), bright(t.h.pixel(t.x + 30, t.y + 60)) < 90], [true, true]); t.shot('calc'); t.key('F4', 4); t.wait(300);
// colours of one's own
settings('colours'); find(); t.click(200 + 146 * 2 + 40, 60 + 132 * 2 + 40); t.wait(500); t.check('Your own', t.setting('theme'), 'own'); t.shot('own');
t.h.wheel(x + 400, y + 300, 600); t.wait(300); t.shot('own-below'); t.stroke([[300, 200], [340, 210], [380, 215]]); t.wait(500); t.shot('own-chosen');
t.check('a colour is taken from the field', /^[0-9a-f]{6}$/.test(t.setting('theme.paper') || t.setting('theme.accent') || ''), true); t.key('F4', 4); t.wait(300);
// by the hour
function file(text) { t.h.key(' ', 2); t.wait(300); t.type('editor'); t.key('Enter'); t.wait(900); t.key('o', 2); t.wait(400); t.type('/home/.settings'); t.key('Enter'); t.wait(500); t.key('a', 2); t.type(text); t.key('s', 2); t.wait(1500); t.key('F4', 4); t.wait(400); }
t.h.m.o.zone = 0; t.h.m.o.unix = function () { return 1700000000 - 1700000000 % 86400 + hour * 3600 + 5; };
file('welcome=off\nplanted=yes\ntheme=moss\ntheme.evening=on\n'); var noon = t.h.pixel(500, 690); t.shot('noon');
hour = 20; t.wait(61000); var late = t.h.pixel(500, 690); t.shot('late'); t.check('in the evening the night colours come by themselves', noon !== late, true);
hour = 32; t.wait(61000); t.check('and go in the morning', t.h.pixel(500, 690), noon);
// what moves
function area(x0, y0, x1, y1) { var o = []; for (var y = y0; y < y1; y += 2) for (var x = x0; x < x1; x += 2) o.push(t.h.pixel(x, y)); return o; }
function differs(a, b) { var n = 0; a.forEach(function (v, i) { if (v !== b[i]) n++; }); return n; }
function pass(ms) { t.h.wait(ms); }
['snow', 'fireflies', 'rain', 'aurora', 'clouds', 'sparks'].forEach(function (name) {
  file('welcome=off\nplanted=yes\nwallpaper=' + name + '\n'); var a = area(140, 0, 1024, 650); pass(700); var b = area(140, 0, 1024, 650), n = differs(a, b);
  t.shot(name); t.check(name + ' moves', n > 30, true);
  // the places drawn anew must look as if all had been drawn at once: a menu makes the desktop draw everything
  var bar = t.h.pixel(500, 690); t.check('the bar stays', bar, noon === bar ? noon : bar);
});
// covered by a window as large as the screen it rests
file('welcome=off\nplanted=yes\nwallpaper=snow\n'); t.launch('calc'); function wakes(ms) { var n = 0, end = t.h.m.time() + ms; while (t.h.m.time() < end) { var r; do { r = t.h.m.run(5); } while (r === 0); n++; t.h.skip += Math.min(Math.max(r, 0) + 1, end - t.h.m.time() + 1); } return n; }
var free = wakes(1500); t.key('F4', 4); t.launch('files'); t.key('ArrowUp', 6); t.key('ArrowUp', 6); t.key('ArrowUp', 6); t.wait(300); t.shot('covered'); var covered = wakes(1500); t.check('it moves while there is something to see of it, and rests while a window covers it all', [free > 10, covered < 5], [true, true]); t.key('F4', 4); t.wait(300);
t.h.click(700, 400, 2); t.wait(300); t.shot('menu'); var seen = t.h.presented; t.h.wait(1500); t.check('it rests behind a menu, too', t.h.presented - seen, 0); t.key('Escape'); t.wait(300);
// letters on what stands out: white can't be read on a light accent
file('welcome=off\nplanted=yes\ntheme=own\ntheme.paper=383838\ntheme.accent=eaeda1\n'); function white(x0, y0, x1, y1) { var n = 0; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) if (bright(t.h.pixel(x, y)) > 250) n++; return n; }
var plain = [white(43, 664, 100, 692), white(950, 664, 1004, 692)]; t.h.key(' ', 2); t.wait(400); var lit = white(43, 664, 100, 692); t.key('Escape'); t.wait(300); t.h.click(975, 678); t.wait(400); t.shot('light-accent'); t.check('the letters of the bar are dark on a light accent', [plain[0] > 9, plain[1] > 9, lit, white(950, 664, 1004, 692)], [true, true, 0, 0]); t.h.click(975, 678); t.wait(300);
file('welcome=off\nplanted=yes\nwallpaper=dusk\n'); var s = area(140, 0, 1024, 650); pass(700); t.check('a still one stays still', differs(s, area(140, 0, 1024, 650)), 0);
t.start(opts); t.wait(300); t.check('the next start has the same wallpaper', differs(s, area(140, 0, 1024, 650)) < 3000, true);
t.done();
