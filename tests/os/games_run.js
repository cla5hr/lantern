'use strict';
// Starts one game without the system: play(source, events, {root, args, check, interp, limit}).
// Each root is a fresh folder in build/tmp-games, so tests never see each other's saved games.
// While a game runs, Math.random is seeded and the clock moves by one ms each time it is read, so
// that every run is the same and a failure can be repeated. clock: 'real' leaves the clock alone.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), imgs = {};
var GAMES = { taper: 'apps/taper/main.tlw', lariat: 'apps/lariat.tlw', thaw: 'apps/thaw/main.tlw', sootfall: 'apps/sootfall/main.tlw', vesper: 'apps/vesper.tlw', weatherjar: 'apps/weatherjar.tlw', glim: 'apps/glim/main.tlw', neap: 'apps/neap/main.tlw', bluster: 'apps/bluster/main.tlw', switchback: 'apps/switchback/main.tlw', holm: 'apps/holm/main.tlw', chess: 'apps/chess/main.tlw', laurels: 'apps/laurels.tlw' };
var SIZE = { taper: [680, 560], lariat: [760, 540], thaw: [860, 600], sootfall: [896, 496], vesper: [800, 500], weatherjar: [840, 580], glim: [760, 620], neap: [960, 588], bluster: [960, 560], switchback: [960, 600], holm: [920, 640], chess: [980, 680], laurels: [760, 560] };
function root(name) { var d = path.join('build/tmp-games/roots', name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'home/.games'), { recursive: true }); fs.mkdirSync(path.join(d, 'sys/share'), { recursive: true }); fs.copyFileSync('share/games.txt', path.join(d, 'sys/share/games.txt')); return d; }
function play(game, events, o) {
  o = o || {}; var s = o.seed || 77, keep = Math.random, clock = process.hrtime.bigint, t = 0n; imgs[game] = imgs[game] || C.compile(GAMES[game]);
  Math.random = function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  if (o.clock !== 'real') process.hrtime.bigint = function () { return t += 1000000n; };
  try { return U.run(imgs[game], { root: o.root, args: o.args || [], events: events, frames: 0, check: o.check, interp: o.interp, limit: o.limit, log: function (b) { process.stdout.write(b); } }); } finally { Math.random = keep; process.hrtime.bigint = clock; }
}
function saved(dir, game) { // "key value" lines of a game's progress
  var r = {}, f = path.join(dir, 'home/.games', game + '.txt');
  if (fs.existsSync(f)) fs.readFileSync(f, 'utf8').split('\n').forEach(function (l) { var i = l.indexOf(' '); if (i > 0) r[l.slice(0, i)] = l.slice(i + 1); }); return r;
}
// ---- for scripted tests: checks are counted; with -v pictures go to build/tmp-games/play_NAME.png and times are shown ----
var n = 0, bad = 0, talk = process.argv[2] === '-v';
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function run(game, ev, o) { var t = Date.now(), r = play(game, ev, o); ok(!r.error, game + ': ' + r.error + (r.trace ? '\n  ' + r.trace.join('\n  ') : '')); ok(r.code === 0, game + ' ended with ' + r.code); if (talk) console.log(game, Date.now() - t, 'ms'); return saved(o.root, game); }
function flat(a) { return [].concat.apply([], a); }
function key(k, frames) { return [{ key: k }, { frames: frames || 1 }]; }
function hold(k, frames) { return [{ raw: [1, 0, 0, 0, k, 0, 0, 0] }, { frames: frames }, { raw: [2, 0, 0, 0, k, 0, 0, 0] }]; }
function shot(name) { return talk ? [{ shot: 'build/tmp-games/play_' + name + '.png' }] : []; }
// ---- files of a game while it runs, and pictures in numbers ----
function put(dir, name, text) { fs.writeFileSync(path.join(dir, 'home/.games', name), text); }
function has(dir, name) { return fs.existsSync(path.join(dir, 'home/.games', name)); }
function read(dir, name) { return has(dir, name) ? fs.readFileSync(path.join(dir, 'home/.games', name), 'latin1') : ''; }
function meanwhile(f) { return [{ get frames() { f(); return 1; } }]; } // does something while the game runs
function pixels(f) { // a picture by host/png.js: width, height and a function that gives the brightness of a place, 0-765
  var b = fs.readFileSync(f), w = b.readUInt32BE(16), h = b.readUInt32BE(20), z = [], p = 33; while (b.toString('latin1', p + 4, p + 8) === 'IDAT') { z.push(b.subarray(p + 8, p + 8 + b.readUInt32BE(p))); p += 12 + b.readUInt32BE(p); }
  var r = zlib.inflateSync(Buffer.concat(z)); fs.unlinkSync(f); return { w: w, h: h, at: function (x, y) { var q = y * (w * 3 + 1) + 1 + x * 3; return r[q] + r[q + 1] + r[q + 2]; } };
}
function differ(a, b) { // the part of two pictures that is not alike
  var n = 0, all = 0; for (var y = 0; y < a.h; y += 5) for (var x = 0; x < a.w; x += 5) { all++; if (Math.abs(a.at(x, y) - b.at(x, y)) > 40) n++; } return n / all;
}
function end(what) { console.log((n - bad) + ' of ' + n + ' checks passed in ' + what); process.exitCode = bad ? 1 : 0; }
module.exports = { put: put, has: has, read: read, meanwhile: meanwhile, pixels: pixels, differ: differ, ok: ok, run: run, flat: flat, key: key, hold: hold, shot: shot, end: end, LEFT: 256, RIGHT: 257, GAMES: GAMES, SIZE: SIZE, root: root, play: play, saved: saved };
