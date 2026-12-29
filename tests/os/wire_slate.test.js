'use strict';
// The sheet that several draw on, with a stranger at the other end who sends whatever he likes: strokes with impossible numbers, endless ones, undoing what isn't his, wiping
// at the end of time, and simply too much. The sheet goes on, and one can still draw on it.    [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js');
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, sent = 0, seed = 5, WD = 620, HT = 560;
var P = {}, files = {}; ['desktop', 'tincan', 'notice', 'slate'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
var air = new F.Air({ latency: 10 }), wire = W.create(air.cfg('chrome')), you = W.create(air.cfg('firefox')), h = K.machine(P, { files: files, user: new K.Store(16384), wire: wire, limit: 200000, width: WD, height: HT }), ch, me = 0xCAFE0001;
async function pass(ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { h.wait(10); await air.pass(10); } }
function shot(n) { if (dir) h.shot(path.join(dir, 'slate-' + n + '.png')); }
function u32(v) { return [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24]; } function u16(v) { return [v & 255, v >> 8 & 255]; }
function say(l) { sent++; return you.send(ch, new Uint8Array(l)); }
async function push(l) { for (var i = 0; i < 400; i++) { var r = say(l); if (r !== 0) return r > 0; await pass(20); } return false; }      // waits until there is room
function begin(a, n, t, c, w, x, y) { return [2].concat(u32(a), u32(n), u32(t), [c, w], u16(x), u16(y)); }
function more(a, n, from, pts) { var l = [3].concat(u32(a), u32(n), u32(from)); pts.forEach(function (p) { l = l.concat(u16(p[0]), u16(p[1])); }); return l; }
function count(colour) { var n = 0, x, y; for (y = 130; y < 480; y += 2) for (x = 20; x < 600; x += 2) if ((h.pixel(x, y) & 0xffffff) === colour) n++; return n; }
function rgb(c) { return (c & 255) << 16 | c & 0xFF00 | c >> 16; }
function draw(x0, y0, x1, y1) { h.m.send(3, x0, y0, 0); h.wait(20); h.m.send(4, x0, y0, 0); for (var i = 1; i <= 10; i++) { h.m.send(3, x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10, 0); h.wait(20); } h.m.send(5, x1, y1, 0); h.wait(50); }
function heard() { var l = [], m; while ((m = you.recv(ch))) l.push(Buffer.from(m)); return l; }
(async function () {
  var i, k, l, n, was, t, RED = rgb(0xC43B2E), INK = rgb(0x2B2420), BLUE = rgb(0x3B63C4);
  await pass(1500); h.key('Escape'); h.key('Meta'); await pass(400); h.type('tin can'); await pass(300); h.key('Enter'); await pass(1200); wire.act(1); await pass(3000); you.take(wire.text()); you.act(3); await pass(3000); wire.take(you.text()); await pass(1500);
  you.open('chat'); you.open('files'); ch = you.open('slate'); await pass(500); h.click(222, 95); await pass(1200); for (i = 0; i < 8; i++) if (wire.name(i) === 'slate') k = i; check('the sheet is open', k !== undefined && you.peer(ch) === 1, [k]); shot('open');
  // a decent friend first
  draw(150, 200, 500, 420); await pass(300); l = heard(); check('what is drawn arrives', l[0][0] === 1 && l.some(function (m) { return m[0] === 2; }) && l.some(function (m) { return m[0] === 3; }), l.map(function (m) { return m[0]; }).join()); was = count(INK); check('and is here', was > 100, was);
  say([1, 1].concat(u32(me), Array.from(Buffer.from('Ma\u202Erie\n')))); say(begin(me, 1, 50, 2, 2, 200, 800)); say(more(me, 1, 1, [[1400, 800], [1400, 200]])); say([7].concat(u16(1400), u16(200))); await pass(300); shot('friend'); check('what is sent is drawn', count(RED) > 300, count(RED));
  say(begin(me, 2, 40, 7, 3, 1400, 800)); say(more(me, 2, 1, [[200, 800]])); await pass(300); shot('late'); check('what came late lies underneath', count(BLUE) > 100 && count(RED) > 300, [count(BLUE), count(RED)]); n = count(RED); say([5].concat(u32(me), u32(2))); await pass(300); check('undone: gone, and what was over it is whole', count(BLUE) === 0 && count(RED) === n, [count(BLUE), count(RED), n]);
  say(begin(me, 2, 60, 7, 3, 100, 100)); await pass(200); check('what was undone does not come back', count(BLUE) === 0);
  h.key('z', 2); await pass(200); check('one takes back one\'s own', count(INK) === 0 && count(RED) === n);
  // things that can't be
  t = []; [begin(me, 10, 0x7FFFFFFF, 1, 1, 5, 5), begin(me, 11, -5, 1, 1, 5, 5), begin(me, 12, 0, 1, 1, 5, 5), begin(me, 13, 70, 99, 1, 5, 5), begin(me, 14, 70, 1, 4, 5, 5), begin(me, 15, 70, 1, 1, 5, 5).slice(0, 18), more(me, 77, 1, [[1, 1]]), more(me, 1, 99, [[1, 1]]), more(me, 1, 0, [[1, 1]]), more(me, 1, -1, [[1, 1]]), more(me, 1, 3, [[1, 1]]).slice(0, 16), [6].concat(u32(0x7FFFFFFF)), [6].concat(u32(-1)), [6].concat(u32(0)), [6], [5], [1], [1, 9].concat(u32(4)), [], [0], [255], [7, 1]].forEach(function (m) { say(m); });
  await pass(300); check('impossible things change nothing', count(RED) === n && count(INK) === 0, [count(RED), n]); say(begin(me, 20, 90, 7, 3, 65535, 65535)); say(more(me, 20, 1, [[65535, 0], [0, 65535]])); await pass(300); check('far outside: brought to the edge', count(BLUE) > 50); say([5].concat(u32(me), u32(20))); await pass(200);
  // rubbish
  for (i = 0; i < 6000; i++) {
    k = rnd(9); l = k === 2 ? begin(rnd(4) ? me : rnd(99), rnd(300), rnd(9) ? 60 + rnd(900) : rnd(1 << 30), rnd(12), rnd(5), rnd(1700), rnd(1100)) : k === 3 ? more(rnd(4) ? me : rnd(99), rnd(300), 1 + rnd(4), [[rnd(1700), rnd(1100)], [rnd(1700), rnd(1100)]].slice(0, rnd(3))) : k === 5 ? [5].concat(u32(rnd(9) ? me : rnd(99)), u32(rnd(300))) : k === 6 && rnd(20) === 0 ? [6].concat(u32(rnd(400))) : [k]; while (k !== 2 && k !== 3 && k !== 5 && rnd(9)) l.push(rnd(256)); if (rnd(20) === 0) l = l.slice(0, rnd(l.length));
    if (say(l) === 0) { await pass(20); } if (i % 25 === 0) await pass(10); if (rnd(400) === 0) draw(100 + rnd(400), 200 + rnd(200), 100 + rnd(400), 200 + rnd(200)); if (rnd(500) === 0) h.key('z', 2);
  }
  await pass(500); shot('rubbish'); check('after rubbish: it goes on', !h.halted && wire.state() === 7 && you.peer(ch) === 1, [h.halted, wire.state()]);
  // too much: long thick strokes, all over each other, and each in between the others in time, so that all has to be drawn anew
  say([6].concat(u32(100000))); await pass(300); for (i = 0; i < 60; i++) { if (!await push(begin(me, 1000 + i, 100060 - i, i % 10, 3, 0, 0))) break; for (k = 0, l = []; k < 1900; k++) l.push([k % 2 ? 1600 : 0, k * 7 % 1000]); await push(more(me, 1000 + i, 1, l.slice(0, 950))); await push(more(me, 1000 + i, 951, l.slice(950))); }
  await pass(500); shot('full'); t = Date.now(); h.click(300, 58); await pass(200); check('too much ink: refused, and still quick enough', Date.now() - t < 20000 && !h.halted, Date.now() - t);
  for (i = 0; i < 9000; i++) { if (!await push(begin(me, 5000 + i, 100100, 1, 0, 9, 9))) break; if (i % 30 === 0) await pass(10); } await pass(500); check('too many strokes: refused', i === 9000 && !h.halted && wire.state() === 7, [i, wire.state()]);
  // and all is well again after wiping
  h.click(313, 94); await pass(300); shot('wipe'); h.key('Enter'); await pass(500); shot('wiped'); n = [RED, INK, BLUE].map(count); heard(); draw(150, 200, 500, 420); await pass(300); shot('after'); check('wiped, and one can draw again', n.join() === '0,0,0' && heard().some(function (m) { return m[0] === 3; }), n);
  you.hangUp(); await pass(500); h.key('F4', 4); await pass(300); h.key('Escape'); await pass(200); check('the drawing stays when the friend has gone', wire.name(2) === 'slate');
  check('nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); }), h.output.slice(-6));
  console.log('a stranger at the sheet: ' + good + ' of ' + (good + bad) + ' checks passed; ' + sent + ' messages'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
