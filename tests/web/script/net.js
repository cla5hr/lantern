// fetch, Request, Response, Headers, XMLHttpRequest, scripts and images that load. The site is in memory: see script.js.
/*file /dir/data.txt
some data*/
/*file /dir/lib.js
window.lib = (window.lib || 0) + 1; window.order = (window.order || '') + (document.currentScript ? document.currentScript.id : '?');*/
/*file /dir/lib2.js
window.order = (window.order || '') + (document.currentScript ? document.currentScript.id : '?');*/
var step = Promise.resolve(), S = 'http://site.example';
function then(f) { step = step.then(f).catch(function (e) { ok('no error: ' + e, false); }); }
then(function () { return fetch('data.txt'); }); then(function (r) { eq('response', [r.ok, r.status, r.statusText, r.url, r.type, r.redirected, r.bodyUsed, r instanceof Response, r.headers.get('Content-TYPE')], [true, 200, 'OK', S + '/dir/data.txt', 'basic', false, false, true, 'text/html; charset=utf-8']); var c = r.clone(); return Promise.all([r.text(), c.text(), r]); });
then(function (a) { eq('text', [a[0], a[1], a[2].bodyUsed], ['some data', 'some data', true]); return rejects('body only once', a[2].text(), 'TypeError'); });
then(function () { return fetch('/json').then(function (r) { return r.json(); }); }); then(function (j) { eq('json', j, { list: [1, 2, 3], name: 'é' }); });
then(function () { return fetch('/bytes').then(function (r) { return r.arrayBuffer(); }); }); then(function (b) { eq('arrayBuffer', Array.from(new Uint8Array(b)), [0, 1, 2, 250, 255]); });
then(function () { return fetch('/bytes').then(function (r) { return r.blob(); }); }); then(function (b) { eq('blob', [b.size, b.type], [5, 'application/octet-stream']); });
then(function () { return fetch('/none'); }); then(function (r) { eq('404 is no error', [r.ok, r.status], [false, 404]); return r.text(); }); then(function (t) { eq('its text', t, 'nothing here'); });
then(function () { return fetch('/away'); }); then(function (r) { eq('redirect', [r.url, r.redirected, r.status], [S + '/json', true, 200]); return rejects('redirect: error', fetch('/away', { redirect: 'error' }), 'TypeError'); });

// methods and bodies; what the server saw comes back as "METHOD path|type|cookies|body"
document.cookie = 'ck=1; path=/';
then(function () { return fetch('/echo?a=b', { method: 'post', headers: { 'X-Test': 'yes' }, body: 'hello ü' }); }); then(function (r) { eq('own headers', [r.headers.get('x-method'), r.headers.get('x-got'), r.headers.get('set-cookie')], ['POST', 'yes', null]); return r.text(); });
then(function (t) { eq('post text', t, 'POST /echo?a=b|text/plain;charset=UTF-8|ck=1|hello ü'); ok('cookie arrived', document.cookie.indexOf('seen=1') >= 0); return fetch('/echo', { method: 'PUT', body: new URLSearchParams({ a: '1 2', b: '&' }) }).then(function (r) { return r.text(); }); });
then(function (t) { eq('put params', t, 'PUT /echo|application/x-www-form-urlencoded;charset=UTF-8|ck=1; seen=1|a=1+2&b=%26'); return fetch('/echo', { method: 'POST', headers: new Headers({ 'content-type': 'application/json' }), body: JSON.stringify({ x: 1 }) }).then(function (r) { return r.text(); }); });
then(function (t) { eq('post json', t.split('|').slice(1, 2).concat(t.split('|')[3]), ['application/json', '{"x":1}']); var f = new FormData(); f.append('k', 'v'); f.append('file', new Blob(['abc'], { type: 'text/css' }), 'n.css'); return fetch('/echo', { method: 'POST', body: f }).then(function (r) { return r.text(); }); });
then(function (t) { ok('multipart', /\|multipart\/form-data; ?boundary=/.test(t) && /name="k"\r\n\r\nv\r\n/.test(t) && /name="file"; filename="n\.css"\r\nContent-Type: text\/css\r\n\r\nabc\r\n/.test(t)); return fetch(new Request('/echo', { method: 'DELETE' })).then(function (r) { return r.text(); }); });
then(function (t) { eq('request', t.split('|')[0], 'DELETE /echo'); return rejects('GET with a body', new Promise(function (y) { y(fetch('/echo', { body: 'x' })); }), 'TypeError'); });
then(function () { return fetch('/echo', { method: 'HEAD' }); }); then(function (r) { return r.text().then(function (t) { eq('head', [t, r.headers.get('x-method')], ['', 'HEAD']); }); });

// other sites
then(function () { return fetch('http://other.example/open').then(function (r) { return r.text().then(function (t) { return [t, r.type]; }); }); }); then(function (t) { eq('allowed elsewhere', t, ['open to all', 'cors']); return rejects('closed elsewhere', fetch('http://other.example/closed'), 'TypeError'); });
then(function () { return fetch('http://other.example/closed', { mode: 'no-cors' }); }); then(function (r) { eq('opaque', [r.type, r.status, r.ok], ['opaque', 0, false]); return rejects('same-origin only', fetch('http://other.example/open', { mode: 'same-origin' }), 'TypeError'); });
then(function () { return rejects('bad address', new Promise(function (y) { y(fetch('http://[')); }), 'TypeError'); }); then(function () { return fetch('data:text/plain,a%20b').then(function (r) { return r.text(); }); }); then(function (t) { eq('data:', t, 'a b'); var u = URL.createObjectURL(new Blob(['in memory'])); return fetch(u).then(function (r) { return r.text(); }); }); then(function (t) { eq('blob:', t, 'in memory'); });

// stopping
then(function () { var c = new AbortController(), p = fetch('/slow', { signal: c.signal }); setTimeout(function () { c.abort(); }, 10); return rejects('abort', p, 'AbortError'); }); then(function () { return rejects('aborted before', fetch('/slow', { signal: AbortSignal.abort() }), 'AbortError'); }); then(function () { return rejects('timeout', fetch('/slow', { signal: AbortSignal.timeout(20) }), 'TimeoutError'); });

// XMLHttpRequest
then(function () {
  return new Promise(function (done) {
    var x = new XMLHttpRequest(), log = []; eq('xhr new', [x.readyState, x.status, x.responseText, x.response, XMLHttpRequest.DONE], [0, 0, '', '', 4]); throws('send first', function () { x.send(); }, 'InvalidStateError');
    x.onreadystatechange = function () { log.push(x.readyState); }; x.onload = function (e) { log.push('load', e.loaded, this === x); }; x.onloadend = function () { eq('xhr', log, [1, 2, 3, 4, 'load', 9, true]); eq('xhr done', [x.status, x.statusText, x.responseText, x.response, x.responseURL, x.getResponseHeader('content-type'), x.getResponseHeader('nope'), /content-length: 9/.test(x.getAllResponseHeaders())], [200, 'OK', 'some data', 'some data', S + '/dir/data.txt', 'text/html; charset=utf-8', null, true]); done(); };
    x.open('GET', 'data.txt'); x.send();
  });
});
function xhr(m, u, o, body) { return new Promise(function (done) { var x = new XMLHttpRequest(); x.open(m, u); for (var k in o) if (k === 'head') x.setRequestHeader('X-Test', o[k]); else x[k] = o[k]; x.onloadend = function () { done(x); }; ['error', 'abort', 'timeout'].forEach(function (n) { x['on' + n] = function () { x.what = n; }; }); x.send(body); if (o && o.stop) x.abort(); }); }
then(function () { return xhr('POST', '/echo', { head: 'h' }, 'b'); }); then(function (x) { eq('xhr post', [x.responseText, x.getResponseHeader('X-Got')], ['POST /echo|text/plain;charset=UTF-8|ck=1; seen=1|b', 'h']); return xhr('GET', '/json', { responseType: 'json' }); }); then(function (x) { eq('xhr json', x.response.list, [1, 2, 3]); throws('no responseText then', function () { x.responseText; }, 'InvalidStateError'); return xhr('GET', '/bytes', { responseType: 'arraybuffer' }); });
then(function (x) { eq('xhr bytes', [x.response instanceof ArrayBuffer, x.response.byteLength], [true, 5]); return xhr('GET', 'http://other.example/closed'); }); then(function (x) { eq('xhr closed', [x.what, x.status, x.readyState], ['error', 0, 4]); return xhr('GET', '/slow', { timeout: 20 }); }); then(function (x) { eq('xhr timeout', x.what, 'timeout'); return xhr('GET', '/slow', { stop: true }); }); then(function (x) { eq('xhr abort', [x.what, x.readyState], ['abort', 0]); });
then(function () { var x = new XMLHttpRequest(); x.open('GET', 'data.txt', false); x.send(); eq('xhr that waits', [x.status, x.responseText], [200, 'some data']); });

// scripts and images
function load(tag, set) { return new Promise(function (done) { var e = document.createElement(tag); for (var k in set) e[k] = set[k]; e.onload = function () { done('load'); }; e.onerror = function () { done('error'); }; if (tag !== 'img') document.body.appendChild(e); }); }
then(function () { return load('script', { src: 'lib.js', id: 'A' }); }); then(function (w) { eq('script', [w, window.lib, window.order, document.currentScript], ['load', 1, 'A', null]); return load('script', { src: '/missing.js' }); });
then(function (w) { eq('missing script', w, 'error'); window.order = ''; return Promise.all([load('script', { src: 'lib2.js', id: 'x', async: false }), load('script', { src: 'lib.js', id: 'y', async: false })]); }); then(function () { eq('in order', window.order, 'xy'); return load('img', { src: '/missing.png' }); }); then(function (w) { eq('missing image', w, 'error'); });
then(function () { var c = document.createElement('canvas'); c.width = 3; c.height = 2; return new Promise(function (y) { var i = new Image(); i.onload = function () { y(i); }; i.src = c.toDataURL(); }); }); then(function (i) { eq('image', [i.width, i.height, i.naturalWidth, i.naturalHeight, i.complete], [3, 2, 3, 2, true]); });
// a script put in as text runs at once; through innerHTML never
then(function () { var s = document.createElement('script'); s.textContent = 'window.now = 1'; document.body.appendChild(s); eq('inline script', window.now, 1); var d = document.createElement('div'); d.innerHTML = '<script>window.now = 2</' + 'script>'; document.body.appendChild(d); eq('innerHTML scripts stay quiet', window.now, 1); });
then(function () { ok('sendBeacon', navigator.sendBeacon('/echo', 'x')); });
