'use strict';
// URL parsing: a list of awkward cases and random ones, with Node's URL class as the reference.
var cp = require('child_process'), path = require('path'), fs = require('fs'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var cases = [], seed = +process.argv[2] || 1;
function add(u, b) { cases.push([u, b || '']); }
var bases = ['', 'http://a.example/b/c/d;p?q#f', 'https://user:pw@h.example:8443/x/y', 'file:///home/notes/a.txt', 'about:blank', 'data:text/plain,hi', 'http://h.example', 'foo://host/a/b', 'foo:/a/b', 'file:///C:/x/y'];
var refs = ['', '.', '..', './', '../', 'g', './g', 'g/', '/g', '//g', '//g/', '?y', 'g?y', '#s', 'g#s', 'g?y#s', ';x', 'g;x', '../../g', '../../../g', '/./g', '/../g', 'g.', '.g', 'g..', '..g', './../g', './g/.', 'g/./h', 'g/../h', 'g;x=1/../y', 'g?y/../x', 'g#s/../x', 'http:g', 'http:/g', 'http://g', 'https:g', 'HTTP://WWW.Example/%7Efoo', '  http://x.example/  ', 'http://x.example:80/', 'https://x.example:443/a', 'http://x.example:0080/', 'http://x.example:/', 'http://x.example:99999/', 'http://x.example:7a/',
  'http://', 'http:///x', 'http:\\\\x\\y', '\\x', '\\\\h\\p', 'http://a b/', 'http://a%20b/', 'http://a%41.example/', 'http://user@/x', 'http://user:@h.example/', 'http://:pw@h.example/', 'http://a@b@c/', 'http://a:b:c@d/', 'http://1.2.3.4/', 'http://1.2.3/', 'http://256.1.1.1/', 'http://0x7f.1/', 'http://017700000001/', 'http://4294967295', 'http://4294967296', 'http://1.2.3.4.5/', 'http://1.2.3.4./', 'http://foo.0x4', 'http://foo.09', 'http://1..2', 'http://0x/', 'http://[::1]/', 'http://[1:2:3:4:5:6:7:8]/', 'http://[1::8]:81/', 'http://[::ffff:1.2.3.4]/', 'http://[1:0:0:2:0:0:0:3]/', 'http://[::]/', 'http://[1:2]/', 'http://[::1', 'http://[1::2::3]/', 'http://[0:0:0:0:1:0:0:0]', 'http://[12345::]', 'http://[::1.2.3]', 'http://[::01.2.3.4]', 'http://[1:2:3:4:5:6:7::]', 'http://[::2:3:4:5:6:7:8]',
  'http://b\u00fccher.example/', 'http://\u4f8b\u3048.\u30c6\u30b9\u30c8/', 'http://\u00dcBER.example', 'http://ma\u00f1ana.example/\u00e9?\u00e9#\u00e9', 'http://\u043f\u0440\u0438\u043c\u0435\u0440.example', 'http://x.example/a b?c d#e f', 'http://x.example/"<>`{}|^\\', 'http://x.example/?"<>`{}|^\\\'', 'http://x.example/#"<>`{}|^\\\'', 'foo:bar baz?q r#s t', 'foo:/x y\'?a\'b', 'http://u"s:p|w@h/', 'http://x.example/%zz%1', 'http://x.example/%2e/%2E%2e/a', 'http://x.example/a/%2e%2e', 'http://x.example/a/.%2e/b',
  'javascript:alert(1)', 'javascript:void(0);//?x#y', 'JavaScript:x', 'mailto:who@where.example', 'about:blank', 'about:home#x', 'data:text/html,<b>hi</b>?x#y', 'data:,', 'data:text/plain;base64,aGk=', 'file:///a/b', 'file://host/a', 'file://localhost/a', 'file:a', 'file:/a', 'file:', 'file://', 'file:///', 'file:///..', 'file:///C|/x', 'C|/x', '/C:/x/..', 'file:///C:/..', 'file:?q', 'file:#h', 'foo://', 'foo://h', 'foo://h?q', 'foo://H/%41', 'foo:///x', 'foo:/x/../..', 'foo:/..//x', 'foo:x/../y', 'foo', ':x', '1a:x', 'a+b-c.d:x', 'http', 'http:', 'http:?q', 'ws://x.example:80/', 'wss://x.example:443/', 'ftp://x.example:21/a', 'http://h/\t\na\r', '\x01\x02http://h/', 'ht\ntp://h/', 'http://h/?a=1&b=2;c', 'http://h?', 'http://h/#', 'http://h/?#', '?', '#', 'foo://a b/', 'foo://a<b/', 'foo://a%zz/', 'http://a<b/', 'http://a%/', 'http://a|b/', 'http://a^b/', 'http://\u00ad/', 'http://a\u00adb/'];
bases.forEach(function (b) { refs.forEach(function (r) { add(r, b); }); });
function rnd(n) { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) % n; }
var bits = ['http:', 'https:', 'file:', 'foo:', 'data:', '/', '/', '/', '//', '\\', '.', '..', '%2e', '?', '#', '@', ':', 'a', 'B', 'x y', 'C:', 'C|', '1', '0x1f', '255', '80', '[::1]', '[', ']', '%41', '%', '\'', '"', '<', '|', '^', '`', '{', ';', '&', '=', '+', '~', '\u00e9', '-', '_', '!', '*', '(', ',', '$'];
for (var i = 0; i < 6000; i++) { var s = rnd(3) ? '' : ['http://h.example/', 'http://', 'file://', 'foo://', 'http:/'][rnd(5)]; for (var k = rnd(9); k >= 0; k--) s += bits[rnd(bits.length)]; add(s, bases[rnd(bases.length)]); }
// Node strips nothing else; tabs and newlines would break the line format, so they are only in cases sent escaped
cases = cases.filter(function (c) { return !/[\t\n]/.test(c[0]) && !/[\t\n]/.test(c[1]); });
var dir = path.join(__dirname, '../../build/tmp-net'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'url-cases.txt'), cases.map(function (c) { return c[0] + '\t' + c[1]; }).join('\n'));
function want(c) {
  // The reference accepts "g#s" against "about:blank"; the standard does not
  if (/^(about|data):/.test(c[1]) && !/^#/.test(c[0].trim()) && !/^[a-z][a-z0-9+.-]*:/i.test(c[0].replace(/^[\x00-\x20]+/, ''))) return 'invalid';
  try {
    var u = c[1] ? new URL(c[0], c[1]) : new URL(c[0]);
    return [u.href, u.protocol.slice(0, -1), u.username, u.password, u.hostname, u.port || '0', u.pathname, u.search.slice(1), u.hash.slice(1)].join('\t');
  } catch (e) { return 'invalid'; }
}
var bad = 0, pass = 0, img = C.compile(process.env.URL_TLW || 'tests/web/url.tlw');
var got = {}; [false, true].forEach(function (check) {
  var r = U.run(img, { args: ['/build/tmp-net/url-cases.txt'], root: path.join(__dirname, '../..'), check: check, limit: 100000 }), out = Buffer.from(r.out, 'latin1').toString('utf8').split('\n');
  if (r.error) { bad++; console.log('FAIL ' + r.error + '\n' + r.trace.join('\n')); }
  out.slice(cases.length).filter(Boolean).forEach(function (l) { bad++; console.log('FAIL ' + l); }); // what the program itself found wrong
  cases.forEach(function (c, i) {
    var w = want(c); if (out[i] === w) { pass++; return; }
    bad++; if (bad < 25) console.log('FAIL ' + JSON.stringify(c) + '\n  want ' + w + '\n  got  ' + out[i]);
  });
});
console.log('URLs: ' + pass + ' results agree with the reference, ' + bad + ' differ (' + cases.length + ' cases, plain and with memory checks)'); process.exit(bad ? 1 : 0);
