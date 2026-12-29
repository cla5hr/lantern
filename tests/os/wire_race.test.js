'use strict';
// A race in Switchback between two Lanterns joined by Tin Can: asked with "Play…", accepted, driven down a road over a line that is sometimes slow.
// Each second both compare a sum of all carts (lib/pair.tlw) and end the match when it differs: if both are still there at the end, they agreed.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js');
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, WD = 640, HT = 480, X = 0;
var P = {}, files = {}; ['desktop', 'tincan', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/switchback.lx'] = 'apps/switchback/main.tlw'; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
var air = new F.Air({ latency: 60 }), a = boot('a', 'chrome'), b = boot('b', 'firefox'), all = [a, b];
function boot(name, style) { var w = W.create(air.cfg(style)), h = K.machine(P, { files: files, user: new K.Store(16384), wire: w, limit: 100000, width: WD, height: HT }); h.name = name; h.wire = w; return h; }
async function pass(ms, step) { for (var n = Math.ceil(ms / (step || 8)); n > 0; n--) { a.wait(step || 8); b.wait(step || 8); await air.pass(step || 8); } }
function shot(n) { shots++; if (dir) all.forEach(function (h) { h.shot(path.join(dir, 'race-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function slot(h) { for (var i = 0; i < 8; i++) if (h.wire.name(i) === 'switchback') return i; return -1; }
function sum(h) { var s = 0; for (var y = 60; y < 460; y += 5) for (var x = 60; x < 580; x += 5) s = Math.imul(s, 31) + h.pixel(x, y) | 0; return s; }
(async function () {
  var n, seed = 8, keys = [256, 257, 32]; function rnd(m) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % m; }
  await pass(1500, 20); all.forEach(function (h) { h.key('Escape'); h.key('Meta'); }); await pass(400); all.forEach(function (h) { h.type('tin can'); }); await pass(300); all.forEach(function (h) { h.key('Enter'); }); await pass(1200);
  a.wire.act(1); await pass(3000, 20); b.wire.take(a.wire.text()); b.wire.act(3); await pass(3000, 20); a.wire.take(b.wire.text()); await pass(1500); check('joined', a.wire.state() === 7 && b.wire.state() === 7, [a.wire.state(), b.wire.state()]);
  a.click(X + 300, 94); await pass(100); a.key('ArrowDown'); a.key('Enter'); await pass(600); shot('asked'); check('nothing is started by being asked', slot(a) < 0 && slot(b) < 0);
  b.click(X + 286, 211); await pass(3000); shot('meet'); check('accepted: both are in the race', slot(a) >= 0 && slot(b) >= 0, [slot(a), slot(b)]);
  var before = [sum(a), sum(b)], most = arg.indexOf('--long') >= 0 ? 1100 : 330;
  for (n = 0; n < most; n++) { // different keys on both sides, a line that hesitates
    all.forEach(function (h) { h.m.send(rnd(3) ? 1 : 2, keys[rnd(3)], 0, 0); }); air.o.latency = n % 110 > 98 ? 320 : 60; await pass(96, 16);
    if (n === 90 || n === 250) shot('driving'); if (slot(a) < 0 || slot(b) < 0) break;
  }
  shot('end'); check('still together after ' + n + ' changes of keys', slot(a) >= 0 && slot(b) >= 0 && a.wire.state() === 7, [slot(a), slot(b), a.wire.state()]); check('the pictures move', sum(a) !== before[0] && sum(b) !== before[1]);
  a.key('F4', 4); await pass(1500); shot('left'); check('one leaves, the other is told', slot(a) < 0 && slot(b) < 0, [slot(a), slot(b)]);
  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); });
  console.log('a race over the wire: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
