'use strict';
// Runs jobs of switchback_plan.tlw (and switchback_look.tlw, switchback_examples.tlw), three at a time, for games_switchback_plan.test.js and games_switchback_look.test.js.
var cp = require('child_process'), fs = require('fs'), n = 0, bad = 0, left = 0, jobs = [], what = '';
// The twelve roads of the game look as they always did: points, land and three pictures of each. After a wanted change put the new sums here.
var SUMS = ['3fb5953b e0c489b4 66c2e2c1 fcb8dceb 4875859e', 'f2d60a38 a3525e99 bd7d1e20 bb16dfe9 36eb0acc', '36f5fca1 b7f096dc 8ac80740 b40fe2e0 37bd0cc9', '9a665f04 8e0711af 4f85f211 84151557 ee9be402', 'c70ec877 8d8afcd0 e1a8b604 069254e6 1f530253', 'd09aef93 32a9a907 3e04f53d 469c7b68 2602252d',
  'e97e811b d2dfd2c5 00279c64 b79da95b ab190a62', '4f031ca0 a041d71b 9d867127 6f4fafb2 b875017f', '7f12b5db 419281a0 295723ad d52aee7c 6c9e79b4', '20916380 79d79f35 1bf35b78 ed243b3d 9fc18cf2', 'a712806c 832e1849 c638a6ce 3877761d 68a6a953', 'f90dc1cb b03a0308 2fab77aa 1b7f86e2 d40cd08c'];
function next() {
  var j = jobs.shift(); if (!j) return; left++; var checked = j[0] === 'checked', sums = j[0] === 'sums', ex = j[0] === 'examples', a = ex ? ['tools/tlw.js', 'run', '--root', 'build/tmp-games', 'tests/os/switchback_examples.tlw', '/roads'] : ['tools/tlw.js', 'run'].concat(checked ? ['--check'] : [], ['--limit', '200000', sums ? 'tests/os/switchback_look.tlw' : 'tests/os/switchback_plan.tlw'], checked ? j.slice(1) : j), out = '', t = Date.now();
  var p = cp.spawn(process.execPath, a); p.stdout.on('data', function (d) { out += d; }); p.stderr.on('data', function (d) { out += d; });
  p.on('close', function (code) {
    var m = /(\d+) of (\d+) right, 0 problems/.exec(out), k = m ? +m[2] : 1, fine = code === 0 && !!m;
    if (sums) { m = out.trim().split('\n'); k = SUMS.length; fine = SUMS.every(function (s, i) { return m[i] && m[i].trim() === i + ' ' + s; }); }
    if (ex) { k = 3; fine = ['shoelace', 'postman', 'cricket'].every(function (f) { return fs.readFileSync('build/tmp-games/roads/' + f + '.road').equals(fs.readFileSync('apps/switchback/roads/' + f + '.road')); }); }      // the roads that come along are the ones that are written down there
    n += k; if (!fine) { bad++; console.log('FAIL ' + j.join(' ') + '\n' + out.slice(0, 3000)); } else if (process.argv[2] === '-v') console.log(j.join(' ') + ', ' + (Date.now() - t) + ' ms\n' + out);
    left--; next(); if (!left && !jobs.length) { console.log((n - bad) + ' of ' + n + ' checks passed: ' + what); process.exitCode = bad ? 1 : 0; }
  });
}
module.exports = function (list, name) { jobs = list; what = name; fs.mkdirSync('build/tmp-games', { recursive: true }); next(); next(); next(); };
