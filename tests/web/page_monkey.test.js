'use strict';
// Random clicks, keys, drags, zooms and page changes on the built-in sites, with memory checks. A bad round
// leaves its steps in build/tmp-net (for page_run.tlw).   node tests/web/page_monkey.test.js [SEED [ROUNDS [plain]]]
var U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js'), netsim = require('../../host/netsim.js'), fs = require('fs'), path = require('path');
process.chdir(path.join(__dirname, '../..'));
var seed = +process.argv[2] || 1, rounds = +process.argv[3] || 4, x = seed * 7919, dir = 'build/tmp-net/monkey-' + process.pid;
process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); });
function rnd(n) { x = (x * 1103515245 + 12345) & 0x7fffffff; return (x >> 8) % n; }
function pick(a) { return a[rnd(a.length)]; }
var pages = ['wickfinder.example/', 'almanac.example/moth.html', 'testcard.example/form.html', 'testcard.example/events.html', 'testcard.example/long.html', 'oddlamp.example/item?id=moon', 'commonbook.example/', 'playground.example/drawing.html', 'playground.example/typing.html', 'playground.example/plotter.html', 'playground.example/life.html', 'cabinet.example/hover.html', 'cabinet.example/position.html', 'duskcourier.example/puzzle.html', 'lodgings.example/~kettle/', 'cabinet.example/tables.html', 'playground.example/bounce.html', 'testcard.example/script.html'];
var keys = ['Tab', 'shift+Tab', 'Enter', 'Space', 'Escape', 'Left', 'Right', 'Up', 'Down', 'Home', 'End', 'PageDown', 'PageUp', 'Backspace', 'Delete', 'ctrl+a', 'ctrl+z', 'ctrl+y', 'ctrl+c', 'ctrl+v', 'ctrl+x', 'shift+Left', 'shift+End', 'ctrl+Left', 'ctrl+Backspace', 'a', '7'];
var img = C.compile('tests/web/page_run.tlw'), bad = 0;
for (var r = 0; r < rounds; r++) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir + '/home', { recursive: true }); fs.mkdirSync(dir + '/tmp');
  var steps = ['size 700,500', 'open http://' + pick(pages)], n = 60;
  while (n--) { var p = rnd(700) + ',' + rnd(500); steps.push(pick([
    'click ' + p, 'click ' + p, 'click ' + p, 'move ' + p, 'move ' + p, 'drag ' + p + ',' + rnd(700) + ',' + rnd(500), 'wheel ' + p + ',' + (rnd(600) - 300), 'key ' + pick(keys), 'key ' + pick(keys), 'key ' + pick(keys), 'key ' + pick(keys), 'type ' + pick(['lamp', 'x*2', '12', 'a b']), 'wait ' + rnd(300), 'find ' + pick(['a', 'the', 'zz']), 'zoom ' + pick([50, 100, 130, 200]), 'size ' + (200 + rnd(700)) + ',' + (150 + rnd(500)), 'js history.back()', 'open http://' + pick(pages), 'start http://' + pick(pages), 'paint 1', 'paint 1'])); }
  var o = U.run(img, { args: steps, root: dir, check: process.argv[4] !== 'plain', limit: 60000, net: netsim.create() });
  if (o.error || /TIMEOUT/.test(o.out)) { bad++; console.log('seed ' + seed + ' round ' + r + ': ' + o.error + '\n' + (o.trace || []).slice(0, 14).join('\n') + '\n' + o.out.split('\n').slice(-6).join('\n')); fs.writeFileSync('build/tmp-net/monkey-' + seed + '-' + r + '.json', JSON.stringify(steps)); }
  else { var js = o.out.split('\n').filter(function (l) { return /^error: Uncaught/.test(l); }); if (js.length) console.log('round ' + r + ' script errors: ' + js.slice(0, 3).join(' | ')); }
}
console.log('random input: ' + rounds + ' rounds of 60 steps (seed ' + seed + '), ' + bad + ' bad'); process.exitCode = bad ? 1 : 0;
