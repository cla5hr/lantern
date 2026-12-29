'use strict';
// Settings, Storage: the offer to install Lantern as an app, in every kind of place it can run in (host/app.js says which).    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('install'), asked = [];
t.start({ programs: { 'apps/settings.lx': 'apps/settings.tlw' } }); t.key('Escape'); t.wait(200);
t.h.m.o.onScreen = function (v) { asked.push(v); if (v === 6) t.h.m.look &= ~32; };
function open(look) { t.h.m.look = look; t.h.key(' ', 2); t.wait(300); t.type('install lantern'); t.wait(300); t.key('Enter'); t.wait(900); if (!t.find()) throw new Error('no window'); t.key('Tab'); }
function shut() { t.key('F4', 4); t.wait(300); }
function page() { var s = '', x, y; for (y = 60; y < 480; y += 2) for (x = 180; x < 640; x += 3) s += t.pixel(x, y) === t.pixel(178, 100) ? ' ' : '#'; return s; } // what is written where
open(0); var plain = page(); t.shot('plain'); shut();
open(32); var can = page(); t.shot('can'); t.check('where the browser can install it, the page says so', can === plain, false);
for (var y = 200; y < 470 && !asked.length; y += 15) t.click(235, y);
t.h.move(5, 5, 0); t.wait(300); t.shot('asked'); t.check('the button asks the browser, once', asked, [6]); t.check('then the offer is gone', page() === plain, true); shut();
open(128); var hand = page(); t.shot('hand'); t.check('on an iPhone it tells how', [hand === plain, hand === can], [false, false]); shut();
open(64); var app = page(); t.shot('app'); t.check('inside the app there is no offer, and no talk of a browser', [app === plain, app === can, app === hand], [false, false, false]); shut();
open(32); t.h.wheel(t.x + 400, t.y + 300, 900); t.wait(300); t.shot('below'); t.check('the page can be scrolled where it is too long', page() === can, false);
t.done();
