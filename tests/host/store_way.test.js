'use strict';
// host/store.js: the two ways to the Store's shelf, against web servers of every kind: slow, cut, wrong, endless, that send elsewhere, that answer in the smallest pieces, and 3,000
// with changed bytes. And the rule that nothing but the list and packages can be asked for, at one address, and nothing before somebody asks.
var W = require('../../host/store.js'), HOME = require('../../host/link.js').HOME, good = 0, bad = 0, seed = 3;
function check(what, ok, more) { if (ok) good++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 400))); } }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 >>> 0; return (seed >>> 8) % n; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
var IS = W.IS, WHY = W.WHY, B = function (s) { return new Uint8Array(Buffer.from(s, 'latin1')); }, big = new Uint8Array(200000).map(function (x, i) { return i * 7 + (i >> 8); });
function clock() { var l = [], c = { now: 0, later: function (f, ms) { var t = { at: c.now + ms, f: f }; l.push(t); return t; }, stop: function (t) { l = l.filter(function (x) { return x !== t; }); }, waiting: function () { return l.length; }, go: function (ms) { var end = c.now + ms, n = 0, t; while (n++ < 100000) { t = l.filter(function (x) { return x.at <= end; }).sort(function (a, b) { return a.at - b.at; })[0]; if (!t) break; c.now = Math.max(c.now, t.at); c.stop(t); t.f(); } c.now = end; } }; return c; }
function bytes(s) { return s.part(0, s.have()); }
function same(a, b) { return Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0; }

// ---- over a line ----
function server(answer, piece, how) { // answer: bytes; how: {hold: never ends, fail, stall: nothing comes}
  var log = { opened: [], sent: '', closed: 0 }; how = how || {};
  return { log: log, open: function (host, port, flags, news) {
    var at = 0, state = how.fail ? 4 : 1, on = true, c; log.opened.push([host, port, flags]);
    c = { status: function () { return !on ? 0 : state === 2 && at >= answer.length && log.sent && !how.hold ? 3 : state; }, waiting: function () { return log.sent && !how.stall ? Math.min(piece, answer.length - at) : 0; }, close: function () { on = false; log.closed++; },
      send: function (b) { log.sent += Buffer.from(b).toString('latin1'); Promise.resolve().then(news); return b.length; }, recv: function (n) { if (!log.sent || how.stall || !on) return new Uint8Array(0); var k = Math.min(n, piece, answer.length - at), r = answer.slice(at, at + k); at += k; return r; } };
    c.start = function () { if (state === 1) state = 2; news(); }; log.start = c.start; news(); return c;
  } };
}
async function line(answer, piece, how, what, name) {
  var c = clock(), v = server(typeof answer === 'string' ? B(answer) : answer, piece || 1e9, how), s = W.create({ site: null, open: v.open, later: c.later, stop: c.stop }), i;
  s.ok = s.ask(what || 1, name); for (i = 0; i < 40 && s.state() & IS.BUSY; i++) { if (i === 1 && v.log.start) v.log.start(); c.go(1); await null; await null; }
  s.log = v.log; s.clock = c; s.why = s.state() >> 8 & 255; s.is = s.state() & 24; return s;
}
function H(len, more) { return 'HTTP/1.1 200 OK\r\nServer: x\r\n' + (len === null ? '' : 'Content-Length: ' + len + '\r\n') + (more || '') + '\r\n'; }
function all(a, b) { var o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }
function chunked(b) { var out = [], at = 0, k; while (at < b.length) { k = Math.min(1 + rnd(9000), b.length - at); out.push(Buffer.from(k.toString(16) + (rnd(2) ? '' : ';x=y') + '\r\n'), Buffer.from(b.subarray(at, at + k)), Buffer.from('\r\n')); at += k; } return new Uint8Array(Buffer.concat(out.concat([Buffer.from('0\r\nTrailer: 1\r\n\r\n')]))); }

(async function () {
  var c = clock(), s = W.create({ site: null, open: null, later: c.later, stop: c.stop }), v, i, n, r, f, log;
  check('no way, no question', s.can() === 0 && s.ask(1) === false && s.state() === 0 && c.waiting() === 0);
  v = server(B(''), 10); s = W.create({ site: null, open: v.open, later: c.later, stop: c.stop }); check('nobody asked: nothing happens', s.can() === IS.WAY && v.log.opened.length === 0 && c.waiting() === 0);
  ['', 'list', 'ants', '../ants-1', 'ants-0', 'ants-1.pack', 'ants-1/x', 'ants-1\r\nX: y', 'Ants-1', 'a-1', 'x'.repeat(30) + '-1', 'ants-12345', 'ants-1?x', 'ants%2f-1'].forEach(function (n) { check('no such name: ' + n, s.ask(2, n) === false); }); check('nor another thing', s.ask(3, 'ants-1') === false && s.ask(-1) === false && v.log.opened.length === 0);

  s = await line(all(B(H(big.length)), big)); check('the list', s.is === IS.HERE && same(bytes(s), big) && s.all() === big.length && s.log.closed === 1, [s.is, s.why, s.have()]);
  check('where it is asked for', JSON.stringify(s.log.opened) === JSON.stringify([[/\/\/([^\/]+)/.exec(HOME)[1], 443, 1]]) && s.log.sent.indexOf('GET ' + /[^\/]\/\/?[^\/]+(\/.*)$/.exec(HOME)[1] + 'store/list HTTP/1.1\r\n') === 0, s.log); check('and nothing about the user is said', /^GET [^\r]+\r\nHost: [^\r]+\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n$/.test(s.log.sent), s.log.sent);
  check('a part of it', same(s.part(100000, 50), big.subarray(100000, 100050)) && s.part(big.length - 5, 50).length === 5 && s.part(-1, 0).length === 0 && s.part(big.length + 9, 10).length === 0); s.ask(0); check('forgotten', s.have() === 0 && (s.state() & 28) === 0);
  s = await line(all(B(H(5)), B('hello')), 1, {}, 2, 'ants-3'); check('a package, byte by byte', s.is === IS.HERE && Buffer.from(bytes(s)).toString() === 'hello' && /store\/ants-3\.pack HTTP/.test(s.log.sent), [s.is, s.why, s.log.sent]);
  for (i = 0; i < 12; i++) { s = await line(all(B(H(null, 'Transfer-Encoding: chunked\r\n')), chunked(big)), [1e9, 7000, 1000 + i][i % 3], { hold: i & 1 }); check('in pieces of the server\'s own', s.is === IS.HERE && same(bytes(s), big), [i, s.is, s.why, s.have()]); }
  s = await line(all(B(H(null)), big)); check('until the end of the line', s.is === IS.HERE && same(bytes(s), big)); s = await line(all(B(H(big.length + 1)), big)); check('cut', s.is === IS.FAILED && s.why === WHY.CUT && s.have() === 0, [s.is, s.why]);
  s = await line(all(B(H(null, 'Transfer-Encoding: chunked\r\n')), chunked(big).subarray(0, 90000))); check('cut in the middle of a piece', s.is === IS.FAILED && s.why === WHY.CUT, [s.is, s.why]); s = await line(H(null).slice(0, 20)); check('cut in the head', s.is === IS.FAILED && s.why === WHY.CUT);
  s = await line('HTTP/1.1 404 Not Found\r\nContent-Length: 1\r\n\r\nx'); check('not there', s.why === WHY.GONE); s = await line('HTTP/1.1 301 Moved\r\nLocation: https://evil.example.org/\r\nContent-Length: 0\r\n\r\n'); check('sent elsewhere: no', s.is === IS.FAILED && s.log.opened.length === 1);
  s = await line(H(9000000)); check('too much is said', s.why === WHY.LARGE && s.have() === 0); s = await line(all(B(H(null)), new Uint8Array(4100000)), 1e9); check('too much comes', s.why === WHY.LARGE && s.have() === 0, [s.is, s.why, s.have()]); s = await line(all(B(H(null)), new Uint8Array(1600000)), 1e9, {}, 2, 'ants-1'); check('for a package less', s.why === WHY.LARGE);
  s = await line('SSH-2.0-x\r\n\r\n'); check('no web server', s.why === WHY.ODD); s = await line(new Uint8Array(20000).fill(65)); check('a head without an end', s.why === WHY.ODD); s = await line(H(3, 'Content-Encoding: gzip\r\n') + 'abc'); check('packed, though nobody wanted that', s.why === WHY.ODD); s = await line(H(null, 'Transfer-Encoding: chunked\r\n') + 'zz\r\n'); check('a length that is none', s.why === WHY.ODD); s = await line(H(null, 'Transfer-Encoding: chunked\r\n') + 'fffffffffff\r\n'); check('one that is too long', s.why === WHY.ODD);
  s = await line(H(0)); check('nothing at all', s.is === IS.HERE && s.have() === 0); s = await line('', 1, { fail: true }); check('no line', s.why === WHY.NET && s.log.closed === 1);
  s = await line(H(10), 1e9, { stall: true, hold: true }); check('silence', s.state() & IS.BUSY); s.clock.go(29000); check('for a while', s.state() & IS.BUSY); s.clock.go(2000); check('and then no more', (s.state() >> 8 & 255) === WHY.SLOW && s.log.closed === 1 && s.clock.waiting() === 0);
  c = clock(); v = server(all(B(H(big.length)), big), 1000, { hold: true }); s = W.create({ site: null, open: v.open, later: c.later, stop: c.stop }); s.ask(1); v.log.start(); s.ask(2, 'ants-1'); check('only one thing at a time', v.log.closed === 1 && v.log.opened.length === 2); s.ask(0); c.go(100); check('and never mind', v.log.closed === 2 && (s.state() & 28) === 0 && c.waiting() === 0, [v.log.closed, c.waiting()]);
  n = {}; for (i = 0; i < 3000; i++) { // any bytes: it always comes to an end, never holds more than it may, and throws nothing
    f = Buffer.from(i & 1 ? all(B(H(300)), big.subarray(0, 300)) : all(B(H(null, 'Transfer-Encoding: chunked\r\n')), chunked(big.subarray(0, 300)))); for (r = 1 + rnd(3); r--;) f[rnd(rnd(2) ? 90 : f.length)] = rnd(256); s = await line(new Uint8Array(f), 1 + rnd(200)); s.clock.go(40000); await null; r = s.state() & 28; n[r] = (n[r] || 0) + 1; if (r !== IS.HERE && r !== IS.FAILED || s.clock.waiting() || s.log.closed !== 1 || r === IS.FAILED && s.have()) { check('changed bytes', false, [i, r, s.clock.waiting(), s.log.closed]); break; }
  }
  check('3,000 servers with changed bytes', n[IS.HERE] > 300 && n[IS.FAILED] > 300, n);

  // ---- the browser's own way, on the web site ----
  function near(answer) { var c = clock(), s = W.create({ site: 'store/', open: function () { throw new Error('a line'); }, later: c.later, stop: c.stop, fetch: function (a, o) { log.push([a, o]); return typeof answer === 'function' ? answer(o) : Promise.resolve(answer); } }); log = []; s.clock = c; return s; }
  async function done(s, what, name) { s.ask(what || 1, name); for (var i = 0; i < 200 && s.state() & IS.BUSY; i++) await wait(1); s.is = s.state() & 24; s.why = s.state() >> 8 & 255; return s; }
  s = await done(near(new Response(big, { headers: { 'content-length': String(big.length) } }))); check('fetched', s.is === IS.HERE && same(bytes(s), big), [s.is, s.why]); check('from beside the page only', log.length === 1 && log[0][0] === 'store/list' && log[0][1].mode === 'same-origin' && log[0][1].credentials === 'omit' && log[0][1].redirect === 'error' && log[0][1].referrerPolicy === 'no-referrer', log);
  s = await done(near(new Response(big)), 2, 'ants-3'); check('a package', s.is === IS.HERE && log[0][0] === 'store/ants-3.pack'); s = await done(near(new Response('no', { status: 404 }))); check('404', s.why === WHY.GONE); s = await done(near(function () { return Promise.reject(new TypeError('Failed to fetch')); })); check('no internet', s.why === WHY.NET && s.clock.waiting() === 0);
  s = await done(near(new Response('abc', { headers: { 'content-length': '10' } }))); check('cut', s.why === WHY.CUT, s.why); s = await done(near(new Response(new Uint8Array(4100000)))); check('too much', s.why === WHY.LARGE && s.have() === 0); s = await done(near(new Response(big, { headers: { 'content-length': '10', 'content-encoding': 'gzip' } }))); check('packed on the way', s.is === IS.HERE && s.have() === big.length);
  s = near(function (o) { return new Promise(function (y, n) { o.signal.addEventListener('abort', function () { log.push('stopped'); n(new Error('abort')); }); }); }); s.ask(1); s.ask(0); await wait(5); check('stopped', log[1] === 'stopped' && (s.state() & 28) === 0); s.ask(1); s.clock.go(31000); await wait(5); check('silence', (s.state() >> 8 & 255) === WHY.SLOW);
  s = near(function () { throw new Error('no fetch here'); }); check('a browser without it', s.ask(1) && (s.state() >> 8 & 255) === WHY.NET);

  // ---- trying ----
  r = null; c = clock(); s = W.create({ site: null, later: c.later, stop: c.stop, test: function (f, then) { r = [f, then]; return !f.bad; } }); check('one can be tried', s.can() === IS.TEST && s.test('ants.pack', big) && (s.state() >> 16) === W.TRIED.BUSY && r[0].name === 'ants.pack'); check('not two', !s.test('bees.pack', big)); r[1]('keep'); check('kept', s.state() >> 16 === W.TRIED.KEEP); s.test('x', big); r[1]('back'); check('back', s.state() >> 16 === W.TRIED.BACK);
  s = W.create({ site: null, later: c.later, stop: c.stop, test: function () { return false; } }); check('it can not be tried now', !s.test('x', big) && s.state() >> 16 === W.TRIED.NO);
  console.log('store_way: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})();
