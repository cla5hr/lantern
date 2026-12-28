'use strict';
// cc on the whole computer, in its terminal: programs are written, compiled, started, they crash, they open windows. -v tells more.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, fs = require('fs'), path = require('path'), n = 0, bad = 0, talk = process.argv[2] === '-v';
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exitCode = 1; return; }
  var h = new H(img, { limit: 55000 }), files = {}, no = 0;
  h.m.o.onFile = function (name, parts) { files[name] = Buffer.concat(parts.map(function (p) { return Buffer.from(p); })).toString(); };
  // A line for the shell; what it prints comes back through `give`. The code of the last command stands at its end.
  function sh(line, ms) { var f = 'o' + (++no) + '.txt', t = Date.now(); h.type('{ ' + line + '; echo "[$?]"; } > /tmp/' + f + ' 2>&1; give /tmp/' + f + '\n'); if (!h.until(function () { return files[f] !== undefined; }, ms || 15000)) { h.shot('build/c_machine.png'); ok(false, 'no answer to ' + line + ' (build/c_machine.png)'); return ''; } if (talk) console.log('$ ' + line + '   ' + (Date.now() - t) + ' ms\n' + files[f]); return files[f]; }
  function bring(name, text) { h.m.give(new Uint8Array(Buffer.from(name)), new Uint8Array(Buffer.from(text)), 500, 300); h.wait(300); }
  function is(line, want) { var got = sh(line); ok(got === want, line + '\n  gives ' + JSON.stringify(got) + '\n  not   ' + JSON.stringify(want)); }
  h.wait(1500); h.click(773, 108); h.wait(200);
  bring('hello.c', '#include <stdio.h>\nint main(int argc, char **argv) { int i; printf("Hello"); for (i = 1; i < argc; i++) printf(", %s", argv[i]); printf("!\\n"); return argc; }\n');
  bring('a.c', '#include "b.h"\n#include <stdio.h>\nint main(void) { char s[50]; while (fgets(s, 50, stdin)) printf("%d %s", twice(s[0] - 48), s); return 0; }\n'); bring('b.c', '#include "b.h"\nint twice(int n) { return n * 2; }\n'); bring('b.h', 'int twice(int);\n');
  bring('wrong.c', 'int main(void) {\n    int n = 1\n    return n;\n}\n');
  bring('fall.c', '#include <stdlib.h>\nstatic int deep(int *p) { return *p; }\nint main(void)\n{\n    return deep((int *)4);\n}\n');
  bring('disk.c', fs.readFileSync(path.join(__dirname, 'programs/files.c'), 'utf8')); bring('disk.txt', fs.readFileSync(path.join(__dirname, 'programs/files.out'), 'latin1').replace(/\r/g, ''));
  bring('sys.c', '#include <stdio.h>\n#include <time.h>\n#include <unistd.h>\n#include <stdlib.h>\nint main(void) { time_t t = time(0); char b[80]; int i; strftime(b, 80, "%Y", localtime(&t)); fprintf(stderr, "error\\n"); printf("%d %d\\n", atoi(b) > 2024, isatty(1)); getcwd(b, 80); puts(b); usleep(20000); for (i = 0; i < 3000; i++) printf("line %d of many\\n", i); return 0; }\n');
  bring('large.c', require('./speed.js').text(400));
  h.double(57, 320); h.wait(1200);
  sh('cd Downloads');
  is('cc run hello.c you "and me"', 'Hello, you, and me!\n[3]\n');
  ok(/^hello.lx: \d+ bytes code/.test(sh('cc build hello.c')), 'cc build'); is('./hello.lx', 'Hello!\n[1]\n'); is('cc build -w a.c b.c -o ab.lx > /dev/null; seq 3 | ./ab.lx', '2 1\n4 2\n6 3\n[0]\n');
  is('cc run wrong.c', 'wrong.c:3:5: error: expected \';\' but found \'return\'\n        return n;\n        ^\n[1]\n');
  var f = sh('cc run fall.c'); ok(/^fall\.c:2: stopped in deep/.test(f) && /\[101\]/.test(f), 'a crash should tell where: ' + f);
  is('mkdir d; cd d; cc run ../disk.c > out; cmp=$(cat out ../disk.txt | sort | uniq -u); echo "<$cmp>"; cd ..', '<>\n[0]\n');
  f = sh('cc run sys.c | tail -n 1; cc run sys.c 2> /dev/null | head -n 2'); ok(f === 'error\nline 2999 of many\n1 0\n/home/Downloads\n[0]\n' || f === 'line 2999 of many\n1 0\n/home/Downloads\n[0]\n', 'pipes, time, folders: ' + f);
  is('echo "int main(void) { return 7; }" > x.c; cc x.c 2> /dev/null; cc check x.c; cc run x.c', 'x.c is fine\n[7]\n');
  // the example: a window that moves and is heard; the editor starts C with F5
  h.type('cc run /sys/share/c/examples/pond.c\n'); for (var k = 0; k < 60 && !h.output.some(function (l) { return /^start \d+ \S*pond/.test(l); }); k++) h.wait(250); h.wait(700); var p = h.presented, tape = h.samples.tape.length; h.click(512, 330); h.wait(500); ok(h.presented - p > 480 * 320 * 20 && h.samples.tape.length === tape + 1, 'the pond: ' + (h.presented - p) + ' pixels, ' + (h.samples.tape.length - tape) + ' sounds'); if (talk) h.shot('build/c_machine.png'); h.key('Escape'); h.wait(300);
  // how long it takes: the compiler for Tallow is large, but the largest C program here is what tests/c/speed.js makes
  f = sh('cc build --time large.c'); ok(/functions/.test(f) && /\[0\]\n$/.test(f), 'large.c: ' + f); is('./large.lx', require('./speed.js').result(400) + '\n[0]\n');
  ok(!h.output.some(function (l) { return /HALT|MEMORY|panic/i.test(l); }), h.output.join('\n'));
  console.log((n - bad) + ' of ' + n + ' checks of cc on the computer passed; ' + (f.match(/\d+ ms/) || ['?'])[0] + ' for ' + (require('./speed.js').text(400).split('\n').length) + ' lines'); process.exitCode = bad ? 1 : 0;
});
