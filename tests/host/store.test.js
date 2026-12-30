'use strict';
// Packages and the list of the Store: the rules are written twice, in tools/store.js for the shelf and in lib/pack.tlw for the machine, and both have to say the
// same about good, wrong, damaged and invented ones. Then everything in store/ is checked, with a compiler, and built twice.   [cases of each kind]
var fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), cp = require('child_process'), S = require('../../tools/store.js'), crc32 = require('../../host/link.js').crc32;
var ROOT = path.join(__dirname, '../..'), N = +process.argv[2] || 1500, good = 0, bad = 0, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-store-')), seed = 7;
function check(what, ok, more) { if (ok) good++; else { bad++; if (bad < 20) console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 600))); } }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 >>> 0; return (seed >>> 8) % n; }
function pick(l) { return l[rnd(l.length)]; }
var cases = [], says = [];
function add(kind, b, say) { b = Buffer.from(b); var h = Buffer.alloc(8); h[0] = kind; h.writeUInt32LE(b.length, 4); cases.push(h, b); says.push([kind, b, say]); }
function ofAbout(b) { var a = S.about(b); if (a.why) return 'no'; if (a.newer) return 'newer ' + a.id + ' ' + a.version; return 'ok ' + [a.id, a.name, a.version, a.group, a.by, a.about, a.needs, a.words || '', a.terminal, Buffer.byteLength(a.draw), Buffer.byteLength(a.text)].join('|'); }
function ofPack(b) { var r = S.open(b); return r.why ? 'no' : 'ok ' + r.about.id + ' ' + r.python + r.files.map(function (f) { return ' ' + f.name + ':' + crc32(f.data); }).join(''); }

// ---- texts ----
var LINES = ['id: ants', 'name: Ants', 'version: 3', 'group: Worlds', 'by: Somebody', 'about: A little world to watch', 'needs: 1.4', 'words: nest colony', 'runs: window', 'draw: box f6c177 1 2 20 18 3', 'draw: disc 2b2140 12 12 9', 'draw: poly FFFFFF 1 1 20 3 12.5 22'], TEXT = 'Ants look for food and find the way home.\n\nPut down crumbs with the mouse.\n';
var GOOD = LINES.join('\n') + '\n\n' + TEXT;
add(1, GOOD); check('the good one is good', /^ok ants\|Ants\|3\|Worlds/.test(ofAbout(Buffer.from(GOOD))), ofAbout(Buffer.from(GOOD)));
[['id: ants', 'id: Ants'], ['id: ants', 'id: a'], ['id: ants', 'id: ants-'], ['id: ants', 'id: player'], ['id: ants', 'id: store'], ['id: ants', 'id: play'], ['id: ants', 'id: ../ants'], ['name: Ants', 'name: ' + 'x'.repeat(25)], ['name: Ants', 'name: ' + 'ä'.repeat(24)], ['name: Ants', 'name: An\u202ets'], ['name: Ants', 'name: \u00a0'],
  ['name: Ants', 'name:  Ants'], ['name: Ants', 'name: Ants '], ['version: 3', 'version: 0'], ['version: 3', 'version: 03'], ['version: 3', 'version: 9999'], ['version: 3', 'version: 10000'], ['version: 3', 'version: -1'], ['group: Worlds', 'group: Worlds|Games'], ['group: Worlds', 'group: '], ['needs: 1.4', 'needs: 9.9'], ['needs: 1.4', 'needs: 1.0'], ['needs: 1.4', 'needs: 1'], ['needs: 1.4', 'needs: 1.4.1'],
  ['runs: window', 'runs: terminal'], ['runs: window', 'runs: often'], ['words: nest colony', 'colour: red'], ['words: nest colony', 'words nest'], ['needs: 1.4', 'needs: 7.0\nwalls: yes'], ['draw: box f6c177 1 2 20 18 3', 'draw: box f6c177 1 2 20 18'], ['draw: box f6c177 1 2 20 18 3', 'draw: box f6c17 1 2 20 18 3'], ['draw: box f6c177 1 2 20 18 3', 'draw: box f6c177 1 2 200 18 3'], ['draw: box f6c177 1 2 20 18 3', 'draw: disc f6c177 -4 28 .5'],
  ['draw: disc 2b2140 12 12 9', 'draw: disc 2b2140 12 12 1.234567'], ['draw: disc 2b2140 12 12 9', 'draw: disc 2b2140 12  12 9'], ['draw: disc 2b2140 12 12 9', 'draw: disc 2b2140 12 12 9 '], ['draw: disc 2b2140 12 12 9', 'draw: disc 2b2140 12 12 -'], ['version: 3', 'version: 3\nversion: 3'], ['name: Ants', 'draw: box f6c177 1 2 20 18 3\nname: Ants'], ['A', '\u0000'], ['Ants look', '\ufeffAnts'], ['\n\nAnts', '\nAnts'], [TEXT, 'short'], [TEXT, 'x'.repeat(1500)], [TEXT, 'x'.repeat(1501)], [TEXT, ''], ['\n', '\r\n'], ['words: nest colony', 'words: ' + 'ab '.repeat(60)]
].forEach(function (r) { add(1, GOOD.replace(r[0], r[1])); });
LINES.forEach(function (l, i) { add(1, LINES.filter(function (x, j) { return j !== i; }).join('\n') + '\n\n' + TEXT); });
function odd() { // a text with some changes in it
  var b = Buffer.from(GOOD), k = 1 + rnd(3), i, a;
  while (k--) { i = rnd(b.length); a = rnd(6); if (a === 0) b[i] = rnd(256); else if (a === 1) b = Buffer.concat([b.subarray(0, i), b.subarray(i + 1 + rnd(9))]); else if (a === 2) b = Buffer.concat([b.subarray(0, i), Buffer.from(pick(['\n', ' ', ': ', '\u200b', '\u2069', 'é', '9', '.', '-', '|', '😀', '\udb40\udc41', '\n\n', 'draw: line 000000 1 2 3 4 5\n'])), b.subarray(i)]); else if (a === 3) b = b.subarray(0, i); else if (a === 4) { b = Buffer.from(b); b[i] = 32 + rnd(95); } else b = Buffer.concat([b.subarray(0, i), Buffer.from(pick(LINES) + '\n'), b.subarray(i)]); if (!b.length) b = Buffer.from('x'); }
  return b;
}
for (var i = 0; i < N; i++) add(1, odd());

// ---- packages ----
var MAIN = 'import "lib/std.tlw";\nfn main(args: []str) -> i32 { println("hello"); return 0; }\n';
function F(o) { return Object.keys(o).map(function (n) { return { name: n, data: Buffer.from(o[n]) }; }); }
var base = { 'about.txt': GOOD, 'main.tlw': MAIN, 'more/help.txt': 'Much help. '.repeat(50), 'picture.png': crypto.createHash('sha512').update('x').digest() }, one = S.zip(F(base));
check('a good package is good', ofPack(one).indexOf('ok ants false about.txt:') === 0, ofPack(one)); add(2, one);
[{ 'main.tlw': MAIN }, { 'about.txt': GOOD }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'main.py': 'print(1)\n' }, { 'about.txt': GOOD, 'main.py': 'print(1)\n' }, { 'about.txt': GOOD, 'main.tlw': '' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'x.lx': 'WCK1' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'X.tlw': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, '../x.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, '/x.txt': 'a' },
  { 'about.txt': GOOD, 'main.tlw': MAIN, 'a/b/x.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'a//x.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, '.x.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'a./x.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'x..txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'a/.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'con.txt': 'a' }, { 'about.txt': GOOD, 'main.tlw': MAIN + '// \u202e' }, { 'about.txt': GOOD, 'main.tlw': MAIN + '\u0007' },
  { 'about.txt': GOOD.replace('1.4', '8.1'), 'main.tlw': '\u0000' }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'picture.png': Buffer.alloc(300001, 1) }, { 'about.txt': GOOD, 'main.tlw': MAIN, 'x.png': Buffer.alloc(4100000) }].forEach(function (o) { add(2, S.zip(F(o))); });
(function () { var many = {}, k; for (k in base) many[k] = base[k]; for (k = 0; k < 60; k++) many['x' + k + '.txt'] = 'x'; add(2, S.zip(F(many))); many['y.txt'] = 'y'; add(2, S.zip(F(many))); })();
add(2, S.zip(F(base).concat(F({ 'main.tlw': MAIN + ' ' })))); add(2, Buffer.concat([one, Buffer.from([0])])); add(2, Buffer.concat([Buffer.from([0]), one])); add(2, Buffer.alloc(0)); add(2, Buffer.alloc(1500001));
(function () { // two readers that would see different things: another name in front of the file than in the directory, something between the files
  var b = Buffer.from(one), k = b.indexOf('main.tlw'), end; b[k] = 'n'.charCodeAt(0); add(2, b); b = Buffer.from(one); k = b.lastIndexOf('main.tlw'); b[k] = 110; add(2, b);
  end = one.length - 22; k = one.readUInt32LE(end + 16); b = Buffer.concat([one.subarray(0, k), Buffer.from('hidden'), one.subarray(k)]); b.writeUInt32LE(k + 6, b.length - 6); add(2, b);
})();
function hurt(b) { b = Buffer.from(b); var k = 1 + rnd(4), i, tail = Math.max(0, b.length - 420); while (k--) { i = rnd(3) ? tail + rnd(b.length - tail) : rnd(b.length); b[i] = rnd(4) ? rnd(256) : pick([0, 255, 127, 128, b[i] ^ 1, b[i] + 1 & 255]); } return rnd(8) ? b : b.subarray(0, rnd(b.length)); }
for (i = 0; i < N; i++) add(2, hurt(one));
for (i = 0; i < N / 5; i++) { var o = {}, k; for (k in base) if (rnd(12)) o[k] = base[k]; if (rnd(3) === 0) o[pick(['a.py', 'b/c.csv', 'main.py', 'x y.txt', 'é.txt', '-.txt', 'a_b.json', 'about.txt'])] = pick(['x', '', '{}', '\u00e9\n', '\u0001']); if (!rnd(4)) o['about.txt'] = odd(); if (Object.keys(o).length) add(2, S.zip(F(o))); }

// ---- lists ----
function listOf(o) { return S.zip(F(o)); }
var SUM = 'ab'.repeat(32), L = { 'list.txt': 'lantern-store 1 2026-12-30\nants 3 1234 ' + SUM + '\nbees 1 99 ' + SUM + '\n', 'ants.txt': GOOD, 'ants.png': 'P', 'bees.txt': GOOD.replace('id: ants', 'id: bees').replace('version: 3', 'version: 1') };
function change(k, f) { var o = Object.assign({}, L); o[k] = f(o[k]); return listOf(o); }
add(3, listOf(L), 'ok 2026-12-30 0 ants:3:1234:1 bees:1:99:0');
add(3, change('list.txt', function (t) { return t + 'ants 3 1234 ' + SUM + '\n'; }), 'ok 2026-12-30 1 ants:3:1234:1 bees:1:99:0'); add(3, change('list.txt', function (t) { return t.replace('1234', '1500001'); }), 'ok 2026-12-30 1 bees:1:99:0'); add(3, change('list.txt', function (t) { return t.replace('ants 3', 'ants 4'); }), 'ok 2026-12-30 1 bees:1:99:0');
add(3, change('list.txt', function (t) { return t.replace(SUM, 'AB' + SUM.slice(2)); }), 'ok 2026-12-30 1 bees:1:99:0'); add(3, change('list.txt', function (t) { return t.replace('ants 3 1234', 'ants 3 1234 7'); }), 'ok 2026-12-30 1 bees:1:99:0'); add(3, change('ants.txt', function () { return GOOD.replace('ants', 'bees'); }), 'ok 2026-12-30 1 bees:1:99:0');
add(3, change('ants.txt', function () { return 'x'; }), 'ok 2026-12-30 1 bees:1:99:0'); add(3, change('ants.txt', function (t) { return t.replace('1.4', '9.0'); }), 'ok 2026-12-30 0 ants:3:1234:1 bees:1:99:0'); add(3, change('list.txt', function (t) { return t.replace('store 1', 'store 2'); }), 'no'); add(3, change('list.txt', function () { return 'hello'; }), 'no'); add(3, one, 'no'); add(3, Buffer.from('<!DOCTYPE html><title>Please log in</title>'), 'no');
add(3, change('list.txt', function (t) { for (var i = 0; i < 500; i++) t += 'x' + i + ' 1 1 ' + SUM + '\n'; return t; }), 'ok 2026-12-30 500 ants:3:1234:1 bees:1:99:0');
for (i = 0; i < N / 3; i++) add(3, hurt(listOf(L)), /^(no$|ok )/);
['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(63), 'x'.repeat(64), 'x'.repeat(119), 'x'.repeat(120), 'x'.repeat(1000)].forEach(function (s) { add(4, s, crypto.createHash('sha256').update(s).digest('hex')); });

fs.writeFileSync(path.join(dir, 'cases'), Buffer.concat(cases));
var r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/tlw.js'), 'run', '--root', dir, 'tests/os/pack_check.tlw', '/cases'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), lines = r.stdout.split('\n'), odds = [0, 0, 0, 0, 0];
check('the machine read all of them', r.status === 0 && lines.length === says.length + 1, [r.status, lines.length, says.length, r.stderr.slice(0, 900)]);
says.forEach(function (c, n) { var want = c[2] !== undefined ? c[2] : c[0] === 1 ? ofAbout(c[1]) : ofPack(c[1]); if (/^ok/.test(lines[n])) odds[c[0]]++; check('case ' + n + ' of kind ' + c[0], want instanceof RegExp ? want.test(lines[n]) : lines[n] === want, [lines[n], String(want), c[0] === 1 ? c[1].toString().slice(0, 700) : c[1].length]); });
// the first ones again where every read past an end is seen
fs.writeFileSync(path.join(dir, 'cases'), Buffer.concat(cases.filter(function (c, n) { var k = says[n >> 1]; return k[0] !== 1 ? (n >> 1) % 7 === 0 && k[1].length < 20000 : (n >> 1) % 5 === 0; })));
r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/tlw.js'), 'run', '--check', '--root', dir, 'tests/os/pack_check.tlw', '/cases'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }); check('with every reach into memory checked', r.status === 0 && !r.stderr, r.stderr.slice(0, 900));
fs.rmSync(dir, { recursive: true });

// ---- the shelf itself ----
var names = S.names(), all = names.length ? S.shelf('2026-12-30') : null; names.forEach(function (n) { var x = S.one(path.join(S.SHELF, n), true); check(n + ' can go on the shelf', !x.why && x.about.id === n && x.picture && S.open(x.data).why === '', x.why); });
if (all) { check('built twice it is the same', JSON.stringify(S.shelf('2026-12-30')) === JSON.stringify(all)); check('list, page, packages and pictures', all.list && all['index.html'] && names.every(function (n) { return Object.keys(all).some(function (f) { return f.indexOf(n + '-') === 0 && /\.pack$/.test(f); }); })); check('the list is not large', all.list.length < 1500000, all.list.length); }
console.log('store: ' + good + ' of ' + (good + bad) + ' checks passed, ' + says.length + ' cases compared (' + odds[1] + ' texts, ' + odds[2] + ' packages and ' + odds[3] + ' lists were good), ' + names.length + ' programs on the shelf'); process.exitCode = bad ? 1 : 0;
