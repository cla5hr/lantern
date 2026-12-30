'use strict';
// One program looks into another: system calls 106 to 109 and lib/look.tlw. tests/os/look_main.tlw runs in the desktop's place, once per group.
//   node tests/os/look.test.js [group] [--check|--interp]
var host = require('./kernel_host.js'), C = require('../../toolchain/compile.js'), args = process.argv.slice(2), ok = 0, bad = 0;
var only = args.filter(function (a) { return a[0] !== '-'; })[0];
function made(look) { return Buffer.from(C.toFile(C.compile('tests/os/look_child.tlw', { look: look }))); }
var child = made(true), plain = made(false);
function check(good, name) { if (good) ok++; else { bad++; console.log('FAIL ' + name); } }
function cross(h) { for (var y = 0; y < 600; y++) for (var x = 1000; x > 20; x--) if ((h.pixel(x, y + 8) & 255) > 230) return [x - 19, y + 15]; return [0, 0]; }
['calls', 'lines', 'speed', 'window', 'wild', 'damaged', 'python'].forEach(function (g) {
  if (only && only !== g) return;
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/look_main.tlw' }, { files: { 'share/test': g, 'share/child.lx': child, 'share/plain.lx': plain }, check: args.indexOf('--check') >= 0, interp: args.indexOf('--interp') >= 0, verbose: args.indexOf('-v') >= 0, unix: function () { return 1700000000; } });
  var told = 0, t = Date.now();
  h.until(function () {
    for (; told < h.output.length; told++) {
      var l = h.output[told];
      if (l === '@key') { h.key('a'); } else if (l === '@click') h.click(200, 180);
      else if (l === '@close') { var x = cross(h); h.click(x[0], x[1]); }
      else if (l === '@quiet') { var s = h.sounds.filter(function (q) { return q[0] === 2; }); check(s.length && s[s.length - 1][2] === 0, 'a held program is silent ' + JSON.stringify(h.sounds.slice(-3))); }
      else if (/^@shot/.test(l) && args.indexOf('--shot') >= 0) h.shot('build/tmp-debug/' + l.slice(6) + '.png');
    }
    return h.power;
  }, 100000);
  var r = host.tally(h); ok += r[0]; bad += r[1];
  if (!h.power) { bad++; console.log('group ' + g + ' did not finish\n' + h.output.slice(-20).join('\n')); }
  if (args.length) console.log(g + ': ' + r[0] + ' ok, ' + r[1] + ' bad, ' + (Date.now() - t) + ' ms' + ('; ' + h.output.filter(function (l) { return /^(rounds|wild:|damaged:|python:)/.test(l); }).join()));
});
console.log('look: ' + ok + ' of ' + (ok + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
