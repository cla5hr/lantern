'use strict';
// Monitor and Settings, used with the mouse. What Settings keeps is read from the user's disk with a
// separate reader (fs_format.js).     node tests/os/term_apps.test.js [--check] [-v] [--shots DIR]
var fs = require('fs'), host = require('./kernel_host.js'), mount = require('./fs_format.js').mount;
var arg = process.argv.slice(2), verbose = arg.indexOf('-v') >= 0, dir = arg.indexOf('--shots') >= 0 ? arg[arg.indexOf('--shots') + 1] : null, slow = arg.indexOf('--check') >= 0 ? 3 : 1;
var user = new host.Store(16384), good = 0, bad = 0, shots = 0, h;
function start(list) {
  h = host.machine({ 'apps/desktop.lx': 'tests/os/term_ui.tlw', 'apps/monitor.lx': 'apps/monitor.tlw', 'apps/settings.lx': 'apps/settings.tlw', 'apps/notice.lx': 'apps/notice.tlw', 'bin/sleep.lx': 'bin/sleep.tlw' },
    { files: { 'share/start.txt': list, 'share/apps.txt': fs.readFileSync(__dirname + '/../../share/apps.txt') }, user: user, check: slow > 1 });
  h.wait(1500 * slow);
}
function shot(n) { if (dir) h.shot(dir + '/' + String(++shots).padStart(2, '0') + '-' + n + '.png'); }
function check(name, got, want) { var ok = want instanceof RegExp ? want.test(got) : got === want; if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '\n  got ' + JSON.stringify(got) + '\n want ' + want)); }
function click(x, y) { h.click(X + x, Y + y); h.wait(250 * slow); }
function count() { return h.output.filter(function (l) { return l[0] === '@'; }).pop(); }
function disk() { var b = Buffer.alloc(user.sectors * 512), m = b; user.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(b, i * 65536); }); return mount(m, user.sectors / 8).files; }
function setting(k) { var f = disk()['/home/.settings'], m = f && new RegExp('^' + k + '=(.*)$', 'm').exec(f.toString()); return m ? m[1] : 'nothing'; }
var X = 116, Y = 108, COPY = 312;                              // where the first window's inside begins

start('/sys/bin/sleep.lx 500\n/sys/apps/monitor.lx\n'); h.wait(1500 * slow);
check('three programs run', count(), '@1 windows, 3 programs');
click(80, 171); shot('monitor'); click(200, 261); shot('chosen'); click(563, 470); shot('question');
h.key('Escape'); h.wait(300 * slow); check('Escape stops nothing', count(), '@1 windows, 3 programs');
click(563, 470); h.key('Enter'); h.wait(400 * slow); check('Stop program', count(), '@1 windows, 2 programs');
click(200, 205); click(563, 470); h.key('Enter'); h.wait(2500 * slow); shot('desktop-back');
check('the desktop comes back after it was stopped', h.output.filter(function (l) { return l[0] === '@'; }).length >= 5 && !h.halted && !h.power, true);

start('/sys/apps/settings.lx\n'); h.wait(500 * slow);
click(270, 220); check('wallpaper', setting('wallpaper'), 'aurora'); shot('aurora');
click(90, 114); click(510, 195); check('12 hours', setting('clock'), '12'); shot('clock');
click(390, 195); check('24 hours', setting('clock'), '24');
click(90, 240); click(208, 310); check('no hello', setting('welcome'), 'off'); shot('about');
h.wait(300); check('the wallpaper is still kept', setting('wallpaper'), 'aurora');
click(90, 198); shot('storage');
// a copy of everything: out and back
var given = []; h.m.o.onFile = function (n, parts) { given.push([n, Buffer.concat(parts)]); };
h.m.o.onAsk = function () { h.m.coming = 1; asked++; }; var asked = 0;
click(270, COPY); shot('copied'); h.key('Enter'); h.wait(300 * slow);
check('all of /home in one file', given.length + ' ' + (given[0] || [''])[0] + ' ' + (given[0] || ['', ''])[1].slice(0, 2), '1 lantern-home.zip PK');
function back(data) { click(390, COPY); h.m.coming = 0; h.m.give(Buffer.from('copy.zip'), new Uint8Array(data), -1, -1); h.wait(600 * slow); }
click(90, 30); click(400, 220); var now = setting('wallpaper'); check('another wallpaper meanwhile', now === 'aurora', false); click(90, 198);
back(Buffer.from('this is not a copy')); shot('no-copy'); h.key('Enter'); h.wait(300 * slow); check('something else is refused', setting('wallpaper'), now);
var hurt = Buffer.from(given[0][1]); hurt[60] ^= 1; back(hurt); h.key('Enter'); h.wait(300 * slow); check('so is a damaged copy', setting('wallpaper'), now);
back(given[0][1]); shot('bring'); h.key('Escape'); h.wait(300 * slow); check('Cancel changes nothing', setting('wallpaper'), now);
back(given[0][1]); h.key('Tab'); h.key('Enter'); h.wait(600 * slow); shot('added'); h.key('Enter'); h.wait(300 * slow); check('Add changes nothing that is there', setting('wallpaper'), now);
back(given[0][1]); h.key('Enter'); h.wait(300 * slow); shot('sure'); h.key('Enter'); h.wait(600 * slow); h.key('Enter'); h.wait(300 * slow); check('Replace brings the old state back', [setting('wallpaper'), asked].join(), 'aurora,5');
click(240, 455); shot('erase'); h.key('Escape'); h.wait(300 * slow);
check('Escape erases nothing', [setting('wallpaper'), h.power].join(), 'aurora,');
click(240, 455); h.key('Enter'); h.wait(300 * slow); shot('word'); h.key('Enter'); h.wait(300 * slow); shot('told'); h.key('Enter'); h.wait(300 * slow);
check('hasty Enter keys erase nothing', [setting('wallpaper'), h.power].join(), 'aurora,');
click(240, 455); h.key('Enter'); h.wait(300 * slow); h.type('eras'); h.key('Enter'); h.wait(300 * slow); h.key('Enter'); h.wait(300 * slow);
check('nor does another word', [setting('wallpaper'), h.power].join(), 'aurora,');
click(240, 455); h.key('Enter'); h.wait(300 * slow); h.type('erase'); h.key('Enter'); h.wait(1500 * slow);
check('the right word restarts the machine', h.power && h.power[0], 1);
start('/sys/apps/settings.lx\n'); check('and all is gone', Object.keys(disk()).join(), ''); check('it runs again', count(), '@1 windows, 2 programs');
if (h.halted) { bad++; console.log(h.output.slice(-20).join('\n')); }
console.log('monitor and settings: ' + good + ' of ' + (good + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
