'use strict';
// The Android app's lines to the internet: its rules for addresses, held against the same list as those of the relay, and then everything a line can go
// through. The whole way is there: host/net.js and host/app.js in the page, the channel, the program of the app in the stand-in for Android (android.js),
// and small servers on 127.0.0.1 that play the internet. Nothing leaves this computer, and the app under test is the real one: it is not told about it.
//   node tests/host/phone_lines.test.js [-v] [--seed N]
var fs = require('fs'), net = require('net'), tls = require('tls'), crypto = require('crypto'), path = require('path'), A = require('../../tools/apk.js'), DEX = require('../../tools/dex.js'), D = require('./dex_check.js'), PH = require('./android.js'), NET = require('../../host/net.js'), ADR = require('../../relay/addresses.js'), R = require('../../relay/relay.js'), L = require('../web/address_list.js'), certificate = require('../web/certificate.js').certificate;
var args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, SEED = args.indexOf('--seed') >= 0 ? +args[args.indexOf('--seed') + 1] : crypto.randomInt(1e9), good = 0, bad = 0, wait = PH.wait, until = PH.until, Phone = PH.Phone;
function check(what, ok, more) { if (ok) good++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + (typeof more === 'string' ? more : JSON.stringify(more, function (k, v) { return typeof v === 'bigint' ? String(v) : v; })).slice(0, 700))); } if (ok && verbose) console.log('ok   ' + String(Date.now() - t0).padStart(6) + ' ' + what); }
var PROGRAM = A.program(), dex = D.read(DEX.assemble(PROGRAM)), P = 'Lio/github/cla5hr/lantern/', S = 'Ljava/lang/String;';

// ---- addresses ----------------------------------------------------------------------------------------------------------------
function addresses() {
  var p = new Phone(dex, 35, {}), i, a, x, y, t, g, k, list, wrong = [];
  function call(s, v) { return p.m.run(p.m.method(P + 'Addresses;', s), v); }
  function refuse(text) { var b = call('parse(' + S + ')[B', [text]); return call('refuse([B)' + S, [b]); }
  function own(text, nets) { p.cards = nets; return call('own([B)' + S, [p.bytes(text)]); }
  function same(what, text) { x = refuse(text); y = ADR.refuse(text); if (x !== y) wrong.push([what, text, x, y]); }
  L.PUBLIC.forEach(function (a) { check('public ' + a, refuse(a) === null, refuse(a)); });
  L.REFUSED.forEach(function (a) { check('refused ' + a, refuse(a) !== null && refuse(a) === ADR.refuse(a), refuse(a)); });
  L.MALFORMED.filter(function (a) { return typeof a === 'string'; }).forEach(function (a) { check('malformed ' + JSON.stringify(a), refuse(a) === 'not an address', refuse(a)); });
  L.borders().forEach(function (a) { same('border', a); if ((x !== null) !== L.block.check(a)) wrong.push(['Node', a]); });
  for (i = 0; i < 1500; i++) same('random', L.dot(crypto.randomInt(4294967296)));
  for (i = 0; i < 1500; i++) { // IPv6 in every spelling, whole and damaged, near the borders of what is set aside
    g = []; for (k = 0; k < 8; k++) g.push(crypto.randomInt(3) ? crypto.randomInt(65536) : 0); list = [0, 0x64, 0x100, 0x2001, 0x2002, 0x2620, 0x3fff, 0x2607, 0xfc00, 0xfdff, 0xfe80, 0xfebf, 0xfec0, 0xff02, 0x1fff, 0x2000, 0x4000]; if (i & 1) g[0] = list[crypto.randomInt(list.length)]; if (i % 5 === 0) g[1] = [0, 0x1ff, 0x200, 0xdb8, 0x4f, 0xff9b, 0xfff, 0x1000][crypto.randomInt(8)]; if (i % 3 === 0) { g[4] = 0; g[5] = i % 9 ? 0 : 0xffff; g[6] = [0x0a00, 0xc0a8, 0xac10, 0xac20, 0x7f00, 0xa9fe, 0x6440, 0x0808][crypto.randomInt(8)]; } if (i % 11 === 0) g[2] = 0x8000;
    t = g.map(function (x) { return x.toString(16); }).join(':'); if (i % 4 === 1) t = t.replace(/(^|:)0(:0)+(:|$)/, '::'); if (i % 4 === 2) t = t.toUpperCase(); if (i % 7 === 0) t = t.replace(/:[^:]+:[^:]+$/, ':' + (g[6] >> 8) + '.' + (g[6] & 255) + '.' + (g[7] >> 8) + '.' + (g[7] & 255));
    same('IPv6', t); a = t.split(''); a[crypto.randomInt(a.length)] = ':.0fg%'[crypto.randomInt(6)]; same('damaged', a.join('')); if ((call('parse(' + S + ')[B', [a.join('')]) !== null) !== (a.indexOf('%') < 0 && !!net.isIP(a.join('')))) wrong.push(['what is one', a.join('')]);
  }
  check('the same as the relay, on 4500 more', !wrong.length, wrong.slice(0, 5));
  L.HOME.forEach(function (a) { check('own network ' + a, own(a, L.NETS) === 'home network'); }); L.NOT_HOME.forEach(function (a) { check('not the own network ' + a, own(a, L.NETS) === null); });
  check('holes in the list of networks', own('8.20.29.1', { a: [null, L.NETS.b[0]] }) === 'home network' && own('1.1.1.1', { a: [null] }) === null);
  // names: what the relay finds wrong, the app finds wrong
  ['example.com', 'xn--bcher-kva.example', 'a.b.c.d.e', 'a_b.example', '_x.y', '8.8.8.8', '2606:4700::1', '127.0.0.1', 'a', 'localhost', 'router', '1.2', '127.1', '2130706433', 'a..b', '.a.b', 'a.b.', 'a b.c', 'a/b.c', 'a.b:80', 'a.b\n', 'x@a.b', '', '-a.b', 'a.-b', 'a-.b', 'b\u00fccher.example', new Array(64).join('a') + '.b', new Array(65).join('a') + '.b', new Array(300).join('a.') + 'b', new Array(64).join('abc.') + 'd', new Array(64).join('abc.') + 'de', '[::1]', '%31.2.3.4', 'a.b#c', 'a.b\0'].forEach(function (n) { x = call('wrong(' + S + ')' + S, [n]); check('name ' + JSON.stringify(n.slice(0, 40)), (x === null) === (R.badName(n) === null), [x, R.badName(n)]); });
}

// ---- the servers that play the internet --------------------------------------------------------------------------------------------
var WEB = '93.184.216.34', SIX = '2606:4700::1111', servers = {}, certs = { good: certificate('safe.test'), old: certificate('safe.test', -9, -2), early: certificate('safe.test', 2, 9), stranger: certificate('safe.test') }, seen = [];
function serve(name, options, talk) { return new Promise(function (done) { var s = options ? tls.createServer(options, talk) : net.createServer({ allowHalfOpen: false }, talk); s.all = new Set(); s.on('connection', function (c) { s.all.add(c); c.on('error', function () { }); c.on('close', function () { s.all.delete(c); }); }); s.on('tlsClientError', function () { }); s.listen(0, '127.0.0.1', function () { servers[name] = s; s.port = s.address().port; done(); }); }); }
function echo(c) { c.on('error', function () { }); c.on('data', function (d) { seen.push(d.length); c.write(d); }); }
async function begin() {
  await serve('echo', null, echo); await serve('silent', null, function (c) { c.resume(); }); await serve('deaf', null, function (c) { c.pause(); });
  await serve('big', null, function (c) { c.on('error', function () { }); c.on('data', function (d) { c.write(Buffer.alloc(+String(d), 7)); }); }); await serve('bye', null, function (c) { c.on('error', function () { }); c.end('the end'); }); await serve('cut', null, function (c) { c.write('half'); setTimeout(function () { c.resetAndDestroy(); }, 30); });
  for (var k of ['good', 'old', 'early', 'stranger']) await serve('tls ' + k, { cert: certs[k].cert, key: certs[k].key }, echo);
  await serve('tls big', { cert: certs.good.cert, key: certs.good.key }, function (c) { c.on('error', function () { }); c.on('data', function (d) { c.write(crypto.createHash('sha512').update(d).digest()); c.write(Buffer.alloc(3000000, 9)); }); });
  await serve('tls 1.1', { cert: certs.good.cert, key: certs.good.key, maxVersion: 'TLSv1.1', minVersion: 'TLSv1', ciphers: 'DEFAULT@SECLEVEL=0' }, echo);
}
// A phone with our page in it, and the page's network card on top: -> {p, a, n}
function phone(o) {
  o = o || {}; var p = new Phone(o.dex || dex, o.sdk || 35, { 'index.html': Buffer.from('x') }, o.seed === undefined ? SEED : o.seed), a = PH.page(), q = { p: p, a: a };
  p.start(); p.load(a.ear); p.trust = [certs.good.cert, certs.old.cert, certs.early.cert]; q.n = NET.create({ relay: { line: a.line } });
  p.names = { 'echo.test': [WEB], 'safe.test': [WEB] }; p.routes[WEB + ':80'] = servers.echo.port; p.routes[WEB + ':443'] = servers['tls good'].port; all.push(p); return q;
}
var all = [];
function line(q, host, port, flags) { var c = q.n.open(host, port, flags || 0, function () { c && c.news++; }); c.news = 0; c.got = []; return c; }
function drain(c) { for (var b; (b = c.recv(65536)).length;) c.got.push(Buffer.from(b)); return Buffer.concat(c.got); }
function text(c) { return drain(c).toString(); }
async function opened(c) { await until(function () { return c.status() !== 1; }); return c.status(); }
async function why(q, host, port, flags) { var c = line(q, host, port, flags); await opened(c); var r = c.status() + ' ' + text(c); if (c.status() === 2) c.close(); return r; }
async function gone(q) { return await until(function () { return !q.p.main.f.threads && !q.p.threads.length && !q.p.socks.size; }); }

async function lines() {
  var q = phone(), p = q.p, c, d, i, t, b, big, l, r, x;
  check('nothing is asked before somebody goes somewhere', !p.lookups.length && !p.calls.length && !p.started && p.sent.length === 1);
  // there and back
  c = line(q, 'echo.test', 80); check('connecting', c.status() === 1 && c.send(Buffer.from('x')) === 0); check('open', await opened(c) === 2 && p.calls.join() === WEB + ':80' && p.lookups.join() === 'echo.test', [p.calls, p.crashed]);
  b = Buffer.alloc(256); for (i = 0; i < 256; i++) b[i] = i; check('sent', c.send(new Uint8Array(b)) === 256); await until(function () { return drain(c).length >= 256; }); check('all 256 kinds of bytes, there and back', drain(c).equals(b)); check('and the page hears of it', c.news > 1); c.close(); check('closed', c.status() === 0 && await gone(q), [p.main.f.threads, p.threads.length, p.socks.size]);
  for (t of [80, 443]) {
    c = line(q, t === 80 ? 'echo.test' : 'safe.test', t, t === 80 ? 0 : 1); check('open ' + t, await opened(c) === 2, text(c)); big = crypto.randomBytes(3000001); i = 0;
    await until(function () { var n; while (i < big.length && (n = c.send(new Uint8Array(big.subarray(i, i + 65536)))) > 0) i += n; return drain(c).length >= big.length; }); check('three megabytes there and back, port ' + t, drain(c).equals(big), [i, drain(c).length]); c.close();
  }
  check('with TLS 1.2 or 1.3, and the name asked for twice', p.shook.protocols.join() === 'TLSv1.2,TLSv1.3' && p.shook.names === 'HTTPS' && p.shook.host === 'safe.test', p.shook); check('all let go', await gone(q));
  x = phone({ sdk: 26 }); check('Android 8: TLS 1.2', (await why(x, 'safe.test', 443, 1)).charAt(0) === '2' && x.p.shook.protocols.join() === 'TLSv1.2', x.p.shook);
  // where it may go
  function at(l) { p.names['x.test'] = l; p.calls = []; p.lookups = []; } var OUT = '. Lantern only connects to public ones.';
  for (t of [['127.0.0.1', 'loopback'], ['192.168.1.1', 'private'], ['10.0.0.138', 'private'], ['172.16.3.4', 'private'], ['100.64.0.1', 'shared by carriers'], ['169.254.169.254', 'link-local'], ['0.0.0.0', 'this network'], ['::1', 'loopback'], ['::ffff:127.0.0.1', 'loopback'], ['::ffff:10.0.0.1', 'private'], ['fd00::1', 'private'], ['fe80::1', 'link-local'], ['64:ff9b::7f00:1', 'translated IPv4'], ['64:ff9b::c0a8:101', 'translated IPv4'], ['2607:7700::a00:1', 'translated IPv4'], ['2002:7f00:1::', 'tunnelled IPv4'], ['ff02::1', 'multicast']]) {
    at([t[0]]); r = await why(q, 'x.test', 80); check('a name for ' + t[0], r === '4 x.test is at a ' + t[1] + ' address' + OUT && !p.calls.length, [r, p.calls]);
    if (t[0].indexOf('::ffff') < 0) { at([]); r = await why(q, t[0], 443, 1); check('the number ' + t[0], r === '4 ' + t[0] + ' is at a ' + t[1] + ' address' + OUT && !p.calls.length && !p.lookups.length, [r, p.calls, p.lookups]); }
  }
  at([]); r = await why(q, '::ffff:127.0.0.1', 80); check('IPv4 in IPv6 as a number', / is at a (mapped IPv4|loopback) address/.test(r) && !p.calls.length, r);
  p.cards = L.NETS; for (t of ['8.20.29.1', '2606:4700:1234:5678::9', '9.9.9.9']) { at([t]); r = await why(q, 'x.test', 80); check('a neighbour with a public address: ' + t, /at a home network address/.test(r) && !p.calls.length, r); }
  p.fail.cards = true; at([WEB]); r = await why(q, 'x.test', 80); check('no connection if the phone does not say which networks it is in', r === '4 x.test cannot be reached.' && !p.calls.length, r); p.fail = {}; p.cards = null; r = await why(q, 'x.test', 80); check('nor if it has none', r.charAt(0) === '4' && !p.calls.length, r); p.cards = { wlan0: [{ address: '192.168.1.23', cidr: '192.168.1.23/24' }] };
  at(['10.9.9.9', SIX, WEB]); p.routes[SIX + ':80'] = servers.echo.port; c = line(q, 'x.test', 80); check('a private one among several is skipped, and the old kind goes first', await opened(c) === 2 && p.calls.join() === WEB + ':80', p.calls); c.close();
  p.routes['8.8.4.4:80'] = 'refused'; at(['8.8.4.4', SIX]); p.routes['2606:4700:0:0:0:0:0:1111:80'] = servers.echo.port; c = line(q, 'x.test', 80); check('the next address when one refuses', await opened(c) === 2 && p.calls.length === 2 && p.calls[0] === '8.8.4.4:80', p.calls); c.close();
  at(['8.8.4.4', '8.8.4.4', '8.8.4.4', '8.8.4.4', WEB]); r = await why(q, 'x.test', 80); check('four tries', r === '4 x.test refused the connection.' && p.calls.length === 4, [r, p.calls]);
  for (t of [22, 25, 8080, 0, -1, 65616, '080', 80.5]) { at([WEB]); r = await why(q, 'x.test', t); check('port ' + t, r === '4 Only the usual web ports are allowed.' && !p.calls.length && !p.lookups.length, r); }
  for (t of ['localhost', 'router', '127.1', '2130706433', 'a b.c', 'x.test:80', '']) { at([WEB]); r = await why(q, t, 80); check('no such name: ' + t, r === '4 That is not the name of a computer on the internet.' && !p.calls.length && !p.lookups.length, r); }
  // when it does not work
  p.routes['8.8.4.4:80'] = 'refused'; p.routes['8.8.4.5:80'] = 'silent'; p.routes['8.8.4.6:80'] = 'away'; p.routes['8.8.4.7:443'] = servers.silent.port;
  r = await why(q, 'nobody.test', 80); check('a name that nobody has', /^4 nobody\.test was not found: there is no computer with this name, or this phone is not online/.test(r), r);
  t = p.cards; p.cards = { lo: [{ address: '127.0.0.1', cidr: '127.0.0.1/8' }, { address: '::1', cidr: '::1/128' }], dummy0: [{ address: 'fe80::9', cidr: 'fe80::9/64' }] }; r = await why(q, 'nobody.test', 80); check('offline', r === '4 This phone is not connected to the internet at the moment.', r); p.cards = t;
  at(['8.8.4.6']); r = await why(q, 'x.test', 80); check('no way there', /^4 x\.test cannot be reached/.test(r), r); at(['8.8.4.99']); r = await why(q, 'x.test', 80); check('no network behind the router', r === '4 x.test cannot be reached from here.', r);
  p.fail.net = true; r = await why(q, 'x.test', 80); check('forbidden in the settings of the phone', /^4 This phone does not let Lantern use the internet/.test(r), r); p.fail = {};
  at(['8.8.4.5']); c = line(q, 'x.test', 80); await p.pass(9000); check('ten seconds for a silent address', c.status() === 1); await p.pass(1500); check('then it says so', await opened(c) === 4 && text(c) === 'x.test does not answer.', text(c));
  at(['8.8.4.5', '8.8.4.5', '8.8.4.5', '8.8.4.5']); c = line(q, 'x.test', 80); await p.pass(29000); check('half a minute for several', c.status() === 1); await p.pass(1500); check('then it says so, too', await opened(c) === 4 && text(c) === 'x.test does not answer.', text(c)); await p.pass(15000);
  p.names['slow.test'] = 'silent'; c = line(q, 'slow.test', 80); await p.pass(30500); check('a name that takes for ever', await opened(c) === 4 && text(c) === 'slow.test does not answer.', text(c)); check('its thread is still counted', p.main.f.threads === 1); p.threads.forEach(function (t) { t.err = new D.Thrown({ type: 'Ljava/net/UnknownHostException;', message: 'x' }); t.ready = true; }); await p.pass(10); check('until it comes back', await gone(q), p.main.f.threads);
  at(['8.8.4.7']); c = line(q, 'x.test', 443, 1); await until(function () { return p.shook.host === 'x.test'; }); await p.pass(10500); check('a server that never answers the handshake', await opened(c) === 4 && text(c) === 'x.test does not answer.', text(c));
  p.fail.threads = true; r = await why(q, 'echo.test', 80); check('no room for a thread', r === '4 This phone has no room for another line.' && p.main.f.threads === 0, r); p.fail = {};
  // certificates
  function vault(k) { p.routes[WEB + ':443'] = servers['tls ' + k].port; }
  vault('good'); r = await why(q, 'safe.test', 443, 1); check('a good certificate', r === '2 ', r); p.names['other.test'] = [WEB]; r = await why(q, 'other.test', 443, 1); check('for another name', r === '4 The certificate of other.test cannot be trusted (it is not made out to this name), so Moth did not connect.', r);
  p.forgetful = true; r = await why(q, 'other.test', 443, 1); check('for another name, on an Android that forgets to look', r === '4 The certificate of other.test cannot be trusted (it is not made out to this name), so Moth did not connect.', r); p.forgetful = false;
  r = await why(q, WEB, 443, 1); check('for a number', /^4 The certificate of 93\.184\.216\.34 cannot be trusted \(it is not made out/.test(r), r); vault('stranger'); r = await why(q, 'safe.test', 443, 1); check('from nobody', /^4 The certificate of safe\.test cannot be trusted \(nobody whom this phone trusts stands for it\)/.test(r), r);
  vault('old'); r = await why(q, 'safe.test', 443, 1); check('from long ago', /\(it has expired\)/.test(r), r); vault('early'); r = await why(q, 'safe.test', 443, 1); check('from the future', /\(it is not valid yet; is the date on this phone right\?\)/.test(r), r);
  vault('1.1'); r = await why(q, 'safe.test', 443, 1); check('TLS 1.1 is not enough', r === '4 safe.test does not manage a secure connection.', r); p.routes[WEB + ':443'] = servers.bye.port; r = await why(q, 'safe.test', 443, 1); check('no TLS at all', r === '4 safe.test does not manage a secure connection.', r); vault('good');
  // ends
  p.routes[WEB + ':80'] = servers.bye.port; c = line(q, 'echo.test', 80); await until(function () { return c.status() === 3; }); check('the server has finished', c.status() === 3 && text(c) === 'the end', [c.status(), text(c)]);
  p.routes[WEB + ':80'] = servers.cut.port; c = line(q, 'echo.test', 80); await until(function () { return c.status() === 3; }); check('the net goes away in the middle: no words among the bytes', c.status() === 3 && text(c) === 'half', [c.status(), text(c)]); check('all let go again', await gone(q), [p.main.f.threads, p.threads.length, p.socks.size]);
  // not faster than the page
  p.routes[WEB + ':80'] = servers.big.port; p.routes[WEB + ':443'] = servers['tls big'].port;
  for (t of [80, 443]) { c = line(q, 'safe.test', t, t === 80 ? 0 : 1); await opened(c); c.send(Buffer.from(t === 80 ? '6000000' : 'x')); x = -1; await until(function () { var was = x; x = c.waiting(); return x > 900000 && x === was; }); await wait(60); check('waits for the page, port ' + t, c.waiting() > 900000 && c.waiting() <= 1048576, c.waiting()); await p.pass(25000); check('even if that takes it 25 seconds, port ' + t, c.status() === 2 && c.waiting() <= 1048576, [c.status(), c.waiting()]); r = t === 80 ? 6000000 : 3000064; await until(function () { return drain(c).length >= r; }); check('and goes on as it takes', drain(c).length === r, drain(c).length); c.close(); }
  p.routes[WEB + ':80'] = servers.big.port; c = line(q, 'echo.test', 80); await opened(c); c.send(Buffer.from('6000000')); await until(function () { return c.waiting() > 900000; }); c.ws.send('+900000000'); c.ws.send('+900000000'); c.ws.send('+900000000'); x = -1; await until(function () { var was = x; x = c.waiting(); return x > 1500000 && x === was; }); await wait(60); check('a page that says it used more than it got: not more than it got', c.waiting() > 1500000 && c.waiting() <= 2097152 && !p.crashed, [c.waiting(), p.crashed]); c.close();
  p.routes[WEB + ':80'] = servers.deaf.port; c = line(q, 'echo.test', 80); await opened(c); b = new Uint8Array(65536); for (i = 0, r = 0; r < 20; i++) { if (c.send(b)) r = 0; else { r++; await wait(5); } } x = c.ws.bufferedAmount; check('a server that takes nothing: the page has to wait', c.send(b) === 0 && x > 1048576 && x < 1200000, x); await p.pass(75000); check('and after a silent minute it is over', c.status() === 3); check('with all its threads', await gone(q), [p.main.f.threads, p.threads.length]);
  // silence
  p.routes[WEB + ':80'] = servers.echo.port; c = line(q, 'echo.test', 80); await opened(c); for (i = 0; i < 5; i++) { await p.pass(40000); c.send(Buffer.from('.')); await until(function () { return drain(c).length > i; }); } check('somebody who says something now and then stays', c.status() === 2 && text(c) === '.....', [c.status(), text(c)]); await p.pass(58000); check('nearly a minute', c.status() === 2); await p.pass(13000); check('a minute', c.status() === 3);
  c = line(q, 'echo.test', 80); await opened(c); p.on(p.main, 'onStop()V'); p.now += 30000n; p.on(p.main, 'onStart()V'); await wait(10); check('a short look at something else', c.status() === 2); p.on(p.main, 'onStop()V'); p.now += 3600000n; p.on(p.main, 'onStart()V'); await until(function () { return c.status() === 3; }); check('the phone slept for an hour: the old line ends at once', c.status() === 3 && p.calls.length > 0); c = line(q, 'echo.test', 80); check('and a new one works', await opened(c) === 2); c.close(); await gone(q);
  // how many
  l = []; for (i = 0; i < 24; i++) l.push(line(q, 'echo.test', 80)); for (c of l) await opened(c); check('24 lines', l.every(function (c) { return c.status() === 2; })); r = await why(q, 'echo.test', 80); check('no 25th', r === '4 Too many lines at once. Try again in a moment.', r); l[3].close(); await wait(10); c = line(q, 'echo.test', 80); check('one for one', await opened(c) === 2); l.push(c); l.forEach(function (c) { c.close(); }); check('all closed', await gone(q));
  x = phone(); p = x.p; p.names['b.test'] = null; for (i = 0; i < 902; i++) { p.on(p.main.f.port.ear, 'onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V', [{}, { text: '#aaop80 router' }]); if (i % 100 === 99) p.now += 100n; } b = p.log.filter(function (l) { return /^app says #aan/.test(l); }).map(function (l) { return /Too many/.test(l); }); check('900 in a minute, then no more', b.length === 902 && b.indexOf(true) === 900 && b[901], b.length + ' ' + b.indexOf(true)); p.now += 59000n; r = await why(x, 'router', 80); check('not after 59 seconds', /Too many/.test(r), r); p.now += 700n; r = await why(x, 'router', 80); check('after a minute they come free one by one', !/Too many/.test(r), r);
  // how much: with smaller numbers in the program, or it would take too long
  function less(a, b) { need(PROGRAM.split(a).length === 2, a); return D.read(DEX.assemble(PROGRAM.replace(a, b))); } function need(ok, w) { if (!ok) throw new Error(w); }
  x = phone({ dex: less('0x8000000 ', '0x100000 ') }); x.p.routes[WEB + ':80'] = servers.big.port; c = line(x, 'echo.test', 80); await opened(c); c.send(Buffer.from('1048576')); await until(function () { return drain(c).length === 1048576; }); check('so much may come', c.status() === 2); c.send(Buffer.from('1')); await until(function () { return c.status() === 3; }); check('and no more', c.status() === 3 && await gone(x));
  x = phone({ dex: less('0x2000000 ', '0x100000 ') }); c = line(x, 'echo.test', 80); await opened(c); for (i = 0; i < 16; i++) while (!c.send(b = new Uint8Array(65536))) await wait(1); await until(function () { return drain(c).length === 1048576; }); check('so much may go', c.status() === 2); c.send(b); await until(function () { return c.status() === 3; }); check('and no more of that', c.status() === 3 && await gone(x));
  // the page goes, in every state a line can be in
  for (t of ['reload', 'end', 'death']) {
    x = phone(); p = x.p; p.names['slow.test'] = 'silent'; p.names['quiet.test'] = ['8.8.4.5']; p.routes['8.8.4.5:80'] = 'silent'; p.names['shake.test'] = ['8.8.4.7']; p.routes['8.8.4.7:443'] = servers.silent.port; p.names['deaf.test'] = ['8.8.4.8']; p.routes['8.8.4.8:80'] = servers.deaf.port; p.names['big.test'] = ['8.8.4.9']; p.routes['8.8.4.9:80'] = servers.big.port;
    l = [line(x, 'slow.test', 80), line(x, 'quiet.test', 80), line(x, 'shake.test', 443, 1), line(x, 'echo.test', 80), line(x, 'safe.test', 443, 1), line(x, 'deaf.test', 80), line(x, 'big.test', 80)]; await opened(l[3]); await opened(l[4]); await opened(l[5]); await opened(l[6]); l[6].send(Buffer.from('5000000')); for (i = 0; i < 60; i++) l[5].send(new Uint8Array(65536)); await until(function () { return l[6].waiting() > 900000 && p.calls.length === 6; }); line(x, 'echo.test', 80);
    i = p.log.length; if (t === 'reload') p.load(PH.page().ear); else if (t === 'end') p.on(p.main, 'onDestroy()V'); else p.on(p.web().client, 'onRenderProcessGone(Landroid/webkit/WebView;Landroid/webkit/RenderProcessGoneDetail;)Z', [p.web(), {}]);
    p.log = []; await until(function () { return p.threads.length === 1; }); await wait(30); check(t + ': all lines end', p.threads.length === 1 && p.threads[0].waits === 'the name slow.test' && !p.socks.size, [p.threads.map(function (t) { return t.waits; }), p.socks.size]); check(t + ': and nobody is told', !p.log.some(function (l) { return /^app says/.test(l); }), p.log); await until(function () { return !servers.big.all.size && !servers.silent.all.size; }); check(t + ': the servers see it', !servers.big.all.size && !servers.silent.all.size);
  }
  // saving a file that fails does not cut the lines, as it once would have
  x = phone(); p = x.p; c = line(x, 'echo.test', 80); await opened(c); p.fail.write = true; x.a.save('x', [Buffer.from('x')]); await until(function () { return p.asked.length; }); p.result(2, -1, { data: p.uri('content://docs/1') }); await until(function () { return p.log.indexOf('app says no') >= 0; }); c.send(Buffer.from('still here')); await until(function () { return text(c).length === 10; }); check('a file that could not be saved does not end the lines', text(c) === 'still here'); c.close();
}

// ---- a page that says anything -----------------------------------------------------------------------------------------------------
async function nonsense() {
  var q = phone(), p = q.p, i, j, t, r = crypto.randomInt, kinds = 'okndce+?', words = ['', 's443 echo.test', 'p80 echo.test', 's80 ', ' ', 'p80', '80 x.y', 'p99999999999 a.b', '-5', '99999999999', '0', '1', 'x', '2147483647', '\u0000', '\ud800\uffff', new Array(5000).join('z'), new Array(3000).join('a.')], port = p.main.f.port.ear;
  function say(t) { p.on(port, 'onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V', [{}, { text: t }]); }
  ['', '#', '##', '###', '####', '#aao', '#aad', '#aa+1', '#aac', '#aa?', '#aas443 echo.test', null].forEach(say);
  for (i = 0; i < 1500; i++) { t = '#' + String.fromCharCode(97 + r(3), r(20) ? 97 : 0x20ac) + kinds[r(kinds.length)] + words[r(words.length)]; if (!r(30)) t = t.slice(0, r(6)); say(t); if (!r(40)) await wait(1); if (i % 300 === 299) p.now += 70000n; }
  check('no nonsense of the page upsets the app', !p.crashed, p.crashed); check('and nothing went anywhere else', p.calls.every(function (c) { return c === WEB + ':80' || c === WEB + ':443'; }), p.calls);
  p.load(PH.page().ear); await p.pass(1000); check('after it: all let go', await gone(q), [p.main.f.threads, p.threads.length, p.socks.size]);
  // too much at once, and before the line is open
  q = phone(); p = q.p; port = p.main.f.port.ear; p.names['slow.test'] = 'silent'; say('#aaop80 slow.test'); say('#aadxyz'); check('bytes before the line is open end it', p.log.indexOf('app says #aae') >= 0, p.log); p.routes[WEB + ':80'] = servers.deaf.port; say('#bbop80 echo.test'); await until(function () { return p.log.indexOf('app says #bbk') >= 0; }); for (i = 0; i < 5; i++) say('#bbd' + new Array(600001).join('x')); check('more than two megabytes that nobody takes end it', p.log.indexOf('app says #bbe') >= 0);
  // a web view that changes letters
  q = phone(); p = q.p; t = p.on; p.on = function (o, s, a) { if (/^onMessage/.test(s) && a[1].text) a[1].text = a[1].text.replace(/\x80/g, '\u20ac'); return t.call(p, o, s, a); }; i = await why(q, 'echo.test', 80); check('a web view that changes bytes is found out', /^4 The web view of this phone changes bytes/.test(i) && !p.calls.length, i); p.on = t; i = await why(q, 'echo.test', 80); check('and asked again the next time', i === '2 ', i);
  // the channel comes later than the first line
  q = { p: new Phone(dex, 35, { 'index.html': Buffer.from('x') }, SEED), a: PH.page() }; p = q.p; p.start(); p.names['echo.test'] = [WEB]; p.routes[WEB + ':80'] = servers.echo.port; all.push(p); q.n = NET.create({ relay: { line: q.a.line } }); i = line(q, 'echo.test', 80); j = line(q, 'echo.test', 80); j.close(); check('a line before there is a channel', i.status() === 1); p.load(q.a.ear); check('goes out as soon as there is one', await opened(i) === 2 && p.calls.length === 1, p.calls);
}

// ---- closed between any two steps -----------------------------------------------------------------------------------------------------
// The user goes away at the very moment when a thread of the line is about to call something of Android, once for each such call. No time goes by
// afterwards: whoever then still waits for something would wait for ever.
async function moments() {
  var first = {}, order = [], q, p, k, hit, near, c, i, port, list;      // the thread of the window can only do this while it does nothing else: p.m.deep
  async function one(at, nth) { // at null: only finds out which calls there are
    q = phone(); p = q.p; hit = null; k = {}; near = false; port = p.main.f.port.ear; p.names = { 'safe.test': ['8.8.8.8', WEB] }; p.routes['8.8.8.8:443'] = 'refused'; p.routes[WEB + ':443'] = servers['tls big'].port;
    p.hook = function (name) {
      if (p.m.thread === null || hit) return; k[name] = (k[name] || 0) + 1; var id = name + ' ' + k[name];
      if (at === null) { if (!first[id] && k[name] <= nth) { first[id] = 1; order.push(id); } return; }
      if (id === at) near = true; if (near && !p.m.deep) { hit = id; p.on(port, 'onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V', [{}, { text: '#aac' }]); }
    };
    function say(t) { p.on(port, 'onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V', [{}, { text: t }]); }
    say('#aaos443 safe.test'); await until(function () { return hit || !p.main.f.threads || p.log.some(function (l) { return /^app says #aak/.test(l); }); }); if (!hit) say('#aadhello'); await until(function () { return hit || at === null && p.threads.some(function (t) { return t.waits === 'room'; }); });
    if (at === null) { p.hook = null; say('#aac'); return await gone(q); }                 // what is called after the end is no moment to end it
    return hit && await gone(q) && !p.crashed ? null : [at, hit, p.main.f.threads, p.threads.map(function (t) { return t.name + ' ' + t.waits; }), p.socks.size, p.crashed];
  }
  for (i = 0; i < 3; i++) await one(null, 3); list = []; for (i = 0; i < order.length; i++) { c = await one(order[i]); if (c) list.push(c); }
  check('closed at any of ' + order.length + ' moments: everything is let go', order.length > 60 && !list.length, [order.length].concat(list.slice(0, 4)));
}

// ---- everything at once, in many orders ------------------------------------------------------------------------------------------------
async function storm(seed) { // lines that are opened, used and closed at random, while the threads run in another order each time
  var q = phone({ seed: seed }), p = q.p, x = seed, l = [], i, k, c, n, names = ['echo.test', 'safe.test', 'big.test', 'bye.test', 'cut.test', 'silent.test', 'nobody.test', 'home.test', 'refused.test'], faults = [];
  function r(n) { x = Math.imul(x ^ x >>> 15, 2246822519) + 0x9E3779B9 | 0; return (x >>> 8) % n; }
  p.names = { 'echo.test': [WEB], 'safe.test': ['8.8.8.1'], 'big.test': ['8.8.8.2'], 'bye.test': ['8.8.8.3'], 'cut.test': ['8.8.8.4'], 'silent.test': ['8.8.8.5'], 'home.test': ['192.168.1.1'], 'refused.test': ['8.8.8.6'] }; p.routes = { '8.8.8.1:443': servers['tls good'].port, '8.8.8.2:80': servers.big.port, '8.8.8.3:80': servers.bye.port, '8.8.8.4:80': servers.cut.port, '8.8.8.5:80': servers.silent.port, '8.8.8.6:80': 'refused' }; p.routes[WEB + ':80'] = servers.echo.port;
  for (i = 0; i < 220; i++) {
    k = r(10); c = l[r(l.length || 1)];
    if (k < 3 && l.length < 14) { n = names[r(names.length)]; c = line(q, n, n === 'safe.test' ? 443 : 80, n === 'safe.test' ? 1 : 0); c.name = n; c.mine = []; c.sent = 0; l.push(c); }
    else if (k < 6 && c && c.status() === 2) { n = c.name === 'big.test' ? Buffer.from(String(1000 + r(400000))) : crypto.randomBytes(1 + r(200000)); if (c.name === 'big.test' && c.sent) continue; k = c.send(new Uint8Array(n)); c.sent += k; c.mine.push(n.subarray(0, k)); }
    else if (k < 8 && c) { drain(c); }
    else if (k === 8 && c && !r(2)) { c.close(); l.splice(l.indexOf(c), 1); }
    else if (!r(6)) { p.on(p.main, 'onStop()V'); p.on(p.main, 'onStart()V'); }
    if (!r(3)) await wait(r(4));
  }
  for (c of l) if (/^(echo|safe)/.test(c.name)) { await opened(c); n = Buffer.concat(c.mine); await until(function () { return drain(c).length >= n.length || c.status() !== 2; }); if (c.status() === 2 && !drain(c).equals(n)) faults.push(c.name + ' ' + drain(c).length + ' of ' + n.length); if (c.status() !== 2) faults.push(c.name + ' is ' + c.status() + ' ' + text(c)); } else if (/^(bye|cut)/.test(c.name)) { await until(function () { return c.status() === 3; }); if (text(c) !== (c.name === 'bye.test' ? 'the end' : 'half')) faults.push(c.name + ': ' + text(c)); } else if (/^(home|refused|nobody)/.test(c.name)) { await opened(c); if (c.status() !== 4) faults.push(c.name + ' ' + c.status()); }
  if (r(2)) l.forEach(function (c) { c.close(); }); else p.load(PH.page().ear);
  if (!await gone(q)) faults.push('left over: ' + p.main.f.threads + ', ' + p.threads.map(function (t) { return t.name + ' ' + t.waits; }).join() + ', ' + p.socks.size); if (p.crashed) faults.push(p.crashed); if (p.calls.some(function (k) { return k.indexOf('192.168.') === 0; })) faults.push('went home');
  return faults;
}

var guard = setTimeout(function () { console.log('FAIL it hangs; --seed ' + SEED); process.exit(1); }, 100000 * (+process.env.LANTERN_PATIENCE || 1)), t0 = Date.now();
(async function () {
  function lap(w) { if (verbose) console.log('-- ' + w + ' ' + (Date.now() - t0) + ' ms'); }
  addresses(); lap('addresses'); await begin(); await lines(); lap('lines'); await nonsense(); lap('nonsense'); await moments(); lap('moments');
  for (var i = 0; i < 12; i++) { var f = await storm(SEED + i); check('a storm, --seed ' + (SEED + i), !f.length, f); } lap('storms');
  check('no thread ever fell over', all.every(function (p) { return !p.crashed; }), all.map(function (p) { return p.crashed; }).filter(Boolean)[0]);
  all.forEach(function (p) { p.close(); }); clearTimeout(guard); if (bad) console.log('--seed ' + SEED);
  console.log(good + ' of ' + (good + bad) + ' checks of the app’s lines to the internet'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('FAIL ' + (e.stack || e) + (e.e ? JSON.stringify(e.e) : '') + '\n--seed ' + SEED); process.exit(1); });
