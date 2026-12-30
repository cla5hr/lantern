'use strict';
// The programs on the shelf of the Store: each is started from the launcher, as after "Get", and does what the test.js in its folder says (store/README.md).
//   node tests/os/store_programs.js [NAME …] [-v] [--shots DIR] [--theme night] [--size 480x800] [--pictures]      --pictures: renews the picture.png of each from the moment that its test names
var fs = require('fs'), path = require('path'), X = require('./store_host.js'), S = require('../../tools/store.js'), arg = process.argv.slice(2), P = require('../../tools/picture.js');
var t = X.host('store_programs' + (/_(\d)\.test/.exec(process.argv[1]) || ['', ''])[1]), ids = arg.filter(function (a, i) { return a[0] !== '-' && ['--shots', '--theme', '--size'].indexOf(arg[i - 1]) < 0; }), pictures = arg.indexOf('--pictures') >= 0, plain = !X.theme && !X.small; 
var ahead = 0, BASE = 1798658400;                       // the clock on the wall: 30 December 2026, 19:20, so that pictures and days are always the same; T.later(seconds) turns it forward
function wall() { return Math.floor(BASE + ahead + (t.h ? t.h.m.time() / 1000 : 0)); }
module.exports = async function (first, step) {
  if (first && !ids.length) ids = S.names().filter(function (n, i) { return i % step === first - 1; });
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i], a = S.one(path.join(S.SHELF, id), false).about, test = path.join(S.SHELF, id, 'test.js'), was = [t.good, t.bad], began = Date.now(), T, py = fs.existsSync(path.join(S.SHELF, id, 'main.py')) ? { 'bin/python.lx': 'bin/python.tlw' } : {};
    t.user = new (require('./kernel_host.js').Store)(32768); ahead = 0; X.start(null, { zone: 0, unix: wall, programs: py, files: Object.assign(X.planted([id]), { 'share/home/.settings': (X.theme ? 'theme=' + X.theme + '\n' : '') + 'welcome=off\n' }) });
    T = Object.create(t); T.X = X; T.plain = plain; T.rest = X.rest; T.kept = function (n) { return t.file('/home/.kept/' + id + '/' + n); }; T.shot = function (n) { t.shot(id + '-' + (X.theme || 'day') + (X.small ? t.h.m.width : '') + '-' + n); };
    T.again = async function () { t.h.key('F4', 4); await X.rest(300); t.h.key('Meta'); t.wait(300); t.type(a.name); t.wait(200); t.key('Enter'); await X.rest(1000); T.find(); };      // closed and opened once more
    T.restart = async function () { X.start(null, { zone: 0, unix: wall, programs: py, files: X.planted([id]) }); await T.again(); };
    T.later = async function (s) { ahead += s; await X.rest(400); };
    T.picture = function () { if (pictures) { var p = P.window(t.h); fs.writeFileSync(path.join(S.SHELF, id, 'picture.png'), p); console.log(id + ': picture.png, ' + p.length + ' bytes'); } };
    T.find = function () { var r = P.front(t.h), c = t.h.m.fb && r[2] > 100 && !(r[4] & 98); if (c) { T.x = t.x = r[0]; T.y = t.y = r[1]; T.w = r[2]; T.h2 = r[3]; } return c; };
    t.h.key('Meta'); t.wait(300); t.type(a.name); t.wait(200); t.key('Enter'); await X.rest(1200); t.check(id + ' opens a window', T.find(), true); T.shot('start');
    if (fs.existsSync(test)) await require(test)(T); else t.check(id + ' has a test', false, true);
    t.check(id + ' leaves nothing in the log', t.h.output.filter(function (l) { return /^crash|MEMORY|HALT|Traceback|Error/.test(l); }), []);
    if (arg.indexOf('-v') >= 0) console.log(id + ': ' + (t.good - was[0]) + ' of ' + (t.good - was[0] + t.bad - was[1]) + ', ' + (Date.now() - began) + ' ms');
  }
  t.done();
};
if (require.main === module) { if (!ids.length) ids = S.names(); module.exports(); }
