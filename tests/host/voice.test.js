'use strict';
// Voices on the wire (host/voice.js, host/wire.js): who is heard by whom, for two and in a group, with what browsers do differently; when the
// microphone is open, and above all when it isn't; and a stranger who tries to open it, or to break something. With stand-ins (fake_rtc.js, fake_sound.js).
var W = require('../../host/wire.js'), V = require('../../host/voice.js'), F = require('./fake_rtc.js'), S = require('./fake_sound.js'), good = 0, bad = 0, seed = 9, IS = V.IS, WHY = V.WHY;
function check(what, ok, more) { if (ok) good++; else { bad++; if (bad < 25) console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); } }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
function same(what, got, want) { check(what, JSON.stringify(got) === JSON.stringify(want), [got, want]); }
function one(air, name, style, wire) { var r = new S.Room(air, name, style), c = air.cfg(style, wire === null ? {} : { voice: r.cfg() }); r.wire = (wire || W).create(c); r.voice = r.wire.voice; r.news = 0; r.wire.onNews = function (n) { if (n === W.VOICES) r.news++; }; return r; }
async function join(air, a, b) { a.wire.act(1); await air.pass(2500); b.link = a.wire.text(); b.wire.take(b.link); b.wire.act(3); await air.pass(2500); a.wire.take(b.wire.text()); await air.pass(1500); return b.wire.state() === 7; }
function names(r) { return Object.keys(r.hears()).sort().join(' '); }
function press(r, f) { r.press(); return f(r.voice); }
function mic(v) { return v.join(true); } function listen(v) { return v.join(false); }

async function two(sa, sb) {
  var air = new F.Air({ latency: 30 }), a = one(air, 'a', sa), b = one(air, 'b', sb), t = sa + ' and ' + sb + ': ', n;
  check(t + 'joined', await join(air, a, b)); same(t + 'nobody was asked for a microphone, no line for sound', [a.asked, b.asked, air.peers[0].trs.length, air.peers[1].trs.length], [0, 0, 0, 0]);
  check(t + 'without a press nothing happens', !a.voice.join(true) && a.voice.me()[3] === WHY.PRESS && a.asked === 0);
  press(a, mic); check(t + 'the browser asks', a.asked === 1 && (a.voice.me()[0] & IS.ASKS)); await air.pass(600);
  same(t + 'a is there with a microphone', [a.open(), a.voice.me()[0] & (IS.IN | IS.MIC), b.voice.who(0)[0] & (IS.IN | IS.MIC)], [1, 3, 3]); same(t + 'but nobody hears it yet', [names(a), names(b), air.peers[0].trs.length], ['', '', 0]);
  press(b, listen); await air.pass(800); same(t + 'b listens', [names(a), names(b), b.asked, a.voice.who(0)[0] & 3], ['', 'a', 0, 1]);
  press(b, mic); await air.pass(600); same(t + 'both talk', [names(a), names(b), a.open(), b.open()], ['b', 'a', 1, 1]); check(t + 'as loud as it is', b.hears().a === 1 && a.hears().b === 1);
  a.says = 0.3; await air.pass(400); check(t + 'a speaks: seen on both sides', (a.voice.me()[0] & IS.SPEAKS) && (b.voice.who(0)[0] & IS.SPEAKS) && a.voice.me()[1] > 30, [a.voice.me(), b.voice.who(0)]); a.says = 0; await air.pass(1200); check(t + 'and falls silent', !(b.voice.who(0)[0] & IS.SPEAKS) && !(a.voice.me()[0] & IS.SPEAKS));
  a.voice.mute(true); await air.pass(300); same(t + 'muted at once', [names(b), b.voice.who(0)[0] & 3, a.voice.me()[2]], ['', 1, 1]); await air.pass(6000); check(t + 'not opened again without a press', !a.voice.mute(false) && a.voice.me()[2] === 1);
  press(a, function (v) { return v.mute(false); }); await air.pass(300); same(t + 'and with one it is', [names(b), a.asked], ['a', 1]);
  b.voice.volume(0, 40); await air.pass(400); check(t + 'quieter for b', Math.abs(b.hears().a - 0.4) < 0.01, b.hears()); a.voice.volume(0, 50); await air.pass(200); check(t + 'quieter for a', Math.abs(a.hears().b - 0.5) < 0.01, a.hears()); b.voice.volume(0, 0); a.voice.volume(0, 0); await air.pass(300); same(t + 'not at all', [names(a), names(b)], ['', '']); b.press(); b.voice.volume(0, 100); a.press(); a.voice.volume(0, 100); await air.pass(300); same(t + 'and as before', [names(a), names(b)], ['b', 'a']);
  a.voice.leave(); await air.pass(300); same(t + 'a leaves the talk', [names(a), names(b), a.open(), b.open(), b.voice.who(0)[0]], ['', '', 0, 1, 0]);
  n = air.peers[0].rounds; press(a, mic); await air.pass(600); same(t + 'and comes back, on the same line', [names(a), names(b), air.peers[0].rounds - n], ['b', 'a', 0]);
  b.wire.hangUp(); await air.pass(100); same(t + 'hung up: closed at once', [b.open(), names(b), b.elements.some(function (e) { return e.playing; })], [0, '', false]); await air.pass(500); same(t + 'and over there', [a.open(), names(a), a.voice.me()[0]], [0, '', 0]);
  check(t + 'no mixer stays', a.mixers.concat(b.mixers).every(function (m) { return m.state === 'closed'; }));
  check(t + 'joined anew', await join(air, a, b)); press(a, mic); press(b, mic); await air.pass(900); same(t + 'both in the same moment', [names(a), names(b)], ['b', 'a']);
  air.peers.slice(-1)[0].cut(); await air.pass(32000); same(t + 'the line is cut: closed', [a.open(), b.open(), a.wire.state(), b.wire.state()], [0, 0, 8, 8]);
}
async function microphone() {
  var l = [['no', WHY.NO], ['none', WHY.NOTHING], ['busy', WHY.BUSY]], i, air, a, b, t;
  for (i = 0; i < 3; i++) {
    air = new F.Air(); a = one(air, 'a', 'chrome'); b = one(air, 'b', 'firefox'); await join(air, a, b); a.answer = l[i][0]; press(a, mic); await air.pass(400);
    same(l[i][0] + ': said so', [a.voice.me()[0] & (IS.IN | IS.MIC | IS.ASKS), a.voice.me()[3], a.open()], [IS.IN, l[i][1], 0]); press(b, mic); await air.pass(800); same(l[i][0] + ': one can listen all the same', names(a), 'b'); a.answer = 'yes'; press(a, mic); await air.pass(500); same(l[i][0] + ': and try again', [names(b), a.voice.me()[3]], ['a', 0]);
  }
  a.tracks.slice(-1)[0].readyState = 'ended'; a.tracks.slice(-1)[0].onended(); await air.pass(300); same('unplugged', [a.voice.me()[0] & 7, a.voice.me()[3], b.voice.who(0)[0] & 3, names(b)], [1, WHY.GONE, 1, '']); press(a, mic); await air.pass(300); t = a.tracks.slice(-1)[0]; t.muted = true; t.onmute(); await air.pass(300); check('a phone call: seen on both sides', (a.voice.me()[0] & (IS.MIC | IS.HUSHED)) === IS.HUSHED && (b.voice.who(0)[0] & IS.HUSHED)); t.muted = false; t.onunmute(); await air.pass(300); same('and over', names(b), 'a');
  // the question of the browser is still open when it all ends: what comes then is closed at once
  for (i = 0; i < 4; i++) {
    air = new F.Air(); a = one(air, 'a', 'chrome'); b = one(air, 'b', 'chrome'); await join(air, a, b); a.answer = 3000; press(a, mic); await air.pass(1000);
    if (i === 0) a.voice.leave(); else if (i === 1) a.wire.closeAll(); else if (i === 2) b.wire.hangUp(); else { a.voice.leave(); a.answer = 100; press(a, mic); } await air.pass(5000); same('answered too late, ' + i, [a.asked, a.open()], [i === 3 ? 2 : 1, i === 3 ? 1 : 0]);
  }
  // a page without any of it
  air = new F.Air(); a = one(air, 'a', 'chrome'); b = one(air, 'b', 'chrome'); a.cfg_ = a.cfg; var c = a.cfg(); c.media = null; c.Context = null; a.wire = W.create(air.cfg('chrome', { voice: c })); a.voice = a.wire.voice; await join(air, a, b); press(a, mic); press(b, mic); await air.pass(800); same('a page that may not have a microphone, nor a mixer', [a.voice.me()[3], names(a), b.voice.who(0)[0] & 3], [WHY.NOTHING, 'b', 1]);
  // an iPhone that only listens wants a tap at the right moment
  air = new F.Air(); a = one(air, 'a', 'chrome'); b = one(air, 'b', 'safari'); await join(air, a, b); press(a, mic); b.press(); await air.pass(50); b.voice.join(false); await air.pass(900); check('without a tap at that moment: silent, and it says so', names(b) === '' && (b.voice.me()[0] & IS.TAP), b.voice.me()); b.press(); await air.pass(200); same('any tap helps', [names(b), b.voice.me()[0] & IS.TAP], ['a', 0]);
  a.voice.mute(true); await air.pass(5000); press(a, function (v) { v.mute(false); }); await air.pass(300); same('and none is needed when somebody speaks again', names(b), 'a');
  // a browser that takes no sound
  air = new F.Air({ deaf: true }); a = one(air, 'a', 'chrome'); b = one(air, 'b', 'chrome'); await join(air, a, b); press(a, mic); press(b, mic); await air.pass(1500); check('no line for sound: said so, and the rest goes on', (a.voice.who(0)[0] & IS.BROKEN) && (b.voice.who(0)[0] & IS.BROKEN) && a.wire.state() === 7 && b.wire.state() === 7, [a.voice.who(0), b.voice.who(0)]);
}
async function group() {
  var air = new F.Air({ latency: 25 }), a = one(air, 'a', 'chrome'), b = one(air, 'b', 'firefox'), c = one(air, 'c', 'safari'), d = one(air, 'd', 'chrome'), e = one(air, 'e', 'chrome', null), all = [a, b, c, d], i;
  for (i of [b, c, d, e]) check('group: ' + i.name + ' joins', await join(air, a, i)); await air.pass(500);
  function heard() { return all.map(names); }
  function at(r, x) { var i, w = r.wire; for (i = 0; i < 5; i++) if (w.who(i)[0] === 7 && x.is(r, i)) return i; return -1; }
  function who(r, x) { if (r === a) return [b, c, d, e].indexOf(x); if (x === a) return 0; var l = [b, c, d, e].filter(function (y) { return y !== r; }); return 1 + l.indexOf(x); }
  same('group: everybody knows who can', [a, b, c, d].map(function (r) { return [a, b, c, d, e].filter(function (x) { return x !== r && !(r.voice.who(who(r, x))[0] & IS.OLD); }).length; }), [3, 3, 3, 3]); check('group: and who can not', all.every(function (r) { return r.voice.who(who(r, e))[0] & IS.OLD; }));
  press(b, mic); await air.pass(600); same('group: one alone', heard(), ['', '', '', '']); press(c, mic); await air.pass(1200); same('group: the one in the middle has never touched the page: it says so', [heard().join(), a.voice.me()[0] & IS.TAP], [',,,', IS.TAP]); a.press(); await air.pass(200); same('group: two guests, the one in the middle passes it on and hears nothing', [heard(), a.asked], [['', 'c', 'b', ''], 0]);
  press(d, listen); await air.pass(900); same('group: a third listens', heard(), ['', 'c', 'b', 'b c']); press(a, mic); await air.pass(800); same('group: all', heard(), ['b c', 'a c', 'a b', 'a b c']); check('group: nobody hears themselves', all.every(function (r) { return !(r.name in r.hears()); }));
  b.says = 0.4; await air.pass(500); check('group: everybody sees who speaks', [a, c, d].every(function (r) { return r.voice.who(who(r, b))[0] & IS.SPEAKS; }) && !(d.voice.who(who(d, c))[0] & IS.SPEAKS)); b.says = 0;
  c.press(); c.voice.volume(who(c, b), 30); d.voice.volume(0, 60); a.voice.volume(who(a, c), 20); await air.pass(400); check('group: each has an own volume for each', Math.abs(c.hears().b - 0.3) < 0.01 && c.hears().a === 1 && Math.abs(d.hears().a - 0.6) < 0.01 && d.hears().b === 1 && Math.abs(a.hears().c - 0.2) < 0.01 && b.hears().c === 1, all.map(function (r) { return r.hears(); }));
  b.voice.mute(true); await air.pass(300); same('group: muted for all', heard(), ['c', 'a c', 'a', 'a c']); press(b, function (v) { v.mute(false); }); await air.pass(300);
  b.wire.act(16 + who(b, c)); await air.pass(500); same('group: two who don\'t want to hear each other', heard(), ['b c', 'a', 'a', 'a b c']);
  a.voice.leave(); await air.pass(500); same('group: the middle leaves the talk, the others go on', [heard(), a.open()], [['', '', '', 'b c'], 0]);
  c.wire.hangUp(); await air.pass(500); same('group: one goes in the middle of a word', [heard(), c.open()], [['', '', '', 'b'], 0]);
  check('group: somebody new', await join(air, a, c)); press(c, mic); await air.pass(1000); same('group: is heard by all, with nothing kept', [heard(), c.voice.who(who(c, d))[2]], [['', 'c', 'b', 'b c'], 100]);
  a.wire.hangUp(); await air.pass(600); same('group: the middle hangs up: every microphone is closed', all.map(function (r) { return r.open(); }), [0, 0, 0, 0]); same('group: silence', heard(), ['', '', '', '']); check('group: no mixer stays', all.every(function (r) { return r.mixers.every(function (m) { return m.state === 'closed'; }); }));
}
async function old() { // the real wire of 1.2 and 1.3, if this is a copy of the repository
  var cp = require('child_process'), path = require('path'), Module = require('module'), n = 0, v, t, m, air, a, b, c, h;
  for (v of ['v1.2', 'v1.3']) {
    try { t = cp.execFileSync('git', ['show', v + ':host/wire.js'], { cwd: path.join(__dirname, '../..'), stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 }).toString(); } catch (e) { continue; }
    m = new Module(path.join(__dirname, '../../host/wire_' + v + '.js'), module); m.filename = m.id; m.paths = module.paths; m._compile(t, m.id); n++;
    for (var turn = 0; turn < 2; turn++) { // it is invited, and it is in the middle
      air = new F.Air(); a = one(air, 'a', 'chrome', turn ? m.exports : null); b = one(air, 'b', 'firefox', turn ? null : m.exports); c = one(air, 'c', 'chrome'); if (!turn) { a.wire = W.create(air.cfg('chrome', { voice: a.cfg() })); a.voice = a.wire.voice; } else { b.wire = W.create(air.cfg('firefox', { voice: b.cfg() })); b.voice = b.wire.voice; }
      check(v + ': joined ' + turn, await join(air, a, b)); check(v + ': and a third', await join(air, a, c)); h = turn ? b : a; same(v + ': known as old', [h.voice.who(0)[0], turn ? c.voice.who(1)[0] : c.voice.who(0)[0]], [IS.OLD, turn ? IS.OLD : 0]);
      press(h, mic); await air.pass(600); if (turn) same(v + ': the microphone stays closed', [h.asked, h.voice.me()[3]], [0, WHY.OLD]); else { press(c, mic); await air.pass(900); same(v + ': the new ones talk', [names(a), names(c)], ['c', 'a']); }
      await air.pass(5000); same(v + ': the line holds', [a.wire.state(), b.wire.state(), c.wire.state()], [7, 7, 7]);
    }
  }
  return n;
}
// Somebody who sends whatever he likes, in the middle and as a guest. The microphone may only be what a press here made it.
async function stranger() {
  var sent = 0, round, ends = 0; for (round = 0; round < 160; round++) {
    var air = new F.Air({ latency: 5 }), a = one(air, 'a', 'chrome'), b = one(air, 'b', 'chrome'), me = round & 1 ? a : b, you = round & 1 ? b : a, k, i, l, pc, on = round % 4 > 1, asked;
    if (!await join(air, a, b)) { check('stranger: joined', false); return sent; } if (on) { press(me, mic); if (round % 8 > 5) press(you, listen); await air.pass(500); } asked = me.asked; pc = air.peers[round & 1 ? 1 : 0]; await air.pass(6000);
    for (i = 0; i < 60 && me.wire.state() === 7; i++) {
      k = rnd(8); l = [11, k < 6 ? k + 1 : rnd(256)]; for (k = [6, 6, 1, 2, 3, 3, rnd(20), 7][rnd(8)] - rnd(9) % 2; k > 0; k--) l.push(rnd(3) ? rnd(256) : [0, 1, 2, 3, 100, 111][rnd(6)]); if (rnd(9) === 0) l = [10].concat(l.slice(2));
      if (rnd(40)) l = !(round & 1) ? rnd(4) ? [11, 5, rnd(256)].concat(rnd(3) ? [] : [rnd(3), rnd(256)]) : [10, 1, rnd(256)].concat(rnd(3) ? [] : [rnd(9), rnd(256)]) : rnd(3) ? [11, 4, rnd(256)] : [11, 6, rnd(2), rnd(101)];      // mostly what can be, so that it goes on for a while
      try { pc.dc.send(new Uint8Array(l).buffer); } catch (e) { break; } sent++; await air.pass(rnd(60));
      if (rnd(12) === 0 && on && me.voice.open()) me.voice.mute(true);
    }
    if (me.wire.state() !== 7) ends++; check('stranger: the browser was not asked', me.asked === asked, [round, me.asked, asked]); check('stranger: a closed microphone stays closed', on || me.open() === 0, round); check('stranger: a muted one stays so', !on || !me.voice.me()[2] || Object.keys(me.tracks[0].hears()).length === 0);
    await air.pass(1000); check('stranger: and when the line is cut, it is closed', me.wire.state() === 7 || me.open() === 0, [round, me.wire.state()]); me.wire.hangUp(); check('stranger: hung up', me.open() === 0); await air.pass(25000);
  }
  check('stranger: most break the rules', ends > 60, ends); return sent;
}
(async function () {
  var l = ['chrome', 'firefox', 'safari'], i, j, n, m; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) await two(l[i], l[j]);
  await microphone(); await group(); n = await old(); m = await stranger();
  console.log('voices: ' + good + ' of ' + (good + bad) + ' checks passed; ' + m + ' hostile packets, ' + n + ' older Lanterns'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
