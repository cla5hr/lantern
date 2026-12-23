'use strict';
// Chinese characters for tools/font.js: reads lib/font/han.txt (how, is explained there) and hands on lines in the form
// of the other files: parts as strokes in the square of the line, the rest as parts scaled into boxes.
var fs = require('fs'), path = require('path');
var X = 7, Y = -9, W = 0.86, H = 0.92;                     // where 0..100 lies in the square of 100 units
function lines(file) {
  var out = [], drawn = new Map(), made = new Map(), order = [];
  function r2(v) { return Math.round(v * 2) / 2; }
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach(function (l) {
    if (!l || l[0] === '#') return;
    if (l[0] === '=') { l.slice(2).split(' ').forEach(function (t) { var c = /^(\{\w+\}|.)/u.exec(t)[0], e = t.slice(c.length); if (e && !made.has(c)) { made.set(c, e); order.push(c); } }); return; }
    var i = l.indexOf(' '); drawn.set(l.slice(0, i), l.slice(i + 1)); order.push(l.slice(0, i));
  });
  function parse(e) {                                      // an arrangement -> its parts with their boxes
    var p = 0, parts = [];
    function item(x0, y0, x1, y1) {
      var c = String.fromCodePoint(e.codePointAt(p));
      if (c === '{') { var z = e.indexOf('}', p) + 1; parts.push([e.slice(p, z), x0, y0, x1, y1]); p = z; return; }
      if (!/[|:-]/.test(c)) { parts.push([c, x0, y0, x1, y1]); p += c.length; return; }
      var m = /^[|:-]([\d.,]+)/.exec(e.slice(p)); if (!m) throw new Error('han.txt: no numbers in ' + e);
      var n = m[1].split(',').map(Number); p += m[0].length;
      var w = x1 - x0, h = y1 - y0;
      if (c === '|') { item(x0, y0, x0 + w * n[0] / 100, y1); item(x0 + w * n[0] / 100, y0, x1, y1); }
      else if (c === '-') { item(x0, y1 - h * n[0] / 100, x1, y1); item(x0, y0, x1, y1 - h * n[0] / 100); }
      else { item(x0, y0, x1, y1); item(x0 + w * n[0] / 100, y0 + h * n[1] / 100, x0 + w * n[2] / 100, y0 + h * n[3] / 100); }
    }
    item(0, 0, 100, 100); if (p !== e.length) throw new Error('han.txt: too much in ' + e);
    return parts;
  }
  var weight = new Map();                                  // strokes, for the pen
  function count(c, depth) {
    if (weight.has(c)) return weight.get(c);
    if (depth > 6) throw new Error('han.txt: circle at ' + c);
    var n = drawn.has(c) ? drawn.get(c).split(' ; ').length : made.has(c) ? parse(made.get(c)).reduce(function (a, q) { return a + count(q[0], depth + 1); }, 0) : NaN;
    if (!(n > 0)) throw new Error('han.txt: no part ' + c);
    weight.set(c, n); return n;
  }
  order.forEach(function (c) {
    var n = count(c, 0), pen = n < 7 ? '' : ' %' + (n < 10 ? 92 : n < 13 ? 86 : 80) + ' ;', text;
    if (drawn.has(c)) text = drawn.get(c).replace(/(-?[\d.]+),(-?[\d.]+)/g, function (m, x, y) { return r2(X + x * W) + ',' + r2(Y + y * H); });
    else text = parse(made.get(c)).map(function (q) {
      var a = (q[3] - q[1]) / 100, b = (q[4] - q[2]) / 100; a = Math.round(a * 100) / 100; b = Math.round(b * 100) / 100;
      return '@' + q[0] + '/' + Math.round(a * 100) + ',' + Math.round(b * 100) + ',' + r2(X + q[1] * W - X * a) + ',' + r2(Y + q[2] * H - Y * b);
    }).join(' ; ');
    out.push(c + ' 100 wide ;' + pen + ' ' + text);
  });
  return out.join('\n');
}
module.exports = lines;
