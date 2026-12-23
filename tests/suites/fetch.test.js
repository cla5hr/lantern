'use strict';
// Checks the archive reader and the path rules of tools/fetch-suites.js, offline, on archives made here.
var fs = require('fs'), os = require('os'), path = require('path'), f = require('../../tools/fetch-suites.js'), n = 0, bad = 0;
function ok(what, v) { n++; if (!v) { bad++; console.log('wrong: ' + what); } }
function entry(name, kind, data) { data = Buffer.from(data || ''); var h = Buffer.alloc(512); h.write(name.slice(0, 100), 0); h.write('0000644\0', 100); h.write(data.length.toString(8).padStart(11, '0') + '\0', 124); h.write('        ', 148); h.write(kind, 156); h.write('ustar\x0000', 257); var s = 0; h.forEach(function (b) { s += b; }); h.write(s.toString(8).padStart(6, '0') + '\0 ', 148); return Buffer.concat([h, data, Buffer.alloc((512 - data.length % 512) % 512)]); }
function pax(k, v) { var body = ' ' + k + '=' + v + '\n', len = body.length; while (String(len).length + body.length !== len) len = String(len).length + body.length; return len + body; }
function fails(fn) { try { fn(); return false; } catch (e) { return true; } }
var end = Buffer.alloc(1024), longName = 'r/' + 'deep/'.repeat(30) + 'x.js';
var t = f.readTar(Buffer.concat([entry('g', 'g', pax('comment', 'abc123')), entry('r/', '5'), entry('r/a.txt', '0', 'hello'), entry('x', 'x', pax('path', longName)), entry('short', '0', 'long'), entry('r/link', '2'), entry('r/hard', '1'), entry('r/empty', '0'), end]));
ok('version', t.commit === 'abc123'); ok('files', t.files.map(function (e) { return e.name; }).join() === 'r/a.txt,' + longName + ',r/empty');
ok('contents', t.files[0].data.toString() === 'hello' && t.files[1].data.toString() === 'long'); ok('links skipped', t.skipped.join() === 'r/link,r/hard');
var broken = Buffer.concat([entry('a', '0', 'x'), end]); broken[3] ^= 1; ok('damage noticed', fails(function () { f.readTar(broken); }));
ok('cut archive noticed', fails(function () { f.readTar(entry('a', '0', 'x'.repeat(2000)).subarray(0, 1024)); }));
var base = fs.mkdtempSync(path.join(os.tmpdir(), 'suites-')), dest = path.join(base, 'one');
['../x', 'a/../../x', '/etc/x', 'C:/x', 'C:x', 'a\\..\\x', 'a//b', '', 'a/.', 'nul', 'a/CON.txt', 'x.', 'x ', 'a:stream', 'a\0b'].forEach(function (p) { ok('refuses ' + JSON.stringify(p), f.placeFor(dest, p) === null); });
['a', 'a/b.js', 'a/..b', '.github/x', 'console.js', 'S15.1_A1 T1.js'].forEach(function (p) { ok('accepts ' + p, f.placeFor(dest, p) === path.join(dest, p)); });
ok('one bad name stops all', fails(function () { f.unpack({ files: [{ name: 'good', data: end }, { name: '../evil', data: end }] }, dest); }) && fs.readdirSync(base).length === 0);
var r = f.unpack({ files: t.files.slice(0, 2) }, dest); ok('written', r.files === 2 && r.bytes === 9 && fs.readFileSync(path.join(dest, longName), 'utf8') === 'long');
ok('existing folder left alone', fails(function () { f.unpack({ files: [] }, dest); }) && fs.existsSync(path.join(dest, 'r/a.txt')));
fs.rmSync(base, { recursive: true });
console.log((n - bad) + ' of ' + n + ' checks of the suite downloader passed'); process.exit(bad ? 1 : 0);
