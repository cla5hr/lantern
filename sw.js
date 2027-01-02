'use strict';
// Keeps the page of the web site in the browser, so that Lantern starts at once and without the internet. tools/site.js writes the
// check sum of the page into this file, so every version of the page has a worker of its own, and:
//   * a worker takes over only when it holds exactly its page, whole. A page cut short, or an older one that a server in between still
//     hands out, is refused; then the old version stays until the browser tries again;
//   * a new version is fetched in the background while the old one runs, and is there at the next start. The page needs nothing after
//     it has loaded, so the one that runs is not disturbed;
//   * if the browser has thrown the page away, it comes from the internet as if there were no worker.
var HASH = '2fb84f326b0cae52e14acae81765f66505132947944d38f255b639c01e8839f3', PAGE = self.registration.scope, NAMES = 'lantern-page-' + PAGE + '#', NAME = NAMES + HASH;      // with the address: another folder of this site may have a Lantern, too

function hex(b) { var u = new Uint8Array(b), s = '', i; for (i = 0; i < u.length; i++) s += (u[i] < 16 ? '0' : '') + u[i].toString(16); return s; }
function get(url, how) { // the page from there, if it is the right one
  return fetch(url, { cache: how }).then(function (r) {
    if (!r.ok) throw new Error('answer ' + r.status);
    return r.arrayBuffer();
  }).then(function (b) {
    return crypto.subtle.digest('SHA-256', b).then(function (d) { if (hex(d) !== HASH) throw new Error('not this version'); return b; });
  });
}
function keep() {
  return caches.open(NAME).then(function (c) {
    return c.match(PAGE).then(function (r) {
      if (r) return null;
      // First what the browser has just loaded, so that nothing is loaded twice; then past its memory; then past that of the servers in between.
      return get(PAGE, 'force-cache').catch(function () { return get(PAGE, 'reload'); }).catch(function () { return get(PAGE + 'index.html?' + HASH, 'reload'); })
        .then(function (b) { return c.put(PAGE, new Response(b, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); });
    });
  }).catch(function (e) { return caches.delete(NAME).then(function () { throw e; }); });
}
self.addEventListener('install', function (e) { e.waitUntil(keep().then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) {
    return Promise.all(l.filter(function (n) { return n.indexOf(NAMES) === 0 && n !== NAME; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var q = e.request, at = q.url.split('#')[0].split('?')[0];
  if (q.mode !== 'navigate' || q.method !== 'GET' || (at !== PAGE && at !== PAGE + 'index.html')) return;
  e.respondWith(caches.open(NAME).then(function (c) { return c.match(PAGE); }).catch(function () { }).then(function (r) { return r || fetch(q); }));
});
