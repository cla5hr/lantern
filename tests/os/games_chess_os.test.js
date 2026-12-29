'use strict';
// Chess in its window on a whole computer, by mouse: a game for two at one board with a pawn that becomes a queen, a game against the
// computer with taking back, a hint and looking back, closing it while it thinks and opening it again, a new game while it thinks; its
// results in Laurels; Black's side; the window never freezes. Then broken files of a waiting game.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), G = require('./games_run.js'), ok = G.ok;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, shots = 0;
var P = { 'apps/desktop.lx': 'tests/os/chess_desk.tlw', 'apps/chess.lx': 'apps/chess/main.tlw' };
var h = K.machine(P, { files: { 'share/games.txt': fs.readFileSync(path.join(__dirname, '../../share/games.txt')), 'share/start.txt': 'x' }, user: new K.Store(16384), limit: 100000, width: 1000, height: 740 });
var X = 10, Y = 45, SQ = 80, BX = X + 18, BY = Y + 20, LEFT = X + 748, RIGHT = X + 898, UP = Y + 615, LOW = Y + 652;      // the buttons: Take back, Hint, New game, Copy
function shot(n) { shots++; if (dir) h.shot(path.join(dir, 'solo-' + String(shots).padStart(2, '0') + '-' + n + '.png')); }
function at(t, black) { var x = t.charCodeAt(0) - 97, y = 56 - t.charCodeAt(1); if (black) { x = 7 - x; y = 7 - y; } return [BX + x * SQ + SQ / 2, BY + y * SQ + SQ / 2]; }
function move(m, black, tap) { var p = at(m.slice(0, 2), black), q = at(m.slice(2, 4), black); if (tap) { h.click(p[0], p[1]); h.wait(40); h.click(q[0], q[1]); } else h.drag(p[0], p[1], q[0], q[1]); h.wait(60); }
function text() { h.clip = null; h.key('c'); for (var i = 0; i < 6 && h.clip === null; i++) h.wait(60); return h.clip || ''; }     // on a busy computer it takes longer
function moves() { return text().split('\n\n').slice(1).join(' ').replace(/\s+/g, ' ').trim(); }
function list() { return moves().replace(/\d+\. /g, '').split(' ').slice(0, -1); }
function answer(n) { for (var i = 0; i < 80; i++) { h.wait(50); if (list().length >= n) return true; } return false; } // waits until the game has n half-moves
function closed() { return h.output.filter(function (l) { return /^closed/.test(l); }).length; }
function close() { var n = closed(); h.key('F4', 4); h.wait(900); return closed() === n + 1; }
function fine() { return !h.halted && !h.output.some(function (l) { return /^crash|HALTED|MEMORY CHECK|FAIL|^closed [^0]/.test(l); }); }
function pick(n) { for (var i = 0; i < n; i++) h.key('Tab'); h.key('Enter'); h.wait(150); }
function rival(n) { h.key('Tab'); for (; n > 0; n--) { h.key('Enter'); h.wait(60); } h.key('Tab', 1); } // on the first card
function sum(a, b) { var p = at(a), q = at(b), s = 0; for (var y = Math.min(p[1], q[1]) - 38; y < Math.max(p[1], q[1]) + 38; y += 2) for (var x = Math.min(p[0], q[0]) - 38; x < Math.max(p[0], q[0]) + 38; x += 2) s = Math.imul(s, 31) + h.pixel(x, y) | 0; return s; }
function whole() { return sum('a1', 'h8'); }
function is(what, l) { var m = list().join(' '); ok(m === l, what + ': ' + m + ', not ' + l); }
h.wait(900); shot('card'); ok(moves() === '', 'the first card doesn\'t cover the game');
// ---- two at one board: a pawn becomes a queen, or something else ----
rival(4); shot('two'); h.key('Enter'); h.wait(200); is('begun', '');
'e2e4 d7d5 e4d5 c7c6 d5c6 d8a5 c6b7 e8d8'.split(' ').forEach(function (m, i) { move(m, false, i % 2); }); is('eight moves', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8');
move('b7a8'); shot('choice'); is('nothing is chosen yet', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8'); h.click.apply(h, at('e4')); h.wait(60); is('a click beside it takes it back', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8');
move('b7a8', false, true); h.click.apply(h, at('a5')); h.wait(300); is('a knight', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=N'); h.click(LEFT, UP); h.wait(100); is('taken back', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8');
move('b7a8'); h.key('Enter'); h.wait(300); is('a queen', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=Q'); move('a8b8'); is('it isn\'t White\'s turn', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=Q'); move('a5a2'); move('a8b8'); is('it takes like one', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=Q Qxa2 Qxb8'); shot('queen');
// it waits when the window is closed, and is there again
ok(close(), 'the window doesn\'t close'); ok(moves() === '', 'no card after opening again'); shot('again'); h.key('Enter'); h.wait(100); is('the same game', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=Q Qxa2 Qxb8');
h.wait(3500); h.key('Home'); h.wait(60); var first = whole(); h.key('End'); h.wait(60); ok(whole() !== first, 'Home and End show the same'); for (var i = 0; i < 13; i++) { h.key('ArrowLeft'); h.wait(300); } ok(whole() === first, 'eleven steps back are not the beginning'); h.key('ArrowRight'); h.wait(400); ok(whole() !== first, 'no step on'); move('d2d4'); is('looking back changes nothing', 'e4 d5 exd5 c6 dxc6 Qa5 cxb7 Kd8 bxa8=Q Qxa2 Qxb8');
// another game, to the mate
h.click(LEFT, LOW); h.wait(150); shot('leave-it'); pick(1); h.key('Enter'); h.wait(200); is('a new game', ''); 'f2f3 e7e5 g2g4 d8h4'.split(' ').forEach(function (m) { move(m); }); ok(/\[White "White"\]\n\[Black "Black"\]\n\[Result "0-1"\]\n\n1\. f3 e5 2\. g4 Qh4# 0-1\n$/.test(text()), 'the text of a game: ' + text()); h.wait(2500); shot('mate');
// ---- against the computer ----
pick(2); shot('start-screen'); rival(1); h.key('Enter'); h.wait(100); move('e2e4'); ok(answer(2), 'Glowworm doesn\'t answer: ' + moves()); ok(/\[White "Player"\]\n\[Black "Glowworm \(computer\)"\]/.test(text()), 'its name: ' + text());
h.wait(3500); var calm = whole(); h.key('h'); h.wait(1800); shot('hint'); ok(whole() !== calm, 'no hint'); h.wait(6000); ok(whole() === calm, 'the hint stays'); h.key('z'); h.wait(200); is('two half-moves back', ''); move('g1f3'); ok(answer(2), 'no answer after taking back');
// Lighthouse thinks for a while: the window goes on, and one can take back, begin anew or close it meanwhile
h.key('n'); h.wait(100); pick(1); rival(3); h.key('Enter'); h.wait(100); move('a2a3'); h.wait(900); is('it still thinks', 'a3'); var was = whole(), t = Date.now(), slow = 0; for (i = 0; i < 6; i++) { h.key('f'); var now = was, tries = 0; while (now === was && tries++ < 10) { h.wait(35); now = whole(); } if (now === was) slow++; was = now; } /* at most 350 ms, also on a busy computer */ ok(slow === 0, 'the board doesn\'t turn at once: ' + slow); shot('thinks'); is('and still', 'a3');
h.key('z'); h.wait(100); is('taken back while it thinks', ''); h.wait(3500); is('and that is that', ''); move('h2h3'); h.wait(900); h.key('n'); h.wait(100); pick(1); h.key('Enter'); h.wait(100); is('a new game while it thinks', ''); h.wait(3000); is('which begins with White', '');
move('b2b4'); h.wait(900); is('it thinks again', 'b4'); ok(close(), 'the window doesn\'t close while it thinks'); h.key('Enter'); h.wait(100); is('there again', 'b4'); ok(answer(2), 'it doesn\'t go on thinking'); 
// Black: the board is turned, and the computer begins
h.key('n'); h.wait(100); pick(1); h.key('Tab'); h.key('Tab'); h.key('Enter'); h.wait(100); h.key('Tab'); h.key('Tab'); h.key('Tab'); h.wait(60); shot('black-card'); h.key('Enter'); ok(answer(1), 'White doesn\'t begin'); move('g8f6', true); ok(answer(3) && list()[1] === 'Nf6', 'Black by mouse: ' + moves()); shot('black'); h.key('z'); h.wait(100); ok(list().length === 1, 'back to our own move: ' + moves()); h.key('z'); h.wait(100); ok(list().length === 1, 'the computer\'s first move stays');
ok(fine(), h.output.slice(-6).join('\n'));

// ---- the end against the computer, with a game that waits one move before it; awards and results ----
function after(run, ev) { var d = G.root('chess_end'); G.put(d, 'chess.run', run); var r = G.play('chess', [{ frames: 5 }, { key: 'Enter' }, { frames: 5 }].concat(ev, [{ frames: 150 }, { close: true }]), { root: d }); ok(!r.error && r.code === 0, JSON.stringify(run).slice(0, 80) + ': ' + (r.error || r.code)); return { won: G.saved(d, 'chess'), awards: G.has(d, 'awards.txt') ? String(G.read(d, 'awards.txt')) : '', run: G.has(d, 'chess.run') }; }
var MATE = 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6', H5F7 = [{ drag: [618, 300, 458, 140] }], r;
r = after('0 0 0\n' + MATE + '\n', H5F7); ok(+r.won.won1 === 1 && +r.won.quick === 4 && /first/.test(r.awards) && !/alone|light/.test(r.awards) && !r.run, 'a win against the lowest level: ' + JSON.stringify(r));
r = after('3 0 0\n' + MATE + '\n', H5F7); ok(+r.won.won4 === 1 && /first/.test(r.awards) && /alone/.test(r.awards) && /light/.test(r.awards), 'a win against the highest level: ' + JSON.stringify(r));
r = after('3 0 1\n' + MATE + '\n', H5F7); ok(+r.won.won4 === 1 && !/alone|light/.test(r.awards), 'a win with help: ' + JSON.stringify(r)); r = after('4 0 0\n' + MATE + '\n', H5F7); ok(!r.won.won1 && /friend/.test(r.awards), 'two at one board: ' + JSON.stringify(r));
['', '\n', '0', '0 0', '0 0 0', '9 9 9\ne2e4', '0 0 0\ne2e5', '0 0 0\ne2e4 e7e5 xx', '3 1 1\n' + MATE + ' h5f7', '0 1 0\n' + 'e2e4 '.repeat(4000), 'x'.repeat(70000), '0 0 0\n\u0000\u0001\u00ff', '-1 0 0\ne2e4', '4 1 7\ne2e4 e7e5'].forEach(function (t) { after(t, [{ key: 'z' }, { key: 'h' }]); });
G.end('Chess on the whole computer');
