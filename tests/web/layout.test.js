'use strict';
// Layout: small pages whose rectangles follow from the rules of CSS. Text widths come from the
// machine's own font tables, everything else is worked out by hand. The pages are in layout/*.js.
// Usage: node tests/web/layout.test.js [part of a name]
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var only = process.argv[2], cases = [], F = {};
var BASE = '<!doctype html><style>body{margin:0;font:16px/20px sans-serif}p{margin:0}</style>';
var kit = {
  F: F,                                          // F[size]: {asc, desc, line, adv}, filled in by the run
  // c(name, html, {id: [x, y, w, h]}, {ask: {question: answer}, raw: start of the page, page: [w, h]}); null: any value
  c: function (name, html, want, o) { if (!o || !o.skip) cases.push({ name: name, html: html, want: want, o: o || {} }); },
  d: function (id, style, inner) { return '<div id=' + id + ' style="' + (style || '') + '">' + (inner || '') + '</div>'; },
  T: function (f) { return { calc: f }; },       // a value that needs the font tables
  w: function (text, size) { var f = F[size || 16], n = 0; for (var i = 0; i < text.length; i++) n += f.adv[text.charCodeAt(i) - 32]; return n; },
  asc20: function () { return F[16].asc + Math.floor((20 - F[16].asc - F[16].desc) / 2); },         // baseline of a 20 px line
  at: function (x, line) { return [x, { calc: function () { return line * 20 + Math.floor((20 - F[16].asc - F[16].desc) / 2); } }, 1, null]; }        // a caret in line n
};
require('./layout/flow.js')(kit);
require('./layout/boxes.js')(kit);
require('./layout/more.js')(kit);
require('./layout/lines.js')(kit);

var list = cases.filter(function (k) { return !only || k.name.indexOf(only) >= 0; });
var input = list.map(function (k) { return '800 600\n' + Object.keys(k.o.ask || {}).map(function (q) { return q + '\n'; }).join('') + '---\n' + (k.o.raw || BASE) + k.html + '\n'; }).join('@@@\n');
var img = C.compile(path.join(__dirname, 'layout_probe.tlw')), checks = 0, bad = 0;
function fail(k, what) { bad++; if (bad <= 80) console.log('FAIL ' + k.name + ': ' + what); }
function val(x) { return x && x.calc ? x.calc() : x; }
function same(want, got) { return want === null || Math.abs(val(want) - got) < 0.05; }
function show(l) { return l.map(function (x) { return x === null ? '-' : +val(x).toFixed(2); }).join(' '); }
[false, true].forEach(function (check) {
  var r = U.run(img, { args: [], check: check, stdin: input, limit: 50000 });
  if (r.error) { bad++; console.log('FAIL (memory checks: ' + check + ') stopped: ' + r.error + '\n  ' + r.trace.join('\n  ') + '\nafter ' + r.out.slice(-200)); }
  r.out.split('\n').forEach(function (l) { var m = /^font (\d+) (\d+) (\d+) (\d+) (.*)/.exec(l); if (m) F[m[1]] = { asc: +m[2], desc: +m[3], line: +m[4], adv: m[5].split(' ').map(Number) }; });
  var parts = r.out.split(/^case \d+\n/m).slice(1);
  if (parts.length !== list.length) fail({ name: 'run' }, parts.length + ' of ' + list.length + ' cases ran');
  if (check && bad) return;
  list.forEach(function (k, i) {
    if (parts[i] === undefined) return;
    var rects = {}, asks = {}, page = null;
    parts[i].split('\n').forEach(function (l) {
      if (l[0] === '#') { var p = l.slice(1).split(' '); rects[p[0]] = p[1] === 'none' ? null : p.slice(1).map(Number); }
      else if (l[0] === '?') { var e = l.indexOf(' ='); asks[l.slice(2, e)] = l.slice(e + 3); }
      else if (/^page/.test(l)) page = l.split(' ').slice(1).map(Number);
    });
    Object.keys(k.want).forEach(function (id) {
      checks++;
      var g = rects[id], t = k.want[id];
      if (g === undefined) return fail(k, '#' + id + ' missing');
      if ((g === null) !== (t === null)) return fail(k, '#' + id + ' want ' + (t && show(t)) + ' got ' + g);
      if (g && !t.every(function (x, j) { return same(x, g[j]); })) fail(k, '#' + id + ' want ' + show(t) + ' got ' + show(g));
    });
    if (k.o.page) { checks++; if (page.join() !== k.o.page.join()) fail(k, 'page ' + page); }
    Object.keys(k.o.ask || {}).forEach(function (q) {
      var t = k.o.ask[q], g = asks[q];
      if (t === null) return;
      checks++;
      if (g === undefined) return fail(k, q + ': no answer');
      var n = g.split(',').filter(Boolean).map(function (x) { return x.trim().split(' ').map(Number); });
      if (typeof t === 'function' ? !t(n) : typeof t === 'string' ? g !== t : !t.every(function (x, j) { return same(x, n[0][j]); })) fail(k, q + ' want ' + (Array.isArray(t) ? show(t) : t) + ' got ' + g);
    });
  });
});
console.log('layout: ' + (checks - bad) + ' of ' + checks + ' checks passed (' + list.length + ' pages, translated and with memory checks)');
process.exitCode = bad ? 1 : 0;
