'use strict';
// Painting: pixels that follow from the page, pairs of pages that must look the same, and every page
// painted in tiles must equal the page painted at once. Pages are in paint/pages.js.
// Usage: node tests/web/paint.test.js [part of a name]
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var only = process.argv[2], cases = [];
var BASE = '<!doctype html><style>body{margin:0;font:16px/20px sans-serif}p{margin:0}</style>';
var kit = {
  c: function (name, html, ask, o) { cases.push({ name: name, html: html, ask: ask || {}, o: o || {} }); },               // ask: {question: answer}
  same: function (name, a, b, o) { cases.push({ name: name, html: a, other: b, ask: {}, o: o || {} }); }                  // o.off: colour steps a pixel may be off, o.n: pixels that may differ
};
require('./paint/pages.js')(kit); require('./paint/effects.js')(kit);
var list = cases.filter(function (k) { return !only || k.name.indexOf(only) >= 0; });
var input = list.map(function (k) {
  return (k.o.size || '200 100') + '\n' + (k.o.set ? k.o.set + '\n' : '') + Object.keys(k.ask).map(function (q) { return q + '\n'; }).join('') + '---\n' + (k.o.raw || BASE) + k.html + (k.other ? '\n+++\n' + (k.o.raw || BASE) + k.other : '') + '\n';
}).join('@@@\n');
var img = C.compile(path.join(__dirname, 'paint_probe.tlw')), checks = 0, bad = 0, cheap = 0;
function fail(k, what) { bad++; if (bad <= 60) console.log('FAIL ' + k.name + ': ' + what); }
[false, true].forEach(function (check) {
  if (check && bad) return;
  var r = U.run(img, { args: [], check: check, stdin: input, limit: 50000, root: path.join(__dirname, '../..') });
  if (r.error) { bad++; console.log('FAIL (memory checks: ' + check + ') stopped: ' + r.error + '\n  ' + r.trace.join('\n  ') + '\nafter ' + r.out.slice(-200)); }
  var parts = r.out.split(/^case \d+\n/m).slice(1);
  if (parts.length !== list.length) fail({ name: 'run' }, parts.length + ' of ' + list.length + ' cases ran');
  list.forEach(function (k, i) {
    if (parts[i] === undefined) return;
    var got = {}, tiles = null, diff = null, glide = null, more = {};
    parts[i].split('\n').forEach(function (l) {
      if (l[0] === '?') { var e = l.indexOf(' ='); got[l.slice(2, e)] = l.slice(e + 2); }
      else if (/tiles \d+$/.test(l)) tiles = l;
      else if (/^glide/.test(l)) glide = l.split(' ').slice(1).map(Number);
      else if (/^(films|touch) /.test(l)) { var v = l.split(' '); more[v[0]] = v.slice(1).map(Number); }
      else if (/^differ/.test(l)) diff = l.split(' ').slice(1).map(Number);
    });
    checks++; if (!k.o.glass && tiles !== 'tiles 0') fail(k, 'painted in tiles: ' + tiles);
    checks++; if (!glide || glide[1] > 2) fail(k, 'after scrolling ' + (glide ? glide[0] + ' pixels are wrong, by up to ' + glide[1] : 'nothing was said'));
    if (glide && glide[2] < 40) cheap++;
    if (k.o.part && glide) { checks++; if (glide[2] > k.o.part) fail(k, glide[2] + ' of 100 painted while scrolling, want ' + k.o.part); }
    ['films', 'touch'].forEach(function (n) {      // o.films, o.touch: so much of the page may be painted
      if (k.o[n]) { checks++; if (!more[n]) fail(k, n + ': nothing was said'); else if (more[n][1] > 2 || more[n][2] > k.o[n]) fail(k, n + ': ' + more[n].join(' ')); }
    });
    if (k.other) { checks++; if (!diff || diff[1] > (k.o.off || 0) || (k.o.n !== undefined && diff[0] > k.o.n)) fail(k, 'pages differ in ' + (diff ? diff[0] + ' pixels, by up to ' + diff[1] + ', first at ' + diff[2] + ',' + diff[3] : '?')); }
    Object.keys(k.ask).forEach(function (q) {
      checks++;
      var t = k.ask[q], g = got[q], ok;
      if (typeof t === 'function') ok = t(/^px/.test(q) ? g.match(/../g).map(function (x) { return parseInt(x, 16); }) : +g);
      else if (/^px/.test(q)) { var a = g.match(/../g), b = t.match(/../g); ok = a.every(function (x, j) { return Math.abs(parseInt(x, 16) - parseInt(b[j], 16)) <= (k.o.off || 0); }); }
      else ok = +g === t;
      if (!ok) fail(k, q + ' want ' + t + ' got ' + g);
    });
  });
});
console.log('paint: ' + (checks - bad) + ' of ' + checks + ' checks passed (' + list.length + ' pages, translated and with memory checks; ' + (cheap >> 1) + ' scrolled in parts)');
process.exitCode = bad ? 1 : 0;
