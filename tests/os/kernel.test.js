'use strict';
// System calls: tests/os/kernel_main.tlw runs in the desktop's place, once per group.
//   node tests/os/kernel.test.js [group] [--check|--interp]
var host = require('./kernel_host.js'), args = process.argv.slice(2), ok = 0, bad = 0;
var opts = { check: args.indexOf('--check') >= 0, interp: args.indexOf('--interp') >= 0, verbose: args.indexOf('-v') >= 0 }, only = args.filter(function (a) { return a[0] !== '-'; })[0];
// A network with one host: it answers in capitals and hangs up after a full stop.
function net() {
  return { open: function (name, port, flags, news) {
    var got = [], done = false, state = 1, there = name === 'echo.test' && port === 80;
    setTimeout(function () { }, 0); var asked = 0;
    return {
      status: function () { if (state === 1 && ++asked > 3) { state = there ? 2 : 4; news(); } return state === 2 && done ? 3 : state; }, waiting: function () { return got.length; },
      send: function (b) { Buffer.from(b).toString().toUpperCase().split('').forEach(function (c) { if (c === '.') done = true; else got.push(c.charCodeAt(0)); }); news(); return b.length; },
      recv: function (n) { return Uint8Array.from(got.splice(0, n)); }, close: function () { state = 0; }
    };
  } };
}
var loud = 0, quiet = null;
// The X of the only window: right end of the first bright row.
function cross(h) { for (var y = 0; y < 600; y++) for (var x = 1000; x > 20; x--) if ((h.pixel(x, y + 8) & 255) > 230) return [x - 19, y + 15]; return [0, 0]; }
['files', 'procs', 'crashes', 'windows', 'shell', 'later', 'misc'].forEach(function (g) {
  if (only && only !== g) return;
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/kernel_main.tlw', 'bin/child.lx': 'tests/os/kernel_child.tlw' }, { files: { 'share/test': g }, net: net(), unix: function () { return 1700000000; }, zone: 90, check: opts.check, interp: opts.interp, verbose: opts.verbose });
  var t = Date.now(), told = 0;
  h.until(function () {                           // the machine asks for a hand: "@close" = click on the X of the window
    for (; told < h.output.length; told++) { if (h.output[told] === '@close') { var x = cross(h); h.click(x[0], x[1]); } if (h.output[told] === '@loud') loud = h.sounds.length; if (h.output[told] === '@quiet') quiet = h.sounds.slice(-1)[0]; }
    return h.power;
  }, 120000);
  if (g === 'shell') { if (loud > 0 && quiet && quiet[0] === 2 && quiet[2] === 0) ok++; else { bad++; console.log('FAIL a sound must stop with its program', loud, quiet); } }
  var r = host.tally(h); ok += r[0]; bad += r[1];
  if (!h.power) { bad++; console.log('group ' + g + ' did not finish\n' + h.output.slice(-20).join('\n')); }
  if (args.length) console.log(g + ': ' + r[0] + ' ok, ' + r[1] + ' bad, ' + (Date.now() - t) + ' ms');
});
console.log('kernel: ' + ok + ' of ' + (ok + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
