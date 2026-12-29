'use strict';
// The whole of Lantern inside its own browser: build/lantern.html, opened in Moth on a machine with as much memory as in a real browser. Pages of slightly
// different sizes, for whether the memory is enough depended on how the free pieces happened to lie.    [--shots DIR]
var fs = require('fs'), path = require('path'), cp = require('child_process'), ROOT = path.join(__dirname, '../..'), a = process.argv.slice(2), dir = a.indexOf('--shots') >= 0 ? a[a.indexOf('--shots') + 1] : null;
var SIZES = [0, 400000, 1500000];
if (a[0] !== '--one') {
  var left = SIZES.length, bad = 0;
  SIZES.forEach(function (n) {
    cp.execFile(process.execPath, [__filename, '--one', String(n)].concat(dir ? ['--shots', dir] : []), { cwd: ROOT }, function (err, out) {
      if (err) { bad++; console.log('FAIL with ' + n + ' bytes more: ' + String(out).trim().slice(0, 600)); }
      if (--left === 0) { console.log('inside: Lantern starts in Lantern with ' + (SIZES.length - bad) + ' of ' + SIZES.length + ' sizes of the page'); process.exitCode = bad ? 1 : 0; }
    });
  });
} else require('../../tools/build.js').build({ programs: true, quiet: true }, function (err, img) {
  if (err) throw err;
  var H = require('../../host/headless.js').Headless, page = fs.readFileSync(path.join(ROOT, 'build/lantern.html'), 'utf8').replace('<body>', '<body><!--' + 'x'.repeat(+a[1]) + '-->'), i, x, y, n, end = Date.now() + 240000;
  var h = new H(img, { log: null, width: 1280, height: 800, net: require('../../host/net.js').create({ system: img.system, storage: null, page: function () { return page; } }) });
  function greeting() { for (n = 0, y = 430; y < 560; y += 5) for (x = 480; x < 860; x += 5) if ((h.pixel(x, y) & 0xffffff) === 0xeff7fb) n++; return n > 1000; }      // the large window of the inner one, mostly paper
  function paper(x, y) { return (h.pixel(x, y) & 0xffffff) === 0xeff7fb; }
  function asked() { return paper(560, 385) && paper(720, 385) && !paper(560, 240) && !paper(560, 450); }     // a small bright box in the middle
  h.wait(2500); h.key('Escape'); h.wait(400); h.click(60, 778); h.wait(300); h.type('moth'); h.wait(250); h.key('Enter'); h.wait(2100); h.key('l', 2); h.wait(100); h.type('lantern.example/computer.html\n');
  for (i = 0; i < 300 && !greeting() && Date.now() < end; i++) { h.wait(500); if (asked()) h.key('Escape'); }      // on a slow computer Moth asks whether to go on waiting; Escape means yes
  h.wait(1000); if (dir) h.shot(path.join(dir, 'inside-' + a[1] + '.png'));
  if (!greeting()) { console.log('no greeting after ' + i / 2 + ' s'); process.exitCode = 1; }
  if (h.halted) { console.log(h.output.slice(-10).join('\n')); process.exitCode = 1; }
});
