'use strict';
// Two whole Lanterns race on a road that is none of the twelve: Mira draws it with the mouse, opens the race in Tin Can and chooses it; Jonas gets it over the wire, races on it, and has nothing
// of it on the disk before "Keep the road" is pressed. The rules alone: games_switchback_crowd.test.js; the road from a link, opened by a visitor, and from Files: at the end.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), L = require('../../host/link.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, i, ok, pale = 0, WD = 560, HT = 420, K_ALT = 4;
var P = {}, files = {}; ['desktop', 'tincan', 'notice', 'visit', 'files'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/switchback.lx'] = 'apps/switchback/main.tlw'; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 500))); }
var ROAD, LACE = fs.readFileSync(path.join(__dirname, '../../apps/switchback/roads/shoelace.road')), NAMES = ['Mira', 'Jonas'], air = new F.Air({ latency: 30 }), all = NAMES.map(function (n, i) {
  var w = W.create(air.cfg(['chrome', 'firefox'][i])), h = K.machine(P, { files: files, user: new K.Store(16384), wire: w, limit: 100000, width: WD, height: HT }); h.name = n; h.wire = w; return h;
}), a = all[0], b = all[1], t0 = Date.now();
async function pass(ms, step) { step = step || 20; for (var n = Math.ceil(ms / step); n > 0; n--) { all.forEach(function (h) { h.wait(step); }); await air.pass(step); } }
function shot(n, l) { shots++; if (verbose) console.log('     ' + n + ', ' + (Date.now() - t0) + ' ms'); if (dir) (l || all).forEach(function (h) { h.shot(path.join(dir, 'road-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function disk(h) { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8).files; }
function file(h, n) { var b = disk(h)[n]; return b ? Buffer.from(b.data || b) : Buffer.alloc(0); }
function awards(h) { return file(h, '/home/.games/awards.txt').toString('latin1'); }
function away(h) { h.click(370, 398); }                        // the button in the bar below: puts the window away, or brings it back; nothing is drawn then, and all goes faster
function roads(h) { var f = disk(h); return Object.keys(f).filter(function (n) { return /\.road$/.test(n); }); }
function lines(h) { for (var i = 0, l = []; i < 40; i++) if (h.wire.name(i) === 'carts') l.push(i); return l; }
function paper(h) { var n = 0, c = h.pixel(500, 380); for (var y = 60; y < 420; y += 12) for (var x = 10; x < 630; x += 12) if (h.pixel(x, y) === c) n++; return n; }      // how much of the window has the colour of the spot where a parcel shows bare paper
function peers(h) { return lines(h).filter(function (c) { return h.wire.peer(c) === 1; }).length; }
async function seek(h, x, test) { for (var y = HT - 60; y > 100; y -= 14) { h.click(x, y); await pass(60); if (test()) return true; } return false; }
async function until(test, most, step) { for (var t = 0; t < most; t += 1000) { await pass(1000, step || 50); if (test()) return true; } return false; }
(async function () {
  await pass(1500); all.forEach(function (h) { h.key('Escape'); }); a.key('Meta'); await pass(400); a.type('switchback'); await pass(300); a.key('Enter'); await pass(2500); shot('title', [a]);
  a.key('b'); await pass(1500); shot('workshop', [a]); a.down(280, 120); await pass(40); for (i = 1; i <= 24; i++) { a.move(280 + Math.round(60 * Math.sin(i / 5)), 120 + i * 7, 1); await pass(20); } a.up(280 + Math.round(60 * Math.sin(24 / 5)), 288); await pass(6000); shot('drawn', [a]);
  check('what was drawn is kept', roads(a).join() === '/home/Roads/My road.road', roads(a)); ROAD = file(a, '/home/Roads/My road.road'); a.key('F4', K_ALT); await pass(700);
  all.forEach(function (h) { h.key('Meta'); }); await pass(400); all.forEach(function (h) { h.type('tin can'); }); await pass(300); all.forEach(function (h) { h.key('Enter'); }); await pass(1200); all.forEach(function (h, k) { h.click(224, 160); h.type(NAMES[k]); }); await pass(200); shot('cans');
  a.wire.act(1); await pass(2600); b.wire.take(a.wire.text()); b.wire.act(3); await pass(2600); a.wire.take(b.wire.text()); await pass(900); check('joined', b.wire.state() === 7);
  b.click(202, 92); await pass(200); b.key('ArrowDown'); b.key('Enter'); await pass(600); await seek(a, 330, function () { return lines(a).length > 0; }); await until(function () { return peers(a) === 1; }, 9000); check('both are in the race', peers(a) === 1 && lines(b).length === 1);
  // the button above at the right: the roads that people build; the first one behind the place for a new one
  a.click(490, 60); await pass(500); a.key('ArrowRight'); await pass(2500); shot('chosen'); check('nothing of it is on the other disk', roads(b).length === 0, roads(b));
  a.key('Enter'); await pass(6000, 50); shot('racing'); check('nothing yet', roads(b).length === 0, roads(b)); all.forEach(function (h) { h.key('p'); away(h); });
  ok = await until(function () { return all.every(function (h) { return /switchback friend/.test(awards(h)); }); }, 90000); check('both are down', ok, all.map(awards)); all.forEach(away); await pass(9000, 50); shot('table'); check('still nothing on the other disk', roads(b).length === 0, roads(b)); check('who has built it is told so, and nobody else', /switchback host/.test(awards(a)) && !/switchback host/.test(awards(b)) && !/switchback own/.test(awards(b)));
  b.key('ArrowLeft'); b.key('ArrowLeft'); b.key('Enter'); await pass(700); shot('kept', [b]); check('kept when that was asked for', roads(b).join() === '/home/Roads/My road.road', roads(b)); check('the same bytes', ROAD.length > 100 && file(b, '/home/Roads/My road.road').equals(ROAD));
  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); });
  // a link that holds the road, opened by somebody who has never seen this
  var v = K.machine(P, { files: files, user: new K.Store(16384), limit: 100000, width: 640, height: 480, link: { base: L.HOME, file: { state: 1, name: 'Shoelace.road', data: new Uint8Array(LACE) }, ask: function () {} } }); v.name = 'visitor';
  v.wait(1500); shot('parcel', [v]); pale = paper(v); v.click(78, 399); v.wait(2500); shot('opened', [v]); v.key('Enter'); v.wait(4000); shot('riding', [v]); check('the link opens in the game, and the road is ridden', pale > 500 && paper(v) < pale / 4, [pale, paper(v)]);
  check('the visitor: nothing crashed', !v.halted && !v.output.some(function (l) { return /^crash|HALTED/.test(l); }), v.output.slice(-6));
  console.log('a road for two: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
