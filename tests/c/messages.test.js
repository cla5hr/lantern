'use strict';
// What `cc check` says about programs with mistakes. messages.txt: the program, ---, the answer, ===. With --write it keeps the answers of now.
var fs = require('fs'), path = require('path'), os = require('os'), cc = require('../../tools/cc.js'), FILE = path.join(__dirname, 'messages.txt'), write = process.argv[2] === '--write';
var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-c-')), good = 0, all = 0, out = [];
fs.readFileSync(FILE, 'utf8').replace(/\r/g, '').split('\n===\n').forEach(function (t) {
  if (!t.trim()) return; var k = t.indexOf('\n---\n'), text = k < 0 ? t : t.slice(0, k), want = k < 0 ? '' : t.slice(k + 5).trim(); all++;
  fs.writeFileSync(path.join(dir, 'e.c'), text + '\n');
  var r = cc.cc(['check', 'e.c'], { cwd: cc.here(dir), ram: 32 << 20, interp: true }), got = (r.out + r.log).trim().replace(/[ \t]+$/gm, '');
  if (write) out.push(text + '\n---\n' + got); else if (got === want) good++; else console.log('---- ' + text + '\nsays\n' + got + '\ninstead of\n' + want);
});
fs.rmSync(dir, { recursive: true });
if (write) fs.writeFileSync(FILE, out.join('\n===\n') + '\n');
else { console.log('messages of cc: ' + good + ' of ' + all + ' as they should be'); process.exitCode = good === all ? 0 : 1; }
