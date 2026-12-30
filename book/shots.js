'use strict';
// Takes the pictures for the book and the README on the real machine, without a browser:  node book/shots.js [name...]
// Every picture comes from its own freshly started machine; "crop" keeps only the window with its shadow.
var fs = require('fs'), path = require('path'), B = require('../tools/build.js'), H = require('../host/headless.js').Headless, png = require('../host/png.js').png;
var OUT = path.join(__dirname, 'img'), only = process.argv.slice(2), K = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
function grab(h) { var a = h.m.fb - 65536; return Uint32Array.from(new Uint32Array(h.m.cpu.buffer, a, h.m.width * h.m.height)); }
function box(h, bare) { // where the picture differs from the empty desktop
  var now = grab(h), w = h.m.width, hh = h.m.height - 44, x0 = w, y0 = hh, x1 = 0, y1 = 0, x, y;
  for (y = 0; y < hh; y++) for (x = 0; x < w; x++) if (now[y * w + x] !== bare[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1 + 1, y1 + 1];
}
function save(h, name, r) { var a = h.m.fb - 65536 + (r[1] * h.m.width + r[0]) * 4, n = h.m.width * h.m.height * 4; fs.writeFileSync(path.join(OUT, name + '.png'), png(h.m.cpu.U8.subarray(a, h.m.fb - 65536 + n), r[2] - r[0], r[3] - r[1], h.m.width)); }
var focus = require('../toolchain/compile.js').compile('os/kernel.tlw', { entry: 'k_start' }).syms.filter(function (s) { return s.data && /wm\.tlw:_focus$/.test(s.name); })[0].off + 0x810000;
function title(h) { // the upper left corner of the window in front, from the kernel's own memory
  var M = h.m.cpu.M32, w = M[focus - 65536 >> 2] - 65536 >> 2; return [M[w + 4] - 1, M[w + 5] - 30];
}
function open(h, what) { h.click(60, h.m.height - 22); h.wait(300); h.type(what); h.wait(250); h.key('Enter'); h.wait(1300); }
function keys(h, list, ms) { list.forEach(function (k) { h.key(K[k] || k); h.wait(ms || 120); }); }
function web(h, url) { open(h, 'moth'); h.wait(800); h.key('l', 2); h.wait(100); h.type(url + '\n'); h.wait(3000); }
var shots = {
  desktop: [{ w: 1280, h: 800, full: true, keep: true }, function () { }],
  bare: [{ w: 1280, h: 800, full: true }, function () { }],
  launcher: [{ full: true }, function (h) { h.click(60, h.m.height - 22); h.wait(500); }],
  search: [{}, function (h) { h.click(60, h.m.height - 22); h.wait(300); h.type('12*(3+4)'); h.wait(400); }],
  files: [{}, function (h) { open(h, 'files'); h.wait(400); }],
  editor: [{}, function (h) { open(h, 'terminal'); h.type('open Documents/Moths.tlw; exit\n'); h.wait(1500); h.key('F5'); h.wait(2500); }],
  hero: [{ w: 1600, h: 1000, full: true }, function (h) {
    function place(x, y) { var b = title(h); h.drag(b[0] + 90, b[1] + 14, b[0] + 90 + x - b[0], b[1] + 14 + y - b[1]); h.wait(600); }
    web(h, 'duskcourier.example'); place(120, 28); open(h, 'holm'); h.key('Enter'); h.wait(500); place(668, 74); open(h, 'terminal'); h.type('say hello\n'); h.wait(600); place(48, 560);
    open(h, 'calculator'); h.type('6*7\n'); h.wait(300); place(1262, 410); open(h, 'vesper'); h.key('Enter'); h.wait(500); h.key(' '); h.wait(5000); place(470, 400); h.wait(500); }],
  finale: [{ page: true }, function (h) { web(h, 'lantern.example'); h.click(640, 655); h.wait(100); for (var i = 0; i < 80; i++) h.wait(500); }],
  find: [{}, function (h) { h.key(' ', 2); h.wait(300); h.type('moths'); h.wait(1200); }],
  controllers: [{}, function (h) { open(h, 'controllers'); h.stick(0, ''); h.wait(9000); h.stick(0, 'B', { x: -0.8 }, 32); h.stick(0, 'B Left'); h.wait(100); }],
  night: [{ w: 1280, h: 800, full: true }, function (h) {
    function place(x, y) { var b = title(h); h.drag(b[0] + 90, b[1] + 14, b[0] + 90 + x - b[0], b[1] + 14 + y - b[1]); h.wait(500); }
    open(h, 'terminal'); h.type('echo theme=night >> .settings; echo wallpaper=aurora >> .settings; exit\n'); h.wait(2500); open(h, 'daybook'); h.type('Today the lamp stayed on.\n\nWrote a program, broke it, fixed it.\n'); place(130, 60);
    open(h, 'files'); h.type('Pic'); h.key('Enter'); h.wait(300); place(470, 360); open(h, 'calculator'); h.type('6*7\n'); h.wait(300); place(940, 90); }],
  snow: [{ w: 1280, h: 800, full: true }, function (h) { open(h, 'terminal'); h.type('echo wallpaper=snow >> .settings; exit\n'); h.wait(9000); }],
  terminal: [{}, function (h) { open(h, 'terminal'); h.type('ls -l Documents\ncat Documents/Keys.txt | grep Ctrl | wc -l\ncalc 2^32\nsay everything you see was made here\n'); h.wait(1500); }],
  flit: [{}, function (h) { open(h, 'terminal'); h.type('flit\n'); h.wait(500); h.type('[3,1,2].sort().map(x => x * x)\n'); h.wait(300); h.type('class Moth { constructor(n) { this.name = n } }\n'); h.wait(300); h.type('new Moth("Vesper")\n'); h.wait(500); }],
  calc: [{}, function (h) { open(h, 'calculator'); h.type('(1.5+2)*sqrt(2)\n'); h.wait(400); }],
  tally: [{}, function (h) { open(h, 'terminal'); h.type('open "Documents/Night garden.csv"; exit\n'); h.wait(1500); }],
  daybook: [{}, function (h) { open(h, 'daybook'); h.type('Today the lamp stayed on.\n\nWrote a program, broke it, fixed it.\n'); h.wait(800); }],
  album: [{}, function (h) { open(h, 'album'); h.wait(700); }],
  paint: [{}, function (h) { open(h, 'terminal'); h.type('/sys/apps/paint.lx "Pictures/Lamp hill.glow" &\n'); h.wait(1500); var b = title(h), x = b[0], y = b[1]; h.key('Tab', 4); h.wait(300); h.key('d', 2); h.wait(900);
    function fill(c, row, l) { h.click(x + 105 + c * 25, y + 601 + row * 25); h.wait(60); l.forEach(function (p) { h.click(x + 105 + p[0], y + 114 + p[1]); h.wait(120); }); }
    h.click(x + 57, y + 256); h.wait(200); fill(7, 1, [[300, 30]]); fill(0, 1, [[40, 350], [420, 335], [650, 400]]); fill(1, 1, [[30, 300], [560, 300], [640, 340]]); fill(2, 1, [[60, 420], [650, 425]]);
    fill(10, 0, [[570, 60], [440, 150]]); fill(9, 0, [[440, 185], [60, 50], [235, 42], [150, 97], [420, 47], [330, 85], [480, 120], [667, 36], [96, 152], [688, 152]]); fill(11, 0, [[180, 330], [440, 280], [150, 335]]); fill(6, 0, [[180, 265]]); fill(1, 1, [[120, 205], [178, 220], [640, 220]]); fill(9, 0, [[148, 303], [208, 303]]); fill(12, 1, [[340, 155], [372, 155], [510, 190], [545, 190]]); }],
  music: [{}, function (h) { open(h, 'terminal'); h.type('open "Music/Evening lamp.tune"; exit\n'); h.wait(1500); }],
  monitor: [{}, function (h) { open(h, 'monitor'); h.wait(4000); }],
  settings: [{}, function (h) { open(h, 'settings'); h.wait(500); }],
  taper: [{}, function (h) { open(h, 'taper'); h.key('Enter'); h.wait(400); keys(h, ['right', 'down', 'right', 'down', 'left']); h.wait(300); }],
  lariat: [{}, function (h) { open(h, 'lariat'); h.key('Enter'); h.wait(300); keys(h, ['up', 'up', 'left', 'left', 'left', 'down', 'down'], 260); }],
  thaw: [{}, function (h) { open(h, 'thaw'); h.key('Enter'); h.wait(2500); }],
  sootfall: [{}, function (h) { open(h, 'sootfall'); h.key('Enter'); h.wait(600); keys(h, ['up', 'up', 'left', 'left', 'down', 'right', 'right', 'right', 'right']); h.wait(300); }],
  vesper: [{}, function (h) { open(h, 'vesper'); h.key('Enter'); h.wait(600); h.key(' '); h.wait(5000); }],
  weatherjar: [{}, function (h) { open(h, 'weather'); h.key('Enter'); h.wait(9000); }],
  glim: [{}, function (h) { open(h, 'glim'); h.key('Enter'); h.wait(700); }],
  neap: [{}, function (h) { open(h, 'neap'); h.key('Enter'); h.wait(700); h.m.send(1, 257, 0, 0); h.wait(1300); h.m.send(2, 257, 0, 0); h.wait(100); }],
  bluster: [{}, function (h) { open(h, 'bluster'); h.key('Enter'); h.wait(6000); }],
  coldfire: [{}, function (h) { open(h, 'terminal'); h.type('/sys/apps/switchback.lx ride 0 10 &\nexit\n'); h.wait(+process.env.RIDE || 16500); }],
  hundred: [{}, function (h) { open(h, 'terminal'); h.type('/sys/apps/switchback.lx ride 0 9 &\nexit\n'); h.wait(+process.env.RIDE || 16500); }],
  paper: [{}, function (h) { open(h, 'writer'); h.wait(600); h.key('n', 4); h.wait(700); keys(h, ['right', 'right', 'Enter'], 200); h.wait(900); }],
  invite: [{}, function (h) { open(h, 'writer'); h.wait(600); h.key('n', 4); h.wait(700); keys(h, ['down', 'Enter'], 200); h.wait(900); }],
  workshop: [{}, function (h) { open(h, 'switchback'); h.wait(2500); h.key('b'); h.wait(1500); h.key('Escape'); h.wait(1500); keys(h, ['right', 'e'], 700); h.wait(7000); h.move(5, 5); h.wait(200); }],
  ownride: [{}, function (h) { open(h, 'switchback'); h.wait(2500); h.key('b'); h.wait(1500); h.key('Escape'); h.wait(1500); keys(h, ['right', 'Enter'], 500); h.wait(+process.env.RIDE || 16000); }],
  switchback: [{}, function (h) { open(h, 'terminal'); h.type('/sys/apps/switchback.lx ride 3 0 &\nexit\n'); h.wait(+process.env.RIDE || 16000); }],
  chess: [{}, function (h) { // two at one board, twelve moves each
    open(h, 'chess'); h.key('Tab'); for (var i = 0; i < 4; i++) { h.key('Enter'); h.wait(100); } h.key('Tab', 1); h.key('Enter'); h.wait(500); var b = title(h);
    function at(t) { return [b[0] + 58 + (t.charCodeAt(0) - 97) * 80, b[1] + 90 + (56 - t.charCodeAt(1)) * 80]; }
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 f1e1 a7a6 a2a4 c5a7 h2h3 h7h6 b1d2 f8e8 d1b3 c8e6 c4e6 e8e6'.split(' ').forEach(function (m) { var p = at(m.slice(0, 2)), q = at(m.slice(2)); h.click(p[0], p[1]); h.wait(60); h.click(q[0], q[1]); h.wait(400); }); h.wait(500);
  }],
  python: [{ w: 1240, h: 720 }, function (h) {
    function place(x, y) { var b = title(h); h.drag(b[0] + 90, b[1] + 14, b[0] + 90 + x - b[0], b[1] + 14 + y - b[1]); h.wait(500); }
    open(h, 'python'); h.wait(1500); place(20, 40); h.type('2 ** 100\nfrom turtle import *\nfor i in range(36):\ncircle(80)\nleft(10)\n\n'); h.wait(25000); h.click(h.m.width - 1240 + 120, 640); h.wait(300); place(400, 60); h.wait(300); }],
  burrow: [{}, function (h) { // only where Linux is (tools/linux.js --fetch)
    var file = require('../tools/linux.js').find(); if (!file) { console.log('no Linux here: the old picture stays'); return false; }
    open(h, 'burrow'); h.m.give(Buffer.from('linux.zip'), new Uint8Array(fs.readFileSync(file)), 640, 400); h.wait(5000); h.type('clear; uname -a; ls /; cat /proc/cpuinfo; echo "Hello, Lantern"\n'); h.wait(1500);
  }],
  pond: [{ front: [482, 352] }, function (h) { open(h, 'terminal'); h.type('cc build /sys/share/c/examples/pond.c -o /tmp/pond.lx; /tmp/pond.lx & exit\n'); h.wait(2500); [[560, 330], [760, 440], [650, 380]].forEach(function (p) { h.click(p[0], p[1]); h.wait(260); }); }],
  holm: [{}, function (h) { open(h, 'holm'); h.key('Enter'); h.wait(700); }],
  laurels: [{}, function (h) { open(h, 'laurels'); h.wait(500); }],
  porthole: [{}, function (h) { open(h, 'porthole'); h.wait(300); }],
  wickfinder: [{}, function (h) { web(h, 'wickfinder.example'); }], almanac: [{}, function (h) { web(h, 'almanac.example'); }], courier: [{}, function (h) { web(h, 'duskcourier.example'); }], playground: [{}, function (h) { web(h, 'playground.example'); }],
  oddlamp: [{}, function (h) { web(h, 'oddlamp.example'); }], museum: [{}, function (h) { web(h, 'insideout.example'); }], cabinet: [{}, function (h) { web(h, 'cabinet.example'); }], attic: [{}, function (h) { web(h, 'atticband.example'); }],
  lodgings: [{}, function (h) { web(h, 'lodgings.example'); }], moss: [{}, function (h) { web(h, 'mossandladle.example'); }], longtable: [{}, function (h) { web(h, 'longtable.example'); }], commonbook: [{}, function (h) { web(h, 'commonbook.example'); }], testcard: [{}, function (h) { web(h, 'testcard.example'); }], inner: [{}, function (h) { web(h, 'lantern.example'); }],
  phone: [{ w: 480, h: 854, full: true, keep: true }, function () { }]
};
fs.mkdirSync(OUT, { recursive: true });
B.build({ programs: true, quiet: true }, function (err, img) {
  if (err) throw err;
  var net = require('../host/netsim.js');
  Object.keys(shots).filter(function (n) { return !only.length || only.indexOf(n) >= 0; }).forEach(function (n) {
    var o = shots[n][0], h, bare, t = Date.now(), sys = Buffer.from(img.system || []);
    h = new H(img, { log: null, width: o.w || 1280, height: o.h || 800, net: require('../host/net.js').create({ system: img.system, storage: null, page: o.page ? function () { return fs.readFileSync(path.join(__dirname, '../build/lantern.html'), 'utf8'); } : null }), outside: o.outside });
    h.wait(2500); if (!o.keep) { h.key('Escape'); h.wait(400); h.move(700, 5); h.wait(100); } bare = grab(h); if (shots[n][1](h) === false) return; if (!o.keep) { h.move(3, 3); h.wait(200); }
    var f = o.front && title(h); save(h, n, f ? [f[0], f[1], f[0] + o.front[0], f[1] + o.front[1]] : o.full ? [0, 0, h.m.width, h.m.height] : box(h, bare)); console.log(n, Date.now() - t, 'ms', h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }).join(' '));
  });
});
