'use strict';
// Four whole Lanterns: one invites the three others, one after the other. Everybody hears everybody, a file goes to one and to all, a guest plays with a guest,
// all draw on one sheet and see the same picture, one is shown out, one comes later and gets what was drawn before.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, WD = 800, HT = 640, X = 120, Y = 33;
var P = {}, files = {}; ['desktop', 'tincan', 'notice', 'slate'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/bluster.lx'] = 'apps/bluster/main.tlw'; P['apps/chess.lx'] = 'apps/chess/main.tlw'; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
var NAMES = ['Mira', 'Jonas', 'Lea', 'Tom'], air = new F.Air({ latency: 25 }), all = NAMES.map(function (n, i) {
  var w = W.create(air.cfg(['chrome', 'firefox', 'safari', 'chrome'][i])), user = new K.Store(16384), h = K.machine(P, { files: files, user: user, wire: w, limit: 100000, width: WD, height: HT }); h.name = n; h.wire = w; return h;
}), a = all[0], b = all[1], c = all[2], d = all[3];
async function pass(ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { all.forEach(function (h) { h.wait(10); }); await air.pass(10); } }
function shot(n, l) { shots++; if (dir) (l || all).forEach(function (h) { h.shot(path.join(dir, 'group-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); }
function disk(h) { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8); }
function open(h, name) { for (var i = 0, l = []; i < 40; i++) if (h.wire.name(i) === name) l.push(i); return l; }
function there(h) { for (var i = 0, n = 0; i < 5; i++) if (h.wire.who(i)[0] === 7) n++; return n; }
function has(h, name) { return !!disk(h).files['/home/Downloads/' + name]; }
async function press(h, x, y, ms) { h.click(X + x, Y + y); await pass(ms || 300); }
async function seek(h, x, test) { for (var y = 500; y > 90; y -= 16) { await press(h, x, y, 60); if (test()) return true; } return false; }
async function join(i) { // the next one is invited, with the program's own buttons at the one who invites
  var h = all[i]; if (i > 1) { await press(a, 56, 62); shot('invite-' + i, [a]); await press(a, 300, 258, 3200); } else { a.wire.act(1); await pass(3200); }
  if (a.wire.state() !== 3) return false; h.wire.take(a.wire.text()); h.wire.act(3); await pass(3200); a.m.setClip(new Uint8Array(Buffer.from(h.wire.text()))); a.wait(40); if (i > 1) shot('steps-' + i, [a]); a.key('v', 2); await pass(1500); return h.wire.state() === 7;
}
(async function () {
  var i, ok, x, y, px;
  await pass(1500); all.forEach(function (h) { h.key('Escape'); h.key('Meta'); }); await pass(400); all.forEach(function (h) { h.type('tin can'); }); await pass(300); all.forEach(function (h) { h.key('Enter'); }); await pass(1200); shot('start', [a]);
  for (i = 0; i < 4; i++) { all[i].click(X + 216, Y + 226); all[i].type(NAMES[i]); } await pass(200); shot('names', [a, b]);
  for (i = 1; i < 4; i++) check(NAMES[i] + ' joins', await join(i), [a.wire.state(), all[i].wire.state(), a.wire.who(i - 1)]);
  await pass(500); check('everybody has three others', all.every(function (h) { return there(h) === 3; }), all.map(there)); shot('joined');
  a.type('Hello, all of you!\n'); await pass(200); b.type('Hi! Is Lea here?\n'); await pass(200); c.type('Yes, and I can hear you, Jonas, though we have never met, and this line is long enough to be broken.\n'); await pass(200); d.type('Me too.\n'); await pass(500); shot('chat');

  // a file from a guest to another guest, and one to everybody
  b.m.give(Buffer.from('one.txt'), new Uint8Array(Buffer.from('for one')), 780, 500); a.m.give(Buffer.from('all.txt'), new Uint8Array(Buffer.from('for all')), 780, 500); await pass(800);
  await press(b, 46, 62, 500); b.type('/home/Downloads/one.txt'); b.key('Enter'); await pass(500); shot('to-whom', [b]); b.key('ArrowDown'); b.key('ArrowDown'); b.key('Enter'); await pass(500); shot('one-offered');
  ok = await seek(c, 262, function () { return has(c, 'one.txt'); }); if (!ok) ok = await seek(d, 262, function () { return has(d, 'one.txt'); }); check('a file from guest to guest', ok && [a, c, d].filter(function (h) { return has(h, 'one.txt'); }).length === 1, all.map(function (h) { return has(h, 'one.txt'); }));
  await press(a, 144, 62, 500); a.type('/home/Downloads/all.txt'); a.key('Enter'); await pass(500); a.key('ArrowUp'); a.key('Enter'); await pass(500); shot('all-offered'); for (i = 1; i < 4; i++) await seek(all[i], 262, function () { return has(all[i], 'all.txt'); }); check('a file to everybody', has(b, 'all.txt') && has(c, 'all.txt') && has(d, 'all.txt'), all.map(function (h) { return has(h, 'all.txt'); })); await pass(300); shot('files');

  // guest against guest
  await press(b, 202, 62); await press(b, 202, 96); shot('with-whom', [b]); b.key('ArrowDown'); b.key('ArrowDown'); b.key('Enter'); await pass(600); shot('asked');
  for (i of [2, 3]) await seek(all[i], 285, function () { return open(all[i], 'bluster').length > 0; }); await pass(2500); shot('match');
  ok = all.map(function (h) { return open(h, 'bluster').length; }); check('two guests play, the others don\'t', ok.join() === '0,1,1,0' || ok.join() === '0,1,0,1', ok); check('and are together', b.wire.peer(open(b, 'bluster')[0]) === 1); b.key('F4', 4); await pass(700); all.forEach(function (h, i) { if (ok[i]) h.key('Enter'); }); await pass(500); check('over', all.every(function (h) { return !open(h, 'bluster').length; }), all.map(function (h) { return open(h, 'bluster').length; }));

  // chess: Jonas with Lea and Mira, who is in the middle, with Tom, both at once
  function game(h) { h.clip = null; h.key('c'); h.wait(60); return (h.clip || '').split('\n\n').slice(1).join(' ').replace(/\s+/g, ' ').trim(); }
  await press(b, 202, 62); b.key('ArrowDown'); b.key('ArrowDown'); b.key('Enter'); await pass(200); shot('chess-whom', [b]); b.key('ArrowDown'); b.key('ArrowDown'); b.key('Enter'); await pass(600); shot('chess-asked');
  for (i of [2, 3]) await seek(all[i], 285, function () { return open(all[i], 'chess').length > 0; }); ok = open(c, 'chess').length ? [b, c, a, d] : [b, d, a, c];
  await press(a, 300, 62); a.key('ArrowDown'); a.key('ArrowDown'); a.key('Enter'); await pass(200); for (i = 0; i < (ok[3] === c ? 2 : 3); i++) a.key('ArrowDown'); a.key('Enter'); await pass(600); await seek(ok[3], 285, function () { return open(ok[3], 'chess').length > 0; }); await pass(1500);
  check('two games of chess', all.every(function (h) { return open(h, 'chess').length === 1; }), all.map(function (h) { return open(h, 'chess').length; })); shot('chess');
  function man(h, black, t) { var x = t.charCodeAt(0) - 97, y = 56 - t.charCodeAt(1); if (black) { x = 7 - x; y = 7 - y; } h.click(48 + x * 65, 86 + y * 65); }
  async function moves(white, dark, l, k) { l = l.split(' '); for (k = k || 0; k < l.length; k++) { man(k & 1 ? dark : white, k & 1, l[k].slice(0, 2)); man(k & 1 ? dark : white, k & 1, l[k].slice(2)); await pass(450); } }
  await moves(ok[0], ok[1], 'e2e4 e7e5 g1f3'); await moves(ok[2], ok[3], 'f2f3 e7e5 g2g4'); await moves(ok[0], ok[1], '- b8c6 f1b5 a7a6', 1); await moves(ok[2], ok[3], '- d8h4', 1); shot('chess-moved');
  check('each hears only the moves of the own game', game(ok[0]) === game(ok[1]) && game(ok[2]) === game(ok[3]) && /^1\. e4 e5 2\. Nf3 Nc6 3\. Bb5 a6 /.test(game(ok[0])) && /Qh4# 0-1$/.test(game(ok[2])), ok.map(game));
  all.forEach(function (h) { h.key('F4', 4); }); await pass(700); all.forEach(function (h) { if (open(h, 'chess').length) h.key('F4', 4); }); await pass(700);
  check('and none any more', all.every(function (h) { return !open(h, 'chess').length; }));

  // one sheet
  await press(a, 222, 62, 900); shot('sheet-opened'); check('the sheet is open here', open(a, 'slate').length === 5, open(a, 'slate')); for (i of [1, 2]) await seek(all[i], 340, function () { return open(all[i], 'slate').length > 0; }); await pass(600); check('and there', open(b, 'slate').length === 5 && open(c, 'slate').length === 5);
  function line(h, l) { h.m.send(3, l[0][0], l[0][1], 0); h.m.send(4, l[0][0], l[0][1], 0); }
  function swipe(h, l, n) { var k = Math.min(l.length - 1, n); h.move(l[k][0], l[k][1], 1); }
  function way(f) { for (var i = 0, l = []; i <= 40; i++) l.push(f(i / 40)); return l; }
  function sum(h) { var s = 0, x, y; for (y = 130; y < 540; y++) for (x = 100; x < 700; x++) s = Math.imul(s, 31) + (h.pixel(x, y) & 0xffffff) | 0; return s; }
  var ways = [way(function (t) { return [150 + 480 * t, 330 + Math.round(110 * Math.sin(t * 9))]; }), way(function (t) { return [400 + Math.round(150 * Math.cos(t * 6.3)), 320 + Math.round(140 * Math.sin(t * 6.3))]; }), way(function (t) { return [200 + 380 * t, 200 + 280 * t]; })];
  [b, c].forEach(function (h, i) { h.click(66 + i * 170 + (WD - 796) / 2, 58); }); await pass(100);
  [a, b, c].forEach(function (h, i) { h.m.send(3, ways[i][0][0], ways[i][0][1], 0); h.wait(20); h.m.send(4, ways[i][0][0], ways[i][0][1], 0); }); for (i = 1; i <= 40; i++) { [a, b, c].forEach(function (h, k) { h.m.send(3, ways[k][i][0], ways[k][i][1], 0); }); await pass(30); if (i === 25) shot('drawing'); } [a, b, c].forEach(function (h, i) { h.m.send(5, ways[i][40][0], ways[i][40][1], 0); }); await pass(300);
  function park() { [a, b, c, d].forEach(function (h) { h.move(790, 4); }); }
  park(); await pass(5000); shot('drawn'); check('all three have the same picture', sum(a) === sum(b) && sum(b) === sum(c), [sum(a), sum(b), sum(c)]); ok = sum(a);
  a.m.send(3, 300, 500, 0); a.wait(30); a.m.send(4, 300, 500, 0); a.wait(30); px = a.pixel(500, 510); a.m.send(3, 500, 510, 0); a.m.send(5, 500, 510, 0); park(); await pass(5000); check('the last point counts, too', a.pixel(500, 510) !== px && sum(a) === sum(b)); a.key('z', 2); await pass(300);
  b.key('z', 2); await pass(300); check('taken back, for all', sum(a) !== ok && sum(a) === sum(b) && sum(b) === sum(c), [ok, sum(a), sum(b), sum(c)]); ok = sum(a);
  // the author leaves, and somebody else comes to the sheet: it gets everything that is on it
  c.wire.hangUp(); await pass(800); check('one has left', there(a) === 2 && there(b) === 2); check('what was drawn stays', sum(a) === ok && sum(b) === ok); await seek(d, 340, function () { return open(d, 'slate').length > 0; }); park(); await pass(5000); shot('late'); check('who comes later sees it all', sum(d) === ok, [ok, sum(d)]);
  a.key('F4', 4); await pass(400); shot('keep', [a]); a.key('Escape'); await pass(200); check('it asks before the drawing is gone', open(a, 'slate').length === 5);

  all.forEach(function (h) { check(h.name + ': nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6)); check(h.name + ': disk in order', disk(h).problems.length === 0, disk(h).problems.slice(0, 3)); });
  console.log('four Lanterns: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
