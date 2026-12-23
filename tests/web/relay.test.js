'use strict';
// The relay: its address rules at every border, then the running server on a free port of this
// machine, talking only to small servers of our own on 127.0.0.1. Nothing outside is contacted.
var net = require('net'), http = require('http'), tls = require('tls'), crypto = require('crypto'), path = require('path');
var A = require('../../relay/addresses.js'), R = require('../../relay/relay.js'), pass = 0, bad = 0;
function check(ok, name, got) { if (ok) pass++; else { bad++; if (bad < 30) console.log('FAIL ' + name + (got !== undefined ? '\n  got ' + JSON.stringify(got) : '')); } }

// The fence: even if the rule under test is broken, nothing here may leave this machine. Whatever the relay wants to reach elsewhere is noted and fails.
var left = [];
[net, tls].forEach(function (m) { var real = m.connect; m.connect = function (o) { if (!o || typeof o !== 'object' || o.host === '127.0.0.1') return real.apply(m, arguments); left.push(o.host); var s = new net.Socket(); process.nextTick(function () { s.destroy(new Error('outside')); }); return s; }; });

// ---- address rules, against Node's own block list ----
var block = new net.BlockList(), cidr4 = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.31.196.0/24', '192.52.193.0/24', '192.88.99.0/24', '192.168.0.0/16', '192.175.48.0/24', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4'];
cidr4.forEach(function (c) { c = c.split('/'); block.addSubnet(c[0], +c[1]); });
function num(s) { return s.split('.').reduce(function (n, x) { return n * 256 + +x; }, 0); }
function dot(n) { return [n / 16777216 | 0, (n / 65536 | 0) & 255, (n / 256 | 0) & 255, n % 256].map(function (x) { return x & 255; }).join('.'); }
cidr4.forEach(function (c) {
  var p = c.split('/'), a = num(p[0]), z = a + Math.pow(2, 32 - p[1]) - 1;
  [a - 1, a, a + 1, (a + z) >>> 1, z - 1, z, z + 1].forEach(function (n) { if (n < 0 || n > 4294967295) return; var s = dot(n); check((A.refuse(s) !== null) === block.check(s), 'border ' + s, A.refuse(s)); });
});
for (var i = 0; i < 65536; i++) { var s2 = (i >> 8) + '.' + (i & 255) + '.' + (i * 7 & 255) + '.' + (i * 13 & 255); if ((A.refuse(s2) !== null) !== block.check(s2)) check(false, s2, A.refuse(s2)); }
check(true, 'every /16');
for (i = 0; i < 100000; i++) { var r = dot(crypto.randomInt(4294967296)); if ((A.refuse(r) !== null) !== block.check(r)) check(false, r, A.refuse(r)); }
check(true, 'random addresses');
['8.8.8.8', '1.1.1.1', '93.184.216.34', '223.255.255.255', '172.15.255.255', '172.32.0.0', '100.63.255.255', '100.128.0.0', '9.255.255.255', '11.0.0.0', '126.255.255.255', '128.0.0.0', '2606:4700:4700::1111', '2a00:1450::1', '2001:4860:4860::8888', '2001:200::1', '2400::', '3fff:1000::1', '2003::1', '2001:db7:ffff::', '2001:db9::'].forEach(function (a) { check(A.refuse(a) === null, 'public ' + a, A.refuse(a)); });
['::', '::1', '0:0:0:0:0:0:0:1', '::0.0.0.1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '::FFFF:7f00:1', '0:0:0:0:0:ffff:0a00:0001', '::127.0.0.1', '::8.8.8.8', '::ffff:0:8.8.8.8', '64:ff9b::8.8.8.8', '64:ff9b::7f00:1', '64:ff9b:1::1', '100::1', 'fc00::1', 'fd12:3456::1', 'fdff::', 'fe80::1', 'febf:ffff::1', 'fec0::1', 'ff02::1', 'ff0e::1', 'FF00::', '2001::1', '2001:0:7f00:1::', '2001:1ff:ffff::1', '2001:2::1', '2001:20::1', '2001:db8::1', '2001:0db8:ffff:ffff:ffff:ffff:ffff:ffff', '2002:7f00:1::1', '2002:808:808::1', '2620:4f:8000::1', '3fff::1', '3fff:fff:ffff::', '4000::1', '1fff::1', 'e000::1', '5f00::1'].forEach(function (a) { check(A.refuse(a) !== null, 'refused ' + a); });
['', ' ', 'localhost', '127.1', '1.2.3', '1.2.3.4.5', '256.1.1.1', '01.2.3.4', '1.2.3.04', '0x7f.0.0.1', '2130706433', '1.2.3.4 ', '1.2.3.4\n', '-1.2.3.4', '1.2.3.4%0', 'fe80::1%eth0', '2606:4700::1%1', '1::2::3', ':1', '1:', '1:2:3:4:5:6:7', '1:2:3:4:5:6:7:8:9', '12345::', 'g::', '[2606::1]', '::1.2.3', '::1.2.3.256', '1.2.3.4::', '2606:::1', '1:2:3:4:5:6:7:1.2.3.4', undefined, null, 5].forEach(function (a) { check(A.refuse(a) === 'not an address', 'malformed ' + JSON.stringify(a), A.refuse(a)); });
for (i = 0; i < 20000; i++) { // the parser agrees with Node about what is an address and what it means
  var g = []; for (var k = 0; k < 8; k++) g.push(crypto.randomInt(3) ? crypto.randomInt(65536) : 0);
  var t = g.map(function (x) { return x.toString(16); }).join(':'), sh = t.replace(/(^|:)0(:0)+(:|$)/, '::'); if (net.isIPv6(sh)) t = sh;
  var got = A.parse6(t); if (!got || got.join() !== g.join()) check(false, 'parse ' + t, got);
  var junk = t.split(''); junk[crypto.randomInt(junk.length)] = ':.0fg'[crypto.randomInt(5)]; junk = junk.join(''); if ((A.parse6(junk) !== null) !== net.isIPv6(junk)) check(false, 'parse ' + junk, A.parse6(junk));
}
check(true, 'random IPv6');
['a', 'localhost', 'router', '1.2', '127.1', '2130706433', '0x7f.1', 'a..b', '.a.b', 'a b.c', 'a/b.c', 'a.b:80', 'a.b\n', 'x@a.b', '', null, 7, {}, new Array(300).join('a.')].forEach(function (n) { if (n === '0x7f.1') return; check(R.badName(n) !== null, 'name ' + JSON.stringify(n)); });
['example.com', 'xn--bcher-kva.example', 'a.b.c.d.e', '8.8.8.8', '2606:4700::1', '127.0.0.1'].forEach(function (n) { check(R.badName(n) === null, 'name ' + n, R.badName(n)); });

// ---- the computer itself and its neighbours, which may well have public addresses ----
var NETS = { a: [{ address: 'fe80::1:2%7', family: 'IPv6', cidr: 'fe80::1:2%7/64' }, { address: '2606:4700:1234:5678:9:a:b:c', family: 'IPv6', cidr: '2606:4700:1234:5678:9:a:b:c/64' }], b: [{ address: '8.20.30.40', family: 'IPv4', cidr: '8.20.30.40/22' }], c: [{ address: '9.9.9.9', family: 'IPv4', cidr: null }, { address: '4.4.4.4', family: 'IPv4', cidr: '4.4.4.4/0' }], lo: [{ address: '127.0.0.1', family: 'IPv4', cidr: '127.0.0.1/8', internal: true }] };
['2606:4700:1234:5678:9:a:b:c', '2606:4700:1234:5678::1', '2606:4700:1234:5601::1', '2606:4700:1234:56ff:ffff::', '8.20.30.40', '8.20.28.0', '8.20.31.255', '9.9.9.9', '4.4.4.4'].forEach(function (a) { check(A.refuse(a) === null && A.own(a, NETS) === 'home network', 'own network ' + a, A.own(a, NETS)); });
['2606:4700:1234:5578::1', '2606:4700:1234:5700::1', '2606:4700:1235:5678::1', '8.20.27.255', '8.20.32.0', '9.9.9.8', '4.4.4.5', '1.1.1.1', '2a00:1450::1'].forEach(function (a) { check(A.own(a, NETS) === null, 'not the own network ' + a, A.own(a, NETS)); });
check(A.own('1.1.1.1', {}) === null, 'no networks at all');

// ---- a certificate made on the spot (DER by hand; Node can sign but not issue) ----
function der(tag, parts) { var b = Buffer.isBuffer(parts) ? parts : Buffer.concat(parts), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [tag, n] : n < 256 ? [tag, 0x81, n] : [tag, 0x82, n >> 8, n & 255]), b]); }
function oid(s) { var a = s.split('.').map(Number), out = [a[0] * 40 + a[1]]; a.slice(2).forEach(function (n) { var p = [n & 127]; while (n >>= 7) p.unshift(n & 127 | 128); out = out.concat(p); }); return der(6, Buffer.from(out)); }
function certificate(name) {
  var keys = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), alg = der(0x30, [oid('1.2.840.10045.4.3.2')]), dn = der(0x30, [der(0x31, [der(0x30, [oid('2.5.4.3'), der(12, Buffer.from(name))])])]);
  function time(ms) { return der(0x17, Buffer.from(new Date(ms).toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z')); }
  var tbs = der(0x30, [der(0xA0, [der(2, Buffer.from([2]))]), der(2, Buffer.from([1, 2, 3])), alg, dn, der(0x30, [time(Date.now() - 864e5), time(Date.now() + 864e5)]), dn, keys.publicKey.export({ type: 'spki', format: 'der' }),
    der(0xA3, [der(0x30, [der(0x30, [oid('2.5.29.17'), der(4, [der(0x30, [der(0x82, Buffer.from(name))])])]), der(0x30, [oid('2.5.29.19'), der(1, Buffer.from([255])), der(4, [der(0x30, [der(1, Buffer.from([255]))])])])])])]);
  var cert = der(0x30, [tbs, alg, der(3, [Buffer.from([0]), crypto.sign('sha256', tbs, keys.privateKey)])]);
  return { cert: '-----BEGIN CERTIFICATE-----\n' + cert.toString('base64').replace(/(.{64})/g, '$1\n') + '\n-----END CERTIFICATE-----\n', key: keys.privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}

// ---- the page's side of a line: host/net.js with a WebSocket that dies ----
(function () {
  var Native = global.WebSocket, ws; global.WebSocket = function () { ws = this; this.send = this.close = function () { }; };
  var n = require('../../host/net.js').create({ relay: { url: 'ws://x/line', token: 't' } });
  function line(f) { var c = n.open('far.test', 80, 0, function () { }); f(); return c.status() + ' ' + Buffer.from(c.recv(9999)).toString(); }
  function bytes(s) { return { data: new Uint8Array(Buffer.from(s)).buffer }; }
  check(line(function () { ws.onmessage({ data: 'ok' }); ws.onmessage(bytes('half')); ws.onerror(); ws.onclose(); }) === '3 half', 'an error in the middle is not mixed with the bytes');
  check(line(function () { ws.onmessage({ data: 'ok' }); ws.onmessage(bytes('all')); ws.onclose(); }) === '3 all', 'the end');
  check(line(function () { ws.onerror(); ws.onclose(); }) === '4 The relay cannot be reached. Is it still running?', 'no relay');
  check(line(function () { ws.onmessage({ data: 'no Not there.' }); ws.onclose(); }) === '4 Not there.', 'refused');
  global.WebSocket = Native;
})();

// ---- the server ----
var HTML = '<html><script type="application/json" id="info">{"entry":4}</script></html>', hits = 0, names = [];
function until(f, then) { var n = 0; (function again() { if (f() || n++ > 400) then(); else setTimeout(again, 10); })(); }
function get(r, headers, then, target) { http.get({ host: '127.0.0.1', port: r.port, path: target || '/', headers: headers, agent: false }, function (res) { var b = ''; res.on('data', function (d) { b += d; }).on('end', function () { then(res, b); }); }); }
function upgrade(r, h, then, target) { // raw handshake; then(status, socket)
  var c = net.connect(r.port, '127.0.0.1', function () { var all = Object.assign({ Host: '127.0.0.1:' + r.port, Origin: 'http://127.0.0.1:' + r.port, Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Protocol': 'lantern, ' + r.token }, h), s = 'GET ' + (target || '/line') + ' HTTP/1.1\r\n'; for (var k in all) if (all[k] !== null) s += k + ': ' + all[k] + '\r\n'; c.write(s + '\r\n'); });
  c.on('error', function () { }); c.once('data', function (d) { then(+d.toString('latin1').split(' ')[1], c, d.toString('latin1')); });
}
function ask(r, host, port, secure, then) { // through Node's own WebSocket client
  var log = { text: [], data: [], closed: false }, ws = new WebSocket('ws://127.0.0.1:' + r.port + '/line', { protocols: ['lantern', r.token], headers: { Origin: 'http://127.0.0.1:' + r.port } }); ws.binaryType = 'arraybuffer';
  ws.onopen = function () { ws.send(JSON.stringify({ host: host, port: port, tls: secure })); };
  ws.onmessage = function (e) { if (typeof e.data === 'string') { log.text.push(e.data); if (then) { var t = then; then = null; t(e.data, ws, log); } } else log.data.push(Buffer.from(e.data)); };
  ws.onerror = function () { }; ws.onclose = function () { log.closed = true; if (then) { then('closed', ws, log); then = null; } };
}
function masked(op, text, over) { var d = Buffer.from(text), m = Buffer.from([1, 2, 3, 4]), h = Buffer.from([(over && over.b0) || (0x80 | op), (over && over.nomask ? 0 : 0x80) | d.length]); for (var i = 0; i < d.length; i++) d[i] ^= m[i & 3]; return Buffer.concat([h, m, d]); }
var steps = [], relay, strict, shop, vault, big, pair = certificate('safe.test');
steps.push(function (next) { shop = net.createServer(function (s) { hits++; s.on('error', function () { }); s.on('data', function (d) { if (/quit/.test(d)) s.end('bye'); else s.write('echo ' + d); }); }).listen(0, '127.0.0.1', next); });
steps.push(function (next) { vault = tls.createServer({ cert: pair.cert, key: pair.key }, function (s) { s.on('error', function () { }); s.on('data', function (d) { s.write('safe ' + d); }); }).listen(0, '127.0.0.1', next); vault.on('tlsClientError', function () { }); });
steps.push(function (next) { big = net.createServer(function (s) { s.on('error', function () { }); s.on('data', function () { s.write(Buffer.alloc(6 << 20, 7)); }); big.sock = s; }).listen(0, '127.0.0.1', next); });
steps.push(function (next) {
  var lookup = function (h, o, cb) { names.push(h); if (h === 'none.test') cb({ code: 'ENOTFOUND' }); else cb(null, h === 'two.test' ? [{ address: '10.9.9.9' }, { address: '127.0.0.1' }] : [{ address: '127.0.0.1' }]); };
  R.start({ html: HTML, lookup: lookup, refuse: function (a) { return a === '127.0.0.1' ? null : A.refuse(a); }, ports: [80, 443, shop.address().port, vault.address().port, big.address().port], ca: pair.cert }, function (r) { relay = r; R.start({ html: HTML, lookup: function (h, o, cb) { cb(null, [{ address: { 'loop.test': '127.0.0.1', 'lan.test': '192.168.1.1', 'six.test': '::1', 'map.test': '::ffff:10.0.0.1', 'meta.test': '169.254.169.254' }[h] || '0.0.0.0' }]); } }, function (q) { strict = q; next(); }); });
});
steps.push(function (next) { get(relay, {}, function (res, b) { check(res.statusCode === 200 && b.indexOf('"relay":{"token":"' + relay.token + '"}') > 0 && /"entry":4/.test(b), 'page with key', b); check(relay.token.length === 48 && relay.token !== strict.token, 'key'); check(/frame-ancestors 'none'/.test(res.headers['content-security-policy']) && res.headers['x-frame-options'] === 'DENY' && !res.headers['access-control-allow-origin'], 'headers', res.headers); next(); }); });
[[{ Host: 'evil.example' }, 421], [{ Host: 'localhost:1' }, 421], [{ Origin: 'http://evil.example' }, 403], [{ Origin: 'null' }, 403], [{ 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'script' }, 403], [{ 'Sec-Fetch-Site': 'same-site', 'Sec-Fetch-Dest': 'iframe' }, 403], [{ 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'document' }, 200], [{ 'Sec-Fetch-Site': 'none' }, 200]].forEach(function (t) { steps.push(function (next) { get(relay, t[0], function (res, b) { check(res.statusCode === t[1] && (t[1] === 200 || b.indexOf(relay.token) < 0), 'page for ' + JSON.stringify(t[0]), res.statusCode); next(); }); }); });
['/line', '/x', '//', '/%2e%2e/relay.js', '/../package.json', '/?<x>'].forEach(function (p) { steps.push(function (next) { get(relay, {}, function (res, b) { check(res.statusCode === 404 && b.indexOf(relay.token) < 0, 'path ' + p, res.statusCode); next(); }, p); }); });
[[{}, 101], [{ Host: 'evil.example' }, 421], [{ Host: null }, 421], [{ Origin: null }, 403], [{ Origin: 'http://evil.example' }, 403], [{ Origin: 'https://127.0.0.1' }, 403], [{ 'Sec-WebSocket-Protocol': 'lantern' }, 403], [{ 'Sec-WebSocket-Protocol': null }, 403], [{ 'Sec-WebSocket-Protocol': 'lantern, ' + new Array(49).join('0') }, 403], [{ 'Sec-WebSocket-Version': '8' }, 400], [{ 'Sec-WebSocket-Key': 'short' }, 400], [{ 'Sec-WebSocket-Key': null }, 400]].forEach(function (t) { steps.push(function (next) { upgrade(relay, t[0], function (st, c, head) { check(st === t[1], 'handshake ' + JSON.stringify(t[0]), st); if (st === 101) check(/Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=/.test(head), 'accept key', head); c.destroy(); next(); }); }); });
steps.push(function (next) { upgrade(relay, {}, function (st, c) { check(st === 400, 'handshake elsewhere', st); c.destroy(); next(); }, '/other'); });
steps.push(function (next) { // whoever is refused can't keep the connection open by never saying goodbye
  var srv = R.start({ html: HTML }, function (r) { var c = net.connect({ port: r.port, host: '127.0.0.1', allowHalfOpen: true }, function () { c.write('GET /line HTTP/1.1\r\nHost: 127.0.0.1:' + r.port + '\r\nOrigin: http://evil.example\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); }), n = -1; c.on('error', function () { }); c.resume();
    function look() { srv.getConnections(function (e, k) { n = k; }); return n === 0; } setTimeout(function () { until(look, function () { check(n === 0, 'refused handshakes are closed', n); c.destroy(); r.close(); next(); }); }, 50); }); });
steps.push(function (next) { // browsers don't say the usual port
  var free = true; R.start({ html: HTML, port: 80 }, function (r) { r.port = 80; get(r, { Host: '127.0.0.1' }, function (res, b) { check(res.statusCode === 200 && b.indexOf(r.token) > 0 && r.url === 'http://127.0.0.1/', 'on port 80', res.statusCode); r.close(); next(); }); }).on('error', function () { if (free) { free = false; check(true, 'port 80 is taken here'); next(); } }); });
['--port abc', '--port 99999', '--port', '--page', '--what'].forEach(function (o) { steps.push(function (next) { require('child_process').execFile(process.execPath, [path.join(__dirname, '../../relay/relay.js')].concat(o.split(' ')), { timeout: 5000 }, function (e, out, err) { check(e && e.code === 2 && /^node relay\/relay\.js \[--port/.test(out) && !err, 'options ' + o, [e && e.code, out, err.slice(0, 200)]); next(); }); }); });
// frames that break the protocol end the line
[['a length written too long', Buffer.concat([Buffer.from([0x81, 0xFE, 0, 1, 1, 2, 3, 4]), Buffer.from([0x79])])], ['no mask', masked(1, 'x', { nomask: true })], ['reserved bits', masked(1, 'x', { b0: 0xC1 })], ['unknown kind', masked(3, 'x')], ['cut control frame', masked(9, 'x', { b0: 0x09 })], ['continuation of nothing', masked(0, 'x')], ['data before the address', masked(2, 'x')], ['not JSON', masked(1, 'hello')], ['JSON null', masked(1, 'null')], ['too long', Buffer.from([0x82, 0xFF, 0, 0, 0, 1, 0, 0, 0, 0, 1, 2, 3, 4])], ['close', masked(8, '')]].forEach(function (t) { steps.push(function (next) { var h0 = hits; upgrade(relay, {}, function (st, c) { var closed = false; c.on('close', function () { closed = true; }); c.resume(); c.write(t[1]); until(function () { return closed; }, function () { check(closed && hits === h0, 'frame: ' + t[0]); c.destroy(); next(); }); }); }); });
steps.push(function (next) { upgrade(relay, {}, function (st, c) { var b = Buffer.alloc(0); c.on('data', function (d) { b = Buffer.concat([b, d]); }); c.write(masked(9, 'hi')); var q = masked(1, '{"host":"shop.test","port":' + shop.address().port + '}'), first = Buffer.from(q); c.write(first.subarray(0, 3)); setTimeout(function () { c.write(first.subarray(3)); until(function () { return b.toString('latin1').indexOf('ok') > 0; }, function () { check(b[0] === 0x8A && b.toString('latin1', 2, 4) === 'hi' && b.toString('latin1').indexOf('ok') > 0, 'ping and split frames', b.toString('latin1')); c.destroy(); next(); }); }, 30); }); });
steps.push(function (next) { ask(relay, 'shop.test', shop.address().port, false, function (t, ws, log) { check(t === 'ok', 'open', t); ws.send(Buffer.from('one')); until(function () { return Buffer.concat(log.data).toString() === 'echo one'; }, function () { check(Buffer.concat(log.data).toString() === 'echo one', 'bytes there and back', Buffer.concat(log.data).toString()); ws.send(Buffer.from('quit')); until(function () { return log.closed; }, function () { check(log.closed && /bye$/.test(Buffer.concat(log.data).toString()), 'the other side hangs up'); next(); }); }); }); });
steps.push(function (next) { ask(relay, 'two.test', shop.address().port, false, function (t, ws) { check(t === 'ok', 'a private address among several is skipped', t); ws.close(); next(); }); });
steps.push(function (next) { ask(relay, 'none.test', 80, false, function (t) { check(t === 'no There is no computer called none.test.', 'unknown name', t); next(); }); });
steps.push(function (next) { ask(relay, 'safe.test', vault.address().port, true, function (t, ws, log) { check(t === 'ok', 'TLS with a good certificate', t); ws.send(Buffer.from('x')); until(function () { return log.data.length; }, function () { check(Buffer.concat(log.data).toString() === 'safe x', 'bytes over TLS'); ws.close(); next(); }); }); });
steps.push(function (next) { ask(relay, 'other.test', vault.address().port, true, function (t) { check(/^no The certificate of other\.test cannot be trusted \(err tls cert altname invalid\)/.test(t), 'TLS with the wrong name', t); next(); }); });
steps.push(function (next) { ask(relay, '127.0.0.1', vault.address().port, true, function (t) { check(/^no The certificate of 127/.test(t), 'TLS by number', t); next(); }); });
steps.push(function (next) { ask(relay, 'shop.test', shop.address().port, true, function (t) { check(/^no /.test(t), 'TLS to a server without it', t); next(); }); });
steps.push(function (next) { R.start({ html: HTML, lookup: function (h, o, cb) { cb(null, [{ address: '127.0.0.1' }]); }, refuse: function () { return null; }, ports: [vault.address().port] }, function (r) { ask(r, 'safe.test', vault.address().port, true, function (t) { check(/^no The certificate .*self.signed/.test(t), 'TLS with a home-made certificate', t); r.close(); next(); }); }); });
[['loop.test', 'loopback'], ['lan.test', 'private'], ['six.test', 'loopback'], ['map.test', 'mapped IPv4'], ['meta.test', 'link-local'], ['zero.test', 'this network'], ['127.0.0.1', 'loopback'], ['::1', 'loopback'], ['::ffff:127.0.0.1', 'mapped IPv4']].forEach(function (t) { steps.push(function (next) { var h0 = hits; ask(strict, t[0], 80, false, function (a) { check(a === 'no ' + t[0] + ' is at a ' + t[1] + ' address. The relay only connects to public ones.' && hits === h0, 'refuses ' + t[0], a); next(); }); }); });
[22, 25, 8080, 0, -1, 65536 + 80, '80', null, 80.5].forEach(function (p) { steps.push(function (next) { ask(strict, 'x.test', p, false, function (a) { check(/^no Only the usual web ports/.test(a), 'port ' + p, a); next(); }); }); });
steps.push(function (next) { R.start({ html: HTML, nets: function () { return NETS; }, lookup: function (h, o, cb) { cb(null, [{ address: h === 'me.test' ? '2606:4700:1234:5678:9:a:b:c' : '8.20.29.1' }]); } }, function (r) { ask(r, 'me.test', 80, false, function (a) { check(/^no me\.test is at a home network address/.test(a), 'refuses this computer by its public address', a); ask(r, 'printer.test', 80, false, function (b) { check(/^no printer\.test is at a home network address/.test(b), 'and its neighbours', b); ask(r, '8.20.29.1', 443, true, function (c) { check(/^no 8\.20\.29\.1 is at a home network address/.test(c), 'also by number', c); r.close(); next(); }); }); }); }); });
steps.push(function (next) { ask(strict, 'localhost', 80, false, function (a) { check(/^no That is not the name/.test(a), 'single names', a); next(); }); });
steps.push(function (next) { ask(relay, 'big.test', big.address().port, false, function (t, ws, log) { // does not run ahead of the page
  function n() { return log.data.reduce(function (a, b) { return a + b.length; }, 0); }
  ws.send(Buffer.from('go')); setTimeout(function () { var held = n(); check(held >= R.LIMIT.ahead && held < 3 << 20, 'waits for the page', held); ws.send('+' + held); until(function () { return n() > held + 1000000; }, function () { check(n() > held + 1000000, 'and goes on', n()); ws.send('+x'); until(function () { return log.closed; }, function () { check(log.closed, 'nonsense ends the line'); next(); }); }); }, 300); }); });
steps.push(function (next) { until(function () { return relay.lines() === 0; }, function () { check(relay.lines() === 0, 'no lines left over', relay.lines()); next(); }); });
steps.push(function (next) { var open = [], left = R.LIMIT.lines + 3, codes = []; for (var i = 0; i < R.LIMIT.lines + 3; i++) upgrade(relay, {}, function (st, c) { codes.push(st); open.push(c); if (--left === 0) { check(codes.filter(function (x) { return x === 101; }).length === R.LIMIT.lines && codes.filter(function (x) { return x === 503; }).length === 3, 'number of lines', codes); open.forEach(function (c) { c.destroy(); }); until(function () { return relay.lines() === 0; }, next); } }); });
steps.push(function (next) { check(names.indexOf('127.0.0.1') < 0, 'numbers are not looked up'); var h = path.join(__dirname, '../../build/lantern.html'); if (require('fs').existsSync(h)) { var p = R.withToken(require('fs').readFileSync(h, 'utf8'), 'k3y'); check(p.indexOf('"relay":{"token":"k3y"}') > 0, 'the built page takes the key'); } next(); });
var guard = setTimeout(function () { console.log('FAIL the relay test hangs'); process.exit(1); }, 50000);
(function run() { var s = steps.shift(); if (s) return s(run); check(left.length === 0, 'nothing tried to leave this machine', left); relay.close(); strict.close(); shop.close(); vault.close(); big.close(); if (big.sock) big.sock.destroy(); clearTimeout(guard); console.log('relay: ' + pass + ' checks passed, ' + bad + ' failed'); process.exitCode = bad ? 1 : 0; setTimeout(function () { process.exit(); }, 100).unref(); })();
