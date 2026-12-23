'use strict';
// CSS: the cases in tests/web/css/*.dat (formats: see css_run.tlw), random garbage, random changes to random pages
// (also with shadow trees) compared with a full update, random motion that must leave nothing behind, and a time limit. node tests/web/css.test.js [seed]
var fs = require('fs'), path = require('path'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var root = path.join(__dirname, '../..'), seed = String(+process.argv[2] || 1), img = C.compile('tests/web/css_run.tlw'), bad = 0, said = [];
function run(args, check, limit) {
  var r = U.run(img, { args: args, root: root, check: check, limit: limit || 120000 }), out = Buffer.from(r.out, 'latin1').toString('utf8').trim().split('\n'), last = out[out.length - 1];
  if (r.error || r.code) { bad++; console.log('FAIL ' + args.join(' ').slice(0, 100) + (check ? ' (checked)' : '') + '\n' + out.slice(0, 60).join('\n') + (r.error ? '\n' + r.error + '\n' + r.trace.join('\n') : '')); }
  return { last: last, out: out };
}
var files = fs.readdirSync(path.join(__dirname, 'css')).filter(function (f) { return /\.dat$/.test(f); }).map(function (f) { return '/tests/web/css/' + f; });
said.push(run(['cases'].concat(files), false).last);
run(['cases'].concat(files), true);
said.push(run(['fuzz', seed, '60'], true).last);
said.push(run(['change', seed, '80'], false).last);
run(['change', String(+seed + 5000), '8'], true);
said.push(run(['trees', seed, '60'], false).last);
run(['trees', String(+seed + 5000), '8'], true);
said.push(run(['motion', seed, '30'], false).last);
run(['motion', String(+seed + 5000), '6'], true);
var b = run(['bench', '5000'], false).out, ms = +(/all again ([\d.]+) ms/.exec(b.join('\n')) || [0, 1e9])[1], hover = +(/hover elsewhere ([\d.]+) ms/.exec(b.join('\n')) || [0, 1e9])[1];
if (ms > 400 || hover > 60) { bad++; console.log('FAIL too slow (limits 400 and 60 ms, generous because the machine may be busy)\n' + b.join('\n')); }
said.push('5000 elements in ' + ms + ' ms, a hover in ' + hover + ' ms');
console.log(said.join('; ')); process.exit(bad ? 1 : 0);
