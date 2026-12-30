'use strict';
// Pausing a program and looking inside, in the Editor: red dots, one line after the other, variables, calls, a condition, a crash, the text
// changed meanwhile. What the Editor knows is read from its memory (peek.js).   node tests/os/apps_inside.test.js [--check] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), peek = require('./peek.js'), t = require('./apps_host.js')('inside'), files = {};
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'lib'), 'share/tallow/lib/');
files['share/home/Documents/jars.tlw'] = fs.readFileSync(path.join(ROOT, 'share/tallow/examples/jars.tlw'));
files['share/home/Documents/sums.tlw'] = ['import "lib/std.tlw";', 'struct Item { name: str, price: i32, next: *Item }', 'var _paid: i32;', 'fn total(items: []Item) -> i32 {', '    var sum = 0;', '    for &it in items {', '        sum += it.price;', '    }', '    return sum;', '}',
  'fn main(args: []str) -> i32 {', '    let items: [3]Item = [Item { name: "lamp", price: 30 }, Item { name: "moth", price: 5 }, Item { name: "jar", price: 7 }];', '    _paid = total(items);', '    println("paid ", _paid);', '    let last = items[2].next;', '    println(last.name);', '    return 3;', '}'].join('\n');
files['apps/editor.lx'] = peek.made('apps/editor.tlw');
t.start({ programs: { 'bin/tlw.lx': 'bin/tlw.tlw' }, files: files, limit: 100000 });
var p = peek.at(t.h, 'apps/editor.lx'), LH = 19;
function until(f, ms) { for (var i = 0; i < (ms || 12000) / 100; i++) { if (f()) return true; t.wait(100); } return false; }
function held(what, says) { t.check(what, until(function () { return p('_it.held') && (!says || p('_it.says').indexOf(says) >= 0); }) ? 'yes' : p('_it.says') + ' / ' + p('_out.buf') + ' / ' + p('_done'), 'yes'); }
function vars() { var o = {}; p('_it.rows', 2).forEach(function (r) { if (r.val) o[r.name] = r.val; }); return o; }
function changed() { return p('_it.rows', 2).filter(function (r) { return r.now === 1; }).map(function (r) { return r.name + ' ' + r.was + ' > ' + r.val; }).join(); }
function line(n) { return 28 + 4 + (n - 1) * LH + 9 - p('t.top'); }
function crown(i) { return [0, 1, 2, 3, 4].filter(function (k) { return (t.h.pixel(wx + 16 + k * 60 + 25, wy + 77) >>> 0) === 0xFF2B77D9; }).join(); }

t.key('Escape'); t.launch('jars'); t.wait(300);
t.click(12, line(24)); t.shot('dot'); t.check('a click beside a line makes a dot', p('_it.k.stops', 2).map(function (s) { return [s.line, s.cond]; }), [[24, '']]);
t.key('F5'); held('F5 runs until there', 'Paused before line 24'); t.shot('paused');
t.check('the variables', [vars().here, vars().i, vars().most, vars().best], ['9', '0', '0', '0']); t.check('it came from main', p('_it.k.frames', 2).map(function (f) { return f.line; }), [24, 55]);
t.key('F7'); held('one line', 'line 25'); t.key('F7'); held('and the next', 'line 22'); t.check('what has changed is marked', changed(), 'i 0 > 1');
t.key('F5'); held('F5 goes on until the dot', 'line 24'); t.check('in the next round', [vars().here, changed()], ['31', 'here 9 > 31']); t.shot('round');
t.h.move(t.x + 236, t.y + line(24)); t.wait(700); t.shot('hover'); t.check('the name under the mouse', p('t.under'), 'most'); t.h.move(t.x + 20, t.y + 10); t.wait(100);
t.click(600, 540 - 24 - 88 - 17); t.type('jars[1].pebbles * 2'); t.key('Enter'); t.wait(200); t.shot('asked'); t.check('a question', vars()['jars[1].pebbles * 2'], '62');
var k = p('_it.rows', 2).map(function (r) { return r.name; }).indexOf('jars'); t.click(560, 28 + 30 + 36 + 4 + k * 24 + 12); t.wait(200); t.shot('opened');
t.check('what has parts can be opened', vars()['[1]'], /^{ name: "Birch", pebbles: 31, colour: \d+ }$/);
t.key('ArrowUp'); t.click(12, line(24)); t.wait(100); t.check('a second click takes the dot away', p('_it.k.stops'), []);
t.click(12, line(23)); t.click(200, line(23)); t.key('F9', 1); t.wait(300); t.type('i == 3'); t.shot('ask'); t.key('Enter'); t.wait(200); t.check('a condition', p('_it.k.stops', 2).map(function (s) { return [s.line, s.cond]; }), [[23, 'i == 3']]);
t.key('F5'); held('pauses only when it is true', 'line 23'); t.check('in the fourth round', vars().i, '3');
t.key('F9'); t.key('F5'); t.check('without dots it runs', until(function () { return !p('_it.held') && t.h.output.length && t.h.pixel(t.x + 300, t.y + 40) !== 0; }), true); t.wait(900); t.shot('runs');
var wx = 252, wy = 220; t.check('the crown is on the wrong jar', crown(), '4');
t.h.click(wx + 335, wy + 180); held('a click beside the jars', 'index 5 out of bounds'); t.shot('crashed');
t.check('it tells what that means', p('_it.says'), /The last element has number 4/); t.check('and where', [p('_it.line'), vars().i], [15, '5']); t.check('also below', p('_out.buf'), 'jars: index 5 out of bounds, length 5\njars.tlw:15: stopped in add_pebble\njars.tlw:52: in main\n');
// the mistake is put right while it still stands there
t.find(); t.key('g', 2); t.wait(200); t.type('25'); t.key('Enter'); t.wait(200); t.key('End'); t.key('Enter'); t.type('most = here;'); t.key('g', 2); t.wait(200); t.type('29'); t.key('Enter'); t.key('F9'); t.wait(100); t.key('g', 2); t.wait(200); t.type('3'); t.key('Enter'); t.wait(200); t.key('Enter'); t.key('Backspace', 0); t.wait(200); t.shot('changed');
t.check('a dot moves with its line', p('_it.k.stops', 2).map(function (s) { return s.line; }), [29]);
t.key('F5'); held('F5 runs the new one', 'line 29'); t.check('now `most` changes', [vars().most, vars().best], ['31', '1']);
t.key('F9'); t.key('F5'); t.wait(1500); t.shot('right'); t.h.click(800, 636); t.wait(200); t.key('F5', 1); t.wait(500); t.check('Shift+F5 ends it', [p('_it.live'), p('_done')], [false, p('_done')]);
// started anew after it had been stopped in the middle: nothing of the pause is left in sight
function signs() { var c = {}; for (var y = 6; y < 22; y++) for (var x = 600; x < 780 - 72; x++) c[t.h.pixel(t.x + x, t.y + y)] = 1; return Object.keys(c).length; }
t.key('g', 2); t.wait(200); t.type('24'); t.key('Enter'); t.wait(200); t.key('F9'); t.key('F5'); held('a dot again', 'line 24'); t.check('buttons for steps', signs() > 1, true); t.key('F5', 1); t.wait(500); t.key('F9'); t.key('F5'); until(function () { return p('_it.live') && !p('_it.held'); }); t.wait(1200); t.shot('anew');
t.check('no mark and no buttons for steps while it runs', [p('_it.held'), p('_it.line'), signs()], [false, 0, 1]); t.h.click(800, 636); t.wait(200); t.key('F5', 1); t.wait(500); t.check('ended', p('_it.live'), false);
// a program without windows: one line after the other from its beginning
t.key('o', 2); t.wait(400); t.type('sums.tlw'); t.key('Enter'); t.wait(500); t.key('F7'); held('F7 begins at the first line', 'line 12'); t.shot('first');
t.key('F7'); held('next', 'line 13'); t.key('F7', 1); held('into the call', 'line 5'); t.check('three things', vars().items, /^\[{ name: "lamp"/); t.key('F7', 2); held('and out again', 'total gave 42');
t.key('F7'); held('on', 'line 14'); t.check('something for everybody', vars()._paid, '42'); t.key('F7'); held('it has printed', 'line 15'); t.wait(200); t.check('the output', p('_out.buf'), 'paid 42\n'); t.shot('output');
t.key('F5'); held('a null pointer', 'one of those below is null'); t.check('which one', vars().last, 'null'); t.shot('null');
t.key('F5', 1); t.wait(400); t.check('and it is over', [p('_it.live'), p('_pid'), p('_done')], [false, 0, p('_done')]); t.check('as a crash', p('_done'), /^Crashed after/);
t.key('F7'); held('once more', 'line 12');
// the text is changed while the program stands still: what is shown stays beside its own line
function to(n) { t.key('g', 2); t.wait(200); t.type(String(n)); t.key('Enter'); t.wait(200); } function here() { var a = p('t.cur'), b = p('t.buf'); return b.slice(b.lastIndexOf('\n', a - 1) + 1, (b + '\n').indexOf('\n', a)).trim(); }
to(3); t.key('Enter'); t.key('Enter'); t.wait(200); t.check('two lines more above', p('_it.line'), 14); t.key('F7'); held('the next line', 'before line 15'); t.check('is the right one', [p('_it.line'), here()], [15, '_paid = total(items);']); t.shot('moved');
t.key('F7', 1); held('in the call', 'before line 7'); t.check('also there', here(), 'var sum = 0;'); t.click(12, line(16) + 30, 2); t.shot('beside'); for (k = 0; k < 3; k++) t.key('ArrowDown'); t.key('Enter'); held('to a line', 'before line 16'); t.check('is the one that was meant', here(), 'println("paid ", _paid);');
to(17); t.key('ArrowDown', 1); t.key('Backspace'); t.wait(200); t.key('F7'); held('the next one is gone', 'Paused.'); t.check('no other is shown for it', p('_it.line'), 0); t.key('F5'); held('the crash', 'below is null'); t.check('is told with the lines of now', [here(), p('_out.buf').split('\n').slice(-2)[0]], ['println(last.name);', 'sums.tlw:17: stopped in main']); t.shot('told');
t.key('F4', 4); t.wait(600); t.shot('closed');
t.done();
