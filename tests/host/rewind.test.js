'use strict';
// Turned back (host/rewind.js), without a page: a whole Lantern in which one writes, saves, closes and opens, with a moment kept after every step. Then back to
// any of them and forward again, at random: every page of memory has to be the same as it was, and so has the disk. Then what it costs, and that it stays within bounds.   [-v]
var K = require('../os/kernel_host.js'), R = require('../../host/rewind.js'), F = require('../../host/freeze.js'), D = require('../../host/machine.js'), mount = require('../os/fs_format.js').mount, fs = require('fs'), path = require('path'), crypto = require('crypto');
var verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0, seed = +(process.env.SEED || 1);
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
var files = {}; ['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
var P = {}; ['desktop', 'editor', 'calc', 'files', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; });
var flushed = 0, user = new K.Store(32768), h; user.onFlush = function (d) { if (Object.keys(d).length) flushed++; };
h = K.machine(P, { files: files, user: user, limit: 100000 }); h.wait(2500); h.key('Escape'); h.wait(300);
var clock = 0, e = R.engine({ now: function () { return clock; }, room: 128e6, every: 2000, later: function () { return 0; }, stop: function () { } }); e.follow(h.m);
function disk(h) { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8); }
// What counts: used pages but those of the picture, the state, the disk.
function all() {
  var m = h.m, free = F.unused(m), a = (m.fb - 65536) / 4096, b = a + m.width * m.height / 1024, out = {}, p, s = F.state(m);
  for (p = 0; p < free.length; p++) if (!free[p] && !(p >= a && p < b)) out[p] = Buffer.from(m.cpu.U8.slice(p * 4096, p * 4096 + 4096));
  delete s.time; delete s.names; return { pages: out, state: JSON.stringify([s.pc, s.waiting, s.fb, s.width, s.height]), disk: m.o.user.chunks.map(function (c) { return c && Buffer.from(c); }) };
}
function same(a, b) { // "" or the first thing that differs
  var p, z = Buffer.alloc(65536); if (a.state !== b.state) return 'state ' + a.state + b.state; if (Object.keys(a.pages).join() !== Object.keys(b.pages).join()) return 'which pages are used';
  for (p in a.pages) if (a.pages[p].compare(b.pages[p])) return 'page ' + p; for (p = 0; p < 600; p++) if ((a.disk[p] || z).compare(b.disk[p] || z)) return 'disk ' + p; return '';
}
function screen() { h.wait(30); var a = (h.m.fb - 65536) >> 2, c = 0, i, n = h.m.width * (h.m.height - 50); for (i = 0; i < n; i++) c = Math.imul(c ^ h.m.cpu.M32[a + i], 16777619); return c; }
function step(what) { h.wait(400); if (e.now() === false) check('a moment after ' + what, false); clock += 3000; }
function open(name) { h.key('Meta'); h.wait(300); h.type(name); h.wait(400); h.key('Enter'); h.wait(900); }

// ---- the story of a mistake ----
step('the start'); open('editor'); h.type('Dear reader, '); h.wait(300); h.key('s', 2); h.wait(400); h.type('letter.txt\n'); h.wait(900); step('a letter'); var before = screen(), saved = Object.keys(disk(h).files).sort().join();
var there = Object.keys(disk(h).files).filter(function (f) { return /letter\.txt/.test(f); })[0]; check('there is a file', !!there, saved);
h.key('a', 2); h.key('Delete'); h.key('s', 2); h.wait(900); h.key('F4', 4); h.wait(500); open('calc'); h.type('1+1='); step('a mistake'); var after = screen(), n = e.list().length;
check('the file is empty', disk(h).files[there].length === 0); flushed = 0; check('back to before it', e.turn(n - 2)); check('the disk is saved at once, in one go', flushed === 1, flushed); h.wait(400); if (process.env.SHOTS) h.shot(process.env.SHOTS + '/rewind-back.png');
check('it looks as before', screen() === before); check('the file has its text again', String(disk(h).files[there]) === 'Dear reader, ' && disk(h).problems.length === 0, String(disk(h).files[there]));
h.type('hello'); h.wait(300); check('one goes on writing', screen() !== before); h.key('z', 2); h.wait(300);
check('there is a way forward again', e.fore() && e.undo()); h.wait(400); check('it looks as after it', screen() === after); check('and the file is empty again', disk(h).files[there].length === 0); check('only once', !e.fore() && !e.undo());
// let go too early, and turned back once more: what was there before the first time can still be had
h.key('a', 2); h.type('all of it'); h.key('s', 2); h.wait(900); step('more of it'); after = screen(); e.turn(e.list().length - 2); h.wait(400); clock += 3000; before = screen(); e.turn(e.list().length - 2); h.wait(400); clock += 3000;
check('forward from the second time', e.undo()); h.wait(400); check('that is where the first one went', screen() === before); check('and forward from the first', e.fore() && e.undo()); h.wait(400); check('it looks as before both', screen() === after); check('no further', !e.fore() && !e.undo());
e.turn(e.list().length - 2); clock += 400000; e.turn(e.list().length - 2); clock += 300000; check('each for ten minutes', e.undo() && !e.fore());

// ---- at random ----
var kept = [], i, k, x, bad1 = '', turns = 0, undone = 0, t, exact, was;
function note() { var L = e.list(); return kept = kept.filter(function (q) { return L.indexOf(q.m) >= 0 || fore && fore.kept.indexOf(q) >= 0; }); } var fore = null;
function act() { switch (rnd(7)) { case 0: open(['calc', 'editor', 'files'][rnd(3)]); break; case 1: h.key('F4', 4); h.wait(300); h.key('Tab'); h.key('Enter'); break; case 2: h.key('Tab', 4); break; case 3: h.type('12+' + rnd(99)); break; case 4: h.click(200 + rnd(600), 100 + rnd(400)); break; case 5: open('editor'); h.type('text ' + rnd(1e6)); h.key('s', 2); h.wait(300); h.type('f' + rnd(4) + '.txt\n'); h.wait(600); h.key('Enter'); break; default: h.wait(700); } h.wait(200); }
for (t = 0; t < 60 && !bad1; t++) {
  k = rnd(8);
  if (k < 5 || !kept.length) { act(); clock += 1500 + rnd(9000); if (e.now()) { x = e.list()[e.list().length - 1]; kept.push({ m: x, all: all() }); } else check('a moment at any time', false); note(); if (!e.fore()) fore = null; }
  else if (k < 7 || !fore || !e.fore()) { x = kept.filter(function (q) { return e.list().indexOf(q.m) >= 0; }); if (!x.length) continue; x = x[rnd(x.length)]; act(); h.m.settle(); exact = all(); was = kept.slice(); check('turned back', e.turn(e.list().indexOf(x.m))); fore = { all: exact, kept: was }; bad1 = same(x.all, all()); turns++; h.wait(300); note(); }
  else { check('forward', e.undo()); bad1 = same(fore.all, all()); kept = fore.kept; fore = null; note(); undone++; h.wait(300); }
}
check('every page is as it was then', bad1 === '' && turns > 8 && undone > 1, [bad1, turns, undone, t]); check('the system goes on', h.m.on && !h.output.some(function (l) { return /HALT|panic|crash/i.test(l); }), h.output.slice(-3)); check('the disk is in order', disk(h).problems.length === 0, disk(h).problems[0]);

// ---- bounds ----
for (i = 0; i < 25; i++) { h.key('F4', 4); h.wait(200); h.key('Tab'); h.key('Enter'); h.wait(200); }
var room = F.unused(h.m).reduce(function (n, u) { return n + (u ? 0 : 4096); }, 0) * 2;
e = R.engine({ now: function () { return clock; }, room: room, every: 2000, later: function () { return 0; }, stop: function () { } }); e.follow(h.m); for (i = 0; i < 40; i++) { if (i % 8 === 7) for (k = 0; k < 9; k++) { h.key('F4', 4); h.wait(200); h.key('Tab'); h.key('Enter'); h.wait(200); } act(); clock += 2500; e.now(); if (e.bytes() > room || e.list().length > 24) bad1 = 'too much'; }
check('never more than it may have', bad1 === '' && e.list().length > 0, [bad1, e.list().length, e.bytes()]);
e = R.engine({ now: function () { return clock; }, room: 128e6, every: 2000, later: function () { return 0; }, stop: function () { } }); e.follow(h.m); for (i = 0; i < 150; i++) { h.type('3+'); clock += 4000; e.now(); } check('ten minutes of small things, the last of them close together', e.seconds() > 500 && e.list().length > 12 && e.bytes() < 128e6 && clock - e.list()[e.list().length - 4].at < 30000, [e.seconds(), e.list().length, e.bytes(), e.list().map(function (x) { return (clock - x.at) / 1000; })]);
e = R.engine({ now: function () { return clock; }, room: 8e6, every: 2000, later: function () { return 0; }, stop: function () { } }); e.follow(h.m); check('too little for any: none, and no harm', e.now() === false && e.list().length === 0 && !e.turn(0));
e = R.engine({ now: function () { return clock; }, room: 0, every: 2000 }); e.follow(h.m); check('switched off by the page', e.now() === false);
// When: nothing at rest, soon after a key, and in between when much is done.
var due = [], took = 0; e = R.engine({ now: function () { return clock; }, room: 128e6, every: 2000, later: function (f, ms) { due.push([clock + ms, f]); return due.length; }, stop: function () { } }); e.follow(h.m); h.wait(300);
function pass(ms, load) { for (var end = clock + ms; clock < end;) { clock += 50; due = due.filter(function (d) { if (d[0] > clock) return true; d[1](); return false; }); e.ran(-1, load); } took = e.list().length; }
pass(60000, 0.01); check('nothing at rest', took === 0, took); e.touch(); pass(3000, 0.01); check('one after a key', took === 1, took); pass(60000, 0.01); check('and then nothing again', took === 1, took); pass(20000, 10); check('regularly while much is done', took > 6 && took < 12, took);
// Without the translator there is no turning back, and nothing breaks.
h = K.machine(P, { files: files, interp: true, limit: 100000 }); e.follow(h.m); check('not without the translator', e.now() === false && !e.can());
// The sum: any changed bit changes it.
var mem = new WebAssembly.Memory({ initial: 1 }), U = new Uint8Array(mem.buffer), f = R.summer(mem), seen = {}, twice = 0, s; for (i = 0; i < 4096 * 8; i++) { U[i >> 3] ^= 1 << (i & 7); s = f(0); if (seen[s]) twice++; seen[s] = 1; U[i >> 3] ^= 1 << (i & 7); } for (i = 0; i < 4096; i++) U[i] = rnd(256);
seen = {};
for (i = 0; i < 20000; i++) { U[rnd(512) * 8 + rnd(8)] ^= 1 << rnd(8); if (i & 1) U[rnd(4096)] ^= 1 << rnd(8); s = f(0); x = crypto.createHash('md5').update(U.subarray(0, 4096)).digest('hex'); if (seen[s] && seen[s] !== x) twice++; seen[s] = x; }
check('no two sums are the same', twice === 0 && f(4096) === f(8192), twice);
console.log('turned back: ' + good + ' of ' + (good + bad) + ' checks passed; ' + turns + ' times back, ' + undone + ' forward again'); process.exit(bad ? 1 : 0);
