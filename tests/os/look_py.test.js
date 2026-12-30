'use strict';
// The debugger on the command line with programs in Python.   node tests/os/look_py.test.js [-v] [--show]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), ROOT = path.join(__dirname, '../..'), good = 0, bad = 0, show = process.argv.indexOf('--show') >= 0, files = {};
files['share/jars.py'] = ['class Jar:', '    """a jar"""', '    def __init__(self, name, pebbles):', '        self.name = name', '        self.pebbles = pebbles', '', 'def fullest(jars):', '    best = 0', '    most = 0', '    for i in range(len(jars)):',
  '        here = jars[i].pebbles', '        if here > most:', '            best = i', '    return best', '', 'def depth(n):', '    if n == 0:', '        return 0', '    return depth(n - 1) + 1', '',
  'total = 10 ** 20', "jars = [Jar('Ash', 9), Jar('Birch', 31), Jar('Fir', 5)]", "seen = {'a': 1.5, 2: (True, None)}", 'print(depth(300))', 'print(jars[fullest(jars)].name)', 'n = 0', 'while n < 3:', '    n += 1', 'try:', '    seen["b"]', 'except KeyError:', '    n = -n', 'print(jars[n].name, 7 // (n + 3))', ''].join('\n');
files['share/other.py'] = ['import helper', 'def twice(f, x):', '    def inner(y):', '        return f(y) * x', '    return inner(x)', 'print(twice(helper.more, 4))', 'print(sorted([3, 1, 2], key=lambda v: helper.more(v)))', 'def count():', '    for i in range(2):', '        yield i', 'for c in count():', '    print(c)', 'print(missing)', ''].join('\n');
files['share/helper.py'] = 'STEP = 1\ndef more(x):\n    y = x + STEP\n    return y\n'; files['share/wrong.py'] = 'print("a")\nif:\n';
files['share/busy.py'] = 'import time\nn = 0\nwhile True:\n    n += 1\n    if n % 1000 == 0: time.sleep(0.03)\n';
files['share/lost.py'] = ['import sys', 'class Odd(Exception): pass', 'KINDS = (KeyError, Odd)', 'def number(t):', '    return int(t)', 'def file():', '    with open(__file__) as f:', '        for l in f:', '            number(l)', 'def tidy():', '    try:', '        number("x")', '    finally:', '        print("tidy", len([i for i in range(3)]))',
  'def other():', '    try:', '        with open(__file__):', '            number("y")', '    except KINDS:', '        pass', '    except (IndexError, Odd) as e:', '        print(e)', 'def later():', '    try:', '        {}[1]', '    except KeyError as e:', '        number("z")', 'def caught():', '    for f in file, tidy, other, later:', '        try:', '            f()', '        except (Odd, ValueError):', '            pass',
  '    try:', '        try:', '            {}[1]', '        finally:', '            print("on")', '    except KINDS as e:', '        print("fine", e)', '    for i in 1, 2:', '        try: number("w")', '        finally: continue', '    f = file', '    if len(sys.argv) > 2 and f: number("v")', 'globals()[sys.argv[1]]()', ''].join('\n');
function run(script) {
  files['share/test'] = script.map(function (s) { return s[0] + '\n' + s.slice(1).map(function (l) { return '<' + l + '\n'; }).join(''); }).join('');
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/look_cmd.tlw', 'bin/look.lx': 'bin/look.tlw', 'bin/python.lx': 'bin/python.tlw', 'bin/cp.lx': 'bin/cp.tlw' }, { files: files });
  h.until(function () { return h.power; }, 100000);
  if (h.halted || !h.power) { bad++; console.log(h.output.slice(-40).join('\n')); }
  var out = h.output.filter(function (l) { return /^\| |^==/.test(l); }).map(function (l) { return l === '==' ? '==' : l.slice(2); }).join('\n').split('==\n');
  if (show) console.log(out.join('\n----\n'));
  return out;
}
function says(what, got, want) { var k = 0, miss = null; want.forEach(function (w) { var i = (got || '').indexOf(w, k); if (i < 0) { if (miss === null) miss = w; } else k = i + w.length; }); if (miss === null) good++; else { bad++; console.log('FAIL ' + what + ': "' + miss + '" is missing in\n' + got); } }
var o = run([
  ['cp /sys/share/jars.py /home/jars.py'], ['cp /sys/share/other.py /home/other.py'], ['cp /sys/share/helper.py /home/helper.py'], ['cp /sys/share/wrong.py /home/wrong.py'],
  ['look jars.py', 'stop 12', 'stop', 'over', 'go', 'vars', 'show jars[1].name', 'show here * 2 // 4 + len(jars)', 'show jars[0]', 'calls', 'call 1', 'show seen["a"] + 1', 'show seen[2][1] is None and not n', 'call 0', 'go', 'stop away', 'out', 'show total', 'over', 'go'],
  ['look jars.py', 'to 24', 'over', 'into', 'into', 'over', 'out', 'end'],
  ['look other.py', 'stop helper.py:3', 'go', 'vars', 'show STEP + x', 'calls', 'go', 'calls', 'stop away', 'to 10', 'vars', 'go', 'go'],
  ['look jars.py', 'stop 11 if jars[i].pebbles < 10 and i > 0', 'go', 'show i', 'show nothing', 'show 1 +', 'show jars[9]', 'show 1 // 0', 'show jars < 3', 'regs', 'stop 99', 'stop 2', 'end'],
  ['look wrong.py'], ['look none.py']
]);
var l = run([['cp /sys/share/lost.py /home/lost.py']].concat(['file', 'tidy', 'other', 'later', 'caught', 'caught 1'].map(function (w) { return ['look lost.py ' + w, 'stop 5 if t == "q" and t.none.at_all or t is None', 'go', 'calls', 'go']; })));
says('stops, variables, values', o[4], ['jars.py waits before its first line', '1  jars.py line 12', 'line 1 of jars.py, in <module>', 'line 12 of jars.py, in fullest', "jars = [Jar(name='Ash', pebbles=9), Jar(name='Birch'", 'here = 9', "'Birch'", '7\n', "Jar(name='Ash', pebbles=9)", '>  0  line 12', '1  line 25', '2.5', 'no variable of that name',
  'i = 1   (was 0)', 'here = 31   (was 9)', 'All stops are gone', 'line 26', 'total = 100000000000000000000', "seen = {'a': 1.5, 2: (True, None)}", '>  27  while n < 3', 'n = 0', 'It has crashed: ZeroDivisionError: integer division or modulo by zero. What stands behind the / is 0.', 'line 33 of jars.py', 'n = -3   (was 0)']);
says('over a call that calls itself, into, out', o[5], ['line 24 of jars.py', '>  25', 'line 8 of jars.py, in fullest', '>   9', '>  10', 'line 26 of jars.py']);
says('another file, inner functions', o[6], ['Stop 1: helper.py line 3, once that file is imported', 'line 3 of helper.py, in more', 'x = 4', '  5\n', '>  0  line 3 of helper.py, in more', '1  line 4 of other.py, in inner', '2  line 5 of other.py, in twice', '3  line 6 of other.py, in <module>', 'line 3 of helper.py', 'in <lambda>', 'NameError', 'That was its end.', 'ended with 1']);
says('conditions and mistakes', o[7], ['Stop 1: jars.py line 11 if', 'line 11 of jars.py', 'i = 2', '  2\n', 'no variable of that name', 'something is missing at the end', 'no such element', 'division by zero', "can't be compared", 'no machine instructions', 'Nothing happens on that line', 'Stop 2: jars.py line 3']);
['file, in file', 'tidy, in tidy', 'other, in other', 'later, in later'].forEach(function (w, i) { says('nobody catches it: ' + w, l[i + 1], ['It has crashed: ValueError', 'line 5 of lost.py, in number', '>  0  line 5 of lost.py, in number', '1  line ' + [9, 12, 18, 27][i] + ' of lost.py', '2  line 46 of lost.py, in <module>', 'ended with 1']); });
says('all are caught', l[5], ['tidy 3', 'on\n', 'fine 1\n', 'It has ended, with 0']); says('and one isn\'t', l[6], ['fine 1\n', 'It has crashed: ValueError', '>  0  line 5', '1  line 45 of', 'ended with 1']);
says('a text with a mistake', o[8], ['wrong.py", line 2', 'SyntaxError: invalid syntax', 'ended with 1']); says('no such file', o[9], ['ended with 1']);
if (process.argv.indexOf('-v') >= 0) o.forEach(function (p, i) { console.log('--- ' + i + '\n' + p); });
console.log('look with Python: ' + good + ' of ' + (good + bad) + ' conversations as they should be');
process.exitCode = bad ? 1 : 0;
