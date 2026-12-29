'use strict';
// Python on the whole computer: commands, pipes, the prompt with its history and Ctrl+C, the turtle with the clock, F5 in the Editor. -v tells
// more, --shots DIR keeps pictures. What programs say comes back through `give`.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, path = require('path'), n = 0, bad = 0, talk = process.argv.indexOf('-v') > 0, shots = process.argv.indexOf('--shots');
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exitCode = 1; return; }
  var h = new H(img, { limit: 55000 }), files = {}, no = 0;
  h.m.o.onFile = function (name, parts) { files[name] = Buffer.concat(parts.map(function (p) { return Buffer.from(p); })).toString(); };
  function sh(line, ms) { var f = 'o' + (++no) + '.txt', t = Date.now(); h.type('{ ' + line + '; echo "[$?]"; } > /tmp/' + f + ' 2>&1; give /tmp/' + f + '\n'); if (!h.until(function () { return files[f] !== undefined; }, ms || 20000)) return '(nothing after ' + line + ')'; if (talk) console.log(line + '  ' + (Date.now() - t) + ' ms\n' + files[f]); return files[f]; }
  function read(p) { var name = path.posix.basename(p); delete files[name]; h.type('give ' + p + '\n'); h.until(function () { return files[name] !== undefined; }, 5000); return files[name]; }
  function bring(name, text) { h.m.give(new Uint8Array(Buffer.from(name)), new Uint8Array(Buffer.from(text)), 500, 300); h.wait(300); }
  function is(line, want) { var got = sh(line); ok(got === want, line + '\n  gives ' + JSON.stringify(got) + '\n  not   ' + JSON.stringify(want)); }
  function shot(name) { if (shots > 0) h.shot(path.join(process.argv[shots + 1], name + '.png')); }
  h.wait(1500); h.click(773, 108); h.wait(200);
  bring('add.py', 'import sys\nimport helper\nprint(sys.argv[1:], helper.twice(sum(int(l) for l in sys.stdin)))\nsys.exit(3)\n'); bring('helper.py', 'def twice(x): return x * 2\n');
  bring('fall.py', 'def f(x):\n    return 1 / x\nf(0)\n'); bring('loop.py', 'import time\nn = 0\ntry:\n    while True: n += 1\nexcept KeyboardInterrupt: print("stopped", n > 1000)\ntime.sleep(100)\n');
  bring('disk.py', 'import os\nos.makedirs("d/e"); open("d/e/f.txt", "w").write("Grüße\\n" * 3)\nfor r in os.walk("d"): print(r)\nprint(os.path.getsize("d/e/f.txt"), open("d/e/f.txt").read().split(), os.getcwd()); os.rename("d/e/f.txt", "d/g"); os.rmdir("d/e"); print(os.listdir("d")); os.remove("d/g"); os.rmdir("d"); print(os.path.exists("d"))\ntry: open("/sys/x", "w")\nexcept OSError as e: print("no")\nfor i in range(3000):\n    open("many.txt", "w").write(str(i))\n    s = open("many.txt").read()\nprint(s)\n');
  bring('clock.py', 'import turtle, time\nt = turtle.Turtle(); t.color("red"); t.pensize(12); t.speed(8); t.fd(120)\nn = 0; t0 = time.monotonic()\ndef tick():\n    global n; n += 1; t.lt(20); t.fd(10)\n    if n < 12: turtle.ontimer(tick, 50)\n    else: turtle.bye()\nturtle.ontimer(tick, 50); turtle.mainloop()\nprint(n, 0.6 < time.monotonic() - t0 < 9)\n');
  bring('wrong.py', '# numbers\ndef average(numbers):\n    return sum(numbers) / len(numbers)\n\nprint(average([1, 2, 3]))\nprint(average([]))\n'); bring('ask.py', 'name = input("Name? ")\nopen("/tmp/name.txt", "w").write("Hello " + name)\n');
  h.double(57, 320); h.wait(1200); sh('cd Downloads');

  is('python -c "print(2 ** 100, \'ä\')"', '1267650600228229401496703205376 ä\n[0]\n'); is("echo 'print(6 * 7)' | python", '42\n[0]\n'); is("echo 'print(6 * 7)' | py -", '42\n[0]\n');
  is('seq 4 | python add.py "a b" c', "['a b', 'c'] 20\n[3]\n"); is('python disk.py', "('d', ['e'], [])\n('d/e', [], ['f.txt'])\n24 ['Grüße', 'Grüße', 'Grüße'] /home/Downloads\n['g']\nFalse\nno\n2999\n[0]\n");
  is('python fall.py', 'Traceback (most recent call last):\n  File "/home/Downloads/fall.py", line 3, in <module>\n    f(0)\n  File "/home/Downloads/fall.py", line 2, in f\n    return 1 / x\n           ~~^~~\nZeroDivisionError: division by zero\n[1]\n');
  is('python nothing.py', "python: can't open file '/home/Downloads/nothing.py': [Errno 2] No such file or directory\n[2]\n"); is('python -c "x = "', '  File "<string>", line 1\n    x = \n        ^\nSyntaxError: invalid syntax\n[1]\n');
  is('python -c "print(1, end=\'\')" | cat; python --version | head -n 1', '1Python 3.12.0 (Lantern)\n[0]\n'); is('python -c "for i in range(100000): print(i)" | head -n 2', '0\n1\n[0]\n');

  h.type('{ python loop.py; echo "[$?]"; } > /tmp/l.txt 2>&1\n'); h.wait(1500); h.key('c', 2); h.wait(700); h.key('c', 2); h.wait(700); var l = read('/tmp/l.txt'); ok(/^stopped True\nTraceback[^]*KeyboardInterrupt\n/.test(l), 'Ctrl+C: ' + l);

  // the prompt
  h.type('python\n'); h.wait(900); h.type('log = []\n6 * 7\nlog.append(_)\nfor i in range(3):\nlog.append(i * i)\n\ndef f(x):\nif x:\nreturn "yes"\nreturn "no"\n\nlog.append(f(0))\n1 / 0\nlog.append("on")\n');
  h.wait(300); h.key('ArrowUp'); h.key('ArrowUp'); h.key('ArrowUp'); h.type('\n'); h.wait(200); shot('prompt');
  h.type('while True: pass\n\n'); h.wait(600); h.key('c', 2); h.wait(400); h.type('half a line'); h.key('c', 2); h.wait(200); h.type('name = input("? ")\n'); h.wait(300); h.type('Ada\nlog.append(name)\nimport time; time.sleep(100)\n'); h.wait(400); h.key('c', 2); h.wait(400);
  h.type('n = open("/tmp/p.txt", "w").write(repr(log))\nexit(4)\n'); h.wait(500); h.type('echo " $?" >> /tmp/p.txt\n'); h.wait(300); ok(read('/tmp/p.txt') === "[42, 0, 1, 4, 'no', 'on', 'no', 'Ada'] 4\n", 'the prompt: ' + files['p.txt']);
  h.type('python\n'); h.wait(600); h.key('d', 2); h.wait(400); is('echo back', 'back\n[0]\n');

  // the turtle: a window that opens, moves on by the clock and closes itself
  function red() { var c = 0; for (var y = 100; y < h.m.height - 60; y += 2) for (var x = 0; x < h.m.width; x += 2) if ((h.pixel(x, y) & 0xFFFFFF) === 0x0000FF) c++; return c; }
  h.type('python clock.py > /tmp/c.txt; give /tmp/c.txt\n'); h.wait(300); var most = 0; for (var i = 0; i < 100 && files['c.txt'] === undefined; i++) { h.wait(60); var r = red(); if (r > most) { most = r; shot('turtle'); } }
  ok(files['c.txt'] === '12 True\n' && most > 200, 'the turtle and the clock: ' + files['c.txt'] + ', ' + most + ' red points'); ok(red() === 0, 'its window is gone');

  // F5 in the Editor: the mistake is shown, and the cursor stands where it is, in the function
  h.type('editor wrong.py\n'); h.wait(1500); h.key('F5'); h.wait(1500); shot('editor'); h.key('Home'); h.type('#here '); h.key('s', 2); h.wait(400); h.key('w', 2); h.wait(300); h.key('F4', 4); h.wait(500);
  h.click(640, 420); h.wait(200); ok(/\n    #here return sum/.test(read('wrong.py')), 'the Editor goes to the mistake: ' + files['wrong.py']);
  h.type('editor ask.py\n'); h.wait(1500); h.key('F5'); h.wait(1500); shot('ask'); h.type('Grace\n'); h.wait(500); shot('asked'); ok(read('/tmp/name.txt') === 'Hello Grace', 'a program that asks: ' + files['name.txt']);
  // from the launcher: a terminal with the prompt, and its title
  h.key('F4', 4); h.wait(500); h.key('Meta'); h.wait(300); h.type('python'); h.wait(200); h.key('Enter'); h.wait(2500); shot('launched'); h.type('n = open("/tmp/m.txt", "w").write("from the launcher")\nexit()\n'); h.wait(700); ok(read('/tmp/m.txt') === 'from the launcher', 'Python from the launcher: ' + files['m.txt']);
  ok(!h.output.some(function (l) { return /HALT|MEMORY|panic|crash/i.test(l); }), h.output.join('\n'));

  // a .py in a link: it runs in the terminal of the machine for visitors
  var L = require('../../host/link.js'), text = 'name = input("Who are you? ")\nopen("v.txt", "w").write("Hi " + name)\n';
  h = new H(img, { limit: 55000, link: { base: L.HOME, file: { state: 1, name: 'hello.py', data: new Uint8Array(Buffer.from(text)) }, ask: function () {} } });
  h.m.o.onFile = function (name, parts) { files[name] = Buffer.concat(parts.map(function (p) { return Buffer.from(p); })).toString(); };
  h.wait(3500); shot('visit'); h.key('Enter'); h.wait(2500); h.type('Bo\n'); h.wait(600); shot('visited'); ok(read('/home/Desktop/v.txt') === 'Hi Bo', 'a visit: ' + files['v.txt']);
  console.log((n - bad) + ' of ' + n + ' checks of Python on the computer passed'); process.exitCode = bad ? 1 : 0;
});
