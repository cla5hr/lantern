'use strict';
// Showing one's screen and helping, with whole Lanterns: a laptop and a phone, both ways round. Tin Can offers it, the window "shoulder" shows it, the answer about mouse and keys
// comes from outside of the machine (here: from the test, as if it had pressed the strip of host/band.js); and while somebody helps, nothing reaches out of the machine.    [-v] [--shots DIR]
var T = require('./wire_room.js')('show'), IS = require('../../host/show.js').IS, check = T.check, pass = T.pass, shot = T.shot, at = T.at;
function flags(h) { return h.wire.show.sight(0)[0]; }
function picture(h) { return h.wire.show.sight(0); }
function screen(h) { return new Int32Array(h.m.cpu.buffer.slice(h.m.fb - 65536, h.m.fb - 65536 + h.m.width * h.m.height * 4)); }
function same(a, b) { var f = picture(b), w = f[1], h = f[2], o = new Int32Array(Math.max(1, w * h)), s = screen(a), n = 0, i; if (w !== a.m.width || h !== a.m.height) return -1; b.wire.show.sight(0, o, w, h, 0, 0, w, h, true); for (i = 0; i < o.length; i++) if (o[i] !== (s[i] | -16777216)) n++; return n; }
(async function () {
  var out = [], a, b, i, w = 480, n, vx, vy, k;
  a = T.boot('Mira', 'chrome', 1024, 700, 'theme=day'); b = T.boot('Jonas', 'firefox', 480, 853, 'theme=night');
  a.m.o.onFile = function () { out.push('file'); }; a.m.o.onAsk = function () { out.push('ask'); }; a.m.o.onClip = function () { out.push('clip'); }; a.m.o.onScreen = function (v) { if (v === 1 || v === 6) out.push('screen ' + v); }; a.m.o.net = { open: function (host) { out.push('to ' + host); return { close: function () { out.push('closed'); }, send: function () { out.push('sent'); return 4; }, status: function () { return 2; }, recv: function () { return new Uint8Array(0); }, waiting: function () { return 0; } }; } };      // the ways out of this machine
  await pass(1500); await T.open(a, 'tin can'); await T.open(b, 'tin can'); check('two join', await T.join(a, b)); await pass(500);
  await at(a, 108 + 4 * 78 + 30, 62, 300); shot('question', [a]); check('nothing is shown before the yes', !(flags(b) & IS.OFFERED)); a.room.press(); a.key('Enter'); await pass(500); check('shown', (flags(b) & IS.OFFERED) && !(flags(a) & IS.SEEN), [flags(a), flags(b)]); shot('offered', [a, b]);
  await at(b, w - 46, 84 + 30, 3500); check('looked at', (flags(a) & IS.SEEN) && (flags(b) & IS.PICTURE), [flags(a), flags(b)]); check('the same picture on the phone', same(a, b) === 0, same(a, b)); shot('looks', [a, b]);
  await at(b, 50, 22, 1500); shot('full-size', [b]); await at(b, 50, 22, 600); await T.open(a, 'calculator'); await pass(1500); check('what is opened here is seen there', same(a, b) === 0, same(a, b)); shot('calculator', [a, b]);
  // the pointer of the one who shows is an arrow with a tail, not a sliver: its dark dots, and that it is as wide as an arrow
  a.move(700, 600); await pass(900); (function () { var s = screen(b), x, y, l = 999, r = 0, t = 999, e = 0, d = 0; for (y = 60; y < b.m.height - 60; y++) for (x = 0; x < b.m.width; x++) if ((s[y * b.m.width + x] & 0xFFFFFF) === 0x302038) { d++; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); e = Math.max(e, y); } check('the pointer over there is an arrow', d > 60 && d < 140 && r - l >= 8 && r - l < 14 && e - t >= 13 && e - t < 20, [d, r - l, e - t]); })(); shot('pointer', [b]);
  ways(); check('a line to another computer is open', !!a.m.conns[14]);
  // mouse and keys
  n = a.output.length; await at(b, 300, 400, 200); check('without a yes a tap does nothing', a.m.px !== -1 && !a.wire.show.helped()); await at(b, w - 54, 22, 400); check('it is asked for', a.wire.show.state().asks === 0, a.wire.show.state()); shot('asked', [b]); a.wire.show.allow(0); await pass(400); check('allowed', (flags(b) & IS.MINE) && a.wire.helped()); shot('helps', [a, b]);
  k = 480 / 1024; vy = 44 + (853 - 44 - 30 - 44 - Math.floor(700 * k) >> 1); vx = function (x, y) { return [x * k, 30 + vy + y * k]; };
  a.m.did = []; b.move.apply(b, vx(512, 300)); await pass(200); check('the hand is where it should be', Math.abs(a.wire.show.state().x - 512) < 4 && Math.abs(a.wire.show.state().y - 300) < 4, a.wire.show.state()); b.type('12+30'); await pass(100); b.key('Enter'); await pass(900); check('it sums over there', same(a, b) === 0, same(a, b)); shot('sum', [a, b]);
  i = vx(60, 682); b.click(i[0], i[1]); await pass(900); shot('launcher', [a, b]); b.key('Escape'); await pass(400);
  // nothing reaches out of the machine as long as somebody helps
  a.m.o.carry = function () { return 7; }; a.m.o.onCarry = function (v) { out.push('carry ' + v); };
  function ways() {
    var i = 0x10000 + a.m.cpu.ram - 128, d = a.m.cpu.M32, k = i - 0x10000 >> 2, l; out.length = 0; d[k] = i + 64; d[k + 1] = 4; [0x74736574, 0].forEach(function (v, n) { d[k + 16 + n] = v; }); d[k + 2] = 80; d[k + 3] = 0; a.m.portOut(0x8a, 1); a.m.portOut(0x26, 1); a.m.portOut(0x26, 6); a.m.portOut(0x72, i); a.m.portOut(0x87, i); a.m.portOut(0x89, 1); a.m.portOut(0x50, 14); if (!a.m.conns[14]) a.m.portOut(0x51, i); a.m.portOut(0x53, i); a.m.portOut(0x54, 4); a.m.portOut(0xc0, 1); l = out.slice(); out.length = 0; return [a.m.portIn(0x89), a.m.portIn(0x8a), a.m.portIn(0xc0), l.join()];
  }
  n = ways(); check('no file, no clipboard, no full screen, no installing, no other computers, no freezing', n.join() === '0,0,0,closed', n); n = ways(); check('and none anew', n.join() === '0,0,0,', n);
  a.m.wireOut(0xb0, 1); check('and no new invitation', a.wire.state() === 7 && a.wire.text() === ''); a.room.press(); check('nor the microphone', !a.wire.voice.join(true) && a.room.asked === 0);
  a.wire.show.own(); b.move.apply(b, vx(200, 200)); await pass(200); check('own hands first', Math.abs(a.wire.show.state().x - 200) > 4); await pass(1600); b.move.apply(b, vx(210, 200)); await pass(200); check('then it goes on', Math.abs(a.wire.show.state().x - 210) < 4, a.wire.show.state());
  a.wire.show.takeBack(); await pass(500); check('taken back', !(flags(b) & IS.MINE) && !a.wire.helped()); shot('taken-back', [a, b]); n = ways(); check('and the ways out are open again', n.join() === '1,1,7,ask,screen 1,screen 6,clip,file,to test,sent,carry 1', n);
  // Tin Can closes: over
  a.key('F4', 4); await pass(500); await T.key(a, 'F4', 4, 300); await T.key(a, 'Enter', 0, 900); check('Tin Can is closed: nothing is shown any more', T.slot(a) < 0 && !a.wire.show.showing() && !(flags(b) & IS.LOOKING), [T.slot(a), flags(b)]); shot('over', [b]);
  b.key('Enter'); await pass(500); if (T.slot(b) < 0) await T.open(b, 'tin can'); await T.open(a, 'tin can'); check('joined again', await T.join(a, b)); await pass(600); a.top = 84;
  // the other way round: the phone shows, the laptop looks and helps
  await at(b, 6 + 4 * 64 + 30, 62, 300); shot('phone-question', [b]); b.room.press(); b.key('Enter'); await pass(500); check('the phone shows', !!(flags(a) & IS.OFFERED), flags(a)); await at(a, 560 - 46, 84 + 23, 3000); check('and the laptop looks', same(b, a) === 0, same(b, a)); shot('phone-seen', [a, b]);
  i = [1024 / 2 + 498 - 60, 0]; for (n = 40; n < 90 && b.wire.show.state().asks < 0; n += 12) await T.click(a, 510 + 420, n, 300); check('asked from the laptop', b.wire.show.state().asks === 0); b.wire.show.allow(0); await pass(300); a.type('hello'); await pass(200); shot('laptop-helps', [a, b]); a.key('Backspace'); await pass(600); check('typed on the phone', same(b, a) === 0, same(b, a));
  T.air.peers.filter(function (p) { return !p.closed; })[0].cut(); await pass(27000); check('the line breaks: over on both sides', !b.wire.show.showing() && !b.wire.helped() && !(flags(a) & IS.LOOKING) && b.m.watch === null, [flags(a), flags(b)]); shot('line-lost', [a, b]);
  T.end('showing a screen in Tin Can');
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
