'use strict';
// A whole match of Bluster between two Lanterns: asked and taken back, asked by both in the same moment, played to its end over a line
// that is sometimes slow, and played again.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js');
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, WD = 640, HT = 480, X = 0;
var P = {}, files = {}; ['desktop', 'tincan', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/bluster.lx'] = 'apps/bluster/main.tlw'; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
var air = new F.Air({ latency: 60 }), a = boot('a', 'chrome'), b = boot('b', 'safari'), all = [a, b];
function boot(name, style) { var w = W.create(air.cfg(style)), h = K.machine(P, { files: files, user: new K.Store(16384), wire: w, limit: 100000, width: WD, height: HT }); h.name = name; h.wire = w; return h; }
async function pass(ms, step) { for (var n = Math.ceil(ms / (step || 8)); n > 0; n--) { a.wait(step || 8); b.wait(step || 8); await air.pass(step || 8); } }
function shot(n) { shots++; if (dir) all.forEach(function (h) { h.shot(path.join(dir, 'match-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function slot(h) { for (var i = 0; i < 8; i++) if (h.wire.name(i) === 'bluster') return i; return -1; }
function card(h) { return [[320, 240], [500, 200], [130, 240]].every(function (p) { return (h.pixel(p[0], p[1]) & 0xffffff) === 0x423420; }); }      // the card at the end lies over the pond
(async function () {
  var n, seed = 3, keys = [258, 259, 32, 32]; function rnd(m) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % m; }
  await pass(1500, 20); all.forEach(function (h) { h.key('Escape'); h.key('Meta'); }); await pass(400); all.forEach(function (h) { h.type('tin can'); }); await pass(300); all.forEach(function (h) { h.key('Enter'); }); await pass(1200);
  a.wire.act(1); await pass(3000, 20); b.wire.take(a.wire.text()); b.wire.act(3); await pass(3000, 20); a.wire.take(b.wire.text()); await pass(1500); check('joined', a.wire.state() === 7 && b.wire.state() === 7, [a.wire.state(), b.wire.state()]);
  shot('joined'); function play(h) { h.click(X + (h === a ? 300 : 202), 94); h.wait(30); h.key('ArrowDown'); h.key('Enter'); }
  // asked, and taken back
  play(a); await pass(500); shot('asked'); check('nothing is started by being asked', slot(a) < 0 && slot(b) < 0);
  a.click(X + 576, 211); await pass(300); shot('taken-back');
  b.click(X + 286, 211); await pass(500); check('taken back: a yes that comes too late starts nothing', slot(a) < 0 && slot(b) < 0);
  // both ask before they hear of each other
  play(a); play(b); await pass(2500); shot('both'); check('both at once: one match', slot(a) >= 0 && slot(b) >= 0, [slot(a), slot(b)]);
  for (n = 0; n < 1500; n++) { // until the end
    all.forEach(function (h) { h.m.send(rnd(2) ? 1 : 2, keys[rnd(4)], 0, 0); }); air.o.latency = n % 300 > 280 ? 350 : 60; await pass(96, 16);
    if (n === 200) shot('playing'); if (slot(a) < 0 || slot(b) < 0 || card(a) && card(b)) break;
  }
  await pass(500); shot('end'); check('to the end, in step', card(a) && card(b) && slot(a) >= 0 && slot(b) >= 0, [slot(a), slot(b), a.wire.state()]); all.forEach(function (h) { keys.forEach(function (k) { h.m.send(2, k, 0, 0); }); });
  a.key('Enter'); await pass(700); shot('again-one'); b.key('Enter'); await pass(3500); shot('again'); check('again: still together', slot(a) >= 0 && slot(b) >= 0);
  a.key('F4', 4); await pass(900); shot('left'); check('one leaves, the other is told', slot(a) < 0 && slot(b) < 0);
  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); });
  console.log('a match over the wire: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
