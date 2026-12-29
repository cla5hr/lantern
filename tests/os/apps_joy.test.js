'use strict';
// Game controllers (os/joy.tlw): the pointer, clicks, arrows that repeat, the launcher, buttons as keys in a game, two players, an unplugged one.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('controllers'), games = {}; ['taper', 'bluster', 'vesper', 'sootfall'].forEach(function (g) { var one = g === 'vesper'; games['apps/' + g + '.lx'] = 'apps/' + g + (one ? '' : '/main') + '.tlw'; }); games['apps/settings.lx'] = 'apps/settings.tlw';
games['apps/t_joy.lx'] = 'tests/os/apps_joy.tlw';
t.start({ programs: games, files: { 'share/apps.txt': require('fs').readFileSync('share/apps.txt', 'utf8') + '\n/sys/apps/t_joy.lx|Joytest|text|system|\n' } }); t.key('Escape'); t.wait(200);
function area(x0, y0, x1, y1) { var o = []; for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) o.push(t.h.pixel(x, y)); return o; }
function differs(a, b) { var n = 0; a.forEach(function (v, i) { if (v !== b[i]) n++; }); return n; }
function press(b, at) { t.h.stick(0, b, at); t.h.stick(0, ''); t.wait(120); }
var bare = area(0, 100, 560, 640), corner = area(760, 560, 1020, 640);
t.h.stick(0, ''); t.wait(300); t.shot('here'); t.check('the desktop says that one is there', differs(corner, area(760, 560, 1020, 640)) > 5000, true);
t.h.stick(0, '', { x: 1 }, 200); t.h.stick(0, ''); t.wait(100); t.shot('pointer');
press('Start'); t.check('Start opens the launcher', differs(bare, area(0, 100, 560, 640)) > 50000, true); press('B'); t.check('B leaves it', differs(bare, area(0, 100, 560, 640)) < 900, true); t.shot('left');
// a program that writes down what it gets
t.launch('joytest');
function log() { return (t.file('/home/joy.txt') || '').trim().split('\n'); }
function clear() { t.key('F9'); t.wait(200); }
clear(); t.h.move(t.x + 100, t.y + 100); t.wait(100); clear(); press('A'); t.key('F10'); t.wait(200); t.check('A clicks where the pointer is', log().filter(function (l) { return /^(down|up)/.test(l); }), ['down 0 100 100', 'up 0 100 100']);
clear(); press('X'); t.key('F10'); t.wait(200); t.check('X is the right button', log().filter(function (l) { return /^(down|up)/.test(l); }), ['down 2 100 100', 'up 2 100 100']);
clear(); t.h.stick(0, 'Down', null, 700); t.h.stick(0, ''); t.wait(100); press('A'); t.key('F10'); t.wait(200); var l = log().filter(function (x) { return /^key|^let/.test(x); });
t.check('an arrow repeats while it is held', [l[0], l.filter(function (x) { return x === 'key 259 16'; }).length >= 3, l.indexOf('let 259') > 3], ['key 259 0', true, true]); t.check('after the arrows A is Enter', l.slice(-3, -1), ['key 13 0', 'let 13']);
clear(); t.h.stick(0, '', { ry: 1 }, 200); t.h.stick(0, ''); t.wait(100); t.key('F10'); t.wait(200); var w = 0; log().forEach(function (x) { var m = /^wheel (-?\d+)/.exec(x); if (m) w += +m[1]; }); t.check('the right stick turns the wheel', w > 100 && w < 400 ? 'yes' : w, 'yes');
// keys of its own
clear(); t.key('F8'); t.wait(200); t.h.stick(0, 'B Left'); t.h.stick(0, 'Left'); t.h.stick(0, ''); t.wait(100); t.h.stick(1, 'B'); t.h.stick(1, ''); t.wait(100); t.h.stick(0, '', { x: 0.45 }); t.h.stick(0, '', { x: 0.7 }); t.h.stick(0, '', { x: 0.4 }); t.h.stick(0, '', { x: 0.3 }); t.h.stick(0, ''); t.wait(100); t.key('F10'); t.wait(200);
t.check('buttons are the keys the window asked for, the stick is the arrows', log().filter(function (x) { return /^key|^let/.test(x) && !/ 27[0-9]| 28[0-9]/.test(x); }), ['key 122 0', 'key 256 0', 'let 122', 'let 256', 'key 113 0', 'let 113', 'key 257 0', 'let 257']);
clear(); t.h.stick(0, 'A', { x: 0.5, right: 0.25 }); t.key('F7'); t.wait(200); t.check('and it can read how far the stick leans', log().filter(function (x) { return /^joy/.test(x); }), ['joy 2 1 64 32']);
t.h.stick(0, null); t.h.stick(1, null); t.wait(100); t.key('F10'); t.wait(200); t.check('unplugged while a button is down: it is let go', log().filter(function (x) { return /^let 32/.test(x); }).length, 1); clear(); t.key('F7'); t.wait(200); t.check('none is left', log().filter(function (x) { return /^joy/.test(x); }), ['joy 0 0 0 0']);
t.key('F4', 4); t.wait(300);
// a game: a card first, then its own keys
t.h.stick(0, ''); t.wait(200); t.launch('taper'); t.wait(500); t.shot('taper'); var card = area(t.x + 100, t.y + 100, t.x + 500, t.y + 400); press('A'); t.wait(500); t.shot('taper-play'); t.check('A begins the game', differs(card, area(t.x + 100, t.y + 100, t.x + 500, t.y + 400)) > 20000, true);
press('Start'); t.wait(400); t.shot('taper-pause'); press('Start'); t.wait(300); t.key('F4', 4); t.wait(400);
t.launch('sootfall'); t.wait(500); t.key('Enter'); t.wait(1500); t.key('Enter'); t.wait(1000); var bag = area(t.x + 795, t.y + 105, t.x + 880, t.y + 135); press('R'); t.wait(600); t.shot('salt'); t.check('the shoulder buttons are digits in Sootfall: there goes the salt', differs(bag, area(t.x + 795, t.y + 105, t.x + 880, t.y + 135)) > 20, true); t.key('F4', 4); t.wait(400);
t.launch('controllers'); t.wait(300); t.shot('settings'); var page = area(t.x + 200, t.y + 20, t.x + 500, t.y + 220); t.h.stick(0, 'B Up'); t.wait(200); t.shot('settings-lit'); t.check('Settings shows what is pressed and does nothing else', [differs(page, area(t.x + 200, t.y + 20, t.x + 500, t.y + 220)) > 200, differs(page, area(t.x + 200, t.y + 20, t.x + 500, t.y + 220)) < 9000], [true, true]); t.h.stick(0, '');
t.done();
