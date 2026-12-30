'use strict';
// Several whole Lanterns with Tin Can, joined by stand-ins for WebRTC and for sound: what the tests of talking and of screens share.
//   var T = require('./wire_room.js')('talk');  var a = T.boot('Mira', 'chrome', 1024, 700, 'theme=day');  await T.pass(1500);
//   T.at(h, x, y)  a real click at that place in Tin Can's window;  T.click(h, x, y)  the same on the whole screen;  T.check(what, ok, more);  T.shot(name, [machines]);  T.end(what)
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), S = require('../host/fake_sound.js');
module.exports = function (name, latency) {
  var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, T = { all: [], good: 0, bad: 0, air: new F.Air({ latency: latency || 25 }), programs: { 'apps/rogue.lx': 'tests/os/wire_rogue.tlw' }, files: {} }, shots = 0;
  ['desktop', 'tincan', 'notice', 'shoulder', 'calc'].forEach(function (a) { T.programs['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); ['apps.txt', 'games.txt'].forEach(function (f) { T.files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); }); T.files['share/apps.txt'] += '\n/sys/apps/rogue.lx|Rogue|gear|system|Test\n';
  T.check = function (what, ok, more) { if (ok) T.good++; else T.bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); return !!ok; };
  T.boot = function (who, style, w, h, settings, more) {
    var user = new K.Store(16384), first = K.machine({ 'apps/desktop.lx': 'tests/os/wire_put.tlw' }, { user: user, files: { 'share/settings': 'welcome=off\nplanted=yes\ntincan=' + who + '\n' + settings + '\n' } }), r = new S.Room(T.air, who, style), wire, m;
    first.until(function () { return first.power; }, 5000); wire = W.create(T.air.cfg(style, Object.assign({ voice: r.cfg(), screen: { pressed: r.cfg().pressed, now: function () { return T.air.time; }, timer: function (f, ms) { return T.air.at(f, ms); }, stop: function (id) { T.air.stop(id); } } }, more ? more(r) : {}))); m = K.machine(T.programs, Object.assign({ files: T.files, user: user, wire: wire, limit: 100000, width: w, height: h }, more && more.opts || {}));
    r.voice = wire.voice; m.name = who; m.wire = wire; m.room = r; m.small = w < 640 || h < 480 + 34; m.X = m.small ? 0 : (w - 560) >> 1; m.Y = m.small ? 30 : Math.max(30, (h - 34 - 560 + 30) >> 1); T.all.push(m); return m;
  };
  T.pass = async function (ms) { for (var n = Math.ceil(ms / 10); n > 0; n--) { T.all.forEach(function (h) { h.wait(10); }); await T.air.pass(10); } };
  T.shot = function (n, l) { shots++; if (dir) (l || T.all).forEach(function (h) { h.shot(path.join(dir, name + '-' + String(shots).padStart(2, '0') + '-' + n + '-' + h.name + '.png')); }); };
  T.click = async function (h, x, y, ms) { h.room.press(); h.click(x, y); await T.pass(ms || 300); };
  T.at = function (h, x, y, ms) { return T.click(h, h.X + x, h.Y + y, ms); };
  T.key = async function (h, k, mods, ms) { h.room.press(); h.key(k, mods); await T.pass(ms || 200); };
  T.open = async function (h, what) { h.key('Meta'); await T.pass(300); h.type(what); await T.pass(300); h.key('Enter'); await T.pass(1000); };
  T.slot = function (h, name) { for (var i = 0; i < 40; i++) if (h.wire.name(i) === (name || 'chat')) return i; return -1; };
  T.join = async function (a, h) { a.wire.act(1); await T.pass(2800); h.wire.take(a.wire.text()); h.wire.act(3); await T.pass(2800); a.wire.take(h.wire.text()); await T.pass(1500); return h.wire.state() === 7; };
  T.crashed = function (h) { return h.halted || h.output.some(function (l) { return /^crash|HALTED/.test(l); }); };
  T.end = function (what) { T.all.forEach(function (h) { T.check(h.name + ': nothing crashed', !T.crashed(h), h.output.slice(-6)); }); console.log(what + ': ' + T.good + ' of ' + (T.good + T.bad) + ' checks passed'); process.exitCode = T.bad ? 1 : 0; };
  return T;
};
