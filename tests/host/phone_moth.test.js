'use strict';
// Moth on a phone, the whole way: Moth in the machine - host/net.js - host/app.js - the channel - the program of the Android app in its stand-in
// (android.js) - web servers of our own on 127.0.0.1 that play the internet. Nothing leaves this computer; the app believes it speaks with public addresses.
//   node tests/host/phone_moth.test.js [-v] [--shot FILE]
var http = require('http'), https = require('https'), path = require('path'), A = require('../../tools/apk.js'), DEX = require('../../tools/dex.js'), D = require('./dex_check.js'), PH = require('./android.js'), certificate = require('../web/certificate.js').certificate, args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, good = 0, bad = 0, seen = [];
process.chdir(path.join(__dirname, '../..'));
var BIG = Array.from({ length: 60000 }, function (_, i) { return 'line ' + i + ' of a very long text file\n'; }).join(''), pair = certificate('safe.test');
function answer(q, r) {
  var body = ''; q.on('data', function (d) { body += d; }); q.on('end', function () {
    seen.push(q.method + ' ' + q.url + ' ' + q.headers.host);
    if (q.url === '/style.css') { r.setHeader('Content-Type', 'text/css'); r.end('h1 { color: #306020; margin-top: 90px }'); }
    else if (q.url === '/big.txt') { r.setHeader('Content-Type', 'text/plain'); r.end(BIG); }
    else if (q.url === '/cut') { r.setHeader('Content-Length', '5000'); r.write('<title>Cut</title><p>the beginning'); setTimeout(function () { q.socket.destroy(); }, 100); }
    else if (q.url === '/send') { r.setHeader('Content-Type', 'text/html'); r.end('<title>Send</title><form method=post action=/much><input type=hidden name=w id=w></form><script>document.getElementById("w").value = new Array(2000001).join("m"); document.forms[0].submit()</script>'); }
    else if (q.url === '/ask') { r.setHeader('Content-Type', 'text/html'); r.end('<title>Ask</title><p id=a>asking</p><script>fetch("/big.txt").then(function (r) { return r.text(); }).then(function (t) { document.getElementById("a").textContent = t.length + " letters fetched"; });</script>'); }
    else if (q.url === '/much') r.end(body.length + ' bytes arrived');
    else { r.setHeader('Content-Type', 'text/html'); r.end('<title>Out there</title><link rel=stylesheet href=/style.css><h1>A page from outside</h1><p>' + q.method + ' ' + (q.socket.encrypted ? 'secretly' : 'openly') + ' ' + body + '<form method=post action=/sent><input name=w value="hello out there" autofocus></form>'); }
  });
}
function check(what, got, want) { var ok = want instanceof RegExp ? want.test(got) : got === want; if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '\n  got  ' + String(got).slice(0, 400) + '\n  want ' + want)); }
var guard = setTimeout(function () { console.log('FAIL the test hangs'); process.exit(1); }, 110000), plain = http.createServer(answer), safe = https.createServer({ cert: pair.cert, key: pair.key }, answer);
plain.listen(0, '127.0.0.1', function () { safe.listen(0, '127.0.0.1', function () {
  require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
    if (err) { console.log(err.message); process.exit(1); }
    var p = new PH.Phone(D.read(DEX.assemble(A.program())), 35, { 'index.html': Buffer.from('x') }, 7), a = PH.page(), n, h; p.live = true; p.trust = [pair.cert];
    p.names = { 'site.test': ['93.184.216.34'], 'safe.test': ['93.184.216.35'], 'other.test': ['93.184.216.35'], 'lan.test': ['192.168.1.1'], 'closed.test': ['93.184.216.36'] }; p.routes = { '93.184.216.34:80': plain.address().port, '93.184.216.35:443': safe.address().port, '93.184.216.36:80': 'refused' };
    p.start(); p.load(a.ear);
    n = require('../../host/net.js').create({ system: img.system, relay: { line: a.line } }); h = new (require('../../host/headless.js').Headless)(img, { limit: 100000, net: n }); h.m.look = n.outside ? 1024 : 0;
    function pump(ms) { return new Promise(function (done) { var end = Date.now() + ms; (function step() { var r = h.m.run(20); if (Date.now() >= end || r === null) done(); else if (r === 0) setImmediate(step); else setTimeout(step, 4); })(); }); } // real time, so that this process can carry the bytes
    function key(k, m) { h.key(k, m); return pump(60); }
    async function until(test, ms) { var end = Date.now() + (ms || 12000); while (!test() && Date.now() < end) await pump(60); }
    async function go(u, ms) { await key('l', 2); h.type(u); await key('Enter'); await pump(ms || 700); }
    async function text() { h.click(990, 640); await pump(60); h.clip = null; await key('a', 2); await key('c', 2); await until(function () { return h.clip; }, 6000); return h.clip || ''; }
    async function says(what, want, ms) { var end = Date.now() + (ms || 9000), t = await text(); while (!want.test(t) && Date.now() < end) { await pump(300); t = await text(); } check(what, t, want); }
    (async function () {
      await pump(1500); await key('Escape'); await pump(300); h.click(58, 678); await pump(400); h.type('moth'); await key('Enter'); await pump(1800);
      await says('the start page says that it works', /Real web sites work here, too/); check('and nobody was asked for anything yet', p.lookups.length + p.calls.length + p.started, 0);
      await go('site.test/'); await until(function () { return seen.indexOf('GET /style.css site.test') >= 0; }); await says('a page from outside', /A page from outside[\s\S]*GET openly/);
      if (args.indexOf('--shot') >= 0) h.shot(args[args.indexOf('--shot') + 1]);
      await key('Tab'); await key('Enter'); await until(function () { return seen.indexOf('POST /sent site.test') >= 0; }); await says('a form goes out', /POST openly w=hello\+out\+there/);
      await go('https://safe.test/'); await says('with TLS', /GET secretly/); check('checked by name', p.shook.host + ' ' + p.shook.names, 'safe.test HTTPS');
      await go('site.test/ask', 900); await says('fetch() of a page', new RegExp(BIG.length + ' letters fetched'));
      await go('site.test/cut', 900); await says('a connection that breaks', /the beginning/);
      await go('site.test/send', 600); await until(function () { return seen.indexOf('POST /much site.test') >= 0; }, 20000); await says('two megabytes go out by themselves', /2000002 bytes arrived/);
      await go('site.test/big.txt', 1500); await says('a long text, whole', /^line 0 of[\s\S]*line 59999 of a very long text file\s*$/, 15000);
      await go('https://other.test/', 900); await says('a certificate for somebody else', /The certificate of other\.test cannot be trusted \(it is not made out to this name\)/);
      await go('lan.test/', 900); await says('private addresses are refused', /lan\.test is at a private address\. Lantern only connects to public ones/); await go('closed.test/', 900); await says('nobody listens there', /closed\.test refused the connection/);
      await go('nobody.test/', 900); await says('a name that nobody has', /nobody\.test was not found/); p.cards = { lo: p.cards.lo }; await go('nobody.test/x', 900); await says('offline', /This phone is not connected to the internet/);
      await go('almanac.example/', 900); await says('the built-in internet is still here', /Welcome to the Almanac/); check('only the two servers were called', p.calls.every(function (c) { return p.routes[c] !== undefined; }) && p.calls.join().indexOf('192.168') < 0, true);
      check('nothing crashed', String(h.halted || p.crashed || h.output.some(function (l) { return /^crash|MEMORY CHECK/.test(l); })), 'false');
      p.on(p.main, 'onDestroy()V'); await until(function () { return !p.threads.length && !p.socks.size; }); check('the app is closed: all lines end', p.threads.length + p.socks.size, 0);
      if (bad) console.log(h.output.slice(-20).join('\n'));
      clearTimeout(guard); console.log('Moth in the Android app: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
    })().catch(function (e) { console.log('FAIL ' + e.stack); process.exit(1); });
  });
}); });
