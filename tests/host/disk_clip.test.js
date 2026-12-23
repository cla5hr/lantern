'use strict';
// The page around the machine (host/shell.js) with stand-ins for the browser and the machine: text goes out to the clipboard
// also where the browser refuses the new way, text comes in before the key that asks for it, and "Starting…" stays
// until there is something to see.
var M = require('../../host/machine.js'), good = 0, bad = 0;
function check(what, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); } }
var box = null; // the machine that runs
M.Machine = function (o) { this.o = o; this.on = true; this.events = []; this.todo = []; this.width = o.width; this.height = o.height; this.hatch = []; this.cpu = { buffer: new ArrayBuffer(o.width * o.height * 4), ram: o.ram, jit: null }; box = this; };
M.Machine.prototype.send = function (t, a, b, c) { this.events.push([t, a, b, c]); if (t === 1 && a === 99 && c === 2) this.todo.push('from Lantern'); };
M.Machine.prototype.run = function () { while (this.todo.length) this.o.onClip(Buffer.from(this.todo.shift())); return -1; };
M.Machine.prototype.setClip = function (b) { this.events.push(['clip', Buffer.from(b).toString()]); };
var shell = require('../../host/shell.js');
function element(tag) { return { tag: tag, style: {}, on: {}, addEventListener: function (n, f) { (this.on[n] = this.on[n] || []).push(f); }, fire: function (n, e) { e.type = n; e.preventDefault = function () { }; this.on[n].forEach(function (f) { f(e); }); }, getBoundingClientRect: function () { return { left: 0, top: 0, width: 800, height: 600 }; }, focus: function () { document.activeElement = this; }, blur: function () { }, select: function () { this.selected = true; }, getContext: function () { return { putImageData: function () { }, fillRect: function () { } }; } }; }
function page(clipboard) { // a fresh tab: {fire(name, event), said, copied, old}
  var p = { on: {}, said: [], copied: [], old: [], fire: function (n, e) { e.preventDefault = function () { p.stopped = true; }; p.stopped = false; (p.on[n] || []).forEach(function (f) { f(e); }); } };
  function listen(n, f) { (p.on[n] = p.on[n] || []).push(f); }
  var body = element('body'); body.children = []; body.appendChild = function (e) { body.children.push(e); }; body.removeChild = function (e) { body.children.splice(body.children.indexOf(e), 1); };
  global.window = { devicePixelRatio: 1, innerWidth: 800, innerHeight: 600, addEventListener: listen, indexedDB: null };
  global.document = { documentElement: {}, body: body, activeElement: null, createElement: element, addEventListener: listen, execCommand: function (c) { var f = document.activeElement; p.old.push([c, f.tag, f.value, !!f.selected, body.children.indexOf(f) >= 0]); return true; } };
  global.ImageData = function (d, w, h) { this.data = d; this.width = w; this.height = h; };
  global.BroadcastChannel = undefined; global.MessageChannel = undefined;
  Object.defineProperty(global, 'navigator', { value: { clipboard: clipboard && { writeText: function (t) { p.copied.push(t); return clipboard(t); } } }, configurable: true, writable: true });
  p.keys = element('textarea'); p.canvas = element('canvas');
  shell.start({ canvas: p.canvas, keys: p.keys, status: function (t) { p.said.push(t); }, disk: 'x', ram: 1 << 20 });
  return p;
}
function key(k, more) { return Object.assign({ key: k, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false }, more); }
function soon(ms) { return new Promise(function (r) { setTimeout(r, ms || 0); }); }
(async function () {
  var p = page(function () { return Promise.resolve(); });
  p.fire('keydown', key('c', { ctrlKey: true }));
  check('copied while the key is being handled', p.copied, ['from Lantern']);
  await soon(); check('nothing else is needed then', p.old, []);
  p = page(function () { return Promise.reject(new Error('NotAllowedError')); });
  p.fire('keydown', key('c', { ctrlKey: true })); await soon();
  check('refused: the old way', p.old, [['copy', 'textarea', 'from Lantern', true, true]]);
  check('the field is gone, the keyboard goes on', [document.body.children.length, document.activeElement === p.keys], [0, true]);
  p = page(null);
  p.fire('keydown', key('c', { ctrlKey: true }));
  check('no clipboard at all: the old way at once', p.old, [['copy', 'textarea', 'from Lantern', true, true]]);
  // in
  box.events = []; p.fire('keydown', key('v', { ctrlKey: true })); check('the browser may tell of the paste', p.stopped, false);
  p.fire('paste', { clipboardData: { getData: function () { return 'one\r\ntwo'; } } }); await soon(100);
  check('the text comes before the key, and once', box.events, [['clip', 'one\ntwo'], [1, 118, 0, 2]]);
  box.events = []; p.fire('keydown', key('Insert', { shiftKey: true })); check('Shift+Insert too', p.stopped, false);
  p.fire('paste', { clipboardData: { getData: function () { return 'three'; } } }); await soon(100);
  check('Shift+Insert: the text, then the key', box.events, [['clip', 'three'], [1, 264, 0, 1]]);
  box.events = []; p.fire('keydown', key('v', { ctrlKey: true })); await soon(100); check('no news from the browser: the key alone', box.events, [[1, 118, 0, 2]]);
  // letters whose numbers are those of arrows and F keys
  box.events = []; ['ą', 'Č', 'é', 'ł', 'End'].forEach(function (k) { p.fire('keydown', key(k)); });
  check('letters are no keys', box.events, [[1, 0, 261, 0], [1, 0, 268, 0], [1, 233, 233, 0], [1, 322, 322, 0], [1, 261, 0, 0]]);
  // other alphabets: the place of the key counts for Ctrl; signs that need Option or AltGr are signs
  box.events = []; p.copied = []; p.fire('keydown', key('с', { ctrlKey: true, code: 'KeyC' })); p.fire('keydown', key('ы', { code: 'KeyS' })); p.fire('keydown', key('ы', { ctrlKey: true, code: 'KeyS' }));
  p.fire('keydown', key('[', { altKey: true, code: 'Digit5' })); p.fire('keydown', key('@', { altKey: true, ctrlKey: true, code: 'KeyQ' })); p.fire('keydown', key('ą', { altKey: true, ctrlKey: true, code: 'KeyA' })); p.fire('keydown', key('f', { altKey: true, code: 'KeyF' }));
  check('other keyboards', box.events, [[1, 99, 0, 2], [1, 1099, 1099, 0], [1, 115, 0, 2], [1, 91, 91, 0], [1, 50, 64, 0], [1, 0, 261, 0], [1, 102, 0, 4]]);
  p.fire('keydown', key('м', { ctrlKey: true, code: 'KeyV' })); check('pasting with such a keyboard', p.stopped, false); await soon(80);
  // fingers or a mouse: what was used last counts
  p.canvas.fire('touchstart', { touches: [{ clientX: 5, clientY: 5 }] }); p.canvas.fire('touchend', { touches: [] }); var by = [box.look & 2];
  p.canvas.fire('mousedown', { clientX: 5, clientY: 5, button: 0 }); by.push(box.look & 2); check('a finger, then a mouse', by, [2, 0]);
  // the first seconds
  var o = box.o; p.said = [];
  o.onFrameBuffer(65536, 800, 600); o.onPresent(0, 0, 800, 600); check('a dark screen says Starting', p.said, []);
  new Uint32Array(box.cpu.buffer).fill(0xFFFFFFFF, 1000, 200000); o.onPresent(0, 0, 800, 600); check('something to see', p.said, ['']);
  p.said = []; o.onPower(1); check('a restart says so', p.said, ['Starting…']);
  console.log('clipboard and start: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
})();
