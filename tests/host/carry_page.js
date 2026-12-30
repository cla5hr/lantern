'use strict';
// Carry on elsewhere, on the page as it is built (host/carry.js), in stand-in browsers: a computer is frozen in one and goes on in another, as a visit. One's
// own waits meanwhile and comes back as it was. Then it is made one's own, and the one from before is brought back; with no room, and with the power failing at every step.
// Last, frozen computers that want out, one that is sent over, and one that is turned back. The parts are run by carry, carry_safe, carry_sent and rewind_page (.test.js).   [-v]
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), K = require('../os/kernel_host.js'), F = require('../../host/freeze.js'), D = require('../../host/machine.js'), C = require('../../toolchain/compile.js'), mount = require('../os/fs_format.js').mount, A = require('./fake_rtc.js');
var verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-carry-')), SITE = 'https://somebody.example.org/lantern/', page, img;
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 500))); }
global.FileReader = function () { }; FileReader.prototype.readAsArrayBuffer = function (b) { var r = this; b.arrayBuffer().then(function (a) { r.result = a; r.onload(); }, function () { r.onerror(); }); };
global.File = global.File || function (parts, name) { var b = new Blob(parts); b.name = name; return b; };
(function () { var p = {}, share = {}; ['desktop', 'editor', 'notice', 'carry', 'settings'].forEach(function (a) { if (fs.existsSync(path.join(__dirname, '../../apps/' + a + '.tlw'))) p['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; });
  (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else share[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(__dirname, '../../share'), 'share/');
  img = K.image(p, share); var f = path.join(dir, 'page.html'); P.page(img, f, {}); page = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); })();
function mounted(d) { var n = 0, k, all; for (k in d) n = Math.max(n, +k + 1); all = Buffer.alloc(Math.max(n, 1024) * 65536); for (k in d) Buffer.from(d[k]).copy(all, k * 65536); return mount(all, 16384); }
function files(b) { return mounted(b.disk).files; }
function m(t) { return t.win.lantern.machine; }
function ready(t) { return H.until(function () { return t.win.lantern && m(t) && m(t).on && m(t).fb && m(t).cpu.waiting; }, 20000); }
function rest(t) { return H.wait(150).then(function () { return H.until(function () { return m(t) && m(t).cpu.waiting && !m(t).input.length; }, 10000); }); }
async function type(t, s, mods) { for (var c of s) { var k = c === '\n' ? 13 : c.toLowerCase().codePointAt(0); m(t).send(1, k, c === '\n' || mods ? 0 : c.codePointAt(0), mods | 0); m(t).send(2, k, 0, mods | 0); } t.win.lantern.wake(); await rest(t); }
async function click(t, x, y) { m(t).send(3, x, y, 0); m(t).send(4, x, y, 0); m(t).send(5, x, y, 0); t.win.lantern.wake(); await rest(t); }
async function launch(t, name) { m(t).send(1, 268, 0, 0); m(t).send(2, 268, 0, 0); t.win.lantern.wake(); await rest(t); await H.wait(300); await type(t, name); await H.wait(400); await type(t, '\n'); await H.wait(900); await rest(t); }
function screen(t) { var a = (m(t).fb - 65536) >> 2, w = m(t).width, h = m(t).height, M = m(t).cpu.M32, c = 0, y; for (y = 0; y < h - 50; y++) for (var x = 0; x < w; x++) c = Math.imul(c ^ M[a + y * w + x], 16777619); return c; }      // all but the bar with the clock
function shot(t, n) { if (process.env.SHOTS) { var a = m(t).fb - 65536; fs.writeFileSync(path.join(process.env.SHOTS, 'carry-' + n + '.png'), require('../../host/png.js').png(m(t).cpu.U8.subarray(a, a + m(t).width * m(t).height * 4), m(t).width, m(t).height)); } }
function all(e, f, out) { out = out || []; if (f(e)) out.push(e); e.children.forEach(function (c) { all(c, f, out); }); return out; }
function text(t) { var c = t.el('carry'); return c ? all(c, function (e) { return e.textContent; }).map(function (e) { return e.textContent; }).join(' | ') : ''; }
function word(t) { var c = t.el('word'); return c ? c.children[0].textContent : ''; }
async function press(t, re, untrusted) { // a button of the card, or of the strip
  var c = t.el('carry') || t.el('visit'), b = c && all(c, function (e) { return e.tagName === 'button' && re.test(e.textContent); })[0]; if (!b) { check('there is a button ' + re, false, text(t)); return; }
  await H.wait(380); t.fire(b, 'click', { isTrusted: untrusted ? false : true }); await H.wait(20);
}
async function drop(t, name, bytes) { var f = new File([bytes], name); f.arrayBuffer = function () { return Promise.resolve(new Uint8Array(bytes).buffer); }; t.fire(t.win, 'drop', { dataTransfer: { items: [], files: [f] } }); await H.until(function () { return t.el('carry'); }, 5000); }
async function there(t, re) { return H.until(function () { return re.test(text(t)); }, 15000); }
async function given(t) { var b = t.given; return new Uint8Array(await b.arrayBuffer()); }

async function story() {
  var a = new H.Browser(page), b = new H.Browser(page), t, u, f, before, mine, look, n, i, k, was;
  // ---- a laptop: something is half written ----
  t = a.open(SITE); await ready(t); await H.wait(1200); await type(t, '\u001b'.replace('\u001b', '')); await launch(t, 'editor'); await type(t, 'From the laptop, half a sen'); shot(t, 'laptop');
  t.win.lantern.carry.act(1); await there(t, /is frozen/); check('a card says that it is frozen, and how large it is', /is frozen \| Lantern \d{4}-\d\d-\d\d \d\d\.\d\d\.lantern, [\d.]+ [KM]B/.test(text(t)), text(t));
  await press(t, /^Save the file/); f = await given(t); check('it is one file', F.is(f) && !F.look(f).why && t.el('carry') === null && t.touched.indexOf('download') >= 0, [f.length]); check('it brings its system along', F.look(f).system);
  await type(t, 'tence'); check('the first one just goes on', m(t).on); t.close();

  // ---- a phone, with something of its own ----
  b.disk = {}; u = b.open(SITE); u.win.innerWidth = 500; await ready(u); await H.wait(1200); await launch(u, 'editor'); await type(u, 'On the phone, not saved'); await H.until(function () { try { return files(b)['/home/.settings']; } catch (e) { return false; } }, 10000); await H.wait(600);
  look = screen(u); shot(u, 'phone'); before = JSON.stringify(Object.keys(files(b)).sort()); n = b.commits; mine = Buffer.concat(Object.keys(b.disk).map(function (k) { return Buffer.from(b.disk[k]); }));
  await drop(u, 'x.lantern', f); check('the card tells what came', /^A whole computer/.test(text(u)) && /Frozen on \d+ \w+, \d\d:\d\d\. [\d.]+ [KM]B, screen \d+ × \d+/.test(text(u)) && /nothing in it changes/.test(text(u)) && all(u.el('carry'), function (e) { return e.tagName === 'canvas'; }).length === 1, text(u));
  await press(u, /^Cancel/); check('cancelled: nothing', u.el('carry') === null && u.el('visit') === null && screen(u) === look);
  await drop(u, 'x.lantern', f); u.fire(u.win, 'keydown', { key: 'Escape', stopImmediatePropagation: function () { } }); check('too soon after it came Escape does nothing', u.el('carry') !== null); await H.wait(400); (u.win.on.keydown || []).slice().forEach(function (g) { g({ type: 'keydown', key: 'Escape', preventDefault: function () { } }); }); check('then it means Cancel', u.el('carry') === null);
  await drop(u, 'x.lantern', f); await press(u, /^Go on with it/); check('it goes on, as a visit', await H.until(function () { return u.el('visit') && m(u); }, 15000)); await rest(u);
  check('the strip says so', /^A visit, \d+ \w+, \d\d:\d\d/.test(u.el('visit').children[0].textContent) || /frozen on/.test(u.el('visit').children[0].textContent), u.el('visit').children[0].textContent);
  await type(u, 'tence, and the rest'); shot(u, 'visit'); m(u).send(1, 115, 0, 2); m(u).send(2, 115, 0, 2); u.win.lantern.wake(); await H.wait(700); await type(u, 'letter.txt'); await type(u, '\n'); await H.wait(900);
  k = u.win.lantern.store; i = {}; k.chunks.forEach(function (c, j) { if (c) i[j] = c; }); i = mounted(i); was = Object.keys(i.files).filter(function (x) { return /letter\.txt/.test(x); })[0]; check('half a sentence was completed over here', was && String(i.files[was]) === 'From the laptop, half a sentence, and the rest', was && String(i.files[was]));
  check('nothing of one\'s own was touched', b.commits === n && Buffer.compare(mine, Buffer.concat(Object.keys(b.disk).map(function (k) { return Buffer.from(b.disk[k]); }))) === 0, [n, b.commits]);
  check('it can ask for nothing', (m(u).portIn(0xC0) & 1) === 0 && m(u).portIn(0x89) === 0 && m(u).portIn(0x8A) === 0 && m(u).portIn(0xB0) === 0); m(u).portOut(0xC0, 1); m(u).portOut(0xC0, 4); m(u).portOut(0xC0, 9); await H.wait(500); check('and gets nothing', u.el('carry') === null);
  await press(u, /^(Save as a file|File)/); await there(u, /is frozen/); await press(u, /^Save the file/); f = await given(u); check('a visit can be saved, too', !F.look(f).why);
  await press(u, /^Back/); check('going back is asked first', /gone then/.test(text(u)), text(u)); await press(u, /^Stay/); check('staying', u.el('visit') !== null && u.el('carry') === null);
  await press(u, /^Back/); await press(u, /^Go back/); await H.until(function () { return u.el('visit') === null && m(u); }, 10000); await rest(u); await H.wait(300); shot(u, 'home'); check('one\'s own goes on where it stood, with what was not saved', screen(u) === look && b.commits === n, [screen(u), look]);
  await type(u, ', but now'); check('and it works', screen(u) !== look);

  // ---- made one's own ----
  await drop(u, 'x.lantern', f); await press(u, /^Go on with it/); await H.until(function () { return u.el('visit') && m(u); }, 15000); await rest(u);
  b.full = function () { return true; }; await press(u, /^(Make it mine|Mine)/); check('it is asked in plain words', /Make this computer yours\? \| Its files take the place/.test(text(u)), text(u)); await press(u, /^Make it mine/, true); check('a click made by a script says nothing', /Make this/.test(text(u))); await press(u, /^Make it mine/); await there(u, /did not work/); check('no room: it says so, and the visit goes on', /Nothing was changed/.test(text(u)) && u.el('visit') !== null && JSON.stringify(Object.keys(files(b)).sort()) === before, text(u)); await press(u, /^OK/);
  b.full = function (name) { return name === 'lantern-home'; }; await press(u, /^(Make it mine|Mine)/); await press(u, /^Make it mine/); await there(u, /did not work/); check('no room at the second step', JSON.stringify(Object.keys(files(b)).sort()) === before && u.win.lantern.carry.shelf.list.length === 0); await press(u, /^OK/); b.full = null; await type(u, '.');
  await press(u, /^(Make it mine|Mine)/); await press(u, /^Make it mine/); check('it is one\'s own', await H.until(function () { return u.el('visit') === null && /is yours now/.test(word(u)); }, 10000)); check('its files are saved here', Object.keys(files(b)).some(function (x) { return /letter\.txt/.test(x); }) && JSON.stringify(Object.keys(files(b)).sort()) !== before);
  check('the old one lies on the shelf', u.win.lantern.carry.shelf.list.length === 1 && (m(u).portIn(0xC0) & 32) && mounted(b.bases['lantern-home-aside'].a).problems.length === 0); check('it has the rights of one\'s own', m(u).portIn(0x89) === 1 && m(u).portIn(0xC0) & 1);
  n = b.commits; await type(u, '!'); m(u).send(1, 115, 0, 2); m(u).send(2, 115, 0, 2); u.win.lantern.wake(); await H.until(function () { return b.commits > n; }, 8000); await H.wait(300); check('what is written now is saved', Object.keys(files(b)).some(function (x) { return /letter\.txt/.test(x) && /rest\.?!$/.test(String(files(b)[x])); }), Object.keys(files(b)).map(function (x) { return /letter/.test(x) ? String(files(b)[x]) : ''; }).join(''));
  m(u).send(1, 97, 97, 0); u.win.lantern.wake(); await H.wait(100); u.gone = SITE; u = u.reloaded(); await ready(u); await H.wait(900); check('after loading the page again', Object.keys(files(b)).some(function (x) { return /letter\.txt/.test(x); }) && await H.until(function () { return m(u).portIn(0xC0) & 32; }, 3000));

  // ---- and back again ----
  u.win.lantern.carry.act(4); check('the one from before is offered', /Bring back/.test(text(u)) && /From before \d+ /.test(text(u)), text(u)); await press(u, /^From before/); check('it is back', await H.until(function () { return /from before/.test(word(u)) && m(u) && m(u).on; }, 10000)); await H.wait(900); check('all of it', JSON.stringify(Object.keys(files(b)).sort()) === before, Object.keys(files(b)));
  check('and the other one lies there instead', u.win.lantern.carry.shelf.list.length === 1); u.win.lantern.carry.act(4); await press(u, /^From before/); await H.until(function () { return Object.keys(files(b)).some(function (x) { return /letter\.txt/.test(x); }); }, 10000); check('changed one\'s mind', Object.keys(files(b)).some(function (x) { return /letter\.txt/.test(x); }));
  await H.wait(800); u.win.lantern.carry.act(9); await H.wait(100); check('erasing everything clears the shelf', u.win.lantern.carry.shelf.list.length === 0 && Object.keys(b.bases['lantern-home-aside'].a).length + Object.keys(b.bases['lantern-home-aside'].b).length + Object.keys(b.bases['lantern-home-aside'].c).length === 0);

  // ---- a second tab ----
  k = b.open(SITE); await ready(k); await H.wait(600); await drop(k, 'x.lantern', f); await press(k, /^Go on with it/); await H.until(function () { return k.el('visit') && m(k); }, 15000); await rest(k); await press(k, /^(Make it mine|Mine)/); check('not in a tab that doesn\'t save', /only that one saves/.test(text(k)), text(k)); k.close();
  // no memory for a second machine: back to one's own, just as it was
  look = screen(u); k = WebAssembly.Memory; i = 3; WebAssembly.Memory = function (o) { if (i-- > 0) throw new RangeError('no memory'); return new k(o); }; await drop(u, 'x.lantern', f); await press(u, /^Go on with it/); await there(u, /can’t go on/); WebAssembly.Memory = k; await rest(u); await H.wait(300);
  check('no memory: it says so, and one\'s own goes on', /not enough memory/.test(text(u)) && u.el('visit') === null && m(u).on && m(u).portIn(0x89) === 1 && screen(u) === look, [text(u), i, screen(u) === look]); await press(u, /^OK/);
  // files that are of no use
  f = f.slice(); f[F.look(f).parts.memory.at + 5000] ^= 4; await drop(u, 'x.lantern', f.subarray(0, 5000)); check('cut', /did not arrive whole/.test(text(u)), text(u)); await press(u, /^OK/); await drop(u, 'x.lantern', f); await press(u, /^Go on with it/); await there(u, /can’t go on/); check('damaged: one\'s own has not even noticed', /damaged/.test(text(u)) && u.el('visit') === null && m(u).on, text(u)); await press(u, /^OK/);
  f[10]++; await drop(u, 'x.lantern', f); check('from a newer one', /newer Lantern/.test(text(u)), text(u)); await press(u, /^Put the file/); await H.until(function () { return files(b)['/home/Downloads/x.lantern']; }, 10000); check('it can lie among the files all the same', files(b)['/home/Downloads/x.lantern'] && files(b)['/home/Downloads/x.lantern'].length === f.length);
  u.close();
  return [a, b];
}

// The power fails after each of the commits of "Make it mine" and "Bring back": there is always one whole disk, and the other one is never lost.
async function dark() {
  var x = {}, y = {}, step, b, t, api, i, seen = [], list; for (i = 0; i < 40; i++) { x[i] = new Uint8Array(65536).fill(1); if (i < 25) y[i] = new Uint8Array(65536).fill(2); }
  function kind(d) { var k = Object.keys(d), v = k.length ? d[k[0]][0] : 0; return k.length === (v === 1 ? 40 : v === 2 ? 25 : -1) && k.every(function (n) { return d[n][0] === v && d[n][65535] === v; }) ? v : -1; }
  for (step = 0; step < 7; step++) {
    b = new H.Browser(page); b.disk = {}; for (i in x) b.disk[i] = x[i].slice(); t = b.open(SITE); await H.until(function () { return t.win.lantern && t.win.lantern.store; }, 8000);
    var S = require('../../host/carry.js').shelf, old = global.window; // the two steps as the page takes them, without the desktop above them
    global.window = t.win; var shell = require('../../host/shell.js'), st, sh = S('lantern-home-aside', t.win.localStorage); t.close();
    st = await new Promise(function (r) { shell.openStore('lantern-home', 131072, r); }); if (Object.keys(st.chunks).length !== 40) check('the disk is there', false, Object.keys(st.chunks).length);
    b.power = step; await Promise.race([H.wait(3000), new Promise(function (r) { // mine: y takes the place of x; then x is brought back
      var ys = []; for (var i in y) ys[i] = y[i]; sh.put(st.chunks, 1, function () { st.replace(ys, function () { sh.trim(function () { sh.get('a', function (o) { sh.put(st.chunks, 2, function () { st.replace(o, function () { sh.drop('a', r); }); }, 'a'); }); }); }); });
    })]);
    b.power = Infinity; sh = S('lantern-home-aside', t.win.localStorage); await new Promise(function (r) { sh.load(r); }); list = sh.list.map(function (l) { return kind(b.bases['lantern-home-aside'][l.slot]); }); i = kind(b.disk); seen.push(i + ':' + list.join('')); global.window = old;
    if (i < 0 || list.indexOf(-1) >= 0 || i === 2 && list.indexOf(1) < 0 || i === 1 && step > 3 && list.indexOf(2) < 0) check('power off after ' + step + ' commits', false, seen); else good++;
  }
  check('every state was seen', new Set(seen).size > 4, seen);
}

// A machine that was never a Lantern, frozen by hand: it tries every port (hostile.tlw), and has the same few rights as in a visit by a link.
async function hostile() {
  var k = C.compile('tests/host/hostile.tlw', { entry: 'hostile_start' }), r = C.relocate(k, 0x11000, 0x810000), h = new D.Machine({ Cpu: require('../../host/cpu.js').Cpu, ram: 268435456, kernel: { code: r.code, data: r.data, bss: k.bss, entry: k.entry }, system: new Uint8Array(512), user: new D.Store(131072), width: 1280, height: 764, now: function () { return 0; } }), s, l, f, b, t, before, i;
  h.fb = 0xA00000; s = F.take(h); l = await new Promise(function (y) { F.pack(s, { system: true }, y); }); f = Buffer.concat(l);
  var odd = new Uint8Array(4096), mean; new DataView(odd.buffer).setUint32(4, 100000, true); s.system = odd; l = await new Promise(function (y) { F.pack(s, { system: true }, y); }); mean = Buffer.concat(l);
  b = new H.Browser(page); b.RTC = new A.Air().cfg('chrome').RTC; t = b.open(SITE); await ready(t); await H.wait(1500); await H.until(function () { return Object.keys(b.disk).length > 0; }, 5000); await H.wait(800);
  await drop(t, 'gift.lantern', f); check('hostile: a card first', /Go on with it/.test(text(t))); before = JSON.stringify([b.local, Object.keys(b.disk), b.commits]); await press(t, /^Go on with it/); await H.until(function () { return t.el('visit'); }, 9000); i = t.touched.length;
  check('hostile: it tried everything', await H.until(function () { return t.log.indexOf('tried everything') >= 0; }, 30000), t.log.slice(-4)); ['files can be given out', 'files can be asked for', 'there are pages around', 'full screen is offered', 'there is a wire to other Lanterns'].forEach(function (l) { check('hostile: not: ' + l, t.log.indexOf(l) < 0); });
  l = t.touched.slice(i).filter(function (x) { return !/^clipboard /.test(x); }); check('hostile: nothing was reached', l.length === 0, l.slice(0, 10)); m(t).parcel = null; m(t).portOut(0x87, 0x900000); m(t).portOut(0x88, 0x900000); check('hostile: files that can\'t go out are not collected', m(t).parcel === null); check('hostile: nothing changed', JSON.stringify([b.local, Object.keys(b.disk), b.commits]) === before); check('hostile: the strip stays', t.doc.body.children[0] === t.el('visit') && t.el('carry') === null);
  await H.wait(1500); await press(t, /^Back/); await press(t, /^Go back/); check('hostile: and the way home is open', await H.until(function () { return t.el('visit') === null && m(t) && m(t).cpu.waiting; }, 12000)); check('hostile: no error on the page', !t.log.some(function (l) { return /^threw/.test(l); }), t.log.filter(function (l) { return /^threw/.test(l); })[0]);
  await drop(t, 'gift.lantern', mean); await press(t, /^Go on with it/); check('hostile: a system disk that makes no sense: it is a visit all the same', await H.until(function () { return t.el('visit') && t.el('carry') === null && m(t); }, 9000), [text(t), t.log.filter(function (l) { return /^threw/.test(l); })[0]]);
  if (t.el('carry') === null) { await press(t, /^Back/); await press(t, /^Go back/); check('hostile: with a way home, too', await H.until(function () { return t.el('visit') === null && m(t) && m(t).cpu.waiting; }, 12000)); } t.close();
}
// Two pages, joined by the wire: one computer is sent over, first as it is between two of the same version, then with its system. Then the friend sends nonsense.
async function sent() {
  var air = new A.Air({ latency: 15 }), a = new H.Browser(page), b = new H.Browser(page), t, u, w, x, on = true, i, k, n, seen = [], c;
  a.RTC = air.cfg('chrome').RTC; b.RTC = air.cfg('firefox').RTC; (async function () { while (on) { await air.pass(10); await H.wait(2); } })();
  t = a.open(SITE); u = b.open(SITE); await ready(t); await ready(u); await H.wait(1200); w = m(t).o.wire; x = m(u).o.wire;
  t.win.lantern.carry.act(2); check('nobody is there', /Nobody is joined/.test(text(t)), text(t)); await press(t, /^OK/);
  w.act(1); await H.until(function () { return w.state() === 3; }, 9000); x.take(w.text()); x.act(3); await H.until(function () { return x.state() === 5; }, 9000); w.take(x.text()); check('joined', await H.until(function () { return w.state() === 7 && x.state() === 7; }, 9000), [w.state(), x.state()]); await H.wait(300);
  await launch(t, 'editor'); await type(t, 'Over the wire'); check('programs don\'t see the channel of the page', w.name(7) === '' && w.open('carry', 0) === -2 && w.peer(7) === 1);
  k = m(t); k.cpu.U8.set([0].concat([0, 16, 0, 0], [232, 3, 0, 0], [1, 0, 0, 0], [0, 0, 0, 101]), 0xC000000); k.cpu.M32.set([0xC010000, 17], 0xC001000 >> 2); k.portOut(0xB6, 7); k.portOut(0xB8, 0xC011000); await H.wait(300); check('nor do the ports of the machine reach it', k.wireGot < 0 && k.portIn(0xB8) !== 1 && !u.el('carry'), [k.wireGot, text(u)]);
  t.win.lantern.carry.act(2); await there(t, /^Send this computer/); check('one is asked before', /all your files/.test(text(t)), text(t)); await press(t, /^Send it/); await there(u, /would like to send you a computer/); check('and so is the other', /shown to you first/.test(text(u)), text(u));
  await press(u, /^No/); await H.wait(200); check('no', /answer was no/.test(word(t)), word(t)); t.win.lantern.carry.act(2); await there(t, /^Send this computer/); await press(t, /^Send it/); await H.wait(400); check('and it isn\'t asked again at once', /answer was no/.test(word(t)) && !u.el('carry')); var real = Date.now; Date.now = function () { return real() + 70000; };
  t.win.lantern.carry.act(2); await there(t, /^Send this computer/); await H.wait(400); await press(t, /^Send it/); await there(u, /would like/); Date.now = real; await H.wait(400); n = Date.now; Date.now = function () { return real() + 80000; }; await press(u, /^Take it/); check('it arrives', await there(u, /^The computer from your friend/), [text(u), word(u), word(t)]); check('said over here', /over there now/.test(word(t)), word(t));
  await press(u, /^Go on with it/); Date.now = real; check('and goes on', await H.until(function () { return u.el('visit') && m(u); }, 15000)); await rest(u); shot(u, 'sent'); await H.wait(200);
  check('one\'s own rests, the line stays', x.state() === 7 && !t.win.lantern.carry.reaches(0)); await H.wait(400); await press(u, /^Back/); await press(u, /^Go back/); await H.until(function () { return !u.el('visit') && m(u); }, 9000); await H.wait(300); check('back at home it can be reached again', t.win.lantern.carry.reaches(0));
  // The other side is anybody: bytes of all kinds in the channel of the page.
  x.own(function (c) { while (c >= 0 && x.next(c) >= 0) seen.push(x.recv(c)[0]); }); n = 77; function rnd(k) { n = Math.imul(n, 1103515245) + 12345 | 0; return (n >>> 8) % k; }
  function say(l) { return x.send(7, new Uint8Array(l)); } function u32(v) { return [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24]; }
  // A card that a friend makes come up is not answered by what is being typed; offering and taking back doesn't go on for ever; one yes is one yes.
  var proto = Object.getPrototypeOf(t.doc.createElement('div')), focus = proto.focus, at = null, offer = [0].concat(u32(5000), u32(1000), u32(1), u32(1700000000)), CS = CompressionStream; Date.now = function () { return real() + 600000; }; proto.focus = function () { at = this; };
  say(offer); await there(t, /would like/); check('no button of it has the keyboard', at !== null && at.tagName !== 'button', at && at.textContent); say([6]); await H.wait(100); proto.focus = focus;
  for (i = n = 0; i < 12; i++) { say(offer); await H.wait(60); if (t.el('carry')) n++; say([6]); await H.wait(60); } check('offered and taken back: that ends', n < 4, n);
  Date.now = function () { return real() + 700000; }; t.win.lantern.carry.act(2); await there(t, /^Send this computer/); await press(t, /^Send it/); await H.wait(100); n = 0; global.CompressionStream = function (f) { n++; return new CS(f); }; for (i = 0; i < 9; i++) say([1].concat(u32(0))); await H.wait(1500); global.CompressionStream = CS; check('a yes nine times is packed once', n > 0 && n < 9, n);
  say([2]); await H.wait(200); Date.now = real; n = 77;
  for (i = 0; i < 1500; i++) { k = [rnd(9)]; c = [0, 1, 4, 5, 16, 17, 40][rnd(7)]; while (k.length < c) k.push(rnd(4) ? rnd(256) : 0); say(k); if (i % 50 === 0) { await H.wait(5); if (t.el('carry')) await press(t, rnd(2) ? /^No/ : /^Take it/); } }
  await H.wait(300); if (t.el('carry')) await press(t, /^No/); check('nonsense: the computer goes on', m(t).on && w.state() === 7 && !t.log.some(function (l) { return /^threw/.test(l); }), t.log.filter(function (l) { return /^threw/.test(l); })[0]);
  Date.now = function () { return real() + 900000; }; say([6]); await H.wait(100); say([0].concat(u32(5000), u32(1000), u32(1), u32(1700000000))); await there(t, /would like/); await H.wait(400); await press(t, /^Take it/); await H.wait(100); check('told that the system is needed', seen[seen.length - 1] === 1, seen.slice(-3));
  say([3].concat(u32(300000000))); await H.wait(150); check('more than was said is not taken', seen[seen.length - 1] === 6 && /did not arrive/.test(word(t)), [seen.slice(-3), word(t)]);
  say([0].concat(u32(5000), u32(1000), u32(1), u32(1700000000))); await there(t, /would like/); await H.wait(400); await press(t, /^Take it/); await H.wait(100); say([3].concat(u32(500))); say([4].concat(Array(400).fill(7))); say([4].concat(Array(400).fill(7))); await H.wait(150); check('nor longer than it is', seen[seen.length - 1] === 6 && !t.el('carry'));
  k = Array(500).fill(7); say([0].concat(u32(5000), u32(1000), u32(1), u32(1700000000))); await there(t, /would like/); await H.wait(400); await press(t, /^Take it/); await H.wait(100); say([3].concat(u32(500))); say([4].concat(k)); say([5].concat(u32(F.crc32(new Uint8Array(k))))); await there(t, /can’t go on here/); check('something else, whole: a card says no', /Nothing here has changed/.test(text(t)), text(t)); await press(t, /^OK/);
  // it arrives while another file is being looked at: then it can't be shown, and the friend must not hear that it is here
  c = await new Promise(function (y) { F.pack(m(t).freeze(), { system: true }, y); }); say([0].concat(u32(5000), u32(1000), u32(1), u32(1700000000))); await there(t, /would like/); await H.wait(400); await press(t, /^Take it/); await H.wait(100); t.win.lantern.carry.open(new Uint8Array(Buffer.concat(c)), null); await there(t, /^A whole computer/);
  say([3].concat(u32(500))); say([4].concat(k)); say([5].concat(u32(F.crc32(new Uint8Array(k))))); await H.wait(200); check('nobody hears that it is here when it is not', seen[seen.length - 1] === 6 && /did not arrive/.test(word(t)) && /^A whole computer/.test(text(t)), [seen.slice(-2), word(t), text(t)]); await press(t, /^Cancel/);
  t.win.lantern.carry.act(2); await there(t, /^Send this computer/); await press(t, /^Send it/); await H.wait(200); x.hangUp(); await H.until(function () { return /connection was lost/.test(word(t)); }, 5000); check('the line is cut in the middle', /connection was lost/.test(word(t)), word(t)); Date.now = real; on = false; t.close(); u.close();
}
// Turned back, on the page: the keys, the strip, forward again; the disk in the browser goes along. Then a machine that has stopped.
async function back() {
  var a = new H.Browser(page), t = a.open(SITE), k, n, x, i, look, z = { key: 'z', code: 'KeyZ', ctrlKey: true, altKey: true };
  function key(type, o) { var e = Object.assign({ type: type, isTrusted: true, stopped: false, preventDefault: function () { }, stopImmediatePropagation: function () { e.stopped = true; } }, o); (t.win.on[type] || []).slice().forEach(function (f) { if (!e.stopped) f(e); }); return e; }
  function shift() { key('keydown', { key: 'Shift', code: 'ShiftLeft' }); key('keyup', { key: 'Shift', code: 'ShiftLeft' }); }
  function strip() { return t.el('moments'); } function title() { var b = t.el('rewind'); return b ? all(b, function (e) { return e.textContent; }).map(function (e) { return e.textContent; }).join(' | ') : ''; }
  await ready(t); await H.wait(3500); await launch(t, 'editor'); await type(t, 'Kept for good'); m(t).send(1, 115, 0, 2); m(t).send(2, 115, 0, 2); t.win.lantern.wake(); await H.wait(700); await type(t, 'good.txt'); await type(t, '\n'); await H.wait(900);
  k = Object.keys(files(a)).filter(function (f) { return /good\.txt/.test(f); })[0]; check('a file is saved', k && String(files(a)[k]) === 'Kept for good', k); key('keydown', { key: 'Shift', code: 'ShiftLeft' }); key('keyup', { key: 'Shift', code: 'ShiftLeft' }); await H.wait(3000); look = screen(t); check('moments are kept', m(t).portIn(0xC3) > 0 && (m(t).portIn(0xC0) & 12) === 12, [m(t).portIn(0xC3), m(t).portIn(0xC0)]);
  m(t).send(1, 97, 0, 2); m(t).send(2, 97, 0, 2); await type(t, 'x'); m(t).send(1, 115, 0, 2); m(t).send(2, 115, 0, 2); key('keydown', { key: 'Shift', code: 'ShiftLeft' }); key('keyup', { key: 'Shift', code: 'ShiftLeft' }); await H.until(function () { return String(files(a)[k]) === 'x'; }, 6000); check('and spoilt', String(files(a)[k]) === 'x'); await H.wait(2600);
  key('keydown', Object.assign({}, z, { getModifierState: function (s) { return s === 'AltGraph'; } })); check('a letter with AltGr is no order', !t.el('rewind'));
  key('keydown', z); check('Ctrl+Alt+Z shows the moments', !!t.el('rewind') && strip().children.length > 1, title()); key('keyup', z); await H.wait(60); check('tapped only, they stay', !!t.el('rewind') && /ago/.test(title()) && /What was sent to others/.test(title()), title()); n = t.win.lantern.machine.time(); 
  await H.wait(200); for (i = 0; i < 40 && !/Now \|/.test(title().slice(0, 8)); i++) key('keydown', { key: 'ArrowRight' }); check('as far as now', /^Now/.test(title().replace(/^ \| /, '')), title()); key('keydown', { key: 'Escape' }); check('left as it is', !t.el('rewind') && m(t).on && String(files(a)[k]) === 'x'); await rest(t);
  x = screen(t); key('keydown', z); key('keyup', z); await H.wait(60); for (i = 0; i < 30; i++) { key('keydown', { key: 'ArrowLeft' }); }
  function find() { var L = t.win.lantern.turn.list(), i; for (i = L.length - 1; i >= 0; i--) { var d = {}; L[i].disk.forEach(function (c, j) { if (c) d[j] = c; }); try { if (String(mounted(d).files[k]) === 'Kept for good') return i; } catch (e) { } } return -1; }
  i = find(); check('a moment from before the mistake', i >= 0, i); key('keydown', { key: 'Home' }); while (i-- > 0) key('keydown', { key: 'ArrowRight' }); key('keydown', { key: 'Enter' }); await rest(t); check('back to it', !t.el('rewind') && /^Turned back by \d+ second/.test(word(t)), word(t));
  await H.until(function () { return String(files(a)[k]) === 'Kept for good'; }, 4000); check('the file, in the browser\'s store, too', String(files(a)[k]) === 'Kept for good'); await H.wait(200); check('the screen is that one', screen(t) === look, [screen(t), look]); check('it can be undone', m(t).portIn(0xC0) & 16);
  t.fire(all(t.el('word'), function (e) { return e.tagName === 'button'; })[0], 'click', { isTrusted: true }); await rest(t); await H.until(function () { return String(files(a)[k]) === 'x'; }, 4000); check('undone', String(files(a)[k]) === 'x' && screen(t) === x && /before you turned it back/.test(word(t)), [screen(t) === x, word(t)]);
  // held: it runs backwards, and goes on where the keys are let go
  key('keydown', z); await H.wait(1200); key('keyup', { key: 'z', code: 'KeyZ' }); check('held and let go', !t.el('rewind') && /^Turned back by/.test(word(t)), word(t)); await rest(t);
  // a finger on the strip, and the way in of the program
  t.win.lantern.carry.act(5); await H.wait(400); check('the program shows it, too', !!t.el('rewind')); if (strip()) { strip().getBoundingClientRect = function () { return { left: 10, width: 300 }; }; t.fire(strip(), 'touchstart', { touches: [{ clientX: 12 }], preventDefault: function () { } }); await press2(/^Leave it/); } check('and away', !t.el('rewind'));
  async function press2(re) { var b = all(t.el('rewind'), function (e) { return e.tagName === 'button' && re.test(e.textContent); })[0]; await H.wait(50); t.fire(b, 'click', { isTrusted: true }); await H.wait(20); }
  // switched off, and on again after the next start
  t.win.lantern.carry.act(7); check('off', (m(t).portIn(0xC0) & 12) === 4 && t.win.lantern.turn.list().length === 0); await type(t, 'abc'); shift(); await H.wait(2600); check('then nothing is kept', t.win.lantern.turn.list().length === 0); key('keydown', z); check('it says why', /not kept/.test(word(t)), word(t)); t.gone = SITE; t = t.reloaded(); await ready(t); await H.wait(600); check('it stays off', (m(t).portIn(0xC0) & 12) === 4); t.win.lantern.carry.act(6); check('on', (m(t).portIn(0xC0) & 12) === 12);
  // a machine that stops: what went before is still there
  await H.wait(3200); await type(t, 'q'); shift(); await H.wait(3000); n = t.win.lantern.turn.list().length; check('moments again', n > 0, n); m(t).cpu.M32.fill(0, 0x1000 >> 2, 0x40000 >> 2); m(t).cpu.jit.invalidate(0x11000, 0x3F000); m(t).send(3, 50, 50, 0); m(t).send(1, 65, 65, 0); t.win.lantern.wake(); await H.until(function () { return !m(t).on; }, 5000); check('it has stopped', !m(t).on && /still there/.test(word(t)), word(t));
  t.fire(all(t.el('word'), function (e) { return e.tagName === 'button'; })[0], 'click', { isTrusted: true }); await H.wait(100); check('the strip', !!t.el('rewind'), word(t)); key('keydown', { key: 'Enter' }); await H.wait(300); check('it lives again', m(t).on && !t.log.some(function (l) { return /^threw/.test(l); }), t.log.slice(-3)); await rest(t); check('and answers', m(t).cpu.waiting); t.close();
}
(async function () { var parts = process.argv.filter(function (a) { return /^(story|dark|hostile|sent|back)$/.test(a); }); if (!parts.length) parts = ['story', 'dark', 'hostile', 'sent', 'back'];
  if (parts.indexOf('story') >= 0) await story(); if (parts.indexOf('back') >= 0) await back(); if (parts.indexOf('sent') >= 0) await sent(); if (parts.indexOf('dark') >= 0) await dark(); if (parts.indexOf('hostile') >= 0) await hostile();
  fs.rmSync(dir, { recursive: true, force: true }); console.log('carry on elsewhere: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exit(1); });
