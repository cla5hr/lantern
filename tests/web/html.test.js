'use strict';
// HTML: the cases in tests/web/html/ (formats: see html_run.tlw), decoding of bytes, random documents, a time limit.
// node tests/web/html.test.js [seed]
var fs = require('fs'), path = require('path'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var root = path.join(__dirname, '../..'), dir = 'build/tmp-html', seed = String(+process.argv[2] || 1), img = C.compile('tests/web/html_run.tlw'), bad = 0, said = [];
function run(args, check) {
  var r = U.run(img, { args: args, root: root, check: check, limit: 120000 }), out = Buffer.from(r.out, 'latin1').toString('utf8'), lines = out.trim().split('\n');
  if (r.error || r.code) { bad++; console.log('FAIL ' + args.join(' ').slice(0, 100) + (check ? ' (checked)' : '') + '\n' + lines.slice(0, 60).join('\n') + (r.error ? '\n' + r.error + '\n' + r.trace.join('\n') : '')); }
  return { last: lines[lines.length - 1], out: out };
}
var files = fs.readdirSync(path.join(__dirname, 'html')).filter(function (f) { return /\.(dat|lines)$/.test(f); }).map(function (f) { return '/tests/web/html/' + f; });
said.push(run(['cases'].concat(files), false).last);
run(['cases'].concat(files), true);
// bytes to text: what is written, the content type, what must come out
fs.mkdirSync(path.join(root, dir), { recursive: true });
function utf16(s, big) { var b = Buffer.from(s, 'utf16le'); if (big) b.swap16(); return b; }
var B = Buffer.from, good = 0, decode = [
  [B('h\u00e9 \u20ac \ud83d\ude00', 'utf8'), '', 'h\u00e9 \u20ac \ud83d\ude00', 'utf-8 without a word about it'],
  [B('\ufeffh\u00e9', 'utf8'), 'text/html; charset=windows-1252', 'h\u00e9', 'a mark beats the header'],
  [B([0x68, 0xe9, 0x80, 0x93]), 'text/html; charset=windows-1252', 'h\u00e9\u20ac\u201c', 'header'],
  [B([0x68, 0xe9, 0x80]), 'text/html; charset="ISO-8859-1"', 'h\u00e9\u20ac', 'latin-1 means windows-1252'],
  [B([0x68, 0xe9, 0x20, 0x41]), '', 'h\u00e9 A', 'not utf-8: windows-1252'],
  [Buffer.concat([B('<meta charset=windows-1252>'), B([0xe9])]), '', '<meta charset=windows-1252>\u00e9', 'meta charset'],
  [Buffer.concat([B('<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=iso-8859-1">'), B([0xe9])]), '', '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=iso-8859-1">\u00e9', 'meta http-equiv'],
  [Buffer.concat([B('<!-- <meta charset=windows-1252> --><meta charset=utf-8>'), B('\u00e9')]), '', '<!-- <meta charset=windows-1252> --><meta charset=utf-8>\u00e9', 'a meta in a comment'],
  [Buffer.concat([B([0xff, 0xfe]), utf16('h\u00e9\ud83d\ude00')]), '', 'h\u00e9\ud83d\ude00', 'utf-16, little end first'],
  [Buffer.concat([B([0xfe, 0xff]), utf16('h\u00e9\ud83d\ude00', true)]), 'text/html; charset=utf-8', 'h\u00e9\ud83d\ude00', 'utf-16, big end first'],
  [utf16('h\u00e9'), 'text/html; charset=utf-16le', 'h\u00e9', 'utf-16 by header'],
  [B([0x61, 0xff, 0x62, 0xc3, 0x28, 0xe2, 0x82, 0x63]), 'text/html; charset=utf-8', 'a\ufffdb\ufffd(\ufffdc', 'broken utf-8'],
  [B([0xed, 0xa0, 0x80, 0x61]), 'text/html; charset=utf-8', '\ufffd\ufffd\ufffda', 'a lone surrogate'],
  [B([0xc0, 0xaf, 0xf8]), 'text/html; charset=utf-8', '\ufffd\ufffd\ufffd', 'overlong'],
  [B([0xcf, 0xf0, 0xe8]), 'text/html; charset=windows-1251', '\u041f\u0440\u0438', 'windows-1251'],
  [B([0xf0, 0xd2, 0xc9]), 'text/html; charset=koi8-r', '\u041f\u0440\u0438', 'koi8-r'],
  [B('abc'), 'text/html; charset=nonsense', 'abc', 'an unknown name'], [B(''), '', '', 'nothing']
];
decode.forEach(function (c, i) {
  fs.writeFileSync(path.join(root, dir, 'decode.bin'), c[0]);
  var got = run(['decode', '/' + dir + '/decode.bin'].concat(c[1] ? [c[1]] : []), true).out.replace(/\n$/, '');
  if (got === c[2]) good++; else { bad++; console.log('FAIL decode: ' + c[3] + '\n  want ' + JSON.stringify(c[2]) + '\n  got  ' + JSON.stringify(got)); }
});
said.push(good + ' of ' + decode.length + ' decodings');
said.push(run(['fuzz', seed, '400'], true).last);
// a long page
var t = '<!DOCTYPE html><title>long</title>'; for (var i = 0; i < 4000; i++) t += '<div class="row r' + i % 7 + '" id=r' + i + '><p>Some <b>text</b> with &amp; &eacute; and <a href="/x?y=' + i + '">a link</a>.<ul><li>one<li>two</ul></div>\n';
fs.writeFileSync(path.join(root, dir, 'long.html'), t);
run(['time', '/' + dir + '/long.html'], false);
var m = /parse (\d+) us, (\d+) nodes/.exec(run(['time', '/' + dir + '/long.html'], false).out), ms = m ? m[1] / 1000 : 1e9;
if (ms > 3000) { bad++; console.log('FAIL too slow: ' + ms + ' ms'); }
said.push((t.length >> 10) + ' KB (' + (m && m[2]) + ' nodes) in ' + Math.round(ms) + ' ms');
console.log(said.join('; ')); process.exit(bad ? 1 : 0);
