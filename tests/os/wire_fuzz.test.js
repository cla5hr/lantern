'use strict';
// Tin Can and Bluster with a stranger at the other end of the wire who sends whatever he likes: texts, offers, files and moves that are
// too long, too many, cut, out of order or made to harm. The one who sits here says yes to everything. Nothing may crash, nothing be written
// but what was taken, and it all goes on working afterwards.    [--check] [-v] [--shots DIR] [seed]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, checked = arg.indexOf('--check') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0, sent = 0, slow = checked ? 8 : 1 /* a program that doesn't answer a second Alt+F4 within a second is ended */, X = 232, Y = 63;
var seed = +arg.filter(function (x) { return /^\d+$/.test(x); })[0] || 5; function rnd(k) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % k; }
var P = {}, files = {}; ['desktop', 'tincan', 'files', 'notice'].forEach(function (a) { P['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); P['apps/bluster.lx'] = 'apps/bluster/main.tlw';
['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); }); files['share/awards.txt'] = fs.existsSync(path.join(__dirname, '../../share/awards.txt')) ? fs.readFileSync(path.join(__dirname, '../../share/awards.txt')) : '';
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 500))); }
var air = new F.Air({ latency: 20 }), wire = W.create(air.cfg('chrome')), you = W.create(air.cfg('firefox')), h = K.machine(P, { files: files, user: new K.Store(131072), wire: wire, limit: 200000, check: checked }), ch = {}, seen = [];
async function pass(ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { h.wait(10); await air.pass(10); } }
function shot(n) { shots++; if (dir) h.shot(path.join(dir, 'fuzz-' + String(shots).padStart(2, '0') + '-' + n + '.png')); }
function disk() { var s = h.user, d = Buffer.alloc(s.sectors * 512); s.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(d, i * 65536); }); return mount(d, s.sectors / 8); }
function slot(n) { for (var i = 0; i < 8; i++) if (wire.name(i) === n) return i; return -1; }
function crashed() { return h.halted || h.output.some(function (l) { return /^crash|HALTED|MEMORY CHECK/.test(l); }); }
async function join() { wire.act(1); await pass(3000); you.take(wire.text()); you.act(3); await pass(3000); wire.take(you.text()); await pass(1500); ['chat', 'files', 'bluster'].forEach(function (n) { if (ch[n] === undefined) ch[n] = you.open(n); }); await pass(300); return wire.state() === 7 && you.state() === 7; }
function text(n) { // words, letters that hide or turn the writing around, broken UTF-8, ends of lines
  var l = [], k; while (l.length < n) { k = rnd(9); if (k < 5) l.push(97 + rnd(26)); else if (k === 5) l.push(32); else if (k === 6) l.push(rnd(32)); else if (k === 7) l.push.apply(l, [0xE2, 0x80, 0xAE]); else l.push(rnd(256)); } return l.slice(0, n);
}
function u32(v) { return [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24]; }
var NAMES = ['../../.settings', '/home/.settings', '.hidden', 'evil.lx', 'a/b/c', '..', '', 'con', 'x'.repeat(300), 'invoice\u202Efdp.exe', 'a\nb', 'letter.txt', '\u0000'];
function say(l) { sent++; return you.send(ch.chat, new Uint8Array(l)); }
function chat() {
  var k = rnd(13), n = rnd(6) ? rnd(60) : rnd(16000);
  if (k === 3) return say([3, rnd(9)].concat(u32(rnd(3) ? rnd(50000) : rnd(2) ? 0x7fffffff : 0xffffffff), Array.from(Buffer.from(NAMES[rnd(NAMES.length)]))));
  if (k === 0) return say(rnd(2) ? [] : [rnd(256)].concat(text(n)));
  if (k === 1 || k === 2) return say([k].concat(text(n)));
  return say([k].concat(rnd(3) ? [rnd(9)] : text(rnd(9))));
}
function piece() { sent++; var k = rnd(4), d = k ? [0, rnd(9)].concat(text(rnd(5) ? rnd(400) : 16000)) : [1, rnd(9)].concat(u32(rnd(1 << 24)).slice(0, rnd(6))); return you.send(ch.files, new Uint8Array(d.slice(0, 16384))); }
function move(at) { sent++; var k = rnd(8), d = k < 3 ? [3, rnd(3) ? at.round : rnd(256)].concat(u32(rnd(3) ? at.next : rnd(100000)), text(rnd(20))) : k === 3 ? [4, at.round].concat(u32(rnd(9) * 60), u32(rnd(1 << 30))) : k === 4 ? [5, rnd(3)] : k === 5 ? [2, rnd(256), rnd(256)].concat(u32(rnd(1 << 30))) : k === 6 ? [6, rnd(256)] : text(rnd(300)); return you.send(ch.bluster, new Uint8Array(d)); }

// Now and then he does it properly, so that what is taken is really written: the whole file and the right check sum, under a name made to harm.
var offer = null, whole = 0; function crc(b) { return require('zlib').crc32(b); }
function honest(quiet) {
  var m, b, i; if (quiet === 1) for (i = 0; i < 9; i++) say([6, i]);      // takes back what he offered in the storm
  if (!offer && quiet > 2 && slot('files') >= 0) { offer = { id: 200 + rnd(50), name: NAMES[rnd(NAMES.length)], data: Buffer.from(text(1 + rnd(40000))) }; offer.till = 60; if (say([3, offer.id].concat(u32(offer.data.length), Array.from(Buffer.from(offer.name)))) <= 0) offer = null; }
  while ((m = you.recv(ch.chat))) {
    if (offer && m[0] === 4 && m[1] === offer.id) { b = offer.data; for (i = 0; i < b.length; i += 16000) you.send(ch.files, new Uint8Array([0, offer.id].concat(Array.from(b.subarray(i, i + 16000))))); you.send(ch.files, new Uint8Array([1, offer.id].concat(u32(crc(b))))); offer.till = 200; }
    if (offer && (m[0] === 5 || m[0] === 10 || m[0] === 11) && m[1] === offer.id) { if (m[0] === 10) { whole++; bodies.push(offer.data); } offer = null; }
  }
  if (offer && --offer.till < 0) { say([6, offer.id]); offer = null; }
}
var bodies = [];
(async function () {
  var i, n, r, f, before, names, total;
  await pass(1500); h.m.give(Buffer.from('mine.txt'), new Uint8Array(Buffer.from('my own file')), 900, 640); await pass(1000); before = Object.keys(disk().files);
  wire.act(1); await pass(100); wire.act(5); you.act(5); h.key('Meta'); await pass(400); h.type('tin can'); await pass(300); h.key('Enter'); await pass(1200); check('Tin Can is open', slot('chat') >= 0);
  check('joined', await join(), [wire.state(), you.state(), wire.why()]);
  // everything at once: he sends, and here somebody clicks everywhere and writes
  for (n = 0; n < (checked ? 60 : 500) && !crashed(); n++) {
    honest(n % 40 - 20); if (n % 40 < 20) { for (i = rnd(12); i > 0; i--) chat(); for (i = rnd(6); i > 0; i--) piece(); if (n % 5 === 0) say([13 + n / 5 % 3].concat(n % 2 ? [] : text(n % 9))); }      // a storm, then a while of quiet, in which whoever sits here goes through the buttons
    else { for (i = 0; i < 6; i++) h.wheel(X + 200, Y + 200, 1200); for (i = 0; i < 3; i++) h.click(X + 262, Y + 500 - (n % 10 * 3 + i) * 15); }
    if (n % 40 < 20) { if (rnd(3) === 0) h.click(X + 262, Y + 60 + rnd(450)); if (rnd(9) === 0) h.click(X + 350, Y + 60 + rnd(450)); if (rnd(6) === 0) h.type('hello\n'); if (rnd(20) === 0) h.key('Escape'); if (rnd(4) === 0) h.wheel(X + 200, Y + 200, rnd(2) ? -300 : 300); }
    if (slot('bluster') >= 0) for (i = rnd(5); i > 0; i--) move({ round: 1, next: 0 });
    while (you.recv(ch.files)) { } while (you.recv(ch.bluster)) { }
    await pass(10 + rnd(60)); if (you.state() !== 7) { seen.push(wire.why()); if (!await join()) { check('joined again', false, [wire.state(), wire.why()]); break; } }
    if (n === 200) shot('middle');
  }
  shot('storm'); check('no crash', !crashed(), h.output.slice(-8)); check('the line held', seen.length === 0, seen);
  // the offers that are left get a proper answer, and a file still arrives whole
  h.key('F4', 4); await pass(slow * 400); h.key('Enter'); await pass(900); if (slot('chat') >= 0) { h.key('F4', 4); await pass(slow * 400); h.key('Enter'); await pass(900); }
  check('Tin Can can be closed', slot('chat') < 0, slot('chat')); shot('closed');
  f = disk(); names = Object.keys(f.files).filter(function (k) { return before.indexOf(k) < 0; }); total = names.reduce(function (s, k) { return s + f.files[k].length; }, 0);
  check('files were really taken', names.filter(function (k) { return /Downloads/.test(k); }).length >= (checked ? 1 : 5), [whole, names.length]);
  check('what was taken whole is there whole', bodies.every(function (d) { return names.some(function (k) { return Buffer.compare(f.files[k], d) === 0; }); }), whole);
  check('written only to Downloads and to settings', names.every(function (k) { return /^\/home\/(Downloads\/[^\/]+|\.settings|\.games\/[a-z]+(\.txt)?)$/.test(k); }), names);
  check('no hidden names, nothing half, nothing to start', names.every(function (k) { return !/Downloads\/\.|\.lx$|[\u0000-\u001f\u202a-\u202e]/i.test(k) && Buffer.byteLength(path.posix.basename(k)) <= 60; }), names);
  check('one\'s own file is as it was', String(f.files['/home/Downloads/mine.txt']) === 'my own file'); check('the disk is in order', f.problems.length === 0, f.problems.slice(0, 4)); check('and not full', total < 8000000, total);

  // the lockstep: a match that he spoils in many ways; each time the game says so or goes on, and can be left
  h.key('Meta'); await pass(400); h.type('tin can'); await pass(300); h.key('Enter'); await pass(1200); var ends = {}, m, at, round;
  for (round = 0; round < (checked ? 4 : 30) && !crashed(); round++) {
    if (wire.state() !== 7 && !await join()) { check('joined for a match', false, [wire.state(), wire.why()]); break; }
    you.close(ch.bluster); await pass(100); ch.bluster = you.open('bluster'); await pass(200); h.click(X + 300, Y + 62); await pass(300); h.click(X + 300, Y + 96); await pass(300); say([8, 0]); await pass(1500);
    if (slot('bluster') < 0) { ends.none = (ends.none || 0) + 1; h.key('Escape'); h.key('Enter'); await pass(500); continue; }
    at = { round: 1, next: 0 }; you.send(ch.bluster, new Uint8Array([1, 1])); await pass(100);
    while ((m = you.recv(ch.bluster))) if (m[0] === 2) { at.round = m[1]; at.next = m[2]; }
    for (n = 0; n < 150 && slot('bluster') >= 0; n++) { // for a while he plays properly, then not
      if (n < round * 4) { you.send(ch.bluster, new Uint8Array([3, at.round].concat(u32(at.next), [rnd(8), rnd(8), rnd(8)]))); at.next += 3; } else if (round % 3 === 0) { you.send(ch.bluster, new Uint8Array([4, at.round].concat(u32(60), u32(12345)))); at.next += 0; if (n > 100) move(at); } else move(at);
      while (you.recv(ch.bluster)) { } await pass(50);
    }
    if (round === 9) shot('match'); ends[slot('bluster') < 0 ? 'ended' : 'went on'] = (ends[slot('bluster') < 0 ? 'ended' : 'went on'] || 0) + 1;
    h.key('F4', 4); await pass(slow * 500); if (slot('bluster') >= 0) { h.key('F4', 4); await pass(slow * 500); }
  }
  check('matches: no crash', !crashed(), h.output.slice(-8)); check('matches: most were ended for breaking the rules', ends.ended > (checked ? 1 : 15) && !(ends.none > 5), ends); check('matches: none stays open', slot('bluster') < 0);
  // afterwards everything still works
  if (wire.state() !== 7) await join(); while (you.recv(ch.chat)) { } h.click(X + 200, Y + 540); h.type('Still there?\n'); await pass(500); r = []; while ((m = you.recv(ch.chat))) r.push(Buffer.from(m).toString()); shot('after');
  check('afterwards: one can write', r.some(function (x) { return x === '\u0002Still there?'; }), r); check('no crash at all', !crashed(), h.output.slice(-8));
  // the page is closed while a file comes in: what there is of it goes the next time
  function part() { return Object.keys(disk().files).filter(function (k) { return /Downloads\/\./.test(k); }); }
  say([3, 99].concat(u32(500000), Array.from(Buffer.from('half.bin')))); await pass(400); for (n = 500, m = null; n > 80 && !m; n -= 14) { h.click(X + 262, Y + n); await pass(100); while ((r = you.recv(ch.chat))) if (r[0] === 4 && r[1] === 99) m = r; }
  you.send(ch.files, new Uint8Array([0, 99].concat(text(16000)))); await pass(6000); check('half a file', part().length === 1, part()); h.m.on = false; wire = W.create(air.cfg('chrome')); h = K.machine(P, { files: files, user: h.user, wire: wire, limit: 200000, check: checked });
  await pass(1500); h.key('Meta'); await pass(400); h.type('tin can'); await pass(300); h.key('Enter'); await pass(1200); check('closed meanwhile: nothing half is left', slot('chat') >= 0 && part().length === 0, part());
  console.log('a stranger on the wire: ' + good + ' of ' + (good + bad) + ' checks passed; ' + sent + ' messages, ' + names.length + ' files, matches ' + JSON.stringify(ends).replace(/["{}]/g, '')); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
