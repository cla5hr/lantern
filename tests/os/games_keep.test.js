'use strict';
// What a player has reached stays: two windows of one game, a window or a page closed in the middle, another deal by mistake.
var G = require('./games_run.js');
var ok = G.ok, run = G.run, key = G.key, flat = G.flat, put = G.put, has = G.has, read = G.read, meanwhile = G.meanwhile, close = [{ close: true }], d, s, i, ev;
// ---- Lariat: a key held down at the end writes no name; the points count when the window is closed ----
d = G.root('fault_lariat'); put(d, 'player.txt', 'name 5\n'); var ev = [key('Enter', 2)]; for (i = 0; i < 60; i++) ev.push(G.hold(i % 20 < 10 ? G.RIGHT : G.LEFT, 14), [{ frames: 3 }]);
s = run('lariat', flat(ev.concat([close])), { root: d }); ok(+s.best1 > 0, 'Lariat: closed, and the points are gone: ' + JSON.stringify(s));
ev.push([{ frames: 2400 }]); for (i = 0; i < 300; i++) ev.push([{ raw: [1, 0, 0, 0, 113, 113, 16, 0] }, { frames: 2 }]); s = run('lariat', flat(ev.concat([close])), { root: d }); ok(+s.best2 > 0 && +s.best_name1 === 5 && +s.best_name2 === 5, 'Lariat: a held key wrote ' + JSON.stringify(s));
// ---- two windows of one game: what the other one wrote meanwhile stays ----
d = G.root('fault_two');
s = run('thaw', flat([key('Enter', 60), meanwhile(function () { put(d, 'thaw.txt', 'wins 4\nbest 900\n'); }), key('m', 5), close]), { root: d, args: ['3'] }); ok(+s.wins === 4 && +s.best === 900, 'Thaw forgot ' + JSON.stringify(s));
d = G.root('fault_two2'); ev = [key('Enter', 2)]; for (i = 0; i < 60; i++) ev.push(G.hold(i % 20 < 10 ? G.RIGHT : G.LEFT, 14), [{ frames: 3 }]); ev.push(meanwhile(function () { put(d, 'lariat.txt', 'best1 99999\nbest2 1\nbest_name1 3\nbest_name2 4\n'); }));
s = run('lariat', flat(ev.concat([close])), { root: d }); ok(+s.best1 === 99999 && +s.best_name1 === 3 && +s.best2 > 1 && +s.best3 === 1 && +s.best_name3 === 4, 'the lists of two windows were not joined: ' + JSON.stringify(s));
ok(!has(d, 'lariat.txt.new'), 'a part of a file was left');
// ---- what is being played is on the disk before the window is closed; a window that did nothing takes nothing away ----
d = G.root('fault_keep'); var seen = '';
run('thaw', flat([key('Enter', 60), key('1', 12), key('2', 12), key('3', 12), meanwhile(function () { seen = read(d, 'thaw.run'); }), close]), { root: d, args: ['5'] }); ok(/^5 0 0 ([a-j]{2})+$/.test(seen), 'Thaw keeps nothing while one plays: ' + seen);
d = G.root('fault_keep2'); run('glim', flat([[{ frames: 60 }], key('Enter', 60), key('Enter', 3), meanwhile(function () { seen = read(d, 'glim.run'); }), close]), { root: d, args: ['0', '5'] }); ok(/^0 5 0 \d+ 0 [012]{36}$/.test(seen), 'Glim keeps nothing while one plays: ' + seen);
d = G.root('fault_keep3'); run('sootfall', flat([[{ frames: 20 }], key('Enter', 3)].concat(Array.from('        ').map(function () { return key(' ', 9); }), [meanwhile(function () { seen = read(d, 'sootfall.run'); }), close])), { root: d }); ok(seen.length > 1000, 'Sootfall keeps nothing on the first floor');
['thaw', 'glim', 'sootfall'].forEach(function (g) { var dir = G.root('fault_other'), f = g + '.run'; run(g, flat([[{ frames: 5 }], meanwhile(function () { put(dir, f, 'of another window'); }), close]), { root: dir, args: g === 'thaw' ? ['5'] : [] }); ok(read(dir, f) === 'of another window', g + ' took away what another window kept'); });
// ---- another deal and another garden can be taken back ----
d = G.root('fault_back'); run('thaw', flat([key('Enter', 60), key('1', 12), key('2', 12), key('n', 60), key('z', 12), close]), { root: d, args: ['5'] }); ok(/^5 0 0 ([a-j]{2}){2}$/.test(read(d, 'thaw.run')), 'Thaw: the deal before is gone: ' + read(d, 'thaw.run'));
d = G.root('fault_back2'); run('glim', flat([key('Enter', 60), key('Enter', 3), key('n', 400), key('z', 12), close]), { root: d, args: ['0', '5'] }); ok(/^0 5 0 \d+ 0 [012]{36}$/.test(read(d, 'glim.run')), 'Glim: the garden before is gone: ' + read(d, 'glim.run'));
// ---- Vesper: a finished evening counts when the window is closed on it ----
d = G.root('fault_vesper'); s = run('vesper', flat([[{ resize: [320, 200] }], key('Enter', 2600), close]), { root: d, args: ['3', 'demo'] }); ok(+s.best1 > 0 && +s.evening === 1, 'Vesper forgot the evening: ' + JSON.stringify(s));
G.end('results that are kept');
