'use strict';
// Switchback in its window, part three: without the focus, fingers and mouse, checked memory.
var cp = require('child_process'), fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, run = G.run, key = G.key, flat = G.flat, close = [{ close: true }], tmp = 'build/tmp-games/switch_', SMALL = [{ resize: [320, 200] }], d, s, a, b, i;
// ---- without the focus: silent and still ----
var S = require('./games_sound.js'), blur = [{ raw: [10, 0, 0, 0, 0, 0, 0, 0] }], mark = [];
function heard(ev) { return S.record('switchback', flat([SMALL, [{ frames: 500 }], ev, [{ frames: 300 }], close]), { root: G.root('switch5'), args: ['ride', '4', '0'], limit: 100000 }); }
a = heard([]); b = heard(blur); function last(l) { return l.reduce(function (m, x) { return x[3] > 0 ? Math.max(m, x[0]) : m; }, 0); } ok(a.length > b.length && last(a) > last(b) + 1000, 'sounds go on without the focus: ' + a.length + ' ' + b.length + ', last at ' + last(a) + ' ' + last(b));
// ---- a phone: pulling to a side, with a finger or the mouse, steers like the key of that side ----
d = G.root('switch6'); s = run('switchback', flat([[{ resize: [480, 800] }, { frames: 40 }], [{ frames: 300 }], G.shot('switch_phone'), [{ frames: 60 }], close]), { root: d, args: ['ride', '4', '6'], limit: 100000 });
function turn(name, ev) { run('switchback', flat([[{ resize: [320, 480] }, { frames: 40 }], key('Enter', 1), [{ frames: 330 }], ev, [{ frames: 26 }, { shot: tmp + name + '.png' }], close]), { root: G.root('switch8'), limit: 100000 }); return G.pixels(tmp + name + '.png'); }
function pull(dx) { return turn('pull', [{ raw: [4, 0, 160, 300, 0, 0, 0, 0] }, { raw: [3, 0, 160 + dx, 300, 0, 0, 0, 1] }]); }
function press(k) { return turn('press', [{ raw: [1, 0, 0, 0, k, 0, 0, 0] }]); }
var pl = pull(-54), pr = pull(54), kl = press(G.LEFT), kr = press(G.RIGHT), far = [G.differ(pl, kl), G.differ(pl, kr), G.differ(pr, kr), G.differ(pr, kl)];
ok(far[1] > far[0] * 1.5 && far[3] > far[2] * 1.5, 'pulling is not steering: ' + far.map(function (v) { return v.toFixed(2); }));
// ---- a few seconds with every access to memory checked, in a small window ----
var t = Date.now(), r = G.play('switchback', flat([[{ resize: [200, 130] }, { frames: 250 }], close]), { root: G.root('switch7'), args: ['ride', '4', '5'], check: true, limit: 200000 }); ok(!r.error, 'with checked memory: ' + r.error + (r.trace ? '\n  ' + r.trace.join('\n  ') : '')); if (process.argv[2] === '-v') console.log('checked', Date.now() - t, 'ms');
G.end('Switchback by hand');
