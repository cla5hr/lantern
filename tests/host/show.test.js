'use strict';
// Showing a screen over the wire (host/show.js, host/tiles.js): the packing of tiles, forward and back and with nonsense; who sees what and when; that a slow line doesn't get a queue;
// mouse and keys only after a yes, only what is allowed, and never against the owner's hands; and strangers on both sides. With stand-ins for WebRTC (fake_rtc.js) and for the machine.
var W = require('../../host/wire.js'), X = require('../../host/show.js'), T = require('../../host/tiles.js'), F = require('./fake_rtc.js'), good = 0, bad = 0, seed = 5, IS = X.IS, hostile = 0;
function check(what, ok, more) { if (ok) good++; else { bad++; if (bad < 25) console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); } }
function same(what, got, want) { check(what, JSON.stringify(got) === JSON.stringify(want), [got, want]); }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }

// ---- tiles ----
function draw(kind, w, h) { // letters, windows, a photo, noise
  var p = new Int32Array(w * h), i, x, y, c = [0x201810, 0xF0F8FF, 0x3070E0, 0x505050], a = rnd(256), b = rnd(256);
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; if (kind === 0) p[i] = c[rnd(5) ? 1 : rnd(4)]; else if (kind === 1) p[i] = c[(x > 9 ? 1 : 0) + (y > 20 ? 2 : 0)];
    else if (kind === 2) p[i] = (x * 5 + a & 255) | (y * 4 + b >> 1 & 255) << 8 | (x + y * 3 & 255) << 16; else if (kind === 3) p[i] = rnd(0x1000000); else p[i] = Math.round(128 + 60 * Math.sin(x / 7 + a) + 40 * Math.cos(y / 9 + b)) * 0x010101;
    p[i] |= -16777216;
  }
  return p;
}
function packing() {
  var i, j, k, w, h, p, q, b, e, n = 0, l, cut;
  for (i = 0; i < 200; i++) {
    k = i % 5; w = i < 100 ? 32 : 1 + rnd(32); h = i < 100 ? 32 : 1 + rnd(32); p = draw(k, w, h); q = new Int32Array(w * h); b = T.exact(p, w, h, 16000); T.decode(T.EXACT, b, w, h, q);
    e = 0; for (j = 0; j < p.length; j++) if ((p[j] | -16777216) !== q[j]) e++; check('exact, picture ' + i, e === 0, [k, w, h, e]);
    l = T.exact(p, w, h, 100); check('no more than allowed', l === null || l.length < 700, l && l.length);
    for (cut = 0; cut < 4; cut++) { b = T.rough(p, w, h, cut); T.decode(T.ROUGH, b, w, h, q); e = 0; for (j = 0; j < p.length; j++) e += Math.abs((p[j] >> 8 & 255) - (q[j] >> 8 & 255)); if (k === 4) check('rough is near enough', e / p.length < [14, 9, 6, 4][cut], [cut, e / p.length]); }
  }
  check('one colour is small', T.exact(new Int32Array(1024), 32, 32, 1000).length < 20, T.exact(new Int32Array(1024), 32, 32, 1000).length);
  for (i = 0; i < 6000; i++) { // whatever comes: no exception, all points written, nothing beyond
    w = 1 + rnd(32); h = 1 + rnd(32); b = new Uint8Array(rnd(60) ? rnd(80) : 4000); for (j = 0; j < b.length; j++) b[j] = rnd(4) ? rnd(256) : 255 * rnd(2); q = new Int32Array(w * h + 4).fill(77);
    try { T.decode(1 + rnd(2), b, w, h, q); } catch (e2) { n++; } for (j = 0; j < w * h; j++) if (q[j] >>> 24 !== 255) n++; for (j = w * h; j < q.length; j++) if (q[j] !== 77) n++; hostile++;
  }
  same('nonsense does no harm', n, 0);
}
function scaling() {
  var p = new Int32Array(100 * 60), o, i, y, sum = 0, all = 0; for (i = 0; i < p.length; i++) { p[i] = i % 2 ? -1 : -16777216; }
  o = new Int32Array(50 * 30); X.scale(p, 100, 0, 0, 100, 60, o, 50, 30, 0, 0, 50, 30); check('half as large: mixed', o.every(function (v) { return Math.abs((v & 255) - 128) < 2; }), o[5]);
  o = new Int32Array(37 * 23); X.scale(p.map(function (v, i) { return i % 100 < 50 ? -1 : -16777216; }), 100, 0, 0, 100, 60, o, 37, 23, 0, 0, 37, 23); for (i = 0; i < 37; i++) sum += (o[i] & 255) / 255; check('nothing is lost at odd sizes', Math.abs(sum - 18.5) < 0.1 && (o[36] & 255) === 0 && (o[0] & 255) === 255, sum);
  o = new Int32Array(20 * 10); X.scale(p, 100, 10, 10, 20, 10, o, 20, 10, 0, 0, 20, 10); check('as large as it is', o[3] === p[10 * 100 + 13]); o = new Int32Array(40 * 20); X.scale(p, 100, 10, 10, 20, 10, o, 40, 20, 0, 0, 40, 20); check('twice as large', o[7] === p[1013] && o[6] === p[1013]);
}

// ---- people ----
function Machine(w, h) { // as much of host/machine.js as show.js uses
  this.on = true; this.fbw = this.width = w; this.fbh = this.height = h; this.cpu = { buffer: new ArrayBuffer(w * h * 4 * 2) }; this.fb = 65536; this.px = 5; this.py = 6; this.shape = 0; this.watch = null; this.did = []; this.o = {};
  this.p = new Int32Array(this.cpu.buffer, 0, w * h);
}
Machine.prototype.send = function (t, a, b, c) { this.did.push([t, a, b, c].join(' ')); };
Machine.prototype.paint = function (x, y, w, h, f) { var i, j; for (j = y; j < y + h; j++) for (i = x; i < x + w; i++) this.p[j * this.fbw + i] = typeof f === 'function' ? f(i, j) : f; if (this.watch) this.watch(x, y, w, h); };
Machine.prototype.desk = function () { var self = this; this.paint(0, 0, this.fbw, this.fbh, function (x, y) { return y < 300 && x < 400 ? ((x * 7 + y * 13) % 11 === 0 ? 0x222222 : 0xFFFFFF) : 0x402030 + (y >> 3) * 0x010101; }); };
function one(air, name, w, h, plain) {
  var r = { name: name, pressed: 99999, m: new Machine(w || 640, h || 480), news: 0 }, o = plain ? {} : { screen: { pressed: function () { return r.pressed; }, now: function () { return air.time; }, timer: function (f, ms) { return air.at(f, ms); }, stop: function (id) { air.stop(id); } } };
  r.wire = W.create(air.cfg('chrome', o)); r.show = r.wire.show; if (r.show) r.show.machine(r.m); r.wire.onNews = function (n) { if (n >= W.SCREENS) r.news++; }; return r;
}
async function join(air, a, b) { a.wire.act(1); await air.pass(2500); b.wire.take(a.wire.text()); b.wire.act(3); await air.pass(2500); a.wire.take(b.wire.text()); await air.pass(1500); return b.wire.state() === 7; }
function see(r, i) { var f = r.show.sight(i), o = new Int32Array(Math.max(1, f[1] * f[2])); return { f: f, p: o, r: r.show.sight(i, o, f[1], f[2], 0, 0, f[1], f[2], true) }; }
function alike(r, i, m) { var s = see(r, i), k, n = 0; if (s.f[1] !== m.fbw || s.f[2] !== m.fbh) return -1; for (k = 0; k < s.p.length; k++) if (s.p[k] !== (m.p[k] | -16777216)) n++; return n; }
function flags(r, i) { return r.show.sight(i)[0]; }
function sent(p) { return p.dc.bytes; }

async function two() {
  var air = new F.Air({ latency: 30 }), a = one(air, 'a'), b = one(air, 'b', 480, 853), n, t; a.m.desk(); b.m.desk();
  check('joined', await join(air, a, b)); check('it can be done', (flags(a, 0) & IS.CAN) && (flags(b, 0) & IS.CAN)); same('without a press nothing is shown', [a.show.show(-1), flags(b, 0) & IS.OFFERED, a.m.watch], [-1, 0, null]);
  b.show.look(0, true); await air.pass(500); same('nobody can look who was not asked to', [flags(b, 0) & 3, a.m.watch], [0, null]);
  a.pressed = 100; same('shown', a.show.show(-1), 1); await air.pass(200); same('offered, but nothing is sent yet', [flags(b, 0) & 7, flags(a, 0) & (IS.SHOWN | IS.SEEN), a.m.watch], [1, IS.SHOWN, null]);
  n = sent(air.peers[0]); check('the other one looks', b.show.look(0, true)); await air.pass(3000); same('the same picture, every point of it', alike(b, 0, a.m), 0); same('and it is known who looks', [flags(a, 0) & (IS.SHOWN | IS.SEEN), a.show.state().seen], [IS.SHOWN | IS.SEEN, [0]]); check('in few bytes', sent(air.peers[0]) - n < 90000, sent(air.peers[0]) - n);
  n = sent(air.peers[0]); await air.pass(5000); check('nothing changes, nothing is sent', sent(air.peers[0]) - n < 60, sent(air.peers[0]) - n);
  a.m.paint(100, 100, 8, 14, 0x3344AA); await air.pass(100); same('a letter is there after 0.1 s', alike(b, 0, a.m), 0); check('and only its tile was sent', sent(air.peers[0]) - n < 1600, sent(air.peers[0]) - n);
  t = b.show.sight(0, new Int32Array(640 * 480), 640, 480, 0, 0, 640, 480, false); same('after that nothing is new', t.slice(6), [0, 0, 0, 0]); a.m.paint(100, 100, 8, 14, 0x334400); await air.pass(100); t = b.show.sight(0, new Int32Array(320 * 240), 320, 240, 0, 0, 640, 480, false); check('and only a small part must be drawn', t[8] < 40 && t[9] < 40 && t[6] <= 50 && t[6] + t[8] >= 54, t);
  a.m.px = 200; a.m.py = 100; a.m.shape = 3; a.show.moved(); await air.pass(80); same('the pointer', b.show.sight(0).slice(3, 6), [200, 100, 3]); a.m.px = -32768; a.m.py = -32768; a.show.moved(); await air.pass(80); same('and that there is none', b.show.sight(0).slice(3, 5), [-1, -1]);
  // another size, as when a phone is turned or the band appears
  a.m.cpu = { buffer: new ArrayBuffer(853 * 480 * 8) }; a.m.p = new Int32Array(a.m.cpu.buffer, 0, 853 * 480); a.m.fbw = a.m.width = 853; a.m.fbh = a.m.height = 480; a.m.desk(); await air.pass(3000); same('another size', [alike(b, 0, a.m), b.wire.state()], [0, 7]);
  // a photo, first rough and then as it is
  a.m.paint(0, 0, 320, 320, function (x, y) { return Math.round(128 + 90 * Math.sin(x / 17) * Math.cos(y / 13)) | Math.round(120 + 70 * Math.sin(y / 9)) << 8 | (x >> 1) << 16; }); await air.pass(120); n = alike(b, 0, a.m); await air.pass(4000); check('a photo: something at once, all of it when there is time', n > 0 && n <= 102400 && alike(b, 0, a.m) === 0, [n, alike(b, 0, a.m)]);
  b.show.look(0, false); await air.pass(200); same('looks away: nothing is watched any more', [a.m.watch, flags(a, 0) & (IS.SHOWN | IS.SEEN), flags(b, 0) & 7, b.show.sight(0)[1]], [null, IS.SHOWN, 1, 0]); b.show.look(0, true); await air.pass(2500); same('and looks again', alike(b, 0, a.m), 0);
  a.show.stop(); await air.pass(200); same('stopped: gone over there, too', [flags(b, 0) & 7, a.show.showing(), a.m.watch], [0, false, null]); b.show.look(0, true); await air.pass(300); check('and it stays so', !(flags(a, 0) & IS.SEEN) && a.m.watch === null);
  b.pressed = 5; b.show.show(1); await air.pass(100); a.show.look(0, true); await air.pass(2000); same('the other way round, a phone', alike(a, 0, b.m), 0); a.wire.quiet(); b.wire.quiet(); await air.pass(200); same('the machine starts anew: over', [flags(a, 0) & 7, flags(b, 0) & (IS.SHOWN | IS.SEEN)], [0, 0]);
  b.pressed = 5; b.show.show(1); await air.pass(100); a.show.look(0, true); await air.pass(1000); air.peers[0].cut(); await air.pass(32000); same('the line is cut: over', [flags(a, 0), b.show.showing(), b.m.watch], [0, false, null]); await join(air, a, b); await air.pass(500); same('and joined anew nothing is shown by itself', [flags(a, 0) & 7, b.show.showing()], [0, false]);
}
// A slow line: what others send must not wait. Every 50 ms a message goes along, as from a race, and its way is timed.
async function slow(speed, shaky, latency) {
  var air = new F.Air({ latency: latency, speed: speed, shaky: shaky }), a = one(air, 'a', 960, 640), b = one(air, 'b'), i, j, ca, cb, late = [], wave = [], m, t0, bytes, pics = 0, was = -1, name = Math.round(speed * 8) + ' kbit/s, ' + latency + ' ms' + (shaky ? ', shaky' : '') + ': '; a.m.desk(); air.o.speed = 0; await join(air, a, b); air.o.speed = speed;
  ca = a.wire.open('race'); cb = b.wire.open('race'); await air.pass(300); a.pressed = 1; a.show.show(-1); await air.pass(300); b.show.look(0, true); t0 = air.time; bytes = sent(air.peers[0]);
  for (i = 0; i < 1000000; i++) { j = i % 1000; wave.push(Math.round(128 + 80 * Math.sin(j / 23) * Math.cos((i - j) / 19000)) | ((i - j) / 1000 * j >> 6 & 127) << 8 | 0x500000); }
  for (i = 0; i < 240; i++) { // 12 s: a game of 480 x 320 runs in the middle
    if (i > 40) a.m.paint(200, 200, 480, 320, function (x, y) { return wave[y * 1000 + (x + i * 9) % 1000]; });
    a.wire.send(ca, [air.time & 255, air.time >> 8 & 255, air.time >> 16 & 255]); await air.pass(50); while ((m = b.wire.recv(cb))) late.push(air.time - (m[0] | m[1] << 8 | m[2] << 16)); m = see(b, 0).p[300 * 960 + 400]; if (m !== was) { was = m; pics++; }
  }
  late = late.slice(50).sort(function (x, y) { return x - y; }); bytes = (sent(air.peers[0]) - bytes) / (air.time - t0);
  check(name + 'messages beside it are not held up', late[late.length >> 1] < latency + shaky + 110 && late[late.length * 0.95 | 0] < latency + shaky + 200, [late[late.length >> 1], late[late.length * 0.95 | 0]]); check(name + 'and the line is used', bytes > Math.min(speed, 60) * 0.4 && pics > 8, [bytes, pics]);
  if (process.argv.indexOf('-v') > 0) console.log(name + 'half of the messages within ' + late[late.length >> 1] + ' ms, 95 % within ' + late[late.length * 0.95 | 0] + ' ms, ' + Math.round(bytes * 8) + ' kbit/s used, ' + (pics / 10).toFixed(1) + ' pictures a second'); await air.pass(6000); check(name + 'letters are whole in the end', alike(b, 0, a.m) < 480 * 320, alike(b, 0, a.m));
}
async function hands() {
  var air = new F.Air({ latency: 20 }), a = one(air, 'a'), b = one(air, 'b'), d; function did() { var l = a.m.did; a.m.did = []; return l; } a.m.desk(); await join(air, a, b); a.pressed = 1; a.show.show(-1); await air.pass(100);
  check('no yes without somebody who looks', !a.show.allow(0)); b.show.look(0, true); await air.pass(1500); b.show.hand(0, 4, 10, 10, 0); await air.pass(100); same('no yes, no hands', [did(), a.show.helped()], [[], false]);
  b.show.ask(0, true); await air.pass(100); same('asked', [a.show.state().asks, flags(b, 0) & IS.ASKED], [0, IS.ASKED]); a.show.refuse(); await air.pass(100); same('no', [a.show.state().asks, flags(b, 0) & (IS.ASKED | IS.MINE)], [-1, 0]);
  b.show.ask(0, true); await air.pass(100); same('asked again at once: not even shown', [a.show.state().asks, flags(b, 0) & IS.ASKED], [-1, 0]); await air.pass(6000); b.show.ask(0, true); await air.pass(100); same('later it is', a.show.state().asks, 0);
  check('yes', a.show.allow(0)); await air.pass(100); same('and it is known', [a.show.helped(), a.wire.helped(), flags(b, 0) & (IS.ASKED | IS.MINE), flags(a, 0) & IS.HELPS], [true, true, IS.MINE, IS.HELPS]); a.pressed = 1; same('who helps cannot show it to more people', a.show.show(-1), -1);
  b.show.hand(0, 3, 100, 90, 0); b.show.hand(0, 4, 100, 90, 0); b.show.hand(0, 3, 120, 95, 0); b.show.hand(0, 5, 120, 95, 0); b.show.hand(0, 1, 97, 97, 0); b.show.hand(0, 2, 97, 0, 0); b.show.hand(0, 6, 50, 60, -90); b.show.hand(0, 1, 13, 10, 0); b.show.hand(0, 2, 13, 0, 0); await air.pass(100);
  same('mouse and keys', did(), ['3 100 90 0', '3 100 90 0', '4 100 90 0', '3 120 95 1', '5 120 95 0', '1 97 97 0', '2 97 0 0', '6 50 60 -90', '1 13 0 0', '2 13 0 0']); same('the sign with the name is there', [a.show.state().x, a.show.state().y], [50, 60]);
  // one's own hands win
  b.show.hand(0, 4, 30, 30, 0); b.show.hand(0, 1, 266, 0, 2); await air.pass(60); did(); a.show.own(); same('own mouse: what is held there is let go', did(), ['2 266 0 0', '5 30 30 0']); b.show.hand(0, 3, 40, 40, 0); b.show.hand(0, 4, 40, 40, 0); await air.pass(200); same('and nothing gets through', did(), []); await air.pass(1500); b.show.hand(0, 5, 40, 40, 0); b.show.hand(0, 3, 41, 40, 0); await air.pass(60); same('a moment later it goes on, without half a click', did(), ['3 41 40 0']);
  b.show.hand(0, 1, 65, 65, 1); await air.pass(60); did(); a.pressed = 0; a.show.takeBack(); same('taken back: over at once', [did(), a.show.helped()], [['2 65 0 0'], false]); same('the press that ended it opens nothing', a.show.show(-1), -1); await air.pass(100); a.pressed = 40; same('a later one does', a.show.show(-1), 1); b.show.hand(0, 4, 40, 40, 0); await air.pass(100); same('what was on its way does nothing', [did(), flags(b, 0) & IS.MINE], [[], 0]);
  a.show.allow(0); await air.pass(100); b.show.hand(0, 4, 5, 5, 2); await air.pass(50); did(); b.show.ask(0, false); await air.pass(50); same('given back', [did(), a.show.helped()], [['5 5 5 2'], false]); a.show.allow(0); await air.pass(100); b.show.hand(0, 4, 5, 5, 0); await air.pass(50); did(); b.wire.hangUp(); await air.pass(100); same('hung up: let go', [did(), a.show.helped(), a.show.showing()], [['5 5 5 0'], false, false]);
}
async function pestering() {
  var air = new F.Air({ latency: 5 }), a = one(air, 'a'), b = one(air, 'b'), i, seen = 0; a.m.desk(); await join(air, a, b); a.pressed = 1; a.show.show(-1); await air.pass(50); b.show.look(0, true); await air.pass(500);
  for (i = 0; i < 200; i++) { b.show.ask(0, true); await air.pass(20); if (a.show.state().asks === 0) seen++; b.show.ask(0, false); await air.pass(20); } check('asking and taking it back all the time: the question comes twice at most', seen <= 2, seen);
  a.wire.call(0, 'Mira'); same('one name', a.wire.nameOf(0), 'Mira'); await join(air, a, one(air, 'c')); a.wire.call(1, 'mira'); same('two with the same name', [a.wire.nameOf(0), a.wire.nameOf(1), a.wire.nameOf(3)], ['Mira (1)', 'mira (2)', 'Friend 4']);
}
async function group() {
  var air = new F.Air({ latency: 15 }), a = one(air, 'a'), b = one(air, 'b', 853, 480), c = one(air, 'c', 480, 700), d = one(air, 'd', 640, 480, true); a.m.desk(); b.m.desk(); c.m.desk(); await join(air, a, b); await join(air, a, c); check('joined, with an older one', await join(air, a, d)); await air.pass(300);
  same('who can', [flags(a, 0), flags(a, 1), flags(a, 2), flags(b, 0), flags(b, 1), flags(b, 2)].map(function (f) { return f & IS.CAN; }), [32, 32, 0, 32, 32, 0]);
  b.pressed = 1; same('a guest shows it to a guest', b.show.show(2), 1); await air.pass(200); same('only that one is asked', [flags(c, 1) & 1, flags(a, 0) & 1], [1, 0]); c.show.look(1, true); await air.pass(3000); same('through the one in the middle', alike(c, 1, b.m), 0); a.show.look(0, true); await air.pass(500); same('who was not asked cannot look', [flags(a, 0) & 7, b.show.state().seen], [0, [1]]);
  b.show.allow(1); await air.pass(200); c.show.hand(1, 3, 7, 8, 0); await air.pass(100); same('hands of a guest', b.m.did, ['3 7 8 0']); b.pressed = 1; b.show.takeBack(); await air.pass(50); b.show.show(-1); await air.pass(200); a.show.look(0, true); await air.pass(3000); same('to all', [alike(a, 0, b.m), alike(c, 1, b.m)], [0, 0]); b.m.paint(300, 200, 40, 40, 0x112233); await air.pass(200); same('and both see what changes', [alike(a, 0, b.m), alike(c, 1, b.m)], [0, 0]);
  b.wire.act(16 + 1); await air.pass(200); same('the end with one of them', [b.show.state().to, flags(c, 1) & 7, b.show.state().seen], [[0], 0, [0]]); a.wire.hangUp(); await air.pass(200); same('the middle is gone', [b.show.showing(), b.m.watch], [false, null]);
}
// Strangers: every packet with anything in it, from the one who looks and from the one who shows.
async function strangers() {
  var round, air, a, b, i, j, k, n, p, kinds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0, 255], ends = 0, did = 0, t;
  for (round = 0; round < 60; round++) {
    air = new F.Air({ latency: 5 }); a = one(air, 'a', 320, 200); b = one(air, 'b', 320, 200); a.m.desk(); b.m.desk(); await join(air, a, b); a.pressed = b.pressed = 1; if (round % 3) { a.show.show(-1); await air.pass(50); if (round % 3 === 2) b.show.look(0, true); } if (round % 4 < 2) { b.show.show(-1); await air.pass(50); a.show.look(0, true); } await air.pass(200);
    a.m.did = []; t = air.peers[1].dc;
    for (i = 0; i < 60 && a.wire.state() === 7; i++) {
      k = kinds[rnd(kinds.length)]; n = rnd(3) ? { 1: 6, 2: 5 + rnd(60), 3: 6, 4: 1, 5: 2, 6: 1, 8: 2, 9: 3, 10: 1, 11: 9, 12: 1 }[k] || rnd(20) : rnd(40); p = new Uint8Array(n + 1); p[0] = 12; for (j = 1; j <= n; j++) p[j] = rnd(3) ? rnd(6) : rnd(256); if (n) p[1] = k; if (k === 2 && n > 6) { p[2] = a.show.sight(0)[1] ? 1 : 0; p[6] = 0; }
      t.send(p.buffer); hostile++; if (rnd(4) === 0) await air.pass(20);
    }
    await air.pass(300); if (a.wire.state() !== 7) ends++; did += a.m.did.length; check('nobody gets mouse or keys by packets', !a.show.helped() && a.m.did.length === 0, a.m.did); if (!(round % 3)) check('nobody sees what was not shown', a.m.watch === null && a.show.state().to.length === 0);
  }
  check('whoever breaks the rules is cut off', ends > 30, ends);
  // somebody who was allowed to use mouse and keys sends anything
  for (round = 0; round < 40; round++) {
    air = new F.Air({ latency: 5 }); a = one(air, 'a', 320, 200); b = one(air, 'b', 320, 200); a.m.desk(); await join(air, a, b); a.pressed = 1; a.show.show(-1); await air.pass(50); b.show.look(0, true); await air.pass(300); a.show.allow(0); await air.pass(50); t = air.peers[1].dc;
    for (i = 0; i < 80 && a.wire.state() === 7; i++) { p = new Uint8Array(10); p[0] = 12; p[1] = 11; p[2] = 1 + rnd(round % 2 ? 6 : 8); for (j = 3; j < 10; j++) p[j] = rnd(3) ? 0 : rnd(256); t.send(p.buffer); hostile++; }
    await air.pass(200); n = a.m.did.filter(function (l) { l = l.split(' ').map(Number); return !(l[0] >= 1 && l[0] <= 6) || (l[0] < 3 ? l[1] < 1 || l[1] > 400 || l[2] < 0 || l[2] > 0x10FFFF || l[3] > 31 : l[1] !== -32768 && (l[1] < 0 || l[1] >= 320 || l[2] < 0 || l[2] >= 200)); }); same('only what mouse and keys can do', n, []);
    a.wire.hangUp(); await air.pass(50); n = {}; a.m.did.forEach(function (l) { l = l.split(' '); if (l[0] === '1') n['k' + l[1]] = 1; if (l[0] === '2') delete n['k' + l[1]]; if (l[0] === '4') n['b' + (l[3] & 255)] = 1; if (l[0] === '5') delete n['b' + (l[3] & 255)]; }); same('nothing stays pressed', Object.keys(n), []);
  }
  // floods: more than anybody may have waiting here, sizes without end, and a very large screen
  air = new F.Air({ latency: 5 }); a = one(air, 'a'); b = one(air, 'b'); b.m.desk(); await join(air, a, b); b.pressed = 1; b.show.show(-1); await air.pass(50); a.show.look(0, true); await air.pass(1000); p = new Uint8Array(8000); p[0] = 12; p[1] = 2; p[2] = 1; for (i = 0; i < 80; i++) air.peers[1].dc.send(p.buffer); await air.pass(6); same('a flood of pictures: cut off', [a.wire.state(), a.wire.why()], [8, 6]);
  for (i = 0; i < 2; i++) { air = new F.Air({ latency: 5 }); a = one(air, 'a'); b = one(air, 'b'); b.m.desk(); await join(air, a, b); b.pressed = 1; b.show.show(-1); await air.pass(50); a.show.look(0, true); await air.pass(500); p = new Uint8Array(i ? [12, 1, 3, 0, 32, 0, 32] : [12, 1, 3, 0, 2, 0, 2]); for (j = 0; j < 70; j++) air.peers[1].dc.send(p.buffer); await air.pass(50); same(i ? 'too large: cut off' : 'sizes without end: cut off', [a.wire.state(), a.wire.why()], [8, 6]); }
}
(async function () {
  packing(); scaling(); await two(); await group(); await hands(); await pestering(); await slow(250, 0, 30); await slow(60, 0, 40); await slow(25, 0, 60); await slow(120, 30, 40); await strangers();
  console.log('showing a screen: ' + good + ' of ' + (good + bad) + ' checks passed; ' + hostile + ' hostile tiles and packets'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
