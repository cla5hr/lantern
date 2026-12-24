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
  // things from the internet: without cookies where the browser knows how, else not at all
  for (h of [['Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', 'credentialless'], ['Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0', 'credentialless'], ['Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', 'require-corp']])
    for (var u of ['/', '/~lantern/', '/none']) { r = await ask(p, u, { 'User-Agent': h[0] }); check('policy of ' + u + ' for ' + h[0].slice(-14), r.head['cross-origin-embedder-policy'] === h[1], r.head['cross-origin-embedder-policy']); }
  s.close();
  // a shelf: a folder with many such folders
  var rack = path.join(top, 'shelf'), ports = path.join(rack, 'ports.json');
  function thing(n, f, t) { fs.mkdirSync(path.join(rack, n), { recursive: true }); if (f) fs.writeFileSync(path.join(rack, n, f), t || n); }
  function shelve(port) { return new Promise(function (yes) { O.startShelf({ folder: rack, port: port, page: PAGE }, function (l, notes) { yes({ list: l, notes: notes, stop: function () { return Promise.all(l.map(function (e) { return new Promise(e.close); })); } }); }); }); }
  function free() { return new Promise(function (yes) { var v = http.createServer().listen(0, '127.0.0.1', function () { var n = v.address().port; v.close(function () { yes(n < 60000 ? n : 40000 + n % 9000); }); }); }); }
  function saved() { return JSON.parse(fs.readFileSync(ports, 'utf8')); }
  check('no shelf', /no folder/.test(O.noShelf(path.join(top, 'nothing')))); check('a file is no shelf', /not a folder/.test(O.noShelf(path.join(top, 'secret.txt'))));
  fs.mkdirSync(rack); check('an empty shelf is all right', O.noShelf(rack) === null); var from = await free(), a = await shelve(from); check('nothing on it', a.list.length === 0 && a.notes.length === 0 && !fs.existsSync(ports)); await a.stop();
  thing('chess', 'index.html'); thing('Bridge', 'host.html'); thing('empty'); thing('.hidden', 'index.html'); fs.writeFileSync(path.join(rack, 'index.html'), 'loose'); fs.writeFileSync(path.join(rack, 'chess/name.txt'), ' Chess for two \nmore');
  a = await shelve(from); var l = a.list; check('what lies on it, in order', l.map(function (e) { return e.name; }).join() === 'Bridge,Chess for two', l);
  check('says what it left out', a.notes.length === 1 && /empty/.test(a.notes[0]) && /index\.html/.test(a.notes[0]), a.notes);
  check('each has an address of its own', l[0].port !== l[1].port && l.every(function (e) { return e.url === 'http://127.0.0.1:' + e.port + '/~lantern/' && e.port >= from; }), l);
  r = await ask(l[1].port, '/'); check('and its own files', String(r.body) === 'chess'); r = await ask(l[1].port, '/../Bridge/host.html'); check('not those of its neighbour', r.code === 404); r = await ask(l[1].port, '/', { Origin: 'http://127.0.0.1:' + l[0].port }); check('the neighbour may not read it', r.code === 403);
  var chess = l[1].port, bridge = l[0].port; await a.stop();
  thing('Alpha', 'index.html'); a = await shelve(from); l = a.list; check('a new one before the others takes nobody\'s address, because saves hang on it', l.length === 3 && l[0].key === 'Alpha' && l[1].port === bridge && l[2].port === chess && l[0].port !== bridge && l[0].port !== chess, l); await a.stop();
  fs.renameSync(path.join(rack, 'chess'), path.join(top, 'away')); thing('Dice', 'index.html'); a = await shelve(from); check('nor does it get that of one that is away', a.list.every(function (e) { return e.port !== chess; }) && saved().chess === chess, a.list); await a.stop();
  fs.renameSync(path.join(top, 'away'), path.join(rack, 'chess')); a = await shelve(from + 100); check('back again, and with another first number', a.list.filter(function (e) { return e.key === 'chess'; })[0].port === chess, a.list); await a.stop();
  var busy = http.createServer().listen(chess, '127.0.0.1'); await new Promise(function (yes) { busy.on('listening', yes); }); a = await shelve(from); check('an address that is taken: left out and said, not given another', a.list.length === 3 && a.list.every(function (e) { return e.key !== 'chess'; }) && a.notes.some(function (t) { return t.indexOf('Chess for two') >= 0 && t.indexOf(chess) >= 0; }) && saved().chess === chess, a.notes); await a.stop(); await new Promise(function (yes) { busy.close(yes); });
  busy = http.createServer().listen(from + 200, '127.0.0.1'); await new Promise(function (yes) { busy.on('listening', yes); }); thing('Echo', 'index.html'); a = await shelve(from + 200); check('a new one goes on to the next free number', a.list.filter(function (e) { return e.key === 'Echo'; })[0].port > from + 200, a.list); await a.stop(); await new Promise(function (yes) { busy.close(yes); });
  thing('zz-last', 'index.html'); fs.writeFileSync(path.join(rack, 'zz-last/name.txt'), 'aardvark'); a = await shelve(from); check('in the order of the names that are shown', a.list[0].name === 'aardvark' && a.list[1].name === 'Alpha', a.list.map(function (e) { return e.name; })); await a.stop(); fs.rmSync(path.join(rack, 'zz-last'), { recursive: true });
  var was = fs.readFileSync(ports, 'utf8'); for (var t2 of ['{"chess": 89', '[1]', '{"chess": "x"}', '{"chess": 80}', '{"chess": 9000, "Dice": 9000}']) { fs.writeFileSync(ports, t2); check('a damaged list of addresses is not written over: ' + t2, /ports\.json/.test(O.noShelf(rack)) && fs.readFileSync(ports, 'utf8') === t2, O.noShelf(rack)); } fs.writeFileSync(ports, was); check('and a good one is fine', O.noShelf(rack) === null, O.noShelf(rack));
  // the whole helper, started as the user does
  var html, pg = path.join(top, 'page.html'); fs.writeFileSync(pg, html = '<script type="application/json" id="info">{"a":1}</scr' + 'ipt>'); from = await free();
  function helper(args) { return new Promise(function (yes) { var c = require('child_process').spawn(process.execPath, [path.join(__dirname, '../../relay/relay.js'), '--page', pg, '--port', String(from)].concat(args)), o = ''; function more(d) { o += d; if (/Stop with Ctrl/.test(o)) setTimeout(function () { yes({ out: o, end: function () { return new Promise(function (y) { c.on('exit', y); c.kill(); }); } }); }, 50); } c.stdout.on('data', more); c.stderr.on('data', more); c.on('exit', function (n) { yes({ out: o, code: n, end: function () { } }); }); }); }
  a = await helper(['--shelf', rack]); r = await ask(from, '/', { Host: '127.0.0.1:' + from }); check('--shelf: all are in the page', /"name":"Alpha"/.test(r.body) && /"name":"Chess for two"/.test(r.body) && (String(r.body).match(/~lantern/g) || []).length === 5, String(r.body)); check('and are named in the black window', /Alpha/.test(a.out) && /Chess for two/.test(a.out) && /empty/.test(a.out), a.out); await a.end();
  a = await helper(['--game', path.join(rack, 'chess')]); r = await ask(from, '/', { Host: '127.0.0.1:' + from }); check('--game as before', /"outside":\[\{"url":"http:\/\/127\.0\.0\.1:(\d+)\/~lantern\/","name":"Chess for two"\}\]/.test(r.body) && String(r.body).indexOf(':' + (from + 1) + '/~lantern/') > 0, String(r.body)); await a.end();
  a = await helper(['--game', path.join(rack, 'chess'), '--shelf', rack]); check('not both', a.code === 2, a); a = await helper(['--shelf', path.join(top, 'nothing')]); check('--shelf without a folder', a.code === 1 && /no folder/.test(a.out), a);
  // the page of Lantern itself
  html = '<script type="application/json" id="info">{"a":1}</scr' + 'ipt>';
  function lantern(o) { return new Promise(function (yes) { var sv = R.start({ html: html, outside: o }, async function (l) { var a = await ask(l.port, '/', { Host: '127.0.0.1:' + l.port }); sv.close(); yes(a); }); }); }
  r = await lantern([{ url: 'http://127.0.0.1:8931/~lantern/', name: 'A </script> name' }]); check('Lantern knows of it', /"outside":\[\{"url":"http:\/\/127\.0\.0\.1:8931\/~lantern\/","name":"A \\u003c\/script> name"\}\]/.test(r.body), String(r.body)); check('and may show it, nothing else', /; frame-src http:\/\/127\.0\.0\.1:8931;/.test(r.head['content-security-policy']) && r.head['cross-origin-embedder-policy'] === 'require-corp' && /default-src 'none'/.test(r.head['content-security-policy']));
  r = await lantern([{ url: 'http://127.0.0.1:8931/~lantern/', name: 'a' }, { url: 'http://127.0.0.1:8935/~lantern/', name: 'b' }]); check('may show each of several', /; frame-src http:\/\/127\.0\.0\.1:8931 http:\/\/127\.0\.0\.1:8935;/.test(r.head['content-security-policy']), r.head['content-security-policy']);
  r = await lantern([]); check('an empty shelf is like none', !/outside/.test(r.body) && !/frame-src/.test(r.head['content-security-policy']) && !r.head['cross-origin-embedder-policy']);
  r = await lantern(null); check('without a game nothing of this', !/outside/.test(r.body) && !/frame-src/.test(r.head['content-security-policy']) && !r.head['cross-origin-embedder-policy']);
  console.log('a folder for the porthole: ' + good + ' checks passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
