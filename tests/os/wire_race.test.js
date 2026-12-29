'use strict';
// Six whole Lanterns in one race of Switchback: joined by Tin Can, one asks for it with "Play…", the one in the middle opens it, the others press Join. A road is chosen and seen by all, they
// race, the sixth comes late, one leaves on the way and comes back for the next race, and then the one in the middle leaves. The rules of the group alone: games_switchback_crowd.test.js.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, WD = 560, HT = 420;
var P = {}, files = {}; ['desktop', 'tincan', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/switchback.lx'] = 'apps/switchback/main.tlw'; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 500))); }
var NAMES = ['Mira', 'Jonas', 'Lea', 'Tom', 'Ada', 'Nils'], air = new F.Air({ latency: 30 }), all = NAMES.map(function (n, i) {
  var w = W.create(air.cfg(['chrome', 'firefox', 'safari'][i % 3])), user = new K.Store(16384), h = K.machine(P, { files: files, user: user, wire: w, limit: 100000, width: WD, height: HT }); h.name = n; h.wire = w; return h;
}), a = all[0], b = all[1], guests = all.slice(1), t0 = Date.now();
async function pass(ms, step) { step = step || 20; for (var n = Math.ceil(ms / step); n > 0; n--) { all.forEach(function (h) { h.wait(step); }); await air.pass(step); } }
function shot(n, l) { shots++; if (verbose) console.log('     ' + n + ', ' + (Date.now() - t0) + ' ms'); if (dir) (l || all).forEach(function (h) { h.shot(path.join(dir, 'race-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function disk(h) { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8); }
function lines(h) { for (var i = 0, l = []; i < 40; i++) if (h.wire.name(i) === 'carts') l.push(i); return l; }
function peers(h) { return lines(h).filter(function (c) { return h.wire.peer(c) === 1; }).length; }
function saved(h) { var f = disk(h).files, r = {}; ['switchback', 'awards'].forEach(function (n) { var b = f['/home/.games/' + n + '.txt']; r[n] = b ? Buffer.from(b.data || b).toString('latin1') : ''; }); return r; }
function sum(h) { var s = 0; for (var y = 90; y < 330; y += 5) for (var x = 60; x < 500; x += 5) s = Math.imul(s, 31) + h.pixel(x, y) | 0; return s; }
async function seek(h, x, test) { for (var y = HT - 60; y > 100; y -= 14) { h.click(x, y); await pass(60); if (test()) return true; } return false; }
function race(h) { h.click(370, 398); }                        // the button in the bar below: puts the window away, or brings it back
async function until(test, most, step) { for (var t = 0; t < most; t += 1000) { await pass(1000, step || 50); if (test()) return true; } return false; }
(async function () {
  var i, ok, was;
  await pass(1500); all.forEach(function (h) { h.key('Escape'); h.key('Meta'); }); await pass(400); all.forEach(function (h) { h.type('tin can'); }); await pass(300); all.forEach(function (h) { h.key('Enter'); }); await pass(1200); shot('start', [a]);
  all.forEach(function (h, k) { h.click(224, 160); h.type(NAMES[k]); }); await pass(200);
  async function come(i) { a.wire.act(1); await pass(2600); all[i].wire.take(a.wire.text()); all[i].wire.act(3); await pass(2600); a.wire.take(all[i].wire.text()); await pass(900); return all[i].wire.state() === 7; }
  for (i = 1; i < 5; i++) check(NAMES[i] + ' is joined', await come(i)); shot('joined');

  // a guest asks for a race, the one in the middle opens it: it starts by itself where it was asked for, and the others find a card
  b.click(202, 92); await pass(200); shot('menu', [b]); b.key('ArrowDown'); b.key('Enter'); await pass(600); shot('asked', [a, b]); check('asking alone opens nothing', all.every(function (h) { return !lines(h).length; }));
  await seek(a, 330, function () { return lines(a).length > 0; }); await pass(900); shot('opened', [a, b, all[2]]); check('open in the middle and where it was asked for', lines(a).length === 5 && lines(b).length === 1 && !lines(all[2]).length, all.map(function (h) { return lines(h).length; }));
  for (i = 2; i < 5; i++) await seek(all[i], 330, function () { return lines(all[i]).length > 0; }); await until(function () { return peers(a) === 4; }, 9000); shot('waiting'); check('four have joined, with one line each', peers(a) === 4 && guests.slice(0, 4).every(function (h) { return lines(h).length === 1; }), all.map(function (h) { return lines(h).length; }));
  a.key('ArrowRight'); a.key('ArrowDown'); await pass(400); shot('chosen'); a.key('Enter'); await pass(2000); check('nothing goes wrong while the road is built', peers(a) === 4); shot('built', [a, b]);
  // the moth steers for everybody who lets go of the wheel: here all, some with P, the others because their window is put away (which costs less time)
  all.slice(0, 2).forEach(function (h) { h.key('p'); }); all.slice(2, 5).forEach(race); await pass(7000, 50); shot('racing'); was = [a, b].map(sum); await pass(1000, 50); check('the pictures move', sum(a) !== was[0] && sum(b) !== was[1]);
  check('the sixth is joined in the middle of the race', await come(5)); shot('card', [all[5]]); await seek(all[5], 330, function () { return lines(all[5]).length > 0; }); check('and finds the card, too', lines(all[5]).length === 1); await pass(2500, 50); shot('late', [all[5]]); race(all[5]); a.key('Enter'); await pass(300); shot('wheel', [a]); a.key('p'); race(a); race(b);
  race(all[3]); all[3].key('F4', 4); await pass(1200, 50); shot('one-left'); check('one has left the race, but not Tin Can', !lines(all[3]).length && all[3].wire.state() === 7 && peers(a) === 4, [lines(all[3]).length, peers(a)]);
  ok = await until(function () { return [0, 1, 2, 4].every(function (i) { var t = saved(all[i]).awards; return /switchback friend/.test(t) && /switchback crowd/.test(t); }); }, 90000); check('all have finished', ok, all.map(function (h) { return saved(h).awards; })); race(a); race(b); await pass(300); shot('down');
  a.key('Enter'); await pass(9000, 50); shot('table'); check('a key pressed at the gate does no harm', peers(a) === 4); ok = [0, 1, 2, 4].map(function (i) { return +(/^wins (\d+)/m.exec(saved(all[i]).switchback) || [0, 0])[1]; }); check('at most one has won', ok.reduce(function (x, y) { return x + y; }) <= 1, ok);
  // the next one: who has left comes back, who was late is in
  await seek(all[3], 330, function () { return lines(all[3]).length > 0; }); await until(function () { return peers(a) === 5; }, 9000); check('six are there', peers(a) === 5, peers(a)); shot('before-again'); a.key('Enter'); await pass(7000, 50); race(all[5]); await pass(300); shot('again');
  // the middle goes: everybody is told, and can go on alone
  a.key('F4', 4); await pass(1500, 50); shot('alone'); was = sum(all[5]); await pass(1500, 50); check('the others drive on alone', sum(all[5]) !== was && !lines(a).length);
  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); });
  console.log('six in one race: ' + good + ' of ' + (good + bad) + ' checks passed');
  process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
