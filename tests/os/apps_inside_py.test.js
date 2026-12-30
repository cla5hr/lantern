'use strict';
// "Pause and look inside" in the Editor with programs in Python, and with one that runs already.   node tests/os/apps_inside_py.test.js [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), peek = require('./peek.js'), t = require('./apps_host.js')('python'), files = {};
files['share/home/Documents/jars.py'] = ['import shelf', 'class Jar:', '    def __init__(self, name, pebbles):', '        self.name = name', '        self.pebbles = pebbles', '', 'def fullest(jars):', '    best = 0', '    most = 0', '    for i, jar in enumerate(jars):',
  '        here = jar.pebbles', '        if here > most:', '            best = i', '    return best', '', "jars = [Jar('Ash', 9), Jar('Birch', 31), Jar('Fir', 5)]", "print('begin')", 'print(jars[fullest(jars)].name)', 'print(shelf.room(jars))', 'print(jars[3].name)', ''].join('\n');
files['share/home/Documents/shelf.py'] = 'WIDE = 12\ndef room(things):\n    left = WIDE - len(things)\n    return left\n';
files['share/home/Documents/wrong.py'] = 'print("a")\nif:\n    pass\n'; files['share/home/Documents/asks.py'] = 'name = input("? ")\nprint(name)\n';
files['share/home/Documents/clock.py'] = 'import time\nticks = 0\ndef wait():\n    time.sleep(0.05)\nwhile True:\n    ticks += 1\n    wait()\n';
files['apps/editor.lx'] = peek.made('apps/editor.tlw'); files['apps/monitor.lx'] = peek.made('apps/monitor.tlw');
t.start({ programs: { 'bin/python.lx': 'bin/python.tlw', 'bin/look.lx': 'bin/look.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'apps/terminal.lx': 'apps/terminal.tlw' }, files: files, limit: 100000 });
var p = peek.at(t.h, 'apps/editor.lx'), m = peek.at(t.h, 'apps/monitor.lx');
function until(f, ms) { for (var i = 0; i < (ms || 12000) / 100; i++) { if (f()) return true; t.wait(100); } return false; }
function held(what, says) { t.check(what, until(function () { try { return p('_it.held') && p('_it.says').indexOf(says || '') >= 0; } catch (x) { return false; } }) ? 'yes' : p('_it.says') + ' / ' + p('_done') + ' / ' + p('_out.buf'), 'yes'); }
function over() { return until(function () { return p('_pid') === 0 && !p('_it.live'); }); }
function v(n) { var r = p('_it.rows', 2).filter(function (r) { return r.name === n; })[0]; return r && r.val; }
function line(n) { t.key('g', 2); t.wait(300); t.type(String(n)); t.key('Enter'); t.wait(200); }
function open(name) { t.key('Escape'); t.launch(name); t.wait(900); }
open('jars.py'); t.find(); line(11); t.key('F9'); t.key('F5'); held('a red dot in Python', 'line 11'); t.wait(300); t.shot('paused');
t.check('its variables', [v('best'), v('most'), v('i'), v('jar')], ['0', '0', '0', "Jar(name='Ash', pebbles=9)"]); t.check('nobody sees what has no value yet', v('here'), undefined); t.check('what it printed before is there', p('_out.buf'), 'begin\n');
t.check('the calls', p('_it.k.frames', 4).map(function (f) { return f.f.name + ' ' + f.line; }), ['fullest 11', '<module> 18']);
t.key('F7'); held('one line', 'line 12'); t.check('here', v('here'), '9'); t.key('F5'); held('the next time round', 'line 11'); t.check('changed', [v('i'), v('jar')], ['1', "Jar(name='Birch', pebbles=31)"]);
t.check('and marked', p('_it.rows', 2).filter(function (r) { return r.now === 1; }).map(function (r) { return r.name; }), ['i', 'jar']);
t.key('F9'); t.key('F7', 2); held('out of the function', 'line 19'); t.key('F7', 1); held('into another file', 'line 3'); t.wait(300); t.shot('shelf');
t.check('its text is shown', p('_path'), '/home/Documents/shelf.py'); t.check('what is everywhere', [v('WIDE'), v('things') && v('things').slice(0, 16)], ['12', "[Jar(name='Ash',"]);
t.key('F5'); held('the crash', 'IndexError: list index out of range. Elements are counted from 0'); t.wait(300); t.shot('crash'); t.check('where', [p('_path'), p('_it.line')], ['/home/Documents/jars.py', 20]);
t.check('written down', p('_out.buf'), 'begin\nFir\n9\njars: IndexError: list index out of range\njars.py:20: stopped in <module>\n'); t.key('F5', 1); t.check('over', over(), true); t.check('as a crash', p('_done').slice(0, 13), 'Crashed after');
t.key('F7'); held('F7 begins at the first line', 'line 1'); t.key('F7'); held('import', 'line 2'); t.key('F7'); held('a class is one line', 'line 7'); t.key('F5', 1); over();
line(12); t.key('F9', 1); t.wait(300); t.type('here > 10 and jar.name != None'); t.key('Enter'); t.wait(200); t.key('F5'); held('a condition', 'line 12'); t.check('it is true', [v('i'), v('here')], ['1', '31']); t.key('F9', 2); t.key('F5', 1); over();
line(11); t.key('F9'); t.key('F7'); held('from the beginning', 'line 1'); line(1); t.key('Enter'); t.key('Enter'); t.wait(200); t.key('F5'); held('a dot goes with its line, also for a program that runs', 'line 13'); t.check('it is that line', [v('i'), v('here'), p('_it.line')], ['0', undefined, 13]); t.key('F7'); held('and the next', 'line 14'); t.check('has a value', v('here'), '9'); t.shot('moved'); t.key('F5', 1); over(); t.key('s', 2); t.wait(300);
open('wrong.py'); t.key('F5'); t.check('a mistake in the text', over(), true); t.wait(300); t.shot('wrong'); t.check('is told as ever', p('_out.buf').indexOf('SyntaxError: invalid syntax') > 0, true);
open('asks.py'); t.key('F7'); t.wait(1500); t.shot('asks'); t.key('F4', 4); t.wait(600);
open('terminal'); t.type('cd Documents; python clock.py &\n'); t.wait(1500); t.key('Escape'); t.launch('monitor'); var mx = t.x, my = t.y; t.wait(1300);
function on() { return m('_items', 2).some(function (i) { return i.title === 'Python' && i.pid === m('_pick'); }); } for (var i = 0; i < 40 && !on(); i++) t.key(i < 20 ? 'ArrowDown' : 'ArrowUp');
t.check('Python in Monitor', on(), true); t.h.click(mx + 640 - 276 + 60, my + 500 - 44 + 15); t.wait(); held('it can be looked into', 'Paused'); t.wait(400); t.shot('running');
t.check('where it is', [p('_path'), p('_it.file'), p('_it.k.frames', 4).map(function (f) { return f.f.name; })], ['/home/Documents/clock.py', '/home/Documents/clock.py', ['wait', '<module>']]); t.check('what it has', +v('ticks') > 5, true); t.check('not line by line', p('_it.k.by_line'), false);
t.key('F7'); t.wait(200); t.check('so F7 does nothing', p('_it.held'), true); t.key('F5'); t.wait(300); t.check('it goes on', p('_it.held'), false); t.key('F4', 4); t.wait(300);
t.done();
