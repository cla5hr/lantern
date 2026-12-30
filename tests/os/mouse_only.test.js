'use strict';
// What lies on something else gets the press: the first button of every game, the X of a message,
// the signs in a voice of the Music box. All with the mouse, no key helps.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, n = 0, bad = 0;
var GAMES = ['taper', 'lariat', 'thaw', 'sootfall', 'vesper', 'weather jar', 'glim', 'neap', 'bluster', 'switchback', 'holm', 'chess'];
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  var h, said = [];
  function fresh() { if (h) said = said.concat(h.output); h = new H(img, { log: null }); h.wait(2500); }      // windows stand where the test looks for them
  function sum(x0, y0, x1, y1) { var s = 0; for (var y = y0; y < y1; y += 2) for (var x = x0; x < x1; x += 2) s = Math.imul(s, 31) + h.pixel(x, y) | 0; return s; }
  function open(name) { h.click(60, 678); h.wait(250); h.type(name); h.wait(150); h.key('Enter'); h.wait(1300); }
  function press(x, y) { h.move(x, y); h.wait(60); h.down(x, y); h.wait(90); h.up(x, y); h.wait(500); }
  // The marked button of a card: six rows in one strong colour, 70 or more pixels wide, the lowest there is.
  function strong() {
    for (var y = 640; y > 80; y--) for (var x = 990, from = 990, c = -1; x > 160; x--) {
      var p = h.pixel(x, y) & 0xffffff; if (p === c) continue;
      if (from - x >= 70) { var r = c >> 16, g = c >> 8 & 255, b = c & 255, hi = Math.max(r, g, b); if (hi > 150 && hi - Math.min(r, g, b) > 50 && (h.pixel(x + 30, y - 5) & 0xffffff) === c && (h.pixel(from - 30, y - 5) & 0xffffff) === c) return [(x + from) >> 1, y - 13, c]; }
      from = x; c = p;
    }
    return null;
  }
  // a message goes at its X
  fresh();
  var bare = sum(690, 520, 1010, 640); h.m.look = 9; h.m.send(12, 256, 0, 0); h.wait(700); ok(sum(690, 520, 1010, 640) !== bare, 'no message'); press(993, 550); h.move(400, 500); h.wait(200); ok(sum(690, 520, 1010, 640) === bare, 'the X does not close a message');
  // the X on a tab of the editor
  fresh(); open('editor'); h.type('first'); h.key('n', 2); h.wait(500); var strip = 0; for (var ty = 140; ty < 170; ty++) if ((h.pixel(700, ty) & 0xffffff) !== 0xffffff) strip++; ok(strip > 20, 'no second tab'); press(588, 153);
  for (strip = 0, ty = 145; ty < 165; ty++) if ((h.pixel(700, ty) & 0xffffff) !== 0xffffff) strip++; ok(strip === 0, 'the X does not close a tab');
  // each voice of the Music box: hush, louder, another sound
  fresh(); open('music'); [191, 286, 381, 476].forEach(function (y, v) {
    h.move(600, 40); h.wait(150); var was = sum(300, y - 14, 328, y + 14); press(314, y); h.move(600, 40); h.wait(150); ok(sum(300, y - 14, 328, y + 14) !== was, 'voice ' + (v + 1) + ' cannot be hushed');
    was = sum(174, y + 20, 260, y + 42); h.drag(182, y + 31, 200, y + 31); press(200, y + 31); h.move(600, 40); h.wait(150); ok(sum(174, y + 20, 260, y + 42) !== was, 'voice ' + (v + 1) + ' keeps its loudness');
  });
  GAMES.forEach(function (g, i) {
    if (i % 4 === 0) fresh(); open(g); var b = strong(); if (!b) { ok(0, g + ': no button found'); h.key('F4', 4); h.wait(400); return; }
    h.move(b[0], b[1]); h.wait(300); var x0 = b[0] - 230, y0 = b[1] - 120, was = sum(x0, y0, b[0] + 30, b[1] - 30); h.wait(300); ok(sum(x0, y0, b[0] + 30, b[1] - 30) === was, g + ': the card does not rest');
    press(b[0], b[1]); ok(sum(x0, y0, b[0] + 30, b[1] - 30) !== was, g + ': its button does nothing under the mouse'); h.key('F4', 4); h.wait(400);
  });
  ok(!said.concat(h.output).some(function (l) { return /crash|HALT|panic/i.test(l); }), 'something stopped');
  console.log((n - bad) + ' of ' + n + ' checks passed with the mouse alone'); process.exitCode = bad ? 1 : 0;
});
