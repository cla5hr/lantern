'use strict';
// Finds a way through levels of Neap and writes it into apps/neap/levels.txt:
//   node tests/os/games_neap.js [all | number...]    without numbers: levels that have no way yet, or whose way no longer works
// Says for every level how long it takes, how often the tide turns, and whether it can be done without turning it.
var fs = require('fs'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), FILE = 'apps/neap/levels.txt';
function run(args) { var r = U.run(C.compile('tests/os/games_neap.tlw'), { args: args.map(String), limit: 50000 }); if (r.error) throw new Error(r.error + '\n' + r.trace.join('\n')); return r.out.trim().split('\n'); }
function replay() { return run(['replay']).map(function (l) { var p = l.split(' ').map(Number); return { no: p[0], out: p[1] === 2, pearl: p[2] === 1, steps: p[3], turns: p[4], plats: p[5] }; }); }
module.exports = { run: run, replay: replay, FILE: FILE };
if (require.main === module) {
  var want = process.argv.slice(2), now = replay();
  now.forEach(function (l) {
    if (want.length && want[0] !== 'all' ? want.indexOf(String(l.no)) < 0 : l.out && l.pearl && !want.length) return;
    var a = run(['solve', l.no]), found = /^[a-l]+$/.test(a[0]), dry = found ? run(['solve', l.no, 'dry', 300])[0] : '';
    console.log(String(l.no).padStart(2), found ? a[1] : a[0], /^[a-l]+$/.test(dry) ? '(needs no tide)' : /limit/.test(dry) ? '(dry: not known)' : '');
    if (found) { var n = 0; fs.writeFileSync(FILE, fs.readFileSync(FILE, 'utf8').split('\n').map(function (q) { return q[0] === '>' && ++n === l.no ? '> ' + a[0] : q; }).join('\n')); }
  });
  now = replay(); console.log(now.filter(function (l) { return l.out && l.pearl; }).length + ' of ' + now.length + ' levels have a way that works');
}
