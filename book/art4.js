'use strict';
// The drawings for part 7: links, the wire, C, and the chip. Tools: art.js
var a = require('./art.js'), D = a.D, C = a.C, T = a.T, TT = a.TT, R = a.R, B = a.B, P = a.P, A = a.A, O = a.O, S = a.S, mono = a.mono, each = a.each, brace = a.brace;
D.link = function () {
  var q = [['who?', 'which letters', 52, C.lamp], ['sum', '4 bytes', 78, C.sand], ['lengths', '6 bytes', 92, C.sand], ['name and file, packed', '387 bytes', 332, C.lamp]], x = 188;
  return S(186, [R(4, 16, 712, 46, { fill: C.white, stroke: C.line }), R(10, 22, 322, 34, { fill: '#e4e1e8', r: 4 }), R(334, 22, 376, 34, { fill: C.lamp, r: 4 }), mono(18, 44, 'https://cla5hr.github.io/lantern/', { size: 14.5 }), mono(342, 44, '#p=1UvmvWYMBAMECAH1R0Y7TMBB8Jl8xyg…', { size: 14.5 }),
    T(18, 82, 'goes to the server', { size: 13.5, color: C.grey }), T(342, 82, 'stays in the browser', { size: 13.5, color: C.rust }), P('M334 62L188 108M710 62L712 108', { stroke: C.line, dash: '4 3' }),
    q.map(function (r, i) { if (!i) return ''; var x0 = x; x += r[2] + 11; return B(x0, 108, r[2], 40, r[0], { fill: r[3], stroke: C.ember, size: 14, bold: i === 3 }) + T(x0 + r[2] / 2, 168, r[1], { size: 13, at: 'middle', color: C.grey }); }).join('')]);
};
D.wire = function () {
  function face(x, n) { return O(x, 42, 15, { fill: C.lamp, stroke: C.ink }) + P('M' + (x - 26) + ' 88C' + (x - 26) + ' 62 ' + (x + 26) + ' 62 ' + (x + 26) + ' 88Z', { fill: C.lamp, stroke: C.ink }) + T(x, 108, n, { size: 14, at: 'middle' }); }
  function house(x, n) { return P('M' + (x - 92) + ' 168L' + x + ' 128L' + (x + 92) + ' 168V262H' + (x - 92) + 'Z', { fill: C.mist, stroke: C.ink }) + B(x - 62, 176, 124, 38, n, { fill: C.sand, stroke: C.ember, bold: true, size: 14 }) + B(x - 48, 226, 96, 28, 'router', { fill: C.ice, stroke: C.sky, size: 13 }); }
  return S(300, [face(110, 'you'), face(610, 'your friend'), house(110, 'your browser'), house(610, 'the other one'),
    A(158, 38, 562, 38, { color: C.rust, sw: 2 }), T(360, 28, '1   the link: "this is how you find me"', { size: 14, at: 'middle' }), A(562, 78, 158, 78, { color: C.rust, sw: 2 }), T(360, 68, '2   the code: "and this is how you find me"', { size: 14, at: 'middle' }), T(360, 100, 'by mail, by chat, on a piece of paper', { size: 13, at: 'middle', color: C.grey }),
    P('M160 240H560', { stroke: C.leaf, sw: 5 }), A(180, 240, 162, 240, { color: C.leaf, sw: 5, head: 13 }), A(540, 240, 558, 240, { color: C.leaf, sw: 5, head: 13 }), T(360, 226, '3   straight from one to the other, encrypted', { size: 14, at: 'middle', bold: true }), T(360, 264, 'words, files, and the keys of a game', { size: 13, at: 'middle', color: C.grey })]);
};
D.twofronts = function () {
  var w = 96, x1 = 330, back = [['tidying', 'up'], ['dealing out', 'pockets'], ['putting it', 'together']];
  function front(y, n, k, c) { return T(4, y + 32, n, { size: 16, bold: true }) + ['words', 'grammar', 'meaning'].map(function (s, i) { return B(70 + i * 82, y + 6, 74, 42, s, { fill: c, stroke: C.line, size: 13.5 }) + (i ? A(63 + i * 82, y + 27, 69 + i * 82, y + 27, { color: C.ink, head: 4 }) : ''); }).join(''); }
  return S(178, [front(14, 'Tallow', 0, C.mist), front(104, 'C', 1, C.lamp), A(312, 44, x1 + 10, 76, { color: C.ink }), A(312, 128, x1 + 10, 100, { color: C.ink }),
    R(x1 + 14, 52, 372, 74, { fill: '#fdfaf4', stroke: C.line }), back.map(function (q, i) { return B(x1 + 24 + i * 121, 62, 110, 54, q.join(' '), { fill: C.sand, stroke: C.ember, size: 14 }) + (i ? A(x1 + 14 + i * 121, 89, x1 + 23 + i * 121, 89, { color: C.ink, head: 4 }) : ''); }).join(''),
    T(x1 + 200, 42, 'the same for both', { size: 13.5, at: 'middle', color: C.grey }), T(x1 + 200, 150, 'orders for Wick', { size: 14, at: 'middle', bold: true }), T(190, 172, 'new', { size: 13.5, at: 'middle', color: C.rust })]);
};
D.rooms = function () {
  var names = ['fetch', 'decode', 'execute', 'memory', 'write'], fill = [C.mist, C.sand, C.lamp, C.sand, C.mist], orders = ['li a1, 8', 'add a0, a0, a1', 'lw t0, a0, 4', 'shli t1, a1, 1', 'ret'], x0 = 138, w = 64, h = 30;
  return S(236, [each(9, function (i) { return T(x0 + i * w + w / 2, 18, String(i + 1), { size: 13, at: 'middle', color: C.grey }); }), T(4, 18, 'tick', { size: 13, color: C.grey }),
    orders.map(function (o, k) { return mono(4, 48 + k * 38, o, { size: 12.5 }) + names.map(function (n, i) { return B(x0 + (k + i) * w + 2, 28 + k * 38, w - 4, h, n, { fill: fill[i], stroke: i === 2 ? C.ember : C.line, size: 12.5 }); }).join(''); }).join(''),
    P('M' + (x0 + 4 * w) + ' 24V218M' + (x0 + 5 * w) + ' 24V218', { stroke: C.rust, dash: '4 3' }), T(x0 + 4.5 * w, 232, 'all five rooms are busy', { size: 13, at: 'middle', color: C.rust })]);
};
D.depth = function () { // a post near by and the same post twice as far: half as high on the glass
  var ex = 70, base = 150, eye = 110, gx = 210, h = 96, d1 = 240, d2 = 480, gy = function (y, d) { return eye + (y - eye) * (gx - ex) / d; };
  function post(d, c) { var x = ex + d; return R(x - 6, base - h, 12, h, { fill: c, r: 3 }); }
  function ray(d, c) { return P('M' + ex + ' ' + eye + 'L' + (ex + d) + ' ' + (base - h) + 'M' + ex + ' ' + eye + 'L' + (ex + d) + ' ' + base, { stroke: c, sw: 1.2, dash: '4 3' }); }
  function mark(d, c, x) { return R(gx + x, gy(base - h, d), 7, gy(base, d) - gy(base - h, d), { fill: c, r: 2 }); }
  return S(214, [P('M' + (ex - 40) + ' ' + base + 'H700', { stroke: C.line, sw: 2 }), ray(d2, C.sky), ray(d1, C.ember), R(gx - 2, 30, 4, 150, { fill: C.ice, stroke: C.sky, r: 1 }), mark(d1, C.ember, -9), mark(d2, C.sky, 2), post(d1, C.ember), post(d2, C.sky),
    O(ex, eye, 8, { fill: C.ink }), T(ex, eye + 28, 'eye', { size: 14, at: 'middle', bold: true }), T(gx, 22, 'screen', { size: 14, at: 'middle', bold: true, color: C.sky }),
    T(ex + d1, 200, '1 step away', { size: 14, at: 'middle', color: C.rust }), T(ex + d2, 200, '2 steps away', { size: 14, at: 'middle', color: C.sky }), T(ex + d1, 40, 'height 1', { size: 13, at: 'middle', color: C.grey }), T(ex + d2, 40, 'height 1', { size: 13, at: 'middle', color: C.grey }), T(gx - 14, 184, 'the blue one is half as high', { size: 13, at: 'end', color: C.grey })]);
};
D.tagged = function () { // two words of 32 switches: the last one says whether the rest is a number or an address
  function word(y, bits, c, end) { return bits.split('').map(function (b, i) { var last = i === 31, x = 20 + i * 14.4; return R(x, y, 13, 24, { fill: last ? end : c, stroke: last ? C.ink : C.line, r: 2 }) + mono(x + 6.5, y + 17, b, { size: 11.5, at: 'middle', bold: last }); }).join(''); }
  function pad(n, last) { var s = n.toString(2); while (s.length < 31) s = '0' + s; return s + last; }
  return S(196, [T(20, 24, 'a small number', { size: 14, bold: true }), word(34, pad(42, '1'), C.lamp, C.ember), T(500, 51, '1: the rest is the number, 42', { size: 14 }),
    T(20, 110, 'anything else', { size: 14, bold: true }), word(120, pad(0x2A61C80 / 2, '0'), C.ice, C.white), T(500, 104, '0: all of it is an address', { size: 14 }), A(482, 132, 528, 132, { color: C.sky, sw: 2 }), B(534, 114, 172, 38, "'lantern'", { fill: C.mist, stroke: C.ink, size: 14 }), T(620, 172, 'text, 7 letters', { size: 13, at: 'middle', color: C.grey })]);
};
