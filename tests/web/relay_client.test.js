'use strict';
// The whole way out: Moth in the machine - host/net.js - WebSocket - relay - a web server, all inside this process
// and on free ports of this computer. The relay is told that this server's address is allowed; nothing leaves.
//   node tests/web/relay_client.test.js [--check] [-v] [--shot FILE]
var http = require('http'), path = require('path'), R = require('../../relay/relay.js'), A = require('../../relay/addresses.js'), args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, good = 0, bad = 0, seen = [];
process.chdir(path.join(__dirname, '../..'));
var LINES = args.indexOf('--check') >= 0 ? 6000 : 60000; // two megabytes; a tenth of it with memory checks, which are slow
var BIG = Array.from({ length: LINES }, function (_, i) { return 'line ' + i + ' of a very long text file\n'; }).join(''), Native = global.WebSocket, BOMB = require('zlib').gzipSync(Buffer.alloc(60 << 20));
var site = http.createServer(function (q, r) {
  var body = ''; q.on('data', function (d) { body += d; }); q.on('end', function () {
    seen.push(q.method + ' ' + q.url + ' ' + (q.headers.host || '').replace(/:\d+$/, ''));
    if (q.url === '/style.css') { r.setHeader('Content-Type', 'text/css'); r.end('h1 { color: #306020; margin-top: 90px }'); }
    else if (q.url === '/big.txt') { r.setHeader('Content-Type', 'text/plain'); r.end(BIG); }
    else if (q.url === '/slow') { r.setHeader('Content-Type', 'text/html'); r.write('<title>Slow</title><p>first half'); setTimeout(function () { r.end(' second half'); }, 600); }
    else if (q.url === '/cut') { r.setHeader('Content-Length', '5000'); r.write('<title>Cut</title><p>the beginning'); setTimeout(function () { q.socket.destroy(); }, 100); }
    else if (q.url === '/greedy') { r.setHeader('Content-Type', 'text/html'); r.end('<title>Greedy</title><p>too much' + '123456'.replace(/./g, '<img src="/claim$&"><img src="/bomb$&">') + '<link rel=stylesheet href=/bomb.css>'); }
    else if (/^\/claim/.test(q.url)) { r.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': '60000000' }); r.write('x'); setTimeout(function () { q.socket.destroy(); }, 400); } // promises more than it sends
    else if (/^\/bomb/.test(q.url)) { r.writeHead(200, { 'Content-Type': /css/.test(q.url) ? 'text/css' : 'image/png', 'Content-Encoding': 'gzip', 'Content-Length': BOMB.length }); r.end(BOMB); }
    else if (q.url === '/send') { r.setHeader('Content-Type', 'text/html'); r.end('<title>Send</title><p id=s>sending<script>fetch("/much", { method: "POST", body: "x".repeat(3e6) }).then(r => r.text()).then(t => { document.getElementById("s").textContent = t; })</script>'); }
    else if (q.url === '/much') r.end(body.length + ' bytes arrived');
    else if (q.url === '/cut.zip') { r.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': '5000' }); r.write('PK'); setTimeout(function () { q.socket.destroy(); }, 100); }
    else { r.setHeader('Content-Type', 'text/html'); r.end('<title>Out there</title><link rel=stylesheet href=/style.css><h1>A page from outside</h1><p>' + q.method + ' ' + body + '<form method=post action=/sent><input name=w value="hello out there" autofocus></form>'); }
  });
});
function check(what, got, want) { var ok = want instanceof RegExp ? want.test(got) : got === want; if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '\n  got  ' + String(got).slice(0, 400) + '\n  want ' + want)); }
var guard = setTimeout(function () { console.log('FAIL the test hangs'); process.exit(1); }, 110000);
site.listen(0, '127.0.0.1', function () {
  var port = site.address().port;
  R.start({ html: '<html><script type="application/json" id="info">{}</script></html>', ports: [80, 443, port], refuse: function (a) { return a === '127.0.0.1' ? null : A.refuse(a); },
    lookup: function (h, o, cb) { if (h === 'gone.test') cb({ code: 'ENOTFOUND' }); else cb(null, [{ address: h === 'lan.test' ? '192.168.1.1' : '127.0.0.1' }]); } }, function (relay) {
    global.WebSocket = function (url, protocols) { return new Native(url, { protocols: protocols, headers: { Origin: 'http://127.0.0.1:' + relay.port } }); }; // a browser says where the page came from by itself
    require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
      if (err) { console.log(err.message); process.exit(1); }
      var h = new (require('../../host/headless.js').Headless)(img, { check: args.indexOf('--check') >= 0, limit: 100000, net: require('../../host/net.js').create({ system: img.system, relay: { token: relay.token, url: 'ws://127.0.0.1:' + relay.port + '/line' } }) });
      // Unlike elsewhere time has to pass for real here, so that this process can carry the bytes.
      function pump(ms) { return new Promise(function (done) { var end = Date.now() + ms; (function step() { var r = h.m.run(20); if (Date.now() >= end || r === null) done(); else if (r === 0) setImmediate(step); else setTimeout(step, 4); })(); }); }
      function key(k, m) { h.key(k, m); return pump(60); }
      async function until(test, ms) { var end = Date.now() + (ms || 12000); while (!test() && Date.now() < end) await pump(60); }
      async function go(u, ms) { await key('l', 2); h.type(u); await key('Enter'); await pump(ms || 700); }
      // Copies the page again and again until it says what is expected (with memory checks everything takes longer).
      async function says(what, want, ms) { var end = Date.now() + (ms || 9000), t = await text(); while (!want.test(t) && Date.now() < end) { await pump(300); t = await text(); } check(what, t, want); }
      async function text() { h.click(990, 640); await pump(60); h.clip = null; await key('a', 2); await key('c', 2); var t = Date.now(); await until(function () { return h.clip; }, 6000); if (Date.now() - t > 200) console.log('     (copying took ' + (Date.now() - t) + ' ms)'); return h.clip || ''; }
      (async function () {
        var S = 'site.test:' + port;
        await pump(1500); await key('Escape'); await pump(300); h.click(58, 678); await pump(400); h.type('moth'); await key('Enter'); await until(function () { return false; }, 1800);
        await go(S + '/'); await until(function () { return seen.indexOf('GET /style.css site.test') >= 0; }); await pump(400);
        await says('a page from outside', /A page from outside[\s\S]*GET/); check('asked for by name', seen[0], 'GET / site.test'); check('and its style sheet', seen.indexOf('GET /style.css site.test') >= 0, true);
        if (args.indexOf('--shot') >= 0) h.shot(args[args.indexOf('--shot') + 1]);
        await key('Tab'); await key('Enter'); await until(function () { return seen.indexOf('POST /sent site.test') >= 0; }); await pump(500);
        await says('a form goes out', /POST w=hello\+out\+there/);
        await go(S + '/slow', 1500); await says('a page in two halves', /first half second half/);
        await go(S + '/cut', 900); await says('a connection that breaks', /the beginning/);
        await go(S + '/send', 600); await until(function () { return seen.indexOf('POST /much site.test') >= 0; }, 20000); check('three megabytes go out by themselves', seen.indexOf('POST /much site.test') >= 0, true); await says('and arrive whole', /3000000 bytes arrived/); // no key is pressed meanwhile: that would wake the browser
        await go(S + '/greedy', 900); await until(function () { return seen.indexOf('GET /bomb.css site.test') >= 0 && seen.indexOf('GET /claim6 site.test') >= 0; }); await says('answers bigger than the memory', /too much/);
        await go(S + '/cut.zip', 900); await go('almanac.example/folder-that-is-not-there', 500); await go('file:///home/Downloads/', 900); await says('half a file is not saved as a whole one', /^(?![\s\S]*cut\.zip)[\s\S]*Downloads/);
        await go('lan.test/', 900); await says('private addresses are refused', /private/);
        await go('gone.test/', 900); await says('names that do not exist', /gone\.test/);
        await go('almanac.example/', 900); await says('the built-in internet is still here', /Welcome to the Almanac/);
        await go(S + '/big.txt', 1500); await says('a long text, whole', new RegExp('^line 0 of[\\s\\S]*line ' + (LINES - 1) + ' of a very long text file\\s*$'), 15000);
        check('nothing crashed', h.halted || h.output.some(function (l) { return /^crash|MEMORY CHECK/.test(l); }), false);
        if (bad) console.log(h.output.slice(-20).join('\n'));
        clearTimeout(guard); relay.close(); site.close(); site.closeAllConnections();
        console.log('out through the relay: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
      })().catch(function (e) { console.log('FAIL ' + e.stack); process.exit(1); });
    });
  });
});
