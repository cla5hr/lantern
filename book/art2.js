'use strict';
// The drawings for the language, the operating system and its programs. Tools: art.js
var a = require('./art.js'), D = a.D, C = a.C, T = a.T, TT = a.TT, R = a.R, B = a.B, P = a.P, A = a.A, O = a.O, IMG = a.IMG, S = a.S, mono = a.mono, each = a.each, L = require('./letters.js');
var F = { C: C.lamp, stroke: C.ember };
D.pipeline = function () {
  var s = [['text', C.white], ['words', C.mist], ['tree', C.mist], ['tree with types', C.mist], ['simple orders', C.sand], ['tidied orders', C.sand], ['orders with registers', C.sand], ['program', C.lamp]], n = ['cut', 'grammar', 'meaning', 'lower', 'optimise', 'deal out', 'link'], w = 78, g = 13.7;
  return S(120, s.map(function (q, i) { var x = i * (w + g); return B(x, 30, w, 58, q[0], { fill: q[1], stroke: C.line, size: 13.5 }) + (i ? A(x - g + 1, 59, x - 1, 59, { color: C.rust, head: 5 }) + T(x - g / 2, i % 2 ? 20 : 106, n[i - 1], { size: 12, at: 'middle', color: C.rust }) : ''); }));
};
D.tokens = function () {
  var t = [['return', 'word', 74], ['a', 'name', 46], ['+', 'sign', 46], ['b', 'name', 46], ['*', 'sign', 46], ['2', 'number', 60], ['+', 'sign', 46], ['c', 'name', 46], [';', 'sign', 46]], x = 60;
  return S(74, t.map(function (q, i) { var o = R(x, 4, q[2], 36, { fill: { word: C.lilac, name: C.sand, sign: C.mist, number: C.blush }[q[1]], stroke: C.line, r: 4 }) + mono(x + q[2] / 2, 28, q[0], { at: 'middle', size: 16, bold: true }) + T(x + q[2] / 2, 58, q[1], { size: 12, at: 'middle', color: C.grey }); x += q[2] + 18; return o; }));
};
D.tree = function () {
  function n(x, y, s, k) { return O(x, y, 25, { fill: k ? C.sand : C.lamp, stroke: C.ember }) + T(x, y + 7, s, { size: 21, at: 'middle', bold: true }); }
  function l(x, y, u, v) { return P('M' + x + ' ' + y + 'L' + u + ' ' + v, { stroke: C.grey, sw: 1.8 }); }
  return S(330, [l(360, 34, 360, 104), l(360, 104, 260, 174), l(360, 104, 460, 174), l(260, 174, 170, 236), l(260, 174, 350, 236), l(350, 236, 290, 298), l(350, 236, 410, 298), B(318, 8, 84, 44, 'return', { fill: C.lilac, stroke: C.plum, bold: true, size: 17 }), n(360, 104, '+'), n(460, 174, 'c', 1), n(260, 174, '+'), n(170, 236, 'a', 1), n(350, 236, '*'), n(290, 298, 'b', 1), n(410, 298, '2', 1), T(500, 300, 'done first', { size: 14, color: C.rust }), A(494, 295, 440, 297, { color: C.rust }), T(500, 109, 'done last', { size: 14, color: C.rust }), A(494, 104, 390, 104, { color: C.rust })]);
};
D.heap = function () {
  var s = [16, 32, 48, 64, 80];
  return S(196, [s.map(function (z, i) { var y = 6 + i * 37, w = 24 + z * 0.75; return T(96, y + 21, z + ' bytes', { size: 14, at: 'end' }) + R(110, y, 430, 31, { fill: C.mist, r: 4 }) + each(Math.floor(418 / (w + 6)), function (k) { var used = (k * 7 + i * 3) % 5 < 2; return R(116 + k * (w + 6), y + 5, w, 21, { fill: used ? C.ember : C.white, stroke: used ? C.rust : C.line, r: 3 }); }); }).join(''), R(566, 20, 22, 21, { fill: C.ember, stroke: C.rust, r: 3 }), T(598, 36, 'handed out', { size: 14 }), R(566, 52, 22, 21, { fill: C.white, stroke: C.line, r: 3 }), T(598, 68, 'free', { size: 14 }), TT(566, 108, 'and so on, up to 64 KB: 48 drawers', 140, { size: 14, color: C.grey })]);
};
D.hash = function () {
  var n = [['Vesper', '7431902', 14], ['Dusty', '1190275', 3], ['Grey', '8602510', 14]], y0 = [30, 90, 150], where = [10, 3, 11];
  return S(212, [n.map(function (q, i) { return B(6, y0[i], 96, 34, q[0], { fill: C.sand, stroke: C.ember, bold: true }) + A(106, y0[i] + 17, 148, y0[i] + 17) + B(152, y0[i], 112, 34, 'mix the letters', { fill: C.lilac, size: 12.5 }) + A(268, y0[i] + 17, 300, y0[i] + 17) + T(306, y0[i] + 22, q[1], { size: 15 }) + T(384, y0[i] + 22, 'rest ' + q[2], { size: 15, color: C.rust, bold: true }); }).join(''), each(16, function (i) { var x = 480 + (i % 4) * 58, y = 14 + Math.floor(i / 4) * 44, full = i === 14 ? 'Vesper' : i === 3 ? 'Dusty' : i === 15 ? 'Grey' : ''; return R(x, y, 54, 38, { fill: full ? C.lamp : C.mist, stroke: full ? C.ember : C.line, r: 3 }) + T(x + 5, y + 12, i, { size: 10, color: C.grey }) + (full ? T(x + 27, y + 29, full, { size: 13, at: 'middle', bold: true }) : ''); }), T(484, 205, '14 was taken, so Grey went into 15', { size: 12, color: C.grey })]);
};
D.bootstrap = function () {
  return S(222, [B(4, 14, 188, 64, 'first compiler|written in JavaScript', { fill: C.white, stroke: C.grey, dash: '6 5', bold: true }), B(4, 130, 188, 64, 'the text of tlw|written in Tallow', { fill: C.sand, stroke: C.ember, bold: true }), B(278, 14, 168, 64, 'compiler A|runs on Lantern', { fill: C.lamp, stroke: C.ember, bold: true }), B(532, 14, 180, 64, 'compiler B|runs on Lantern', { fill: C.lamp, stroke: C.ember, bold: true }), A(196, 46, 274, 46, { color: C.rust, sw: 2 }), T(235, 36, 'makes', { size: 12.5, at: 'middle', color: C.rust }), A(450, 46, 528, 46, { color: C.rust, sw: 2 }), T(489, 36, 'makes', { size: 12.5, at: 'middle', color: C.rust }), P('M196 162H330V84', { stroke: C.grey }), A(330, 100, 330, 82), P('M196 176H620V84', { stroke: C.grey }), A(620, 100, 620, 82), T(420, 168, 'the same text both times', { size: 13, color: C.grey }), T(490, 208, 'A and B: the same 224,940 bytes', { size: 15, bold: true, color: C.leaf, at: 'middle' })]);
};
D.boottime = function () {
  var ev = [[0, 'power on'], [33, 'kernel ready: memory, disk, screen'], [39, 'the desktop is started'], [222, 'sky painted, the greeting starts']], X = function (t) { return 20 + t * 2.7; };
  return S(128, [P('M' + X(0) + ' 88H' + X(250), { stroke: C.ink, sw: 2 }), A(X(240), 88, X(252), 88, { color: C.ink, sw: 2 }), each(6, function (i) { return P('M' + X(i * 50) + ' 88v6', { stroke: C.ink }) + T(X(i * 50), 110, i * 50, { size: 12, at: 'middle', color: C.grey }); }), T(X(250), 126, 'thousandths of a second', { size: 12, at: 'end', color: C.grey }), R(X(39), 80, X(222) - X(39), 8, { fill: C.lamp, r: 0 }), O(X(0), 88, 5, { fill: C.ember }), T(X(0) - 5, 66, 'power on', { size: 13.5 }), O(X(33), 88, 5, { fill: C.ember }), P('M' + X(33) + ' 82V39H' + (X(39) + 4), { stroke: C.line }), T(X(39) + 8, 44, ev[1][1], { size: 13.5 }), O(X(39), 88, 5, { fill: C.ember }), P('M' + X(39) + ' 82V24', { stroke: C.line }), T(X(39) + 4, 18, ev[2][1], { size: 13.5 }), O(X(222), 88, 5, { fill: C.ember }), T(X(222) + 6, 66, ev[3][1], { size: 13.5, at: 'end' })]);
};
D.slices = function () {
  var row = [['clock', C.sky], ['game', C.ember], ['music', C.leaf], ['editor', C.plum]], plan = [[1, 0, 8], [2, 8, 2], [1, 10, 8], [0, 18, 1.4], [1, 19.4, 8], [2, 27.4, 2], [1, 29.4, 8], [3, 37.4, 3], [1, 40.4, 8], [2, 48.4, 2], [1, 50.4, 6]], X = function (t) { return 86 + t * 11; };
  return S(176, [row.map(function (q, i) { return T(74, 32 + i * 34, q[0], { size: 14.5, at: 'end' }) + R(86, 16 + i * 34, 622, 24, { fill: C.mist, r: 3 }); }).join(''), plan.map(function (p) { return R(X(p[1]), 16 + p[0] * 34, p[2] * 11 - 1.5, 24, { fill: row[p[0]][1], r: 2 }); }).join(''), A(X(0), 158, X(56), 158, { color: C.grey }), T(X(4), 173, 'one turn: at most 8 ms', { size: 12, at: 'middle', color: C.grey }), T(X(38.9), 173, 'a key was pressed', { size: 12, at: 'middle', color: C.plum }), P('M' + X(37.4) + ' 144V160', { stroke: C.plum, dash: '3 3' })]);
};
D.pipe = function () {
  function p(x, s, d) { return B(x, 24, 132, 58, s + '|' + d, { fill: C.lamp, stroke: C.ember, bold: true, size: 16 }); }
  function q(x) { return R(x, 40, 84, 26, { fill: C.ice, stroke: C.sky, r: 13 }) + each(4, function (i) { return R(x + 12 + i * 16, 48, 10, 10, { fill: C.sky, r: 2 }); }); }
  return S(110, [p(8, 'cat', 'prints a file'), q(152), p(248, 'grep Ctrl', 'lets some pass'), q(392), p(488, 'wc -l', 'counts lines'), A(624, 53, 660, 53, { color: C.rust, sw: 2 }), T(668, 61, '22', { size: 24, bold: true, color: C.rust }), T(194, 88, 'pipe', { size: 13, at: 'middle', color: C.sky }), T(434, 88, 'pipe', { size: 13, at: 'middle', color: C.sky })]);
};
D.disk = function () {
  var p = [['0', 40, C.lamp, 'header'], ['1', 40, C.lamp, 'free list'], ['2 - 33', 150, C.lilac, 'records of 2,048 files'], ['34 - 67', 120, C.blush, 'journal'], ['68 - 16,383', 360, C.sand, 'data: the content of files and folders']], x = 4;
  return S(118, p.map(function (q, i) { var o = R(x, 28, q[1] - 3, 46, { fill: q[2], stroke: C.line, r: 3 }) + (i < 2 ? '' : each(Math.floor((q[1] - 6) / 11), function (k) { return P('M' + (x + 11 * (k + 1)) + ' 28v46', { stroke: C.white, sw: 1 }); })) + T(x + q[1] / 2 - 1, 20, q[0], { size: 12, at: 'middle', color: C.grey }) + (i === 0 ? T(x + 2, 92, q[3], { size: 12.5 }) : i === 1 ? T(x + 2, 110, q[3], { size: 12.5 }) + P('M' + (x + 14) + ' 76V98', { stroke: C.line }) : TT(x + 4 + (i === 2 ? 14 : 0), 92, q[3], q[1] - 6, { size: 12.5 })); x += q[1]; return o; }));
};
D.journal = function () {
  var s = [['1', 'new blocks beside the old ones'], ['2', 'changed books into the journal'], ['3', 'one sector: "it counts"'], ['4', 'books to their places']], x = [10, 190, 370, 550];
  return S(200, [s.map(function (q, i) { return B(x[i], 16, 160, 66, q[1], { fill: i === 2 ? C.ember : C.sand, stroke: i === 2 ? C.rust : C.ember, color: i === 2 ? C.white : C.ink, bold: i === 2 ? 2 : 0, size: 15 }) + (i ? A(x[i] - 17, 49, x[i] - 3, 49, { color: C.ink, sw: 2, head: 6 }) : ''); }).join(''), [[180, 'old state', C.plum, 'nothing has happened yet'], [360, 'old state', C.plum, 'the journal is not valid, ignored'], [540, 'new state', C.leaf, 'the journal is valid, repeat it']].map(function (q) { return P('M' + (q[0] - 5) + ' 92l-9 17h8l-6 17l19 -23h-9l7 -11z', { fill: C.rose }) + T(q[0], 150, q[1], { size: 15, at: 'middle', bold: true, color: q[2] }) + TT(q[0], 169, q[3], 150, { size: 12.5, at: 'middle', color: C.grey }); }).join('')]);
};
D.layers = function () {
  function sheet(img, w, h, x, y, k, s) { return '<g transform="translate(' + x + ' ' + y + ') matrix(' + k * 0.9 + ' ' + k * 0.30 + ' ' + -k * 0.62 + ' ' + k * 0.42 + ' 0 0)">' + R(5, 8, w, h, { fill: '#1d193044', r: 6 }) + IMG(0, 0, w, h, 'img/' + img, { par: 'xMidYMid slice' }) + R(0, 0, w, h, { stroke: C.white, r: 3, sw: 2 }) + '</g>' + (s ? T(s[0], s[1], s[2], { size: 15 }) : ''); }
  return S(446, [sheet('bare.png', 640, 400, 270, 200, 0.62, [600, 412, 'the desktop']), sheet('files.png', 379, 263, 236, 138, 0.62, [548, 268, 'Files']), sheet('terminal.png', 380, 283, 330, 88, 0.62, [600, 196, 'Terminal']), sheet('calc.png', 167, 261, 330, 8, 0.62, [470, 60, 'Calculator'])]);
};
function raster(ch, size, pen, soft) { // coverage of the dots of a letter: the pen's way sampled finely
  var g = L.glyph(ch), k = size / 100, W = Math.ceil(g.adv * k) + 1, H = Math.ceil(size * 0.62) + 3, pts = [], d = L.draw(g, 1.5, H - 2.5, k); W += 1;
  function curve(p0, p1, p2, p3) { for (var t = 0; t <= 1; t += 1 / 40) { var u = 1 - t; pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } }
  var cur = null; (d[0].match(/[MLCQ][^MLCQ]*/g) || []).forEach(function (s) { var n = s.slice(1).trim().split(/[ ,]+/).map(Number); if (s[0] === 'M') cur = [n[0], n[1]]; else if (s[0] === 'L') { curve(cur, cur, n, n); cur = [n[0], n[1]]; } else if (s[0] === 'C') { curve(cur, [n[0], n[1]], [n[2], n[3]], [n[4], n[5]]); cur = [n[4], n[5]]; } });
  var out = [], N = 5; for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var c = 0; for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { var X = x + (i + 0.5) / N, Y = y + (j + 0.5) / N, best = 1e9; pts.forEach(function (p) { var e = (p[0] - X) * (p[0] - X) + (p[1] - Y) * (p[1] - Y); if (e < best) best = e; }); if (best <= pen * pen / 4) c++; } c /= N * N; if (!soft) c = c >= 0.5 ? 1 : 0; out.push([x, y, c]); }
  return { w: W, h: H, dots: out };
}
D.antialias = function () {
  function show(x0, y0, k, soft) { var q = raster('a', 26, 2.6, soft); return R(x0, y0, q.w * k, q.h * k, { fill: C.white, stroke: C.line, r: 0 }) + q.dots.map(function (p) { return p[2] ? '<rect x="' + (x0 + p[0] * k) + '" y="' + (y0 + p[1] * k) + '" width="' + (k - 0.5) + '" height="' + (k - 0.5) + '" fill="#1d1930" opacity="' + Math.round(p[2] * 100) / 100 + '"/>' : ''; }).join(''); }
  return S(358, [show(104, 6, 14, false), show(404, 6, 14, true), T(215, 306, 'black or white', { size: 15, at: 'middle' }), T(515, 306, 'with greys', { size: 15, at: 'middle' }), show(203, 318, 1.6, false), show(503, 318, 1.6, true)]);
};
D.glyph = function () {
  var g = L.glyph('a'), k = 3.6, x0 = 76, y0 = 214, pts = [[10, 41], [24, 50], [41, 36], [41, 0], [41, 29], [22, 29], [8, 14.5], [21, 0], [41, 14]];
  function X(v) { return x0 + v * k; } function Y(v) { return y0 - v * k; }
  function path(x, w, c) { var d = L.draw(g, x, y0, k); return '<path d="' + d[0] + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  return S(262, [each(6, function (i) { return P('M40 ' + Y(i * 10) + 'H270', { stroke: C.mist, sw: 1 }) + T(34, Y(i * 10) + 4, i * 10, { size: 11, at: 'end', color: C.grey }); }), path(x0, 3, C.ember), pts.map(function (p, i) { return O(X(p[0]), Y(p[1]), 5, { fill: C.white, stroke: C.rust, sw: 2 }); }).join(''), T(X(10) - 10, Y(41) + 18, '10,41', { size: 12.5, color: C.rust, at: 'end' }), T(X(24), Y(50) - 11, '24,50', { size: 12.5, color: C.rust, at: 'middle' }), T(X(41) + 10, Y(0) + 5, '41,0', { size: 12.5, color: C.rust }), T(X(41) + 10, Y(29) + 5, '41,29', { size: 12.5, color: C.rust }), path(330, 26, C.ink), path(520, 43, C.ink), T(420, 256, 'pen of 7', { size: 13, at: 'middle', color: C.grey }), T(610, 256, 'pen of 12', { size: 13, at: 'middle', color: C.grey })]);
};
D.gameloop = function () {
  function n(x, y, s, d, f) { return B(x - 86, y - 32, 172, 64, s + '|' + d, { fill: f || C.sand, stroke: C.ember, bold: true, size: 16 }); }
  return S(236, [n(116, 118, 'What was pressed?', 'keys, mouse', C.ice), n(360, 40, 'How long was it?', 'since the last round', C.lamp), n(604, 118, 'Move everything', 'by speed x time'.replace('x', '×'), C.lamp), n(360, 196, 'Paint', 'and show it', C.sand), P('M116 84C130 50 200 40 262 40', { stroke: C.rust, sw: 2 }), A(258, 40, 271, 40, { color: C.rust, sw: 2 }), P('M449 40C540 40 590 50 604 80', { stroke: C.rust, sw: 2 }), A(600, 72, 605, 83, { color: C.rust, sw: 2 }), P('M604 152C590 186 520 196 455 196', { stroke: C.rust, sw: 2 }), A(462, 196, 449, 196, { color: C.rust, sw: 2 }), P('M271 196C190 196 130 186 116 156', { stroke: C.rust, sw: 2 }), A(119, 164, 115, 153, { color: C.rust, sw: 2 }), T(360, 124, '60 times a second', { size: 16, at: 'middle', color: C.grey })]);
};
D.heights = function () {
  var h = [10, 14, 22, 40, 52, 44, 30, 26, 34, 62, 88, 96, 80, 58, 46, 60, 92, 118, 122, 104], base = 206, x0 = 86, w = 28, eyeY = 92, best = -9, seen = [];
  h.forEach(function (v, i) { var x = x0 + 30 + i * w, s = (base - v - eyeY) / (x - x0); s = -s; if (i === 0 || s > best) { best = s; seen.push(i); } });
  return S(222, [h.map(function (v, i) { var on = seen.indexOf(i) >= 0; return R(x0 + 30 + i * w, base - v, w - 3, v, { fill: on ? C.leaf : C.line, r: 2 }); }).join(''), O(x0, eyeY, 7, { fill: C.ink }), T(x0 - 14, eyeY + 5, 'you', { size: 14, at: 'end', bold: true }), seen.map(function (i) { return P('M' + (x0 + 7) + ' ' + eyeY + 'L' + (x0 + 30 + i * w + w / 2) + ' ' + (base - h[i]), { stroke: C.ember, sw: 1.1, dash: '4 3' }); }).join(''), T(150, 26, 'green: seen, painted', { size: 14, color: C.leaf, bold: true }), T(150, 46, 'grey: hidden behind something nearer', { size: 14, color: C.grey }), T(x0 + 34, 220, 'near', { size: 12, color: C.grey }), T(706, 220, 'far', { size: 12, at: 'end', color: C.grey })]);
};
