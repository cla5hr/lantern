#!/usr/bin/env node
'use strict';
// The relay: lets the Lantern page reach live web sites. A page in a browser cannot open network
// connections itself, so this small program (Node, no packages) does it for that one page.
//   node relay/relay.js [--port 8930] [--page build/lantern.html]
//   node relay/relay.js --game FOLDER [--start PAGE.html] [--name NAME]     a game for browsers in a window of Lantern (outside.js);
//                                                                           its name may also stand in FOLDER/name.txt
//   node relay/relay.js --shelf FOLDER     the same for many: every folder in FOLDER holds one, and the window shows a list
// It listens on 127.0.0.1 only, serves the page with a random key inside, and carries byte
// streams for whoever shows that key. Safeguards:
//   * Host and Origin must be exactly ours (other web sites in the same browser cannot use it,
//     nor can a foreign name that suddenly points here), and the key must match.
//   * Names are looked up here. Connections go only to public addresses (addresses.js) outside the
//     networks this computer is part of, to the very address that was checked, and only to ports 80 and 443.
//   * TLS is done here with full certificate checking.
//   * The number of lines, their size and their idle time are limited. Nothing is stored or logged.
var http = require('http'), net = require('net'), tls = require('tls'), dns = require('dns'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
var addresses = require('./addresses.js');
var LIMIT = { lines: 24, perMinute: 900, hello: 10000, connect: 10000, idle: 60000, up: 32 << 20, down: 128 << 20, ahead: 1 << 20, message: 1 << 20 };

function same(a, b) { a = crypto.createHash('sha256').update(String(a)).digest(); b = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(a, b); }
// Puts {relay: {token}} into the page's info block, where host/main.js finds it, and {outside: [{url, name}]} if there is something for the Porthole.
function withToken(html, token, outside) {
  var done = false, out = html.replace(/(<script type="application\/json" id="info">)([^<]*)(<\/script>)/, function (m, a, info, b) { info = JSON.parse(info); info.relay = { token: token }; if (outside && outside.length) info.outside = outside; done = true; return a + JSON.stringify(info).replace(/</g, '\\u003c') + b; });
  if (!done) throw new Error('this page has no info block');
  return out;
}

// ---- WebSocket, the server's half (RFC 6455) ------------------------------------------------------
function frame(op, data) {
  var n = data.length, h;
  if (n < 126) h = Buffer.from([0x80 | op, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeUInt32BE(0, 2); h.writeUInt32BE(n, 6); }
  return Buffer.concat([h, data]);
}
// Takes bytes from the browser; calls on.text(string), on.data(buffer), on.close(). Anything
// that breaks the protocol ends the line.
function Frames(sock, on) {
  this.sock = sock; this.on = on; this.buf = Buffer.alloc(0); this.parts = []; this.partOp = 0; this.partLen = 0; this.ended = false;
}
Frames.prototype.feed = function (d) {
  if (this.ended) return;
  this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
  while (!this.ended) {
    var b = this.buf; if (b.length < 2) return;
    var fin = b[0] & 0x80, op = b[0] & 15, n = b[1] & 127, at = 2, i;
    if (b[0] & 0x70 || !(b[1] & 0x80) || (op > 2 && op !== 8 && op !== 9 && op !== 10)) return this.fail(1002);
    if (op >= 8 && (!fin || n > 125)) return this.fail(1002);
    if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); at = 4; if (n < 126) return this.fail(1002); } else if (n === 127) { if (b.length < 10) return; if (b.readUInt32BE(2) !== 0) return this.fail(1009); n = b.readUInt32BE(6); at = 10; if (n < 65536) return this.fail(1002); }
    if (n > LIMIT.message || this.partLen + n > LIMIT.message) return this.fail(1009);
    if (b.length < at + 4 + n) return;
    var mask = b.subarray(at, at + 4), data = Buffer.from(b.subarray(at + 4, at + 4 + n));
    for (i = 0; i < n; i++) data[i] ^= mask[i & 3];
    this.buf = b.subarray(at + 4 + n);
    if (op === 8) { this.end(1000); this.on.close(); return; }
    if (op === 9) { this.sock.write(frame(10, data)); continue; }
    if (op === 10) continue;
    if ((op === 0) !== (this.parts.length > 0)) return this.fail(1002);
    if (op) this.partOp = op;
    this.parts.push(data); this.partLen += n;
    if (!fin) { if (this.parts.length > 1000) return this.fail(1009); continue; }
    data = Buffer.concat(this.parts); this.parts = []; this.partLen = 0;
    if (this.partOp === 1) this.on.text(data.toString('utf8')); else this.on.data(data);
  }
};
Frames.prototype.send = function (op, data) { return !this.ended && this.sock.write(frame(op, Buffer.from(data))); };
Frames.prototype.end = function (code) { if (this.ended) return; this.ended = true; this.sock.end(frame(8, Buffer.from([code >> 8, code & 255]))); };
Frames.prototype.fail = function (code) { this.end(code); this.on.close(); };

// ---- one line to one server ------------------------------------------------------------------------
function badName(host) { // null, or what is wrong with it
  if (typeof host !== 'string' || !host.length || host.length > 253) return 'That is not the name of a computer.';
  if (net.isIP(host)) return null;
  if (!/^[a-z0-9_]([a-z0-9_-]{0,62})?(\.[a-z0-9_]([a-z0-9_-]{0,62})?)+$/i.test(host) || /^[0-9.]+$/.test(host)) return 'That is not the name of a computer on the internet.';
  return null;
}
function reason(host, e) {
  var c = e && e.code || '';
  if (c === 'ENOTFOUND' || c === 'ENODATA') return 'There is no computer called ' + host + '.';
  if (c === 'EAI_AGAIN') return 'Names cannot be looked up at the moment. Is this computer online?';
  if (c === 'ECONNREFUSED') return host + ' refused the connection.';
  if (c === 'ETIMEDOUT' || c === 'TIMEOUT') return host + ' does not answer.';
  if (c === 'ENETUNREACH' || c === 'EHOSTUNREACH') return host + ' cannot be reached from here.';
  if (/CERT|SELF_SIGNED|ISSUER|ALTNAME|UNABLE_TO/.test(c)) return 'The certificate of ' + host + ' cannot be trusted (' + c.toLowerCase().replace(/_/g, ' ') + '), so Moth did not connect.';
  if (/SSL|TLS|EPROTO/.test(c)) return 'A secure connection to ' + host + ' could not be made.';
  return host + ' cannot be reached' + (c ? ' (' + c + ')' : '') + '.';
}
function Line(ws, o, gone) {
  var me = this; this.o = o; this.up = 0; this.down = 0; this.ahead = 0; this.target = null; this.open = false; this.over = false; this.gone = gone; this.asked = false;
  this.ws = ws;
  this.timer = setTimeout(function () { me.stop(); }, LIMIT.hello);
}
Line.prototype.touch = function (ms) { var me = this; clearTimeout(this.timer); this.timer = setTimeout(function () { me.stop(); }, ms || LIMIT.idle); };
Line.prototype.stop = function () { if (this.over) return; this.over = true; clearTimeout(this.timer); if (this.target) this.target.destroy(); this.ws.end(1000); this.gone(); };
Line.prototype.refuse = function (why) { if (this.over) return; this.ws.send(1, 'no ' + why); this.stop(); };
Line.prototype.text = function (s) {
  var q;
  if (this.over) return;
  if (this.asked) { // "+N": the page has used up N bytes
    q = /^\+(\d{1,9})$/.exec(s); if (!q) return this.stop();
    this.ahead = Math.max(0, this.ahead - +q[1]); if (this.target && this.ahead < LIMIT.ahead) this.target.resume();
    return;
  }
  this.asked = true;
  try { q = JSON.parse(s); } catch (e) { return this.stop(); }
  if (!q || typeof q !== 'object') return this.stop();
  this.start(q.host, q.port, q.tls === true);
};
Line.prototype.start = function (host, port, secure) {
  var me = this, o = this.o, bad = badName(host);
  if (bad) return this.refuse(bad);
  if (o.ports.indexOf(port) < 0) return this.refuse('Only the usual web ports are allowed, not port ' + (typeof port === 'number' ? port : '?') + '.');
  this.touch(LIMIT.connect * 3);
  function resolved(e, list) {
    if (me.over) return;
    if (e || !list || !list.length) return me.refuse(reason(host, e || { code: 'ENOTFOUND' }));
    var good = [], why = null, i, r;
    for (i = 0; i < list.length; i++) { r = o.refuse(list[i].address); if (r) why = r; else good.push(list[i].address); }
    if (!good.length) return me.refuse(host + ' is at a ' + why + ' address. The relay only connects to public ones.');
    good.sort(function (a, b) { return (net.isIP(a) === 6) - (net.isIP(b) === 6); });
    me.attempt(host, port, secure, good.slice(0, 4), null);
  }
  if (net.isIP(host)) resolved(null, [{ address: host }]); else o.lookup(host, { all: true, verbatim: true }, resolved);
};
Line.prototype.attempt = function (host, port, secure, list, last) {
  var me = this, ip = list[0], s, ready = false, timer;
  if (this.over) return;
  if (!list.length) return this.refuse(reason(host, last));
  function next(e) { clearTimeout(timer); if (ready || me.over || me.target !== s) return; me.target = null; s.destroy(); me.attempt(host, port, secure, list.slice(1), e); }
  function on() {
    if (me.over) return s.destroy();
    if (!addressIs(s.remoteAddress, ip)) return next({ code: 'EMOVED' });
    clearTimeout(timer); ready = true; me.open = true; me.ws.send(1, 'ok'); me.touch();
  }
  // ip is an address, not a name: nothing is looked up again
  if (secure) s = tls.connect(Object.assign({ host: ip, port: port, ALPNProtocols: ['http/1.1'], minVersion: 'TLSv1.2', rejectUnauthorized: true, ca: this.o.ca }, net.isIP(host) ? {} : { servername: host }));
  else s = net.connect({ host: ip, port: port });
  this.target = s;
  timer = setTimeout(function () { next({ code: 'TIMEOUT' }); }, LIMIT.connect);
  s.on(secure ? 'secureConnect' : 'connect', on);
  s.on('error', function (e) { if (ready) me.stop(); else next(e); });
  s.on('data', function (d) {
    if (me.over || !ready) return;
    me.down += d.length; me.ahead += d.length; me.touch();
    if (me.down > LIMIT.down) return me.stop();
    me.ws.send(2, d);
    if (me.ahead > LIMIT.ahead) s.pause();
  });
  s.on('close', function () { if (ready) me.stop(); else next({ code: 'ECONNREFUSED' }); });
};
function addressIs(a, b) { if (a === b) return true; var x = addresses.parse6(a || ''), y = addresses.parse6(b); return !!x && !!y && x.join() === y.join(); }
Line.prototype.data = function (d) {
  if (this.over) return;
  if (!this.open) return this.stop();
  this.up += d.length; this.touch();
  if (this.up > LIMIT.up) return this.stop();
  this.target.write(d);
};
Line.prototype.close = function () { this.stop(); };

// ---- the server -------------------------------------------------------------------------------------------
// opts: {port, html}. For tests also: lookup, refuse, nets, ports, ca. done(relay) with {port, token, url, close()}.
function start(opts, done) {
  var token = crypto.randomBytes(24).toString('hex'), page = Buffer.from(withToken(opts.html, token, opts.outside)), beside = (opts.outside || []).map(function (o) { return new URL(o.url).origin; }).join(' '), lines = new Set(), socks = new Set(), recent = [], me = '', nets = null, asked = 0, o = {
    lookup: opts.lookup || dns.lookup, refuse: opts.refuse || function (a) { return addresses.refuse(a) || addresses.own(a, mine()); }, ports: opts.ports || [80, 443], ca: opts.ca
  };
  function mine() { // the networks this computer is part of; asking takes a while, so the answer is kept for ten seconds
    if (!nets || Date.now() - asked > 10000) { try { nets = (opts.nets || os.networkInterfaces)(); } catch (e) { nets = nets || {}; } asked = Date.now(); }
    return nets;
  }
  function no(res, code, text) { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(text + '\n'); }
  var server = http.createServer({ maxHeaderSize: 16384 }, function (req, res) {
    var site = req.headers['sec-fetch-site'], dest = req.headers['sec-fetch-dest'];
    if (req.headers.host !== me) return no(res, 421, 'This relay is called http://' + me + '/ and nothing else.');
    if (req.headers.origin !== undefined && req.headers.origin !== 'http://' + me) return no(res, 403, 'Not for other sites.');
    if (site !== undefined && site !== 'none' && site !== 'same-origin' && dest !== 'document') return no(res, 403, 'Not for other sites.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return no(res, 405, 'Only reading.');
    if (req.url !== '/' && !/^\/\?[\w&=.-]*$/.test(req.url)) return no(res, 404, 'Nothing here but the computer itself, at /');
    res.writeHead(200, Object.assign(beside ? { 'Cross-Origin-Embedder-Policy': 'require-corp' } : {}, {                // some games need it for threads
      'Content-Type': 'text/html; charset=utf-8', 'Content-Length': page.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src ws://" + me + (beside ? '; frame-src ' + beside : '') + "; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }));
    res.end(req.method === 'HEAD' ? undefined : page);
  });
  server.on('connection', function (s) { socks.add(s); s.on('close', function () { socks.delete(s); }); });
  server.on('upgrade', function (req, sock, head) {
    function bad(code, text) { sock.end('HTTP/1.1 ' + code + ' ' + text + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'); sock.destroySoon(); }
    sock.on('error', function () { sock.destroy(); });
    var h = req.headers, protos = String(h['sec-websocket-protocol'] || '').split(',').map(function (s) { return s.trim(); }), now = Date.now();
    if (h.host !== me) return bad(421, 'Misdirected Request');
    if (h.origin !== 'http://' + me) return bad(403, 'Forbidden');
    if (protos.length !== 2 || protos[0] !== 'lantern' || !same(protos[1], token)) return bad(403, 'Forbidden');
    if (req.method !== 'GET' || req.url !== '/line' || String(h.upgrade).toLowerCase() !== 'websocket' || h['sec-websocket-version'] !== '13' || !/^[A-Za-z0-9+\/]{22}==$/.test(h['sec-websocket-key'] || '')) return bad(400, 'Bad Request');
    recent = recent.filter(function (t) { return now - t < 60000; });
    if (lines.size >= LIMIT.lines || recent.length >= LIMIT.perMinute) return bad(503, 'Too Many Lines');
    recent.push(now);
    sock.setTimeout(0); sock.setNoDelay(true);
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: lantern\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(h['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    var line, ws = new Frames(sock, { text: function (s) { line.text(s); }, data: function (d) { line.data(d); }, close: function () { line.close(); } });
    line = new Line(ws, o, function () { lines.delete(line); });
    lines.add(line);
    sock.on('data', function (d) { ws.feed(d); });
    sock.on('end', function () { line.stop(); sock.destroy(); });      // the page went away without a word
    sock.on('close', function () { ws.ended = true; line.stop(); });
    if (head && head.length) ws.feed(head);
  });
  server.on('clientError', function (e, s) { s.destroy(); });
  server.headersTimeout = 10000; server.requestTimeout = 15000;
  server.listen(opts.port || 0, '127.0.0.1', function () {
    me = '127.0.0.1' + (server.address().port === 80 ? '' : ':' + server.address().port);      // browsers leave out the usual port
    done({ port: server.address().port, token: token, url: 'http://' + me + '/', lines: function () { return lines.size; }, close: function (then) { lines.forEach(function (l) { l.stop(); }); server.close(then); socks.forEach(function (s) { s.destroy(); }); } });
  });
  return server;
}
module.exports = { start: start, withToken: withToken, badName: badName, frame: frame, LIMIT: LIMIT };

if (require.main === module) {
  var argv = process.argv.slice(2), file = path.join(__dirname, '../build/lantern.html'), port = 8930, game = null, shelf = null, first = '', name = '', a, bad;
  function help(code) { console.log('node relay/relay.js [--port 8930] [--page build/lantern.html]\n                    [--shelf FOLDER | --game FOLDER [--start PAGE.html] [--name NAME]]\n\n--shelf: games and other programs for browsers, each in a folder of its own in FOLDER, for the window "Porthole" in Lantern.\n--game: only one, which lies in FOLDER itself.'); process.exit(code); }
  function whole(n) { return n > 0 && n < 65535 && n % 1 === 0; }
  while (argv.length) {
    a = argv.shift();
    if (a === '--help') help(0);
    if (!argv.length) help(2);
    if (a === '--port') { port = +argv.shift(); if (!whole(port)) help(2); } else if (a === '--page') file = path.resolve(argv.shift());
    else if (a === '--game') game = path.resolve(argv.shift()); else if (a === '--shelf') shelf = path.resolve(argv.shift()); else if (a === '--start') first = argv.shift(); else if (a === '--name') name = argv.shift(); else help(2);
  }
  if (shelf && (game || first || name)) help(2);
  if (!fs.existsSync(file)) { console.error('There is no ' + file + ' yet. Build it first: node tools/build.js'); process.exit(1); }
  if (bad = game ? require('./outside.js').wrong(game, first) : shelf ? require('./outside.js').noShelf(shelf) : null) { console.error(bad); process.exit(1); }
  function trouble(port) { return function (e) { console.error(e.code === 'EADDRINUSE' ? 'Port ' + port + ' is taken. Try --port with another number.' : e.message); process.exit(1); }; }
  function run(outside) {
    start({ port: port, html: fs.readFileSync(file, 'utf8'), outside: outside }, function (r) {
      console.log('Lantern is waiting at ' + r.url + '\nMoth can reach live web sites as long as this window is open.' + (outside.length ? '\nIn the window Porthole, from ' + (game || shelf) + ': ' + outside.map(function (o) { return o.name; }).join(', ') + '.' : shelf ? '\nThere is nothing on the shelf ' + shelf + ' yet.' : '') + ' Stop with Ctrl+C.');
    }).on('error', trouble(port));
  }
  // what the window shows gets the next ports, and only this one page around it
  var O = require('./outside.js'), page = 'http://127.0.0.1:' + port;
  if (game) O.start({ folder: game, first: first, port: port + 1, page: page }, function (o) { run([{ url: o.url, name: (name || O.called(game)).slice(0, 40) }]); }).on('error', trouble(port + 1));
  else if (shelf) O.startShelf({ folder: shelf, port: port + 1, page: page }, function (list, notes) { notes.forEach(function (t) { console.log(t); }); run(list.map(function (o) { return { url: o.url, name: o.name }; })); });
  else run([]);
}
