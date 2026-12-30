'use strict';
// The screen changes its size, as when a phone is turned: every window stays within reach, and goes back to its own place when there is room again.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, n = 0, bad = 0, talk = process.argv[2] === '-v', shots = 0, TITLE = 0xFFEFF7FB;
function ok(what, got, want) { n++; got = String(got); want = String(want); if (got !== want) { bad++; console.log('FAIL ' + what + ': ' + got + ' instead of ' + want); } }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  var h = new H(img, { log: null });
  function open(name) { h.key('Meta'); h.wait(300); h.type(name); h.wait(300); h.key('Enter'); h.wait(1300); }
  function size(w, hh) { h.m.resize(w, hh); h.wait(700); if (talk) h.shot('build/tmp-screen' + ++shots + '.png'); }
  // The only window: left, top and right edge of its title, which has rounded corners.
  function front() {
    var W = h.m.width, T = h.m.height, x, y, run; for (y = 0; y < T - 60; y++) for (x = run = 0; x < W; x++) {
      run = (h.pixel(x, y) >>> 0) === TITLE ? run + 1 : 0;
      if (run > 130) { var a = W, z = 0; for (x = 0; x < W; x++) if ((h.pixel(x, y + 14) >>> 0) === TITLE) { a = Math.min(a, x); z = x; } return [a, y, z - a + 1]; }
    }
    return null;
  }
  h.wait(2500); h.key('Escape'); h.wait(300); open('calculator');
  var calc = front(); ok('the calculator is there', !!calc && calc[2] > 200, true); h.drag(calc[0] + 60, calc[1] + 12, 760, calc[1] + 12); h.wait(200); calc = front();
  size(480, 700); var c2 = front(); ok('pulled in from the right', c2 && [c2[0] + c2[2] <= 480, c2[0] >= 0, c2[2]], [true, true, calc[2]]);
  size(1024, 700); ok('back at its own place', front(), calc);
  size(1024, 420); c2 = front(); ok('pulled up from below', c2 && c2[1] < calc[1], true); size(480, 420); size(1024, 700); ok('back also after two steps', front(), calc);
  h.drag(calc[0] + 60, calc[1] + 12, 760, 330); h.wait(200); var low = front(); size(480, 700); c2 = front(); ok('half below the screen by the user: it stays there, but not beside it', [c2[1], c2[0] + c2[2] <= 480], [low[1], true]); size(1024, 700); ok('and back', front(), low);
  size(480, 700); c2 = front(); h.drag(c2[0] + 60, c2[1] + 12, 90, 200); h.wait(200); c2 = front(); size(1024, 700); ok('where the user puts it, there it stays', front(), c2); h.key('F4', 4); h.wait(500);
  open('editor'); var ed = front(); ok('the editor is wider than a phone', ed && ed[2] > 480, true);
  size(480, 800); ok('it fills the narrow screen', front(), [0, 1, 480]); size(800, 480); var c3 = front(); ok('and the turned one', c3 && c3[0] >= 0 && c3[0] + c3[2] <= 800, true); size(1024, 700); ok('and is what it was', front(), ed);
  h.dbl ? h.dbl(ed[0] + 200, ed[1] + 12) : (h.click(ed[0] + 200, ed[1] + 12), h.click(ed[0] + 200, ed[1] + 12)); h.wait(400); ok('the user fills the screen with it', front(), [0, 1, 1024]);
  size(480, 800); ok('still full', front(), [0, 1, 480]); h.click(200, 12); h.click(200, 12); h.wait(500); c2 = front(); ok('taken back to its size it is within reach', c2 && c2[0] >= 0 && c2[0] + c2[2] <= 480, true);
  ok('nothing has stopped', h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }), '');
  console.log((n - bad) + ' of ' + n + ' checks passed'); process.exitCode = bad ? 1 : 0;
});
