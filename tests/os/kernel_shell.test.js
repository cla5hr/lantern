'use strict';
// host/shell.js with a page that isn't there: fingers, the keyboard on the screen, files dropped, chosen and given
// away, whole screen, the question before the page closes. A small program in the desktop's place says what arrives.
var host = require('./kernel_host.js'), C = require('../../toolchain/compile.js'), good = 0, bad = 0, verbose = process.argv.indexOf('-v') >= 0;
function check(what, got, want) { var ok = want instanceof RegExp ? want.test(got) : JSON.stringify(got) === JSON.stringify(want); if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '\n  got  ' + JSON.stringify(got) + '\n  want ' + want)); }
function Element(tag) { this.tag = tag; this.on = {}; this.style = {}; this.value = ''; this.focused = false; }
Element.prototype = {
  addEventListener: function (n, f) { (this.on[n] = this.on[n] || []).push(f); }, removeEventListener: function (n, f) { this.on[n] = (this.on[n] || []).filter(function (g) { return g !== f; }); },
  fire: function (n, e) { e = e || {}; e.type = n; e.stopped = false; e.preventDefault = function () { e.stopped = true; }; (this.on[n] || []).slice().forEach(function (f) { f(e); }); return e; }, dispatchEvent: function (e) { this.fire(e.type, e); },
  getContext: function () { return { putImageData: function () { }, fillRect: function () { } }; }, getBoundingClientRect: function () { return { left: 0, top: 0, width: this.width, height: this.height }; },
  focus: function () { this.focused = true; this.fire('focus'); }, blur: function () { this.focused = false; }, setSelectionRange: function () { }, appendChild: function (e) { e.parentNode = this; }, removeChild: function (e) { e.parentNode = null; },
  click: function () { clicks.push(this); }
};
var clicks = [], blobs = [], page = new Element('window'), doc = new Element('document'), canvas = new Element('canvas'), keys = new Element('textarea'), full = 0;
Object.assign(page, { innerWidth: 1000, innerHeight: 700, devicePixelRatio: 1, URL: { createObjectURL: function (b) { blobs.push(b); return 'blob:' + blobs.length; }, revokeObjectURL: function () { } } });
doc.documentElement = { requestFullscreen: function () { full++; doc.fullscreenElement = canvas; doc.fire('fullscreenchange'); return Promise.resolve(); } }; doc.exitFullscreen = function () { doc.fullscreenElement = null; doc.fire('fullscreenchange'); return Promise.resolve(); };
doc.body = new Element('body'); doc.createElement = function (t) { return new Element(t); };
global.window = page; global.document = doc; global.ImageData = function (d, w, h) { this.data = d; }; Object.defineProperty(global, 'navigator', { value: {}, configurable: true });
global.Event = function (n) { this.type = n; }; global.BroadcastChannel = undefined;
global.FileReader = function () { }; global.FileReader.prototype.readAsArrayBuffer = function (f) { var r = this; setTimeout(function () { if (f.broken) { r.onerror(); return; } r.result = Uint8Array.from(f.data).buffer; r.onload(); }, 1); };
function file(name, text) { return { name: name, size: text.length, data: Buffer.from(text), broken: text === 'broken' }; }

// what the page would hand over: the kernel, and a disk with one program
var h = host.machine({ 'apps/desktop.lx': 'tests/os/kernel_shell.tlw' }, {}), k = host.compile('os/kernel.tlw', 'k_start'), said = [];
var o = h.m.o;
var shell = require('../../host/shell.js'), api = shell.start({ canvas: canvas, keys: keys, status: function () { }, Jit: require('../../host/jit.js').Jit, ram: 67108864, disk: 'test', kernel: o.kernel, system: o.system, net: null, log: function (l) { said.push(l); } });
function until(re, ms) { return new Promise(function (ok) { var end = Date.now() + (ms || 4000); (function look() { if (said.some(function (l) { return re.test(l); }) || Date.now() > end) ok(); else setTimeout(look, 5); })(); }); }
function rest(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function news() { var l = said.join('|'); said.length = 0; return l; }
function touch(n) { var l = []; for (var i = 1; i < arguments.length; i += 2) l.push({ clientX: arguments[i], clientY: arguments[i + 1] }); return canvas.fire(n, { touches: l }); }
(async function () {
  await until(/^ready/); check('it starts', news(), /ready 20/);                     // can be whole, forgets: there is no database here
  canvas.fire('mousedown', { clientX: 10, clientY: 300, button: 0, shiftKey: true }); page.fire('mouseup', { clientX: 12, clientY: 300, button: 0 }); await rest(100); check('the mouse', news(), 'down 10 300 0 1|let 12 300 0');
  page.fire('mousemove', { clientX: 20, clientY: 300 }); page.fire('mouseout', { relatedTarget: canvas }); page.fire('mouseout', { relatedTarget: null, buttons: 1 }); await rest(100); check('the mouse goes from one thing to another, or out with a button held', news(), 'move 20 300 0');
  page.fire('mouseout', { relatedTarget: null }); await rest(100); check('it leaves the page', news(), 'gone');
  canvas.fire('mousedown', { clientX: 10, clientY: 300, button: 0 }); await rest(50); page.fire('mouseup', { clientX: -5, clientY: 300, button: 0 }); await rest(100); check('it lets go outside', news(), 'down 10 300 0 0|let 0 300 0|gone');
  page.fire('keydown', { key: 'Q', shiftKey: true }); page.fire('keyup', { key: 'q' }); page.fire('keydown', { key: 'F5' }); await rest(100); check('keys, F5 too', news(), 'key 113 81 1|up 113|key 275 0 0');
  check('Ctrl+R stays with the browser', page.fire('keydown', { key: 'r', ctrlKey: true }).stopped, false); await rest(50); news();
  touch('touchstart', 200, 300); touch('touchend'); await rest(100); check('a tap clicks', news(), /down 200 300 0 0\|let 200 300 0\|gone$/); check('no keyboard there', keys.focused, false);
  touch('touchstart', 208, 305); touch('touchend'); await rest(100); check('a second tap nearby is a double click at the same place', news(), /down 200 300 0 0\|let 200 300 0\|gone$/); await rest(500);
  touch('touchstart', 200, 400); await rest(650); touch('touchend'); await rest(100); check('holding is the right button', news(), /down 200 400 2 0\|let 200 400 2\|gone$/);
  touch('touchstart', 200, 400); touch('touchmove', 204, 402); touch('touchmove', 240, 400); touch('touchmove', 260, 420); touch('touchend'); await rest(100); check('pulling drags', news(), /down 200 400 0 0\|(move 240 400 1\|)?move 260 420 1\|let 260 420 0\|gone$/);
  touch('touchstart', 200, 400); touch('touchstart', 200, 400, 300, 400); touch('touchmove', 200, 380, 300, 380); touch('touchmove', 200, 350, 300, 350); touch('touchend', 300, 350); touch('touchend'); await rest(700);
  var l = news(), sum = 0; l.replace(/wheel (-?\d+)/g, function (m, n) { sum += +n; }); check('two fingers scroll and click nothing', [sum, /down/.test(l)], [50, false]);
  touch('touchstart', 200, 50); await rest(60); touch('touchend'); await rest(100); check('a tap on text brings the keyboard', keys.focused, true); news();
  keys.value += 'hi'; keys.fire('input', {}); keys.value = keys.value.slice(0, -1); keys.fire('input', {}); keys.value += 'é\n'; keys.fire('input', {}); await rest(100); check('typing with it', news(), 'key 104 104 0|up 104|key 105 105 0|up 105|key 8 0 0|up 8|key 233 233 0|up 233|key 13 0 0|up 13');
  keys.value = ' '; keys.fire('input', {}); await rest(100); check('rubbing out with nothing there', news(), /key 8 0 0\|up 8$/);
  touch('touchstart', 200, 400); touch('touchend'); await rest(100); check('and it goes away', keys.focused, false); news();
  // fingers with names of their own: one that scrolls, and several on buttons that a program has made
  var fingers = {}; function finger(n, id, x, y) {
    if (n === 'touchend') { var was = fingers[id]; delete fingers[id]; } else was = fingers[id] = { identifier: id, clientX: x, clientY: y };
    return canvas.fire(n, { touches: Object.keys(fingers).map(function (k) { return fingers[k]; }), changedTouches: [was] });
  }
  function wheels(l) { var n = 0; l.replace(/wheel (-?\d+)/g, function (m, d) { n += +d; }); return n; }
  finger('touchstart', 1, 300, 580); await rest(40); finger('touchmove', 1, 302, 560); await rest(120); finger('touchmove', 1, 303, 530); await rest(120); finger('touchend', 1); await rest(100); l = news();
  check('one finger scrolls where a program says so', [wheels(l), /down|let/.test(l)], [50, false]);
  finger('touchstart', 1, 300, 580); await rest(40); for (var i = 1; i < 9; i++) { finger('touchmove', 1, 300, 580 - i * 20); await rest(10); } finger('touchend', 1); await rest(60); var early = wheels(news()); await rest(400); var on = wheels(news()); await rest(1500); news(); await rest(200);
  check('after a quick one it goes on for a moment, and stops', [early >= 160, on > 20, news()], [true, true, '']);
  finger('touchstart', 1, 300, 580); await rest(40); finger('touchmove', 1, 340, 575); finger('touchmove', 1, 360, 570); finger('touchend', 1); await rest(100); check('sideways it drags as before', news(), /down 300 580 0 0\|.*let 360 570 0\|gone$/);
  page.fire('keydown', { key: 'p' }); page.fire('keyup', { key: 'p' }); await rest(100); news();
  finger('touchstart', 1, 40, 650); await rest(30); finger('touchstart', 2, 110, 650); await rest(30); finger('touchend', 2); await rest(30); finger('touchend', 1); await rest(100); check('two fingers on two buttons', news(), 'key 256 0 0|key 106 106 0|up 106|up 256');
  finger('touchstart', 1, 40, 650); await rest(30); finger('touchmove', 1, 100, 650); await rest(30); finger('touchmove', 1, 400, 400); await rest(30); finger('touchend', 1); await rest(100); check('a finger slides from one to the next, and off', news(), 'key 256 0 0|up 256|key 106 106 0|up 106');
  finger('touchstart', 1, 40, 650); await rest(700); finger('touchend', 1); await rest(50); check('held, it repeats', news(), /^key 256 0 0\|(key 256 0 16\|){2,5}up 256$/);
  finger('touchstart', 1, 230, 650); finger('touchend', 1); finger('touchstart', 1, 110, 650); finger('touchend', 1); finger('touchstart', 1, 110, 650); finger('touchend', 1); await rest(100); check('ctrl stays for one key', news(), 'key 266 0 0|key 106 0 2|up 106|up 266|key 106 106 0|up 106');
  finger('touchstart', 1, 300, 300); await rest(30); finger('touchstart', 2, 40, 650); await rest(30); finger('touchend', 2); finger('touchmove', 1, 330, 330); finger('touchend', 1); await rest(100); check('a button beside a finger that drags', news(), /^move 300 300 0\|key 256 0 0\|up 256\|down 300 300 0 0\|.*let 330 330 0\|gone$/);
  finger('touchstart', 1, 40, 650); await rest(30); page.fire('keydown', { key: 'o' }); await rest(60); finger('touchend', 1); page.fire('keyup', { key: 'o' }); await rest(100); check('the buttons go: what is held is let go', news(), 'key 256 0 0|key 111 111 0|pad 0 -2 -2|up 256|up 111');
  // files dropped, a folder among them, one that can't be read
  function entry(name, kids, f) { return f ? { isFile: true, name: name, file: function (ok) { ok(f); } } : { isFile: false, name: name, createReader: function () { var left = [kids, []]; return { readEntries: function (ok) { setTimeout(function () { ok(left.shift() || []); }, 1); } }; } }; }
  var tree = entry('box', [entry('one.txt', null, file('one.txt', '1')), entry('deep', [entry('two.txt', null, file('two.txt', '22'))])]);
  check('dragging over the page is allowed', page.fire('dragover', { clientX: 100, clientY: 300, dataTransfer: {} }).stopped, true);
  page.fire('drop', { clientX: 100, clientY: 300, dataTransfer: { items: [{ kind: 'string' }, { kind: 'file', webkitGetAsEntry: function () { return tree; } }, { kind: 'file', webkitGetAsEntry: function () { return entry('c.txt', null, file('c.txt', 'broken')); } }] } });
  await until(/^took/); check('a folder and a broken file', news(), /drop 100 300.*took 2 1 (c\.txt|box) deep/);
  // out
  page.fire('keydown', { key: 'g', ctrlKey: true }); await until(/^gave/); check('a file goes out', [clicks[0].download, blobs[0].size, await blobs[0].text()], ['ä note.txt', 15, 'hello out there']); news();
  // chosen in a dialog
  page.fire('keydown', { key: 'a', ctrlKey: true }); await until(/^asked/); var f = clicks[1]; check('it asks for files', [f.type, f.multiple, api.machine.coming], ['file', true, 1]); news();
  f.files = [file('chosen.txt', 'abc')]; f.onchange(); await until(/^took/); check('and gets them', [news().replace(/^.*(took)/, '$1'), api.machine.coming], ['took 1 0 chosen.txt deep', 0]);
  page.fire('keydown', { key: 'a', ctrlKey: true }); await until(/^asked/); clicks[2].oncancel(); check('nothing chosen', api.machine.coming, 0);
  // unsaved work, whole screen
  check('leaving is no question', page.fire('beforeunload').stopped, false); page.fire('keydown', { key: 'u', ctrlKey: true }); await rest(100); check('unless something is not saved', page.fire('beforeunload').stopped, true); page.fire('keydown', { key: 's', ctrlKey: true }); await rest(100); check('saved', page.fire('beforeunload').stopped, false);
  page.fire('keydown', { key: 'f', ctrlKey: true }); await rest(100); check('the whole screen', [full, api.machine.look & 1], [1, 1]); page.fire('keydown', { key: 'F11' }); check('F11 leaves it', !doc.fullscreenElement, true);
  news(); page.innerWidth = 700; page.innerHeight = 900; page.fire('resize'); await rest(300); check('another size', news(), /size 700 900/);
  console.log('page: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
})();
