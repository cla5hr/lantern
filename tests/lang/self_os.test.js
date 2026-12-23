'use strict';
// tlw on the whole computer, in the terminal: begins, checks and runs programs, says where one crashed,
// and compiles itself there. The answers are read by selecting the text in the terminal.
var fs = require('fs'), path = require('path'), B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, L = require('./self_lib.js'), n = 0, bad = 0;
function ok(c, m, t) { n++; if (!c) { bad++; console.log('FAIL ' + m + (t !== undefined ? ': ' + JSON.stringify(t) : '')); } }
var CRASH = 'import "lib/std.tlw";\nstruct Box { items: Vec<i32> }\nfn pick(n: i32) -> i32 {\n    let list: [3]i32 = [1, 2, 3];\n    var sum = 0;\n    for i in 0..n { sum += list[i]; }\n    return sum;\n}\nfn worse(b: *Box) -> i32 { return b.items.get(7); }\nfn main(args: []str) -> i32 {\n    var b: Box;\n    if args.len > 0 { println(worse(&b)); }\n    println(pick(5));\n    return 0;\n}\n';
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exitCode = 1; return; }
  var h = new H(img, { log: null });
  // types a line, waits until the prompt is back, gives what stands in the terminal
  function says(line, ms) {
    h.type('clear\n'); h.wait(300); h.type(line + '\n'); h.wait(ms || 1500);
    h.down(188, 134); for (var i = 1; i < 5; i++) h.move(188 + i * 180, 134 + i * 125, 1); h.up(915, 640); h.clip = null; h.key('c', 2); h.until(function () { return h.clip !== null; }, 2000);
    var t = (h.clip || '').replace(/[ \t]+$/gm, '').split('\n'); t.shift(); h.click(900, 640); return t.join('\n').replace(/\n[^\n]*\u25b6[^]*$/, ''); // without the command and the next prompt
  }
  h.wait(2500); h.click(772, 108); h.wait(300); h.double(58, 320); h.wait(1500);
  var t = says('tlw new count tool; tlw new count; tlw check count; tlw run count -n 1 -u count.tlw');
  ok(t === 'count.tlw is ready. Start it with: tlw run count.tlw\ntlw: count.tlw is already there\ncount is fine\n// COUNT: A COMMAND LINE TOOL. START IT IN A TERMINAL: TLW RUN COUNT.TLW', 'new, check, run', t);
  h.type('cat > c.tlw\n'); h.wait(200); h.type(CRASH); h.wait(300); h.key('d', 2); h.wait(200);
  t = says('tlw run c.tlw; echo $?');
  ok(t === 'c: index 3 out of bounds, length 3\nc.tlw:6: stopped in pick\n    for i in 0..n { sum += list[i]; }\n101', 'where it crashed', t);
  t = says('tlw run c.tlw 1');
  ok(/^c: lib\/core\.tlw:\d+: Vec index 7 out of range, length 0\nlib\/core\.tlw:\d+: in Vec<i32>\.at\nlib\/core\.tlw:\d+: in Vec<i32>\.get\nc\.tlw:9: in worse\n    fn worse\(b: \*Box\) -> i32 \{ return b\.items\.get\(7\); \}\nc\.tlw:12: in main$/.test(t), 'a crash in the library', t);
  t = says('echo "fn main() { x }" > d.tlw; tlw run d.tlw; tlw c.tlw 2>&1 | head -n 1');
  ok(/^d\.tlw:1:\d+: error: /.test(t) && /\n +\^\nc: index 3/.test(t), 'a message', t);
  // itself: twice, and both like the one on the disk
  t = says('cd /sys/share/tallow; tlw build bin/tlw.tlw -o /tmp/one.lx; /tmp/one.lx build bin/tlw.tlw -o /tmp/two.lx; ls -l /tmp | grep lx; cat /tmp/one.lx > /home/a; cat /tmp/two.lx > /home/b', 4000);
  var size = L.theirs('bin/tlw.tlw').data.length, code = t.match(/(\d+) bytes code, (\d+) data/g) || []; ok(code.length === 2 && code[0] === code[1], 'compiles itself on the machine', t);
  h.key('F4', 4); h.wait(500);
  ok(!h.output.filter(function (l) { return /HALT|MEMORY|^crash/.test(l) && !/ \/tmp\/c\.lx: /.test(l); }).length, 'other crashes', h.output.filter(function (l) { return /HALT|MEMORY|^crash/.test(l); }));
  console.log('tlw in the terminal: ' + (n - bad) + ' of ' + n + ' checks passed (' + size + ' bytes)'); process.exitCode = bad ? 1 : 0;
});
