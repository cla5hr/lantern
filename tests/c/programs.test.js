'use strict';
// The C programs in tests/c/programs: compiled by our compiler, run, and compared with NAME.out. A folder is one program
// of several files. node tests/c/programs.test.js [NAME...] [--write: keep what they print now]
var fs = require('fs'), path = require('path'), os = require('os'), cc = require('../../tools/cc.js'), DIR = path.join(__dirname, 'programs');
var args = process.argv.slice(2), write = args.indexOf('--write') >= 0, only = args.filter(function (a) { return a[0] !== '-'; }), good = 0, all = 0;
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-c-'));
fs.readdirSync(DIR).sort().forEach(function (f) {
  var name = f.replace(/\.c$/, ''), full = path.join(DIR, f), many = fs.statSync(full).isDirectory(); if (!many && !/\.c$/.test(f) || only.length && only.indexOf(name) < 0) return;
  // what it prints may hold its own path: the last part only
  var files = many ? fs.readdirSync(full).filter(function (x) { return /\.c$/.test(x); }).sort().map(function (x) { return cc.here(path.join(full, x)); }) : [cc.here(full)];
  var out = '', b = cc.build(['-w'].concat(many ? ['-I', cc.here(full)] : [], files)), why = '', wantFile = path.join(DIR, name + '.out'); all++;
  if (!b.img) why = b.log;
  else [false, true].forEach(function (interp) {      // translated, and step by step
    if (interp && /^(math|scanf|printf|stdlib|wide)$/.test(name)) return;       // too much work for that
    var r = cc.run(b.img, { args: ['one', 'two'], cwd: cc.here(tmp), ram: 64 << 20, interp: interp, limit: 60000, stdin: 'some input\n12 34\n', log: function (x) { out += Buffer.from(x); } }), got = r.out + (r.code ? 'code ' + r.code + '\n' : '');
    if (r.error) why = r.error + '\n    at ' + r.trace.join('\n    at ');
    else if (write && !interp) fs.writeFileSync(wantFile, got, 'latin1');
    else { var want = fs.existsSync(wantFile) ? fs.readFileSync(wantFile, 'latin1').replace(/\r/g, '') : 'nothing\n'; if (got !== want) { var g = got.split('\n'), w = want.split('\n'), i = 0; while (g[i] === w[i]) i++; why = 'line ' + (i + 1) + (interp ? ' without the translator' : '') + ': ' + g[i] + '\n    instead of ' + w[i]; } }
  });
  if (why) console.log(name + ': ' + why); else good++;
});
fs.rmSync(tmp, { recursive: true });
console.log('C programs: ' + good + ' of ' + all + ' give what they should');
process.exitCode = good === all ? 0 : 1;
