#!/usr/bin/env node
'use strict';
// The shelf of the Store: checks what lies in store/ (a folder for each program, see store/README.md), and makes packages and the list of it.
//   node tools/store.js check [NAME or FOLDER …]      looks for everything that would be refused, and compiles; without a name: all of them
//   node tools/store.js pack FOLDER [FILE.pack]       one package, to try it or to give it to somebody
//   node tools/store.js build [--out build/store]     list, packages and a page for people, as tools/site.js puts them beside the page
// The rules are those of lib/pack.tlw, written a second time; tests/host/store.test.js compares the two. spec/os.md, section 10.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), cp = require('child_process'), crc32 = require('../host/link.js').crc32;
var ROOT = path.join(__dirname, '..'), SHELF = path.join(ROOT, 'store');
var LANTERN = +/const LANTERN = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'lib/pack.tlw'), 'utf8'))[1];
var MOST = 1500000, OPEN = 4000000, FILES = 64, PICTURE = 300000, GROUPS = ['Everyday', 'Learning', 'Music', 'Games', 'Worlds'], ENDS = 'tlw py txt md json csv png glow tune'.split(' '), TEXTS = 'tlw py txt md json csv'.split(' ');
var KEYS = ['', 'id', 'name', 'version', 'group', 'by', 'about', 'needs', 'words', 'runs', 'draw'], NEEDED = KEYS.slice(1, 8), RESERVED = ['player', 'awards', 'store', 'lantern', 'home', 'system'];

// ---- what about.txt says ----
var HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u2000-\u200f\u2028-\u202f\u205f-\u206f\u2800\u3000\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]|[\udb40-\udbff][\udc00-\udfff]/;
var ODD = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\ufffd]/;
function text(b) { try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b); } catch (e) { return null; } }
function letters(s) { return Array.from(s).length; }
function plain(s, least, most) { return Buffer.byteLength(s) <= most * 3 && letters(s) >= least && letters(s) <= most && !HIDDEN.test(s) && !/^ | $/.test(s); }
function idOk(s) { return /^[a-z][a-z0-9-]{0,18}[a-z0-9]$/.test(s) && RESERVED.indexOf(s) < 0; }
function count(s, most) { return /^[1-9]\d{0,5}$/.test(s) && +s <= most ? +s : 0; }
function draws(v) {
  var m = /^(box|disc|line|poly) [0-9a-fA-F]{6} (.+)$/.exec(v), n; if (!m || v.length > 200) return false;
  n = m[2].split(' '); if (n.length > 16 || !n.every(function (x) { return /^-?(\d*\.\d*|\d+)$/.test(x) && /\d/.test(x) && x.replace(/\D/g, '').length <= 6 && +x >= -4 && +x <= 28; })) return false;
  return m[1] === 'disc' ? n.length === 3 : m[1] === 'poly' ? n.length >= 6 && n.length % 2 === 0 : n.length === 5;
}
// bytes -> {why: '' or what is wrong, newer, id, name, …}
function about(b) {
  var a = { why: '', newer: false, terminal: false, draw: '' }, t = text(b), i = 0, j, l, c, k, n, v, ok, had = {}, last = 0, ends = false, why = '', m;
  function no(s) { a.why = s; return a; }
  if (b.length > 8000) return no('about.txt is too long'); if (t === null || ODD.test(t)) return no('about.txt has characters in it that can\'t be read');
  while (i < t.length) {
    j = t.indexOf('\n', i); if (j < 0) j = t.length; l = t.slice(i, j); i = Math.min(j + 1, t.length); if (!l) { ends = true; break; }
    c = l.indexOf(': '); if (c <= 0) return no('about.txt: "' + l.slice(0, 40) + '" has no "key: " in front, or the empty line before the description is missing');
    k = l.slice(0, c); v = l.slice(c + 2); n = KEYS.indexOf(k); ok = true; if (n < 1) { why = why || 'about.txt: nobody knows "' + k + '"'; continue; }
    if (n === 1) ok = idOk(a.id = v); else if (n === 2) ok = plain(a.name = v, 1, 24); else if (n === 3) ok = (a.version = count(v, 9999)) > 0; else if (n === 4) ok = GROUPS.indexOf(a.group = v) >= 0; else if (n === 5) ok = plain(a.by = v, 1, 40); else if (n === 6) ok = plain(a.about = v, 4, 90);
    else if (n === 7) { m = /^([1-9]\d?)\.(0|[1-9]\d?)$/.exec(v); ok = !!m; a.needs = m ? +m[1] * 100 + +m[2] : 0; if (a.needs > LANTERN) a.newer = true; }
    else if (n === 8) ok = plain(a.words = v, 1, 120); else if (n === 9) { a.terminal = v === 'terminal'; ok = a.terminal || v === 'window'; }
    else { ok = (!a.draw || last === 10) && draws(v); a.draw += (a.draw ? '\n' : '') + l; if (Buffer.byteLength(a.draw) > 4000) ok = false; }
    if (n !== 10 && had[n]) return no('about.txt says "' + k + '" twice'); had[n] = true; last = n; if (!ok) why = why || 'about.txt: "' + k + ': ' + v.slice(0, 60) + '" can\'t be used';
  }
  a.text = t.slice(i).replace(/^[ \n\t]+|[ \n\t]+$/g, '');
  if (a.newer && idOk(a.id || '') && plain(a.name || '', 1, 24) && a.version > 0) return a;
  a.newer = false; if (why) return no(why);
  for (k = 0; k < NEEDED.length; k++) if (!had[k + 1]) return no('about.txt has no line "' + NEEDED[k] + ': …"');
  if (!ends || Buffer.byteLength(a.text) < 20 || Buffer.byteLength(a.text) > 1500) return no('about.txt: the description after the empty line has to have 20 to 1500 letters');
  return a;
}

// ---- archives with nothing between their files ----
function zip(files) { // [{name, data}] -> bytes, the same for the same files
  var parts = [], dir = [], at = 0;
  files.forEach(function (f) {
    var d = Buffer.from(f.data), z = d.length > 20 ? zlib.deflateRawSync(d, { level: 9 }) : d, packed = z.length < d.length, body = packed ? z : d, h = Buffer.alloc(26), n = Buffer.from(f.name), o = Buffer.alloc(4), a;
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x0800, 2); h.writeUInt16LE(packed ? 8 : 0, 4); h.writeUInt16LE(0x21, 8); h.writeUInt32LE(crc32(d), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(d.length, 18); h.writeUInt16LE(n.length, 22);
    a = Buffer.concat([Buffer.from([0x50, 0x4B, 3, 4]), h, n, body]); o.writeUInt32LE(at, 0);
    dir.push(Buffer.from([0x50, 0x4B, 1, 2, 20, 0]), h, Buffer.alloc(10), o, n); parts.push(a); at += a.length;
  });
  var all = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054B50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(all.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat(parts.concat([all, e]));
}
function nameOk(n) { return n.length >= 3 && n.length <= 48 && /^[a-z0-9_-][a-z0-9_-]*(\.[a-z0-9_-]+)*(\/[a-z0-9_-]+(\.[a-z0-9_-]+)*)?$/.test(n); }
function unzip(d, ends, most) { // -> {why, files}
  var end = d.length - 22, n, dir, at = 0, i, k, nl, way, packed, size, name, body, total = 0, files = [], data, bad = { why: 'it is damaged, or no package', files: [] };
  if (end < 30 || d.readUInt32LE(end) !== 0x06054B50 || d.readUInt16LE(end + 20) || d.readUInt32LE(end + 4)) return bad;
  n = d.readUInt16LE(end + 10); dir = d.readInt32LE(end + 16); if (!n || n !== d.readUInt16LE(end + 8) || dir < 30 || dir > end || d.readInt32LE(end + 12) !== end - dir) return bad;
  for (i = dir, k = 0; k < n; k++) {
    if (i > end - 46 || d.readUInt32LE(i) !== 0x02014B50) return bad;
    nl = d.readUInt16LE(i + 28); way = d.readUInt16LE(i + 10); packed = d.readInt32LE(i + 20); size = d.readInt32LE(i + 24);
    if (nl > 48 || i + 46 + nl > end || d.readUInt16LE(i + 30) || d.readUInt16LE(i + 32) || d.readInt32LE(i + 42) !== at || way !== 0 && way !== 8 || d.readUInt16LE(i + 8) & 1) return bad;
    if (packed < 0 || size < 0 || at > dir - 30 - nl || packed > dir - 30 - nl - at || !way && packed !== size || d.readUInt32LE(at) !== 0x04034B50 || d.readUInt16LE(at + 28) || d.compare(d, i + 6, i + 30, at + 4, at + 28)) return bad;
    name = d.toString('latin1', i + 46, i + 46 + nl); body = at + 30 + nl; if (d.toString('latin1', at + 30, body) !== name) return bad;
    if (!nameOk(name) || ends.indexOf(name.slice(name.lastIndexOf('.') + 1)) < 0) return { why: '"' + name + '" doesn\'t belong into a package', files: [] };
    if (size > most - total) return { why: 'it is too large', files: [] }; total += size;
    try { data = way ? zlib.inflateRawSync(d.subarray(body, body + packed), { maxOutputLength: size + 1 }) : d.subarray(body, body + packed); } catch (e) { return bad; }
    if (data.length !== size || crc32(data) !== d.readUInt32LE(i + 16) || files.some(function (f) { return f.name === name; })) return bad;
    files.push({ name: name, data: data }); at = body + packed; i += 46 + nl;
  }
  return at !== dir || i !== end ? bad : { why: '', files: files };
}
// The files of a package -> {why, about, python, files}
function look(files) {
  var by = {}, r = { why: '', files: files }, a, i, e; files.forEach(function (f) { by[f.name] = f.data; });
  function no(s) { r.why = s; return r; }
  if (files.length > FILES) return no('there are more than ' + FILES + ' files');
  if (!by['about.txt'] || !by['about.txt'].length) return no('about.txt is missing'); a = r.about = about(by['about.txt']); if (a.why) return no(a.why); r.python = !!(by['main.py'] || []).length; if (a.newer) return r;
  if (!(by['main.tlw'] || []).length === !(by['main.py'] || []).length) return no('there has to be one main.tlw or one main.py');
  for (i = 0; i < files.length; i++) { e = files[i].name.slice(files[i].name.lastIndexOf('.') + 1); if (!files[i].data.length) return no(files[i].name + ' is empty'); if (TEXTS.indexOf(e) >= 0) { e = text(files[i].data); if (e === null || ODD.test(e)) return no(files[i].name + ' has characters that can\'t be read, or that show it in another order than it has'); } }
  if (by['picture.png'] && by['picture.png'].length > PICTURE) return no('picture.png has more than ' + PICTURE + ' bytes');
  return r;
}
function open(d) { var z; if (d.length > MOST) return { why: 'it is too large for a package' }; z = unzip(d, ENDS, OPEN); return z.why ? z : look(z.files); }

// ---- folders ----
var ASIDE = /^(README\.md|test\.js|\..*|.*\.(events|json5))$/;                    // what may lie beside the program and stays here
function read(dir) { // the files of a folder as they go into a package; texts with the line ends of Lantern
  var out = [];
  (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) {
    var p = path.join(d, e.name), b; if (!pre && ASIDE.test(e.name)) return; if (e.isDirectory()) { walk(p, pre + e.name + '/'); return; }
    b = fs.readFileSync(p); if (/\.(tlw|py|txt|md|json|csv)$/.test(e.name)) b = Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1'); out.push({ name: pre + e.name, data: b });
  }); })(dir, '');
  function rank(n) { return n === 'about.txt' ? 0 : /^main\./.test(n) ? 1 : n === 'picture.png' ? 3 : 2; }
  return out.sort(function (a, b) { return rank(a.name) - rank(b.name) || (a.name < b.name ? -1 : 1); });
}
function names() { return fs.existsSync(SHELF) ? fs.readdirSync(SHELF, { withFileTypes: true }).filter(function (e) { return e.isDirectory() && e.name[0] !== '.'; }).map(function (e) { return e.name; }).sort() : []; }
// -> {why, about, data, sum, picture}. compiled: also whether it compiles, which takes a second
function one(dir, compiled) {
  var files = read(dir), bad = files.filter(function (f) { return !nameOk(f.name) || ENDS.indexOf(f.name.slice(f.name.lastIndexOf('.') + 1)) < 0; })[0], r, p, w, h, c;
  if (bad) return { why: '"' + bad.name + '" doesn\'t belong into a package: small letters, digits, - and _, and one of ' + ENDS.join(' ') }; r = look(files); if (r.why) return r;
  if (r.about.newer) return { why: 'it needs Lantern ' + (r.about.needs / 100 | 0) + '.' + r.about.needs % 100 + ', and this one is older', about: r.about };
  p = files.filter(function (f) { return f.name === 'picture.png'; })[0]; r.picture = p ? p.data : null;
  if (p) { if (p.data.toString('latin1', 1, 4) !== 'PNG') return { why: 'picture.png is no PNG', about: r.about }; w = p.data.readUInt32BE(16); h = p.data.readUInt32BE(20); if (w < 160 || h < 100 || w > 800 || h > 600 || p.data[28]) return { why: 'picture.png has to be 160 × 100 to 800 × 600 dots, not interlaced; it is ' + w + ' × ' + h, about: r.about }; }
  if (compiled && !r.python) try { files.forEach(function (f) { var m = /\.tlw$/.test(f.name) && /^\s*import\s+"(store\/[^"]*)"/m.exec(f.data.toString('latin1')); if (m) throw new Error('import "' + m[1] + '": on a Lantern there is no store/; a file of the program is named from its own folder, as "' + m[1].split('/').pop() + '"'); }); c = require('../toolchain/compile.js').compile(path.relative(ROOT, path.join(dir, 'main.tlw')).replace(/\\/g, '/'), {}); c.files.forEach(function (f) { if (/^(os|apps|bin|moth|flit|tests)\//.test(f)) throw new Error('it imports ' + f + ', which is not among the libraries on every Lantern'); }); } catch (e) { return { why: 'it does not compile:\n' + e.message, about: r.about }; }
  if (compiled && r.python) { c = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/tlw.js'), 'run', '--root', dir, path.join(ROOT, 'bin/python.tlw'), '-c', 'compile(open("/main.py").read(), "main.py", "exec")'], { cwd: ROOT, encoding: 'utf8' }); if (c.status) return { why: 'it is no good Python:\n' + (c.stderr + c.stdout).slice(0, 1500), about: r.about }; }
  r.data = zip(files); if (r.data.length > MOST) return { why: 'it is too large: ' + r.data.length + ' bytes, ' + MOST + ' are the most', about: r.about };
  r.why = open(r.data).why; r.sum = crypto.createHash('sha256').update(r.data).digest('hex'); return r;
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// All that lies on the shelf -> {file name: bytes}: "list", ID-VERSION.pack, and index.html with the pictures for people without the Store
function shelf(day, dirs) {
  var out = {}, lines = ['lantern-store 1 ' + day], files = [], cards = '';
  (dirs || names().map(function (n) { return path.join(SHELF, n); })).forEach(function (dir) {
    var r = one(dir, false), a = r.about, f; if (r.why) throw new Error(path.basename(dir) + ': ' + r.why); if (a.id !== path.basename(dir)) throw new Error(path.basename(dir) + ': its id is "' + a.id + '", and has to be the name of the folder');
    f = a.id + '-' + a.version + '.pack'; out[f] = r.data; lines.push(a.id + ' ' + a.version + ' ' + r.data.length + ' ' + r.sum);
    files.push({ name: a.id + '.txt', data: r.files[0].data }); if (r.picture) { files.push({ name: a.id + '.png', data: r.picture }); out[a.id + '.png'] = r.picture; }
    cards += '<li>' + (r.picture ? '<img src="' + a.id + '.png" alt="" loading="lazy">' : '') + '<h2>' + esc(a.name) + '</h2><p>' + esc(a.about) + '</p><a href="' + f + '" download>' + f + '</a> <small>' + Math.ceil(r.data.length / 1024) + ' KB, by ' + esc(a.by) + '</small></li>\n';
  });
  out.list = zip([{ name: 'list.txt', data: Buffer.from(lines.join('\n') + '\n') }].concat(files));
  out['index.html'] = Buffer.from('<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lantern: programs for the Store</title>\n<style>body{margin:0 auto;max-width:960px;padding:24px;background:#fbf7ef;color:#2b2420;font:16px/1.5 system-ui,sans-serif}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:20px}li{background:#fff;border:1px solid #d8cfc2;border-radius:12px;padding:14px}img{width:100%;border-radius:6px}h2{margin:8px 0 0;font-size:18px}p{margin:4px 0 8px}a{color:#b05c1f}@media(prefers-color-scheme:dark){body{background:#262138;color:#f2edf8}li{background:#1d192c;border-color:#463b6e}a{color:#f0a860}}</style></head>\n<body><h1>Programs for Lantern</h1>\n<p>The program “Store” in <a href="../">Lantern</a> gets these by itself. This page is for a Lantern that was opened as a file: save a package, drop it onto Lantern, and open it there.</p>\n<ul>\n' + cards + '</ul></body></html>\n');
  return out;
}
module.exports = { LANTERN: LANTERN, about: about, zip: zip, unzip: unzip, open: open, one: one, shelf: shelf, names: names, SHELF: SHELF, ENDS: ENDS, nameOk: nameOk };
if (require.main === module) (function () {
  var argv = process.argv.slice(2), what = argv.shift(), bad = 0, out, r;
  function dirOf(n) { return fs.existsSync(path.join(SHELF, n, 'about.txt')) ? path.join(SHELF, n) : path.resolve(n); }
  if (what === 'check') {
    (argv.length ? argv.map(dirOf) : names().map(dirOf)).forEach(function (d) {
      var r = fs.existsSync(d) ? one(d, true) : { why: 'there is no such folder' }; if (!r.why && r.about.id !== path.basename(d)) r.why = 'its id is "' + r.about.id + '", and has to be the name of the folder'; if (!r.why && !r.picture) r.why = 'picture.png is missing: the Store shows one of every program'; if (r.why) bad++;
      console.log((r.why ? 'NO   ' : 'ok   ') + path.basename(d) + (r.why ? ': ' + r.why : ', "' + r.about.name + '" version ' + r.about.version + ', ' + r.data.length + ' bytes'));
    });
    process.exit(bad ? 1 : 0);
  } else if (what === 'pack' && argv[0]) {
    r = one(dirOf(argv[0]), true); if (r.why) { console.error(r.why); process.exit(1); } out = argv[1] || r.about.id + '.pack'; fs.writeFileSync(out, r.data); console.log(out + ', ' + r.data.length + ' bytes, sha256 ' + r.sum);
  } else if (what === 'build') {
    out = path.resolve(argv[0] === '--out' && argv[1] ? argv[1] : path.join(ROOT, 'build/store')); r = shelf(new Date().toISOString().slice(0, 10)); fs.mkdirSync(out, { recursive: true });
    Object.keys(r).sort().forEach(function (n) { fs.writeFileSync(path.join(out, n), r[n]); console.log((r[n].length + '').padStart(9) + '  ' + n); });
  } else { console.log('node tools/store.js check [NAME or FOLDER …] | pack FOLDER [FILE.pack] | build [--out FOLDER]'); process.exit(1); }
})();
