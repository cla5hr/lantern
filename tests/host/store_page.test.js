'use strict';
// The Store on the page as it is built, in a stand-in browser: on the web site it asks for its list and for packages, beside the page and only when it is used; from a file it asks for nothing.
// Then a package from somebody else in a machine of its own: one's own rests and is not touched, "Keep it" is asked by the page, and everything goes on where it stood.   [-v]
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), K = require('../os/kernel_host.js'), X = require('../os/store_host.js'), F = require('../../host/freeze.js'), mount = require('../os/fs_format.js').mount;
var verbose = process.argv.indexOf('-v') >= 0, shots = process.argv.indexOf('--shots') >= 0 ? process.argv[process.argv.indexOf('--shots') + 1] : null, good = 0, bad = 0, SITE = 'https://somebody.example.org/lantern/', page, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-shop-'));
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 600))); }
(function () { var p = {}, share = Object.assign({}, X.libs), f = path.join(dir, 'page.html'); ['desktop', 'editor', 'files', 'visit'].forEach(function (a) { p['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; }); p['apps/store.lx'] = 'apps/store/main.tlw'; p['bin/tlw.lx'] = 'bin/tlw.tlw';
  (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else share[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(__dirname, '../../share'), 'share/');
  P.page(K.image(p, share), f, {}); page = fs.readFileSync(f, 'utf8'); fs.rmSync(dir, { recursive: true }); })();
function m(t) { return t.win.lantern.machine; }
function ready(t) { return H.until(function () { return t.win.lantern && m(t) && m(t).on && m(t).fb && m(t).cpu.waiting; }, 20000); }
function rest(t, ms) { return H.wait(ms || 150).then(function () { return H.until(function () { return m(t) && m(t).cpu.waiting && !m(t).input.length; }, 10000); }); }
async function key(t, k, mods) { m(t).send(1, k, 0, mods | 0); m(t).send(2, k, 0, mods | 0); t.win.lantern.wake(); await rest(t); }
async function type(t, s) { for (var c of s) { var k = c.toLowerCase().codePointAt(0); m(t).send(1, k, c.codePointAt(0), 0); m(t).send(2, k, 0, 0); } t.win.lantern.wake(); await rest(t); }
async function click(t, x, y, real) { if (real !== false) t.fire(t.win, 'mousedown', {}); m(t).send(3, x, y, 0); m(t).send(4, x, y, 0); m(t).send(5, x, y, 0); t.win.lantern.wake(); await rest(t, 250); }
async function launch(t, name) { await key(t, 268); await H.wait(300); await type(t, name); await H.wait(300); await key(t, 13); await rest(t, 900); }
function shot(t, n) { if (shots) { var a = m(t).fb - 65536; fs.writeFileSync(path.join(shots, 'page-' + n + '.png'), require('../../host/png.js').png(m(t).cpu.U8.subarray(a, a + m(t).width * m(t).height * 4), m(t).width, m(t).height)); } }
function files(d) { var n = 0, k, all; for (k in d) n = Math.max(n, +k + 1); all = Buffer.alloc(Math.max(n, 1024) * 65536); for (k in d) if (d[k]) Buffer.from(d[k]).copy(all, k * 65536); return mount(all, 16384).files; }
function mine(b) { return files(b.disk); }
function here(t) { var o = {}; t.win.lantern.store.chunks.forEach(function (c, i) { if (c) o[i] = c; }); return files(o); }
function fetched(t) { return t.touched.filter(function (x) { return /^(fetch|WebSocket|XML)/.test(x); }); }
function all(e, f, out) { out = out || []; if (f(e)) out.push(e); e.children.forEach(function (c) { all(c, f, out); }); return out; }
function card(t) { var c = t.el('carry'); return c ? all(c, function (e) { return e.textContent; }).map(function (e) { return e.textContent; }).join(' | ') : ''; }
async function press(t, re, real) { var c = t.el('carry') || t.el('visit'), b = c && all(c, function (e) { return e.tagName === 'button' && re.test(e.textContent); })[0]; if (!b) { check('there is a button ' + re, false, card(t)); return; } await H.wait(400); t.fire(b, 'click', { isTrusted: real !== false }); await H.wait(50); }
async function drop(t, name, bytes) { m(t).give(Buffer.from(name), new Uint8Array(bytes), 500, 300); t.win.lantern.wake(); await rest(t, 600); }
var CX, CY; function corner(t) { CX = (m(t).width - 780) >> 1; CY = 0; var a = (m(t).fb - 65536) >> 2, w = m(t).width, y, x = CX + 100; for (y = 0; y < 300; y++) if ((m(t).cpu.M32[a + y * w + x] & 0xFFFFFF) === 0xEFF7FB) { CY = y; break; } }

(async function () {
  var b = new H.Browser(page), t, n, before, gift = X.pack('gift', 'A gift', 7, 'Games', '', X.png(1)), f;
  // ---- the web site ----
  b.site = true; X.put(X.one); b.fetch = function (a, o) { check('from its own address only', a.indexOf('store/') === 0 && o.mode === 'same-origin' && o.credentials === 'omit', [a, o]); return Promise.resolve(X.shelf[a] ? new Response(X.shelf[a]) : new Response('', { status: 404 })); };
  t = b.open(SITE); await ready(t); await rest(t, 1500); check('the page asks for nothing by itself', fetched(t).length === 0, fetched(t)); await launch(t, 'store'); await rest(t, 600); shot(t, 'list'); corner(t); check('the list when the Store is opened', fetched(t).join() === 'fetch store/list', fetched(t));
  await click(t, CX + 199, CY + 29 + 415); check('its package comes and is set up', await H.until(function () { return here(t)['/home/.programs/ants/ants.lx']; }, 8000), fetched(t)); check('nothing else was asked for', fetched(t).join() === 'fetch store/list,fetch store/ants-1.pack', fetched(t)); shot(t, 'got'); t.close();

  // ---- a file on a disk: no way out; a package that was brought along ----
  b = new H.Browser(page); b.fetch = function () { throw new Error('nobody asked for that'); }; t = b.open('file:///home/lantern.html'); await ready(t); await rest(t, 1500); await launch(t, 'editor'); await type(t, 'half a sentence'); await launch(t, 'store'); corner(t); await rest(t, 300); shot(t, 'nowhere');
  await drop(t, 'gift.pack', gift); shot(t, 'gift'); check('without a way nothing is asked for', fetched(t).length === 0, fetched(t)); await H.wait(600); before = JSON.stringify(Object.keys(mine(b)).sort()); n = b.commits;
  H.wait(0); m(t).send(4, CX + 80, CY + 29 + 134, 0);      // a program can press buttons by itself, but not make a real click
  m(t).send(5, CX + 80, CY + 29 + 134, 0); t.win.lantern.wake(); await rest(t, 500); check('without a real press nothing is tried', t.el('visit') === null);
  await click(t, CX + 80, CY + 29 + 134); check('tried in a machine of its own', await H.until(function () { return t.el('visit') && m(t) && m(t).on && m(t).fb; }, 15000)); await rest(t, 1500); shot(t, 'visit');
  check('the page says so above it', /^You are trying “gift” in an empty Lantern/.test(t.text()), t.text()); check('its disk is empty but for the package', here(t)['/home/Desktop/gift.pack'] && !Object.keys(here(t)).some(function (p) { return /Downloads|\.programs/.test(p); }), Object.keys(here(t)).filter(function (p) { return !/^\/home\/[A-Z]/.test(p); }));
  check('it has no way out', [0xD0, 0xD1, 0xD2, 0xD3, 0x89, 0x8A, 0xB0].every(function (p) { return m(t).portIn(p) === 0; }) && !(m(t).portIn(0xC0) & 1)); corner(t); await click(t, CX + 70, CY + 29 + 134); check('it runs there', await H.until(function () { return here(t)['/home/.kept/gift/a.txt']; }, 10000), Object.keys(here(t))); shot(t, 'visit-runs');
  check('one\'s own disk is not touched', b.commits === n && JSON.stringify(Object.keys(mine(b)).sort()) === before, [n, b.commits]);
  await press(t, /^Back/); check('back', await H.until(function () { return t.el('visit') === null && m(t) && m(t).on && m(t).fb; }, 15000)); await rest(t, 800); shot(t, 'back'); check('nothing of it stays', !Object.keys(here(t)).some(function (p) { return /\.programs\/|\.kept\/gift/.test(p); }), Object.keys(here(t)));

  // ---- once more, and kept; the machine of the visit asks for that itself, and an answer of "no" counts ----
  corner(t); await click(t, CX + 80, CY + 29 + 134); await H.until(function () { return t.el('visit') && m(t) && m(t).on && m(t).fb; }, 15000); await rest(t, 1500); m(t).portOut(0xA3, 1); await H.wait(100); check('the page asks, in its own words', /^Keep “gift”\?/.test(card(t)) && /read and change all your files/.test(card(t)), card(t));
  await press(t, /^Not now/); m(t).portOut(0xA3, 1); await H.wait(50); await press(t, /^Not now/); m(t).portOut(0xA3, 1); await H.wait(50); check('two times no is an answer', t.el('carry') === null);
  await press(t, /^Keep/, false); check('a click that no hand made counts for nothing', t.el('carry') === null); await press(t, /^Keep/); await press(t, /^Keep it/); check('kept', await H.until(function () { return t.el('visit') === null && m(t) && m(t).on && here(t)['/home/.programs/gift/gift.lx']; }, 20000), Object.keys(here(t))); await rest(t, 600); shot(t, 'kept');
  check('marked as from a friend, and not started', /^friend 7 /.test(String(here(t)['/home/.programs/gift/got.txt'])) && !here(t)['/home/.kept/gift/a.txt']); check('nothing was asked for all the while', fetched(t).length === 0, fetched(t));

  // ---- a frozen computer arrives in the middle of such a visit: then the visit is over, and one's own still comes back ----
  f = F.pack && await new Promise(function (y) { var s = m(t).freeze(), K = t.win.lantern.system || null; F.pack(s, { system: true, tell: function () { } }, function (parts) { y(parts && Buffer.concat(parts.map(function (p) { return Buffer.from(p); }))); }); });
  corner(t); await drop(t, 'gift.pack', X.pack('gift', 'A gift', 8, 'Games')); await click(t, CX + 80, CY + 29 + 134); await H.until(function () { return t.el('visit') && m(t) && m(t).on && m(t).fb; }, 15000); await rest(t, 1000);
  if (f) { t.win.lantern.carry.open(new Uint8Array(f), null); await H.until(function () { return /Go on with it/.test(card(t)); }, 10000); await press(t, /^Go on with it/); await H.until(function () { return t.el('visit') && !/trying/.test(t.text()) && m(t) && m(t).on; }, 15000); check('it goes on with a strip of its own', /visit/i.test(t.text()) && !/trying/.test(t.text()), t.text()); await rest(t, 500); await press(t, /^Back/); if (t.el('carry')) await press(t, /^Go back/); }
  else await press(t, /^Back/);
  check('one\'s own is back', await H.until(function () { return t.el('visit') === null && m(t) && m(t).on && m(t).fb; }, 15000)); await rest(t, 500); check('with the version that it had', /^friend 7 /.test(String(here(t)['/home/.programs/gift/got.txt']))); shot(t, 'end'); check('nothing was thrown', !t.log.some(function (l) { return /threw|crash/.test(l); }), t.log.slice(-5)); t.close();
  console.log('store_page: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
})();
