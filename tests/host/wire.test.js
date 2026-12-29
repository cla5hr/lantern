'use strict';
// The wire between two Lanterns (host/wire.js): what browsers say about themselves goes into a short code and out of it again,
// two of them find each other through a link and a code, messages go over the channels in order, and a stranger on
// the other side can neither break it nor fill the memory. With a stand-in for WebRTC (fake_rtc.js).
var W = require('../../host/wire.js'), L = require('../../host/link.js'), F = require('./fake_rtc.js'), good = 0, bad = 0, seed = 3;
function check(what, ok, more) { if (ok) good++; else { bad++; if (bad < 25) console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); } }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
function bytes(n, v) { var b = new Uint8Array(n); for (var i = 0; i < n; i++) b[i] = v === undefined ? rnd(256) : v; return b; }

// ---- descriptions of real shape, there and back ----
var U1 = '1f3a9c52-77b0-4d5e-9a11-0c2d3e4f5a6b', U2 = 'c0ffee00-1234-4abc-8def-0123456789ab', P1 = Array(32).join('A1:') + 'F0', CHROME = ['v=0', 'o=- 8133262421421411 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed', 'a=msid-semantic: WMS',
  'm=application 56143 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 203.0.113.7', 'a=candidate:3098672411 1 udp 2113937151 ' + U1 + '.local 56143 typ host generation 0 network-cost 999', 'a=candidate:3098672411 1 udp 2113937151 ' + U1 + '.local 56143 typ host generation 0 network-cost 999', 'a=candidate:842163049 1 udp 1677729535 203.0.113.7 56143 typ srflx raddr 0.0.0.0 rport 0 generation 0 network-cost 999',
  'a=ice-ufrag:Zp/+', 'a=ice-pwd:q7Hn2LcV0a+bTz/9KkYwXe41', 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + P1, 'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
var FIREFOX = ['v=0', 'o=mozilla...THIS_IS_SDPARTA-128.0 1234567890123 0 IN IP4 0.0.0.0', 's=-', 't=0 0', 'a=fingerprint:sha-256 ' + P1, 'a=group:BUNDLE 0', 'a=ice-options:trickle', 'a=msid-semantic:WMS *', 'm=application 51234 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 198.51.100.9',
  'a=candidate:0 1 UDP 2122252543 ' + U2 + '.local 51234 typ host', 'a=candidate:2 1 TCP 2105524479 ' + U2 + '.local 9 typ host tcptype active', 'a=candidate:0 2 UDP 2122252542 ' + U2 + '.local 51235 typ host', 'a=candidate:1 1 UDP 1686052863 198.51.100.9 51234 typ srflx raddr 0.0.0.0 rport 0', 'a=sendrecv', 'a=end-of-candidates',
  'a=ice-pwd:0123456789abcdef0123456789abcdef', 'a=ice-ufrag:9f8e7d6c', 'a=mid:0', 'a=setup:active', 'a=sctp-port:5000', 'a=max-message-size:1073741823', ''].join('\r\n');
var SAFARI = CHROME.replace(/a=candidate:842[^\r]*\r\n/, '').replace('56143 typ host generation 0 network-cost 999\r\na=cand', '56143 typ host generation 0 ufrag Zp/+ network-cost 50\r\na=cand').replace('m=application 56143', 'm=application 9');
var OPEN = CHROME.replace(new RegExp(U1 + '\\.local', 'g'), '192.168.178.44').replace('a=ice-ufrag', 'a=candidate:77 1 udp 2122262783 2001:db8:85a3::8a2e:370:7334 50010 typ host generation 0 network-id 3\r\na=candidate:78 1 udp 2122262783 fe80::1 50011 typ host\r\na=candidate:79 1 udp 41885439 192.0.2.1 3478 typ relay raddr 0.0.0.0 rport 0\r\na=ice-ufrag');
[['Chrome', CHROME, 2, true], ['Firefox', FIREFOX, 2, true, 7], ['Safari', SAFARI, 1, false], ['with addresses', OPEN, 4, true]].forEach(function (c) {
  var p = W.pack(c[1], { answer: c[4], wide: c[3] }), o = p && W.unpack(p.bytes), s, r;
  check(c[0] + ': packed', p && o && p.ways === c[2] && p.seen === c[3], p && [p.ways, p.seen]); if (!o) return;
  check(c[0] + ': name and password', c[1].indexOf('a=ice-ufrag:' + o.name + '\r\n') > 0 && c[1].indexOf('a=ice-pwd:' + o.pass + '\r\n') > 0 && o.print === P1, [o.name, o.pass]);
  check(c[0] + ': every address was there', o.ways.every(function (w) { return c[1].indexOf(' ' + w.host + ' ' + w.port + ' typ ' + (w.far ? 'srflx' : 'host')) > 0 || /:/.test(w.host); }), o.ways);
  s = W.describe(o, '0'); try { r = F.strict(s); } catch (e) { r = null; check(c[0] + ': written again: ' + e.message, false); }
  check(c[0] + ': written again', r && r['ice-ufrag'] === o.name && r.ways.length === c[2] && r.setup === (c[4] ? 'active' : 'actpass'), r);
  r = L.HOME + '#m=1' + L.encode(p.bytes); check(c[0] + ': short', r.length < 200, r.length); if (c[0] === 'Chrome') check('one address: under 150 letters', L.HOME.length + 4 + L.encode(W.pack(SAFARI, {}).bytes).length < 150);
});
check('an IPv6 address comes back', W.unpack(W.pack(OPEN, {}).bytes).ways.some(function (w) { return w.host === '2001:0db8:85a3:0000:0000:8a2e:0370:7334' && w.port === 50010; }));
check('no key: refused', W.pack(CHROME.replace(/a=fingerprint[^\r]*\r\n/, ''), {}) === null && W.pack(CHROME.replace('sha-256', 'sha-512'), {}) === null && W.pack('', {}) === null);

// ---- codes in what people paste ----
var P = W.pack(CHROME, { wide: true }), code = 'm=1' + L.encode(P.bytes), ans = 'a=1' + L.encode(W.pack(FIREFOX, { answer: W.numberOf(P.bytes) }).bytes);
[['alone', code, 1], ['a link', L.HOME + '#' + code, 1], ['in a message', 'hi! open this:\n' + L.HOME + '#' + code + '\nsee you', 1], ['with a point', L.HOME + '#' + code + '.', 1], ['in brackets', '<' + L.HOME + '#' + code + '>', 1], ['broken into lines', code.replace(/(.{40})/g, '$1\r\n'), 1], ['the answer', 'Here: ' + ans + ' ok?', 2], ['nothing', 'hello there', -1], ['nothing at all', '', -1], ['cut', code.slice(0, 70), -2], ['newer', 'm=2' + code.slice(3), -3], ['a link with a file', '#p=1abcdefghijklmnopqrst', -1], ['the wrong letter in front', 'a' + code.slice(1), -2]].forEach(function (c) { check('pasted ' + c[0], W.find(c[1]).took === c[2], W.find(c[1]).took); });
var i, k, o, b, t0 = Date.now(), whole = 0;
for (i = 0; i < 20000; i++) { b = P.bytes.slice(); for (k = 1 + rnd(3); k > 0; k--) b[rnd(b.length)] = rnd(256); if (rnd(3) === 0) b.length = rnd(b.length); if (rnd(2)) { k = L.crc32(b, 3); b[0] = k >> 16 & 255; b[1] = k >> 8 & 255; b[2] = k & 255; } o = W.unpack(b); if (o) { whole++; try { F.strict(W.describe(o, '0')); } catch (e) { check('made up: ' + e.message, false, b); } } }
check('made up codes with a right sum are read or refused', whole > 100, whole);
for (i = 0; i < 3000; i++) { b = ''; for (k = rnd(300); k > 0; k--) b += rnd(9) ? 'am=1AZaz09_- #'.charAt(rnd(14)) : String.fromCharCode(rnd(65536)); o = W.find(b); if (o.took > 0) check('noise', false, b); }
check('codes: quick', Date.now() - t0 < 6000, Date.now() - t0);
t0 = Date.now(); for (i = 0; i < 20; i++) W.find('m=1' + Array(19990).join('A')); check('codes: a very long one is refused at once', Date.now() - t0 < 3000, Date.now() - t0);

// ---- two of them ----
function pair(air, s1, s2, more) { var a = W.create(air.cfg(s1, more)), b = W.create(air.cfg(s2)); [a, b].forEach(function (w) { w.heard = []; w.onNews = function (c) { w.heard.push(c); }; }); return [a, b]; }
async function join(air, a, b, far, slow) {
  a.act(far ? 2 : 1); await air.pass(9000); if (a.state() !== 3) return 'no invitation: ' + a.state() + ' ' + a.why();
  if (b.take(a.text()) !== 1) return 'not taken'; if (!(b.flags() & 8) || !!(b.flags() & 16) !== !!far) return 'does not wait: ' + b.flags();
  b.act(3); await air.pass(9000); if (b.state() !== 5) return 'no answer: ' + b.state() + ' ' + b.why();
  await air.pass(slow || 100); if (b.state() !== 5) return 'did not wait: ' + b.state();
  if (a.take(b.text()) !== 2) return 'answer not taken: ' + a.take(b.text()); await air.pass(1500);
  return a.state() === 7 && b.state() === 7 ? '' : 'states ' + a.state() + ' ' + b.state() + ', ' + a.why() + ' ' + b.why();
}
function drain(w, c) { var l = [], m; while ((m = w.recv(c))) l.push(m); return l; }
async function meet() {
  var all = ['chrome', 'firefox', 'safari', 'open'], i, j, air, p, r, a, b;
  for (i of all) for (j of all) for (var far of [false, true]) { air = new F.Air({}); p = pair(air, i, j); r = await join(air, p[0], p[1], far); check(i + ' and ' + j + (far ? ' over the internet' : ' in the same house'), !r, r); check('asks outside only when told', (air.asked.length > 0) === far && air.asked.every(function (s) { return JSON.stringify(s) === JSON.stringify([{ urls: W.ASK }]); }), air.asked); }
  air = new F.Air({}); p = pair(air, 'chrome', 'chrome'); check('before anybody asked: nothing', air.peers.length === 0); r = await join(air, p[0], p[1], true, 240000); check('four minutes until the code is pasted', !r, r); check('it was kept awake', air.peers[1].added > 80, air.peers[1].added);
  // a browser that gives up for good: there is a fresh code, and the old one no longer works
  air = new F.Air({ stubborn: true }); p = pair(air, 'chrome', 'firefox'); a = p[0]; b = p[1]; a.act(1); await air.pass(3000); b.take(a.text()); b.act(3); await air.pass(3000); r = b.text(); await air.pass(30000);
  check('given up: a fresh code', b.state() === 5 && b.text() !== r && b.flags() >> 8 > 0, [b.state(), b.flags()]); a.take(b.text()); await air.pass(2000); check('and that one works', a.state() === 7 && b.state() === 7, [a.state(), b.state(), a.why()]);
  // no way through
  air = new F.Air({ joined: false }); p = pair(air, 'chrome', 'chrome'); r = await join(air, p[0], p[1], true); check('no way: not yet given up', p[0].state() === 6, p[0].state()); await air.pass(45000); check('no way: says so', p[0].state() === 8 && p[0].why() === W.WHY.NO_WAY, [p[0].state(), p[0].why()]);
  p[0].act(1); await air.pass(3000); check('no way: and can begin again', p[0].state() === 3);
  air = new F.Air({ outside: false }); p = pair(air, 'chrome', 'chrome'); p[0].act(2); await air.pass(6000); check('no address from outside: known', p[0].state() === 3 && !(p[0].flags() & 2), p[0].flags());
  air = new F.Air({ endless: true }); p = pair(air, 'chrome', 'safari'); r = await join(air, p[0], p[1], true); check('a browser that never says it is done', !r, r);
  // codes in the wrong place
  air = new F.Air({}); p = pair(air, 'chrome', 'chrome'); a = p[0]; b = p[1]; a.act(1); await air.pass(3000); check('one\'s own invitation', a.take(a.text()) === W.TOOK.OWN); b.take(a.text()); b.act(3); await air.pass(3000); check('one\'s own answer', b.take(b.text()) === W.TOOK.OWN); r = b.text(); a.act(1); await air.pass(3000); check('an answer to an older invitation', a.take(r) === W.TOOK.OTHER, a.take(r)); check('an answer nobody waits for', W.create(air.cfg('chrome')).take(r) === W.TOOK.NOT_NOW);
  a.act(5); check('called off', a.state() === 1 && a.text() === ''); b.act(4); check('no WebRTC: absent', W.create({ RTC: null }).state() === 0 && W.create({ RTC: null }).take(r) === W.TOOK.NOT_NOW);
}
async function talk() {
  var air = new F.Air({ latency: 40 }), p = pair(air, 'chrome', 'firefox'), a = p[0], b = p[1], c1, c2, r, i, sent = [], got = [], n, m;
  c1 = a.open('chat'); check('names', a.open('chat') === -1 && a.open('') === -2 && a.open('No!') === -2 && a.open('a-name-that-is-too-long') === -2); check('nobody there yet', a.peer(c1) === 0 && a.send(c1, bytes(3)) === -1);
  r = await join(air, a, b, false); check('joined', !r, r); check('there, but not listening', a.peer(c1) === 0); c2 = b.open('chat'); b.open('files'); await air.pass(200); check('both have it open', a.peer(c1) === 1 && b.peer(c2) === 1 && a.heard.indexOf(c1) >= 0);
  await air.pass(9000); check('how long there and back', a.rtt() >= 78 && a.rtt() <= 90, a.rtt());
  for (i = 0; i < 400; i++) { m = bytes(rnd(4) ? rnd(200) : rnd(3000)); if (a.send(c1, m) > 0) sent.push(m); else break; if (rnd(5) === 0) { await air.pass(rnd(90)); got = got.concat(drain(b, c2)); } }
  await air.pass(500); got = got.concat(drain(b, c2)); check('in order and whole', sent.length === 400 && got.length === 400 && got.every(function (x, i) { return Buffer.compare(Buffer.from(x), Buffer.from(sent[i])) === 0; }), [sent.length, got.length]);
  // a reader that sleeps
  await air.pass(500); n = 0; while (a.send(c1, bytes(16384, 1)) > 0) n++; check('stops when the other doesn\'t read', n === 7, n); await air.pass(1000); check('still', a.send(c1, bytes(16384, 1)) === 0); b.recv(c2); b.recv(c2); b.recv(c2); await air.pass(200); check('and goes on when it does', a.send(c1, bytes(16384, 1)) > 0); check('too large', a.send(c1, bytes(16385)) === -2); await air.pass(200); drain(b, c2); await air.pass(200);
  check('other channels are free meanwhile', a.peer(a.open('files')) === 1);
  // closed and opened again: nothing old arrives
  a.send(c1, bytes(5, 9)); b.close(c2); c2 = b.open('chat'); a.send(c1, bytes(5, 8)); await air.pass(300); check('opened again: nothing old', b.next(c2) === -1 && a.peer(c1) === 1, b.next(c2)); n = 0; while (a.send(c1, bytes(16000, 3)) > 0) n++; check('and all the room', n === 8, n); await air.pass(300); check('arrives', drain(b, c2).length === 8);
  // the one who sends opens again, while the other has not read yet: nothing is lost, and the counting begins anew
  await air.pass(200); a.send(c1, bytes(16000, 4)); a.send(c1, bytes(16000, 4)); a.close(c1); c1 = a.open('chat'); await air.pass(200); n = 0; while (a.send(c1, bytes(16000, 5)) > 0) n++; await air.pass(300); m = drain(b, c2); check('sender opened again', n === 8 && a.state() === 7 && b.state() === 7 && m.length === 10 && m[1][0] === 4 && m[2][0] === 5, [n, a.state(), b.why(), m.length]);
  await air.pass(300); check('and has all the room again', a.send(c1, bytes(16000, 6)) > 0 && a.state() === 7); await air.pass(300); drain(b, c2);
  for (i = 0; i < 40; i++) { for (n = 0; n < 8; n++) a.send(c1, bytes(16000, 7)); a.close(c1); c1 = a.open('chat'); await air.pass(200); } m = drain(b, c2).length; check('again and again without being read: the oldest go', a.state() === 7 && m <= 16, m); await air.pass(200);
  b.close(c2); await air.pass(200); check('closed there: known here', a.peer(c1) === 0 && a.send(c1, bytes(1)) === -1);
  // a gap in the line, then its end
  c2 = b.open('chat'); await air.pass(200); air.peers[0].cut(); a.send(c1, bytes(7, 1)); await air.pass(8000); check('a gap: noticed', a.state() === 7 && (a.flags() & 4) === 4, [a.state(), a.flags()]); air.peers[0].mend(); await air.pass(300); check('a gap: over', a.state() === 7 && !(a.flags() & 4) && drain(b, c2).length === 1);
  a.hangUp(); await air.pass(300); check('hung up', a.state() === 8 && a.why() === 1 && b.state() === 8 && b.why() === 2, [a.state(), a.why(), b.state(), b.why()]); check('nobody there any more', a.peer(c1) === 0 && b.peer(c2) === 0);
  r = await join(air, b, a, true); check('and again, the other way round', !r, r); await air.pass(300); check('the channels are still open', a.peer(c1) === 1 && b.peer(c2) === 1); air.peers[2].cut(); await air.pass(60000); check('a gap that stays', a.state() === 8 && a.why() === 3 && b.state() === 8, [a.state(), a.why()]);
}
// A stranger who speaks the language badly on purpose. Whatever comes, the wire stays whole and its memory small.
async function hostile() {
  var kinds = {}, rounds = 0, n, i, air, p, a, b, dc, c, m, most = 0, t;
  async function victim() { air = new F.Air({ latency: 1 }); p = pair(air, 'chrome', 'chrome'); a = p[0]; b = p[1]; c = a.open('chat'); a.open('files'); await join(air, a, b, false); dc = air.peers[1].dc; air.peers[1].dc.onmessage = function () { }; }
  function put(l) { dc.send(new Uint8Array(l).buffer); }
  var bad1 = [['a letter', function () { dc.send('hello'); }], ['nothing', function () { put([]); }], ['too long', function () { dc.send(new Uint8Array(16388).buffer); }], ['another kind', function () { put([10, 1, 1]); }], ['a group that nobody asked for', function () { put([8, 1, 2]); }], ['something to pass on that can\'t be', function () { put([9, 1, 8, 1]); }], ['nothing to pass on', function () { put([9, 1]); }], ['a second hello', function () { put([0, 76, 87, 1]); }], ['a channel beyond the last', function () { put([1, 8, 0, 97]); }], ['a bad name', function () { put([1, 0, 0, 46, 46, 47]); }], ['no name', function () { put([1, 0, 0]); }], ['opened twice', function () { put([1, 0, 0, 97]); put([1, 0, 1, 98]); }], ['one name twice', function () { put([1, 0, 0, 97]); put([1, 1, 1, 97]); }], ['closing what isn\'t open', function () { put([2, 5, 0]); }], ['a short ping', function () { put([5, 1]); }], ['credit for more than was sent', function () { put([1, 0, 0, 99, 104, 97, 116]); put([4, c, 1, 200, 0, 0, 0]); }], ['more than there is room for', function () { put([1, 0, 0, 99, 104, 97, 116]); m = new Uint8Array(16387); m[0] = 3; m[1] = c; m[2] = 1; for (var k = 0; k < 9; k++) dc.send(m.buffer); }], ['empty messages without end', function () { put([1, 0, 0, 99, 104, 97, 116]); for (var k = 0; k < 17000; k++) put([3, c, 1]); }], ['too many a second', function () { for (var k = 0; k < 4100; k++) put([6, 0, 0, 0, 0]); }], ['data for a channel he doesn\'t have', function () { put([3, c, 1, 5]); }]];
  for (t of bad1) { await victim(); t[1](); await air.pass(50); check('hostile: ' + t[0], a.state() === 8 && a.why() === W.WHY.RULES && a.peer(c) === 0, [a.state(), a.why()]); }
  await victim(); put([7, 0]); await air.pass(50); check('goodbye', a.state() === 8 && a.why() === 2);
  // another version
  air = new F.Air({ latency: 1 }); p = pair(air, 'chrome', 'chrome'); a = p[0]; b = p[1]; a.act(1); await air.pass(3000); b.take(a.text()); b.act(3); await air.pass(3000); air.peers[1].dc.onopen = function () { air.peers[1].dc.send(new Uint8Array([0, 76, 87, 9]).buffer); }; a.take(b.text()); await air.pass(1000); check('another version', a.why() === W.WHY.VERSION, a.why());
  for (n = 0; n < 500; n++) {
    await victim(); if (rnd(3)) put([1, rnd(8), rnd(256), 99, 104, 97, 116]);
    for (i = 0; i < 120 && a.state() === 7; i++) {
      m = [rnd(8), rnd(9), rnd(3)]; for (t = rnd(12) ? rnd(9) : rnd(9000); t > 0; t--) m.push(rnd(3) ? 97 + rnd(26) : rnd(256)); if (m[0] === 0 && rnd(20)) m[0] = 3; if (m[0] === 7 && rnd(30)) m[0] = 1; if (m[0] === 3 && rnd(4)) { m[1] = c; m[2] = 1; } if (m[0] === 5 || m[0] === 6) m.length = rnd(9) ? 5 : m.length; if (m[0] === 2 && rnd(2)) m.length = 3; put(m); rounds++;
      if (rnd(6) === 0) await air.pass(3);
      if (rnd(9) === 0) { while (a.next(c) >= 0 && rnd(4)) { t = a.next(c); if (a.recv(c).length !== t) check('length', false); } a.send(c, bytes(rnd(50))); a.peer(c); }
      if (rnd(40) === 0) { a.close(c); c = a.open('chat'); }
    }
    await air.pass(5); kinds[a.state() + ':' + a.why()] = (kinds[a.state() + ':' + a.why()] || 0) + 1; for (i = t = 0; i < 8; i++) while (a.next(i) >= 0) t += a.recv(i).length + 8; most = Math.max(most, t);
    if (a.state() !== 7 && a.state() !== 8) check('fuzz: state', false, a.state());
    a.hangUp(); a.act(1); await air.pass(2500); if (a.state() !== 3) check('fuzz: usable afterwards', false, [a.state(), a.why()]);
  }
  check('fuzz: memory stays small', most <= 2 * 131072 + 1000, most); check('fuzz: the rules were broken, and kept', kinds['8:6'] > 50 && rounds > 3000, kinds); return rounds;
}
// More than two: one invites, and is in the middle.
function all(l) { return l.every(function (x) { return x; }); }
function text(s) { return new Uint8Array(Buffer.from(s)); }
function heard(w, c) { return drain(w, c).map(function (b) { return Buffer.from(b).toString(); }).join('|'); }
function people(w) { for (var i = 0, l = []; i < W.PEOPLE; i++) if (w.who(i)[0] === 7) l.push(i); return l; }
async function party(n, latency) { // n Lanterns, all with "chat" open to everybody
  var air = new F.Air({ latency: latency || 20 }), styles = ['chrome', 'firefox', 'safari', 'chrome', 'firefox', 'safari', 'chrome'], l = [], i, k, r;
  for (i = 0; i < n; i++) { l.push(W.create(air.cfg(styles[i]))); for (k = 0; k < W.PEOPLE; k++) if (l[i].open('chat', k) !== k * 8) check('a channel for each', false, [i, k]); }
  for (i = 1; i < n; i++) { r = await join(air, l[0], l[i], i % 2 === 0); if (r) check('party: ' + i + ' joins', false, r); }
  await air.pass(300); return { air: air, l: l };
}
async function group() {
  var p = await party(4), air = p.air, l = p.l, a = l[0], b = l[1], c = l[2], d = l[3], e, i, k, n, m, r, was, sent;
  check('four: everybody sees everybody', all(l.map(function (w) { return people(w).length === 3; })), l.map(people)); check('four: and has the channel', all(l.map(function (w) { return w.peer(0) + w.peer(8) + w.peer(16) === 3 && w.peer(24) === 0; })));
  check('guests know that they are guests', all([b, c, d].map(function (w) { return (w.flags() & 64) !== 0; })) && !(a.flags() & 64)); check('who is passed on is known', b.who(0)[2] === 0 && b.who(1)[2] === 64 && a.who(1)[2] === 0);
  l.forEach(function (w, i) { for (var k = 0; k < 5; k++) if (w.peer(k * 8)) w.send(k * 8, text('from ' + i)); }); await air.pass(200);
  r = l.map(function (w) { return [heard(w, 0), heard(w, 8), heard(w, 16)].sort().join(); }); check('each hears the three others', r.join(' ') === 'from 1,from 2,from 3 from 0,from 2,from 3 from 0,from 1,from 3 from 0,from 1,from 2', r);
  await air.pass(9000); check('how long there and back, also past the middle', Math.abs(b.who(0)[3] - 40) < 5 && Math.abs(b.who(1)[3] - 80) < 5, [b.who(0), b.who(1)]);
  // from guest to guest: in order, whole, and only as much as is read
  b.open('files', 1); c.open('files', 1); await air.pass(200); n = 0; while (b.send(9, bytes(16384, n)) > 0) n++; await air.pass(500); check('a guest who doesn\'t read stops the other guest', n === 7 && b.send(9, bytes(16384)) === 0, n); check('and nobody else', b.send(8, text('x')) > 0 && b.send(0, text('y')) > 0);
  await air.pass(200); m = drain(c, 9); check('all of it is there', m.length === 7 && m.every(function (x, i) { return x.length === 16384 && x[77] === i; })); await air.pass(200); check('and there is room again', b.send(9, bytes(16384)) > 0); heard(c, 8); heard(a, 0);
  sent = []; r = []; for (i = 0; i < 300; i++) { m = bytes(rnd(900)); if (b.send(9, m) > 0) sent.push(m); if (rnd(4) === 0) { await air.pass(rnd(60)); r = r.concat(drain(c, 9)); } } await air.pass(500); r = r.concat(drain(c, 9)).slice(1); check('in order', r.length === sent.length && r.every(function (x, i) { return Buffer.compare(Buffer.from(x), Buffer.from(sent[i])) === 0; }), [r.length, sent.length]);
  // who may invite, and how many there can be
  b.act(1); await air.pass(3000); check('a guest can\'t invite', b.state() === 7 && b.text() === ''); was = c.who(1)[4];
  for (i = 4; i < 6; i++) { e = W.create(air.cfg('chrome')); for (k = 0; k < 5; k++) e.open('chat', k); l.push(e); r = await join(air, a, e, false); check('one more', !r, r); }
  await air.pass(300); check('six', all(l.map(function (w) { return people(w).length === 5; })), l.map(people)); check('no more than that', (a.flags() & 128) !== 0); a.act(1); await air.pass(3000); check('and no invitation either', a.state() === 7 && a.text() === '');
  // one leaves, somebody else comes: the place is the same, the person isn't
  i = 5; c.send(8, text('last words')); c.hangUp(); await air.pass(300); check('one leaves: all know', all([a, b, d, l[4], l[5]].map(function (w) { return people(w).length === 4; })) && c.state() === 8 && people(c).length === 0, l.map(people)); check('what it said is still there', heard(b, 8) === 'last words'); check('and why', b.who(1)[0] === 8 && b.who(1)[1] === W.WHY.LEFT);
  was = b.who(1)[4]; e = W.create(air.cfg('safari')); for (k = 0; k < 5; k++) e.open('chat', k); a.act(1); await air.pass(3000); check('an invitation while others are there', a.state() === 3 && people(a).length === 4 && a.send(0, text('hm')) > 0); a.act(6); check('called off: the others stay', a.state() === 7 && people(a).length === 4);
  r = await join(air, a, e, true); await air.pass(300); check('somebody else in that place', !r && b.who(1)[0] === 7 && b.who(1)[4] !== was && b.peer(8) === 1 && b.next(8) === -1, [r, b.who(1), was]); e.send(0, text('new here')); await air.pass(200); check('is heard', all([0, 1, 2, 3, 4].map(function (k) { return heard(a, k * 8) === (k === 1 ? 'new here' : ''); })));
  // an invitation that leads to nothing doesn't disturb the others
  a.act(16 + 1); await air.pass(300); check('shown out by the one in the middle', e.state() === 8 && e.why() === W.WHY.LEFT && people(a).length === 4 && people(b).length === 4); air.o.joined = false; r = await join(air, a, e, false); await air.pass(45000); check('no way to a sixth: the others stay', a.state() === 7 && people(a).length === 4 && a.who(1)[0] === 8 && a.who(1)[1] === W.WHY.NO_WAY, [a.state(), a.who(1)]); air.o.joined = true;
  // not to be heard any more
  b.act(16 + 2); await air.pass(200); check('one guest doesn\'t want another one', b.who(2)[0] === 8 && people(b).length === 3 && people(d).length === 3 && people(a).length === 4, [people(b), people(d)]);
  a.hangUp(); await air.pass(300); check('the one in the middle leaves: it is over for all', all([b, d, l[4], l[5]].map(function (w) { return w.state() === 8 && w.why() === W.WHY.LEFT && people(w).length === 0; })), l.map(function (w) { return [w.state(), w.why()]; }));
  b.act(1); await air.pass(3000); check('a guest from before can invite now', b.state() === 3); b.act(5); r = await join(air, d, b, false); await air.pass(200); check('and the other way round', !r && people(d).join() === '0' && people(b).join() === '0' && (b.flags() & 64) !== 0 && !(d.flags() & 64), [r, people(d), people(b)]);
}
// One guest is a stranger's program, and sends the others what it likes, past the middle.
async function rude() {
  var n, i, k, p, l, dc, m, t, ends = 0, sent = 0, muted = 0, ok = true;
  for (n = 0; n < 160; n++) {
    p = await party(4, 1); l = p.l; dc = p.air.peers[1].dc; p.air.peers[1].dc.onmessage = function () { };
    for (i = 0; i < 80 && !dc.pc.closed; i++) { m = [9, rnd(5), rnd(30) ? 1 + rnd(7) : rnd(256), rnd(9), rnd(3)]; for (t = rnd(12) ? rnd(9) : rnd(9000); t > 0; t--) m.push(rnd(3) ? 97 + rnd(26) : rnd(256)); try { dc.send(new Uint8Array(m).buffer); sent++; } catch (e) { break; } if (rnd(5) === 0) await p.air.pass(2); }
    await p.air.pass(20); if (l[0].who(0)[0] === 8) ends++; if (l[2].who(1)[0] === 8) muted++;
    // the three others notice nothing
    k = l[2].who(1)[0] === 7 && l[2].who(2)[0] !== 7 ? 1 : 2; for (i = 1; i < 5; i++) if (l[2].who(i)[0] === 7 && l[2].peer(i * 8)) l[2].send(i * 8, text('still here')); l[2].send(0, text('still here')); l[3].send(0, text('still here')); await p.air.pass(20);
    if (heard(l[0], 8) !== 'still here' || heard(l[0], 16) !== 'still here' || l[2].state() !== 7 || l[3].state() !== 7 || [8, 16, 24].map(function (c) { return heard(l[3], c); }).join().indexOf('still here') < 0) ok = false;
  }
  check('rude: the others go on', ok); check('rude: such a guest is not heard any more, or shown out', ends > 20 && muted > 60, [ends, muted]);
  // too much at once: the middle doesn't keep it
  p = await party(3, 1); l = p.l; dc = p.air.peers[1].dc; Object.defineProperty(p.air.peers[2].dc, 'bufferedAmount', { value: 3500000 }); dc.send(new Uint8Array([9, 2, 3, 0, 1, 9]).buffer); await p.air.pass(20); check('rude: a full line to one is the end for the other', l[0].who(0)[0] === 8 && l[0].who(0)[1] === W.WHY.RULES && l[0].who(1)[0] === 7, [l[0].who(0), l[0].who(1)]);
  // the one in the middle is the stranger
  for (t of [[8], [8, 0], [8, 1, 1], [8, 1, 2, 2], [8, 1, 0], [8, 1, 2, 3, 4, 5, 6]]) { p = await party(2, 1); p.air.peers[0].dc.send(new Uint8Array(t).buffer); await p.air.pass(20); check('a group that can\'t be: ' + t, p.l[1].state() === 8 && p.l[1].why() === W.WHY.RULES, [p.l[1].state(), p.l[1].why()]); }
  for (n = 0; n < 150; n++) {
    p = await party(2, 1); l = p.l[1]; dc = p.air.peers[0].dc;
    for (i = 0; i < 100 && l.state() === 7; i++) { m = rnd(6) ? [9, 1 + rnd(5), rnd(30) ? 1 + rnd(7) : rnd(256), rnd(9), rnd(3)] : [8, 1]; if (m[0] === 8) for (k = 2; k < 6; k++) { if (rnd(2)) m.push(k); } else for (t = rnd(9); t > 0; t--) m.push(97 + rnd(26)); dc.send(new Uint8Array(m).buffer); sent++; if (rnd(4) === 0) await p.air.pass(2); if (rnd(20) === 0) for (k = 0; k < 5; k++) { drain(l, k * 8); l.send(k * 8, bytes(20)); } }
    await p.air.pass(10); if (l.state() !== 7 && l.state() !== 8) check('rude middle: state', false, l.state()); l.hangUp(); l.act(1); await p.air.pass(3000); if (l.state() !== 3) check('rude middle: usable afterwards', false, l.state());
  }
  return sent;
}
(async function () {
  var n = 0; try { await meet(); await talk(); await group(); n = await hostile() + await rude(); } catch (e) { bad++; console.log('FAIL ' + (e && e.stack || e)); }
  console.log('the wire: ' + good + ' of ' + (good + bad) + ' checks passed; ' + n + ' hostile messages');
  process.exit(bad ? 1 : 0);
})();
