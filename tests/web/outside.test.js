'use strict';
// The helper that serves a folder with a game to the window "Porthole" (relay/outside.js), and what relay.js says about it.
var http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), O = require('../../relay/outside.js'), R = require('../../relay/relay.js'), good = 0, bad = 0;
function check(what, ok, got) { if (ok) good++; else { bad++; console.log('FAIL ' + what + (got === undefined ? '' : ': ' + JSON.stringify(got))); } }
var top = path.join(__dirname, '../../build/tmp-outside-' + process.pid), dir = path.join(top, 'game'), PAGE = 'http://127.0.0.1:9';
process.on('exit', function () { fs.rmSync(top, { recursive: true, force: true }); });
fs.mkdirSync(path.join(dir, 'data/deep'), { recursive: true }); fs.writeFileSync(path.join(top, 'secret.txt'), 'secret'); fs.mkdirSync(path.join(top, 'game2')); fs.writeFileSync(path.join(top, 'game2/x.txt'), 'neighbour');
fs.writeFileSync(path.join(dir, 'index.html'), 'the game'); fs.writeFileSync(path.join(dir, 'a b+ü.txt'), 'odd name'); fs.writeFileSync(path.join(dir, 'game.wasm'), Buffer.from([0, 97, 115, 109])); fs.writeFileSync(path.join(dir, 'empty.dat'), '');
fs.writeFileSync(path.join(dir, 'data/index.html'), 'inner'); var big = Buffer.alloc(3 << 20); for (var i = 0; i < big.length; i++) big[i] = i * 7 + (i >> 8); fs.writeFileSync(path.join(dir, 'data/big.img'), big);
var linked = false; try { fs.symlinkSync(top, path.join(dir, 'out'), 'junction'); linked = true; } catch (e) { }
function ask(port, url, head, method) {
  return new Promise(function (yes) {
    var rq = http.request({ host: '127.0.0.1', port: port, path: url, method: method || 'GET', headers: Object.assign({ Host: '127.0.0.1:' + port }, head), agent: false }, function (r) { var l = []; r.on('data', function (d) { l.push(d); }); r.on('end', function () { yes({ code: r.statusCode, head: r.headers, body: Buffer.concat(l) }); }); });
    rq.on('error', function (e) { yes({ code: 0, head: {}, body: Buffer.from(e.message) }); }); rq.end();
  });
}
(async function () {
  check('a good folder', O.wrong(dir) === null); check('no folder', /no folder/.test(O.wrong(path.join(top, 'nothing')))); check('a file', /not a folder/.test(O.wrong(path.join(top, 'secret.txt'))));
  check('no first page', /no host.html or index.html/.test(O.wrong(path.join(top, 'game2')))); check('a named page', O.wrong(dir, 'data/index.html') === null && /no x.html/.test(O.wrong(dir, 'x.html')));
  var s = await new Promise(function (yes) { O.start({ folder: dir, page: PAGE }, yes); }), p = s.port, r;
  // what it gives
  r = await ask(p, '/~lantern/', { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'iframe' }); check('our page, for the frame', r.code === 200 && /"\/index\.html", "http:\/\/127\.0\.0\.1:9"/.test(r.body) && r.head['cross-origin-resource-policy'] === 'cross-origin', r.code);
  check('only Lantern may frame it', r.head['content-security-policy'] === "frame-ancestors 'self' " + PAGE && r.head['cross-origin-embedder-policy'] === 'require-corp');
  r = await ask(p, '/'); check('the first page', r.code === 200 && String(r.body) === 'the game' && r.head['content-type'] === 'text/html; charset=utf-8' && r.head['cross-origin-resource-policy'] === 'same-origin' && r.head['x-content-type-options'] === 'nosniff');
  r = await ask(p, '/data/?x=1'); check('a folder with a page', String(r.body) === 'inner'); r = await ask(p, '/data'); check('a folder is no file', r.code === 404);
  r = await ask(p, '/a%20b+%C3%BC.txt'); check('an odd name', String(r.body) === 'odd name'); r = await ask(p, '/game.wasm'); check('the type of a program', r.head['content-type'] === 'application/wasm');
  r = await ask(p, '/empty.dat'); check('an empty file', r.code === 200 && r.body.length === 0 && r.head['content-length'] === '0'); r = await ask(p, '/data/big.img'); check('a big file', r.body.equals(big)); var tag = r.head.etag;
  r = await ask(p, '/data/big.img', { 'If-None-Match': tag }); check('not again', r.code === 304 && !r.body.length); r = await ask(p, '/data/big.img', null, 'HEAD'); check('only the head', r.code === 200 && r.head['content-length'] === String(big.length) && !r.body.length);
  for (var t of [['bytes=0-9', 0, 9], ['bytes=1000000-', 1000000, big.length - 1], ['bytes=-100', big.length - 100, big.length - 1], ['bytes=5-99999999', 5, big.length - 1]]) { r = await ask(p, '/data/big.img', { Range: t[0] }); check('a part, ' + t[0], r.code === 206 && r.head['content-range'] === 'bytes ' + t[1] + '-' + t[2] + '/' + big.length && r.body.equals(big.subarray(t[1], t[2] + 1)), r.head['content-range']); }
  r = await ask(p, '/data/big.img', { Range: 'bytes=99999999-' }); check('a part beyond the end', r.code === 416); r = await ask(p, '/data/big.img', { Range: 'bytes=0-9', 'If-Range': '"old"' }); check('a part of an older file', r.code === 200 && r.body.length === big.length); r = await ask(p, '/data/big.img', { Range: 'bytes=0-1,5-6' }); check('several parts: the whole', r.code === 200);
  // whom it refuses
  for (var h of ['localhost:' + p, 'evil.example:' + p, '127.0.0.1', '127.0.0.1:' + (p + 1), '127.0.0.1.evil.example']) { r = await ask(p, '/', { Host: h }); check('called ' + h, r.code === 421, r.code); }
  for (h of [{ Origin: 'http://evil.example' }, { Origin: 'null' }, { Origin: PAGE }, { 'Sec-Fetch-Site': 'cross-site' }, { 'Sec-Fetch-Site': 'same-site', 'Sec-Fetch-Dest': 'image' }, { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'iframe' }]) { r = await ask(p, '/index.html', h); check('asked by ' + JSON.stringify(h), r.code === 403, r.code); }
  r = await ask(p, '/~lantern/', { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'script' }); check('our page is no script', r.code === 403);
  for (h of ['POST', 'PUT', 'DELETE', 'OPTIONS']) { r = await ask(p, '/index.html', null, h); check(h, r.code === 405, r.code); }
  check('still there', fs.readFileSync(path.join(dir, 'index.html'), 'utf8') === 'the game');
  // nothing outside of the folder
  for (h of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/..%5csecret.txt', '/data/../../secret.txt', '/data/%2e%2e/%2e%2e/secret.txt', '/../game2/x.txt', '//secret.txt', '/' + encodeURIComponent(path.join(top, 'secret.txt')), '/index.html::$DATA', '/index.html%00.txt', '/%', '/out/secret.txt', '/out/game2/x.txt', '/~lantern/../../secret.txt', '/....//secret.txt']) { r = await ask(p, h); check('out by ' + h, (r.code === 404 || r.code === 400) && !/secret$|neighbour/.test(String(r.body)), [r.code, String(r.body).slice(0, 40)]); }
  if (!linked) console.log('(no link could be made here, so that way out was not tried)');
  s.close();
  // the page of Lantern itself
  var html = '<script type="application/json" id="info">{"a":1}</scr' + 'ipt>';
  function lantern(o) { return new Promise(function (yes) { var sv = R.start({ html: html, outside: o }, async function (l) { var a = await ask(l.port, '/', { Host: '127.0.0.1:' + l.port }); sv.close(); yes(a); }); }); }
  r = await lantern({ url: 'http://127.0.0.1:8931/~lantern/', name: 'A </script> name' }); check('Lantern knows of it', /"outside":\{"url":"http:\/\/127\.0\.0\.1:8931\/~lantern\/","name":"A \\u003c\/script> name"\}/.test(r.body), String(r.body)); check('and may show it, nothing else', /; frame-src http:\/\/127\.0\.0\.1:8931;/.test(r.head['content-security-policy']) && r.head['cross-origin-embedder-policy'] === 'require-corp' && /default-src 'none'/.test(r.head['content-security-policy']));
  r = await lantern(null); check('without a game nothing of this', !/outside/.test(r.body) && !/frame-src/.test(r.head['content-security-policy']) && !r.head['cross-origin-embedder-policy']);
  console.log('a folder for the porthole: ' + good + ' checks passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
