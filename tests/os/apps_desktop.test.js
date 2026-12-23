'use strict';
// The desktop and the tour: launcher, sums, wallpaper by menu and by settings, icons from the
// Desktop folder, the dock, the tour's switch, restart.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('desktop');
function sky() { return (t.h.pixel(500, 6) & 0xFFFFFF).toString(16); }
function changed(a, x0, y0, x1, y1) { var n = 0, b = area(x0, y0, x1, y1); for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) n++; return n; }
function area(x0, y0, x1, y1) { var o = []; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) o.push(t.h.pixel(x, y)); return o; }
function write(path, lines) { t.launch('editor'); t.type(lines); t.key('s', 2); t.wait(400); t.key('a', 2); t.type(path); t.key('Enter'); t.wait(500); t.key('F4', 4); t.wait(300); }
t.start(); t.find(); t.shot('tour');
t.key('Enter'); t.key('Enter'); t.wait(200); t.shot('tour-3');
t.click(300, 250); t.wait(900); t.find(); t.shot('paint');
t.check('the tour opens Paint with the picture to colour in', [t.h.pixel(t.x + 106 + 360, t.y + 81 + 5) >>> 0, t.x], [0xFFFFFFFF, 156]);
t.key('F4', 4); t.wait(300); t.check('and is still there', t.find(), true);
t.click(30, 440 - 28); t.check('switching it off is kept', t.setting('welcome'), 'off');
t.key('Escape'); t.wait(200); t.check('Escape closes it', t.find(), false);

var dusk = sky(); t.h.click(600, 500, 2); t.wait(300); t.shot('menu'); t.key('ArrowDown'); t.key('ArrowDown'); t.key('ArrowDown'); t.key('ArrowDown'); t.key('ArrowDown'); t.shot('menu-5'); t.key('Escape');
t.check('Escape in the menu changes nothing', [sky(), t.setting('wallpaper')], [dusk, null]);
t.h.click(600, 500, 2); t.wait(300); t.type('nnn'); t.shot('menu-n'); t.key('Enter'); t.wait(500);
t.check('Night from the menu', [t.setting('wallpaper'), sky() !== dusk], ['night', true]); t.shot('night');
var clock = area(900, 662, 1020, 694);
t.h.click(58, 678); t.wait(400); t.type('19*21+1'); t.shot('sum'); t.key('Enter'); t.wait(300); t.check('a sum in the launcher', t.h.clip, '400');
write('/home/Desktop/Note.txt', 'hello'); t.check('a file in the Desktop folder', t.file('/home/Desktop/Note.txt'), 'hello');
t.wait(2500); t.shot('icon'); t.double(-t.x + 58, -t.y + 50); t.wait(500); t.check('a double click on Home opens Files', t.find(), true); t.key('F4', 4); t.wait(300);
// the settings file changes behind the desktop's back
var night = sky(), clock = area(900, 662, 1020, 694);
t.launch('editor'); t.key('o', 2); t.wait(400); t.type('/home/.settings'); t.key('Enter'); t.wait(500); t.key('a', 2); t.type('welcome=off\nplanted=yes\nwallpaper=/home/Pictures/Small moth.png\nclock=12\n'); t.key('s', 2); t.wait(2500); t.key('F4', 4); t.wait(400); t.shot('moth');
t.check('it follows the file: a picture of one\'s own, the other clock', [sky() !== night, changed(clock, 900, 662, 1020, 694) > 20], [true, true]);
var bare = area(800, 420, 1000, 640); t.h.click(975, 678); t.wait(400); t.shot('calendar'); t.check('the clock opens the calendar', changed(bare, 800, 420, 1000, 640) > 30000, true);
t.key('Escape'); t.wait(300); t.check('Escape closes it', changed(bare, 800, 420, 1000, 640), 0);
t.launch('paint'); t.launch('calc'); t.shot('dock'); t.h.key('Tab', 4); t.wait(300); var a = t.x; t.find(); t.check('Alt+Tab goes to the other window', t.x !== a, true);

// workspaces, snapping, messages, pictures of the screen, the Meta key (paint and calc are open)
t.launch('files'); var place = [t.x, t.y];
t.key('ArrowLeft', 6); t.wait(200); t.find(); t.check('Ctrl+Alt+Left: the left half', [t.x, t.y], [0, 30]);
t.key('ArrowUp', 6); t.key('ArrowUp', 6); t.key('ArrowDown', 6); t.wait(200); t.find(); t.check('up, up, down: where it was', [t.x, t.y], place);
t.h.drag(t.x + 200, t.y - 15, 1023, 400); t.wait(300); t.shot('snapped'); t.h.click(900, 14); t.wait(200); t.check('dragged to the right edge it takes half of the screen', [t.h.pixel(521, 8) >>> 0, t.h.pixel(930, 8) >>> 0], [0xFFEFF7FB, 0xFFEFF7FB]);
t.key('2', 6); t.wait(300); t.shot('workspace-2'); t.check('the second workspace is empty', t.find(), false);
t.launch('calc'); var calc = [t.x, t.y]; t.key('1', 6); t.wait(200); t.find(); t.check('the first one is as it was', t.x !== calc[0], true);
t.key('2', 6); t.wait(200); t.find(); t.check('and the second keeps its own', [t.x, t.y], calc); t.key('F4', 4); t.wait(300); t.key('1', 6); t.wait(300);
t.h.click(500, 678, 2); t.wait(300); t.shot('dock-menu'); t.key('Escape'); t.wait(200);
var wall = area(0, 140, 400, 640); t.key('Meta', 8); t.wait(300); t.check('Meta opens the launcher', changed(wall, 0, 140, 400, 640) > 50000, true); t.key('Meta', 8); t.wait(300); t.check('and closes it', changed(wall, 0, 140, 400, 640), 0);
t.key('F1', 4); t.wait(300); t.check('Alt+F1 too', changed(wall, 0, 140, 400, 640) > 50000, true); t.key('Escape'); t.wait(300);
t.key('PrintScreen'); t.wait(900); t.shot('picture'); var pic = Object.keys(t.files().files).filter(function (n) { return /Pictures\/Screen /.test(n); });
t.check('a picture of the screen', [pic.length, pic.length ? t.files().files[pic[0]].readUInt32BE(16) : 0], [1, 1024]);
t.h.move(300, 300); t.wait(100); t.check('with a message in the corner', t.h.pixel(1010, 640) >>> 0, 0xFFEFF7FB); t.wait(9000); t.check('that goes away by itself', t.h.pixel(1010, 640) >>> 0 !== 0xFFEFF7FB, true);
// rest: nothing wakes the machine but the clock. The date has to go on with the machine's time, which is moved forward here
t.h.click(700, 678); t.wait(1000); t.h.m.o.unix = function () { return Math.floor(1700000000 + t.h.now() / 1000); };
var rest = []; for (var i = 0; i < 6; i++) { var r; do r = t.h.m.run(5); while (r === 0); t.h.skip += Math.max(r, 0) + 1; rest.push(Math.round(r / 1000)); }
rest = rest.slice(2); t.check('at rest only the clock wakes the machine, once a minute', rest.every(function (s) { return s >= 58 && s <= 61; }) ? 'yes' : rest, 'yes');

t.start(); t.wait(300); t.shot('restart'); t.check('no tour after it was switched off', t.find(), false); t.check('the wallpaper is there again', sky() !== night && sky() !== dusk, true);
t.done();
