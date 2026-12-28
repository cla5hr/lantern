'use strict';
// Our part of Doom, as far as it can be tested without Doom: how tools/doom.js opens zip files, and the synthesiser for the music.
// The game itself: node tools/doom.js --source FOLDER --wad FILE --check
var fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), D = require('../../tools/doom.js'), cc = require('../../tools/cc.js'), good = 0, bad = 0;
function ok(x, what) { if (x) good++; else { bad++; console.log('FAIL ' + what); } }
function fails(f, word) { try { f(); } catch (e) { return e.message.indexOf(word) >= 0; } return false; }
function zip(files) { // [name, text, stored?, unix mode?]
  var at = 0, parts = [], dir = [];
  files.forEach(function (f) {
    var n = Buffer.from(f[0]), d = Buffer.from(f[1]), p = f[2] ? d : zlib.deflateRawSync(d), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(f[2] ? 0 : 8, 8); h.writeUInt32LE(zlib.crc32(d), 14); h.writeUInt32LE(p.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(f[2] ? 0 : 8, 10); c.writeUInt32LE(zlib.crc32(d), 16); c.writeUInt32LE(p.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(((f[3] || 0x81a4) << 16) >>> 0, 38); c.writeUInt32LE(at, 42);
    parts.push(h, n, p); dir.push(c, n); at += 30 + n.length + p.length;
  });
  var d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat(parts.concat([d, e]));
}
function all() { return true; }
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-doom-')), z = path.join(tmp, 'a.zip');
var long = 'int x; '.repeat(3000), source = [['doomgeneric-master/', ''], ['doomgeneric-master/LICENSE', 'the licence', true], ['doomgeneric-master/doomgeneric/doomgeneric.h', 'h'], ['doomgeneric-master/doomgeneric/a.c', long], ['doomgeneric-master/doomgeneric/doomgeneric_sdl.c', 'x'], ['doomgeneric-master/doomgeneric/i_sdlsound.c', 'x'], ['doomgeneric-master/doomgeneric/run.exe', 'x'], ['doomgeneric-master/doomgeneric/link.c', '/etc', true, 0xa1ff]];
fs.writeFileSync(z, zip(source)); var dir = D.sourceFolder(z, path.join(tmp, 'work'));
ok(fs.readFileSync(path.join(dir, 'a.c'), 'utf8') === long && fs.readFileSync(path.join(dir, '../LICENSE'), 'utf8') === 'the licence', 'the source in a zip file');
ok(!fs.existsSync(path.join(dir, 'run.exe')) && !fs.existsSync(path.join(dir, 'link.c')), 'other files and links are left out');
ok(D.sources(dir).map(function (f) { return path.posix.basename(f); }).join() === 'a.c', 'the files for other systems are left out'); ok(D.sourceFolder(path.dirname(dir), tmp) === dir && D.sourceFolder(dir, tmp) === dir, 'a folder, or the one in it');
fs.writeFileSync(z, zip(source.concat([['x/doomgeneric/../../../doomgeneric/evil.c', 'x']]))); fs.rmSync(path.join(tmp, 'work'), { recursive: true });
ok(fails(function () { D.sourceFolder(z, path.join(tmp, 'work')); }, 'unsafe') && !fs.existsSync(path.join(tmp, 'work')), 'a name that leads out of the folder');
ok(fails(function () { D.unzip(Buffer.from('no zip'), all); }, 'no zip'), 'something else'); var broken = zip([['a', 'some text', true]]); broken[33] ^= 1; ok(fails(function () { D.unzip(broken, all); }, 'damaged'), 'a damaged file');
fs.writeFileSync(z, zip([['f/freedoom2.wad', 'IWAD two'], ['f/freedoom1.wad', 'IWAD one'], ['f/COPYING.txt', 'free'], ['f/readme.html', 'x']])); var g = D.gameData(z);
ok(g.name === 'freedoom1.wad' && g.data.toString() === 'IWAD one' && g.more.map(function (f) { return f.name; }).join() === 'COPYING.txt', 'the data in a zip file'); ok(fails(function () { D.sourceFolder(tmp, tmp); }, 'no doomgeneric.h'), 'a folder without the source');
fs.rmSync(tmp, { recursive: true });
// the music
var b = cc.build(['-I', cc.here(path.join(__dirname, 'music')), cc.here(path.join(__dirname, 'music/music.c'))]), r = b.img ? cc.run(b.img, {}) : { out: b.log };
var want = ['midi: 6 events, 2.00 s', 'a: 880 Hz', 'an octave lower, one halftone up: 466.2 Hz', 'half the volume: -7.7 dB', 'after the end: -110 dB', 'mus: 2 events, 1.50 s', 'a: 880 Hz', 'silent then: 1', 'other: 0 events'], got = r.out.split('\n');
want.forEach(function (w, i) { ok(got[i] === w, 'music: ' + got[i] + ' instead of ' + w); });
console.log('doom: ' + good + ' of ' + (good + bad) + ' as they should be');
process.exitCode = bad ? 1 : 0;
