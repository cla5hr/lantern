'use strict';
// The rehearsal for the finale. In Moth, scripts of a page run a small ROM (tiny.tlw):
// node tests/web/finale.js [FRAMES] [SHOT.png]         only host/isa.js and host/cpu.js, for the speed; -node: the same in Node
// node tests/web/finale.js -whole [MS] [SHOT.png]      the page tools/page.js builds, all of host/ unchanged, the ROM as its kernel
// node tests/web/finale.js -file PAGE.html [MS] [SHOT.png]      any built page, for example build/lantern.html
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), B = require('../../toolchain/backend.js');
var root = path.join(__dirname, '../..'), read = function (f) { return fs.readFileSync(path.join(root, f), 'utf8'); };
var TOP = 0x11000, DATA = 0x810000, FB = 0x900000, W = 160, H = 100;
function rom() {
  var img = C.compile('tests/web/tiny.tlw', { entry: 'tiny_start' }), r = B.relocate(img, TOP, DATA);
  return { code: Array.from(r.code), data: Array.from(r.data), entry: TOP + img.entry };
}
// Real instructions for `frames` pictures, on a screen w wide (0: none), and how many units of the budget they cost. The
// budget is no count: it takes 8 for every jump back, call and return. So cpu.js runs here once with a counter put into
// its text (in memory) where it fetches an instruction.
function count(w, frames) {
  var Module = require('module'), f = path.join(root, 'host/cpu.js'), src = read('host/cpu.js'), at = 'switch (w & 255) {', m = new Module(f), r = rom(), isa = require('../../host/isa.js'), pics = 0, units = 0;
  if (src.indexOf(at) < 0) throw new Error('cpu.js has changed: where does it fetch?');
  m.filename = f; m._compile(src.replace(at, 'globalThis.__steps++; ' + at), f); globalThis.__steps = 0;
  var cpu = new m.exports.Cpu({ ram: 1 << 24, jit: null, portIn: function (p) { return p === 0x20 ? w : p === 0x21 && w ? 600 : 0; }, portOut: function (p) { if (p === 0x24) { pics++; cpu.stop = true; } if (p === 0x12) cpu.pending |= 1; } });
  cpu.reset(r.entry); cpu.M32.set(r.code, (TOP - isa.BASE) >> 2); cpu.U8.set(r.data, DATA - isa.BASE);
  while (pics < frames) { cpu.run(200000); units += 200000 - cpu.M32[isa.ST.BUDGET >> 2]; }
  return { steps: globalThis.__steps, units: units };
}
function speed(out, w, frames) {      // the page prints units and milliseconds; here they become instructions
  var m = /units (\d+), busy ms (\d+)/.exec(out); if (!m) return;
  var c = count(w, frames), steps = m[1] * c.steps / c.units;
  console.log('about ' + (steps / m[2] / 1000).toFixed(1) + ' million real instructions a second (' + Math.round(steps) + ' in all, ' + (c.steps / c.units).toFixed(2) + ' for a unit of the budget)');
}
// Runs in the page: `rom` and `require` are there.
function machine(FRAMES) {
  var Cpu = require('./cpu.js').Cpu, isa = require('./isa.js'), line = '', frames = 0, done = 0, start = 0, busy = 0;
  var cpu = new Cpu({ ram: 1 << 24, jit: null, portIn: function () { return 0; }, portOut: function (port, v) {
    if (port === 0) { if (v === 10) { say(line); line = ''; } else line += String.fromCharCode(v); }
    if (port === 0x24) { frames = v; cpu.stop = true; }
  } });
  cpu.reset(rom.entry);
  cpu.M32.set(rom.code, (TOP - isa.BASE) >> 2); cpu.U8.set(rom.data, DATA - isa.BASE);
  var canvas = typeof document === 'undefined' ? null : document.getElementById('screen'), g = canvas && canvas.getContext('2d'), image = g && g.createImageData(W, H);
  var px = image && new Uint32Array(image.data.buffer), from = new Uint32Array(cpu.buffer, FB - isa.BASE, W * H);
  function sum(p) { var h = 7, i; for (i = 0; i < p.length; i++) h = Math.imul(h ^ p[i], 16777619) + (h >>> 15) | 0; return (h >>> 0).toString(16); }      // of what the canvas holds, or of the memory where there is none
  function show() { if (!g) return; px.set(from); g.putImageData(image, 0, 0); }
  start = performance.now();
  function step() {
    var t = performance.now(), was = frames, why = '';
    do { cpu.run(200000); done += 200000 - cpu.M32[isa.ST.BUDGET >> 2]; if (cpu.halted) { say('halted: cause ' + cpu.halted.cause + ' at ' + isa.hex(cpu.halted.epc)); return; } } while (frames === was && performance.now() - t < 40);
    busy += performance.now() - t;
    if (frames !== was) show();
    if (frames < FRAMES) setTimeout(step, 0);
    else { say('pictures ' + frames + ', units ' + done + ', busy ms ' + Math.round(busy) + ', all ms ' + Math.round(performance.now() - start)); say('picture ' + sum(g ? new Uint32Array(g.getImageData(0, 0, W, H).data.buffer) : from)); window.finished = true; }
  }
  step();
}
function script(frames) {
  return 'var TOP = ' + TOP + ', DATA = ' + DATA + ', FB = ' + FB + ', W = ' + W + ', H = ' + H + ', rom = ' + JSON.stringify(rom()) + ';\n' +
    'var parts = {}, ready = {}; function part(name, f) { parts[name] = f; } function require(name) { name = name.replace("./", ""); if (!ready[name]) { ready[name] = { exports: {} }; parts[name](ready[name], require); } return ready[name].exports; }\n' +
    ['isa.js', 'cpu.js'].map(function (f) { return 'part("' + f + '", function (module, require) {' + read('host/' + f) + '\n});\n'; }).join('') + '(' + machine + ')(' + frames + ');\n';
}
function page(frames) {
  return '<!DOCTYPE html><title>Tiny machine</title><style>body { background: #1c1a26; color: #f3e3c8; font: 16px sans-serif; margin: 24px } canvas { width: 640px; height: 400px; image-rendering: pixelated; border: 6px solid #46405e; border-radius: 10px } pre { color: #ffc070 }</style>' +
    '<h1>A machine in a page</h1><canvas id="screen" width="160" height="100"></canvas><pre id="said"></pre><script>function say(s) { document.getElementById("said").textContent += s + "\\n"; console.log(s); }</script><script>\n' + script(frames).replace(/<\/script/g, '<\\/script') + '</script>';
}
// Counts what the machine does and plays with the pointer and the keys, as a visitor would.
function visitor(ms) {
  var L = window.lantern, at = performance.now(), done = 0, runs = 0, shown = 0, moves = 0;
  if (!L) { console.log('no machine'); return; }
  var wait = setInterval(function () {
    var m = L.machine; if (!m) return; clearInterval(wait);
    console.log('the machine exists after ' + Math.round(performance.now()) + ' ms, memory ' + (m.cpu.ram >> 20) + ' MB, screen ' + m.width + ' x ' + m.height);
    var run = m.cpu.run, present = m.o.onPresent, busy = 0, put = 0, first = 0; at = performance.now();
    m.cpu.run = function (n) { var t = performance.now(), p = put, r = run.call(this, n); busy += performance.now() - t - (put - p); done += n - Math.max(0, this.M32[BUDGET >> 2]); runs++; return r; };
    m.o.onPresent = function (x, y, w, h) { var t = performance.now(); present(x, y, w, h); put += performance.now() - t; shown++; if (!first) { first = t; console.log('first picture after ' + Math.round(t) + ' ms'); } };
    var c = document.getElementById('screen'), fire = function (el, t, o) { el.dispatchEvent(new (t.slice(0, 3) === 'key' ? KeyboardEvent : MouseEvent)(t, Object.assign({ bubbles: true, cancelable: true }, o))); };
    var play = setInterval(function () { moves++; fire(c, 'mousemove', { clientX: 380 + moves % 9, clientY: 150 }); }, 100);
    setTimeout(function () { fire(c, 'mousedown', { clientX: 390, clientY: 160 }); fire(window, 'mouseup', { clientX: 390, clientY: 160 }); fire(window, 'keydown', { key: 'a' }); fire(window, 'keyup', { key: 'a' }); }, ms / 4);
    setTimeout(function () {
      clearInterval(play); var all = performance.now() - at;
      console.log('in ' + Math.round(all) + ' ms: units ' + done + ', busy ms ' + Math.round(busy) + ', ' + Math.round(busy / all * 100) + '% of the time; pictures ' + shown + ', ' + (put / Math.max(1, shown)).toFixed(1) + ' ms each');
      window.finished = true;
    }, ms);
  }, 10);
}
function whole(file, ms, shot, ram) {      // ram: megabytes for Moth itself (256)
  var html, S = require('./script.js'), isa = require('../../host/isa.js'), t = Date.now();
  if (file) html = fs.readFileSync(file, 'utf8');
  else {
    var out = path.join(root, 'build/tmp-bind/tiny.html'), r = rom(), code = new Int32Array(r.code), img = C.compile('tests/web/tiny.tlw', { entry: 'tiny_start' });
    fs.mkdirSync(path.dirname(out), { recursive: true });
    require('../../tools/page.js').page({ kernel: { codeBytes: code.byteLength, bss: img.bss, entry: img.entry, bin: Buffer.concat([Buffer.from(code.buffer), Buffer.from(r.data)]) }, system: Buffer.alloc(512) }, out);
    html = fs.readFileSync(out, 'utf8');
  }
  console.log('page: ' + (html.length >> 10) + ' KB');
  var cut = html.lastIndexOf('</body>'); if (cut < 0) cut = html.length;
  html = html.slice(0, cut) + '<script>var BUDGET = ' + isa.ST.BUDGET + ';(' + visitor + ')(' + ms + ')</script>' + html.slice(cut);
  var r2 = S.open(html, { limit: 58000, shot: shot, ms: 55000, ram: (ram || 256) * 1048576 });
  process.stdout.write(r2.out); if (!file) speed(r2.out, 800, 40); if (r2.error) console.log(r2.error + '\n  ' + (r2.trace || []).slice(0, 14).join('\n  '));
  console.log('all: ' + (Date.now() - t) + ' ms');
}
module.exports = { page: page, script: script, whole: whole };
if (require.main === module) {
  var a = process.argv.slice(2), inNode = a.indexOf('-node') >= 0, n = +a.filter(function (x) { return /^\d+$/.test(x); })[0] || 6, shot = a.filter(function (x) { return /\.png$/.test(x); })[0];
  if (a[0] === '-whole' || a[0] === '-file') whole(a[0] === '-file' ? a[1] : null, +a.filter(function (x) { return /^\d+$/.test(x); })[0] || 8000, shot);
  else if (inNode) { var said = ''; new Function('say', 'window', 'setTimeout', script(n))(function (l) { console.log(l); said += l + '\n'; }, {}, function (f) { f(); }); speed(said, 0, n); }
  else {
    var S = require('./script.js'), r = S.open(page(n), { limit: 58000, shot: shot, ms: 50000 });     // the page itself says when it is finished
    process.stdout.write(r.out); speed(r.out, 0, n); if (r.error) console.log(r.error + '\n  ' + (r.trace || []).slice(0, 12).join('\n  '));
  }
}
