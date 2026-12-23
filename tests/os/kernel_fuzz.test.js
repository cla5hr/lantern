'use strict';
// Random system calls (tests/os/kernel_fuzz.tlw) while keys, clicks, files and new screen sizes come in at random: the
// machine must go on and nothing may stay behind.   node tests/os/kernel_fuzz.test.js [seed] [seeds] [calls] [trace]
var host = require('./kernel_host.js'), a = process.argv.slice(2), bad = 0, seeds = 0, kernel = host.compile('os/kernel.tlw', 'k_start');
var heap = kernel.syms.filter(function (s) { return s.data && /heap_bytes$/.test(s.name); })[0].off + 0x810000 - 65536 >> 2;
function net() { // hosts that are being looked for for ever
  return { open: function () { var s = 1; return { status: function () { return s; }, waiting: function () { return 0; }, send: function () { return 0; }, recv: function () { return new Uint8Array(0); }, close: function () { s = 0; } }; } };
}
function round(from, n, calls, many, cat) {
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/kernel_fuzz.tlw', 'apps/notice.lx': 'tests/os/kernel_fuzz.tlw', 'bin/child.lx': 'tests/os/kernel_child.tlw' }, { user: new host.Store(8192), files: { 'share/test': [from, n, calls, many ? 1 : 0, a[3] ? 1 : 0].join(' ') }, limit: 100000, net: net() });
  var s = from, name = 'seeds ' + from + ' to ' + (from + n - 1) + (many ? ', many' : '') + (cat ? ', with input' : ''), add = h.console, wait = h.wait, used = [];
  function r(n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor((s >>> 8) / 16777216 * n); }
  function any(l) { return l[r(l.length)]; }
  function input() {
    var k = r(20), x = r(12) ? r(1100) - 20 : any([0, 1023, -5, 30000, 65535]), y = r(12) ? r(740) - 20 : any([0, 699, -7, 30000]);
    if (k < 8) h.m.send(3, x, y, r(2)); else if (k < 11) h.m.send(4, x, y, r(3)); else if (k < 14) h.m.send(5, x, y, r(3)); else if (k < 15) h.m.send(6, x, y, r(400) - 200);
    else if (k < 19) h.m.send(1 + r(2), any([9, 13, 27, 96, 256, 257, 258, 259, 268, 267, 266, 49, 50, 51, 271, 274, 269, 112]), 0, any([0, 1, 2, 4, 5, 6, 7, 8, 12, 24]));
    else if (r(4) === 0) h.m.resize(any([1, 40, 300, 1024, 2000, 1024]), any([1, 30, 200, 700, 1200, 700])); else if (r(3) === 0) h.m.give(Buffer.from('a.txt'), Buffer.from('abc'), x, y); else if (r(3) === 0) h.m.setClip(Buffer.alloc(r(3000)));
  }
  h.console = function (l) { if (/^seed /.test(l)) { seeds++; used.push(h.m.cpu.M32[heap]); } return add.call(h, l); };
  if (cat) h.wait = function (ms) { for (var q = r(6); q > 0; q--) input(); return wait.call(h, 3); };
  try { h.until(function () { return h.power; }, 1e8); } catch (e) { h.output.push(e.message); }
  // the screen's own size may have changed, so memory is compared only without input
  var out = h.output, wrong = out.filter(function (l) { return /^left |kernel panic|^hearth:/.test(l) || (!cat && /^lost /.test(l)); });
  if (h.halted || !h.power || wrong.length) { bad++; console.log('FAIL ' + name + ': ' + (wrong[0] || 'stopped') + '\n' + (wrong[0] && !a[3] ? out.slice(Math.max(0, out.indexOf(wrong[0]) - 8), out.indexOf(wrong[0]) + 10) : out.slice(a[3] ? -400 : -12)).join('\n').replace(/[^\n -~]/g, '')); }
  else if (used[n - 1] - used[n >> 1] > 30000) { bad++; console.log('FAIL ' + name + ': the kernel keeps more and more memory: ' + used.join(' ')); }
}
if (a.length) round(+a[0], +a[1] || 1, +a[2] || 1000, false, false);
else { round(1, 60, 1000, false, false); round(100, 40, 1000, true, false); round(200, 40, 1000, true, true); }
console.log('random system calls: ' + seeds + ' seeds, ' + bad + ' rounds went wrong');
process.exitCode = bad ? 1 : 0;
