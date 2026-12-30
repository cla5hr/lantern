'use strict';
// The HTTP client against the built-in servers and against a scripted one that cuts replies into
// awkward pieces, hangs up, lies about lengths and packs pages for real.
var path = require('path'), fs = require('fs'), zlib = require('zlib'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js'), netsim = require('../../host/netsim.js');
var ROOT = path.join(__dirname, '../..'), dir = path.join(ROOT, 'build/tmp-net/http-' + process.pid), seen = [], opened = 0;
process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); }); // a folder of its own: several of these may run at once
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'home'), { recursive: true }); fs.mkdirSync(path.join(dir, 'tmp'));
fs.writeFileSync(path.join(dir, 'home', 'a b.txt'), 'local text'); fs.writeFileSync(path.join(dir, 'home', 'p.html'), '<p>local page');
var BOMB = zlib.gzipSync(Buffer.alloc(80 << 20)), FIVE = zlib.deflateSync(Buffer.alloc(5000000, 'five '));                    // 80 MB in 80 KB
var LONG = Array.from({ length: 5000 }, function (_, i) { return 'line ' + i + ' of a long page\n'; }).join('');
function http(head, body) { return Buffer.concat([Buffer.from('HTTP/1.1 ' + head.join('\r\n') + '\r\n\r\n'), Buffer.from(body || '')]); }
function chunks(b, sizes) { var out = [], i = 0, k = 0; while (i < b.length) { var n = Math.min(sizes[k++ % sizes.length], b.length - i); out.push(Buffer.from(n.toString(16).toUpperCase() + ';x=1\r\n'), b.subarray(i, i + n), Buffer.from('\r\n')); i += n; } out.push(Buffer.from('0\r\nTrailer: yes\r\n\r\n')); return Buffer.concat(out); }
// path -> function(request text, connection number) -> {bytes, piece (bytes per receive), close}
var visits = {}, raw = {
  '/plain': function () { return { bytes: http(['200 OK', 'Content-Type: Text/Plain; charset=utf-8', 'Content-Length: 5'], 'hello'), piece: 1 }; },
  '/lf': function () { return { bytes: Buffer.from('HTTP/1.0 200 Fine\nContent-Type: text/plain\n\nold style'), piece: 3, close: true }; },
  '/gzip': function () { var z = zlib.gzipSync(LONG); return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: gzip', 'Content-Length: ' + z.length], z), piece: 700 }; },
  '/deflate': function () { var z = zlib.deflateSync(LONG); return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: deflate', 'Transfer-Encoding: chunked'], chunks(z, [1, 9, 1000])), piece: 17 }; },
  '/rawdeflate': function () { var z = zlib.deflateRawSync(LONG); return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: deflate', 'Content-Length: ' + z.length], z) }; },
  '/chunky': function () { return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Transfer-Encoding: chunked'], chunks(Buffer.from(LONG), [1, 2, 3, 5, 800])), piece: 13 }; },
  '/continue': function () { return { bytes: Buffer.concat([Buffer.from('HTTP/1.1 100 Continue\r\n\r\n'), http(['200 OK', 'Content-Length: 2', 'Content-Type: text/plain'], 'ok')]) }; },
  '/drop': function (q, n) { visits.drop = (visits.drop || 0) + 1; return visits.drop % 2 ? { bytes: http(['200 OK', 'Content-Length: 3', 'Content-Type: text/plain'], 'one') } : { bytes: Buffer.alloc(0), close: true }; },
  '/cut': function () { return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Length: 100'], 'only this much'), close: true }; },
  '/cutgzip': function () { return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: gzip', 'Content-Length: 500'], zlib.gzipSync('x').subarray(0, 12)), close: true }; },
  '/silent': function () { return { bytes: Buffer.alloc(0), close: true }; },
  '/fresh': function () { visits.fresh = (visits.fresh || 0) + 1; return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: max-age=60', 'Content-Length: 7'], 'fresh ' + visits.fresh) }; },
  '/stale': function (q) { visits.stale = (visits.stale || 0) + 1; return /if-none-match: "v1"/i.test(q) ? { bytes: http(['304 Not Modified', 'ETag: "v1"']) } : { bytes: http(['200 OK', 'Content-Type: text/plain', 'ETag: "v1"', 'Content-Length: 7'], 'stale ' + visits.stale) }; },
  '/nostore': function () { visits.ns = (visits.ns || 0) + 1; return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: no-store, max-age=99', 'Content-Length: 1'], '' + visits.ns) }; },
  '/toform': function (q) { return { bytes: http(['302 Found', 'Location: /show', 'Content-Length: 0']) }; },
  '/keepmethod': function (q) { return { bytes: http(['307 Temporary', 'Location: /show#there', 'Content-Length: 0']) }; },
  '/show': function (q) { var b = q.split('\r\n')[0] + ' | ' + (/content-type: .*/i.exec(q) || ['none'])[0] + ' | ' + q.slice(q.indexOf('\r\n\r\n') + 4); return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: no-store', 'Content-Length: ' + b.length], b) }; },
  '/refer': function (q) { var b = ((/referer: .*/i.exec(q) || ['no referer'])[0] + ' | ' + (/^cookie: .*/im.exec(q) || ['no cookie'])[0]); return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: no-store', 'Content-Length: ' + b.length], b) }; },
  '/setmany': function () { return { bytes: http(['200 OK', 'Set-Cookie: a=1; Path=/', 'Set-Cookie: b=2; Path=/; HttpOnly', 'Set-Cookie: c=3; Path=/only', 'Set-Cookie: old=1; Expires=Thu, 01 Jan 1998 00:00:00 GMT', 'Set-Cookie: s=1; SameSite=Strict; Path=/', 'Set-Cookie: evil=1; Domain=example', 'Set-Cookie: evil2=1; Domain=other.example', 'Set-Cookie: sec=1; Secure', 'Set-Cookie: n=4; SameSite=None; Path=/', 'Content-Length: 0']) }; },
  '/half': function () { visits.half = (visits.half || 0) + 1; return visits.half === 1 ? { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: max-age=60', 'Content-Length: 100'], 'half of it'), close: true } : { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: max-age=60', 'Content-Length: 5'], 'whole') }; },
  '/halfzip': function () { return { bytes: http(['200 OK', 'Content-Type: application/zip', 'Content-Length: 100'], 'half of it'), close: true }; },
  '/halfsave': function () { return { bytes: http(['200 OK', 'Content-Type: text/csv', 'Content-Disposition: attachment; filename=a.csv', 'Content-Length: 100'], 'half of it'), close: true }; },
  '/claims': function () { return { bytes: http(['200 OK', 'Content-Type: image/png', 'Cache-Control: no-store', 'Content-Length: 60000000'], 'x'), close: true }; },
  '/bomb': function () { return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: gzip', 'Content-Length: ' + BOMB.length], BOMB) }; },
  '/fivemb': function () { return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Content-Encoding: deflate', 'Content-Length: ' + FIVE.length], FIVE) }; },
  '/flood': function () { var c = []; for (var i = 0; i < 2000; i++) c.push('Set-Cookie: f' + i % 40 + '=' + i + '; Path=/flood; Max-Age=1000'); return { bytes: http(['200 OK'].concat(c, ['Content-Length: 2']), 'ok') }; },
  '/who': function (q) { var b = q.split(' ')[0] + ' ' + (/^origin: .*/im.exec(q) || ['no origin'])[0] + ' | ' + (/^referer: .*/im.exec(q) || ['no referer'])[0] + ' | ' + (/^cookie: .*/im.exec(q) || ['no cookie'])[0]; return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: no-store', 'Content-Length: ' + b.length].concat(/\?all/.test(q) ? ['Access-Control-Allow-Origin: *', 'Set-Cookie: left=1; SameSite=None'] : /\?you/.test(q) ? ['Access-Control-Allow-Origin: http://other.example', 'Access-Control-Allow-Credentials: true'] : []), b) }; },
  '/away': function () { return { bytes: http(['302 Found', 'Location: http://other.example/auth', 'Content-Length: 0']) }; },
  '/near': function () { return { bytes: http(['302 Found', 'Location: /auth', 'Content-Length: 0']) }; },
  '/auth': function (q) { var b = (/^authorization: .*/im.exec(q) || ['no authorization'])[0]; return { bytes: http(['200 OK', 'Content-Type: text/plain', 'Cache-Control: no-store', 'Content-Length: ' + b.length], b) }; },
  '/badlen': function () { return { bytes: http(['200 OK', 'Content-Length: 99999999999'], 'x') }; },
  '/negative': function () { return { bytes: http(['200 OK', 'Content-Length: -5'], 'x') }; },
  '/empty': function () { return { bytes: http(['204 No Content']) }; },
  '/huge': function () { return { bytes: http(['200 OK', 'Transfer-Encoding: chunked'], '7fffffff\r\nabc') }; }
};
function scripted(host) {
  var no = ++opened, inp = '', out = [], closed = false, used = false;
  return {
    status: function () { return closed && !out.length ? 3 : 2; },
    send: function (b) { inp += Buffer.from(b).toString('latin1'); var k = inp.indexOf('\r\n\r\n'), m = /content-length: (\d+)/i.exec(inp); if (k < 0 || inp.length < k + 4 + (m ? +m[1] : 0)) return b.length; seen.push(inp); var a = raw[inp.split(' ')[1].split('?')[0]], r = a ? a(inp, no) : { bytes: http(['404 Not Found', 'Content-Length: 4'], 'what') }; inp = ''; for (var i = 0; i < r.bytes.length; i += r.piece || 1e9) out.push(r.bytes.subarray(i, i + (r.piece || 1e9))); closed = !!r.close; return b.length; },
    recv: function (max) { if (!out.length) return closed ? new Uint8Array(0) : -11; var b = out[0]; if (b.length > max) { out[0] = b.subarray(max); return new Uint8Array(b.subarray(0, max)); } out.shift(); return new Uint8Array(b); },
    close: function () { closed = true; out = []; }
  };
}
function refused(why) { var out = [Buffer.from(why)]; return { status: function () { return 4; }, send: function () { return -10; }, recv: function () { return out.length ? new Uint8Array(out.pop()) : -10; }, close: function () { } }; }
var virtual = netsim.create(), net = { open: function (h, p, f) { return h === 'nas.home' ? refused('nas.home is at a private address.') : /^(raw|a\.raw|bank|other)\.example$/.test(h) ? scripted(h) : virtual.open(h, p, f); } };
var H = 'text/plain http://raw.example', W = function (s) { return '200 text/plain http://bank.example/who ' + s.length + ' ' + s; };
var steps = [
  ['GET http://raw.example/plain', '200 ' + H + '/plain 5 hello'], ['GET http://raw.example/lf', '200 ' + H + '/lf 9 old style'],
  ['GET http://raw.example/chunky', '200 ' + H + '/chunky ' + LONG.length + ' ' + LONG.slice(0, 160).replace(/\n/g, ' ')],
  ['GET http://raw.example/gzip', '200 ' + H + '/gzip ' + LONG.length + ' ' + LONG.slice(0, 160).replace(/\n/g, ' ')], ['GET http://raw.example/deflate', '200 ' + H + '/deflate ' + LONG.length + ' ' + LONG.slice(0, 160).replace(/\n/g, ' ')], ['GET http://raw.example/rawdeflate', '200 ' + H + '/rawdeflate ' + LONG.length + ' ' + LONG.slice(0, 160).replace(/\n/g, ' ')],
  ['GET http://raw.example/continue', '200 ' + H + '/continue 2 ok'], ['HEAD http://raw.example/empty', '204  http://raw.example/empty 0 '], ['GET http://raw.example/empty', '204  http://raw.example/empty 0 '],
  ['GET http://raw.example/drop', '200 ' + H + '/drop 3 one'], ['GET http://raw.example/drop', '200 ' + H + '/drop 3 one'],
  ['GET http://raw.example/cut', '200 ' + H + '/cut 14 only this much'], ['GET http://raw.example/cutgzip', 'error -10 The connection was lost while the page was arriving.'],
  ['GET http://raw.example/silent', 'error -1 The connection was closed before the page answered.'], ['GET http://raw.example/badlen', 'error -10 The answer of this server makes no sense.'], ['GET http://raw.example/negative', 'error -10 The answer of this server makes no sense.'], ['GET http://raw.example/huge', 'error -10 The page arrived damaged.'],
  ['GET http://raw.example/fresh', '200 ' + H + '/fresh 7 fresh 1'], ['GET http://raw.example/fresh#x', '200 ' + H + '/fresh#x 7 fresh 1'], ['RELOAD http://raw.example/fresh', '200 ' + H + '/fresh 7 fresh 2'], ['GET http://raw.example/fresh', '200 ' + H + '/fresh 7 fresh 2'],
  ['GET http://raw.example/stale', '200 ' + H + '/stale 7 stale 1'], ['GET http://raw.example/stale', '200 ' + H + '/stale 7 stale 1'], ['OLD http://raw.example/stale', '200 ' + H + '/stale 7 stale 1'], ['RELOAD http://raw.example/stale', '200 ' + H + '/stale 7 stale 3'],
  ['GET http://raw.example/nostore', '200 ' + H + '/nostore 1 1'], ['GET http://raw.example/nostore', '200 ' + H + '/nostore 1 2'],
  ['POST http://raw.example/show\ta=1&b=2', '200 ' + H + '/show 79 POST /show HTTP/1.1 | Content-Type: application/x-www-form-urlencoded | a=1&b=2'], ['POST http://raw.example/toform\ta=1', '200 ' + H + '/show 28 GET /show HTTP/1.1 | none | '], ['POST http://raw.example/keepmethod\ta=1', '200 ' + H + '/show#there 75 POST /show HTTP/1.1 | Content-Type: application/x-www-form-urlencoded | a=1'],
  ['GET http://raw.example/setmany', '200  http://raw.example/setmany 0 '], ['COOKIE http://raw.example/', '[a=1; s=1; n=4]'], ['COOKIE http://raw.example/only/x', '[c=3; a=1; s=1; n=4]'], ['COOKIE http://raw.example/onlyx', '[a=1; s=1; n=4]'], ['COOKIE http://other.example/', '[]'],
  ['SET http://raw.example/x/y\ta=9; path=/', null], ['SET http://raw.example/x/y\tb=9; path=/', null], ['SET http://raw.example/x/y\tdeep=1', null], ['SET http://raw.example/\tall=1; domain=raw.example; max-age=1000', null], ['SET http://raw.example/\th=1; httponly', null], ['SET http://raw.example/\tn=; max-age=0; path=/', null],
  ['COOKIE http://raw.example/x/y', '[deep=1; s=1; a=9; all=1]'], ['COOKIE http://a.raw.example/', '[all=1]'],
  ['PAGE http://raw.example/dir/page?q#h', null], ['GET http://raw.example/refer', '200 ' + H + '/refer 69 Referer: http://raw.example/dir/page?q | Cookie: b=2; s=1; a=9; all=1'],
  ['PAGE http://other.example/dir/page', null], ['GET http://raw.example/refer', '200 ' + H + '/refer 42 Referer: http://other.example/ | no cookie'], ['TOP http://raw.example/refer', '200 ' + H + '/refer 56 Referer: http://other.example/ | Cookie: b=2; a=9; all=1'], ['PAGE ', null],
  ['MANY 20 http://raw.example/show', null], ['SYNC http://raw.example/plain', 'sync true 200 5'],
  ['GET data:,a%20b#c', '200 text/plain data:,a%20b#c 3 a b'], ['GET data:text/html;base64,PGI+aGk8L2I+', '200 text/html data:text/html;base64,PGI+aGk8L2I+ 9 <b>hi</b>'], ['GET data:text/html;base64,%%%', 'error -2 The base64 text in this address is damaged.'], ['GET data:nocomma', 'error -2 This data: address has no comma.'],
  ['GET file:///home/a%20b.txt', '200 text/plain file:///home/a%20b.txt 10 local text'], ['GET file:///home/none', 'error -1 There is no file with this name.'], ['PAGE http://raw.example/', null], ['GET file:///home/p.html', 'error -12 Pages from the network may not read your files.'], ['PAGE ', null],
  ['GET about:blank', '200 text/html about:blank 0 '], ['GET about:nothing', 'error -1 There is no built-in page with this name.'], ['GET gopher://x/', 'error -2 Moth does not know this kind of address.'],
  ['GET http://nowhere.example/', 'error -1 No computer on the built-in internet is called nowhere.example.'], ['GET http://outside.test/', /^error -1 Lantern has only its built-in internet here\. A browser does not let a web page open lines/], ['GET http://testcard.example:81/', /^error -1 Nobody listens on port 81/],
  ['GET http://testcard.example/redirect?n=5', /^200 text\/html http:\/\/testcard.example\/redirect\?n=0 /], ['GET http://testcard.example/loop', 'error -9 The server keeps sending the browser from one address to the next.'], ['GET http://testcard.example/badlocation', /^error -12 /], ['GET http://testcard.example/broken', 'error -10 The page arrived damaged.'], ['GET http://testcard.example/nonsense', 'error -10 The answer of this server makes no sense.'],
  ['GET http://testcard.example/gzip', /^200 text\/html .*/], ['GET http://testcard.example/deflate', /^200 text\/html .*/], ['GET http://testcard.example/chunked', /^200 text\/html .*/], ['GET http://testcard.example/nolength', /^200 text\/html .*/], ['GET http://testcard.example/status/404', /^404 text\/html/], ['GET http://testcard.example/cookies', /^200/], ['GET http://testcard.example/cookies?set=rye', /^200 text\/html http:\/\/testcard.example\/cookies /], ['COOKIE http://testcard.example/cookies', '[visits=2; flavour=rye]'], ['GET http://testcard.example/etag', /^200/], ['GET http://testcard.example/etag', /^200/],
  // a part is not kept as the whole, and not saved as one
  ['GET http://raw.example/half', '200 ' + H + '/half 10 half of it'], ['GET http://raw.example/half', '200 ' + H + '/half 5 whole'], ['GET http://raw.example/half', '200 ' + H + '/half 5 whole'], ['GET http://raw.example/halfzip', 'error -10 The connection was lost while the page was arriving.'], ['GET http://raw.example/halfsave', 'error -10 The connection was lost while the page was arriving.'],
  // more promised, or packed, than there is memory for
  ['PILE 6 http://raw.example/claims', 'pile of 6, left 0, pending 0'], ['GET http://raw.example/bomb', 'error -4 This page is too big.'], ['GET http://raw.example/fivemb', '200 ' + H + '/fivemb 5000000 ' + new Array(33).join('five ')],
  // cookies: many at once, too many, names that promise something, open lines
  ['GET http://raw.example/flood', '200  http://raw.example/flood 2 ok'], ['COOKIE http://raw.example/flood', /^\[f0=1960; .*f39=1999; b=2|^\[f0=1960; .*f39=1999; s=1/]
].concat(Array.from({ length: 170 }, function (_, i) { return ['SET http://crowd.example/\tc' + i + '=1', null]; }), [
  ['SET http://crowd.example/\tlogin=1', null], ['COOKIE http://crowd.example/', /^\[c21=1; c22=1; .*c169=1; login=1\]$/],
  ['COOKIE http://broken.example/x', '[z=1]'], ['SET http://names.example/\t=__Host-a=1', null], ['SET http://names.example/\t__HOST-b=1', null], ['SET http://names.example/\t__secure-c=1', null], ['SET http://names.example/\t__Host-d', null], ['SET https://names.example/\t__Host-e=1; secure; path=/', null], ['SET https://names.example/\t__Host-f=1; secure; path=/; domain=names.example', null], ['SET https://names.example/\tsafe=1; secure', null], ['SET http://names.example/\tsafe=2', null], ['SET http://www.names.example/\tsafe=3; domain=names.example; path=/', null], ['SET http://names.example/\topen=1', null],
  ['COOKIE https://names.example/', '[__Host-e=1; safe=1; open=1]'], ['COOKIE http://names.example/', '[open=1]'],
  // who asks: strangers without a name are strangers
  ['SET http://bank.example/\tstrict=1; samesite=strict', null], ['SET http://bank.example/\tlax=1', null], ['SET http://bank.example/\tnone=1; samesite=none', null],
  ['PAGE http://other.example/x', null], ['POST http://bank.example/who\ta=1', W('POST Origin: http://other.example | Referer: http://other.example/ | Cookie: none=1')], ['TOP http://bank.example/who', W('GET no origin | Referer: http://other.example/ | Cookie: lax=1; none=1')],
  ['PAGE data:text/html,x', null], ['POST http://bank.example/who\ta=1', W('POST Origin: null | no referer | Cookie: none=1')], ['TOP http://bank.example/who', W('GET no origin | no referer | Cookie: lax=1; none=1')],
  ['PAGE http://other.example/x', null], ['TYPED http://bank.example/who', W('GET no origin | no referer | Cookie: strict=1; lax=1; none=1')], ['PAGE file:///home/saved.html', null], ['POST http://bank.example/who\ta=1', W('POST Origin: null | no referer | Cookie: none=1')], ['TYPED http://bank.example/who', W('GET no origin | no referer | Cookie: strict=1; lax=1; none=1')],
  ['PAGE about:srcdoc', null], ['NAME http://other.example/x', null], ['POST http://bank.example/who\ta=1', W('POST Origin: http://other.example | Referer: http://other.example/ | Cookie: none=1')],
  ['PAGE http://bank.example/sand', null], ['NAME -', null], ['POST http://bank.example/who\ta=1', W('POST Origin: null | no referer | Cookie: none=1')],
  ['PAGE http://bank.example/in', null], ['AROUND http://other.example/', null], ['GET http://bank.example/who', W('GET no origin | Referer: http://bank.example/in | Cookie: none=1')], ['AROUND http://www.bank.example/', null], ['GET http://bank.example/who', W('GET no origin | Referer: http://bank.example/in | Cookie: strict=1; lax=1; none=1')],
  ['PAGE http://other.example/x', null], ['BY POST http://bank.example/who', W('POST Origin: http://other.example | Referer: http://other.example/ | Cookie: none=1')], ['PAGE data:,x', null], ['BY POST http://bank.example/who', W('POST Origin: null | no referer | Cookie: none=1')], ['PAGE about:home', null], ['BY GET http://bank.example/who', W('GET no origin | no referer | Cookie: strict=1; lax=1; none=1')],
  // scripts: cookies go to others only if the page says so, and then the server has to agree by name
  ['PAGE http://other.example/x', null], ['SCRIPT 2 http://bank.example/who?all', new RegExp('no cookie$')], ['+', 'may read: true'], ['SCRIPT 3 http://bank.example/who?all', new RegExp('Cookie: none=1$')], ['+', 'may read: false'], ['SCRIPT 3 http://bank.example/who?you', new RegExp('Cookie: none=1; left=1$')], ['+', 'may read: true'], ['SCRIPT 3 http://bank.example/who?you\tX-Odd: 1', new RegExp('no cookie$')], ['+', 'may read: true'],
  ['GET http://nas.home/', 'error -1 nas.home is at a private address.'], ['SCRIPT 2 http://nas.home/', 'error -1 This address could not be reached.'], ['+', 'may read: false'],            // a stranger must not learn what there is in this home
  ['PAGE http://bank.example/', null], ['SCRIPT 2 http://bank.example/who', new RegExp('Cookie: strict=1; ')], ['+', 'may read: true'], ['SCRIPT 1 http://bank.example/who', new RegExp('no cookie$')], ['+', 'may read: true'],
  ['SCRIPT 2 http://raw.example/near\tAuthorization: secret', new RegExp('Authorization: secret$')], ['+', 'may read: false'], ['SCRIPT 2 http://raw.example/away\tAuthorization: secret', new RegExp('no authorization$')], ['+', 'may read: false'], ['PAGE ', null],
  ['DATE Sun, 06 Nov 1994 08:49:37 GMT', '784111777 Sun, 06 Nov 1994 08:49:37 GMT'], ['DATE Sunday, 06-Nov-94 08:49:37 GMT', '784111777 Sun, 06 Nov 1994 08:49:37 GMT'], ['DATE Sun Nov  6 08:49:37 1994', '784111777 Sun, 06 Nov 1994 08:49:37 GMT'], ['DATE Thu, 29 Feb 2024 23:59:59 GMT', '1709251199 Thu, 29 Feb 2024 23:59:59 GMT'], ['DATE tomorrow', '0 Thu, 01 Jan 1970 00:00:00 GMT'], ['DATE Fri, 31 Dec 9999 23:59:59 GMT', '2147483647 Tue, 19 Jan 2038 03:14:07 GMT'],
  ['SITE a.b.example', 'b.example'], ['SITE x.y.co.uk', 'y.co.uk'], ['SITE localhost', 'localhost'], ['SITE 10.0.0.1', '10.0.0.1']
]);
fs.writeFileSync(path.join(dir, 'home', 'steps'), steps.map(function (s) { return s[0]; }).filter(function (s) { return s !== '+'; }).join('\n') + '\n');
var img = C.compile('tests/web/http.tlw'), pass = 0, bad = 0;
[false, true].forEach(function (check) {
  visits = {}; seen = []; opened = 0; fs.rmSync(path.join(dir, 'home/.moth'), { recursive: true, force: true }); fs.rmSync(path.join(dir, 'tmp/moth-cookies'), { force: true });
  fs.mkdirSync(path.join(dir, 'home/.moth')); fs.writeFileSync(path.join(dir, 'home/.moth/cookies'), 'broken.example\t\t1\t0\t2000000000\tx\t1\n\t/\t1\t0\t2000000000\ty\t1\nrubbish\n\n\t\t\t\t\t\t\nbroken.example\t/\t1\t0\t2000000000\tz\t1'); // a damaged file: what makes no sense is left out
  var r = U.run(img, { args: ['/home/steps'], root: dir, check: check, limit: 60000, net: net }), out = Buffer.from(r.out, 'latin1').toString('utf8').split('\n'), at = 0;
  function verdict(ok, name, got) { if (ok) pass++; else { bad++; console.log('FAIL ' + (check ? '(checked) ' : '') + name + '\n  got  ' + got); } }
  if (r.error) { bad++; console.log('FAIL ' + r.error + '\n' + r.trace.join('\n') + '\n' + out.slice(-4).join('\n')); return; }
  steps.forEach(function (s) {
    if (/^MANY/.test(s[0])) { var n = 0; while (/^200 .*\/show/.test(out[at])) { at++; n++; } verdict(n === 20 && out[at] === 'pending 0', 'twenty at once', n + ' ' + out[at]); at++; return; }
    if (s[1] === null) return;
    var got = out[at++]; verdict(typeof s[1] === 'string' ? got === s[1] : s[1].test(got), s[0] + '\n  want ' + s[1], got);
  });
  verdict(opened < 40, 'connections are kept', opened + ' connections for ' + seen.length + ' requests');
  verdict(seen.every(function (q) { return /\r\nHost: (raw|bank|other)\.example\r\n/.test(q) && /\r\nAccept-Encoding: gzip, deflate\r\n/.test(q); }), 'every request has its headers', '');
});
console.log('HTTP: ' + pass + ' checks passed, ' + bad + ' failed (plain and with memory checks)'); process.exit(bad ? 1 : 0);
