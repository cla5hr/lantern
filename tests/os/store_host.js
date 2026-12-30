'use strict';
// For the tests of the Store: the real desktop with it, a stand-in for the web site, and small packages to put on its shelf.
var fs = require('fs'), path = require('path'), S = require('../../tools/store.js'), W = require('../../host/store.js'), ROOT = path.join(__dirname, '../..'), crypto = require('crypto'), arg = process.argv, X = {};
module.exports = X;
var libs = X.libs = {}; (function walk(d) { fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(d + '/' + e.name); else libs['share/tallow/' + d + '/' + e.name] = fs.readFileSync(path.join(ROOT, d, e.name)); }); })('lib');
X.programs = { 'apps/store.lx': 'apps/store/main.tlw', 'apps/visit.lx': 'apps/visit.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'bin/tlw.lx': 'bin/tlw.tlw', 'bin/sh.lx': 'bin/sh.tlw' };
X.about = function (id, name, v, group, more) { return 'id: ' + id + '\nname: ' + name + '\nversion: ' + v + '\ngroup: ' + group + '\nby: The test\nabout: Something small to look at while the test runs\nneeds: 1.4\n' + (more || '') + '\nIt opens a window with a colour in it and waits until somebody closes it again.\n\nMore than that it does not do.\n'; };
X.main = function (id, v) { return 'import "lib/ui.tlw";\nimport "lib/kept.tlw";\nfn main(args: []str) -> i32 { println("' + id + ' ' + v + ' runs"); kept_write("' + id + '", "a.txt", "something"); let ui = ui_open("' + id + ' ' + v + '", 200, 120, 0); while ui.next() { ui.clear(); ui.done(); } return 0; }\n'; };
X.pack = function (id, name, v, group, more, pic) { var f = [{ name: 'about.txt', data: Buffer.from(X.about(id, name, v, group, more)) }, { name: 'main.tlw', data: Buffer.from(X.main(id, v)) }]; if (pic) f.push({ name: 'picture.png', data: pic }); return S.zip(f); };
X.png = function (n) { var w = 320, h = 200, a = Buffer.alloc(w * h * 4), i; for (i = 0; i < w * h; i++) { a[i * 4] = 200 - (i / w | 0) + n * 20; a[i * 4 + 1] = i % w / 2 + n * 10; a[i * 4 + 2] = 90 + n * 30; a[i * 4 + 3] = 255; } return Buffer.from(require('../../host/png.js').png(a, w, h)); };
X.list = function (packs, lie) { var lines = ['lantern-store 1 2026-12-30'], f = []; packs.forEach(function (p) { var r = S.open(p), a = r.about; lines.push(a.id + ' ' + a.version + ' ' + p.length + ' ' + (lie || crypto.createHash('sha256').update(p).digest('hex'))); r.files.forEach(function (x) { if (x.name === 'about.txt') f.push({ name: a.id + '.txt', data: x.data }); if (x.name === 'picture.png') f.push({ name: a.id + '.png', data: x.data }); }); }); return S.zip([{ name: 'list.txt', data: Buffer.from(lines.join('\n') + '\n') }].concat(f)); };
var ICON = 'draw: disc 8a5a3c 12 14 9\ndraw: disc 2b2140 12 12 4\n';
X.one = [X.pack('ants', 'Anthill', 1, 'Worlds', ICON, X.png(0)), X.pack('bees', 'Beehive', 1, 'Games', '', X.png(2)), X.pack('beat', 'Beat', 3, 'Music'), X.pack('cards', 'Card box', 1, 'Learning', '', X.png(4)), X.pack('beans', 'Bean count', 1, 'Everyday', '', X.png(6))];
X.two = [X.pack('ants', 'Anthill', 2, 'Worlds', ICON, X.png(1))].concat(X.one.slice(1));
X.asked = []; X.shelf = {}; X.tried = null; X.status = 200;
X.put = function (packs, lie) { X.shelf = { 'store/list': X.list(packs, lie) }; packs.forEach(function (p) { var a = S.open(p).about; X.shelf['store/' + a.id + '-' + a.version + '.pack'] = p; }); };
function answer(a) { X.asked.push(a); var b = X.shelf[a]; if (X.slow) return new Promise(function () { }); if (X.status !== 200) return Promise.reject(new Error('offline')); return Promise.resolve(b === undefined ? new Response('no', { status: 404 }) : new Response(b, { headers: { 'content-length': String(b.length) } })); }
X.way = function (site, test) { return W.create({ site: site, fetch: answer, later: function (f, ms) { return setTimeout(f, ms); }, stop: clearTimeout, test: test === false ? null : function (f, then) { X.tried = { file: f, then: then }; return true; } }); };
X.host = function (name) {
  var t = X.t = require('./apps_host.js')(name), i = arg.indexOf('--size'), size = i > 0 ? arg[i + 1].split('x') : null; i = arg.indexOf('--theme'); X.theme = i > 0 ? arg[i + 1] : null; X.small = !!size;
  X.start = function (store, o) { o = Object.assign({}, o); o.programs = Object.assign({}, X.programs, o.programs); o.files = Object.assign({}, libs, o.files); o.store = store === undefined ? X.way('store/') : store; if (X.theme) o.files['share/home/.settings'] = 'theme=' + X.theme + '\nwelcome=off\n'; if (size) { o.width = +size[0]; o.height = +size[1]; } t.start(o); };
  X.open = function (what) { t.h.key('Meta'); t.wait(500); t.type(what); t.wait(200); t.key('Enter'); t.wait(900); };
  X.rest = async function (ms) { for (var i = 0; i < (ms || 1000) / 100; i++) { await new Promise(function (r) { setTimeout(r, 2); }); t.wait(100); } };
  X.out = function (re) { return t.h.output.filter(function (l) { return re.test(l); }).length; };
  X.files = function (re) { return Object.keys(t.files().files).filter(function (p) { return re.test(p); }).sort(); };
  // The programs of store/ as if they had been got: compiled by the compiler of this computer, which makes the same bytes. ids -> files for the first start
  X.planted = function (ids) {
    var C = require('./kernel_host.js').compile, F = require('../../toolchain/compile.js').toFile, out = {};
    ids.forEach(function (id) { var r = S.one(path.join(S.SHELF, id), false), to = 'share/home/.programs/' + id + '/'; if (r.why) throw new Error(id + ': ' + r.why); r.files.forEach(function (f) { out[to + f.name] = f.data; }); if (!r.python) out[to + id + '.lx'] = Buffer.from(F(C('store/' + id + '/main.tlw'))); out[to + 'got.txt'] = 'store ' + r.about.version + ' ' + r.sum + '\n'; });
    return out;
  };
  X.drop = async function (name, data) { t.h.m.give(Buffer.from(name), new Uint8Array(data), 500, 300); await X.rest(700); };
  return t;
};
