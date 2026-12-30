'use strict';
// A phone's screen and fingers: windows fill it, their buttons are easier to hit, Neap and the terminal make buttons for
// keys, and places that scroll say so.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('phone'), pads = [], shape = 0;
t.start({ width: 480, height: 816, programs: { 'apps/neap.lx': 'apps/neap/main.tlw', 'apps/bluster.lx': 'apps/bluster/main.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'apps/writer.lx': 'apps/writer/main.tlw', 'apps/settings.lx': 'apps/settings.tlw', 'bin/sh.lx': 'bin/sh.tlw' } });
var o = t.h.m.o; o.onPad = function (l) { pads = l; }; o.onCursor = function (n) { shape = n; }; t.h.m.look = 2;
function open(name) { t.h.click(58, 794); t.wait(400); t.type(name); t.key('Enter'); t.wait(1200); }
function keys() { return pads.map(function (p) { return p.key; }).join(); }
function inside() { return pads.every(function (p) { return p.x >= 0 && p.y >= 30 && p.w > 30 && p.h > 30 && p.x + p.w <= t.h.m.width && p.y + p.h <= t.h.m.height - 44; }); }
var TITLE = 0xFFEFF7FB;
function full() { return (t.h.pixel(3, 15) >>> 0) === TITLE && (t.h.pixel(t.h.m.width - 3, 15) >>> 0) === TITLE; }
t.key('Escape'); t.wait(300);
open('settings'); t.shot('settings'); t.check('a window fills the small screen', full(), true);
t.h.move(350, 500); t.wait(100); t.check('a finger can move the wallpapers', shape >> 8, 1); t.h.move(60, 600); t.wait(100); t.check('and nothing beside them', shape >> 8, 0);
var before = []; for (var y = 60; y < 700; y += 7) before.push(t.h.pixel(350, y)); t.h.m.send(6, 350, 500, 150); t.wait(300); var after = []; for (y = 60; y < 700; y += 7) after.push(t.h.pixel(350, y)); t.check('they move', before.join() !== after.join(), true);
// all of Settings is within reach: what was beside something on a wide window lies below it here
t.h.click(64, 144); t.wait(500); t.shot('date'); t.h.click(390, 250); t.wait(500); t.check('12 hours can be chosen', t.setting('clock'), '12'); t.h.click(270, 250); t.wait(500); t.check('and 24 again', t.setting('clock'), '24');
var asked = 0; o.onAsk = function () { asked++; }; t.h.click(64, 228); t.wait(500); t.shot('storage'); t.h.click(290, 473); t.wait(500); t.check('a copy can be brought back', asked, 1);
t.h.click(480 - 6, 6); t.wait(400); t.check('the corner closes it', full(), false);
open('neap'); t.shot('neap'); t.check('Neap makes its keys', [keys(), inside()], ['256,257,120,32', true]);
t.h.click(58, 794); t.wait(400); t.check('not while the launcher is in front', pads.length, 0); t.key('Escape'); t.wait(300); t.check('and again afterwards', pads.length, 4);
t.h.m.resize(1058, 480); t.wait(500); t.shot('neap-wide'); var left = pads[0], right = pads[3]; t.check('sideways they stand beside the game', [full(), inside(), left.x + left.w < 200, right.x > 900], [true, true, true, true]);
t.h.m.resize(480, 816); t.wait(500); t.key('F4', 4); t.wait(400); t.check('they go with the game', pads.length, 0);
open('bluster'); for (var i = 0; i < 3; i++) { t.h.click(300, 490); t.wait(200); } t.shot('bluster'); t.check('Bluster for two on one device: three keys for each', [keys(), inside(), pads.slice(0, 3).every(function (p) { return p.x < 130; }), pads.slice(3).every(function (p) { return p.x > 350; })], ['119,115,100,258,259,256', true, true, true]);
t.h.click(408, 392); t.wait(300);
t.h.m.send(1, 119, 0, 0); t.h.m.send(1, 259, 0, 0); t.wait(500); t.h.m.send(2, 119, 0, 0); t.h.m.send(2, 259, 0, 0); t.shot('bluster-two'); t.key('F4', 4); t.wait(400); t.check('they go, too', pads.length, 0);
open('terminal'); t.shot('terminal'); t.check('a row of keys in the terminal', [keys(), inside()], ['27,9,266,45,47,256,257,258,259', true]);
t.type('echo made by hand > /home/x.txt\n'); t.wait(500); t.shot('typed'); t.check('and it works', t.file('/home/x.txt'), 'made by hand\n');
t.key('F4', 4); t.wait(400);
// Writer: a finger moves the text, a tap is for writing, and the caret stays in sight when the keyboard makes the screen lower
open('writer'); for (i = 0; i < 40; i++) t.type('line ' + i + '\n'); t.wait(300); t.h.m.send(6, 200, 400, -500); t.wait(300); t.h.move(200, 400); t.wait(100); t.check('a finger moves the text of Writer, a tap is for writing', [shape & 255, shape >> 8], [1, 1]);
function caret() { for (var k = 0; k < 40; k++) { t.h.wait(60); for (var x = 1; x < 12; x++) for (var y = 100; y < t.h.m.height - 74; y++) { for (var n = 0; n < 16 && (t.h.pixel(14 + x, y + n) & 0xffffff) < 0x505050; n++); if (n === 16) return y; } } return -1; }
t.h.click(16, 660); t.wait(300); t.type('|||'); t.wait(200); t.h.m.resize(480, 420); t.wait(500); t.shot('writer-keyboard'); t.check('the line that is written stays above the keyboard', caret() > 90 && caret() < 350, true); t.h.m.resize(480, 816); t.wait(300);
t.h.m.look = 0; t.h.move(200, 200); t.wait(200); t.check('with a mouse they are gone', pads.length, 0);
t.done();
