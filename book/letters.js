'use strict';
// Lantern's own letters as SVG: every glyph is a set of pen strokes (lib/font/glyphs.txt), drawn here with a real pen instead of pixels.
//   letters.text('Hello', { size, color, bold, x, y, anchor }) -> <g>…</g>, y is the baseline        letters.width(s, size) -> width
var fs = require('fs'), path = require('path'), G = Object.create(null), K = 0.5523;
fs.readFileSync(path.join(__dirname, '../lib/font/glyphs.txt'), 'utf8').split('\n').forEach(function (l) {
  if (!l || /^# -|^# [A-Zx=]|^#   /.test(l) || /^mono:/.test(l)) return;
  var i = l.indexOf(' '), name = l.slice(0, i), rest = l.slice(i + 1), j = rest.indexOf(' '), adv = +(j < 0 ? rest : rest.slice(0, j)); if (!(adv > 0)) return;
  G[name === 'space' ? ' ' : name] = { adv: adv, strokes: j < 0 ? [] : rest.slice(j + 1).split(';').map(function (s) { return s.trim(); }) };
});
function n(v) { return String(Math.round(v * 100) / 100); }
function draw(g, x0, y0, k) { // -> [path of lines, path of dots]
  var line = '', dots = '';
  function X(v) { return x0 + v * k; } function Y(v) { return y0 - v * k; }
  g.strokes.forEach(function (s) {
    var x = 0, y = 0, first = true;
    s.split(/\s+/).forEach(function (p) {
      var m = /^([vhq*]?):?(.*)$/.exec(p), c = m[2].split(',').map(Number), a = m[1];
      if (a === '*') { dots += 'M' + n(X(c[0])) + ' ' + n(Y(c[1])) + 'h.05'; return; }
      if (a === 'q') { line += 'Q' + n(X(c[0])) + ' ' + n(Y(c[1])) + ' ' + n(X(c[2])) + ' ' + n(Y(c[3])); x = c[2]; y = c[3]; return; }
      if (a === 'v') line += 'C' + n(X(x)) + ' ' + n(Y(y + K * (c[1] - y))) + ' ' + n(X(c[0] - K * (c[0] - x))) + ' ' + n(Y(c[1])) + ' ' + n(X(c[0])) + ' ' + n(Y(c[1]));
      else if (a === 'h') line += 'C' + n(X(x + K * (c[0] - x))) + ' ' + n(Y(y)) + ' ' + n(X(c[0])) + ' ' + n(Y(c[1] - K * (c[1] - y))) + ' ' + n(X(c[0])) + ' ' + n(Y(c[1]));
      else line += (first ? 'M' : 'L') + n(X(c[0])) + ' ' + n(Y(c[1]));
      x = c[0]; y = c[1]; first = false;
    });
  });
  return [line, dots];
}
function glyph(c) { return G[c] || G[{ '\u00a0': ' ', '\u2011': '-' }[c]] || (c.normalize('NFD').length > 1 && G[c.normalize('NFD')[0]]) || null; }
function width(s, size) { var w = 0; for (var c of String(s)) { var g = glyph(c); if (!g) throw new Error('no letter for ' + c + ' in ' + s); w += g.adv; } return w * size / 100; }
function text(s, o) {
  var k = o.size / 100, x = o.x || 0, y = o.y || 0, w = width(s, o.size), l = '', d = '', pen = o.size * (o.bold ? 0.125 : o.size > 22 ? 0.076 : 0.084) * (o.pen || 1);
  if (o.anchor === 'middle') x -= w / 2; else if (o.anchor === 'end') x -= w;
  for (var c of String(s)) { var g = glyph(c), r = draw(g, x, y, k); l += r[0]; d += r[1]; x += g.adv * k; }
  return '<g fill="none" stroke="' + (o.color || '#1d1930') + '" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + n(pen) + '"' + (o.extra || '') + '>' + (l ? '<path d="' + l + '"/>' : '') + (d ? '<path stroke-width="' + n(pen * 1.32) + '" d="' + d + '"/>' : '') + '</g>';
}
// Words broken into lines no wider than w.
function wrap(s, size, w) { var out = [], line = ''; s.split(' ').forEach(function (t) { var next = line ? line + ' ' + t : t; if (line && width(next, size) > w) { out.push(line); line = t; } else line = next; }); if (line) out.push(line); return out; }
module.exports = { text: text, width: width, wrap: wrap, glyph: function (c) { return G[c]; }, draw: draw };
