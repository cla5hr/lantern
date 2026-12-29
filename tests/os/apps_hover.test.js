'use strict';
// What lights up under the mouse: one entry at the most, and none once the mouse has gone, in the
// launcher, in its list of finds and in menus; also when the mouse leaves the page.    [--check] [-v] [--shots DIR]
var t = require('./apps_host.js')('hover');
var LIT = 0xFFA6D3F7, PALE = 0xFFD6E4EE;
t.start({ programs: { 'apps/neap.lx': 'apps/neap/main.tlw', 'apps/taper.lx': 'apps/taper/main.tlw' } }); t.key('Escape'); t.wait(300);
// The lit places of the screen as [x, y, width, height], from the top left. A menu's thin line is no light.
function lit() {
  var w = t.h.m.width, h = t.h.m.height, seen = new Uint8Array(w * h), out = [];
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var c = t.h.pixel(x, y) >>> 0; if (seen[y * w + x] || c !== LIT && c !== PALE) continue;
    var q = [[x, y]], a = x, b = x, d = y, e = y; seen[y * w + x] = 1;
    while (q.length) {
      var p = q.pop(); a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (s) { var u = p[0] + s[0], v = p[1] + s[1]; if (u < 0 || v < 0 || u >= w || v >= h || seen[v * w + u] || (t.h.pixel(u, v) >>> 0) !== c) return; seen[v * w + u] = 1; q.push([u, v]); });
    }
    if (b - a > 40 && e - d > 15) out.push([a, d, b - a + 1, e - d + 1]);
  }
  return out;
}
function move(x, y) { t.h.move(x, y); t.wait(60); }
function at(x, y) { return function (r) { return x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]; }; }
function one(what, x, y) { move(x, y); var l = lit(); t.check(what, [l.length, l.filter(at(x, y)).length], [1, 1]); }
function none(what, x, y) { move(x, y); t.check(what, lit(), []); }
function gone(what) { t.h.m.send(3, -32768, -32768, 0); t.wait(60); t.check(what, lit(), []); }

// the programs side by side
t.h.click(58, 678); t.wait(400); var first = lit(); t.shot('open'); t.check('the launcher opens with the first program lit', first.length, 1);
var x = first[0][0] + 43, y = first[0][1] + 41;
one('the mouse on the first', x, y); one('to the right', x + 90, y); t.shot('right'); one('further right', x + 180, y); one('to the left', x + 90, y); one('down', x + 90, y + 86); t.shot('down'); one('up', x + 90, y);
none('on the empty border', first[0][0] - 8, y); t.shot('border'); one('on it again', x + 90, y);
none('out of the launcher', 900, 300); t.shot('out'); one('back in', x + 90, y);
gone('out of the page'); t.shot('gone');
t.key('ArrowRight'); var k = lit(); t.check('an arrow key lights the first', [k.length, k[0] && k[0][0]], [1, first[0][0]]);
t.key('ArrowRight'); k = lit(); t.check('and goes on to the next', [k.length, k[0] && k[0][0]], [1, first[0][0] + 90]);
one('the mouse takes over', x, y); t.key('ArrowDown'); k = lit(); t.check('the keys take over while the mouse rests', [k.length, k[0] && k[0][1]], [1, first[0][1] + 86]);

one('the least movement gives it back to the mouse', x + 1, y);

// finds, one below the other
t.type('a'); var list = lit(); t.shot('finds'); t.check('the best find is lit', list.length, 1); var top = list[0][1] + 19;
one('the second', 200, top + 40); one('the fourth', 200, top + 120); one('the third', 200, top + 80); t.shot('third');
move(900, 300); t.check('out: the best one again, for Enter', lit(), list);
t.key('ArrowDown'); t.check('a key goes to the second', lit().map(function (r) { return r[1]; }), [list[0][1] + 40]);
move(901, 300); t.check('the mouse outside changes nothing', lit().map(function (r) { return r[1]; }), [list[0][1] + 40]);
t.key('Escape'); t.wait(300);

// a menu
t.h.click(600, 300, 2); t.wait(300); move(640, 318); var m = lit(); t.check('the menu: its first line', m.length, 1); y = m[0][1] + 13;
var wide = m[0][2]; function line(what, x, y) { one(what, x, y); t.check(what + ', and only it', lit()[0].slice(2), [wide, 26]); }
t.check('one line of it', m[0][3], 26); line('the next line', 640, y + 26); line('and the one before', 640, y); t.shot('menu'); line('and the next again', 640, y + 26);
none('beside the menu', 300, 100); t.shot('menu-out'); one('on it again', 640, y); gone('out of the page');
t.key('Escape'); t.wait(300);

// the bar at the bottom and the buttons of a window
t.launch('calc'); move(500, 200); var bar = []; function strip() { var o = []; for (var a = 0; a < 1024; a += 3) for (var b = 662; b < 696; b += 3) o.push(t.h.pixel(a, b)); return o.join(); }
bar = strip(); move(58, 678); t.check('the lantern in the bar lights up', strip() !== bar, true); t.h.m.send(3, -32768, -32768, 0); t.wait(60); t.check('and goes out with the mouse', strip() === bar, true);

// the level lists of two games: the frame around one level, counted by its colour
function frames(c) { var n = 0; for (var a = t.x; a < 1000; a++) for (var b = t.y; b < 650; b++) if ((t.h.pixel(a, b) >>> 0) === c) n++; return n; }
[['neap', 0xFF60CCFF, 272, 148, 110, 96], ['taper', 0xFF52B8FF, 396, 164, 52, 78]].forEach(function (g) {
  t.launch(g[0]); t.key('Enter'); t.key('l'); t.wait(300); t.shot(g[0]); var c = g[1], x = g[2], y = g[3], was = frames(c);
  [[1, 0], [2, 0], [1, 0], [1, 1], [2, 1], [0, 0]].forEach(function (d) { move(x + d[0] * g[4], y + d[1] * g[5]); t.check(g[0] + ': one level has the frame, at ' + d, frames(c), was); });
  t.shot(g[0] + '-after'); t.key('F4', 4); t.wait(300);
});
t.done();
