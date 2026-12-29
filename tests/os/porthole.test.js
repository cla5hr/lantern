'use strict';
// The window for a page of the browser outside (apps/porthole.tlw): the machine says where that page is to be seen, cut to
// what no other window covers, and who has the keyboard. The browser's half is host/shell.js, the helper relay/outside.js.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function area(h) { return h.parts.reduce(function (s, p) { return s + p[2] * p[3]; }, 0); }
function inside(h, x, y) { return h.parts.some(function (p) { return x >= p[0] && y >= p[1] && x < p[0] + p[2] && y < p[1] + p[3]; }); }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  function open(h, name) { h.click(60, h.m.height - 22); h.wait(300); h.type(name); h.wait(200); h.key('Enter'); h.wait(900); }
  var h = new H(img, { log: null, outside: ['Lighthouse'], width: 1400, height: 900 }), a;
  h.wait(2500); h.key('Escape'); h.wait(200); open(h, 'porthole');
  ok(h.hole === null, 'nothing is shown before the user says so');
  h.key('Enter'); h.wait(300); a = h.hole;
  ok(a && a.has && a.parts.length === 1 && a.parts[0].join() === [a.x, a.y, a.w, a.h].join() && a.w > 700 && a.h > 400, 'open: ' + JSON.stringify(a));
  // moving takes it along, and it ends at the edge of the screen
  h.drag(a.x + 200, a.y - 15, a.x + 200, a.y + 185); h.wait(700);
  ok(h.hole.y === a.y + 200 && area(h.hole) < a.w * a.h && inside(h.hole, a.x + 20, a.y + 220) && !inside(h.hole, a.x + 20, h.m.height - 5), 'moved down: ' + JSON.stringify(h.hole));
  h.drag(a.x + 200, a.y + 185, a.x + 200, a.y - 15); h.wait(700); ok(area(h.hole) === a.w * a.h, 'moved back');
  // another window over it: cut, without the keyboard; every point belongs to one of the two
  open(h, 'calculator'); var c = h.hole; ok(!c.has && c.parts.length > 1 && area(c) < a.w * a.h, 'covered in part: ' + JSON.stringify(c));
  var twice = false; c.parts.forEach(function (p, i) { c.parts.forEach(function (q, j) { if (i < j && p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3]) twice = true; }); }); ok(!twice, 'the parts lie beside each other');
  h.m.send(11, 0, 0, 0); h.wait(200); ok(h.hole.has && area(h.hole) === a.w * a.h, 'a click into the page brings it to the front');
  h.key('Tab', 4); h.wait(300); ok(!h.hole.has, 'Alt+Tab to the calculator'); h.key('F4', 4); h.wait(300); ok(h.hole.has && area(h.hole) === a.w * a.h, 'closed again');
  // many windows
  for (var i = 0; i < 7; i++) open(h, i % 2 ? 'calculator' : 'welcome'); ok(h.hole && area(h.hole) <= a.w * a.h, 'under seven windows'); for (i = 0; i < 7; i++) { h.key('F4', 4); h.wait(200); }
  ok(h.hole && h.hole.has && area(h.hole) === a.w * a.h, 'and without them: ' + JSON.stringify(h.hole));
  // put away and back; another workspace
  h.key('ArrowDown', 8); h.wait(300); ok(h.hole && !h.hole.parts.length, 'put away: still there, but not to be seen'); h.key('Tab', 4); h.wait(300); ok(area(h.hole) === a.w * a.h, 'and back');
  h.key('2', 8); h.wait(300); ok(h.hole && !h.hole.parts.length, 'not on the second workspace'); h.key('1', 8); h.wait(300); ok(area(h.hole) === a.w * a.h, 'but on the first');
  // only one at a time
  open(h, 'porthole'); h.key('Enter'); h.wait(300); ok(h.hole.w === a.w && !h.hole.has, 'a second window does not take it away'); h.key('F4', 4); h.wait(300);
  // the question before closing must not lie under the page
  h.key('F4', 4); h.wait(400); ok(h.hole && !h.hole.parts.length, 'the question is to be seen'); h.key('Escape'); h.wait(400); ok(h.hole && area(h.hole) === a.w * a.h, 'go on');
  h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(400); ok(h.hole === null, 'closed');
  // a program that is ended takes its page with it
  open(h, 'porthole'); h.key('Enter'); h.wait(300); ok(h.hole, 'open again'); open(h, 'terminal'); h.type('kill porthole\n'); h.wait(800); ok(h.hole === null, 'killed');
  ok(!h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }).length, h.output.join('\n'));
  // a shelf: a list to choose from
  h = new H(img, { log: null, outside: ['Alpha', 'Bridge', 'Chess'], width: 1400, height: 900 }); h.wait(2500); h.key('Escape'); h.wait(200); open(h, 'porthole');
  ok(h.hole === null, 'a list first'); h.key('Enter'); h.wait(300); ok(h.hole && h.hole.page === 0 && h.hole.has, 'Enter opens the first: ' + JSON.stringify(h.hole)); a = h.hole;
  h.key('F4', 4); h.wait(400); ok(!h.hole.parts.length, 'the question again'); h.key('Enter'); h.wait(400); ok(h.hole === null, 'back to the list: the page is gone');
  h.key('ArrowDown'); h.wait(100); h.key('Enter'); h.wait(300); ok(h.hole && h.hole.page === 1 && area(h.hole) === a.w * a.h, 'the second, in the same window: ' + JSON.stringify(h.hole));
  h.key('F4', 4); h.wait(400); h.key('Escape'); h.wait(400); ok(h.hole && h.hole.page === 1 && area(h.hole) === a.w * a.h, 'go on');
  h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(400); h.key('End'); h.wait(100); h.key('Enter'); h.wait(300); ok(h.hole && h.hole.page === 2, 'the last'); h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(400);
  h.key('ArrowUp'); h.wait(100); h.key('ArrowUp'); h.wait(100); h.key('ArrowUp'); h.wait(100); h.key('ArrowDown'); h.wait(100); h.key('Enter'); h.wait(300); ok(h.hole && h.hole.page === 1, 'no further up than the first: ' + JSON.stringify(h.hole)); h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(400);
  h.type('c'); h.wait(100); h.key('Enter'); h.wait(300); ok(h.hole && h.hole.page === 2, 'a letter goes to the name: ' + JSON.stringify(h.hole)); h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(400);
  for (var found = {}, y = a.y + 6; y < a.y + a.h; y += 14) { h.click(a.x + a.w / 2, y); h.wait(200); if (h.hole) { found[h.hole.page] = true; h.key('F4', 4); h.wait(300); h.key('Enter'); h.wait(300); } } ok(found[0] && found[1] && found[2] && Object.keys(found).length === 3, 'a click opens each: ' + JSON.stringify(found));
  h.key('F4', 4); h.wait(400); h.key('Enter'); h.wait(200); ok(h.hole === null, 'closing the list asks nothing');
  // many, with names of all kinds: 40 letters that need three bytes each
  var many = []; for (i = 0; i < 24; i++) many.push(i === 1 ? '7' : (i === 0 ? '\u0935' : 'n').repeat(40) + i); h = new H(img, { log: null, outside: many, width: 800, height: 600 }); h.wait(2500); h.key('Escape'); h.wait(200); open(h, 'porthole'); h.key('End'); h.wait(100); h.key('Enter'); h.wait(300);
  ok(h.hole && h.hole.page === 23, 'the last of many: ' + JSON.stringify(h.hole)); ok(!h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }).length, h.output.join('\n'));
  h = new H(img, { log: null, outside: ['\u0935'.repeat(40)], width: 800, height: 600 }); h.wait(2500); h.key('Escape'); h.wait(200); open(h, 'porthole'); h.key('Enter'); h.wait(300); ok(h.hole && !h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }).length, 'one long foreign name: ' + h.output.join('\n'));
  // without a helper: an explanation, and no hole for anybody
  h = new H(img, { log: null }); h.wait(2500); h.key('Escape'); h.wait(200); var bare = h.pixel(500, 200); open(h, 'porthole'); ok(h.pixel(500, 200) !== bare, 'says what is missing'); h.key('Enter'); h.wait(300); ok(h.hole === null && h.pixel(500, 200) === bare, 'and closes');
  console.log('porthole: ' + (n - bad) + ' of ' + n + ' checks passed'); process.exitCode = bad ? 1 : 0; setTimeout(process.exit, 3000).unref();     // at once, Node on Windows sometimes falls over what it is still closing
});
