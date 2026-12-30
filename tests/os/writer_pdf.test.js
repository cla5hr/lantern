'use strict';
// The PDFs of Writer (apps/writer/pdf.tlw), read by a small reader of our own: every object is where the table says, every reference leads
// somewhere, every stream unpacks, the pictures have as many bytes as they say, and the text that can be copied is the text that was written.
var zlib = require('zlib'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), img = C.compile('tests/os/writer_pdf.tlw'), good = 0, bad = 0, names = {};
function ok(v, what) { if (v) { good++; return true; } bad++; names[what] = (names[what] || 0) + 1; if (names[what] < 4) console.log('FAIL ' + what); return false; }
function utf16(h) { var s = ''; for (var i = 0; i + 3 < h.length; i += 4) s += String.fromCharCode(parseInt(h.substr(i, 4), 16)); return s; }
function read(b, texts, heads, n) {
  var s = b.toString('latin1'), m = /startxref\n(\d+)\n%%EOF\n$/.exec(s), at = m && +m[1], objs = [null], root = '', fonts = {}, all = '';
  if (!ok(/^%PDF-1\.4\n/.test(s) && m && s.substr(at, 5) === 'xref\n', n + ': begins and ends as it has to')) return;
  var rows = s.slice(at).split('\n'), size = +rows[1].split(' ')[1];
  ok(+/\/Size (\d+)/.exec(s.slice(at))[1] === size, n + ': the size');
  for (var i = 1; i < size; i++) {
    var p = +rows[2 + i].slice(0, 10), h = i + ' 0 obj\n'; if (!ok(rows[2 + i].length === 19 && s.substr(p, h.length) === h, n + ': object ' + i + ' is where the table says')) return;
    var e = s.indexOf('\nendobj', p), t = s.indexOf('stream\n', p), o = { dict: s.slice(p + h.length, t >= 0 && t < e ? t : e) };
    if (t >= 0 && t < e) { var len = +/\/Length (\d+) >>\n$/.exec(o.dict)[1]; o.raw = b.subarray(t + 7, t + 7 + len); ok(s.substr(t + 7 + len, 17) === '\nendstream\nendobj', n + ': the length of a stream'); if (/FlateDecode/.test(o.dict)) { try { o.data = zlib.inflateSync(o.raw); } catch (x) { ok(false, n + ': a stream unpacks'); return; } } }
    objs.push(o);
  }
  objs.forEach(function (o, i) { if (o) (o.dict.match(/(\d+) 0 R/g) || []).forEach(function (r) { ok(objs[parseInt(r, 10)], n + ': a reference leads somewhere'); }); });
  objs.forEach(function (o, i) {
    if (!o) return; var q;
    if (/\/Subtype \/Image/.test(o.dict) && o.data) { var w = +/\/Width (\d+)/.exec(o.dict)[1], h = +/\/Height (\d+)/.exec(o.dict)[1]; ok(o.data.length === (/DeviceGray/.test(o.dict) ? w * h : (w * 3 + 1) * h), n + ': a picture is complete'); }
    if (/\/Subtype \/Type3/.test(o.dict)) {
      var map = {}, cm = objs[+/\/ToUnicode (\d+)/.exec(o.dict)[1]].data.toString('latin1'), re = /<([0-9A-F]{2})> <([0-9A-F]*)>/g, last = +/\/LastChar (\d+)/.exec(o.dict)[1];
      cm = cm.slice(cm.indexOf('beginbfchar')); while ((q = re.exec(cm))) map[parseInt(q[1], 16)] = utf16(q[2]); fonts[i] = map;
      ok(Object.keys(map).length === last && (/\/Widths \[([^\]]*)\]/.exec(o.dict)[1].match(/[\d.]+/g) || []).length === last && (o.dict.match(/\/g\d+ \d+ 0 R/g) || []).length === last, n + ': a font has everything for each letter');
    }
  });
  var kids = objs[2].dict.match(/(\d+) 0 R/g).map(function (r) { return parseInt(r, 10); }); ok(+/\/Count (\d+)/.exec(objs[2].dict)[1] === kids.length && kids.length > 0, n + ': as many pages as it says');
  kids.forEach(function (k) {
    var c = objs[+/\/Contents (\d+)/.exec(objs[k].dict)[1]].data.toString('latin1'), re = /BT \/F(\d+) [\d.]+ Tf 1 0 0 1 ([-\d.]+) ([-\d.]+) Tm \[([^\]]*)\] TJ ET/g, q, r, parts = 0;
    while ((q = re.exec(c))) { parts++; ok(fonts[q[1]], n + ': a font that is there'); r = (q[4].match(/<[0-9A-F]+>/g) || []).join('').replace(/[<>]/g, ''); for (var i = 0; i < r.length; i += 2) { var u = fonts[q[1]][parseInt(r.substr(i, 2), 16)]; if (u === undefined) ok(false, n + ': a letter that is there'); else all += u; } }
    ok((c.match(/BT/g) || []).length === parts, n + ': only what we know in a page'); ok((c.match(/^q /gm) || []).length === (c.match(/ Q$/gm) || []).length, n + ': what is opened is closed');
    (c.match(/\/I(\d+) Do/g) || []).forEach(function (r) { ok(new RegExp('/I' + r.slice(2, -3) + ' ' + r.slice(2, -3) + ' 0 R').test(objs[k].dict), n + ': a picture the page knows'); });
  });
  var clean = function (t) { return t.replace(/[\s\u00ad\ufffc-]/g, ''); }; all = clean(all.normalize('NFC'));
  texts.forEach(function (t) { var w = clean(t.slice(1).normalize('NFC')); if (t[0] === '=') { if (t.indexOf('\ufffc') < 0) ok(w.length > 200 || all.indexOf(w) >= 0, n + ': a paragraph can be found: ' + w.slice(0, 60)); } else Array.from(w).forEach(function (c) { if (all.indexOf(c) < 0 && !/[()<>\[\]]/.test(c)) ok(false, n + ': the letter ' + c); }); });
  m = /\/Outlines (\d+)/.exec(objs[1].dict); ok(!!m === heads > 0, n + ': contents, if there are headings');
  if (m) { var seen = 0, walk = function (id, up) { var last = 0; while (id && seen < 9999) { var d = objs[id].dict; seen++; ok(+/\/Parent (\d+)/.exec(d)[1] === up && (last ? +(/\/Prev (\d+)/.exec(d) || [])[1] === last : !/\/Prev/.test(d)), n + ': a heading knows its neighbours'); var f = /\/First (\d+)/.exec(d); if (f) walk(+f[1], id); last = id; f = /\/Next (\d+)/.exec(d); id = f ? +f[1] : 0; } ok(last === +/\/Last (\d+)/.exec(objs[up].dict)[1], n + ': the last heading'); }; walk(+/\/First (\d+)/.exec(objs[+m[1]].dict)[1], +m[1]); ok(seen === heads, n + ': all headings are in the contents'); }
}
var count = 0;
[[0, 60, false], [60, 66, true]].forEach(function (how) {
  var parts = [], r = U.run(img, { args: [String(how[0]), String(how[1])], check: how[2], out: function (b) { parts.push(b); } }), b = Buffer.concat(parts), at = 0;
  if (r.error || r.code !== 0) { bad++; console.log(r.error || 'ended with ' + r.code, (r.trace || []).join('\n')); }
  while (at < b.length && b[at] === 64) { var e = b.indexOf(10, at), h = b.toString('latin1', at + 1, e).split(' ').map(Number), t = b.toString('utf8', e + 1, e + 1 + h[0]).split('\n').filter(Boolean); at = e + 1 + h[0]; read(b.subarray(at, at + h[1]), t, h[2], count++); at += h[1] + 1; }
});
ok(count === 66, 'all of them were made');
console.log('Writer, PDF: ' + good + ' of ' + (good + bad) + ' checks passed, ' + count + ' files');
process.exitCode = bad ? 1 : 0;
