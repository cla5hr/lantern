'use strict';
// Two whole Lanterns in one process, joined by the wire with a delay on the way: invited, joined, written to each other, a file sent,
// a match of Bluster played on both, the line cut.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), L = require('../../host/link.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, X = 232, Y = 63;
var P = {}, files = {}; ['desktop', 'tincan', 'files', 'notice', 'editor'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/bluster.lx'] = 'apps/bluster/main.tlw';
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(__dirname, '../../share'), 'share/');
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
var air = new F.Air({ latency: 45 }), a = boot('a', 'chrome'), b = boot('b', 'firefox'), all = [a, b];
function boot(name, style, wire) { var h = K.machine(P, { files: files, user: new K.Store(32768), wire: wire || W.create(air.cfg(style)), limit: 100000 }); h.name = name; h.wire = h.opts.wire; return h; }
async function pass(ms) { for (var n = Math.ceil(ms / 5); n > 0; n--) { for (var h of all) h.wait(5); await air.pass(5); } }
function shot(n) { shots++; if (dir) all.forEach(function (h) { h.shot(path.join(dir, 'wire-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function disk(h) { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8); }
function slot(h) { for (var i = 0; i < 8; i++) if (h.wire.name(i) === 'bluster') return i; return -1; }
async function press(h, x, y, ms) { h.click(X + x, Y + y); await pass(ms || 300); }
async function seek(h, x, from, to, test) { for (var y = from; y < to; y += 14) { await press(h, x, y, 300); if (test()) return true; } return false; }      // tries a button whose height on the page depends on the text above
function paste(h, t) { h.m.setClip(new Uint8Array(Buffer.from(t))); h.wait(40); h.key('v', 2); }
async function open(h, name) { h.key('Meta'); await pass(400); h.type(name); await pass(300); h.key('Enter'); await pass(1200); }

(async function () {
  var r, i, n, f, big;
  await pass(2500); all.forEach(function (h) { h.key('Escape'); }); await pass(300);
  for (i = 0, big = Buffer.alloc(700000); i < big.length; i++) big[i] = i * 7919 >> 5;
  a.m.give(Buffer.from('big.bin'), new Uint8Array(big), 900, 640); a.m.give(Buffer.from('letter.txt'), new Uint8Array(Buffer.from('Dear friend')), 900, 640); await pass(1500);

  // ---- invited and joined ----
  check('nobody has asked for anything yet', air.peers.length === 0);
  await open(a, 'tin can'); shot('start'); await press(a, 216, 226); a.type('Mira'); await press(a, 300, 282, 3500); shot('invited');
  check('the link is ready, and on the clipboard', a.wire.state() === 3 && a.clip === a.wire.text() && a.clip.indexOf(L.HOME + '#m=1') === 0, [a.wire.state(), a.clip]);
  paste(a, a.clip); await pass(300); check('one\'s own link is refused', a.wire.state() === 3); shot('own');
  b.wire.invited(a.clip); await pass(1500); shot('asked'); check('an invitation opens Tin Can, and nothing else happens', b.wire.state() === 1 && (b.wire.flags() & 8) && air.peers.length === 1);
  await press(b, 216, 244); b.type('Jonas'); check('yes', await seek(b, 84, 260, 420, function () { return b.wire.state() > 1; })); await pass(3500); shot('answered');
  check('the code is ready', b.wire.state() === 5 && b.clip === b.wire.text(), [b.wire.state(), b.clip]);
  paste(a, 'Hi! Here it is: ' + b.clip + ' see you'); await pass(3500); shot('joined'); check('joined', a.wire.state() === 7 && b.wire.state() === 7, [a.wire.state(), b.wire.state()]);
  check('nobody outside was asked', air.asked.length === 0, air.asked);

  // ---- writing ----
  a.type('Hello Jonas!\n'); b.type('Hello Mira, this is a longer one, so that the lines have to break somewhere, and they should do that nicely.\n'); await pass(800); shot('chat');
  // ---- a file ----
  async function send(name) { await press(a, 144, 62, 500); a.type('/home/Downloads/' + name); a.key('Enter'); await pass(500); }
  await send('letter.txt'); shot('offered'); check('nothing is written before the yes', !Object.keys(disk(b).files).some(function (k) { return /Downloads/.test(k); }));
  check('take it', await seek(b, 262, 100, 500, function () { return !!disk(b).files['/home/Downloads/letter.txt']; })); await pass(500); f = disk(b).files['/home/Downloads/letter.txt']; check('a small file arrives', String(f) === 'Dear friend', String(f)); shot('small');
  await send('big.bin'); await seek(b, 262, 120, 500, function () { return air.peers[0].dc.bytes > 60000; }); shot('going'); a.type('Still here while it goes\n');
  for (i = 0; i < 40 && !disk(b).files['/home/Downloads/big.bin']; i++) await pass(250); f = disk(b).files['/home/Downloads/big.bin']; check('a large file arrives whole', f && Buffer.compare(f, big) === 0, f && f.length); await pass(400); shot('arrived');
  await send('letter.txt'); await seek(b, 262, 200, 520, function () { return !!disk(b).files['/home/Downloads/letter 2.txt']; }); check('the same name again: beside it', !!disk(b).files['/home/Downloads/letter 2.txt'], Object.keys(disk(b).files).filter(function (k) { return /Down/.test(k); }));
  check('no leftovers', !Object.keys(disk(b).files).some(function (k) { return /\.part/.test(k); }));

  // ---- a match ----
  await press(a, 300, 62, 500); await press(a, 300, 96, 500); shot('asks'); check('a match', await seek(b, 262, 200, 520, function () { return slot(b) >= 0; })); await pass(3000); shot('match');
  var keys = [258, 259, 32], seed = 11, was; function rnd(k) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % k; }
  function finger(h) { h.m.send(rnd(2) ? 1 : 2, keys[rnd(3)], 0, 0); }
  function pond(h) { var l = [], x, y; for (y = 200; y < 560; y += 7) for (x = 60; x < 960; x += 7) l.push(h.pixel(x, y)); return l; }
  function other(l, m) { return l.filter(function (c, i) { return c !== m[i]; }).length; }
  for (n = 0; n < 150; n++) { finger(a); finger(b); await pass(80); if (n === 100) was = [pond(a), pond(b)]; }
  shot('played'); check('the game goes on, on both sides', other(was[0], pond(a)) > 20 && other(was[1], pond(b)) > 20, [other(was[0], pond(a)), other(was[1], pond(b))]);
  check('and in step: both compare it every second, and nobody has left', slot(a) >= 0 && slot(b) >= 0 && a.wire.peer(slot(a)) === 1, [slot(a), slot(b)]);
  a.key('p'); await pass(600); shot('paused'); a.key('Enter'); await pass(600);
  // one closes the game: the other hears of it
  b.key('F4', 4); await pass(800); shot('left'); check('one leaves: the other is told', slot(a) === -1 && slot(b) === -1); a.key('Enter'); await pass(500);
  a.type('Good game\n'); await pass(400); shot('after');

  // ---- the end ----
  air.peers[0].cut(); await pass(8000); shot('silent'); check('a gap: still joined', a.wire.state() === 7); await pass(22000); shot('lost'); check('a gap that stays: said so', a.wire.state() === 8 && a.wire.why() === 3 && b.wire.state() === 8, [a.wire.state(), a.wire.why()]);
  // ---- somebody whose first sight of Lantern is an invitation ----
  a.wire.act(1); await pass(3500); var guest = W.create(air.cfg('chrome')), c; guest.invited(a.wire.text()); P['apps/welcome.lx'] = 'apps/welcome.tlw'; c = K.machine(P, { files: files, user: new K.Store(32768), wire: guest, limit: 100000 }); c.name = 'c'; all.push(c);
  c.wait(3000); shot('first'); check('the first sight: Tin Can asks, and the tour does not cover it', await seek(c, 84, 250, 420, function () { return guest.state() > 1; }), guest.state());

  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); check(h.name + ': disk in order', disk(h).problems.length === 0, disk(h).problems.slice(0, 3)); });
  console.log('two Lanterns: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
