'use strict';
// All games on the whole computer: found in the launcher, opened by name, played, heard, silent
// when nobody looks at them, closed, and opened again.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, n = 0, bad = 0, talk = process.argv[2] === '-v';
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
var NAMES = ['taper', 'lariat', 'thaw', 'sootfall', 'vesper', 'weather jar', 'glim', 'neap', 'bluster', 'switchback', 'holm', 'chess', 'laurels'], PLAY = { switchback: ['Enter', 'ArrowLeft', 'ArrowRight', ' '], taper: ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'], lariat: ['ArrowLeft', ' '], thaw: ['1', '2', '3', '4'], sootfall: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'f'], vesper: ['ArrowUp', ' '], 'weather jar': ['3', '9'], glim: ['ArrowRight', ' ', 'h'], neap: ['ArrowRight', ' ', 'x', 'ArrowRight'], bluster: ['ArrowUp', ' ', 'ArrowDown'], holm: ['2', 'Enter', 'e'], chess: ['h', 'f'], laurels: ['ArrowDown', 'ArrowDown'] };
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  var h = new H(img, { log: null }), M;
  function quiet() { return h.output.filter(function (l) { return /crash|HALT|MEMORY|panic/i.test(l); }); }
  function sum(x0, y0, x1, y1) { var s = 0; for (var y = y0; y < y1; y += 3) for (var x = x0; x < x1; x += 3) s = Math.imul(s, 31) + h.pixel(x, y) | 0; return s; }
  function open(name) { h.click(60, 678); h.wait(200); h.type(name); h.wait(100); h.key('Enter'); h.wait(1200); }
  h.wait(2500); var wall = sum(200, 575, 900, 650);
  NAMES.forEach(function (g) {
    var before = sum(200, 60, 900, 640), s0 = h.sounds.length, t = Date.now(); open(g);
    var up = sum(200, 60, 900, 640); ok(up !== before, g + ' did not open'); if (g !== 'laurels') h.key('Enter'); h.wait(300); // the first card
    PLAY[g].forEach(function (k) { h.key(k); h.wait(250); }); if (g === 'weather jar') { h.drag(400, 300, 600, 320); h.wait(200); }
    ok(sum(200, 60, 900, 640) !== up, g + ' does not react'); ok(h.sounds.length > s0 || g === 'laurels', g + ' makes no sound'); if (talk) { h.shot('build/tmp-games/os_' + g + '.png'); console.log(g, Date.now() - t, 'ms'); }
    ok(!h.holes(), g + ': one can see through ' + h.holes() + ' pixels'); ok(!quiet().length, g + ': ' + quiet().join('\n'));
  });
  // all are open; the last one paused, the others lost the focus: the computer has to rest
  h.key('Escape'); h.wait(1500); var p = h.presented, s = h.sounds.length, t = Date.now(); h.wait(10000);
  var spent = Date.now() - t, drawn = h.presented - p; ok(drawn < 1024 * 700 * 3, 'resting games still paint ' + drawn + ' pixels in 10 s'); ok(h.sounds.length - s < 5, 'resting games make sounds');
  if (talk) console.log('10 s of rest took ' + spent + ' ms and ' + drawn + ' pixels');
  if (talk) h.shot('build/tmp-games/os_all.png');
  NAMES.forEach(function () { h.key('F4', 4); h.wait(300); }); ok(sum(200, 575, 900, 650) === wall, 'Alt+F4 did not close all games');
  if (talk) h.shot('build/tmp-games/os_closed.png');
  open('laurels'); var list = sum(200, 60, 900, 640); h.key('Enter'); h.wait(1500); ok(sum(200, 60, 900, 640) !== list, 'Laurels does not start a game'); h.key('F4', 4); h.wait(300); h.key('F4', 4); h.wait(300); ok(sum(200, 575, 900, 650) === wall, 'the game and Laurels are not both closed');
  // a window is no larger than the desktop: the lowest button of Holm stands above the bar; a pointer that rests on a sign gets its name
  open('holm'); h.key('Enter'); h.wait(300); var low = 0; for (var y = 400; y < 700; y++) if ((h.pixel(860, y) & 0xffffff) === 0x62c6ff) low = y; ok(low > 500 && low < 652, 'the button of Holm ends at ' + low);
  h.move(918, 50); h.wait(100); var bare = sum(900, 66, 990, 96); h.wait(1500); ok(sum(900, 66, 990, 96) !== bare, 'no name at a sign'); h.key('F4', 4); h.wait(300);
  // another tab of the browser comes to the front: the game in front pauses and is silent
  open('vesper'); h.key('Enter'); h.wait(600); h.key(' '); h.wait(1500); p = h.presented; h.wait(1000); ok(h.presented - p > 1e6, 'Vesper does not fly');
  h.m.send(10, 1, 0, 0); h.wait(1500); p = h.presented; s = h.sounds.length; h.wait(5000); ok(h.presented - p < 1e6 && h.sounds.length - s < 4, 'a game plays on in a hidden tab: ' + (h.presented - p) + ' pixels, ' + (h.sounds.length - s) + ' sounds');
  h.m.send(10, 0, 0, 0); h.wait(300); h.key('F4', 4); h.wait(300);
  open('sootfall'); var again = sum(200, 60, 900, 640); ok(again !== wall, 'Sootfall did not open again'); if (talk) h.shot('build/tmp-games/os_again.png'); // goes on without its first card
  ok(!quiet().length, quiet().join('\n'));
  console.log((n - bad) + ' of ' + n + ' checks passed with all twelve games and Laurels open; 10 s of rest cost ' + spent + ' ms of work'); process.exit(bad ? 1 : 0);
});
