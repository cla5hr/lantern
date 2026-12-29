'use strict';
// A visit from the outside: the page as it is built, in a stand-in browser (page_host.js) that notes what the page reaches for.
// First with a ROM that tries every port in every way (hostile.tlw), then with the real system: somebody opens a link,
// keeps the file, and finds it in his own Lantern. Then an invitation to another Lantern in the address ("#m=…", host/wire.js).
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), L = require('../../host/link.js'), K = require('../os/kernel_host.js'), C = require('../../toolchain/compile.js'), mount = require('../os/fs_format.js').mount;
var W = require('../../host/wire.js'), F = require('./fake_rtc.js');
var good = 0, bad = 0, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-visit-'));
function check(what, ok, more) { if (ok) good++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); } }
function build(img, extra) { var f = path.join(dir, 'page.html'), t; P.page(img, f, extra); t = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); return t; }
function rom() {
  var k = C.compile('tests/host/hostile.tlw', { entry: 'hostile_start' }), r = C.relocate(k, 0x11000, 0x810000);
  return { kernel: { bin: Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]), codeBytes: r.code.byteLength, bss: k.bss, entry: k.entry }, system: Buffer.alloc(512) };
}
function packed(name, data) { // as lib/link.tlw does it
  var n = Buffer.from(name), raw = Buffer.concat([Buffer.from([n.length]), n, Buffer.from(data)]), z = require('zlib').deflateRawSync(raw), b = Buffer.alloc(10 + z.length);
  b.writeUIntLE(z.length, 4, 3); b.writeUIntLE(raw.length, 7, 3); z.copy(b, 10); b.writeUInt32LE(L.crc32(b, 4), 0); return '#p=1' + L.encode(b);
}
function files(b) { var n = 0, k, d; for (k in b.disk) n = Math.max(n, +k + 1); d = Buffer.alloc(Math.max(n, 1024) * 65536); for (k in b.disk) Buffer.from(b.disk[k]).copy(d, k * 65536); return mount(d, 16384).files; }
var SITE = 'https://somebody.example.org/lantern/', TEXT = 'import "lib/ui.tlw";\nfn main(args: []str) -> i32 { return 0; }\n', LINK = packed('party.tlw', TEXT);

async function hostile() {
  var b = new H.Browser(build(rom(), { relay: 'ws://127.0.0.1:8930/key', outside: [{ url: 'https://a.example.org/', name: 'A' }] })), t, i, before, s, kept;
  b.RTC = new F.Air().cfg('chrome').RTC; b.local = { 'guest book': 'mine' }; b.disk = { 0: new Uint8Array([1, 2, 3]) };
  before = JSON.stringify([b.local, b.disk]);
  t = b.open(SITE + LINK);
  check('hostile: the strip is there', /You are visiting: somebody sent you “party\.tlw”/.test(t.text()), t.text());
  check('hostile: it tried everything', await H.until(function () { return t.log.indexOf('tried everything') >= 0; }, 25000), t.log.slice(-5));
  ['files can be given out', 'files can be asked for', 'there are pages around', 'full screen is offered', 'there is a wire to other Lanterns'].forEach(function (l) { check('hostile: not: ' + l, t.log.indexOf(l) < 0); });
  check('hostile: nothing was reached', t.touched.length === 0, t.touched.slice(0, 10));
  check('hostile: a line without an end does not grow for ever', t.log.indexOf(Array(65537).join('x')) >= 0 && t.log.every(function (l) { return l.length <= 65536; }));
  check('hostile: nothing of the visitor changed', JSON.stringify([b.local, b.disk]) === before && !t.gone);
  check('hostile: the question is shown, not answered', await H.until(function () { return /^Keep “party\.tlw”\?/.test(t.text()); }, 3000), t.text());
  await H.wait(600);
  t.fire(t.button(/^Keep/), 'click', { isTrusted: false }); await H.wait(900);
  check('hostile: a click made by a script keeps nothing', t.touched.length === 0 && !t.gone, t.touched);
  t.fire(t.button(/^Not now/), 'click');
  check('hostile: not now', /^You are visiting/.test(t.text()), t.text());
  // when they ask again, a click comes in the very moment in which the buttons move, however busy this computer is
  var bar = t.el('visit'), early = false; Object.defineProperty(bar, 'title', { set: function () { if (bar.asking && !early) { early = true; t.fire(t.button(/^Keep/), 'click'); } } });
  await H.wait(1200); check('hostile: and quiet for a while', /^You are visiting/.test(t.text()), t.text());
  check('hostile: the strip stays', !!t.el('visit') && t.doc.body.children[0] === t.el('visit') && t.el('screen').height <= 764, t.el('screen').height);
  // after a real click the clipboard may be written, like on any page; nothing else opens up
  t.fire(t.el('screen'), 'mousedown', { clientX: 100, clientY: 300 }); await H.wait(300);
  s = t.touched.filter(function (x) { return !/^clipboard /.test(x); }); check('hostile: a click opens nothing but the clipboard', s.length === 0 && t.touched.length > 0, s);
  await H.wait(3300); i = t.touched.length; await H.wait(500); check('hostile: and that only for a moment', t.touched.length === i);
  await H.until(function () { return early; }, 6000); check('hostile: a click just when the buttons move does not count', early && !t.gone && t.button(/^Keep/));
  await H.wait(600); t.fire(t.button(/^Keep/), 'click'); await H.until(function () { return t.gone; }, 4000);
  kept = Object.keys(t.session);
  check('hostile: keeping hands over the link itself, once', kept.length === 1 && t.session[kept[0]] === LINK, t.session);
  check('hostile: and leaves the visit', t.gone === SITE, t.gone);
  check('hostile: still nothing of the visitor changed', JSON.stringify([b.local, b.disk]) === before);
  t.close(); b.persist = true; t = b.open(SITE + '?app' + LINK); check('hostile: a link that says it is the app asks the browser for nothing either', t.touched.length === 0, t.touched); t.close(); t = b.open(SITE + '?app'); check('hostile: one\'s own does', t.touched.indexOf('persist') >= 0, t.touched); t.close();
}

// The internet inside the page: whoever asks for a large page a hundred times in one breath gets the next one when he has taken the one before.
function greedy() {
  var made = 0, big = Array(2000001).join('.'), net = require('../../host/net.js').create({ page: function () { made++; return big; } }), c = net.open('lantern.example', 80, 0), q = Buffer.from(Array(101).join('GET /computer.html HTTP/1.1\r\nHost: lantern.example\r\n\r\n')), n = 0, b;
  c.send(new Uint8Array(q)); check('greedy: one answer at a time', made === 1 && c.waiting() < 3000000, [made, c.waiting()]);
  while ((b = c.recv(65536)).length) n += b.length; check('greedy: and all of them in the end', made === 100 && n > 200000000 && c.waiting() === 0, [made, n]);
}

var DESK = ['desktop', 'visit', 'welcome', 'notice'];
var page = null;
function desk() { // the page with the real system in it
  var programs = {}, share = {}; if (page) return page; DESK.forEach(function (a) { programs['apps/' + a + '.lx'] = 'apps/' + a + '.tlw'; });
  (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else share[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(__dirname, '../../share'), 'share/');
  return page = build(K.image(programs, share), {});
}
async function story() {
  var b, own, t, again, n, f;
  b = new H.Browser(desk());
  function ready(t) { return H.until(function () { return t.win.lantern && t.win.lantern.machine && t.win.lantern.machine.on && t.win.lantern.machine.fb; }, 20000); }
  function there(name) { return H.until(function () { try { return files(b)['/home/Downloads/' + name] !== undefined; } catch (e) { return false; } }, 12000); }

  // Nobody has a Lantern here yet: a visit, keep, and the page becomes his own
  t = b.open(SITE + LINK); await ready(t); await H.wait(800);
  check('story: a visit touches nothing', t.touched.length === 0 && Object.keys(b.disk).length === 0, t.touched);
  t.fire(t.button(/^Keep/), 'click'); await H.until(function () { return t.gone; }, 4000);
  check('story: the address is that of one\'s own Lantern', t.gone === SITE, t.gone);
  own = t.reloaded(); await ready(own);
  check('story: no strip there', own.el('visit') === null);
  check('story: the file is in Downloads', await there('party.tlw')); f = files(b);
  check('story: whole', String(f['/home/Downloads/party.tlw']) === TEXT);
  check('story: only once', Object.keys(own.session).length === 0, own.session);

  // His Lantern stays open, and he opens another link in a second tab: it goes over there
  t = b.open(SITE + packed('../../.settings', 'x=1\n')); await ready(t); await H.wait(700);
  check('names: cleaned', /“_.._.settings”|“_\.\._\.settings”|“\w+[^\/]*settings”/.test(t.text()) && t.text().indexOf('/') < 0, t.text());
  t.fire(t.button(/^Keep/), 'click');
  check('second tab: says where it is', await H.until(function () { return /is in your own Lantern now, in the other tab/.test(t.text()); }, 3000), t.text());
  check('second tab: the visit goes on', !t.gone && t.button(/^Keep/) === null);
  check('second tab: arrived', await there(L.cleanName('../../.settings')), Object.keys(files(b)));
  check('second tab: his settings are his', !/x=1/.test(String(files(b)['/home/.settings'] || '')));
  t.close();

  // The same name again: nothing is overwritten
  await H.wait(1100); t = b.open(SITE + packed('party.tlw', 'another one')); await ready(t); await H.wait(700); t.fire(t.button(/^Keep/), 'click');
  check('same name: arrived beside it', await H.until(function () { f = files(b); return Object.keys(f).filter(function (p) { return /^\/home\/Downloads\/party.*tlw$/.test(p); }).length === 2; }, 12000), Object.keys(f));
  check('same name: the first one is as it was', String(files(b)['/home/Downloads/party.tlw']) === TEXT);
  t.close();

  // Another link in the tab of one's own Lantern
  own.loc.hash = LINK; own.fire(own.win, 'hashchange'); check('address changed: the page starts again as a visit', !!own.gone);
  own.gone = null; own.loc.hash = '#elsewhere'; own.fire(own.win, 'hashchange'); check('address changed to anything else: nothing', !own.gone);
  own.close();

  // Links that did not arrive whole
  for (n of [LINK.slice(0, 60), '#p=', '#p=2abc', LINK.slice(0, 40) + (LINK.charAt(40) === 'A' ? 'B' : 'A') + LINK.slice(41), '#p=1!!!!']) {
    t = b.open(SITE + n); await ready(t); check('broken link: ' + n.slice(0, 12), /did not arrive whole/.test(t.text()) && t.button(/^Keep/) === null && t.touched.length === 0, t.text());
    t.fire(t.button(/own Lantern/), 'click'); check('broken link: there is a way out', t.gone === SITE); t.close();
  }
  // A browser that keeps nothing says so
  b.without = { session: true, channels: true }; t = b.open(SITE + LINK); await ready(t); await H.wait(600); t.fire(t.button(/^Keep/), 'click'); await H.wait(100);
  check('nowhere to keep it: says so', /can’t be kept/.test(t.text()) && !t.gone, t.text()); t.close();
}
// An invitation in the address. The friend at the other end is host/wire.js itself; the way between them is made up (fake_rtc.js).
async function meeting() {
  var air = new F.Air({ latency: 10 }), going = true, b = new H.Browser(desk()), a = W.create(air.cfg('firefox')), own, t, w, link, code;
  (async function () { while (going) { await air.pass(20); await H.wait(15); } })();
  function reached(t) { return t.touched.filter(function (x) { return x === 'RTCPeerConnection'; }).length; }
  function wire(t) { return t.win.lantern.machine.o.wire; }
  function ready(t) { return H.until(function () { return t.win.lantern && t.win.lantern.machine && t.win.lantern.machine.on; }, 20000); }
  b.RTC = air.cfg('chrome').RTC; a.act(1); await H.until(function () { return a.state() === W.IS.INVITED; }, 5000); link = a.text(); check('invited: there is a link', /#m=1/.test(link), link);
  // Nobody has a Lantern open: this one starts, and asks
  t = b.open(SITE + link.slice(link.indexOf('#'))); check('invited: the address is clean at once', t.loc.href === SITE, t.loc.href); await ready(t); w = wire(t);
  check('invited: it waits for a yes', w.state() === W.IS.IDLE && (w.flags() & 8) !== 0, [w.state(), w.flags()]); check('invited: nothing has begun', reached(t) === 0, t.touched); check('invited: no strip, it is his own', t.el('visit') === null);
  w.act(3); await H.until(function () { return w.state() === W.IS.ANSWERED; }, 5000); code = w.text(); check('invited: yes gives a code', /^a=1/.test(code), code); check('invited: one connection', reached(t) === 1);
  a.take(code); check('invited: joined', await H.until(function () { return a.state() === W.IS.CONNECTED && w.state() === W.IS.CONNECTED; }, 5000), [a.state(), w.state()]);
  t.fire(t.win, 'pagehide', {}); check('page closed: the friend hears of it at once', await H.until(function () { return a.state() === W.IS.ENDED && a.why() === W.WHY.LEFT; }, 2000), [a.state(), a.why()]); t.close();
  // One's own Lantern is open in another tab: it goes there
  own = b.open(SITE); await ready(own); await H.wait(300); a = W.create(air.cfg('safari')); a.act(1); await H.until(function () { return a.state() === W.IS.INVITED; }, 5000); link = a.text(); link = link.slice(link.indexOf('#'));
  t = b.open(SITE + link); check('second tab: says where it is', await H.until(function () { return /in your own Lantern now, in the other tab/.test(t.el('note').textContent); }, 3000), t.el('note').textContent);
  check('second tab: nothing starts here', !t.win.lantern && reached(t) === 0); check('second tab: it waits over there', (wire(own).flags() & 8) !== 0 && reached(own) === 0); t.close();
  // In the tab of one's own Lantern
  wire(own).act(4); own.loc.hash = link; own.loc.href = SITE + link; own.fire(own.win, 'hashchange'); check('address changed: it waits, and the page stays', (wire(own).flags() & 8) !== 0 && !own.gone && own.loc.href === SITE, [own.gone, own.loc.href]);
  wire(own).act(4); own.loc.hash = link.slice(0, 40); own.fire(own.win, 'hashchange'); check('not whole: it is told', (wire(own).flags() & 40) === 32 && !own.gone, wire(own).flags()); check('and still nothing has begun', reached(own) === 0); own.close();
  // The answer to one's own invitation in the address: the Android app puts it there when it is shared with it
  own = b.open(SITE + '#a=1nothing'); await ready(own); await H.wait(300); check('an answer nobody asked for: gone from the address, no harm', own.loc.href === SITE && wire(own).state() === W.IS.IDLE, own.loc.href);
  wire(own).act(1); await H.until(function () { return wire(own).state() === W.IS.INVITED; }, 5000); w = W.create(air.cfg('chrome')); w.take(wire(own).text()); w.act(3); await H.until(function () { return w.state() === W.IS.ANSWERED; }, 5000);
  own.loc.hash = '#' + w.text(); own.loc.href = SITE + own.loc.hash; own.fire(own.win, 'hashchange'); check('the answer in the address: joined', await H.until(function () { return w.state() === W.IS.CONNECTED && wire(own).state() === W.IS.CONNECTED; }, 5000) && own.loc.href === SITE && !own.gone, [w.state(), wire(own).state()]); own.close();
  // In a visit there is no wire, and an invitation leads out of it
  t = b.open(SITE + LINK); await ready(t); check('visit: no wire', !wire(t)); t.loc.hash = link; t.fire(t.win, 'hashchange'); check('visit: an invitation starts the page anew', !!t.gone); t.close();
  // A browser that can't do it still starts
  b.RTC = null; t = b.open(SITE + link); await ready(t); check('no WebRTC: it starts and can say why', wire(t).state() === W.IS.ABSENT && (wire(t).flags() & 32) !== 0, [wire(t).state(), wire(t).flags()]); t.close(); going = false;
}
(async function () {
  try { greedy(); await hostile(); await meeting(); await story(); } catch (e) { bad++; console.log('FAIL ' + (e && e.stack || e)); }
  try { fs.rmdirSync(dir); } catch (e) { }
  console.log('visits: ' + good + ' of ' + (good + bad) + ' checks passed');
  process.exit(bad ? 1 : 0);
})();
