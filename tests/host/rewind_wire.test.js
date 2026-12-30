'use strict';
// Turned back while joined with a friend by Tin Can: what was said stays said over there, the line holds, and both can go on writing. Then a freeze and a thaw on that line.   [-v]
var fs = require('fs'), path = require('path'), K = require('../os/kernel_host.js'), W = require('../../host/wire.js'), A = require('./fake_rtc.js'), R = require('../../host/rewind.js'), X = 232, Y = 63;
var verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0, P = {}, files = {}; ['desktop', 'tincan', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
var air = new A.Air({ latency: 30 }), a = boot('chrome'), b = boot('firefox'), all = [a, b], heard = [];
function boot(style, thaw, wire) { var h = K.machine(P, { files: files, user: new K.Store(32768), wire: wire || W.create(air.cfg(style)), limit: 100000, thaw: thaw }); h.wire = h.opts.wire; return h; }
async function pass(ms) { for (var n = Math.ceil(ms / 5); n > 0; n--) { for (var h of all) h.wait(5); await air.pass(5); } }
async function press(h, x, y, ms) { h.click(X + x, Y + y); await pass(ms || 300); }
async function open(h, name) { h.key('Meta'); await pass(400); h.type(name); await pass(300); h.key('Enter'); await pass(1200); }
function listen(h) { var send = h.wire.send; h.wire.send = function (c, d) { var s = Buffer.from(d); if (d[0] === 2) heard.push(String(s.subarray(1))); return send(c, d); }; }
function shot(h, n) { if (process.env.SHOTS) h.shot(path.join(process.env.SHOTS, 'rewire-' + n + '.png')); }
(async function () {
  await pass(2500); all.forEach(function (h) { h.key('Escape'); }); await pass(300);
  await open(a, 'tin can'); await press(a, 216, 226); a.type('Mira'); await press(a, 300, 282, 3500); check('invited', a.wire.state() === 3, a.wire.state());
  b.wire.invited(a.clip); await pass(1500); await press(b, 216, 244); b.type('Jonas'); for (var y = 260; y < 420 && b.wire.state() < 2; y += 14) await press(b, 84, y, 300); await pass(3500);
  a.m.setClip(new Uint8Array(Buffer.from(b.clip))); a.wait(40); a.key('v', 2); await pass(3500); check('joined', a.wire.state() === 7 && b.wire.state() === 7, [a.wire.state(), b.wire.state()]);
  listen(a); a.type('one\n'); await pass(600); check('one is said', heard.join() === 'one', heard); var e = R.engine({ now: function () { return a.now(); }, room: 128e6, every: 2000, later: function () { return 0; }, stop: function () { } }); e.follow(a.m); check('a moment', e.now()); await pass(400);
  a.type('two\n'); await pass(3000); check('two is said', heard.join() === 'one,two'); shot(b, 'b1'); check('back to one', e.turn(0)); await pass(1500); shot(a, 'a2'); shot(b, 'b2'); check('nothing is said again', heard.join() === 'one,two', heard);
  check('the line holds, and Tin Can is there on both sides', a.wire.state() === 7 && b.wire.state() === 7 && a.wire.peer(0) === 1 && b.wire.peer(0) === 1, [a.wire.state(), b.wire.state(), a.wire.peer(0), b.wire.peer(0)]);
  a.type('three\n'); await pass(800); check('one goes on writing', heard.join() === 'one,two,three', heard); shot(b, 'b3'); check('forward', e.undo()); await pass(1500); a.type('four\n'); await pass(800); check('and after undoing it', heard.join() === 'one,two,three,four' && a.wire.peer(0) === 1, heard);
  // the whole computer thawed on a line that is still there: that is what happens to one's own after a visit
  var s = a.m.freeze(); a.m.o.wire.closeAll(); a.m.o.wire.onNews = null; await pass(500); check('over there it is seen that nobody is there', b.wire.peer(0) === 0); a = all[0] = boot('chrome', s, a.wire); await pass(1500); check('thawed on the same line', a.wire.peer(0) === 1 && b.wire.peer(0) === 1); a.type('five\n'); await pass(800); check('and written again', /five$/.test(heard.join()), heard); shot(b, 'b5');
  check('no program has fallen', !all.some(function (h) { return h.output.some(function (l) { return /HALT|panic|crash/i.test(l); }); })); console.log('turned back on the wire: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exit(1); });
