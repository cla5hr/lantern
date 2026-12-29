'use strict';
// Chess between two Lanterns: whole games by mouse over a line that is sometimes slow, with castling, a pawn taken in passing and a new
// queen; a draw refused and one agreed on, giving up, changing colours, one who leaves. Then a stranger who sends whatever he likes.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js');
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, WD = 1000, HT = 740;
var P = { 'apps/desktop.lx': 'tests/os/chess_desk.tlw', 'apps/chess.lx': 'apps/chess/main.tlw' }, games = fs.readFileSync(path.join(__dirname, '../../share/games.txt'));
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 500))); }
function boot(wire, start) { var h = K.machine(P, { files: { 'share/games.txt': games, 'share/start.txt': start }, user: new K.Store(16384), wire: wire, limit: 100000, width: WD, height: HT }); h.wire = wire; return h; }
function slot(w) { for (var i = 0; i < 8; i++) if (w.name(i) === 'chess') return i; return -1; }
function crashed(h) { return h.halted || h.output.some(function (l) { return /^crash|HALTED|MEMORY CHECK|FAIL/.test(l); }); }
function shot(n, all) { shots++; if (dir) all.forEach(function (h, i) { h.shot(path.join(dir, 'chess-' + String(shots).padStart(2, '0') + '-' + n + '-' + 'ab'[i] + '.png')); }); }
// where things are in the window: it has 980 x 680 in the middle of the screen
var X = 10, Y = 45, SQ = 80, BX = X + 18, BY = Y + 20;
function at(t, black) { var x = t.charCodeAt(0) - 97, y = 56 - t.charCodeAt(1); if (black) { x = 7 - x; y = 7 - y; } return [BX + x * SQ + SQ / 2, BY + y * SQ + SQ / 2]; }
function text(h) { h.clip = null; h.key('c'); h.wait(60); return h.clip || ''; }
function moves(h) { return text(h).split('\n\n').slice(1).join(' ').replace(/\s+/g, ' ').trim(); }
// is there a question about a draw above the buttons? Its letters are bright
function asks(h) { for (var x = X + 684; x < X + 900; x++) if ((h.pixel(x, ROW - 30) & 255) > 200 && (h.pixel(x, ROW - 30) >> 16 & 255) < 140) return true; return false; }
async function two() {
  var air = new F.Air({ latency: 60 }), wa = W.create(air.cfg('chrome')), wb = W.create(air.cfg('firefox')), a = boot(wa, 'wire|left|Bee'), b = boot(wb, 'wire|right|Ann|0'), all = [a, b], n;
  async function pass(ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { a.wait(10); b.wait(10); await air.pass(10); } }
  async function play(line, first, later) { // first: who begins, 0 is Ann; later: Black begins, in the middle of a game
    var l = line.split(' '); for (var i = 0; i < l.length; i++) {
      var h = (i & 1) === first ? a : b, black = later ? !(i & 1) : i & 1, m = l[i], p = at(m.slice(0, 2), black), q = at(m.slice(2, 4), black); air.o.latency = i % 7 === 5 ? 300 : 40;
      if (i % 3) h.drag(p[0], p[1], q[0], q[1]); else { h.click(p[0], p[1]); h.click(q[0], q[1]); }
      if (m.length > 4) { await pass(80); if (i === l.length - 1 || !shown) { shown = true; shot('choice', all); } h.click(q[0], q[1] + SQ * 'qrbn'.indexOf(m[4])); }
      for (var k = 0, o = h === a ? b : a, was = moves(h); k < 30 && moves(o) !== was; k++) await pass(40); if (verbose && k) console.log(m, k, was.slice(-30)); await pass(60);
    }
  }
  var shown = false; await pass(300); wa.act(1); await pass(3000); shot('alone', all); wb.take(wa.text()); wb.act(3); await pass(3000); wa.take(wb.text()); await pass(1500); check('joined', wa.state() === 7 && wb.state() === 7, [wa.state(), wb.state()]);
  shot('begin', all);
  // whoever is not to move can't, and what is not allowed isn't sent
  b.drag.apply(b, at('e7', true).concat(at('e5', true))); a.drag.apply(a, at('e2').concat(at('e5'))); await pass(300); check('nothing happened yet', moves(a) === '*' && moves(b) === '*', [moves(a), moves(b)]);
  await play('e2e4 a7a6 e4e5 d7d5 e5d6 g8f6 g1f3 b8c6 f1e2 c8g4 e1g1 d8d7 h2h3 e8c8 h3g4 h7h5 g4h5 d7g4 d6c7 e7e5 c7d8r c6d8 f3e5 g4d4', 0); shot('middle', all);
  await play('e5c4 f6h5 b1c3 h5g3 f1e1 h8h1', 0); shot('mate', all);
  var want = '1. e4 a6 2. e5 d5 3. exd6 Nf6 4. Nf3 Nc6 5. Be2 Bg4 6. O-O Qd7 7. h3 O-O-O 8. hxg4 h5 9. gxh5 Qg4 10. dxc7 e5 11. cxd8=R+ Nxd8 12. Nxe5 Qd4 13. Nc4 Nxh5 14. Nc3 Ng3 15. Re1 Rh1# 0-1';
  check('a whole game, the same on both sides', moves(a) === want && moves(b) === want, [moves(a), moves(b)]); await pass(2500); shot('end', all);

  // another game: the colours change. A draw is offered, refused, and offered again too early and at the right time
  a.key('Enter'); await pass(300); shot('waits', all); check('one alone can\'t begin', moves(a) === '' || moves(a) === want, moves(a)); b.key('Enter'); await pass(500);
  check('another game', moves(a) === '*' && moves(b) === '*', [moves(a), moves(b)]);
  await play('d2d4 g8f6 c2c4 e7e6', 1); n = asks(b); a.click(OFFER, ROW); await pass(300); shot('offer', all); check('the question is asked', !n && asks(b)); b.click(GIVE, ROW); await pass(300); shot('refused', all); check('no draw against his will', / \*$/.test(moves(a)) && / \*$/.test(moves(b)), [moves(a), moves(b)]);
  await play('b1c3 f8b4 d1c2', 1); n = asks(b); a.click(OFFER, ROW); await pass(300); check('no second offer so early', asks(b) === n && !n); b.click(GIVE, ROW); await pass(300); b.key('Escape'); await pass(300); check('Escape doesn\'t give up', / \*$/.test(moves(b)), moves(b));
  await play('e8g8 a2a3 b4c3 c2c3 b7b6', 0, true); a.click(OFFER, ROW); await pass(300); b.click(OFFER, ROW); await pass(1500); shot('draw', all);
  all.forEach(function (h) { h.key('Tab'); h.key('Enter'); }); await pass(300); check('a draw by agreement', / 1\/2-1\/2$/.test(moves(a)) && moves(a) === moves(b), [moves(a), moves(b)]);
  // both want another one in the same moment; then Bee gives up
  a.click(OFFER, ROW); b.click(OFFER, ROW); await pass(700); check('both want another one at once', moves(a) === '*' && moves(b) === '*', [moves(a), moves(b)]);
  await play('e2e4 e7e5 g1f3', 0); b.click(GIVE, ROW); await pass(200); shot('sure', all); b.key('Tab'); b.key('Enter'); await pass(1500); shot('given-up', all);
  all.forEach(function (h) { h.key('Tab'); h.key('Enter'); }); await pass(300); check('giving up', / 1-0$/.test(moves(a)) && moves(a) === moves(b), [moves(a), moves(b)]);
  // the next one ends in the middle: Ann leaves
  a.click(OFFER, ROW); await pass(200); b.click(OFFER, ROW); await pass(500); await play('e2e4 c7c5 g1f3 d7d6', 1); a.key('Escape'); await pass(100); shot('pause', all); a.key('Tab'); a.key('Enter'); await pass(700); shot('left', all);
  check('Ann\'s Chess is closed', a.output.some(function (l) { return /^closed 0/.test(l); }), a.output); b.key('Enter'); await pass(300); check('Bee can go on looking at the board', /^1\. e4 c5 2\. Nf3 d6 \*$/.test(moves(b)), moves(b));
  b.key('ArrowLeft'); await pass(300); b.key('Home'); await pass(200); shot('looks-back', all); var e = at('d2', false), z = at('d4', false); b.drag(e[0], e[1], z[0], z[1]); await pass(200); check('but not move any more', /d6 \*$/.test(moves(b)), moves(b));
  b.click(OFFER, ROW + 37); await pass(1500); check('and leave; then they meet again', slot(wa) >= 0 && slot(wb) >= 0 && b.output.some(function (l) { return /^closed 0/.test(l); }), b.output); await play('e2e4 e7e5', 0); check('and play', moves(a) === '1. e4 e5 *' && moves(b) === moves(a), [moves(a), moves(b)]);
  check('no crash', !all.some(crashed), a.output.concat(b.output)); wb.act(5); await pass(1500); shot('broken', all); check('a broken line ends it', !all.some(crashed));
}
// ---- the stranger ----
async function stranger() {
  var air = new F.Air({ latency: 10 }), wire = W.create(air.cfg('chrome')), you = W.create(air.cfg('firefox')), name = 'E\u202Evil\u0007 \n' + 'x'.repeat(80), h = boot(wire, 'wire|left|' + name), seed = 5, n, i, l, ends = {}, ch = -1, closed = 0, storm = 0;
  function rnd(k) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % k; }
  async function pass(ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { h.wait(10); await air.pass(10); } }
  function say(d) { return you.send(ch, new Uint8Array(d)); }
  function sq(t) { return t.charCodeAt(0) - 97 + (t.charCodeAt(1) - 49) * 8; }
  function mv(g, n, t) { return [2, g, n & 255, n >> 8, sq(t.slice(0, 2)), sq(t.slice(2, 4)), 0]; }
  function told() { var o = [], m; while ((m = you.recv(ch))) o.push(Array.from(m)); return o; }
  await pass(300); wire.act(1); await pass(3000); you.take(wire.text()); you.act(3); await pass(3000); wire.take(you.text()); await pass(1500); check('joined with a stranger', wire.state() === 7 && you.state() === 7);
  async function begin() { // a new match up to 1. e4 with our own colour White; false if it doesn't come to that
    ch = you.open('chess'); await pass(300); told(); say([1, 1]); await pass(200); var p = at('e2'), q = at('e4'); h.drag(p[0], p[1], q[0], q[1]); await pass(200); return told().some(function (m) { return m.join() === '2,0,0,0,12,28,0'; });
  }
  async function away() { // after the end of a match: the card says so; close the window, and a new one is opened
    if (ch >= 0) you.close(ch); ch = -1; await pass(100);
    for (var k = 0; k < 6; k++) { var was = h.output.length; h.key('Tab'); h.key('Enter'); await pass(500); if (h.output.length > was) return true; h.click(OFFER, ROW + 37); await pass(400); if (h.output.length > was) return true; h.key('Escape'); await pass(100); }
    return false;
  }
  function none() { return slot(wire) < 0; }
  // each of these must end the match at once
  var wrong = { 'rubbish': [77, 1, 2], 'an empty message': [], 'half a message': [2], 'a second hello': [1, 1], 'a move that is not allowed': mv(0, 1, 'e7e4'), 'White moves twice': mv(0, 1, 'd2d4'), 'a move with a wrong number': mv(0, 9, 'e7e5'), 'a huge number': [2, 0, 255, 255, 52, 36, 0], 'squares beyond the board': [2, 0, 1, 0, 200, 255, 0], 'a pawn that becomes a king': [2, 0, 1, 0, 52, 36, 6],
    'a piece that is none': [2, 0, 1, 0, 52, 36, 255], 'a move of another game': mv(3, 1, 'e7e5'), 'a move that is too long': mv(0, 1, 'e7e5').concat([1]), 'a move that is too short': mv(0, 1, 'e7e5').slice(0, 6), 'an answer without a question': [5, 0, 1], 'an offer from the future': [4, 0, 9, 9], 'another game in the middle': [6, 1], 'a long message': new Array(16000).fill(65), 'giving up another game': [3, 9], 'nobody there': null };
  for (n in wrong) { l = await begin(); if (!l) { check('a match for: ' + n, false, h.output.slice(-3)); break; } if (wrong[n]) say(wrong[n]); else { you.close(ch); ch = -1; } await pass(250); if (n === 'rubbish' || n === 'nobody there') shot(n.replace(/ /g, '-'), [h]); check(n + ' ends the match', none() && !crashed(h), told()); check('and the window can be closed', await away(), h.output.slice(-3)); }
  ch = you.open('chess'); await pass(200); told(); say([1, 7]); await pass(300); shot('version', [h]); check('another version ends it', none() && !crashed(h)); await away(); l = await begin(); check('an honest move is still welcome', l && say(mv(0, 1, 'e7e5')) && (await pass(200), moves(h)) === '1. e4 e5 *', moves(h));
  // storms: everything at once and at random, while somebody clicks here and there
  for (n = 0; n < 60 && !crashed(h); n++) {
    if (none()) { ends.sent = (ends.sent || 0) + 1; await away(); await begin(); }
    for (i = rnd(30); i > 0; i--) { l = []; for (var k = rnd(rnd(4) ? 9 : 300); k > 0; k--) l.push(rnd(rnd(2) ? 8 : 256)); if (l.length > 1 && rnd(2)) l[1] = 0; say(l); storm++; }
    if (rnd(3) === 0) { say([4, 0, 1, 0]); say([3, 0]); for (i = 0; i < 60; i++) say([3, 0]); }
    for (i = rnd(6); i > 0; i--) h.click(BX + rnd(8 * SQ), BY + rnd(8 * SQ)); if (rnd(3) === 0) h.click(rnd(2) ? OFFER : GIVE, ROW); if (rnd(5) === 0) h.key(['Escape', 'Enter', 'Tab', 'ArrowLeft', 'f', 'p'][rnd(6)]); await pass(20 + rnd(80)); told();
  }
  check('storms of nonsense', !crashed(h) && ends.sent > 10, [ends, h.output.slice(-6)]); await away(); l = await begin(); check('and after all that a game is possible', l && !crashed(h), h.output.slice(-3)); shot('after', [h]);
}
var OFFER = X + 758 - 10, GIVE = X + 908 - 10, ROW = Y + 660 - 45;
(async function () {
  var t0 = Date.now(); if (arg.indexOf('--stranger') < 0) await two(); if (verbose) console.log(Date.now() - t0, 'ms'); t0 = Date.now(); if (arg.indexOf('--two') < 0) await stranger(); if (verbose) console.log(Date.now() - t0, 'ms');
  console.log('chess over the wire: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
