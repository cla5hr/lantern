'use strict';
// Damaged disks: the kernel must start with any of them, put them in order and keep every file that was not hit
// itself, if need be in /home/Recovered.   node tests/os/fs_damage.test.js [seed] [count]
var host = require('./kernel_host.js'), mount = require('./fs_format.js').mount, checks = 0, bad = 0, B = 4096, SECTORS = 16384;
function check(ok, m) { checks++; if (!ok) { bad++; if (bad < 20) console.log('FAIL ' + m); } return ok; }
function rng(s) { return function (n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor((s >>> 8) / 16777216 * n); }; }
function store(img) { var s = new host.Store(img.length / 512); s.io(true, 0, img, 0, img.length / 512); return s; }
function bytes(s) { var b = Buffer.alloc(s.sectors * 512); s.io(false, 0, b, 0, s.sectors); return b; }
function go(ops, s) { // carries out ops on a disk -> the machine, or null if it did not get to the end
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/fs_driver.tlw' }, { files: { 'share/ops': ops.join('\n') + '\n' }, user: s, limit: 20000 });
  try { h.until(function () { return h.power; }, 60000); } catch (e) { return null; }
  return h.power && !h.halted && !/crash|panic/.test(h.output.join('\n')) ? h : null;
}
function repairs(h) { var l = h.output.filter(function (l) { return /^hearth: the disk was damaged/.test(l); })[0]; return l ? +/(\d+) things/.exec(l)[1] : 0; }
var first = new host.Store(SECTORS), ops = ['M /home/d', 'M /home/d/e', 'M /home/words'], i;
for (i = 0; i < 20; i++) ops.push('W /home/d/f' + i + ' ' + (i + 1) + ' ' + (i * 1777 + 5));
for (i = 0; i < 70; i++) ops.push('W /home/words/n' + i + ' ' + (i + 40) + ' ' + (i * 13 + 9));
for (i = 0; i < 5; i++) ops.push('P /home/big ' + i + ' 1000000 ' + i * 1000000);
ops.push('W /home/d/e/deep 9 50000');
check(go(ops, first), 'the disk is made');
var whole = bytes(first), before = mount(whole, SECTORS / 8), names = Object.keys(before.files), later = ['W /home/new 77 30000', 'M /home/other', 'A /home/other/x 5 100000', 'R /home/other/x', 'W /home/new2 3 900000'];
check(before.problems.length === 0 && names.length === 92, 'it is in order');
// Mounts it, checks that all files but at most `lost` are there and that nothing is wrong any more.
function mend(img, lost, name) {
  var s = store(img), h = go(later, s); if (!check(h, name + ': the system starts and works')) return null;
  var after = mount(bytes(s), s.sectors / 8), have = {}, gone = [];
  check(!after.fresh && after.problems.length === 0, name + ': the disk is in order again: ' + after.problems.slice(0, 3).join(', '));
  Object.keys(after.files).forEach(function (f) { have[after.files[f].toString('latin1')] = true; });
  names.forEach(function (f) { if (!have[before.files[f].toString('latin1')]) gone.push(f); });
  check(gone.length <= lost, name + ': ' + gone.length + ' files are gone (' + gone.slice(0, 4).join(', ') + '), at most ' + lost + ' were hit');
  check((after.files['/home/new'] || '').length === 30000 && (after.files['/home/new2'] || '').length === 900000, name + ': new files work');
  h = go([], s); check(h && repairs(h) === 0, name + ': nothing is left to repair at the next start');
  return after;
}
function hurt(f) { var d = Buffer.from(whole); d.fill(0, 34 * B, 35 * B); f(d); return d; }     // without the journal, which would heal part of it
var rootBlock = whole.readInt32LE(2 * B + 64 + 16);
check(repairs(go([], store(whole))) === 0, 'nothing to repair on a sound disk');
var a = mend(hurt(function (d) { d.fill(0, 0, B); }), 0, 'no header'); check(a && a.files['/home/d/f3'], 'no header: every file in its place');
mend(hurt(function (d) { d.fill(0, B, 2 * B); }), 0, 'an empty free map'); mend(hurt(function (d) { d.fill(255, B, 2 * B); }), 0, 'a full free map');
a = mend(hurt(function (d) { d.fill(0, rootBlock * B, rootBlock * B + B); }), 0, 'no top directory'); check(a && Object.keys(a.dirs).some(function (p) { return /^\/home\/Recovered\/folder /.test(p); }), 'no top directory: the folders are in Recovered');
mend(hurt(function (d) { d.fill(0, 2 * B + 64, 2 * B + 128); }), 0, 'no top inode'); mend(hurt(function (d) { d.fill(0, 3 * B, 3 * B + 512); }), 8, 'a lost sector of inodes');
mend(hurt(function (d) { d.writeInt32LE(0x7FFFFFFF, 2 * B + 64 + 4); }), 0, 'a top directory of 2 GB'); mend(hurt(function (d) { d.writeInt32LE(-64, 2 * B + 64 + 4); }), 0, 'one with less than nothing');
mend(whole.subarray(0, 6000 * 512), 92, 'a disk that became smaller');
var seed = +process.argv[2] || 1, count = +process.argv[3] || 24;
// half-written: some 64 KB pieces are from an older state of the disk, as if the browser had kept only a part of a save
var newer = store(whole), more = ['R /home/d/f3', 'N /home/words /home/d/words', 'W /home/d/f9 5 70000', 'M /home/z', 'R /home/big', 'N /home/d/e /home/z/e'];
for (i = 0; i < 40; i++) more.push('W /home/z/k' + i + ' ' + i + ' ' + i * 700);
check(go(more, newer), 'the newer state is made');
var second = bytes(newer);
for (i = 0; i < count / 3; i++) (function (r) { var d = Buffer.from(second), c; for (c = 0; c < d.length; c += 65536) if (r(c < 5 * 65536 ? 2 : 6) === 0) whole.copy(d, c, c, c + 65536); mend(d, 92, 'mixture ' + (seed + i)); })(rng((seed + i) * 313));
// at random: numbers in inodes and directories, whole sectors, anything anywhere
for (var k = seed; k < seed + count; k++) (function () {
  var r = rng(k * 7717), n = 1 + r(12), lost = n, name = 'damage ' + k;
  function any() { return [0, -1, 1, 67, 68, 2047, 2048, 0x7fffffff, -0x80000000, r(5000), r(1 << 30), 34, 2][r(13)]; }
  mend(hurt(function (d) {
    var kind = k % 5, j;
    if (kind === 0) for (j = 0; j < n; j++) d.writeInt32LE(any(), 2 * B + 64 * r(110) + 4 * r(16));
    else if (kind === 1) { require('crypto').randomFillSync(d, r(68 * 8) * 512, 512); lost = 92; }
    else if (kind === 2) for (j = 0; j < n; j++) d.writeInt32LE(any(), rootBlock * B + 4 * r(80));
    else if (kind === 3) { for (j = 0; j < 30; j++) d.writeInt32LE(any(), (r(3) ? r(68) : 68 + r(1700)) * B + 4 * r(1024)); lost = 92; }
    else { j = r(64); d.fill(0, j * B, (j + 1 + r(3)) * B); lost = 92; }
  }), lost, name);
})();
// the power fails while a disk is put in order: the next start must not find less
(function (r) {
  var img = hurt(function (d) { d.fill(0, rootBlock * B, rootBlock * B + B); d.fill(255, B, 2 * B); for (var j = 0; j < 6; j++) d.writeInt32LE(3 + j, 2 * B + 64 * (30 + j) + 16); }), s = store(img), io = s.io, log = [], j, p, at;
  s.io = function (write, sector, mem, at, n) { if (write) for (var i = 0; i < n; i++) log.push([sector + i, Buffer.from(mem.subarray(at + i * 512, at + i * 512 + 512))]); return io.call(s, write, sector, mem, at, n); };
  check(go([], s) && log.length > 50, 'a disk with several faults is put in order in ' + log.length + ' steps');
  for (j = 0; j < 14; j++) { p = r(log.length + 1); at = Buffer.from(img); log.slice(0, p).forEach(function (w) { w[1].copy(at, w[0] * 512); }); mend(at, 6, 'power cut in the repair after ' + p + ' of ' + log.length); }
})(rng(seed * 77));
console.log('damaged disks: ' + (checks - bad) + ' of ' + checks + ' checks passed');
process.exitCode = bad ? 1 : 0;
