'use strict';
// Writes what the programs here should print, with a real Python 3.12 (`python`). The tests don't need it: only for new programs.
//   node tests/py/make.js programs | errors | syntax
// gen/lines.py SEED N and gen/programs.py SEED N, gen/attributes.py SEED N invent programs; the random_… ones are from there.
var fs = require('fs'), path = require('path'), cp = require('child_process'), T = require('./run.js'), what = process.argv[2];
function real(name, src, stdin) {
  fs.writeFileSync(path.join(T.dir, name), src);
  var r = cp.spawnSync('python', T.calm(name).concat([name]), { cwd: T.dir, input: stdin || '', encoding: 'utf8', maxBuffer: 1 << 26, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1', PYTHONHASHSEED: '0', NO_COLOR: '1' }) });
  return { out: r.stdout.replace(/\r/g, ''), err: r.stderr.replace(/\r/g, ''), code: r.status };
}
function put(file, s) { fs.writeFileSync(path.join(__dirname, file), s); }
if (what === 'programs') fs.readdirSync(path.join(__dirname, 'programs')).filter(function (f) { return /\.py$/.test(f); }).forEach(function (f) {
  put('programs/' + f.replace(/py$/, 'out'), T.whole(real(f, fs.readFileSync(path.join(__dirname, 'programs', f), 'utf8')))); console.log(f);
});
else if (what === 'errors') put('errors.out', T.parts('errors.txt').map(function (p, i) { return '#--- ' + i + '\n' + T.whole(real('e.py', p, 'line1\nline2\n')); }).join(''));
else if (what === 'syntax') put('syntax.out', real('syntax.py', fs.readFileSync(path.join(__dirname, 'syntax.py'), 'utf8'), fs.readFileSync(path.join(__dirname, 'syntax.txt'), 'utf8')).out);
else console.log('programs, errors or syntax?');
