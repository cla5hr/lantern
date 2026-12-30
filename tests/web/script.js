'use strict';
// Runs page scripts under Flit and counts their checks. A test is a file in tests/web/script/. It may begin with
// /*html … */, the page's body. It calls eq(name, got, want), ok(name, value), throws(name, function, error name)
// and may go on in timers and promises: when the page has nothing more to do, the counts are printed.
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var dir = path.join(__dirname, '../../build/tmp-script', String(process.pid));      // one per process: several may run at once
process.on('exit', function () { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { } });
var PRELUDE = function () {
  var pass = 0, fail = 0;
  function show(v, d) {
    if (typeof v === 'string') return JSON.stringify(v);
    if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : typeof v === 'function' ? 'function ' + v.name : String(v);
    if (typeof Node === 'function' && v instanceof Node) return '<' + v.nodeName + (v.id ? '#' + v.id : '') + '>';
    if (d > 3) return '…';
    if (Array.isArray(v) || ArrayBuffer.isView(v) || (typeof NodeList === 'function' && (v instanceof NodeList || v instanceof HTMLCollection))) return '[' + Array.from(v, function (x) { return show(x, (d | 0) + 1); }).join(', ') + ']';
    if (v instanceof Error) return v.name + ': ' + v.message;
    var p = Object.getPrototypeOf(v);
    if (p !== Object.prototype && p !== null) return String(v);
    return '{' + Object.keys(v).map(function (k) { return k + ': ' + show(v[k], (d | 0) + 1); }).join(', ') + '}';
  }
  window.eq = function (name, got, want) { var g = show(got), w = show(want); if (g === w) pass++; else { fail++; console.log('FAIL ' + name + ': got ' + g + ', want ' + w); } };
  window.ok = function (name, v) { eq(name, !!v, true); };
  window.throws = function (name, f, want) { try { f(); } catch (e) { eq(name, e && e.name, want); return; } eq(name, 'no error', want); };
  window.near = function (name, got, want, tol) { if (Math.abs(got - want) <= (tol === undefined ? 1e-6 : tol)) pass++; else { fail++; console.log('FAIL ' + name + ': got ' + got + ', want about ' + want); } };
  window.rejects = function (name, p, want) { return p.then(function () { eq(name, 'no error', want); }, function (e) { eq(name, e && e.name, want); }); };
  window.$ = function (s) { return document.querySelector(s); };
  window.__end = function () { console.log('RESULT ' + pass + ' ' + fail); };
};
var image;
// A web server in memory, for the tests: site.example has the page and a few odd things, other.example is another site.
function answer(q, pages) {
  var path = q.path.split('?')[0], body = pages[path];
  if (body !== undefined) return { type: /\.js$/.test(path) ? 'text/javascript' : /\.css$/.test(path) ? 'text/css' : 'text/html; charset=utf-8', body: body };
  if (path === '/echo') return { type: 'text/plain', headers: 'X-Method: ' + q.method + '\r\nX-Got: ' + (q.headers['x-test'] || '-') + '\r\nSet-Cookie: seen=1; Path=/\r\n', body: q.method + ' ' + q.path + '|' + (q.headers['content-type'] || '') + '|' + (q.headers.cookie || '') + '|' + q.body };
  if (path === '/json') return { type: 'application/json', body: '{"list":[1,2,3],"name":"\u00e9"}' };
  if (path === '/open') return { type: 'text/plain', headers: 'Access-Control-Allow-Origin: *\r\n', body: 'open to all' };
  if (path === '/closed') return { type: 'text/plain', body: 'only for this site' };
  if (path === '/away') return { status: '302 Found', headers: 'Location: /json\r\n', body: '' };
  if (path === '/bytes') return { type: 'application/octet-stream', body: Buffer.from([0, 1, 2, 250, 255]) };
  if (path === '/slow') return { type: 'text/plain', body: 'slow', wait: 150 };
  return { status: '404 Not Found', type: 'text/plain', body: 'nothing here' };
}
function server(pages) {
  return { open: function (host) {
    var got = Buffer.alloc(0), out = Buffer.alloc(0), at = 0, said = false;
    return {
      status: function () { return said && !out.length && Date.now() >= at ? 3 : 2; }, waiting: function () { return Date.now() < at ? 0 : out.length; }, close: function () {},
      send: function (b) {
        got = Buffer.concat([got, Buffer.from(b)]);
        for (;;) {
          var i = got.indexOf('\r\n\r\n'); if (i < 0) return b.length;
          var head = got.slice(0, i).toString('latin1').split('\r\n'), h = {}; head.slice(1).forEach(function (l) { var k = l.indexOf(':'); h[l.slice(0, k).toLowerCase()] = l.slice(k + 1).trim(); });
          var n = +(h['content-length'] || 0); if (got.length < i + 4 + n) return b.length;
          var first = head[0].split(' '), a = host === 'nowhere.example' ? null : answer({ method: first[0], path: first[1], headers: h, body: got.slice(i + 4, i + 4 + n).toString('utf8') }, host === 'site.example' ? pages : {});
          got = got.slice(i + 4 + n); if (!a) return b.length;
          var body = Buffer.from(a.body); if (a.wait) at = Date.now() + a.wait;
          out = Buffer.concat([out, Buffer.from('HTTP/1.1 ' + (a.status || '200 OK') + '\r\nContent-Type: ' + a.type + '\r\n' + (a.headers || '') + 'Connection: close\r\nContent-Length: ' + body.length + '\r\n\r\n'), first[0] === 'HEAD' ? Buffer.alloc(0) : body]); said = true;
        }
      },
      recv: function (max) { if (!out.length || Date.now() < at) return said && !out.length ? 0 : -11; var r = out.slice(0, max); out = out.slice(r.length); return new Uint8Array(r); }
    };
  } };
}
function page(src) { var m = /^\s*\/\*html([\s\S]*?)\*\//.exec(src); return '<!DOCTYPE html><html><head><title>Test</title></head><body>' + (m ? m[1] : '') + '<script>(' + PRELUDE + ')()</script><script>' + src.replace(/<\/script/g, '<\\/script') + '</script></body></html>'; }
function run(names, opts) {
  opts = opts || {};
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir + '/home', { recursive: true });
  if (!image) image = C.compile('tests/web/script_run.tlw');
  var pass = 0, fail = 0;
  names.forEach(function (n) {      // a name in script/, or {name, src}
    var src = n.src || fs.readFileSync(path.join(__dirname, 'script', n + '.js'), 'utf8'), more = {}, m0, re = /\/\*file (\S+)\n([\s\S]*?)\*\//g;      // /*file /path … */: another file of the site
    while ((m0 = re.exec(src))) more[m0[1]] = m0[2];
    more['/dir/page.html'] = page(src);
    n = n.name || n;
    var go = /^\/\/ options: (.*)$/m.exec(src), t = Date.now(), r = U.run(image, { args: (go ? go[1].split(' ') : []).concat(opts.gc ? ['-gc' + opts.gc] : [], opts.check || opts.gc ? ['-patient'] : []).concat('http://site.example/dir/page.html?q=1#frag'), root: dir, check: !!opts.check, net: server(more), limit: opts.limit || 100000, shot: opts.shot }), out = Buffer.from(r.out, 'latin1').toString('utf8'), m = /^RESULT (\d+) (\d+)$/m.exec(out);
    var want = /^\/\/ prints: (.*)$/gm, w; while ((w = want.exec(src))) { if (out.split('\n').indexOf(w[1]) >= 0) pass++; else { fail++; console.log('FAIL ' + n + ': the line "' + w[1] + '" is missing'); } }
    var rest = out.split('\n').filter(function (l) { return l && !/^RESULT /.test(l) && src.indexOf('// prints: ' + l) < 0; });
    if (rest.length) console.log(n + ':\n  ' + rest.slice(0, opts.lines || 60).join('\n  '));
    if (r.error) { fail++; console.log(n + ': ' + r.error + '\n  ' + (r.trace || []).slice(0, 14).join('\n  ')); }
    if (/^\[out of time\]$/m.test(out)) fail++;
    if (m) { pass += +m[1]; fail += +m[2]; } else { fail++; console.log(n + ': did not reach its end'); }
    if (opts.verbose) console.log(n + ': ' + (m ? m[1] + ' passed, ' + m[2] + ' failed' : 'no result') + ', ' + (Date.now() - t) + ' ms');
  });
  return { pass: pass, fail: fail };
}
// Loads one whole page; with a file name in opts.shot in a window, whose last picture is saved there.
function open(html, opts) {
  fs.mkdirSync(dir + '/home', { recursive: true }); if (!image) image = C.compile('tests/web/script_run.tlw');
  var r = U.run(image, { args: ['-ms', String(opts.ms || 6000)].concat(opts.stop ? ['-stop' + opts.stop] : [], opts.shot ? ['-shot'] : [], 'http://site.example/dir/page.html'), root: dir, check: !!opts.check, net: server({ '/dir/page.html': html }), limit: opts.limit || 60000, shot: opts.shot, ram: opts.ram });
  r.out = Buffer.from(r.out, 'latin1').toString('utf8'); return r;
}
module.exports = { run: run, open: open, page: page, PRELUDE: PRELUDE };
// node tests/web/script.js [--check] [--gcN] NAME…
if (require.main === module) { var a = process.argv.slice(2), ck = a.indexOf('--check') >= 0, gc = a.filter(function (x) { return /^--gc/.test(x); })[0], r = run(a.filter(function (x) { return x[0] !== '-'; }), { check: ck, gc: gc ? gc.slice(4) : 0, verbose: true }); console.log(r.pass + ' passed, ' + r.fail + ' failed'); process.exitCode = r.fail ? 1 : 0; }
