'use strict';
// "Make a package…" of the Store, from the menus of the Editor and of Files: what is asked, what is refused, what comes along, and that the result is a good package, a file and a link.
//   node tests/os/store_make.test.js [-v] [--shots DIR]
var X = require('./store_host.js'), t = X.host('store_make'), S = require('../../tools/store.js'), L = require('../../host/link.js');
var MAIN = 'import "lib/ui.tlw";\nimport "helper.tlw";\nfn main(args: []str) -> i32 { let ui = ui_open("Kite", 200, 120, 0); while ui.next() { ui.clear(); ui.done(); } return helps(); }\n';
var home = { 'share/home/Documents/kite.tlw': MAIN, 'share/home/Documents/helper.tlw': 'fn helps() -> i32 { return 0; }\n', 'share/home/Documents/other.tlw': 'fn x() {}\n', 'share/home/Documents/wrong.tlw': 'import "lib/ui.tlw";\nfn main(args: []str) -> i32 { ui_open(1); return 0; }\n',
  'share/home/Documents/snake/main.py': 'print("s")\n', 'share/home/Documents/snake/words.txt': 'a\nb\n', 'share/home/Documents/snake/about.txt': X.about('snake', 'Snake', 4, 'Games').replace('runs: window', ''), 'share/home/Documents/snake/picture.png': X.png(1), 'share/home/Pictures/kite.png': X.png(3), 'share/home/Documents/empty/x.txt': 'x' };
function here(x, y) { t.click(x, y); }
function packs() { return X.files(/Documents\/.*\.pack$/); }
function raw(p) { return t.files().files[p]; }
function clip() { return t.h.m.clip || t.h.clip || ''; }
async function make(path) { X.open('terminal'); await X.rest(300); t.type('/sys/apps/store.lx --make=' + path + ' &\n'); await X.rest(800); t.find(); }
(async function () {
  X.start(X.way(null), { files: home }); var out = []; t.h.m.o.onFile = function (n, parts) { out.push([n, Buffer.concat(parts.map(function (p) { return Buffer.from(p); }))]); };
  await make('/home/Documents/kite.tlw'); t.shot('empty'); here(486, 459); await X.rest(300); t.shot('missing'); t.check('without words nothing is made', packs(), []);
  here(100, 148); t.type('A kite on a string'); here(100, 230); t.type('It flies when the wind blows. Hold the button.'); here(100, 330); t.type('Nobody'); here(100, 378); await X.rest(300); t.shot('choose'); t.type('/home/Pictures/kite.png'); t.key('Enter'); await X.rest(300); t.shot('ready');
  here(486, 459); await X.rest(3000); t.shot('made'); t.check('the file', packs(), ['/home/Documents/kite-1.pack']);
  var r = S.open(raw('/home/Documents/kite-1.pack')); t.check('is a good package, says tools/store.js as well', r.why, ''); t.check('with what was said', [r.about.id, r.about.name, r.about.version, r.about.group, r.about.by, r.about.about, r.about.terminal], ['kite', 'Kite', 1, 'Everyday', 'Nobody', 'A kite on a string', false]);
  t.check('and with what the program needs, no more', r.files.map(function (f) { return f.name; }), ['about.txt', 'main.tlw', 'helper.tlw', 'picture.png']);

  // a link, and what stands in it
  t.h.clip = ''; here(290, 250); await X.rest(500); t.shot('link'); r = L.parse(t.h.clip.slice(t.h.clip.indexOf('#'))); t.check('a link with the package in it', r && [r.name, S.open(Buffer.from(r.data)).why, S.open(Buffer.from(r.data)).about.name], ['kite.pack', '', 'Kite']); t.key('Enter'); await X.rest(200);
  here(120, 250); await X.rest(300); t.check('and the file outside of Lantern', out.map(function (g) { return [g[0], S.open(Buffer.from(g[1])).why]; }), [['kite-1.pack', '']]); here(440, 250); await X.rest(800); t.shot('look'); t.h.key('F4', 4); await X.rest(200); t.h.key('F4', 4); await X.rest(200);

  // the next version knows what was said about the one before
  await make('/home/Documents/kite.tlw'); t.shot('again'); here(486, 459); await X.rest(3000); r = S.open(raw('/home/Documents/kite-2.pack') || Buffer.alloc(0)); t.check('the next one', r.about && [r.about.id, r.about.version, r.about.by, r.about.text, r.files.length], ['kite', 2, 'Nobody', 'It flies when the wind blows. Hold the button.', 4]); t.h.key('F4', 4); await X.rest(200);
  // a folder, in Python, that has an about.txt and a picture; its version goes up
  await make('/home/Documents/snake'); t.shot('folder'); here(486, 459); await X.rest(1500); r = S.open(raw('/home/Documents/snake-5.pack') || Buffer.alloc(0)); t.check('a folder', [r.why, r.python, r.about && r.about.version, r.files.map(function (f) { return f.name; })], ['', true, 5, ['about.txt', 'main.py', 'words.txt', 'picture.png']]); t.h.key('F4', 4); await X.rest(200);
  // what can't be packed
  await make('/home/Documents/empty'); t.shot('nothing'); here(486, 459); await X.rest(200); t.h.key('F4', 4); await X.rest(200);
  await make('/home/Documents/wrong.tlw'); here(100, 148); t.type('Does not work'); here(100, 230); t.type('It has a mistake in it, and nobody saw it.'); here(100, 330); t.type('Nobody'); here(486, 459); await X.rest(2500); t.shot('wrong'); t.check('what does not compile is not packed', packs().length, 3); t.h.key('F4', 4); await X.rest(200);
  await make('/home/Pictures/kite.png'); here(486, 459); t.h.key('F4', 4); await X.rest(200); r = packs(); t.check('nothing is made of an empty folder and of a picture', r.filter(function (p) { return /empty|kite\.png/.test(p); }), []);

  // from the menus
  t.h.key('F4', 4); await X.rest(200); X.open('files'); t.find(); t.shot('files'); t.type('Doc'); t.key('Enter'); await X.rest(400); t.type('snake'); await X.rest(200); t.h.click(t.x + 330, t.y + 113, 2); await X.rest(200); t.type('m'); t.key('Enter'); await X.rest(700); t.shot('from-files'); t.h.key('F4', 4); await X.rest(200);
  t.h.key('F4', 4); await X.rest(200); X.open('editor'); t.type('fn main(args: []str) -> i32 { return 0; }'); t.key('s', 2); await X.rest(300); t.type('/home/Documents/tiny.tlw'); t.key('Enter'); await X.rest(400); t.key('f', 4); await X.rest(200); t.shot('menu'); t.type('m'); t.key('Enter'); await X.rest(700); t.shot('from-editor');
  t.done();
})();
