'use strict';
// Whether the pointer walks to a place or jumps there, a window must look the same, and the pointer too: nothing stays lit where it was, and nothing that belongs to a place inside a large area is missing.
// It walks up and across the screen in every program, a step at a time.    node tests/os/pointer.test.js [PROGRAM]
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, W = 1000, HT = 700, only = process.argv[2], bad = 0, places = 0, busy = 0;
var APPS = ['Files', 'Editor', 'Writer', 'Tally', 'Daybook', 'Album', 'Paint', 'Music box', 'Store', 'Tin Can', 'Porthole', 'Burrow', 'Carry on', 'Settings', 'Sheet', 'Calculator', 'Python', 'Terminal', 'Moth', 'Laurels', 'Welcome'];
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  APPS.forEach(function (app) {
    if (only && only !== app) return; var h = new H(img, { log: null, width: W, height: HT, net: require('../../host/net.js').create({ system: img.system, log: function () {} }) }), seed = 7, wrong = 0; function rnd(k) { seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff; return (seed >> 8) % k; }
    h.wait(1500); h.key('Escape'); h.wait(200); h.key('Meta'); h.wait(400); h.type(app); h.wait(400); h.key('Enter'); h.wait(app === 'Moth' ? 6000 : 2500);
    function look() { var s = [], x, y; for (y = 4; y < HT - 50; y += 4) for (x = 4; x < W; x += 4) s.push(h.pixel(x, y)); s.push(h.cursor); return s; }
    function other(a, b) {                                     // what is different: '' if nothing is, or only something as narrow as a caret
      var x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = W / 4 - 1; for (var i = 0; i < a.length - 1; i++) if (a[i] !== b[i]) { var x = i % n * 4 + 4, y = (i / n | 0) * 4 + 4; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return (x1 - x0 > 8 ? 'the picture at ' + x0 + ',' + y0 + ' to ' + x1 + ',' + y1 : '') + (a[a.length - 1] !== b[b.length - 1] ? ' the pointer, ' + a[a.length - 1] + ' and not ' + b[b.length - 1] : '');
    }
    function away() { h.move(3, HT - 4); h.wait(40); }
    function walk(list) {
      var seen = []; away(); list.forEach(function (p) { h.move(p[0], p[1]); h.wait(700); seen.push(look()); });      // 700 ms: a small box with words has come, too
      list.forEach(function (p, i) {
        if (wrong > 2) return; places++; away(); h.move(p[0], p[1]); h.wait(700); var d = other(seen[i], look()); if (!d) return;
        away(); h.move(p[0], p[1]); h.wait(700); var e = other(seen[i], look()); if (!e) { busy++; return; }                                    // something moved by itself
        wrong++; bad++; console.log('FAIL ' + app + ', walking to ' + p.join() + ': ' + e);
      });
    }
    for (var k = 0; k < 3; k++) { var x = 60 + rnd(W - 120), l = []; for (var y = 650 - rnd(12); y > 4; y -= 13) l.push([x, y]); walk(l); }
    for (k = 0; k < 2; k++) { var v = 40 + rnd(HT - 120), m = []; for (var u = 20 + rnd(12); u < W; u += 17) m.push([u, v]); walk(m); }
    if (h.halted) { bad++; console.log('FAIL ' + app + ': halted'); }
  });
  console.log('pointer: ' + places + ' places in ' + (only ? 1 : APPS.length) + ' programs, ' + bad + ' look different' + (busy ? ', ' + busy + ' moved by themselves' : '')); process.exit(bad ? 1 : 0);
});
