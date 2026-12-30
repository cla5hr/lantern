'use strict';
// On a phone no button may stick out of its window. Every program is opened on a screen of 480 x 853, the narrowest there is (host/shell.js makes everything smaller below that), with a lib/ui.tlw
// that tells of each control of which only a part can be reached.    node tests/os/narrow.test.js [PROGRAM] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.join(__dirname, '../..'), over = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-narrow-'));
var src = fs.readFileSync(path.join(ROOT, 'lib/ui.tlw'), 'utf8'), HERE = '        self.zones.push(Zone { id: id, r: c });\n', n = src.split(HERE).length - 1;
fs.mkdirSync(path.join(over, 'lib')); fs.writeFileSync(path.join(over, 'lib/ui.tlw'), src.replace(HERE, HERE + '        if r.w <= self.w && c.h > 4 && (c.w > 0 || r.x + self.g.ox < self.w + 200) && (r.w - c.w) * 10 > r.w { println("CUT at ", r.x + self.g.ox, ",", c.y, ": ", c.w, " of ", r.w); }\n'));
process.env.LANTERN_OVERLAY = over;
var t = require('./apps_host.js')('narrow'), P = {}, only = process.argv.slice(2).filter(function (a) { return a[0] !== '-' && a.indexOf('/') < 0 && a.indexOf('\\') < 0; })[0];
// the pages of a program behind its first one: where to click
var PAGES = { settings: [[64, 102], [64, 144], [64, 186], [64, 228], [64, 270]], store: [[420, 53]] };
var LIST = fs.readFileSync(path.join(ROOT, 'share/apps.txt'), 'utf8').split('\n').map(function (l) { return /^\/sys\/apps\/(\w+)\.lx\|([^|]+)/.exec(l); }).filter(function (m) { return m && m[1] !== 'shoulder' && m[1] !== 'moth' && m[1] !== 'burrow'; });
LIST.forEach(function (m) { P['apps/' + m[1] + '.lx'] = fs.existsSync(path.join(ROOT, 'apps', m[1] + '.tlw')) ? 'apps/' + m[1] + '.tlw' : 'apps/' + m[1] + '/main.tlw'; }); P['bin/sh.lx'] = 'bin/sh.tlw';
t.check('there is one place where controls are counted', n, 1);
t.start({ width: 480, height: 853, programs: P }); t.key('Escape'); t.wait(300);
LIST.forEach(function (m) {
  if (only && only !== m[1]) return; var out = t.h.output, k = out.length;
  function said(where) { var l = out.slice(k).filter(function (x, i, a) { return /^CUT /.test(x) && a.indexOf(x) === i; }); k = out.length; t.check(m[2] + where + ': all of it is within reach', l.slice(0, 5), []); }
  t.h.click(58, 831); t.wait(400); t.type(m[2]); t.key('Enter'); t.wait(1500); t.shot(m[1]); said('');
  (PAGES[m[1]] || []).forEach(function (p, i) { t.h.click(p[0], p[1]); t.wait(600); t.shot(m[1] + '-' + (i + 2)); said(', page ' + (i + 2)); });
  t.key('F4', 4); t.wait(500);
});
fs.rmSync(over, { recursive: true, force: true }); t.done();
