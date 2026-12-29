'use strict';
// The machine around the processor of Burrow, with a kernel of our own (tests/linux/tiny.js): serial line, clock, interrupts, switch, the second line, the
// device tree, sleeping in a file; what it takes for a kernel; and strangers: random values at the devices, damaged files.   node tests/linux/board.test.js [rounds]
var C = require('../../toolchain/compile.js'), run = require('../../host/usermode.js').run, fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), T = require('./tiny.js'), A = require('./model.js').A;
var rounds = +process.argv[2] || 60, base = path.join(__dirname, '../../build/tmp-linux'), n = 0, bad = 0; fs.mkdirSync(base, { recursive: true });
var dir = fs.mkdtempSync(path.join(base, 'board-')), img = C.compile('tests/linux/board.tlw');
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function put(name, data) { fs.writeFileSync(path.join(dir, name), data); return name; }
function ask() { var r = run(img, { args: [].slice.call(arguments).map(String), root: dir, limit: 100000 }); if (r.error) ok(false, arguments[0] + ': ' + r.error + '\n  ' + r.trace.join('\n  ')); return r.out; }
var tiny = T.tiny(); put('tiny', tiny); fs.mkdirSync(path.join(dir, 'home'));
// ---- it talks
var talk = ask('talk', 'tiny'), want = ['hello [Tiny says hello\r\n~ # ] [] 0', 'echo [abc] [] 0', 'early [] [] 0', 'late [.] [] 0', 'second line [-z] [HH] 0', 'prompt [\r\n~ # ] [] 0', 'restart [] [] 2', 'again [Tiny says hello\r\n~ # ] [] 0', 'off [] [] 1', 'after that 0'];
want.forEach(function (w) { ok(talk.indexOf(w) >= 0, JSON.stringify(w) + ' is missing in\n' + talk); });
var idle = +(/sleep: (\d+)/.exec(talk) || [0, 1e9])[1]; ok(idle < 100, 'asleep it does nothing: ' + idle + ' instructions'); ok(/^true false/.test(talk), 'a kernel that is too large is refused');
var where = /tree \[([A-P]{8})\]/.exec(talk); where = where && parseInt(where[1].replace(/./g, function (c) { return (c.charCodeAt(0) - 65).toString(16); }), 16); ok(where === 0x80400000 - 65536, 'the kernel is told where the tree is: ' + where);
ok(ask('plain', 'tiny') === talk, 'all of this is the same without the translator');
// ---- the device tree, read by its specification
ask('tree', 'tiny', 'tree.bin');
(function () {
  var b = fs.readFileSync(path.join(dir, 'tree.bin')), w = function (i) { return b.readUInt32BE(i); }, at = w(8), strings = w(12), path_ = [], all = {}, end = at + w(36), handles = {};
  ok(w(0) === 0xd00dfeed && w(4) <= 65536 && w(20) === 17 && w(24) === 16 && at % 4 === 0 && w(16) === 40 && w(40) === 0 && w(44) === 0 && w(4) === strings + w(32) && end === strings, 'the head of the tree');
  function name(i) { var e = b.indexOf(0, i); return b.toString('latin1', i, e); }
  for (;;) {
    var t = w(at); at += 4;
    if (t === 1) { var s = name(at); path_.push(s); all[path_.join('/') || '/'] = {}; at += (s.length + 4) & ~3; }
    else if (t === 2) path_.pop(); else if (t === 3) { var len = w(at), key = name(strings + w(at + 4)); all[path_.join('/') || '/'][key] = b.subarray(at + 8, at + 8 + len); at += 8 + ((len + 3) & ~3); } else break;
    if (at > end) { t = 0; break; }
  }
  ok(t === 9 && at === end && !path_.length, 'it ends where it should');
  function cells(p, k) { var v = (all[p] || {})[k], r = []; for (var i = 0; v && i < v.length; i += 4) r.push(v.readUInt32BE(i)); return r.join(); }
  ok(all['/chosen'] && all['/chosen'].bootargs.toString() === 'some words for the kernel\0', 'the words for the kernel'); ok(cells('/memory@80000000', 'reg') === [0, 0x80000000, 0, 0x400000 - 65536].join(), 'the memory: ' + cells('/memory@80000000', 'reg'));
  Object.keys(all).forEach(function (p) { var h = cells(p, 'phandle'); if (h) { ok(!handles[h], 'two with the number ' + h); handles[h] = p; } var m = /@([0-9a-f]+)$/.exec(p); if (m && p !== '/cpus/cpu@0') ok(+cells(p, 'reg').split(',')[1] === parseInt(m[1], 16), p + ' has its address in its name'); });
  Object.keys(all).forEach(function (p) { ['interrupt-parent', 'regmap'].forEach(function (k) { if (all[p][k]) ok(handles[cells(p, k)], p + ' ' + k + ' leads somewhere'); }); });
  ok(cells('/cpus/cpu@0', 'reg') === '0' && all['/cpus/cpu@0']['riscv,isa'].toString() === 'rv32ima\0' && cells('/cpus', 'timebase-frequency') === '1000000', 'the processor');
})();
// ---- asleep in a file
var nap = ask('nap', 'tiny', rounds); ['saved 0', 'woken true 77 true 40x12 2 11 1', 'glass true', 'goes on true true [xy.', 'another size of memory false', 'damaged true'].forEach(function (w) { ok(nap.indexOf(w) >= 0, JSON.stringify(w) + ' is missing in\n' + nap); });
// ---- a stranger at the devices: for every word of the list one access, at one of the places where something is, of any size
var noise = T.asm(0x80000000, function (o) {
  o.la(5, 'trap'); o(A.csr(1, 0, 0x305, 5)); o(A.li(5, 0x888)); o([A.csr(1, 0, 0x304, 5), A.csr(6, 0, 0x300, 8)]); o(A.li(8, 0x80010000)); o(A.li(9, 0x80040000)); o.la(18, 'places');
  o.at('next'); o([A.load(2, 10, 8, 0), A.load(2, 11, 8, 4), A.addi(8, 8, 8), A.imm(7, 12, 10, 60), A.op(0, 0, 12, 12, 18), A.load(2, 12, 12, 0), A.imm(5, 13, 10, 20), A.op(0, 0, 12, 12, 13), A.imm(5, 13, 10, 6), A.imm(7, 13, 13, 7), A.imm(1, 13, 13, 3), A.auipc(14, 0), A.op(0, 0, 14, 14, 13), A.jalr(0, 14, 12)]);
  [A.store(2, 11, 12, 0), A.store(1, 11, 12, 0), A.store(0, 11, 12, 0), A.load(2, 11, 12, 0), A.load(1, 11, 12, 0), A.load(4, 11, 12, 0), A.amo(1, 11, 12, 11), A.csr(1, 11, 0x139, 11)].forEach(function (x) { o(x); o.j(0, 'on'); });
  o.at('on'); o.b(6, 8, 9, 'next'); o.at('stay'); o(A.wfi); o.j(0, 'stay'); o.at('trap'); o(A.csr(2, 31, 0x342, 0)); o.b(4, 31, 0, 'back'); o([A.csr(2, 31, 0x341, 0), A.addi(31, 31, 4), A.csr(1, 0, 0x341, 31)]); o.at('back'); o(A.csr(1, 0, 0x304, 0)); o(A.mret);
  o.at('places'); o([0x10000000, 0x100000f8, 0x0c000000, 0x0c002000, 0x0c200000, 0x0c3ff800, 0x11004000, 0x1100b800, 0x11000000, 0x11100000, 0x803ff800, 0x80400000, 0x7ffff800, 0xfffff000, 0, 0x140]);
});
ok(noise.length < 65536 && ask('noise', put('noise', noise), rounds).indexOf('lived') >= 0, 'random accesses to the devices');
// ---- check sums, and what is a kernel
var some = crypto.randomBytes(9000); ask('sum', put('some', some)).trim().split('\n').forEach(function (l) { var p = l.split(' '); if (crypto.createHash('sha256').update(some.subarray(0, +p[0])).digest('hex') !== p[1]) ok(false, 'the sum of ' + p[0] + ' bytes'); }); n++;
function zip(files) { // [name, data, how it is packed]
  var out = [], dirs = [], at = 0;
  files.forEach(function (f) { var name = Buffer.from(f[0]), d = f[2] ? zlib.deflateRawSync(f[1]) : f[1], h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(f[2] || 0, 8); h.writeUInt32LE(zlib.crc32(f[1]) >>> 0, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(f[1].length, 22); h.writeUInt16LE(name.length, 26);
    c.writeUInt32LE(0x02014b50, 0); h.copy(c, 10, 8, 30); c.writeUInt32LE(at, 42); out.push(h, name, d); dirs.push(c, name); at += 30 + name.length + d.length; });
  var e = Buffer.alloc(22), dd = Buffer.concat(dirs); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(dd.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat(out.concat(dd, e));
}
if (zlib.crc32) {
  var good = zip([['read me', Buffer.alloc(70000, 'x'), 8], ['Image', tiny, 8]]), hurt = Buffer.from(good); hurt[good.length - 400] ^= 4;
  var list = [['tiny', tiny, 1], ['packed.zip', good, 1], ['stored.zip', zip([['a/b/Image', tiny, 0]]), 1], ['none.zip', zip([['x', some, 8], ['y', Buffer.alloc(70000), 8]]), 0], ['short.zip', good.subarray(0, good.length - 30), 0], ['text', Buffer.alloc(80000, 'text'), 0], ['short', tiny.subarray(0, 60000), 0], ['empty', Buffer.alloc(0), 0]];
  var said = ask.apply(null, ['kernel'].concat(list.map(function (l) { return put(l[0], l[1]); }), ['nothing', 'home']));
  list.forEach(function (l) { ok(said.indexOf(l[0] + ' ' + (l[2] ? tiny.length + ' 2' : '0 -1') + '\n') >= 0, l[0] + ' in\n' + said); });
  for (var i = 0, names = []; i < rounds; i++) { var b = Buffer.from(good); for (var j = 0; j < 4; j++) b[Math.random() < 0.5 ? b.length - 1 - (Math.random() * 180 | 0) : Math.random() * b.length | 0] = Math.random() * 256; names.push(put('hurt' + i, b)); }
  ok(ask.apply(null, ['kernel'].concat(names)).trim().split('\n').length === rounds, 'damaged archives');
}
fs.rmSync(dir, { recursive: true, force: true });
console.log('burrow\'s machine: ' + (n - bad) + ' of ' + n + ' checks passed'); process.exit(bad ? 1 : 0);
