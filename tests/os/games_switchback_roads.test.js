'use strict';
// Switchback in its window, part four: choosing among the roads with fingers and arrows, and the newer roads in the plain interpreter.    [-v]
var G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, close = [{ close: true }], tmp = 'build/tmp-games/switch_', SMALL = [{ resize: [320, 200] }], d, s;
// ---- the choice of the road with a finger, in the window of a phone, held upright and across, and in a tiny one with the arrows ----
[[[390, 700], [100, 446], [290, 536]], [[640, 330], [80, 218], [560, 218]], [[960, 600], [150, 410], [800, 410]]].forEach(function (z, i) {
  [[1, 8], [2, 11]].forEach(function (q) {
    var d = G.root('switch9'), t = [{ click: z[q[0]] }, { frames: 8 }]; G.put(d, 'switchback.txt', 'rides 2\ntaught 1\nbest9 3700\nmedal9 2\n'); s = run('switchback', flat([[{ resize: z[0] }, { frames: 60 }], key('Enter', 40), t, G.shot('switch_choice' + i), t, [{ frames: 150 }], close]), { root: d, limit: 100000 });
    ok(+s.road === q[1] && +s.rides === 3, 'a finger on road ' + q[1] + ' at ' + z[0] + ' starts ' + s.road + ', races ' + s.rides);
  });
});
d = G.root('switch10'); G.put(d, 'switchback.txt', 'rides 2\nroad 3\ntaught 1\n'); s = run('switchback', flat([[{ resize: [330, 240] }, { frames: 60 }], key('Enter', 40), key('ArrowDown', 5), key('ArrowDown', 5), key('ArrowRight', 5), key('Enter', 200), close]), { root: d, limit: 100000 }); ok(+s.road === 8, 'the arrows in a tiny window: ' + s.road);
// ---- the plain interpreter, as in a browser without WebAssembly: every new road can be drawn there, coarser ----
[8, 9, 10, 11].forEach(function (k) { var t = Date.now(), d = G.root('switch11'), r = G.play('switchback', flat([SMALL, [{ frames: 30 }], [{ shot: tmp + 'i.png' }], close]), { root: d, args: ['ride', '4', '' + k], interp: true, clock: 'real', limit: 200000 }), p; ok(!r.error, 'interpreted, road ' + k + ': ' + r.error); p = G.pixels(tmp + 'i.png'); ok(p.w === 320, 'no picture'); if (process.argv[2] === '-v') console.log('interpreted, road ' + k, Date.now() - t, 'ms'); });
G.end('Switchback, its roads');
