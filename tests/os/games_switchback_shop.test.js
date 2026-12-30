'use strict';
// The workshop of Switchback in its window: a road is drawn with the mouse, kept by itself, changed, taken back, named, ridden, flown over, thrown away; a full disk, a file that somebody else has changed,
// files that are no roads; small windows. Whoever presses anything anywhere does no harm: games_switchback_press.test.js. The rules behind it: games_switchback_plan.test.js.    [-v [PART]]
var fs = require('fs'), path = require('path'), G = require('./games_run.js'), ok = G.ok, d, r, a, b, c, i, only = process.argv[3];
function M(k, x, y, btn) { return { raw: [k, 0, x, y, 0, 0, 0, btn || 0] }; }
function click(x, y) { return [M(3, x, y), { frames: 1 }, M(4, x, y), { frames: 1 }, M(5, x, y), { frames: 2 }]; }
function drag(p) { var e = [M(3, p[0][0], p[0][1]), M(4, p[0][0], p[0][1])], l = p[p.length - 1]; p.slice(1).forEach(function (q) { e.push(M(3, q[0], q[1]), { frames: 1 }); }); return e.concat([M(5, l[0], l[1]), { frames: 2 }]); }
function key(k, n) { return [{ key: k }, { frames: n || 2 }]; }
function keys(s) { return s.split('').map(function (k) { return [{ text: k }, { frames: 1 }]; }); }
function line(w, h, top) { var p = []; for (var i = 0; i <= 40; i++) { var u = i / 40; p.push([Math.round(w / 2 + Math.sin(u * 11) * w * 0.3), Math.round(top + u * h)]); } return p; }
function shot(n) { return G.shot('shop_' + n); }
function dir(d, f) { return path.join(d, 'home/Roads', f || ''); }
function list(d) { return fs.existsSync(dir(d)) ? fs.readdirSync(dir(d)).sort() : []; }
function go(d, ev, o) { return G.run('switchback', [ev, { close: true }].flat(9), Object.assign({ root: d, args: ['build'], limit: 200000 }, o || {})); }
function points(b) { return b[10 + b[9] + 10]; }                 // behind the name and ten bytes about the land
function name(b) { return b.toString('utf8', 10, 10 + b[9]); }
function part(n, f) { if (only ? only === n : n !== 'any') f(); }
var DRAW = drag(line(690, 300, 90)), seen = {};
function look(d, n) { return G.meanwhile(function () { var l = list(d); seen[n] = { files: l, data: l.map(function (f) { return fs.readFileSync(dir(d, f)); }) }; }); }

part('draw', function () {                                      // drawn, kept, taken back, done again, named
  d = G.root('shop1'); go(d, [{ frames: 5 }, shot('empty'), DRAW, look(d, 'soon'), { frames: 90 }, look(d, 'drawn'), shot('drawn'), { text: 'z' }, { frames: 90 }, look(d, 'back'), { text: 'y' }, { frames: 90 }, look(d, 'again'),
    key('Tab'), key('Tab'), key('Tab'), key('PageUp'), key('Delete'), { frames: 90 }, look(d, 'less'), click(120, 20), click(120, 20), { frames: 2 }, keys('Way of mirrors'), key('Enter'), { frames: 90 }, look(d, 'named'), shot('named')]);
  ok(seen.soon.files.length === 0 && seen.drawn.files.join() === 'My road.road', 'not kept, or too soon: ' + JSON.stringify([seen.soon.files, seen.drawn.files])); a = seen.drawn.data[0]; ok(a && a.toString('latin1', 0, 4) === 'SWRD' && points(a) > 12 && a.length < 1600, 'what was kept: ' + (a && a.length));
  ok(seen.back.data[0] && seen.back.data[0].equals(a), 'nothing is no road, and does not replace one'); ok(seen.again.data[0].equals(a), 'done again, but not the same'); ok(points(seen.less.data[0]) === points(a) - 1, 'the point is still there: ' + points(a) + ', ' + points(seen.less.data[0]));
  ok(seen.named.files.length === 1 && /^Way of mirrors\.road$/.test(seen.named.files[0]) && /^Way of mirrors$/.test(name(seen.named.data[0])), 'the name: ' + seen.named.files);
});
part('files', function () {                                     // two of the same name; one that somebody else has changed; one that comes along is copied
  d = G.root('shop2'); go(d, [DRAW, { frames: 90 }]); go(d, [DRAW, { frames: 90 }]); ok(list(d).join() === 'My road 2.road,My road.road', 'two roads of one name: ' + list(d)); go(d, [{ frames: 5 }, { text: 'e' }, { frames: 5 }, key('Tab'), key('ArrowRight'), { frames: 90 }, key('ArrowRight'), { frames: 90 }], { args: ['/home/Roads/My road 2.road'] }); ok(list(d).join() === 'My road 2.road,My road.road', 'the second one wanders: ' + list(d)); a = fs.readFileSync(dir(d, 'My road.road'));
  go(d, [{ frames: 5 }, { text: 'e' }, { frames: 5 }, key('Tab'), key('ArrowRight'), { frames: 90 }, look(d, 'one'), G.meanwhile(function () { fs.writeFileSync(dir(d, 'My road.road'), 'somebody else'); }), key('ArrowRight'), { frames: 90 }, shot('other')], { args: ['/home/Roads/My road.road'] });
  ok(seen.one.files.length === 2 && !seen.one.data[1].equals(a), 'a changed road stays where it is: ' + seen.one.files); ok(list(d).join() === 'My road 2.road,My road 3.road,My road.road' && fs.readFileSync(dir(d, 'My road.road'), 'utf8') === 'somebody else', 'somebody else\'s file is gone: ' + list(d));
  d = G.root('shop3'); G.put(d, 'switchback.txt', 'rides 1\n'); go(d, [{ frames: 5 }, key('Escape', 5), key('ArrowRight', 3), shot('shelf'), { text: 'e' }, { frames: 60 }, look(d, 'none'), key('Tab'), key('Tab'), key('ArrowLeft'), { frames: 90 }, shot('example')]); ok(seen.none.files.length === 0 && list(d).join() === 'Shoelace.road' && !fs.readFileSync(dir(d, 'Shoelace.road')).equals(fs.readFileSync('apps/switchback/roads/shoelace.road')), 'the one that comes along: ' + seen.none.files + ', ' + list(d));
});
part('full', function () {                                      // the disk takes nothing: it is said, nothing breaks, and closing asks once
  d = G.root('shop4'); fs.writeFileSync(path.join(d, 'home/Roads'), 'in the way'); go(d, [DRAW, { frames: 90 }, shot('full'), { close: true }, { frames: 5 }, { shot: 'build/tmp-games/shop_a.png' }, G.meanwhile(function () { fs.unlinkSync(path.join(d, 'home/Roads')); }), key('Enter'), { frames: 400 }, look(d, 'room')]);
  a = G.pixels('build/tmp-games/shop_a.png'); ok(a.w === 960, 'the window went away'); ok(seen.room.files.join() === 'My road.road', 'kept as soon as there is room: ' + seen.room.files);
});
part('ride', function () {                                      // a ride from the top to the gate, one from the middle, a flight, and back; then a race on it with a medal
  d = G.root('shop5'); go(d, [{ resize: [720, 410] }, { frames: 2 }, drag([[230, 80], [265, 120], [230, 165], [255, 210], [245, 250]]), { frames: 90 }, { text: 'r' }, { frames: 330 }, { shot: 'build/tmp-games/shop_a.png' }, { frames: 100 }, { shot: 'build/tmp-games/shop_b.png' }, key('Escape', 5), { shot: 'build/tmp-games/shop_c.png' }, shot('back'), key('Tab'), key('Tab'), key('Tab'), { text: 'r' }, { frames: 60 }, shot('ride'), { text: 'p' }, { frames: 3 }, shot('pause'), key('Tab'), key('Tab'), key('Enter', 4), { text: 'f' }, { frames: 40 }, { shot: 'build/tmp-games/shop_d.png' }, shot('fly'), key('Escape', 4), { shot: 'build/tmp-games/shop_e.png' }]);
  a = ['a', 'b', 'c', 'd', 'e'].map(function (n) { return G.pixels('build/tmp-games/shop_' + n + '.png'); }); ok(G.differ(a[0], a[1]) > 0.05, 'the ride does not move'); ok(G.differ(a[1], a[2]) > 0.3 && G.differ(a[2], a[4]) < 0.1, 'not back in the workshop: ' + G.differ(a[2], a[4])); ok(G.differ(a[2], a[3]) > 0.3, 'no flight');
  r = go(d, [{ resize: [320, 200] }, { frames: 2600 }, shot('raced')], { args: ['ride', '4', '/home/Roads/My road.road', 'clock'] }); a = Object.keys(r).filter(function (k) { return /^best\d{10}$/.test(k); })[0]; ok(a && +r[a] > 900 && +r[a] < 2400 && +r['medal' + a.slice(4)] >= 1, 'the race on it: ' + JSON.stringify(r)); ok(!r.best1 && !r.gold1 && r.road === undefined, 'counted for one of the twelve');
  ok(/^switchback own$/m.test(G.read(d, 'awards.txt')) && !/switchback gold/.test(G.read(d, 'awards.txt')) && a && G.has(d, 'switchback.ghost' + a.slice(4)), 'the laurel or the light of the run: ' + G.read(d, 'awards.txt'));
});
part('tip', function () {                                       // what a button of the ride has written under itself does not stay when the ride is over
  d = G.root('shop11'); go(d, [DRAW, { frames: 90 }, { shot: 'build/tmp-games/shop_a.png' }, { text: 'r' }, { frames: 60 }, M(3, 906, 20), { frames: 700 }, { shot: 'build/tmp-games/shop_b.png' }, key('Escape', 30), { shot: 'build/tmp-games/shop_c.png' }]);
  a = ['a', 'b', 'c'].map(function (n) { var p = G.pixels('build/tmp-games/shop_' + n + '.png'), s = ''; for (var y = 46; y < 62; y += 2) for (var x = 870; x < 946; x += 2) s += p.at(x, y) + ' '; return s; }); ok(a[0] !== a[1], 'the ride goes on'); ok(a[0] === a[2], 'the small box of the ride is still there');
});
part('way', function () {                                       // a finished road stays in its file when a surprise or an empty map takes its place; Z brings it back into its own file; a surprise that nobody has touched makes room for the next one
  var MORE = click(578, 20), NOTHING = click(480, 363), SURPRISE = click(652, 20); function same(n, i) { return !!seen[n].data[i] && seen[n].data[i].equals(a); }
  d = G.root('shop13'); go(d, [DRAW, { frames: 90 }, look(d, 'own'), SURPRISE, { frames: 120 }, look(d, 'luck'), shot('surprise'), SURPRISE, { frames: 120 }, look(d, 'more'), { text: 'z' }, { frames: 90 }, { text: 'z' }, { frames: 90 }, look(d, 'home'), { text: 'y' }, key('Tab'), key('Delete'), { frames: 90 }, look(d, 'changed')]);
  a = seen.own.data[0]; i = seen.luck.files.indexOf('My road.road'); ok(seen.own.files.join() === 'My road.road' && seen.luck.files.length === 2 && i >= 0 && same('luck', i), 'a surprise took the place of a road: ' + seen.luck.files);
  ok(seen.more.files.length === 2 && same('more', seen.more.files.indexOf('My road.road')), 'two surprises, two files: ' + seen.more.files); i = seen.home.files.indexOf('My road.road'); ok(seen.home.files.length === 2 && same('home', i), 'taken back, but not to its own file: ' + seen.home.files);
  i = seen.changed.files.indexOf('My road.road'); ok(seen.changed.files.length === 2 && i >= 0 && points(seen.changed.data[i]) === points(a) - 1, 'and there it goes on: ' + seen.changed.files + ' ' + points(seen.changed.data[i]) + ' of ' + points(a));
  d = G.root('shop13'); go(d, [DRAW, { frames: 90 }, look(d, 'own'), MORE, { frames: 3 }, shot('menu'), NOTHING, { frames: 30 }, drag(line(690, 260, 110)), { frames: 90 }, look(d, 'second')]); a = seen.own.data[0];
  ok(seen.second.files.join() === 'My road 2.road,My road.road' && same('second', 1) && !same('second', 0), 'begun with nothing: ' + seen.second.files);
});
part('hold', function () {                                      // keys while the mouse still holds a point: taken back until nothing is left; help, and a ride. Afterwards all is as always, and it is kept by itself
  function hold(more) { return [{ frames: 5 }, DRAW, { frames: 100 }, M(3, 212, 244), { frames: 1 }, M(4, 212, 244), { frames: 1 }, M(3, 242, 244, 1), { frames: 2 }, more, M(3, 262, 254, 1), { frames: 2 }, M(5, 262, 254), { frames: 3 }]; }
  d = G.root('shop12'); go(d, [hold([{ text: 'z' }, { frames: 2 }, { text: 'z' }, { frames: 2 }]), { frames: 90 }, { text: 'y' }, { frames: 90 }]); ok(points(fs.readFileSync(dir(d, 'My road.road'))) === 41, 'taken back while a point is held');
  [[{ text: 'h' }, { frames: 3 }], [{ text: 'r' }, { frames: 60 }]].forEach(function (more, i) { d = G.root('shop12'); go(d, [hold(more), key(i ? 'Escape' : 'Enter'), { frames: 5 }, key('Delete'), key('Delete'), { frames: 120 }, look(d, 'held')]); ok(points(seen.held.data[0]) === 39, 'not kept by itself after ' + more[0].text + ': ' + points(seen.held.data[0])); });
});
part('bad', function () {                                       // what is no road is not opened, and is not touched
  [Buffer.from('nothing'), Buffer.alloc(5000, 7), Buffer.concat([Buffer.from('SWRD'), Buffer.from([9]), Buffer.alloc(200, 1)]), Buffer.alloc(0)].forEach(function (x, i) { d = G.root('shop6'); fs.mkdirSync(path.join(d, 'home/Downloads')); var f = path.join(d, 'home/Downloads/x.road'); fs.writeFileSync(f, x); go(d, [{ frames: 5 }, i ? [] : shot('bad'), key('Enter', 60)], { args: ['/home/Downloads/x.road'] }); ok(fs.readFileSync(f).equals(x) && !list(d).length, 'a file that is no road, ' + i); });
});
part('stuck', function () {                                     // up a mountain, not down: nobody arrives, that is said, and no race begins on it
  d = G.root('shop10'); G.put(d, 'switchback.txt', 'rides 1\n'); var up = []; for (i = 0; i < 70; i++) up.push({ key: 'PageUp' }, { frames: 1 }); r = go(d, [drag([[300, 100], [340, 160], [300, 230], [330, 300], [320, 360]]), { frames: 60 }, { key: 'Tab' }, { key: 'Tab' }, { key: 'Tab' }, { key: 'Tab' }, { key: 'Tab' }, { frames: 2 }, up, { frames: 90 }, shot('stuck'), key('Escape', 60), shot('unfinished'), { shot: 'build/tmp-games/shop_a.png' }, key('Enter', 200), { shot: 'build/tmp-games/shop_b.png' }]);
  ok(list(d).join() === 'My road.road', 'not kept: ' + list(d)); ok(+r.rides === 1, 'a race on a road that nobody finishes: ' + JSON.stringify(r)); a = G.pixels('build/tmp-games/shop_a.png'); b = G.pixels('build/tmp-games/shop_b.png'); ok(G.differ(a, b) < 0.2, 'something began: ' + G.differ(a, b));
});
part('away', function () { d = G.root('shop7'); go(d, [DRAW, { frames: 90 }, click(577, 20), { frames: 2 }, shot('more'), click(480, 420), { frames: 2 }, shot('away'), key('Tab'), key('Enter', 60), shot('gone')]); a = fs.existsSync(path.join(d, 'home/.basket/1')) ? fs.readdirSync(path.join(d, 'home/.basket/1')) : []; ok(!list(d).length && a.join() === 'My road.road', 'thrown away: ' + list(d) + '; ' + a); });
part('small', function () {
  [[360, 600], [480, 320], [320, 240], [640, 360]].forEach(function (z) { var w = z[0], h = z[1], n = w + 'x' + h, t = function (k) { return click(Math.round(6 + (w - 12) * (k + 0.5) / 4), 57); }; d = G.root('shop8'); go(d, [{ resize: z }, { frames: 3 }, drag(line(w, h - 190, 120)), { frames: 80 }, shot(n), t(1), shot(n + '_high'), t(2), key('Tab'), key('Tab'), shot(n + '_look'), t(3), shot(n + '_land'), key('Escape', 60), shot(n + '_roads')]); ok(list(d).length === 1, n + ': nothing was drawn'); });
});
part('any', function () {                                       // presses, pulls and keys without any sense; a part of it with every access to memory checked. LONG=20 SEED=7: a night of it
  var seed = +process.env.SEED || 11, long = +process.env.LONG || 1; function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff; return (seed >> 8) % n; }
  for (i = 0; i < 4 * long; i++) { var ev = [], w = [720, 640, 360][i % 3], h = [400, 360, 560][i % 3]; ev.push({ resize: [w, h] }, DRAW);
    for (var k = 0; k < (i % 4 === 3 ? 40 : 100); k++) { var q = rnd(12), x = rnd(w), y = rnd(h); if (q < 4) ev.push(click(x, y)); else if (q < 6) ev.push(drag([[x, y], [rnd(w), rnd(h)], [rnd(w), rnd(h)]])); else if (q === 6) ev.push([{ wheel: rnd(2) ? 100 : -100, at: [x, y] }, { frames: 1 }]); else if (q === 7) ev.push(click(w - 200 + rnd(200), 50 + rnd(h - 60))); else if (q === 8) ev.push({ frames: 1 + rnd(i % 4 === 3 ? 3 : 30) }); else if (q === 9) ev.push({ resize: [320 + rnd(700), 200 + rnd(450)] }, { frames: 1 }, { resize: [w, h] }, { frames: 1 }); else ev.push(key(['Tab', 'Delete', 'PageUp', 'PageDown', 'ArrowLeft', 'ArrowUp', 'z', 'y', 's', 'd', '+', 'r', 'f', 'Escape', 'Enter'][rnd(i % 4 === 3 ? 11 : 15)], 1 + rnd(i % 4 === 3 ? 2 : 6))); }
    d = G.root('shop9'); go(d, ev, { check: i % 4 === 3 }); list(d).forEach(function (f) { ok(fs.readFileSync(dir(d, f)).toString('latin1', 0, 4) === 'SWRD', 'a damaged file: ' + f); }); }
});
G.end('Switchback, its workshop');
