#!/usr/bin/env node
'use strict';
// Makes Doom for Lantern: doom.lx out of Doom's own source, which is not part of this project, and our folder doom/.
//   node tools/doom.js --source FOLDER [--wad FILE]     the source ("doomgeneric") and the game data; both may be .zip files
//   node tools/doom.js --fetch                          gets both from their official places first
//   ... --to FOLDER   where the result goes (build/doom)
//   ... --check       also plays the demos of the data without a picture; every step must be as in tests/c/doom_demos.json
// See doom/README.md.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
var cc = require('./cc.js'), placeFor = require('./fetch-suites.js').placeFor, ROOT = path.join(__dirname, '..');
var SOURCE = 'https://github.com/ozkl/doomgeneric', DATA = 'https://github.com/freedoom/freedoom', MB = 1 << 20;
// The very versions that were tested: [file, address, at most, what it must be]
var COMMIT = 'e257a09527062bfb986b6e5e0780839b6cbd5b71', PLACES = [
  ['doomgeneric-' + COMMIT.slice(0, 8) + '.zip', 'https://codeload.github.com/ozkl/doomgeneric/zip/' + COMMIT, 40 * MB, function (b) { return b.subarray(-40).toString('latin1') === COMMIT; }],      // GitHub writes the version at the end of the file
  ['freedoom-0.13.0.zip', 'https://github.com/freedoom/freedoom/releases/download/v0.13.0/freedoom-0.13.0.zip', 60 * MB, function (b) { return crypto.createHash('sha256').update(b).digest('hex') === '3f9b264f3e3ce503b4fb7f6bdcb1f419d93c7b546f4df3e874dd878db9688f59'; }]];
var DEFINES = ['-DCMAP256', '-DDOOMGENERIC_RESX=320', '-DDOOMGENERIC_RESY=200'];
var SAME_MEMORY = ['-Dmalloc=same_malloc', '-Dcalloc=same_calloc', '-Drealloc=same_realloc', '-Dfree=same_free'];      // see doom/check.c

// The files of a zip archive that `want` asks for: [{name, data}]. It writes nothing.
function unzip(b, want) {
  var end = b.length - 22, at, n, i, out = [];
  while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('this is no zip file');
  n = b.readUInt16LE(end + 10); at = b.readUInt32LE(end + 16);
  for (i = 0; i < n; i++) {
    if (at + 46 > b.length || b.readUInt32LE(at) !== 0x02014b50) throw new Error('the zip file is damaged');
    var how = b.readUInt16LE(at + 10), crc = b.readUInt32LE(at + 16), packed = b.readUInt32LE(at + 20), size = b.readUInt32LE(at + 24), nameLen = b.readUInt16LE(at + 28);
    var local = b.readUInt32LE(at + 42), name = b.toString('utf8', at + 46, at + 46 + nameLen), link = (b.readUInt32LE(at + 38) >>> 28) === 10;
    at += 46 + nameLen + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
    if (name.slice(-1) === '/' || link || !want(name)) continue;
    if (size > 200 * MB || (how !== 0 && how !== 8)) throw new Error('can\'t unpack ' + JSON.stringify(name));
    if (b.readUInt32LE(local) !== 0x04034b50) throw new Error('the zip file is damaged');
    var from = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(from, from + packed);
    if (how === 8) data = zlib.inflateRawSync(data, { maxOutputLength: size + 1 });
    if (data.length !== size || (zlib.crc32 && zlib.crc32(data) !== crc)) throw new Error('damaged in the zip file: ' + JSON.stringify(name));
    out.push({ name: name, data: data });
  }
  return out;
}
function save(files, dir) { // into a folder that is made new; names that lead out of it stop everything
  var places = files.map(function (f) { var p = placeFor(dir, f.name); if (!p) throw new Error('unsafe name in the archive: ' + JSON.stringify(f.name)); return p; });
  fs.rmSync(dir, { recursive: true, force: true });
  files.forEach(function (f, i) { fs.mkdirSync(path.dirname(places[i]), { recursive: true }); fs.writeFileSync(places[i], f.data, { flag: 'wx' }); });
}
// The folder with doomgeneric.h: the one that was given or doomgeneric/ in it.
function sourceFolder(p, work) {
  if (/\.zip$/i.test(p)) {
    var dir = path.join(work, 'source');
    save(unzip(fs.readFileSync(p), function (n) { return /(^|\/)(doomgeneric\/[^\/]+\.[ch]|LICENSE)$/.test(n); }).map(function (f) { return { name: f.name.slice(f.name.indexOf('/') + 1), data: f.data }; }), dir);
    p = dir;
  }
  var found = [p, path.join(p, 'doomgeneric')].filter(function (d) { return fs.existsSync(path.join(d, 'doomgeneric.h')); })[0];
  if (!found) throw new Error('no doomgeneric.h in ' + p + ' (the source is at ' + SOURCE + ')');
  return found;
}
// {name, data, more: licence and credits that lie beside it}
function gameData(p) {
  if (/\.zip$/i.test(p)) {
    var files = unzip(fs.readFileSync(p), function (n) { return /\.wad$|(^|\/)(COPYING|CREDITS)[^\/]*$/i.test(n); }), wad = files.filter(function (f) { return /freedoom1\.wad$/i.test(f.name); })[0] || files.filter(function (f) { return /\.wad$/i.test(f.name); })[0];
    if (!wad) throw new Error('no .wad in ' + p);
    return { name: path.posix.basename(wad.name).toLowerCase(), data: wad.data, more: files.filter(function (f) { return !/\.wad$/i.test(f.name); }).map(function (f) { return { name: path.posix.basename(f.name), data: f.data }; }) };
  }
  var dir = path.dirname(path.resolve(p));
  return { name: path.basename(p), data: fs.readFileSync(p), more: fs.readdirSync(dir).filter(function (f) { return /^(COPYING|CREDITS)/i.test(f) && fs.statSync(path.join(dir, f)).isFile(); }).map(function (f) { return { name: f, data: fs.readFileSync(path.join(dir, f)) }; }) };
}
// Every .c file but those that are for other systems.
function sources(dir) { return fs.readdirSync(dir).filter(function (f) { return /\.c$/.test(f) && !/^(doomgeneric_|i_sdl|i_allegro)/.test(f); }).sort().map(function (f) { return cc.here(path.join(dir, f)); }); }
function compile(dir, ours, options, out) {
  var list = sources(dir), work = path.join(ROOT, 'build/doom-work/settings');
  if (out) { // the one file that is to see something else than the others, see doom/settings.h
    fs.mkdirSync(work, { recursive: true }); fs.copyFileSync(path.join(dir, 'm_config.c'), path.join(work, 'm_config.c')); fs.copyFileSync(path.join(ROOT, 'doom/settings.h'), path.join(work, 'config.h'));
    list = list.map(function (f) { return /\/m_config\.c$/.test(f) ? cc.here(path.join(work, 'm_config.c')) : f; });
  }
  var b = cc.build(['-w', '-I', cc.here(path.join(ROOT, 'doom')), '-I', cc.here(dir)].concat(DEFINES, options, list, ours.map(function (f) { return cc.here(path.join(ROOT, 'doom', f)); }), out ? ['-o', cc.here(out)] : []));
  if (!b.img) throw new Error('the compiler says\n' + b.log);
  return b;
}
function make(dir, wad, to) {
  fs.mkdirSync(to, { recursive: true });
  var out = path.join(to, 'doom.lx'), b = compile(dir, ['main.c', 'sound.c', 'music.c'], ['-DFEATURE_SOUND'], out), licence = [path.join(dir, 'LICENSE'), path.join(dir, '..', 'LICENSE')].filter(fs.existsSync)[0];
  console.log(out + ': ' + (fs.statSync(out).size / 1024).toFixed(0) + ' KB, compiled in ' + (b.ms / 1000).toFixed(1) + ' s');
  if (licence) fs.copyFileSync(licence, path.join(to, 'LICENSE-doom.txt'));
  fs.writeFileSync(path.join(to, 'SOURCE.txt'), 'doom.lx is Doom for Lantern.\n\nIt is made from the source of Doom, which id Software gave away under the GNU General Public\nLicense, version 2 (LICENSE-doom.txt), in the form "doomgeneric":\n    ' + SOURCE + '\nand from the folder doom/ of Lantern (window, keys, sound). Nothing in the source was changed.\nTo make it again: node tools/doom.js --source FOLDER --wad FILE\n\nIf you give doom.lx to somebody, the licence asks you to give them this source as well, or to\ntell them where they get it.\n\nThe game data (the .wad file) is a work of its own. Freedoom may be passed on freely, see its\nCOPYING file: ' + DATA + '\nThe data of the Doom that is sold may not.\n');
  if (wad) {
    fs.writeFileSync(path.join(to, wad.name), wad.data);
    wad.more.forEach(function (f) { fs.writeFileSync(path.join(to, 'freedoom-' + f.name.replace(/\W*$/, '')), f.data); });
    console.log(path.join(to, wad.name) + ': ' + (wad.data.length / MB).toFixed(1) + ' MB');
  }
  console.log('Drop ' + (wad ? 'these two files' : 'it and a .wad file') + ' onto the Lantern page, open the folder Downloads there and start doom.');
}
// What the demos must give: written once with another compiler (clang), see doom/README.md.
function demos(dir, wadFile) {
  var known = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/c/doom_demos.json'), 'utf8')), sum = crypto.createHash('sha256').update(fs.readFileSync(wadFile)).digest('hex'), k = known[sum], good = 0;
  var img = compile(dir, ['check.c'], SAME_MEMORY).img, work = path.join(ROOT, 'build/doom-check');
  if (!k) console.log('these data are not known here; what the demos give now:');
  (k ? Object.keys(k.demos) : ['demo1', 'demo2', 'demo3']).forEach(function (d) {
    fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
    var r = cc.run(img, { args: ['-iwad', cc.here(wadFile), '-timedemo', d], cwd: cc.here(work), limit: 600000, log: function () { } });
    var l = r.out.split('\n').filter(function (x) { return /^frame \d+00,/.test(x); }), last = l[l.length - 1] || 'nothing', all = crypto.createHash('sha256').update(l.join('\n')).digest('hex').slice(0, 16), same = k && k.demos[d][0] === last && k.demos[d][1] === all;
    if (r.error) last = r.error + '\n    at ' + r.trace.join('\n    at ');
    if (same) good++; console.log(d + ': ' + (same ? 'the same, ' : k ? 'DIFFERENT, ' : '') + l.length + ' looks, ' + last + ' [' + all + '] in ' + (r.ms / 1000).toFixed(1) + ' s');
  });
  fs.rmSync(work, { recursive: true, force: true });
  if (k) { console.log('demos: ' + good + ' of ' + Object.keys(k.demos).length + ' as with the other compiler'); if (good !== Object.keys(k.demos).length) process.exitCode = 1; }
}
async function fetchAll(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (var p of PLACES) {
    var file = path.join(dir, p[0]); if (fs.existsSync(file)) { console.log(file + ' is there already'); continue; }
    console.log('getting ' + p[1]);
    var r = await fetch(p[1], { headers: { 'user-agent': 'doom-fetcher' }, signal: AbortSignal.timeout(600000) }), parts = [], n = 0;
    if (r.status !== 200) throw new Error('HTTP ' + r.status + ' for ' + p[1]);
    for await (var c of r.body) { n += c.length; if (n > p[2]) throw new Error('larger than expected: ' + p[1]); parts.push(c); }
    parts = Buffer.concat(parts); if (!p[3](parts)) throw new Error('that is not the file that was expected: ' + p[1]);
    fs.writeFileSync(file, parts);
  }
  return PLACES.map(function (p) { return path.join(dir, p[0]); });
}
async function main(args) {
  var o = { to: path.join(ROOT, 'build/doom') }, a;
  while (args.length) {
    a = args.shift();
    if (a === '--fetch' || a === '--check') o[a.slice(2)] = true; else if ((a === '--source' || a === '--wad' || a === '--to') && args.length) o[a.slice(2)] = args.shift(); else o.wrong = true;
  }
  if (o.wrong || (!o.source && !o.fetch)) { console.log('usage: node tools/doom.js --source FOLDER --wad FILE [--to FOLDER] [--check]\n       node tools/doom.js --fetch\nThe source of Doom: ' + SOURCE + '\nFree game data: ' + DATA + '\nBoth may be .zip files as they come from there. More in doom/README.md.'); process.exitCode = 2; return; }
  if (o.fetch) { var got = await fetchAll(path.join(ROOT, 'vendor/doom')); o.source = o.source || got[0]; o.wad = o.wad || got[1]; }
  var work = path.join(ROOT, 'build/doom-work'), dir = sourceFolder(o.source, work), wad = o.wad ? gameData(o.wad) : null;
  if (wad && wad.data.toString('latin1', 0, 4) !== 'IWAD') throw new Error(o.wad + ' is no game data: a whole game begins with the letters IWAD');
  make(dir, wad, o.to);
  if (o.check && wad) demos(dir, path.join(o.to, wad.name));
  fs.rmSync(work, { recursive: true, force: true });
}
module.exports = { unzip: unzip, sources: sources, compile: compile, gameData: gameData, sourceFolder: sourceFolder };
if (require.main === module) main(process.argv.slice(2)).catch(function (e) { console.error(e.message); process.exitCode = 1; });
