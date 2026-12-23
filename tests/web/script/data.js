// URL, search parameters, encodings, blobs, headers, requests and responses, aborting, clones, events without a tree.
// Everything here exists in Node too: that is how the expected values were checked.
var u = new URL('https://user:pw@Shop.Example:8080/a/./b/../c%20d?x=1&y=2#top');
eq('href', u.href, 'https://user:pw@shop.example:8080/a/c%20d?x=1&y=2#top');
eq('parts', [u.protocol, u.host, u.hostname, u.port, u.pathname, u.search, u.hash, u.origin, u.username, u.password], ['https:', 'shop.example:8080', 'shop.example', '8080', '/a/c%20d', '?x=1&y=2', '#top', 'https://shop.example:8080', 'user', 'pw']);
eq('toString', String(u), u.href);
eq('toJSON', JSON.stringify({ u: u }), '{"u":"' + u.href + '"}');
u.port = '443'; eq('default port vanishes', u.host, 'shop.example');
u.port = ''; u.hash = ''; eq('hash removed', u.href, 'https://user:pw@shop.example/a/c%20d?x=1&y=2');
u.username = ''; u.password = ''; u.pathname = 'x y/z'; eq('path set', u.pathname, '/x%20y/z');
u.search = 'q=\u00e9'; eq('search set', u.search, '?q=%C3%A9');
u.host = 'other.example:99'; eq('host set', [u.hostname, u.port], ['other.example', '99']);
u.hostname = 'third.example'; eq('hostname set', u.host, 'third.example:99');
u.protocol = 'http'; eq('protocol set', u.protocol, 'http:');
u.protocol = 'mailto'; eq('protocol to a strange one', u.protocol, 'http:');
eq('relative', new URL('../y?z', 'http://h.example/a/b/c').href, 'http://h.example/a/y?z');
eq('base object', new URL('q', new URL('http://h.example/a/b')).href, 'http://h.example/a/q');
throws('no base', function () { new URL('/x'); }, 'TypeError');
throws('no arguments', function () { new URL(); }, 'TypeError');
throws('without new', function () { URL('http://a'); }, 'TypeError');
throws('href to nonsense', function () { u.href = 'nonsense'; }, 'TypeError');
eq('canParse', [URL.canParse('http://a.example'), URL.canParse('x'), URL.canParse('x', 'http://a.example')], [true, false, true]);
eq('tag', Object.prototype.toString.call(u), '[object URL]');
u = new URL('http://h.example/?a=1&b=2&a=3');
eq('searchParams', [u.searchParams.get('a'), u.searchParams.getAll('a'), u.searchParams.get('c'), u.searchParams.has('b')], ['1', ['1', '3'], null, true]);
ok('same object', u.searchParams === u.searchParams);
u.searchParams.append('c', 'x y&z'); eq('append writes back', u.href, 'http://h.example/?a=1&b=2&a=3&c=x+y%26z');
u.searchParams.delete('a'); eq('delete writes back', u.search, '?b=2&c=x+y%26z');
u.search = '?k=v'; eq('search changes the parameters', u.searchParams.get('k'), 'v');
u.searchParams.delete('k'); eq('nothing left', u.href, 'http://h.example/');

var p = new URLSearchParams('?a=1&b=%20x+y&&c&=d&%zz=1');
eq('parsed', Array.from(p), [['a', '1'], ['b', ' x y'], ['c', ''], ['', 'd'], ['%zz', '1']]);
eq('text', p.toString(), 'a=1&b=+x+y&c=&=d&%25zz=1');
eq('size', p.size, 5);
eq('from object', String(new URLSearchParams({ a: 1, b: 'two' })), 'a=1&b=two');
eq('from pairs', String(new URLSearchParams([['x', '1'], ['x', '2']])), 'x=1&x=2');
eq('from map', String(new URLSearchParams(new Map([['m', 'n']]))), 'm=n');
eq('from parameters', String(new URLSearchParams(p)), String(p));
throws('bad pair', function () { new URLSearchParams([['x']]); }, 'TypeError');
p = new URLSearchParams('z=1&a=2&z=3&b=4');
p.sort(); eq('sorted, stable', String(p), 'a=2&b=4&z=1&z=3');
p.set('z', '9'); eq('set', String(p), 'a=2&b=4&z=9');
p.set('n', 0); eq('set new', String(p), 'a=2&b=4&z=9&n=0');
var seen = [];
p.forEach(function (v, k, o) { seen.push(k + v + (o === p)); });
eq('forEach', seen, ['a2true', 'b4true', 'z9true', 'n0true']);
eq('keys and values', [Array.from(p.keys()).join(), Array.from(p.values()).join()], ['a,b,z,n', '2,4,9,0']);
eq('has with a value', [p.has('a', '3'), p.has('a', '2')], [false, true]);
eq('escapes', String(new URLSearchParams({ q: "~!*()'-._\u20ac" })), 'q=%7E%21*%28%29%27-._%E2%82%AC');

eq('btoa', [btoa(''), btoa('a'), btoa('ab'), btoa('abc'), btoa('\xff\xfe')], ['', 'YQ==', 'YWI=', 'YWJj', '//4=']);
eq('atob', [atob('YQ=='), atob('YWI'), atob(' Y W J j '), atob('')], ['a', 'ab', 'abc', '']);
throws('btoa of wide text', function () { btoa('\u20ac'); }, 'InvalidCharacterError');
throws('atob of nonsense', function () { atob('a'); }, 'InvalidCharacterError');
throws('atob with bad padding', function () { atob('ab=c'); }, 'InvalidCharacterError');

var enc = new TextEncoder(), dec = new TextDecoder();
eq('encoded', enc.encode('a\u00e9\u20ac\ud83d\ude00'), [97, 195, 169, 226, 130, 172, 240, 159, 152, 128]);
eq('lone surrogate', enc.encode('\ud800'), [239, 191, 189]);
ok('Uint8Array', enc.encode('') instanceof Uint8Array);
(function () {
  var b = new Uint8Array(5), r = enc.encodeInto('a\u20ac\u20ac', b);
  eq('encodeInto', [r.read, r.written, Array.from(b)], [2, 4, [97, 226, 130, 172, 0]]);
})();
eq('decoded', dec.decode(new Uint8Array([97, 195, 169, 240, 159, 152, 128])), 'a\u00e9\ud83d\ude00');
eq('malformed', dec.decode(new Uint8Array([97, 255, 98, 195])), 'a\ufffdb\ufffd');
eq('mark skipped', dec.decode(new Uint8Array([239, 187, 191, 65])), 'A');
eq('mark kept', new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array([239, 187, 191, 65])), '\ufeffA');
throws('fatal', function () { new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array([255])); }, 'TypeError');
throws('unknown label', function () { new TextDecoder('nope'); }, 'RangeError');
eq('names', [new TextDecoder().encoding, new TextDecoder('latin1').encoding, new TextDecoder(' UTF8 ').encoding, new TextDecoder('utf-16').encoding], ['utf-8', 'windows-1252', 'utf-8', 'utf-16le']);
eq('windows-1252', new TextDecoder('latin1').decode(new Uint8Array([0xe9, 0x80, 0x41])), '\u00e9\u20acA');
eq('utf-16', new TextDecoder('utf-16le').decode(new Uint8Array([0x41, 0, 0xac, 0x20])), 'A\u20ac');
(function () {
  var d = new TextDecoder(), s = '';
  [[0xe2], [0x82], [0xac, 0x41], [0xf0, 0x9f]].forEach(function (b) { s += d.decode(new Uint8Array(b), { stream: true }); });
  eq('in pieces', s, '\u20acA');
  eq('rest', d.decode(), '\ufffd');
})();
eq('part of a buffer', dec.decode(new Uint8Array([1, 65, 66, 2]).subarray(1, 3)), 'AB');
eq('whole buffer', dec.decode(new Uint8Array([65, 66]).buffer), 'AB');

var h = new Headers({ 'Content-Type': 'text/plain', 'X-One': ' 1 ' });
h.append('x-one', '2');
eq('headers', [h.get('content-type'), h.get('X-ONE'), h.get('none'), h.has('x-one')], ['text/plain', '1, 2', null, true]);
eq('sorted', Array.from(h), [['content-type', 'text/plain'], ['x-one', '1, 2']]);
h.set('X-One', 'z'); h.delete('Content-Type'); eq('set, delete', Array.from(h.entries()), [['x-one', 'z']]);
throws('bad name', function () { h.set('a b', '1'); }, 'TypeError');
throws('bad value', function () { h.set('a', '1\n2'); }, 'TypeError');
eq('headers from pairs', new Headers([['a', '1'], ['a', '2']]).get('a'), '1, 2');
eq('headers from headers', new Headers(h).get('x-one'), 'z');

var b = new Blob(['ab', new Uint8Array([99, 100]), new Blob(['e\u20ac'])], { type: 'Text/Plain' });
eq('blob', [b.size, b.type], [8, 'text/plain']);
eq('slice', [b.slice(1, 3).size, b.slice(-3).size, b.slice(2, 1).size, b.slice(0, 1, 'x/y').type, b.slice().type], [2, 3, 0, 'x/y', '']);
var f = new File(['xyz'], 'n.txt', { type: 'text/plain', lastModified: 5 });
eq('file', [f.name, f.size, f.lastModified, f instanceof Blob, Object.prototype.toString.call(f)], ['n.txt', 3, 5, true, '[object File]']);
throws('blob of text', function () { new Blob('abc'); }, 'TypeError');

var fd = new FormData();
fd.append('a', 1); fd.append('a', 'two'); fd.append('f', new Blob(['q']), 'q.bin');
eq('form data', [fd.get('a'), fd.getAll('a'), fd.has('b'), fd.get('b'), fd.get('f').name, fd.get('f') instanceof File], ['1', ['1', 'two'], false, null, 'q.bin', true]);
fd.set('a', 'x'); fd.delete('f'); eq('form data entries', Array.from(fd), [['a', 'x']]);

var ac = new AbortController(), log = [];
ac.signal.addEventListener('abort', function (e) { log.push(e.type, ac.signal.aborted, ac.signal.reason.name); });
ac.signal.onabort = function () { log.push('on'); };
eq('not aborted', [ac.signal.aborted, ac.signal.reason], [false, undefined]);
ac.abort(); ac.abort(); eq('aborted once', log, ['abort', true, 'AbortError', 'on']);
throws('throwIfAborted', function () { ac.signal.throwIfAborted(); }, 'AbortError');
eq('abort with a reason', AbortSignal.abort('why').reason, 'why');
throws('signals are not made', function () { new AbortSignal(); }, 'TypeError');
(function () {
  var a = new AbortController(), s = AbortSignal.any([a.signal, new AbortController().signal]), r = [s.aborted];
  a.abort('z');
  eq('any', r.concat(s.aborted, s.reason), [false, true, 'z']);
})();

var o = { n: 1, d: new Date(5), m: new Map([[1, { x: 2 }]]), s: new Set([3]), a: [1, , 3], r: /a/gi, t: new Uint8Array([1, 2]), e: new RangeError('boo'), u: undefined };
o.self = o;
var c = structuredClone(o);
ok('clone is another', c !== o && c.self === c && c.m !== o.m);
eq('clone', [c.n, c.d.getTime(), c.m.get(1).x, c.s.has(3), c.a.length, 1 in c.a, c.r.source + c.r.flags, Array.from(c.t), c.e.name, c.e.message, 'u' in c], [1, 5, 2, true, 3, false, 'agi', [1, 2], 'RangeError', 'boo', true]);
throws('functions are not cloned', function () { structuredClone({ f: function () {} }); }, 'DataCloneError');
throws('symbols are not cloned', function () { structuredClone(Symbol('x')); }, 'DataCloneError');
(function () { var a = {}, r = structuredClone([a, a]); ok('shared parts stay shared', r[0] === r[1] && r[0] !== a); })();
var ex = new DOMException('msg', 'NotFoundError');
eq('DOMException', [ex.name, ex.message, ex.code, ex instanceof Error, DOMException.NOT_FOUND_ERR, new DOMException('x').name, new DOMException('x').code], ['NotFoundError', 'msg', 8, true, 8, 'Error', 0]);

var et = new EventTarget(), el = [];
function on(e) { el.push(e.type); }
et.addEventListener('x', on); et.addEventListener('x', on);
et.addEventListener('x', { handleEvent: function (e) { el.push('object ' + (e.target === et)); } });
et.addEventListener('x', function () { el.push('once'); }, { once: true });
et.dispatchEvent(new Event('x')); et.dispatchEvent(new Event('x')); et.removeEventListener('x', on); et.dispatchEvent(new Event('x'));
eq('event target', el, ['x', 'object true', 'once', 'x', 'object true', 'object true']);
(function () {
  var ac = new AbortController(), n = 0;
  et.addEventListener('y', function () { n++; }, { signal: ac.signal });
  et.dispatchEvent(new Event('y')); ac.abort(); et.dispatchEvent(new Event('y'));
  eq('listener with a signal', n, 1);
})();
et.addEventListener('c', function (e) { e.preventDefault(); });
eq('cancelled', [et.dispatchEvent(new Event('n')), et.dispatchEvent(new Event('c')), et.dispatchEvent(new Event('c', { cancelable: true }))], [true, true, false]);
throws('not an event', function () { et.dispatchEvent('x'); }, 'TypeError');
class Own extends EventTarget { constructor() { super(); this.z = 1; } }
ok('subclass', new Own() instanceof EventTarget && new Own().z === 1);
eq('custom event', [new CustomEvent('q', { detail: { a: 1 } }).detail.a, new CustomEvent('q').detail], [1, null]);

var rq = new Request('http://h.example/p', { method: 'post', headers: { A: 'b' }, body: 'text' });
eq('request', [rq.method, rq.url, rq.headers.get('a'), rq.headers.get('content-type'), rq.bodyUsed], ['POST', 'http://h.example/p', 'b', 'text/plain;charset=UTF-8', false]);
throws('GET with a body', function () { new Request('http://h.example/', { body: 'x' }); }, 'TypeError');
throws('address with a password', function () { new Request('http://a:b@h.example/'); }, 'TypeError');
throws('bad method', function () { new Request('http://h.example/', { method: 'a b' }); }, 'TypeError');
var rs = new Response('{"a":[1]}', { status: 201, statusText: 'Made', headers: { 'content-type': 'application/json' } });
eq('response', [rs.status, rs.ok, rs.statusText, rs.type, rs.url, rs.redirected], [201, true, 'Made', 'default', '', false]);
throws('status', function () { new Response('', { status: 99 }); }, 'RangeError');
throws('204 has no body', function () { new Response('x', { status: 204 }); }, 'TypeError');
eq('error response', [Response.error().type, Response.error().status], ['error', 0]);
eq('redirect', [Response.redirect('http://h.example/x').status, Response.redirect('http://h.example/x', 301).headers.get('location')], [302, 'http://h.example/x']);

function wait(ms) { return new Promise(function (d) { setTimeout(d, ms); }); }
(async function () {
  var two = rs.clone();
  eq('json', await rs.json(), { a: [1] });
  eq('used', [rs.bodyUsed, two.bodyUsed], [true, false]);
  await rejects('read twice', rs.text(), 'TypeError');
  eq('clone text', await two.text(), '{"a":[1]}');
  throws('clone after use', function () { rs.clone(); }, 'TypeError');
  eq('Response.json', await Response.json({ b: 1 }).text(), '{"b":1}');
  eq('its type', Response.json(1).headers.get('content-type'), 'application/json');
  await rejects('bad json', new Response('{').json(), 'SyntaxError');
  eq('blob text', await b.text(), 'abcde\u20ac');
  eq('blob bytes', new Uint8Array(await b.slice(0, 2).arrayBuffer()), [97, 98]);
  eq('response blob', (await new Response(b).blob()).type, 'text/plain');
  eq('response of parameters', await new Response(new URLSearchParams('a=1')).text(), 'a=1');
  eq('request text', await rq.text(), 'text');
  var m = new Response(fd);
  ok('multipart type', /^multipart\/form-data; ?boundary=/.test(m.headers.get('content-type')));
  var back = await m.formData();
  eq('form data back', Array.from(back), [['a', 'x']]);
  back = await new Response('a=1&b=+', { headers: { 'content-type': 'application/x-www-form-urlencoded' } }).formData();
  eq('form back', Array.from(back), [['a', '1'], ['b', ' ']]);
  var file = new FormData();
  file.append('up', new File(['a\r\nb'], 'my "file".txt', { type: 'text/css' }));
  back = (await new Response(file).formData()).get('up');
  eq('file back', [back.size, back.type, await back.text()], [4, 'text/css', 'a\r\nb']);
  var parts = [], rd = new Response('stream').body.getReader();
  for (;;) { var r = await rd.read(); if (r.done) break; parts.push(dec.decode(r.value)); }
  eq('reader', parts.join(''), 'stream');
  eq('no body', new Response().body, null);

  var ch = new MessageChannel(), got = await new Promise(function (done) { ch.port1.onmessage = function (e) { done(e.data); }; ch.port2.postMessage({ hi: [1] }); });
  eq('message', got, { hi: [1] });
  ch.port1.close();

  var order = [];
  setTimeout(function () { order.push('timer'); }, 0);
  queueMicrotask(function () { order.push('micro'); });
  Promise.resolve().then(function () { order.push('promise'); });
  order.push('now');
  await wait(20);
  eq('order', order, ['now', 'micro', 'promise', 'timer']);
  eq('timer arguments', await new Promise(function (d) { setTimeout(function (a, b) { d([a, b]); }, 1, 'p', 'q'); }), ['p', 'q']);
  var n = 0;
  await new Promise(function (d) { var id = setInterval(function () { if (++n === 3) { clearInterval(id); d(); } }, 1); });
  clearTimeout(setTimeout(function () { ok('a cleared timer ran', false); }, 1));
  await wait(20);
  eq('interval ended', n, 3);

  await rejects('fetch with an aborted signal', fetch('data:,x', { signal: AbortSignal.abort() }), 'AbortError');
  eq('fetch data', await (await fetch('data:text/plain,hello%20you')).text(), 'hello you');
  eq('fetch base64', await (await fetch('data:application/json;base64,eyJhIjoxfQ==')).json(), { a: 1 });
  eq('type of data', (await fetch('data:text/css,x')).headers.get('content-type'), 'text/css');
  eq('timeout signal', await new Promise(function (d) { var s = AbortSignal.timeout(2); s.onabort = function () { d(s.reason.name); }; }), 'TimeoutError');
  eq('random', crypto.getRandomValues(new Uint8Array(4)).length, 4);
  ok('uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(crypto.randomUUID()));
  throws('too much random', function () { crypto.getRandomValues(new Uint8Array(65537)); }, 'QuotaExceededError');
  var t = performance.now();
  ok('clock', typeof t === 'number' && performance.now() >= t);
  ok('reached the end', true);
})().catch(function (e) { ok('unexpected: ' + (e && e.stack || e), false); });
