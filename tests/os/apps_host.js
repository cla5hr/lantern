'use strict';
// For the tests of the graphical programs: the real desktop with all of them, driven by clicks and
// keys. What they keep is read from the user's disk by a separate reader (fs_format.js).
//   var t = require('./apps_host.js')('editor');  t.start(); t.open('editor'); t.click(100, 50); t.file('/home/a.txt')
// Clicks count from the corner of the inside of the front window (t.find() looks for it by the
// colour of its title). Arguments of every test: [--check] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), mount = require('./fs_format.js').mount;
var ROOT = path.join(__dirname, '../..'), arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, checked = arg.indexOf('--check') >= 0;
var APPS = ['desktop', 'welcome', 'files', 'editor', 'calc', 'paint', 'music', 'notice', 'tally', 'album', 'daybook'], TITLE = 0xFFEFF7FB;
function share() { var out = {}; (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else out[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'share'), 'share/'); return out; }
module.exports = function (name) {
  var t = { good: 0, bad: 0, user: new host.Store(32768), x: 0, y: 0, h: null, shots: 0 };
  t.start = function (opts) { // the same user's disk every time
    var programs = {}; APPS.forEach(function (a) { programs['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); for (var p in (opts || {}).programs) programs[p] = opts.programs[p];
    var o = { files: share(), user: t.user, check: checked, limit: 50000 }; for (var k in opts) o[k] = k === 'files' ? Object.assign(o.files, opts.files) : opts[k];
    t.h = host.machine(programs, o); t.wait(1500); t.wait(300); return t;
  };
  // The machine's clock includes real time, which says little on a busy computer: first let it finish
  // what it is doing, then let the time pass, then let it finish what came of that.
  t.settle = function () { var end = Date.now() + 40000, r; do { r = t.h.m.run(20); if (Date.now() > end) throw new Error('the machine does not come to rest'); } while (r === 0 && t.h.m.on); };
  t.wait = function (ms) { t.settle(); t.h.wait(ms || 250); t.settle(); };
  t.pixel = function (x, y) { return t.h.pixel(t.x + x, t.y + y); };
  t.find = function () {
    var w = t.h.m.width, x, y, a;
    for (y = 0; y < t.h.m.height - 60; y++) for (x = 0; x < w - 120; x += 40) {
      if (t.h.pixel(x, y) !== TITLE || t.h.pixel(x + 80, y) !== TITLE) continue;
      a = x; while (a > 0 && t.h.pixel(a - 1, y + 25) === TITLE) a--; t.x = a; t.y = y + 29; return true;
    }
    return false;
  };
  t.click = function (x, y, b, mods) { t.h.click(t.x + x, t.y + y, b, mods); t.wait(); };
  t.double = function (x, y) { t.h.double(t.x + x, t.y + y); t.wait(); };
  t.stroke = function (pts) { var p = pts.map(function (q) { return [t.x + q[0], t.y + q[1]]; }), e = p[p.length - 1]; t.h.down(p[0][0], p[0][1]); t.wait(40); for (var i = 1; i < p.length; i++) { t.h.move(p[i][0], p[i][1], 1); t.wait(20); } t.h.up(e[0], e[1]); t.wait(); };
  t.key = function (k, mods) { t.h.key(k, mods); t.wait(80); };
  t.type = function (s) { t.h.type(s); t.wait(150); };
  t.launch = function (s) { t.h.click(58, 678); t.wait(400); t.type(s); t.key('Enter'); t.wait(900); if (!t.find()) t.check('a window opens for ' + s, false, true); };
  t.files = function () { var b = Buffer.alloc(t.user.sectors * 512); t.user.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(b, i * 65536); }); return mount(b, t.user.sectors / 8); };
  t.file = function (p) { var f = t.files().files[p]; return f === undefined ? null : f.toString(); };
  t.setting = function (k) { var m = new RegExp('^' + k + '=(.*)$', 'm').exec(t.file('/home/.settings') || ''); return m ? m[1] : null; };
  t.shot = function (n) { if (dir) t.h.shot(path.join(dir, name + '-' + String(++t.shots).padStart(2, '0') + '-' + n + '.png')); };
  t.check = function (what, got, want) {
    var ok = want instanceof RegExp ? want.test(got) : JSON.stringify(got) === JSON.stringify(want);
    if (ok) t.good++; else t.bad++;
    if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '\n  got  ' + JSON.stringify(got) + '\n  want ' + want));
  };
  t.done = function () {
    var p = t.files().problems; t.check('the disk is in order', p.slice(0, 5), []);
    if (t.h.halted || t.h.output.some(function (l) { return /^crash|MEMORY CHECK|HALTED/.test(l); })) { t.bad++; console.log(t.h.output.slice(-30).join('\n')); }
    console.log(name + ': ' + t.good + ' of ' + (t.good + t.bad) + ' checks passed'); process.exitCode = t.bad ? 1 : 0;
  };
  return t;
};
