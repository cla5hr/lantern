'use strict';
// Links with a file inside: packed on the machine (lib/link.tlw), read by the page (host/link.js). Whole, cut, changed on
// the way and made up; and names from strangers.
var L = require('../../host/link.js'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), good = 0, bad = 0, seed = 5, i, k, p, t, r;
function check(what, ok, more) { if (ok) good++; else { bad++; if (bad < 20) console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 300))); } }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }

// ---- what the machine packs arrives as it was ----
var out = U.run(C.compile('tests/host/share.tlw', { cache: true }), { args: [] }).out, links = [], names = ['a.tlw', 'ein Bild – größer.txt', 'x', 'no ending at all but a rather long name that goes on', '日本語の名前.html'];
String(out).split('\n').forEach(function (l) {
  var w = l.split(' '), h;
  if (w[0] === 'limits') check('limits', w.slice(1, 6).join(' ') === '0 1 1 1 1', l);
  if (w[0] !== 'link') return;
  h = w[5].slice(w[5].indexOf('#')); if (+w[4] < 0) { check('only what is large is refused', +w[2] > 30000, l); return; }
  p = L.parse(h); links.push(h);
  check('link ' + w[1], w[5].indexOf(L.HOME + '#p=1') === 0 && p.state === 1 && p.data.length === +w[2] && (L.crc32(p.data) | 0) === +w[3] && p.name === names[w[1] % 5] && p.text === h, [p.state, p.name, p.data.length, w[2]]);
});
check('there were links', links.length > 100, links.length);

// ---- line ends, blanks and what a chat program hangs on ----
links.slice(0, 40).forEach(function (h) {
  check('broken into lines', L.parse(h.replace(/(.{70})/g, '$1\r\n ')).state === 1);
  check('blanks as %20', L.parse(h.replace(/(.{70})/g, '$1%0A%20')).state === 1);
  check('something behind it', L.parse(h + '.').state === 1 && L.parse(h + ')</a>').state === 1 && L.parse(h + '&utm=1').state === 1);
});
// ---- cut anywhere: says so, and how much is there ----
links.forEach(function (h) { for (k = 0; k < 12; k++) { p = L.parse(h.slice(0, 3 + rnd(h.length - 4))); check('cut', p.state === 2 && p.name === '' && p.data.length === 0 && (p.want === 0 || p.have < p.want), p); } });
// ---- one letter changed: never taken for whole ----
var D = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', other = 0;
links.forEach(function (h) {
  for (k = 0; k < 25; k++) {
    i = 4 + rnd(h.length - 5); t = D.charAt((D.indexOf(h.charAt(i)) + 1 + rnd(62)) % 64); p = L.parse(h.slice(0, i) + t + h.slice(i + 1));
    check('changed', p.state !== 1 && p.data.length === 0, [p.state, i]); if (p.state !== 3) other++;
  }
});
// ---- made up by somebody who knows the format: the sums are right, the rest is not ----
function forged(packed, whole, z) { var b = new Uint8Array(10 + z.length); b[4] = packed; b[5] = packed >> 8; b[6] = packed >> 16; b[7] = whole; b[8] = whole >> 8; b[9] = whole >> 16; b.set(z, 10); k = L.crc32(b, 4); b[0] = k; b[1] = k >> 8; b[2] = k >> 16; b[3] = k >> 24; return '#p=1' + L.encode(b); }
var zlib = require('zlib'), slow = 0, start, forgeries = 0;
for (i = 0; i < 4000; i++) {
  var raw = Buffer.alloc(rnd(400)), z; for (k = 0; k < raw.length; k++) raw[k] = rnd(3) ? 97 : rnd(256);
  z = rnd(3) ? zlib.deflateRawSync(raw) : raw; for (k = rnd(4); k > 0 && z.length; k--) z[rnd(z.length)] = rnd(256);
  start = Date.now(); r = L.parse(forged(rnd(8) ? z.length : rnd(1 << 24), rnd(4) ? raw.length : rnd(1 << 24), z)); slow = Math.max(slow, Date.now() - start); forgeries++;
  if (!(r && r.state >= 1 && r.state <= 5 && (r.state === 1) === (r.name !== '') && r.data.length <= L.MOST + 256)) check('made up', false, r);
}
check('made up: none took long', slow < 500, slow);
start = Date.now(); r = L.parse(forged(48000, L.MOST, Buffer.alloc(48000, 0xff))); check('all ones', r.state === 3 && Date.now() - start < 1000, r.state);
z = zlib.deflateRawSync(Buffer.alloc(3000000, 65), { level: 9 }); check('a small link that unpacks to three million', L.parse(forged(z.length, 3000000, z)).state === 5 && L.parse(forged(z.length, 200000, z)).state === 3);
for (i = 0; i < 3000; i++) { t = '#p=' + (rnd(4) ? '1' : ''); for (k = rnd(80); k > 0; k--) t += String.fromCharCode(rnd(5) ? 33 + rnd(94) : rnd(65536)); r = L.parse(t); if (!r || r.state === 1) check('noise', false, t); forgeries++; }
['', '#', '#p', '#x=1', '#m=abc', null, undefined, 7].forEach(function (h) { check('no file: ' + h, L.parse(h) === null); });
check('a version to come', L.parse('#p=2AAAA').state === 4 && L.parse('#p=zAAAA').state === 4 && L.parse('#p=').state === 2);

// ---- names ----
[['a.txt', 'a.txt'], ['../../etc/passwd', '_.._etc_passwd'], ['C:\\x\\y.tlw', 'C__x_y.tlw'], ['.settings', 'settings'], ['...', 'file'], ['', 'file'], ['   ', 'file'], ['a\u0000b\n.txt', 'ab.txt'], ['gpj\u202Eexe.txt', 'gpjexe.txt'], ['x.lx', 'x.lx_'], ['X.LX', 'X.LX_'], ['x.l\u200bx', 'x.lx_'], ['x.lx\ufe0f', 'x.lx_'], ['photo.jpg\u3164\u3164\u3164.tlw', 'photo.jpg.tlw'], ['a\u115f\u2800\udb40\udc41b.txt', 'ab.txt'], ['photo.jpg      \u3000\u3000.b.sh', 'photo.jpg .b.sh'], ['a b.txt ', 'a b.txt'], ['\ud800x', 'x'], ['CON:', 'CON_']].forEach(function (c) { check('name ' + JSON.stringify(c[0]), L.cleanName(c[0]) === c[1], L.cleanName(c[0])); });
for (i = 0; i < 6000; i++) { t = ''; for (k = rnd(90); k > 0; k--) t += String.fromCharCode([32 + rnd(95), rnd(256), rnd(65536), 0xD800 + rnd(2048), 46, 47][rnd(6)]); r = L.cleanName(t); if (!r || Buffer.byteLength(r) > 55 || /[\u0000-\u001f\/\\\u202a-\u202e\u2066-\u2069]|^\.|^\s|\.lx$/i.test(r) || Buffer.from(r).toString() !== r || /[\ud800-\udbff]$|^[\udc00-\udfff]/.test(r)) check('names made up', false, [t, r]); }
check('names made up: ' + i, true);

// ---- the address in front ----
[['https://somebody.example.org/lantern/', 'https://somebody.example.org/lantern/'], ['https://x.org/a/lantern.html?x=1#p=1', 'https://x.org/a/lantern.html'], ['http://192.168.1.5:8000/', 'http://192.168.1.5:8000/'], ['http://127.0.0.1:8930/', L.HOME], ['http://localhost:8930/x', L.HOME], ['http://[::1]:8930/', L.HOME], ['file:///home/x/lantern.html', L.HOME], ['http://lantern.example/computer.html', L.HOME], ['about:blank', L.HOME]].forEach(function (c) { check('address ' + c[0], L.base(new URL(c[0])) === c[1], L.base(new URL(c[0]))); });
console.log('links with a file: ' + good + ' of ' + (good + bad) + ' checks passed; ' + links.length + ' packed on the machine, ' + forgeries + ' made up');
process.exitCode = bad ? 1 : 0;
