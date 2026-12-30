'use strict';
// How large the machine's screen is in windows of all sizes (host/shell.js, fit): never wider than the window, and sharp wherever there is room.
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), C = require('../../toolchain/compile.js'), good = 0, bad = 0;
function check(what, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); } }
async function main() {
  var k = C.compile('tests/host/joy.tlw', { entry: 'joy_start' }), r = C.relocate(k, 0x11000, 0x810000), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-narrow-')), f = path.join(dir, 'page.html'), html, t, c;
  P.page({ kernel: { bin: Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]), codeBytes: r.code.byteLength, bss: k.bss, entry: k.entry }, system: Buffer.alloc(512) }, f);
  html = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); fs.rmdirSync(dir); t = new H.Browser(html).open('https://somebody.example.org/lantern/');
  await H.until(function () { return t.win.lantern && t.win.lantern.machine; }, 8000); c = t.el('screen');
  async function size(w, h, d) { t.win.innerWidth = w; t.win.innerHeight = h; t.win.devicePixelRatio = d; t.fire(t.win, 'resize', {}); await H.wait(150); return [c.width, c.height, Math.round(parseFloat(c.style.width)), Math.round(parseFloat(c.style.height)), c.style.imageRendering]; }
  check('a usual one', await size(1024, 700, 1), [1024, 700, 1024, 700, 'auto']);
  check('fine pixels', await size(1000, 700, 2), [1000, 700, 1000, 700, 'pixelated']);
  check('just wide enough', await size(480, 800, 1), [480, 800, 480, 800, 'auto']);
  check('narrower', await size(412, 860, 1), [480, 1001, 412, 859, 'auto']);
  check('very narrow', await size(240, 600, 1), [480, 1200, 240, 600, 'auto']);
  check('narrow, with fine pixels', await size(412, 860, 2), [824, 1720, 412, 860, 'auto']);
  check('and wide again', await size(1024, 700, 1), [1024, 700, 1024, 700, 'auto']);
  t.close(); console.log('windows of all sizes: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
}
main().catch(function (e) { console.log(e.stack); process.exitCode = 1; });
