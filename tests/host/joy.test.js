'use strict';
// Game controllers in the page around the machine (host/shell.js): what the browser says about them must arrive as events of
// type 12, with every change and as long as something is held, and nothing while another tab is in front.
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), C = require('../../toolchain/compile.js');
var good = 0, bad = 0, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-joy-'));
function check(what, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); } }
function wait(ms) { return new Promise(function (y) { setTimeout(y, ms); }); }
function stick(id, axes, down) { var b = [], i; for (i = 0; i < 17; i++) b.push({ pressed: false, value: 0 }); for (i in down || {}) b[i] = { pressed: down[i] > 0.3, value: down[i] }; return { id: id, connected: true, mapping: 'standard', axes: axes || [0, 0, 0, 0], buttons: b }; }
async function main() {
  var k = C.compile('tests/host/joy.tlw', { entry: 'joy_start' }), r = C.relocate(k, 0x11000, 0x810000), f = path.join(dir, 'page.html'), b, t, m, got = [];
  P.page({ kernel: { bin: Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]), codeBytes: r.code.byteLength, bss: k.bss, entry: k.entry }, system: Buffer.alloc(512) }, f);
  b = new H.Browser(fs.readFileSync(f, 'utf8')); fs.unlinkSync(f); fs.rmdirSync(dir); b.sticks = [null, null, null, null];
  t = b.open('https://somebody.example.org/lantern/'); await H.until(function () { return t.win.lantern && t.win.lantern.machine; }, 8000);
  m = t.win.lantern.machine; var send = m.send; m.send = function (a, x, y, z) { if (a === 12) got.push([x, y, z]); else send.apply(m, arguments); };
  function news() { var g = got; got = []; return g; }
  await wait(60); check('without one nothing comes', news(), []);
  b.sticks[0] = stick('Xbox 360 Controller (XInput STANDARD GAMEPAD)'); t.fire(t.win, 'gamepadconnected', {}); await wait(90); check('one at rest is told once', news(), [[256, 0, 0]]);
  b.sticks[0] = stick('Xbox', [0.08, -0.1, 0, 0]); await wait(60); check('a stick that rests beside the middle is at rest', news(), []);
  b.sticks[0] = stick('Xbox', [1, -1, 0, 0], { 0: 1, 7: 0.5 }); await wait(120); var g = news(); check('held: again and again', [g.length > 3, g[0]], [true, [256, 1 | 1 << 7 | 64 << 24, 127 | (-127 & 255) << 8]]);
  b.sticks[0] = stick('Xbox'); await wait(80); check('let go: once', news().slice(-1), [[256, 0, 0]]); await wait(60); check('then silence', news(), []);
  b.sticks[2] = stick('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', [0, 0, 0.58, 0]); await wait(40); g = news(); check('a second one has its own place and make', g[0], [2 | 256 | 16, 0, 67 << 16]);
  b.sticks[2] = null; await wait(60); check('unplugged', news().slice(-1), [[2, 0, 0]]);
  b.sticks[0] = stick('Xbox', null, { 1: 1 }); await wait(40); news(); t.doc.hidden = true; t.fire(t.doc, 'visibilitychange', {}); check('another tab in front: let go', news(), [[256, 0, 0]]); await wait(60); check('and quiet', news(), []); t.doc.hidden = false; await wait(60); check('back again', news().length > 0, true);
  var asks = 0, nav = t.nav.getGamepads; t.nav.getGamepads = function () { asks++; return nav(); };
  for (var i = 0; i < 12; i++) { t.doc.hidden = i % 2 === 0; t.fire(t.doc, 'visibilitychange', {}); await wait(20); } asks = 0; await wait(400); check('after many other tabs: still asked once for a picture', asks > 5 && asks < 30, true);
  b.sticks[0] = null; await wait(60); news(); await wait(60); check('none left', news(), []);
  b.sticks[1] = stick('Some old stick with a throttle', [0, 0, -1, 1]); b.sticks[1].mapping = ''; t.fire(t.win, 'gamepadconnected', {}); await wait(60); check('one the browser does not know: what rests at an end is no stick', news(), [[257, 0, 0]]);
  b.sticks[1] = stick('Some old stick with a throttle', [1, 0, -0.5, 1]); b.sticks[1].mapping = ''; await wait(40); check('its real stick works', news()[0], [257, 0, 127]); b.sticks[1] = null; await wait(60); news();
  t.close(); console.log('controllers in the page: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
}
main();
