'use strict';
// The edges of system calls, of saving and of the core library: tests/os/kernel_edges.tlw, one group at a time.
var host = require('./kernel_host.js'), only = process.argv[2], ok = 0, bad = 0, SECTORS = 8192;
['files', 'calls', 'core', 'damage'].forEach(function (g) {
  if (only && only !== g) return;
  var s = new host.Store(SECTORS), held = false;
  if (g === 'damage') { host.machine({ 'apps/desktop.lx': 'tests/os/fs_driver.tlw' }, { files: { 'share/ops': 'W /home/a 1 9000\n' }, user: s }).wait(300); s.io(true, 8, Buffer.alloc(4096), 0, 8); s.io(true, 34 * 8, Buffer.alloc(512), 0, 1); }   // no free map, no journal
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/kernel_edges.tlw', 'apps/notice.lx': 'tests/os/kernel_edges.tlw' }, { files: { 'share/test': g }, user: s, limit: 50000 }), i;
  h.until(function () {
    if (!held && h.output.indexOf('@hold') >= 0) { // the arrow key for six seconds, then Meta and the arrow
      held = true; for (i = 0; i < 180; i++) { h.m.send(1, 258, 0, i ? 16 : 0); h.wait(33); }
      h.m.send(2, 258, 0, 0); h.m.send(1, 268, 0, 0); h.m.send(1, 258, 0, 8); h.m.send(2, 258, 0, 8);
    }
    return h.power;
  }, 60000);
  var r = host.tally(h); ok += r[0]; bad += r[1];
  if (!h.power) { bad++; console.log('group ' + g + ' did not finish\n' + h.output.slice(-20).join('\n')); }
});
console.log('edges: ' + ok + ' of ' + (ok + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
