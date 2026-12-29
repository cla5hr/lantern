'use strict';
// What Python must survive: endless recursion, a full memory, much garbage, sources that are nonsense; and the same programs again with every
// access to memory checked and with a collector that runs as often as it can. [seed] [how many broken sources]
var fs = require('fs'), path = require('path'), T = require('./run.js'), seed = +process.argv[2] || 7, many = +process.argv[3] || 700, n = 0, bad = 0, dir = path.join(__dirname, 'programs');
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function is(name, src, want, o) { var r = T.text('l.py', src, o); ok(T.whole(r) === want, name + ', ' + T.differ(want, T.whole(r))); }

is('recursion', 'def f(n): return f(n + 1)\ntry: f(0)\nexcept RecursionError as e: print(e)\ndef g(n): return 0 if n == 0 else 1 + g(n - 1)\nprint(g(900))\n', 'maximum recursion depth exceeded\n900\n');
is('recursion through methods, sorting and texts', 'class A:\n    def __repr__(self): return repr(self)\n    def __eq__(self, o): return self == o\n    def __lt__(self, o): return sorted([A(), A()])\n    def __getattr__(self, n): return getattr(self, n + "x")\n    def __call__(self): return self()\n    def __add__(self, o): return self + o\n    def __iter__(self): return iter(self)\n    def __hash__(self): return hash(self)\n    def __bool__(self): return bool(self)\n' +
  'for f in (lambda: repr(A()), lambda: A() == A(), lambda: sorted([A(), A()]), lambda: A().q, lambda: A()(), lambda: A() + 1, lambda: list(A()), lambda: {A(): 1}, lambda: not A(), lambda: f"{A()}"):\n    try: f()\n    except RecursionError as e: print("deep", end=" ")\nprint()\n', 'deep '.repeat(10) + '\n');
is('things inside themselves', 'a = []; a.append(a); d = {1: a}; d[2] = d; print(a, d)\nx = []\nfor i in range(100000): x = [x]\ntry: repr(x)\nexcept RecursionError: print("deep")\ntry: x == [x]\nexcept RecursionError: print("deep")\ndel x\nprint("alive")\n', '[[...]] {1: [[...]], 2: {...}}\ndeep\ndeep\nalive\n');
is('a source nested too deeply', 'for a, b in ("(", ")"), ("[", "]"), ("-", ""), ("f(", ")"), ("not ", ""), ("lambda: ", ""), ("1 if 1 else ", ""), ("x.y(", ")"), ("2 ** ", ""), ("f\'{", "}\'"):\n    try: compile(a * 50000 + "1" + b * 50000, "x", "eval"); print("fine")\n    except (SyntaxError, RecursionError, MemoryError) as e: print("no", end=" ")\nprint()\n' +
  's = "".join(" " * i + "if 1:\\n" for i in range(2000)) + " " * 2000 + "pass\\n"\ntry: compile(s, "x", "exec")\nexcept (IndentationError, RecursionError) as e: print(e.args[0])\n', 'no no no no no no no no no no \ntoo many levels of indentation\n');
var small = { ram: 48 << 20, limit: 50000 };
// max(…): what a place in a frame held last lives until the place is used again
is('a list without end', 'l = []\ntry:\n    while True: l.append([0] * 1000)\nexcept MemoryError as e: print("full", len(l) > 1000)\nl = None; max(1, 2, 3, 4)\nfor i in range(50000): x = [i, [i], str(i)]; print(end="")\nl = [[1] * 1000 for i in range(3000)]\nprint(sum(l[-1]))\n', 'full True\n1000\n', small);
is('a text without end', 's = "ab"\ntry:\n    while True: s = s + s\nexcept MemoryError: print("full", len(s) > 1000000)\ns = None\nfor f in (lambda: [0] * 10 ** 9, lambda: "x" * 10 ** 10, lambda: 1 << 10 ** 10, lambda: bytes(10 ** 10), lambda: list(range(10 ** 9)), lambda: "%1000000000d" % 1, lambda: "{:999999999}".format(1), lambda: 7 ** 10 ** 9):\n    try: f()\n    except (MemoryError, OverflowError): print("full", end=" ")\nprint()\n', 'full True\n' + 'full '.repeat(8) + '\n', small);
is('not caught', 'l = []\nwhile True: l.append([0] * 100000)\n', '---- messages\nTraceback (most recent call last):\n  File "l.py", line 2, in <module>\n    while True: l.append([0] * 100000)\n                         ~~~~^~~~~~~~\nMemoryError\n---- code 1\n', small);
is('garbage in circles', 'class N: pass\nfor i in range(400000):\n    a = N(); b = N(); a.b = b; b.a = a; a.l = [a, i, "text %d" % i]\nd = {}\nfor i in range(300000): d[i % 1000] = [i] * 20\ndef g():\n    try:\n        while True: yield [0] * 50\n    finally: pass\nfor i in range(20000): next(g())\nprint(len(d))\n', '1000\n', small);
is('an endless loop with exceptions', 'n = 0\nfor i in range(300000):\n    try: [][i]\n    except IndexError as e: n += 1; keep = e\nprint(n, keep)\n', '300000 list index out of range\n', small);

// broken sources: pieces of the programs, cut, doubled and mixed. Python may say what it likes, but it has to go on
var all = fs.readdirSync(dir).filter(function (f) { return /\.py$/.test(f); }).map(function (f) { return fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, ''); });
function rnd(k) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % k; }
var signs = '()[]{}:,.=+-*/%@!<>~^|&"\'\\\n\t #0x1e_;aéß\u{1F600}\0f{', parts = [];
for (var i = 0; i < many; i++) {
  var s = all[rnd(all.length)], lines = s.split('\n'), at = rnd(lines.length), t = Array.from(lines.slice(at, at + 1 + rnd(14)).join('\n').slice(0, 1500));
  for (var k = 1 + rnd(5); k > 0; k--) {
    var p = rnd(t.length + 1), m = rnd(5), piece = Array.from(signs)[rnd(Array.from(signs).length)];
    if (m === 0) t.splice(p, 1 + rnd(8)); else if (m === 1) t.splice(p, 0, piece); else if (m === 2) t[p] = piece; else if (m === 3) t.splice(p, 0, ...t.slice(p, p + rnd(12))); else { var w = lines[rnd(lines.length)]; t.splice(p, rnd(3), ...Array.from(w.slice(rnd(w.length + 1)))); }
  }
  parts.push(t.join('').replace(/\x01/g, ' '));
}
var driver = 'import sys, warnings\nwarnings.simplefilter("ignore")\nn = [0, 0]\nfor part in sys.stdin.read().split("\\x01"):\n    try: compile(part, "x", "exec"); n[0] += 1\n    except (SyntaxError, ValueError, RecursionError) as e: n[1] += 1; str(e); repr(e.text) if isinstance(e, SyntaxError) else 0\nprint(*n)\n';
var r = T.text('broken.py', driver, { stdin: parts.join('\x01') }), got = r.out.trim().split(' ').map(Number);
ok(!r.fault && !r.err && got[0] + got[1] === parts.length, 'broken sources: ' + (r.fault || r.err || r.out)); var broken = got;
var r2 = T.text('broken.py', driver, { stdin: parts.slice(0, 150).join('\x01'), check: true }); ok(!r2.fault && !r2.err, 'broken sources with memory checks: ' + (r2.fault || r2.err));
// and some of them are run: no loops in these pieces are long enough to matter, and time is limited
parts.slice(0, 40).forEach(function (p, i) { var r = T.text('p.py', p, { limit: 3000 }); ok(!r.fault || /time limit/.test(r.fault), 'broken program ' + i + ': ' + r.fault + '\n' + p); });

['basic', 'classes', 'containers', 'flow', 'strings', 'patterns', 'tools', 'dataclass', 'random_1', 'random_2', 'random_lines'].forEach(function (f) {
  var src = fs.readFileSync(path.join(dir, f + '.py'), 'utf8'), want = fs.readFileSync(path.join(dir, f + '.out'), 'utf8').replace(/\r/g, ''), name = f + '.py', r = T.text(name, src, { check: true });
  ok(T.whole(r) === want, f + ' with memory checks, ' + T.differ(want, T.whole(r)));
  r = T.run(['--collect'].concat(T.calm(name), [name])); ok(T.whole(r) === want, f + ' with a busy collector, ' + T.differ(want, T.whole(r)));
});
console.log((n - bad) + ' of ' + n + ' checks of the limits of Python passed; ' + parts.length + ' broken sources, ' + broken[1] + ' of them refused'); process.exitCode = bad ? 1 : 0;
