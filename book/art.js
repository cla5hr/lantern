'use strict';
// The drawings of the book, as SVG. All words in them are written with Lantern's own letters (letters.js).
// art.draw(name, options) -> '<svg …>'. A drawing is 720 units wide, which is the width of the text (154 mm).
var L = require('./letters.js'), fs = require('fs'), path = require('path'), zlib = require('zlib');
var C = { ink: '#1d1930', plum: '#5a3a7a', lilac: '#cdbbe2', mist: '#efe9f5', ember: '#d9782d', rust: '#a4531b', lamp: '#ffd98a', sand: '#fbf1dd', leaf: '#4f8a62', mint: '#dcebe1', sky: '#4f7fa8', ice: '#dfeaf3', rose: '#c25f4a', blush: '#f8e2da', grey: '#857c93', line: '#c9bfd3', white: '#ffffff' };
function r(v) { return Math.round(v * 100) / 100; }
// ---- pencil and ruler ----
function T(x, y, s, o) { o = o || {}; return L.text(String(s), { x: x, y: y, size: o.size || 15, color: o.color || C.ink, bold: o.bold, anchor: o.at || 'start', extra: o.extra }); }
function TT(x, y, s, w, o) { o = o || {}; var z = o.size || 14, h = o.lead || z * 1.3; return L.wrap(s, z, w).map(function (l, i) { return T(x, y + i * h, l, o); }).join(''); } // several lines, broken at w
function lines(s, z, w) { return L.wrap(s, z, w).length; }
function mono(x, y, s, o) { o = o || {}; return '<text xml:space="preserve" x="' + x + '" y="' + y + '" font-family="Cascadia Mono, Consolas, monospace" font-size="' + (o.size || 13) + '" fill="' + (o.color || C.ink) + '" text-anchor="' + (o.at || 'start') + '"' + (o.bold ? ' font-weight="700"' : '') + '>' + String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>'; }
function R(x, y, w, h, o) { o = o || {}; return '<rect x="' + r(x) + '" y="' + r(y) + '" width="' + r(w) + '" height="' + r(h) + '" rx="' + (o.r === undefined ? 6 : o.r) + '" fill="' + (o.fill || 'none') + '"' + (o.stroke ? ' stroke="' + o.stroke + '" stroke-width="' + (o.sw || 1.4) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') : '') + (o.op ? ' opacity="' + o.op + '"' : '') + '/>'; }
function B(x, y, w, h, s, o) { // a box with words in its middle; '|' breaks a line
  o = o || {}; var z = o.size || 15, ls = String(s).split('|').reduce(function (a, t) { return a.concat(L.wrap(t, z, w - 12)); }, []), lh = z * 1.28, y0 = y + h / 2 - (ls.length - 1) * lh / 2 + z * 0.34;
  return R(x, y, w, h, { fill: o.fill || C.mist, stroke: o.stroke, r: o.r, sw: o.sw, dash: o.dash }) + ls.map(function (l, i) { return T(x + w / 2, y0 + i * lh, l, { size: z, at: 'middle', color: o.color, bold: o.bold && (i === 0 || o.bold === 2) }); }).join('');
}
function P(d, o) { o = o || {}; return '<path d="' + d + '" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke || (o.fill ? 'none' : C.grey)) + '" stroke-width="' + (o.sw || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + '/>'; }
function A(x1, y1, x2, y2, o) { // an arrow
  o = o || {}; var a = Math.atan2(y2 - y1, x2 - x1), z = o.head || 7, c = o.color || C.grey;
  return P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x2) + ' ' + r(y2), { stroke: c, sw: o.sw, dash: o.dash }) + (o.none ? '' : P('M' + r(x2 - z * Math.cos(a - 0.45)) + ' ' + r(y2 - z * Math.sin(a - 0.45)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - z * Math.cos(a + 0.45)) + ' ' + r(y2 - z * Math.sin(a + 0.45)), { stroke: c, sw: o.sw }));
}
function O(x, y, q, o) { o = o || {}; return '<circle cx="' + r(x) + '" cy="' + r(y) + '" r="' + r(q) + '" fill="' + (o.fill || 'none') + '"' + (o.stroke ? ' stroke="' + o.stroke + '" stroke-width="' + (o.sw || 1.4) + '"' : '') + '/>'; }
function IMG(x, y, w, h, f, o) { o = o || {}; return '<image x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="' + (o.par || 'xMidYMid slice') + '" href="file:///' + path.join(__dirname, f).replace(/\\/g, '/').replace(/ /g, '%20') + '"' + (o.extra || '') + '/>'; }
function S(h, body, w) { return '<svg viewBox="0 0 ' + (w || 720) + ' ' + r(h) + '" xmlns="http://www.w3.org/2000/svg">' + (Array.isArray(body) ? body.join('') : body) + '</svg>'; }
function each(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }
function brace(x1, x2, y, up) { var d = up ? -7 : 7, m = (x1 + x2) / 2; return P('M' + x1 + ' ' + y + 'v' + d + 'H' + m + 'v' + d * 0.8 + 'v' + -d * 0.8 + 'H' + x2 + 'v' + -d, { stroke: C.grey, sw: 1.2 }); }
function pixels(file) { // a picture made by host/png.js: {w, h, at(x, y) -> [r, g, b]}
  var b = fs.readFileSync(path.join(__dirname, file)), w = b.readUInt32BE(16), h = b.readUInt32BE(20), z = [], p = 33; while (b.toString('latin1', p + 4, p + 8) === 'IDAT') { z.push(b.subarray(p + 8, p + 8 + b.readUInt32BE(p))); p += 12 + b.readUInt32BE(p); }
  var q = zlib.inflateSync(Buffer.concat(z)); return { w: w, h: h, at: function (x, y) { var i = y * (w * 3 + 1) + 1 + x * 3; return [q[i], q[i + 1], q[i + 2]]; } };
}
var D = {};
// ---- part 1 ----
D.fourparts = function () {
  return S(300, [
    B(250, 104, 220, 92, 'The processor|does the steps', { fill: C.ember, color: C.white, bold: true, size: 19 }), B(20, 104, 170, 92, 'The memory|numbered pigeonholes, empty without power', { fill: C.mist, bold: true, size: 15 }), B(530, 104, 170, 92, 'The disk|keeps what is on it', { fill: C.mist, bold: true, size: 15 }),
    A(194, 138, 246, 138, { color: C.ink }), A(246, 162, 194, 162, { color: C.ink }), A(474, 138, 526, 138, { color: C.ink }), A(526, 162, 474, 162, { color: C.ink }),
    B(110, 232, 116, 46, 'keyboard', { fill: C.ice }), B(240, 232, 104, 46, 'mouse', { fill: C.ice }), A(180, 230, 296, 199, { color: C.sky }), A(292, 230, 334, 199, { color: C.sky }),
    B(376, 232, 104, 46, 'screen', { fill: C.sand }), B(494, 232, 116, 46, 'loudspeaker', { fill: C.sand }), A(386, 199, 424, 229, { color: C.rust }), A(424, 199, 540, 229, { color: C.rust }),
    B(290, 14, 140, 46, 'network', { fill: C.mint }), A(348, 64, 348, 101, { color: C.leaf }), A(372, 101, 372, 64, { color: C.leaf }), T(130, 222, 'in', { size: 13, color: C.sky }), T(588, 222, 'out', { size: 13, color: C.rust })]);
};
D.counting = function () {
  var x0 = 92, w = 70;
  return S(150, [T(0, 38, 'ten digits', { size: 15, color: C.grey }), T(0, 92, 'two digits', { size: 15, color: C.grey }), each(9, function (i) { var b = i.toString(2); while (b.length < 4) b = '0' + b; return R(x0 + i * w, 8, w - 8, 130, { fill: i % 2 ? C.mist : C.sand }) + T(x0 + i * w + (w - 8) / 2, 42, i, { size: 27, at: 'middle', bold: true }) + each(4, function (k) { var on = b[k] === '1'; return O(x0 + i * w + 11 + k * 13.5, 104, 5.2, { fill: on ? C.ember : C.white, stroke: on ? C.ember : C.line }); }) + T(x0 + i * w + (w - 8) / 2, 85, b.replace(/^0+(?=.)/, ''), { size: 17, at: 'middle', color: C.rust, bold: true }); })]);
};
D.byte = function () {
  var bits = '01001101', x0 = 32, w = 82;
  return S(168, [each(8, function (i) { var on = bits[i] === '1', v = 128 >> i; return T(x0 + i * w + 36, 22, v, { size: 16, at: 'middle', color: on ? C.rust : C.grey, bold: on }) + R(x0 + i * w, 34, 72, 66, { fill: on ? C.lamp : C.mist, stroke: on ? C.ember : C.line }) + T(x0 + i * w + 36, 80, bits[i], { size: 38, at: 'middle', bold: on, color: on ? C.ink : C.grey }) + (on ? A(x0 + i * w + 36, 104, x0 + i * w + 36, 124, { color: C.ember }) + T(x0 + i * w + 36, 146, v, { size: 19, at: 'middle', bold: true, color: C.rust }) : ''); }), T(x0 + 1 * w + 118, 146, '+', { size: 19, at: 'middle' }), T(x0 + 4 * w + 78, 146, '+', { size: 19, at: 'middle' }), T(x0 + 6 * w + 36, 146, '+', { size: 19, at: 'middle' })]);
};
D.letters = function () {
  var s = 'moth', x0 = 60, w = 160;
  return S(150, each(4, function (i) { var c = s.charCodeAt(i), b = c.toString(2); while (b.length < 8) b = '0' + b; return R(x0 + i * w, 6, 136, 132, { fill: i % 2 ? C.sand : C.mist }) + T(x0 + i * w + 68, 60, s[i], { size: 54, at: 'middle', bold: true }) + T(x0 + i * w + 68, 98, c, { size: 24, at: 'middle', color: C.rust, bold: true }) + mono(x0 + i * w + 68, 124, b, { at: 'middle', size: 14, color: C.grey }); }));
};
D.pixels = function () {
  var im = pixels('img/hero.png'), X = 12, Y = 975, W = 27, H = 20, k = 14, o = '', x, y;
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var c = im.at(X + x, Y + y); o += '<rect x="' + (x * k + 0.4) + '" y="' + (y * k + 0.4) + '" width="' + (k - 0.8) + '" height="' + (k - 0.8) + '" fill="rgb(' + c.join() + ')"/>'; }
  var pick = [[12, 9], [13, 2], [22, 6]], ry = 24;
  return S(286, [o, pick.map(function (p, i) { var c = im.at(X + p[0], Y + p[1]), yy = ry + i * 88, cx = p[0] * k + k / 2, cy = p[1] * k + k / 2; return O(cx, cy, 10, { stroke: C.white, sw: 2.4 }) + O(cx, cy, 11.6, { stroke: C.ink, sw: 1 }) + P('M' + (cx + 12) + ' ' + cy + 'L392 ' + (yy + 24) + 'H410', { stroke: C.ink, sw: 1.2 }) + R(414, yy, 48, 48, { fill: 'rgb(' + c.join() + ')', stroke: C.line }) + [['red', c[0], '#c0392b'], ['green', c[1], '#3c8d4a'], ['blue', c[2], '#2f66b0']].map(function (q, j) { return T(478, yy + 11 + j * 18, q[0], { size: 13.5 }) + R(526, yy + 2 + j * 18, 130, 9, { fill: C.mist, r: 3 }) + R(526, yy + 2 + j * 18, Math.max(3, 130 * q[1] / 255), 9, { fill: q[2], r: 3 }) + T(666, yy + 11 + j * 18, q[1], { size: 13.5, bold: true }); }).join(''); }).join('')]);
};
D.waves = function () {
  var N = ['square', 'triangle', 'saw', 'noise', 'sine'], w = 136, seed = 5;
  return S(120, N.map(function (n, i) {
    var x0 = i * 146 + 2, d = '', k; if (n === 'square') d = 'M0 60V24H17V96H34V24H51V96H68V24H85V96H102V24H119V96H132V60'; else if (n === 'triangle') { d = 'M0 60'; for (k = 0; k < 4; k++) d += 'L' + (k * 33 + 8) + ' 24L' + (k * 33 + 25) + ' 96L' + (k * 33 + 33) + ' 60'; } else if (n === 'saw') { d = 'M0 96'; for (k = 0; k < 4; k++) d += 'L' + (k * 33 + 33) + ' 24V96'; }
    else if (n === 'noise') { d = 'M0 60'; for (k = 1; k < 44; k++) { seed = (seed * 1664525 + 1013904223) % 4294967296; d += 'L' + k * 3 + ' ' + r(26 + 68 * (seed / 4294967296)); } } else { d = 'M0 60'; for (k = 1; k <= 66; k++) d += 'L' + k * 2 + ' ' + r(60 - 36 * Math.sin(k * 2 / 33 * 2 * Math.PI)); }
    return R(x0, 4, w, 104, { fill: C.mist }) + '<g transform="translate(' + (x0 + 2) + ' -6) scale(1 .9)">' + P(d, { stroke: C.ember, sw: 2 }) + '</g>' + T(x0 + w / 2, 101, n, { size: 14, at: 'middle' });
  }));
};
D.nand = function () {
  var rows = [[0, 0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
  return S(180, [P('M96 40H150C200 40 224 66 224 92S200 144 150 144H96Z', { fill: C.lamp, stroke: C.ink, sw: 2 }), O(233, 92, 8, { fill: C.white, stroke: C.ink, sw: 2 }), P('M40 66H96M40 118H96M241 92H292', { stroke: C.ink, sw: 2 }), T(28, 71, 'A', { size: 18, at: 'middle', bold: true }), T(28, 123, 'B', { size: 18, at: 'middle', bold: true }), T(304, 97, 'out', { size: 17, bold: true }), T(152, 98, 'NAND', { size: 18, at: 'middle', bold: true }),
    ['A', 'B', 'out'].map(function (h, j) { return T(430 + j * 90, 26, h, { size: 16, at: 'middle', bold: true }); }).join(''), P('M390 36H650', { stroke: C.ink }), rows.map(function (q, i) { return q.map(function (v, j) { return O(430 + j * 90, 56 + i * 32, 11, { fill: v ? (j === 2 ? C.ember : C.lamp) : C.white, stroke: v ? C.ember : C.line }) + T(430 + j * 90, 61 + i * 32, v, { size: 14, at: 'middle', bold: true, color: v && j === 2 ? C.white : C.ink }); }).join(''); }).join('')]);
};
D.adder = function () {
  function cell(x, a, b, c, s, co) { return R(x, 70, 96, 66, { fill: C.lamp, stroke: C.ember }) + T(x + 48, 108, 'adds', { size: 16, at: 'middle' }) + A(x + 28, 40, x + 28, 67, { color: C.ink }) + A(x + 66, 40, x + 66, 67, { color: C.ink }) + T(x + 28, 32, a, { size: 20, at: 'middle', bold: true }) + T(x + 66, 32, b, { size: 20, at: 'middle', bold: true, color: C.plum }) + A(x + 48, 139, x + 48, 164, { color: C.ink }) + T(x + 48, 186, s, { size: 22, at: 'middle', bold: true, color: C.rust }); }
  var a = '0110', b = '0111', s = '1101', co = '0110';
  return S(200, [T(0, 32, '6 =', { size: 17 }), T(0, 52, '7 =', { size: 17, color: C.plum }), T(0, 186, '13 =', { size: 17, color: C.rust, bold: true }), each(4, function (i) { return cell(110 + i * 146, a[i], b[i], 0, s[i]); }), each(4, function (i) { return i === 0 ? '' : A(110 + i * 146 - 2, 103, 110 + i * 146 - 47, 103, { color: C.rose, sw: 2 }) + T(110 + i * 146 - 25, 94, co[i], { size: 14, at: 'middle', color: C.rose, bold: true }); }), T(684, 94, 'carry', { size: 13, color: C.rose, at: 'middle' }), T(640, 108, '', {})]);
};
D.street = function () {
  var v = ['e8', '03', '00', '00', '0c', '61'], a0 = 70000;
  return S(164, [each(6, function (i) { var x = 30 + i * 112, mine = i < 4; return P('M' + x + ' 62L' + (x + 48) + ' 26L' + (x + 96) + ' 62', { fill: mine ? C.ember : C.line, stroke: 'none' }) + R(x + 6, 62, 84, 62, { fill: mine ? C.sand : C.mist, r: 0 }) + T(x + 48, 104, v[i], { size: 28, at: 'middle', bold: mine, color: mine ? C.ink : C.grey }) + T(x + 48, 148, a0 + i, { size: 14, at: 'middle', color: C.grey }); }), brace(36, 456, 20, true), T(246, 8.5, '', {})]);
};
D.memmap = function () {
  var rows = [[34, 'nothing', '0', 'whoever goes here falls into a hole: null pointers', C.white, C.line], [22, 'reserved', '65,536', 'the registers and notes of the engine', C.mist], [64, 'programs', '69,632', 'the orders of the kernel and of everything that runs: 8 MB', C.lamp], [150, 'data', '8,454,144', 'the kernel\'s notes, pictures of windows, and all the memory programs ask for: about 247 MB', C.sand]], y = 14;
  return S(306, rows.map(function (q, i) { var o = T(118, y + 5, q[2], { size: 13, at: 'end', color: C.grey }) + B(130, y, 190, q[0], q[1], { fill: q[4], stroke: q[5] || C.ember, r: 0, size: q[0] < 30 ? 13 : 17, bold: true, dash: i ? '' : '5 5' }) + TT(338, y + Math.min(q[0] / 2 + 5, 30), q[3], 360, { size: 15 }); y += q[0] + (i === 0 ? 0 : 0); return o; }).join('') + T(118, y + 5, '268,500,992', { size: 13, at: 'end', color: C.grey }));
};
D.tower = function () {
  var L1 = [['Programs and games', 'the editor, Paint, Vesper ...', C.lamp], ['Moth and Flit', 'web browser and JavaScript engine', C.lamp], ['Hearth', 'the operating system: files, windows, turns', C.lamp], ['Tallow', 'the language all of that is written in', '#ffe3a8'], ['Wick', 'the processor, with memory and devices', '#ffe3a8'], ['Your browser', 'runs the page', C.mist], ['Your operating system', 'Windows, macOS, Linux', C.mist], ['Your laptop', 'metal, sand and electricity', C.mist]];
  return S(416, [L1.map(function (q, i) { var w = 420 + i * 14, y = 8 + i * 50; return R(300 - w / 2 + 40, y, w, 45, { fill: q[2], stroke: i < 5 ? C.ember : C.line, r: 4 }) + T(340, y + 21, q[0], { size: 17, at: 'middle', bold: true }) + T(340, y + 37, q[1], { size: 12.5, at: 'middle', color: C.grey }); }).join(''), P('M618 12V252', { stroke: C.ember, sw: 2.4 }), T(632, 126, 'Lantern', { size: 18, bold: true, color: C.rust }), TT(632, 146, 'one file', 86, { size: 14, color: C.rust }), P('M650 262V402', { stroke: C.line, sw: 2.4 }), TT(662, 326, 'what was there', 58, { size: 13, color: C.grey })]);
};
// ---- part 2 ----
D.cycle = function () {
  function n(x, y, k, s) { return B(x - 92, y - 32, 184, 64, s, { fill: k ? C.sand : C.lamp, stroke: C.ember, bold: true, size: 16 }); }
  return S(260, [n(360, 40, 0, 'Fetch|the order under the finger'), n(580, 130, 1, 'Take it apart|what, and with which registers?'), n(360, 220, 1, 'Do it|add, fetch, store, compare'), n(140, 130, 1, 'Move the finger|to the next one, or jump'), P('M456 40C540 40 580 60 580 92', { stroke: C.rust, sw: 2 }), A(580, 84, 580, 95, { color: C.rust, sw: 2 }), P('M580 166C580 200 530 220 462 220', { stroke: C.rust, sw: 2 }), A(470, 220, 457, 220, { color: C.rust, sw: 2 }), P('M264 220C190 220 140 200 140 168', { stroke: C.rust, sw: 2 }), A(140, 176, 140, 165, { color: C.rust, sw: 2 }), P('M140 94C140 60 190 40 262 40', { stroke: C.rust, sw: 2 }), A(252, 40, 264, 40, { color: C.rust, sw: 2 }), T(360, 135, 'for ever', { size: 17, at: 'middle', color: C.grey })]);
};
D.encoding = function () {
  var w = 0x002d2b01, F = [[23, 9, 'not used', C.white, ''], [18, 5, 'second: 11', C.mint, 't2'], [13, 5, 'first: 9', C.ice, 't0'], [8, 5, 'result: 11', C.blush, 't2'], [0, 8, 'what: 1', C.lamp, 'add']], k = 22, x0 = 8;
  function X(bit) { return x0 + (31 - bit) * k; }
  return S(150, [F.map(function (f) { var x = X(f[0] + f[1] - 1), W = f[1] * k; return R(x, 34, W, 40, { fill: f[3], r: 3, stroke: C.line }) + each(f[1], function (i) { var b = f[0] + f[1] - 1 - i, v = w >>> b & 1; return mono(X(b) + k / 2, 60, v, { at: 'middle', size: 17, bold: v, color: f[4] ? C.ink : C.grey }); }) + brace(x + 3, x + W - 3, 82) + T(x + W / 2, 112, f[2], { size: 14, at: 'middle', color: f[4] ? C.ink : C.grey }) + T(x + W / 2, 136, f[4], { size: 19, at: 'middle', bold: true, color: C.rust }); }).join(''), T(X(31) + 2, 24, 'bit 31', { size: 12, color: C.grey }), T(X(0) + k - 2, 24, 'bit 0', { size: 12, color: C.grey, at: 'end' })]);
};
D.stack = function () {
  return S(250, [B(270, 14, 200, 44, 'room that is still free', { fill: C.white, stroke: C.line, dash: '5 5', color: C.grey }), [['utf8_next', 'back to add', C.blush], ['add', 'back to greet', C.mist], ['greet', 'back to main', C.sand]].map(function (q, i) { var y = 60 + i * 58; return R(270, y, 200, 54, { fill: q[2], stroke: C.line, r: 3 }) + T(284, y + 23, q[0], { size: 16, bold: true }) + T(284, y + 42, q[1] + ', and its own notes', { size: 12.5, color: C.grey }); }).join(''), T(236, 66, 'sp', { size: 18, at: 'end', bold: true, color: C.rust }), A(242, 60, 266, 60, { color: C.rust, sw: 2 }), P('M494 230V64', { stroke: C.grey }), A(494, 76, 494, 62), TT(508, 118, 'each call puts a note on top, each return takes the topmost away', 190, { size: 14, color: C.grey }), T(270, 246, 'towards larger addresses', { size: 12, color: C.grey })]);
};
D.interrupt = function () {
  return S(170, [T(0, 52, 'program', { size: 15, bold: true }), T(0, 128, 'kernel', { size: 15, bold: true, color: C.plum }), R(90, 34, 210, 28, { fill: C.lamp, r: 4 }), R(470, 34, 240, 28, { fill: C.lamp, r: 4 }), P('M300 48H470', { dash: '3 6', stroke: C.line, sw: 2 }), B(306, 106, 158, 34, 'puts the key into a letterbox', { fill: C.lilac, r: 4, size: 12.5 }), A(300, 64, 308, 103, { color: C.rose }), A(462, 103, 470, 64, { color: C.leaf }), T(290, 20, 'a key!', { size: 15, at: 'middle', color: C.rose, bold: true }), A(294, 24, 300, 33, { color: C.rose }), T(480, 86, 'goes on at the very same order', { size: 13, color: C.leaf }), A(90, 158, 710, 158, { color: C.line }), T(400, 154, 'time', { size: 12, at: 'middle', color: C.grey })]);
};
D.ports = function () {
  var I = [['0x10', 'clock'], ['0x20', 'screen'], ['0x30', 'keys, mouse'], ['0x40', 'disks'], ['0x50', 'network'], ['0x60', 'sound'], ['0x70', 'clipboard'], ['0x80', 'your files'], ['0x90', 'Porthole']], w = 78;
  return S(200, [B(210, 6, 300, 44, 'kernel: in and out', { fill: C.ember, color: C.white, bold: true, size: 17 }), I.map(function (q, i) { var x = 8 + i * w; return P('M' + (x + 35) + ' 92C' + (x + 35) + ' 66 360 80 360 52', { stroke: C.line }) + R(x + 4, 94, 62, 72, { fill: C.sand, stroke: C.rust, r: 5 }) + O(x + 57, 132, 2.6, { fill: C.rust }) + mono(x + 35, 116, q[0], { at: 'middle', size: 13, bold: true }) + T(x + 35, 188, q[1], { size: 12.5, at: 'middle' }); }).join('')]);
};
D.jit = function () {
  return S(190, [B(4, 60, 128, 64, 'Wick orders', { fill: C.sand, stroke: C.ember, bold: true }), B(196, 8, 190, 60, 'play them|one by one', { fill: C.mist, bold: true }), A(134, 82, 192, 46), T(158, 40, 'seldom', { size: 12.5, at: 'middle', color: C.grey }), B(196, 116, 190, 60, 'translate them|once, a whole function', { fill: C.lamp, stroke: C.ember, bold: true }), A(134, 104, 192, 140, { color: C.rust, sw: 2 }), T(146, 146, '48 times?', { size: 12.5, at: 'middle', color: C.rust }), B(436, 116, 124, 60, 'WebAssembly', { fill: C.ice, bold: true }), A(390, 146, 432, 146, { color: C.rust, sw: 2 }), B(610, 116, 104, 60, 'orders of your real chip', { fill: C.mint, bold: true, size: 13.5 }), A(564, 146, 606, 146, { color: C.rust, sw: 2 }), T(586, 106, 'browser', { size: 12, at: 'middle', color: C.grey }), T(436, 44, 'slow, exact, always there', { size: 14, color: C.grey }), A(390, 38, 428, 38)]);
};
function bars(rows, o) { // plain magnitude, one colour, the number beside its bar
  var x = o.x || 190, W = (o.w || 720) - x - (o.room || 110), max = o.max || Math.max.apply(null, rows.map(function (q) { return q[1]; })), h = o.h || 26, g = o.g || 12;
  return S(rows.length * (h + g) + 4, rows.map(function (q, i) { var y = 2 + i * (h + g), w = Math.max(2, W * q[1] / max); return T(x - 12, y + h / 2 + 5, q[0], { size: 14, at: 'end' }) + '<path d="M' + x + ' ' + y + 'h' + r(Math.max(0, w - 4)) + 'q4 0 4 4v' + (h - 8) + 'q0 4 -4 4h' + -r(Math.max(0, w - 4)) + 'z" fill="' + (q[3] || C.ember) + '"/>' + T(x + w + 10, y + h / 2 + 5, q[2], { size: 14, bold: true }); }));
}
D.speed = function () { return bars([['playing order by order', 183, '180 million'], ['translated', 8200, '8,200 million']], { x: 196, room: 124 }); };
module.exports = { D: D, C: C, T: T, TT: TT, R: R, B: B, P: P, A: A, O: O, IMG: IMG, S: S, mono: mono, each: each, brace: brace, bars: bars, pixels: pixels,
  draw: function (n, o) { if (!D[n]) { ['art2.js', 'art3.js', 'art4.js'].forEach(function (f) { if (fs.existsSync(path.join(__dirname, f))) require('./' + f); }); } if (!D[n]) { if (process.env.DRAFT) return S(60, B(0, 0, 720, 56, 'drawing ' + n)); throw new Error('no drawing called ' + n); } return D[n](o || {}); } };
