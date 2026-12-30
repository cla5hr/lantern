// Random shaders, each written twice: in GLSL and in JavaScript. make(seed) → {text, js, inputs}: a vertex shader whose varyings must be what the function `js` gives
'use strict';
var T = { f: 1, v2: 2, v3: 3, v4: 4, i: 1, i2: 2, i3: 3, i4: 4, b: 1, b2: 2, b3: 3, b4: 4, m2: 4, m3: 9, m4: 16 };
var NAME = { f: 'float', v2: 'vec2', v3: 'vec3', v4: 'vec4', i: 'int', i2: 'ivec2', i3: 'ivec3', i4: 'ivec4', b: 'bool', b2: 'bvec2', b3: 'bvec3', b4: 'bvec4', m2: 'mat2', m3: 'mat3', m4: 'mat4' };
function rng(s) { return function (n) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d); s = Math.imul(s ^ s >>> 12, 0x297a2d39) + 0x6d2b79f5 | 0; s ^= s >>> 15; return (s >>> 0) % n; }; }

// ---- what the operations mean: values are always lists of numbers -------------------------------------------------------------------------------
var H = exports.H = { bad: false };
H.k = function (r) { for (var i = 0; i < r.length; i++) if (!isFinite(r[i]) || Math.abs(r[i]) > 1e12) { H.bad = true; r[i] = 0; } return r; };
H.map = function (a, f) { return H.k(a.map(f)); };
H.zip = function (a, b, f) { var n = Math.max(a.length, b.length), r = []; for (var i = 0; i < n; i++) r.push(f(a[a.length === 1 ? 0 : i], b[b.length === 1 ? 0 : i])); return H.k(r); };
H.sat = function (x) { return x !== x ? 0 : x > 2147483647 ? 2147483647 : x < -2147483648 ? -2147483648 : Math.trunc(x); };
H.op = { '+': function (a, b) { return a + b; }, '-': function (a, b) { return a - b; }, '*': function (a, b) { return a * b; }, '/': function (a, b) { return a / b; } };
H.iop = { '+': function (a, b) { return a + b | 0; }, '-': function (a, b) { return a - b | 0; }, '*': function (a, b) { return Math.imul(a, b); }, '/': function (a, b) { if (!b) H.bad = true; return H.sat(a / b); } };
H.cmp = { '<': function (a, b) { return +(a < b); }, '>': function (a, b) { return +(a > b); }, '<=': function (a, b) { return +(a <= b); }, '>=': function (a, b) { return +(a >= b); }, '==': function (a, b) { return +(a === b); }, '!=': function (a, b) { return +(a !== b); } };
H.mul = function (a, b, n, ca, cb) { var r = [], c, w, i, s, rows = ca ? n : 1, cols = cb ? n : 1; for (c = 0; c < cols; c++) for (w = 0; w < rows; w++) { s = 0; for (i = 0; i < n; i++) s += a[ca ? i * n + w : i] * b[c * n + i]; r.push(s); } return H.k(r); };
H.same = function (a, b) { return [+a.every(function (x, i) { return x === b[i]; })]; };
H.sw = function (a, k) { return k.map(function (i) { return a[i]; }); };
H.at = function (a, i, n) { var c = a.length / n; i = i[0]; if (i < 0 || i >= c) { H.bad = true; i = 0; } return a.slice(i * n, i * n + n); };
H.idx = function (i, c) { if (i[0] < 0 || i[0] >= c) { H.bad = true; return 0; } return i[0]; };
H.put = function (a, k, v) { for (var i = 0; i < k.length; i++) a[k[i]] = v[i]; return v; };
H.diag = function (x, n) { var r = []; for (var i = 0; i < n * n; i++) r.push(i % (n + 1) ? 0 : x[0]); return r; };
H.cut = function (a, q, n) { var r = []; for (var i = 0; i < n * n; i++) { var c = i / n | 0, w = i % n; r.push(c < q && w < q ? a[c * q + w] : +(c === w)); } return r; };
H.dot = function (a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
H.F = {
  sin: function (a) { return H.map(a, Math.sin); }, cos: function (a) { return H.map(a, Math.cos); }, atan: function (a) { return H.map(a, Math.atan); }, abs: function (a) { return H.map(a, Math.abs); }, sign: function (a) { return H.map(a, function (x) { return x > 0 ? 1 : x < 0 ? -1 : 0; }); },
  floor: function (a) { return H.map(a, Math.floor); }, ceil: function (a) { return H.map(a, Math.ceil); }, fract: function (a) { return H.map(a, function (x) { return x - Math.floor(x); }); }, radians: function (a) { return H.map(a, function (x) { return x * 0.017453292519943295; }); }, degrees: function (a) { return H.map(a, function (x) { return x * 57.29577951308232; }); },
  sqrt: function (a) { return H.map(a, Math.sqrt); }, inversesqrt: function (a) { return H.map(a, function (x) { return 1 / Math.sqrt(x); }); }, exp: function (a) { return H.map(a, Math.exp); }, log: function (a) { return H.map(a, Math.log); }, exp2: function (a) { return H.map(a, function (x) { return Math.pow(2, x); }); }, log2: function (a) { return H.map(a, Math.log2); },
  tan: function (a) { return H.map(a, Math.tan); }, asin: function (a) { return H.map(a, Math.asin); }, acos: function (a) { return H.map(a, Math.acos); },
  pow: function (a, b) { return H.zip(a, b, Math.pow); }, atan2: function (a, b) { return H.zip(a, b, function (y, x) { return Math.atan2(y + 0, x + 0); }); },
  mod: function (a, b) { return H.zip(a, b, function (x, y) { return x - y * Math.floor(x / y); }); }, min: function (a, b) { return H.zip(a, b, Math.min); }, max: function (a, b) { return H.zip(a, b, Math.max); },
  clamp: function (a, b, c) { return H.F.min(H.F.max(a, b), c); }, mix: function (a, b, c) { return H.zip(a, H.zip(H.zip(b, a, H.op['-']), c, H.op['*']), H.op['+']); }, step: function (a, b) { return H.zip(a, b, function (e, x) { return x < e ? 0 : 1; }); },
  smoothstep: function (a, b, c) { var t = H.F.clamp(H.zip(H.zip(c, a, H.op['-']), H.zip(b, a, H.op['-']), H.op['/']), [0], [1]); return H.map(t, function (x) { return x * x * (3 - 2 * x); }); },
  length: function (a) { return H.k([Math.sqrt(H.dot(a, a))]); }, distance: function (a, b) { return H.F.length(H.zip(a, b, H.op['-'])); }, dot: function (a, b) { return H.k([H.dot(a, b)]); },
  cross: function (a, b) { return H.k([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]); }, normalize: function (a) { return H.zip(a, [1 / Math.sqrt(H.dot(a, a))], H.op['*']); },
  faceforward: function (n, i, r) { return H.dot(r, i) < 0 ? n.slice() : n.map(function (x) { return -x; }); }, reflect: function (i, n) { var d = 2 * H.dot(n, i); return H.zip(i, n, function (x, y) { return x - d * y; }); },
  refract: function (i, n, e) { var d = H.dot(n, i), k = 1 - e[0] * e[0] * (1 - d * d); return k < 0 ? i.map(function () { return 0; }) : H.zip(i, n, function (x, y) { return e[0] * x - (e[0] * d + Math.sqrt(k)) * y; }); },
  matrixCompMult: function (a, b) { return H.zip(a, b, H.op['*']); }, any: function (a) { return [+a.some(Boolean)]; }, all: function (a) { return [+a.every(Boolean)]; }, not: function (a) { return a.map(function (x) { return +!x; }); }
};

// ---- writing programs ------------------------------------------------------------------------------------------------------------------------------------
exports.make = function (seed, size) {
  var R = rng(seed * 7919 + 13), vars = [], fns = [], next = 0, depth = 0, G = [], J = [], loops = 0, budget = size || 60, structs = [];
  function pick(l) { return l[R(l.length)]; }
  function num() { return pick(['0.5', '1.0', '2.0', '-1.5', '0.25', '3.0', '.1', '7.', '0.0', '1e-1', '12.5']); }
  function lit(t) { if (t === 'f') { var n = num(); return [n[0] === '-' ? '(' + n + ')' : n, '[' + Number(n) + ']']; } if (t === 'i') { var i = R(9) - 2; return ['(' + i + ')', '[' + i + ']']; } var b = R(2); return [b ? 'true' : 'false', '[' + b + ']']; }
  function base(t) { return t[0] === 'v' || t === 'f' ? 'f' : t[0] === 'i' ? 'i' : t[0] === 'b' ? 'b' : 'm'; }
  function vec(b, n) { return b === 'f' ? n === 1 ? 'f' : 'v' + n : n === 1 ? b : b + n; }
  function cols(t) { return t[0] === 'm' ? +t[1] : 0; }
  function readable(t) { return vars.filter(function (v) { return v.t === t && !v.n; }); }
  function leaf(t) {
    var l = readable(t), b = base(t), n = T[t], c, a, x;
    if (l.length && R(4)) { x = pick(l); return [x.g, x.j + '.slice()']; }
    a = vars.filter(function (v) { return v.t === t && v.n; });
    if (a.length && R(2)) { x = pick(a); if (R(2)) { c = R(x.n); return [x.g + '[' + c + ']', 'H.at(' + x.j + ', [' + c + '], ' + n + ')']; } c = index(x.n); return [x.g + '[' + c[0] + ']', 'H.at(' + x.j + ', ' + c[1] + ', ' + n + ')']; }
    if (n === 1) return lit(t);
    if (b === 'm') { c = lit('f'); return [NAME[t] + '(' + c[0] + ')', 'H.diag(' + c[1] + ', ' + cols(t) + ')']; }
    c = lit(b); return [NAME[t] + '(' + c[0] + ')', 'Array(' + n + ').fill(' + c[1] + '[0])'];
  }
  function index(n) {                            // an int from 0 to n - 1
    var l = vars.filter(function (v) { return v.loop && v.loop <= n; });
    if (l.length && R(3)) { var v = pick(l); return [v.g, v.j]; }
    var e = expr('f', 1); return ['int(mod(abs(' + e[0] + '), ' + n + '.0))', '[H.sat(H.F.mod(H.F.abs(' + e[1] + '), [' + n + '])[0])]'];
  }
  function expr(t, d) {
    budget--;
    if (d <= 0 || budget < 0) return leaf(t);
    var b = base(t), n = T[t], a, c, e, o, k = R(12), f;
    if (k === 0) return leaf(t);
    if (k === 1 && b !== 'm') {                  // a swizzle or a part
      a = pick([2, 3, 4].filter(function (q) { return n > 1 || q; })); e = expr(vec(b, a), d - 1); c = [];
      for (o = 0; o < n; o++) c.push(R(a));
      if (n === 1 && R(3) === 0) { f = index(a); return [par(e[0]) + '[' + f[0] + ']', '(function (a, i) { return H.at(a, i, 1); })(' + e[1] + ', ' + f[1] + ')']; }
      return [par(e[0]) + '.' + c.map(function (i) { return pick(['xyzw'])[i]; }).join(''), 'H.sw(' + e[1] + ', [' + c + '])'];
    }
    if (k === 2 && t !== 'm2' || k === 3 && R(2)) { // a ? b : c
      a = expr('b', d - 1); c = expr(t, d - 1); e = expr(t, d - 1); return ['(' + a[0] + ' ? ' + c[0] + ' : ' + e[0] + ')', '(' + a[1] + '[0] ? ' + c[1] + ' : ' + e[1] + ')'];
    }
    if (k === 4) { var fs = fns.filter(function (q) { return q.t === t; }); if (fs.length) return call(pick(fs), d); }
    if (k === 5) return make(t, d);
    if (b === 'b') {
      if (n > 1) {
        if (R(4) === 0) { a = expr(t, d - 1); return ['not(' + a[0] + ')', 'H.F.not(' + a[1] + ')']; }
        o = pick([['lessThan', '<'], ['greaterThan', '>'], ['lessThanEqual', '<='], ['greaterThanEqual', '>='], ['equal', '=='], ['notEqual', '!=']]); c = pick(['f', 'i']); a = expr(vec(c, n), d - 1); e = expr(vec(c, n), d - 1);
        return [o[0] + '(' + a[0] + ', ' + e[0] + ')', 'H.zip(' + a[1] + ', ' + e[1] + ', H.cmp["' + o[1] + '"])'];
      }
      o = R(6);
      if (o === 0) { a = expr('b', d - 1); return ['!' + par(a[0]), 'H.F.not(' + a[1] + ')']; }
      if (o === 1) { a = expr('b' + (2 + R(3)), d - 1); c = pick(['any', 'all']); return [c + '(' + a[0] + ')', 'H.F.' + c + '(' + a[1] + ')']; }
      if (o === 2) { a = expr('b', d - 1); e = expr('b', d - 1); c = pick(['&&', '||', '^^']); return ['(' + a[0] + ' ' + c + ' ' + e[0] + ')', c === '&&' ? '(' + a[1] + '[0] ? ' + e[1] + ' : [0])' : c === '||' ? '(' + a[1] + '[0] ? [1] : ' + e[1] + ')' : 'H.zip(' + a[1] + ', ' + e[1] + ', H.cmp["!="])']; }
      if (o === 3) { c = pick(['v2', 'v3', 'i2', 'i4', 'm2', 'b3', 'b']); a = expr(c, d - 1); e = expr(c, d - 1); f = R(2); return ['(' + a[0] + (f ? ' == ' : ' != ') + e[0] + ')', (f ? '' : 'H.F.not(') + 'H.same(' + a[1] + ', ' + e[1] + ')' + (f ? '' : ')')]; }
      c = pick(['f', 'f', 'i']); a = expr(c, d - 1); e = expr(c, d - 1); o = pick(['<', '>', '<=', '>=']); return ['(' + a[0] + ' ' + o + ' ' + e[0] + ')', 'H.zip(' + a[1] + ', ' + e[1] + ', H.cmp["' + o + '"])'];
    }
    if (b === 'i') {
      if (R(8) === 0) { a = expr(t, d - 1); return ['-' + par(a[0]), 'H.map(' + a[1] + ', function (x) { return 0 - x | 0; })']; }
      o = pick(['+', '-', '*', '+', '-', '/']); a = expr(R(3) ? t : 'i', d - 1); e = expr(R(3) || T[t] === 1 ? t : 'i', d - 1); if (n > 1 && base(t) === 'i') { /* one of the two must have the full length */ e = expr(t, d - 1); }
      if (o === '/') e = lit('i'), e = e[1] === '[0]' ? ['3', '[3]'] : e;
      if (o === '/' && n > 1) a = expr(t, d - 1);
      return ['(' + a[0] + ' ' + o + ' ' + e[0] + ')', 'H.zip(' + a[1] + ', ' + e[1] + ', H.iop["' + o + '"])'];
    }
    if (b === 'm') {
      n = cols(t);
      if (R(3) === 0) { a = expr(t, d - 1); e = expr(t, d - 1); return ['(' + a[0] + ' * ' + e[0] + ')', 'H.mul(' + a[1] + ', ' + e[1] + ', ' + n + ', 1, 1)']; }
      if (R(5) === 0) { a = expr(t, d - 1); e = expr(t, d - 1); return ['matrixCompMult(' + a[0] + ', ' + e[0] + ')', 'H.F.matrixCompMult(' + a[1] + ', ' + e[1] + ')']; }
      o = pick(['+', '-', '*', '/']); a = expr(t, d - 1); e = o === '+' || o === '-' ? expr(t, d - 1) : lit('f'); if (o === '/' && e[1] === '[0]') e = ['4.0', '[4]'];
      return ['(' + a[0] + ' ' + o + ' ' + e[0] + ')', 'H.zip(' + a[1] + ', ' + e[1] + ', H.op["' + o + '"])'];
    }
    o = R(14);                                   // floats
    if (o < 5) { c = pick(['+', '-', '*', '*', '/']); f = R(3); a = expr(f === 0 ? 'f' : t, d - 1); e = expr(f === 1 ? 'f' : t, d - 1); if (c === '/') e = ['(abs(' + e[0] + ') + 0.5)', 'H.zip(H.F.abs(' + e[1] + '), [0.5], H.op["+"])']; return ['(' + a[0] + ' ' + c + ' ' + e[0] + ')', 'H.zip(' + a[1] + ', ' + e[1] + ', H.op["' + c + '"])']; }
    if (o === 5 && n > 1) { a = expr('m' + n, d - 1); e = expr(t, d - 1); return R(2) ? ['(' + a[0] + ' * ' + e[0] + ')', 'H.mul(' + a[1] + ', ' + e[1] + ', ' + n + ', 1, 0)'] : ['(' + e[0] + ' * ' + a[0] + ')', '(function (a, b) { return H.mul(a, b, ' + n + ', 0, 1); })(' + e[1] + ', ' + a[1] + ')']; }
    if (o === 6) { a = expr(t, d - 1); return ['-' + par(a[0]), 'H.map(' + a[1] + ', function (x) { return -x; })']; }
    if (o === 7 && n === 1) { c = pick(['length', 'dot', 'distance']); f = 'v' + (2 + R(3)); a = expr(f, d - 1); e = expr(f, d - 1); return c === 'length' ? ['length(' + a[0] + ')', 'H.F.length(' + a[1] + ')'] : [c + '(' + a[0] + ', ' + e[0] + ')', 'H.F.' + c + '(' + a[1] + ', ' + e[1] + ')']; }
    if (o === 7 && n === 3) { a = expr(t, d - 1); e = expr(t, d - 1); return ['cross(' + a[0] + ', ' + e[0] + ')', 'H.F.cross(' + a[1] + ', ' + e[1] + ')']; }
    if (o < 10) { c = pick(['sin', 'cos', 'atan', 'abs', 'sign', 'floor', 'ceil', 'fract', 'radians', 'degrees', 'sin', 'fract']); a = expr(t, d - 1); return [c + '(' + a[0] + ')', 'H.F.' + c + '(' + a[1] + ')']; }
    if (o === 10) { c = pick(['sqrt', 'inversesqrt', 'log', 'log2', 'exp', 'exp2', 'pow', 'asin', 'acos', 'atan2', 'tan']); a = expr(t, d - 1); e = expr(t, d - 1); return [c === 'pow' ? 'pow(abs(' + a[0] + ') + 0.25, sin(' + e[0] + '))' : c === 'atan2' ? 'atan(' + a[0] + ', abs(' + e[0] + ') - 0.7)' : c[0] === 'a' || c[0] === 'e' || c === 'tan' ? c + '(sin(' + a[0] + '))' : c + '(abs(' + a[0] + ') + 0.25)',
      c === 'pow' ? 'H.F.pow(H.zip(H.F.abs(' + a[1] + '), [0.25], H.op["+"]), H.F.sin(' + e[1] + '))' : c === 'atan2' ? 'H.F.atan2(' + a[1] + ', H.zip(H.F.abs(' + e[1] + '), [0.7], H.op["-"]))' : c[0] === 'a' || c[0] === 'e' || c === 'tan' ? 'H.F.' + c + '(H.F.sin(' + a[1] + '))' : 'H.F.' + c + '(H.zip(H.F.abs(' + a[1] + '), [0.25], H.op["+"]))']; }
    if (o === 11) { c = pick(['min', 'max', 'mod', 'clamp', 'mix', 'step', 'smoothstep']); f = R(2) ? 'f' : t; a = expr(t, d - 1); e = expr(f, d - 1); var g = expr(f, d - 1);
      if (c === 'mod') return ['mod(' + a[0] + ', abs(' + e[0] + ') + 0.5)', 'H.F.mod(' + a[1] + ', H.zip(H.F.abs(' + e[1] + '), [0.5], H.op["+"]))'];
      if (c === 'clamp') return ['clamp(' + a[0] + ', ' + e[0] + ', ' + g[0] + ')', 'H.F.clamp(' + a[1] + ', ' + e[1] + ', ' + g[1] + ')'];
      if (c === 'mix') { e = expr(t, d - 1); return ['mix(' + a[0] + ', ' + e[0] + ', ' + g[0] + ')', 'H.F.mix(' + a[1] + ', ' + e[1] + ', ' + g[1] + ')']; }
      if (c === 'step') { return ['step(' + e[0] + ', ' + a[0] + ')', '(function (e, x) { return H.F.step(e, x); })(' + e[1] + ', ' + a[1] + ')']; }
      if (c === 'smoothstep') return ['smoothstep(-0.5, 1.5, ' + a[0] + ')', 'H.F.smoothstep([-0.5], [1.5], ' + a[1] + ')'];
      return [c + '(' + a[0] + ', ' + e[0] + ')', 'H.F.' + c + '(' + a[1] + ', ' + e[1] + ')']; }
    if (o === 12 && n > 1) { c = pick(['reflect', 'refract', 'faceforward', 'normalize']); a = expr(t, d - 1); e = expr(t, d - 1); g = expr(t, d - 1);
      return c === 'normalize' ? ['normalize(abs(' + a[0] + ') + 0.1)', 'H.F.normalize(H.zip(H.F.abs(' + a[1] + '), [0.1], H.op["+"]))'] : c === 'reflect' ? ['reflect(' + a[0] + ', ' + e[0] + ')', 'H.F.reflect(' + a[1] + ', ' + e[1] + ')'] : c === 'refract' ? ['refract(' + a[0] + ', ' + e[0] + ', 0.5)', 'H.F.refract(' + a[1] + ', ' + e[1] + ', [0.5])'] : ['faceforward(' + a[0] + ', ' + e[0] + ', ' + g[0] + ')', 'H.F.faceforward(' + a[1] + ', ' + e[1] + ', ' + g[1] + ')']; }
    a = expr(vec('i', n), d - 1); return [NAME[t] + '(' + a[0] + ')', a[1]];
  }
  function par(s) { return /^[\w.]+$/.test(s) || /^\(.*\)$/.test(s) ? '(' + s + ')' : '(' + s + ')'; }
  function make(t, d) {                          // vec4(…): from pieces of all kinds
    var n = T[t], b = base(t), g = [], j = [], have = 0, x, k, c, conv;
    if (b === 'm' && R(3) === 0) { k = 2 + R(3); x = expr('m' + k, d - 1); return [NAME[t] + '(' + x[0] + ')', k === cols(t) ? x[1] : 'H.cut(' + x[1] + ', ' + k + ', ' + cols(t) + ')']; }
    while (have < n) {
      k = Math.min(n - have, 1 + R(4)); c = pick(b === 'm' ? ['f', 'f', 'i'] : ['f', 'i', 'b', b, b]); x = expr(vec(c, k), d - 1);
      conv = b === 'i' && c === 'f' ? 'H.map(' + x[1] + ', H.sat)' : b === 'b' && c !== 'b' ? 'H.map(' + x[1] + ', function (x) { return +(x !== 0); })' : x[1];
      g.push(x[0]); j.push(conv); have += k;
    }
    return [NAME[t] + '(' + g.join(', ') + ')', '[].concat(' + j.join(', ') + ')'];
  }
  function lvalue(t) {                           // {g, get, set(value)}: something that can be written, of type t
    var l = vars.filter(function (v) { return !v.fixed && (v.t === t || base(t) !== 'm' && base(v.t) === base(t) && T[v.t] > T[t] || t[0] === 'v' && v.t === 'm' + t[1]); });
    if (!l.length) return null;
    var v = pick(l), n = T[t], g = v.g, off = '0', i, k, pre = '';
    if (v.n) { if (R(2)) { i = index(v.n); g += '[' + i[0] + ']'; pre = 'H.idx(' + i[1] + ', ' + v.n + ') * ' + T[v.t]; } else { i = R(v.n); g += '[' + i + ']'; pre = String(i * T[v.t]); } off = pre; }
    if (v.t === t) { k = []; for (i = 0; i < n; i++) k.push(i); }
    else if (v.t[0] === 'm') { i = R(n); g += '[' + i + ']'; k = []; for (var q = 0; q < n; q++) k.push(i * n + q); }
    else { k = []; while (k.length < n) { i = R(T[v.t]); if (k.indexOf(i) < 0) k.push(i); } g += '.' + k.map(function (x) { return 'xyzw'[x]; }).join(''); }
    return { g: g, j: v.j, off: off, k: k };
  }
  function writeTo(l, js) { return '{ var o' + next + ' = ' + l.off + ', w' + next + ' = ' + js.replace(/@/g, 'H.sw(' + l.j + ', [' + l.k + '].map(function (i) { return i + o' + next + '; }))') + '; H.put(' + l.j + ', [' + l.k + '].map(function (i) { return i + o' + next + '; }), w' + next++ + '); }'; }
  function call(f, d) {                          // out parameters are only used in statements
    var g = [], j = [];
    f.params.forEach(function (p) { var e = expr(p.t, d - 1); g.push(e[0]); j.push(e[1]); });
    return [f.name + '(' + g.join(', ') + ')', f.name + '(' + j.join(', ') + ')'];
  }
  function type() { return pick(['f', 'f', 'v2', 'v3', 'v4', 'v4', 'i', 'i2', 'i3', 'b', 'b3', 'm2', 'm3', 'm4']); }
  function declare(t, ind) {
    var v = { t: t, g: 'x' + next, j: 'x' + next++ }, e;
    if (R(6) === 0) { v.n = 2 + R(3); G.push(ind + NAME[t] + ' ' + v.g + '[' + v.n + '];'); J.push(ind + 'var ' + v.j + ' = Array(' + v.n * T[t] + ').fill(0);'); }
    else { e = expr(t, 3); G.push(ind + (R(8) ? '' : 'highp ') + NAME[t] + ' ' + v.g + ' = ' + e[0] + ';'); J.push(ind + 'var ' + v.j + ' = ' + e[1] + ';'); }
    vars.push(v);
  }
  function statement(ind, fn) {
    var k = R(12), t, l, e, n, keep = vars.length, o;
    budget -= 2;
    if (k < 3) return declare(type(), ind);
    if (k < 8) {
      t = pick(['f', 'f', 'v2', 'v3', 'v4', 'i', 'b', 'i2', 'm3']); l = lvalue(t);
      if (!l) return declare(t, ind);
      o = base(t) === 'b' ? '' : pick(['', '', '+', '-', '*']);
      if (R(8) === 0 && base(t) !== 'b') { o = pick(['+', '-']); G.push(ind + (R(2) ? l.g + o + o : o + o + l.g) + ';'); J.push(ind + writeTo(l, 'H.zip(@, [1], H.' + (base(t) === 'i' ? 'i' : '') + 'op["' + o + '"])')); return; }
      if (o === '*' && base(t) === 'm') o = '+';
      e = expr(t, 3); G.push(ind + l.g + ' ' + o + '= ' + e[0] + ';'); J.push(ind + writeTo(l, o ? 'H.zip(@, ' + e[1] + ', H.' + (base(t) === 'i' ? 'i' : '') + 'op["' + o + '"])' : e[1])); return;
    }
    if (k === 8 && depth < 3 && budget > 0) {
      e = expr('b', 3); G.push(ind + 'if (' + e[0] + ') {'); J.push(ind + 'if (' + e[1] + '[0]) {'); depth++;
      n = 1 + R(3); while (n--) statement(ind + '  ', fn);
      if (fn && R(4) === 0) { e = expr(fn, 2); G.push(ind + '  return ' + e[0] + ';'); J.push(ind + '  return ' + e[1] + ';'); } else if (loops && R(3) === 0) { o = pick(['break', 'continue']); G.push(ind + '  ' + o + ';'); J.push(ind + '  ' + o + ';'); }
      vars.length = keep;
      if (R(2)) { G.push(ind + '} else {'); J.push(ind + '} else {'); n = 1 + R(2); while (n--) statement(ind + '  ', fn); vars.length = keep; }
      depth--; G.push(ind + '}'); J.push(ind + '}'); return;
    }
    if (k === 9 && depth < 2 && budget > 0) {
      n = 1 + R(pick([4, 12])); var v = { t: 'i', g: 'i' + next, j: 'i' + next++, fixed: true, loop: n }; o = R(3);
      G.push(ind + (o === 0 ? 'for (int @ = 0; @ < ' + n + '; @++) {' : o === 1 ? 'for (int @ = ' + (n - 1) + '; @ >= 0; --@) {' : 'for (int @ = 0; @ <= ' + (n - 1) + '; @ += 1) {').replace(/@/g, v.g));
      J.push(ind + (o === 1 ? 'for (var @ = [' + (n - 1) + ']; @[0] >= 0; @ = [@[0] - 1]) {' : 'for (var @ = [0]; @[0] < ' + n + '; @ = [@[0] + 1]) {').replace(/@/g, v.j));
      vars.push(v); depth++; loops++; var c = 1 + R(3); while (c--) statement(ind + '  ', fn); loops--; depth--; vars.length = keep; G.push(ind + '}'); J.push(ind + '}'); return;
    }
    if (k === 10) {                              // a function that gives something back through its parameters
      var fs = fns.filter(function (q) { return q.out; });
      if (fs.length) { var f = pick(fs); l = lvalue(f.out); if (l && f.params) { e = expr(f.in_, 2); G.push(ind + f.name + '(' + e[0] + ', ' + l.g + ');'); n = next++; J.push(ind + '{ var A' + n + ' = ' + e[1] + ', p' + n + ' = ' + l.off + ', q' + n + ' = [' + l.k + '].map(function (i) { return i + p' + n + '; }), r' + n + ' = ' + (f.inout ? 'H.sw(' + l.j + ', q' + n + ')' : 'Array(' + T[f.out] + ').fill(0)') + '; ' + f.name + '(A' + n + ', r' + n + '); H.put(' + l.j + ', q' + n + ', r' + n + '); }'); return; } }
    }
    declare(type(), ind);
  }
  function func() {
    var t = type(), f = { name: 'f' + next++, t: t, params: [] }, n, keep = vars.length, e, l = [], jl = [];
    if (R(3) === 0) {
      f.t = 'void'; f.in_ = type(); f.out = pick(['f', 'v2', 'v3', 'i']); f.inout = R(2) === 0;
      vars.push({ t: f.in_, g: 'a', j: 'a', fixed: R(2) === 0 }); vars.push({ t: f.out, g: 'o', j: 'o' });
      G.push('void ' + f.name + '(' + NAME[f.in_] + ' a, ' + (f.inout ? 'inout ' : 'out ') + NAME[f.out] + ' o) {'); J.push('function ' + f.name + '(a, o) {');
      n = 1 + R(3); while (n--) statement('  ', null);
      e = expr(f.out, 2); G.push('  o = ' + e[0] + ';'); J.push('  H.put(o, [0, 1, 2, 3].slice(0, ' + T[f.out] + '), ' + e[1] + ');'); G.push('}'); J.push('}'); vars.length = keep; fns.push(f); return;
    }
    n = R(4); while (n--) { var p = { t: type(), g: 'p' + n, j: 'p' + n }; if (T[p.t] > 9) p.t = 'v3'; f.params.push(p); l.push(pick(['', '', 'in ', 'const in ']) + NAME[p.t] + ' ' + p.g); p.fixed = /const/.test(l[l.length - 1]); jl.push(p.j); vars.push(p); }
    G.push(NAME[t] + ' ' + f.name + '(' + l.join(', ') + ') {'); J.push('function ' + f.name + '(' + jl.join(', ') + ') {');
    n = R(4); while (n--) statement('  ', t);
    e = expr(t, 3); G.push('  return ' + e[0] + ';'); J.push('  return ' + e[1] + ';'); G.push('}'); J.push('}'); vars.length = keep; fns.push(f);
  }
  // what comes in and goes out
  G.push('attribute vec4 a0; attribute vec3 a1; attribute vec2 a2; attribute float a3;', 'uniform vec4 u0; uniform mat3 u1; uniform int u2; uniform vec3 u3[3];', 'varying vec4 r0; varying vec3 r1; varying float r2; varying mat2 r3;');
  J.push('var a0 = I.a0, a1 = I.a1, a2 = I.a2, a3 = I.a3, u0 = I.u0, u1 = I.u1, u2 = I.u2, u3 = I.u3, r0 = [0, 0, 0, 0], r1 = [0, 0, 0], r2 = [0], r3 = [0, 0, 0, 0], g0 = [0.5], g1 = [0, 0, 0, 0];');
  G.push('float g0 = 0.5; vec4 g1; const vec2 k0 = vec2(0.5, 3.0) * 2.0;'); J.push('var k0 = [1, 6];');
  [['a0', 'v4'], ['a1', 'v3'], ['a2', 'v2'], ['a3', 'f'], ['u0', 'v4'], ['u1', 'm3'], ['u2', 'i'], ['k0', 'v2']].forEach(function (v) { vars.push({ t: v[1], g: v[0], j: v[0], fixed: true }); }); vars.push({ t: 'v3', g: 'u3', j: 'u3', n: 3, fixed: true });
  [['r0', 'v4'], ['r1', 'v3'], ['r2', 'f'], ['r3', 'm2'], ['g0', 'f'], ['g1', 'v4']].forEach(function (v) { vars.push({ t: v[1], g: v[0], j: v[0] }); });
  var n = R(4); while (n--) { func(); budget = Math.max(budget, 30); }
  G.push('void main() {'); budget = size || 60;
  n = 3 + R(8); while (n-- && budget > 0) statement('  ', null);
  [['r0', 'v4'], ['r1', 'v3'], ['r2', 'f'], ['r3', 'm2']].forEach(function (v) { budget = 12; var e = expr(v[1], 3); G.push('  ' + v[0] + ' = ' + e[0] + ';'); J.push('  ' + v[0] + ' = ' + e[1] + ';'); });
  G.push('  gl_Position = vec4(g0, g1.xyz);', '}'); J.push('return [r0, r1, r2, r3, [g0[0], g1[0], g1[1], g1[2]]];');
  return { text: G.join('\n') + '\n', js: J.join('\n') };
};
exports.rng = rng;
