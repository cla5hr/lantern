'use strict';
// "Look inside" in Monitor: a program that runs already, one that tells names and one that doesn't.   node tests/os/apps_inside_monitor.test.js [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), peek = require('./peek.js'), t = require('./apps_host.js')('monitor'), files = {};
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'lib'), 'share/tallow/lib/');
files['share/home/Documents/jars.tlw'] = fs.readFileSync(path.join(ROOT, 'share/tallow/examples/jars.tlw'));
files['share/home/Documents/busy.tlw'] = 'import "lib/std.tlw";\nvar rounds: i32;\nfn main(args: []str) -> i32 {\n    var x = 1;\n    loop { x = x * 5 + 1; rounds++; if (rounds & 0x3FFF) == 0 { sleep(40); } }\n    return 0;\n}\n';
files['share/home/Documents/newer.tlw'] = 'import "lib/std.tlw";\nvar name = "new"; var rounds: i32; var more: [9]f64;\nfn main(args: []str) -> i32 {\n    loop { rounds += 2; if (rounds & 0x3FFF) == 0 { sleep(40); println(name, more[1]); } }\n    return 0;\n}\n';
files['apps/editor.lx'] = peek.made('apps/editor.tlw'); files['apps/monitor.lx'] = peek.made('apps/monitor.tlw');
t.start({ programs: { 'bin/tlw.lx': 'bin/tlw.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'bin/ps.lx': 'bin/ps.tlw' }, files: files, limit: 100000 });
var e = peek.at(t.h, 'apps/editor.lx'), m = peek.at(t.h, 'apps/monitor.lx');
function until(f, ms) { for (var i = 0; i < (ms || 12000) / 100; i++) { if (f()) return true; t.wait(100); } return false; }
function held(what, says) { t.check(what, until(function () { try { return e('_it.held') && e('_it.says').indexOf(says || '') >= 0; } catch (x) { return false; } }) ? 'yes' : e('_it.says'), 'yes'); }
function value(n) { return +e('_it.rows', 2).filter(function (r) { return r.name === n; })[0].val; }
function rows() { return m('_items', 2).map(function (i) { return i.title; }); }
function choose(name) { t.wait(1200); function on() { return m('_items', 2).some(function (i) { return i.title === name && i.pid === m('_pick'); }); } for (var i = 0; i < 60 && !on(); i++) t.key(i < 30 ? 'ArrowDown' : 'ArrowUp'); t.check(name + ' is in the list', on(), true); }
function inside() { t.h.click(mx + 640 - 276 + 60, my + 500 - 44 + 15); t.wait(); }
function monitor() { if ((t.h.pixel(mx + 400, my - 15) >>> 0) !== 0xFFEFF7FB) t.h.click(570, 678); t.wait(1300); }      // if it isn't in front: its place in the bar below
var mx, my;
t.key('Escape'); t.launch('terminal'); t.type('cd Documents; tlw build --look jars.tlw; tlw build busy.tlw; tlw build --look busy.tlw -o busy2.lx\n'); t.wait(4000); t.shot('built');
t.check('built', [t.file('/home/Documents/jars.lx') !== null, t.file('/home/Documents/busy.lx') !== null], [true, true]);
t.type('./busy.lx &\n./busy2.lx &\ntlw build --look busy.tlw -o busy3.lx\n'); t.wait(1500); t.type('./busy3.lx &\n'); t.wait(500); t.type('tlw build --look newer.tlw -o busy3.lx\n'); t.wait(1500); t.type('./jars.lx &\n'); t.wait(1500); t.shot('running');
t.launch('monitor'); mx = t.x; my = t.y; t.click(82, 172); choose('Desktop'); inside(); t.wait(500); t.check('not into the system', (function () { try { return e('_it.live'); } catch (x) { return 'not started'; } })(), 'not started'); t.shot('monitor');
choose('jars'); t.shot('chosen'); inside(); held('it pauses', 'waiting'); t.wait(300); t.shot('jars');
t.check('its text is found', [e('_path'), e('_it.ours')], ['/home/Documents/jars.tlw', false]); t.check('it waits in main', e('_it.line'), 51); t.check('the calls', e('_it.k.frames', 4).map(function (f) { return f.f.name; }).slice(-2), ['Ui.next', 'main']);
t.key('F5'); t.wait(300); t.check('F5: it goes on', e('_it.held'), false); t.h.click(700, 636); t.wait(300); t.key('F7'); held('F7: it pauses again', 'waiting'); t.key('F5', 1); t.wait(400); t.check('Shift+F5 lets it go', e('_it.live'), false);
t.h.click(700, 636); t.wait(200); t.key('F4', 4); t.wait(400); monitor(); t.shot('back'); t.check('jars is still there', rows().indexOf('jars') >= 0, true);
choose('busy2'); inside(); held('one that is busy', 'Paused'); t.shot('busy'); var a = value('rounds'); t.key('F7'); held('one line', 'before line'); t.key('F4', 4); t.wait(500);
monitor(); choose('busy2'); inside(); held('it went on when the Editor was closed', 'Paused'); t.check('and has worked', value('rounds') > a + 1000, true); t.key('F4', 4); t.wait(400);
monitor(); choose('busy3'); inside(); held('one whose file was made anew since', 'Paused'); t.wait(300); t.shot('anew'); t.check('shows nothing of the new one', [e('_it.k.known'), e('_it.tab'), e('_it.rows', 2).length], [false, 1, 0]); t.key('F4', 4); t.wait(400);
monitor(); choose('busy'); inside(); held('one without names', 'Paused'); t.wait(300); t.shot('nameless'); t.check('shows its instructions', [e('_it.k.known'), e('_it.tab')], [false, 1]);
monitor(); t.shot('list'); t.check('Monitor says that it is paused', m('_items', 2).filter(function (i) { return i.held; }).map(function (i) { return i.title; }), ['busy']); inside(); t.wait(800); t.shot('taken'); t.check('nobody can look into it twice', e('_it.live'), false); t.key('Enter'); t.wait(300);
t.done();
