'use strict';
// The Playground's pages with WebAssembly and WebGL, in Moth's window on the whole machine: at the size of a desk and of a phone.
//   node tests/web/demos.test.js [--shots DIR] [--check]
var fs = require('fs'), path = require('path'), headless = require('../../host/headless.js'), ROOT = path.join(__dirname, '../..'), args = process.argv.slice(2), dir = args.indexOf('--shots') >= 0 ? args[args.indexOf('--shots') + 1] : null, good = 0, bad = 0;
process.chdir(ROOT);
// the module that lies there must be what its text says
var A = require('../js/wasm_text.js'), D = 'web/playground.example/';
check('race.wasm comes from race.txt', Buffer.from(A.assemble(fs.readFileSync(D + 'race.txt', 'utf8'))).equals(fs.readFileSync(D + 'race.wasm')), true);
function check(what, got, want) { var ok = want instanceof RegExp ? want.test(got) : got === want; if (ok) good++; else { bad++; console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got === undefined ? null : got).slice(0, 600) + '\n  want ' + want); } }
require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  [['desk', 1024, 700, [58, 678], 280], ['phone', 360, 640, null, 356]].forEach(function (s) {
    var W = s[1], H = s[2], h = new headless.Headless(img, { width: W, height: H, net: require('../../host/net.js').create({ system: img.system, log: function () { } }), check: args.indexOf('--check') >= 0, limit: 90000 });
    function shot(n) { if (dir) h.shot(path.join(dir, 'demo-' + s[0] + '-' + n + '.png')); }
    function text() { h.clip = null; h.key('a', 2); h.wait(120); h.key('c', 2); for (var i = 0; i < 40 && !h.clip; i++) h.wait(150); return h.clip || ''; }      // on a busy computer it takes longer
    function go(u) { h.key('l', 2); h.wait(120); h.type(u); h.key('Enter'); h.wait(2500); }
    function waits(re, ms) { var t; for (var i = 0; i < ms; i += 500) { h.wait(500); t = text(); if (re.test(t)) return t; } return t; }
    // the lit paper (from where the canvas begins, s[4]), pixels much brighter in red than in blue: how many, the middle, how tall
    function warm() { var n = 0, x, y, at = 0, top = 0, end = 0; for (y = s[4]; y < H - 60; y += 3) for (x = 40; x < W - 40; x += 3) { var p = h.pixel(x, y), r = p & 255, b = p >> 16 & 255; if (r > 150 && r - b > 60) { n++; at += x; if (!top) top = y; end = y; } } return { n: n, x: at / n | 0, y: (top + end) / 2 | 0, tall: end - top }; }
    try {
      h.wait(2500); h.key('Escape'); h.wait(400);
      if (s[3]) h.click(s[3][0], s[3][1]); else h.click(30, H - 20);
      h.wait(500); shot('start'); h.type('moth'); h.wait(300); h.key('Enter'); h.wait(3000);
      go('playground.example/race.html'); shot('race0');
      var t = waits(/Both came to the same result/, 40000); shot('race'); check(s[0] + ': the race ends, both alike', t, /WebAssembly was [\d.]+ times as fast\. Both came to the same result/); if (!bad) console.log(s[0] + ': ' + /WebAssembly was [\d.]+ times as fast/.exec(t)[0]);
      go('playground.example/lantern.html'); h.wait(2500); shot('lantern'); check(s[0] + ': the lantern is lit', warm().n > 400, true); t = text(); check(s[0] + ': and counts its pictures', t, /[\d.]+ ms a picture, seen/); console.log(s[0] + ': ' + (/[\d.]+ ms a picture/.exec(t) || ['?'])[0]);
      function angle() { return +(/from (\d+)° above/.exec(text()) || [0, -1])[1]; }
      var a = warm(); check(s[0] + ': where one looks from', angle(), 18); h.drag(a.x, a.y - 20, a.x + 20, a.y + 40); h.wait(300); check(s[0] + ': pulled down by 60, 0.008 for each', angle(), 46); shot('turned');
      go('playground.example/'); shot('index'); check(s[0] + ': both have a card', text(), /Paper lantern[\s\S]*A race/);
      if (h.halted) check('halted', h.output.slice(-10).join('\n'), '');
    } catch (e) { bad++; console.log('FAIL ' + s[0] + ': ' + e.message + '\n' + h.output.slice(-12).join('\n')); }
  });
  console.log('demos: ' + good + ' passed, ' + bad + ' failed'); process.exitCode = bad ? 1 : 0;
});
