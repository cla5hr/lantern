'use strict';
// Random C programs, each with the output it must give. The expected values are computed here, step by step, with whole
// numbers of any size (BigInt) and the rules of C for types, not by any compiler.
var I = {};                                          // whole-number types: rank, bits, signed
[['signed char', 1, 8, 1], ['unsigned char', 1, 8, 0], ['char', 1, 8, 1], ['short', 2, 16, 1], ['unsigned short', 2, 16, 0], ['int', 3, 32, 1], ['unsigned', 3, 32, 0], ['long', 4, 32, 1], ['unsigned long', 4, 32, 0], ['long long', 5, 64, 1], ['unsigned long long', 5, 64, 0], ['_Bool', 0, 1, 0]].forEach(function (t) { I[t[0]] = { name: t[0], rank: t[1], bits: t[2], signed: !!t[3], int: true }; });
var F = { name: 'float', float: true }, D = { name: 'double', float: true };
var INTS = Object.keys(I).map(function (k) { return I[k]; }), MAIN = [I.int, I.int, I.unsigned, I['long long'], I['unsigned long long']];
function conv(v, from, to) {                         // the value v of type `from` as `to`
  if (to === D) return Number(v);
  if (to === F) return from.float ? Math.fround(v) : toFloat(v);
  if (to === I._Bool) return v != 0 ? 1n : 0n;
  if (from.float) v = BigInt(Math.trunc(v));
  return to.signed ? BigInt.asIntN(to.bits, v) : BigInt.asUintN(to.bits, v);
}
function toFloat(v) {                                // rounded once
  var n = v < 0n ? -v : v, k = n.toString(2).length - 24;
  if (k > 0) { var b = BigInt(k), low = n & ((1n << b) - 1n), half = 1n << (b - 1n); n >>= b; if (low > half || low === half && n & 1n) n++; n <<= b; }
  return Number(v < 0n ? -n : n);
}
function promote(t) { return t.float || t.rank >= 3 ? t : I.int; }
function usual(a, b) {
  if (a === D || b === D) return D; if (a === F || b === F) return F;
  a = promote(a); b = promote(b); if (a === b) return a;
  if (a.signed === b.signed) return a.rank > b.rank ? a : b;
  var u = a.signed ? b : a, s = a.signed ? a : b;
  if (u.rank >= s.rank) return u; if (s.bits > u.bits) return s;
  return INTS.filter(function (x) { return x.rank === s.rank && !x.signed && x.bits === s.bits; })[0];
}
function calc(op, a, b, t) {                         // both of type t already
  if (t.float) { var r = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b; return t === F ? Math.fround(r) : r; }
  switch (op) {
    case '+': a += b; break; case '-': a -= b; break; case '*': a *= b; break; case '&': a &= b; break; case '|': a |= b; break; case '^': a ^= b; break;
    case '/': a /= b; break; case '%': a %= b; break; case '<<': a <<= b; break; case '>>': a >>= b; break;
  }
  return t.signed ? BigInt.asIntN(t.bits, a) : BigInt.asUintN(t.bits, a);
}
function less(op, a, b) { return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : op === '>=' ? a >= b : op === '==' ? a === b : a !== b; }

function program(seed, opts) {
  opts = opts || {};
  var s = Math.imul(seed, 2654435761) ^ 0x5bd1e995, uid = 0, out = [], decl = [], globals = [], funs = [], vars, frame = null, loops = 0, fuel = 0;
  function rnd(n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var x = s ^ s >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 13; return (x >>> 0) % n; }
  function pick(a) { return a[rnd(a.length)]; }
  function anyType() { var k = rnd(10); return k < 6 ? pick(MAIN) : k < 8 ? pick(INTS) : opts.nofloat ? I.int : k === 8 ? D : F; }
  function floats(v) { return Object.is(v, -0) ? '-0.0' : /[.e]/.test(String(v)) ? String(v) : v + '.0'; }
  function lit(t) {
    if (t.float) { var f = pick([0, 1, -2.25, 1e10, 3.75, -0.125, 7, 0.1, 1e-3, 16777217, 123456789.123]); if (t === F) f = Math.fround(f); return { t: t, c: '(' + floats(f) + (t === F ? 'f' : '') + ')', e: function () { return f; } }; }
    var n = BigInt(pick([0, 1, 2, 3, 5, 7, 8, 15, 31, 100, 127, 128, 255, 256, 8191, 8192, 32767, 32768, 65535, 65536, 2147483647, rnd(100000), rnd(1 << 30)]));
    if (t.bits === 64 && rnd(3) === 0) n = pick([4294967295n, 4294967296n, 1n << 40n, 9223372036854775807n, 0x123456789ABCDEFn, n << 32n, n << 17n | 5n]);
    if (rnd(3) === 0) n = -n;
    n = conv(n, I['long long'], t);
    var x = n < 0n ? '-' + -n : String(n), c = t === I.int ? n === -2147483648n ? '(-2147483647 - 1)' : '(' + x + ')' : t === I.unsigned ? x + 'u' : t === I['long long'] ? n === -(1n << 63n) ? '(-9223372036854775807LL - 1)' : '(' + x + 'LL)' : t === I['unsigned long long'] ? x + 'ULL' : t === I.long && n !== -2147483648n ? '(' + x + 'L)' : t === I['unsigned long'] ? x + 'UL' : '(' + t.name + ')(' + (n === -2147483648n ? '-2147483647 - 1' : x) + ')';
    return { t: t, c: c, e: function () { return n; } };
  }
  function cast(x, t) {
    if (x.t === t) return x;
    if (x.t.float && !t.float) { var m = t.bits === 1 ? 1e9 : t.signed ? Math.min(Math.pow(2, t.bits - 1) - 129, 9e15) : Math.min(Math.pow(2, t.bits) - 257, 9e15), lo = t.signed ? -m : 0; if (m < 1) m = 100; return { t: t, c: '(' + t.name + ')lim(' + x.c + ', ' + floats(lo) + ', ' + floats(m) + ')', e: function () { var v = x.e(); v = v !== v ? 0 : v > m ? m : v < lo ? lo : v; return conv(v, D, t); } }; }
    return { t: t, c: '(' + t.name + ')' + x.c, e: function () { return conv(x.e(), x.t, t); } };
  }
  function given(x, t) { return x.t.float && !t.float ? cast(x, t) : { t: t, c: x.c, e: function () { return conv(x.e(), x.t, t); } }; }      // what an assignment converts by itself
  function two(op, a, b) {
    var t = usual(a.t, b.t);
    if (op === '<<' || op === '>>') {
      t = promote(a.t); var m = BigInt(t.bits - 1);
      return { t: t, c: '(' + a.c + ' ' + op + ' (' + b.c + ' & ' + m + '))', e: function () { var x = conv(a.e(), a.t, t); return calc(op, x, BigInt.asUintN(64, conv(b.e(), b.t, promote(b.t))) & m, t); } };
    }
    if ((op === '/' || op === '%') && !t.float) {    // never by zero, never the smallest one by -1
      var n = pick([1n, 2n, 3n, 4n, 7n, 8n, 10n, 16n, 100n, 1000n, 65536n, 60n]), c0 = b, neg = rnd(5) === 0 && t.signed;
      if (rnd(2)) b = { t: I.int, c: (neg && n > 1n ? '(-' + n + ')' : String(n)), e: function () { return neg && n > 1n ? -n : n; } };
      else { var mask = pick([0xFFn, 0xFFFFn, 0x7FFFFFFFn]); b = { t: usual(c0.t, I.int), c: '((' + c0.c + ' & ' + mask + ') | 1)', e: function () { return conv(conv(c0.e(), c0.t, usual(c0.t, I.int)) & mask | 1n, I['long long'], usual(c0.t, I.int)); } }; }
      t = usual(a.t, b.t);
    }
    return { t: t, c: '(' + a.c + ' ' + op + ' ' + b.c + ')', e: function () { var x = conv(a.e(), a.t, t), y = conv(b.e(), b.t, t); return calc(op, x, y, t); } };
  }
  function whole(d) { var x = ex(d); return x.t.float ? cast(x, pick(MAIN)) : x; }
  function cond(d) {
    var k = rnd(8), a, b, op, t;
    if (d <= 0 || k === 0) { a = ex(d - 1); return { t: I.int, c: '(' + a.c + ' != 0)', e: function () { return a.e() != 0 ? 1n : 0n; } }; }
    if (k < 5) { a = ex(d - 1); b = ex(d - 1); op = pick(['<', '>', '<=', '>=', '==', '!=']); t = usual(a.t, b.t); return { t: I.int, c: '(' + a.c + ' ' + op + ' ' + b.c + ')', e: function () { return less(op, conv(a.e(), a.t, t), conv(b.e(), b.t, t)) ? 1n : 0n; } }; }
    if (k === 5) { a = ex(d - 1); return { t: I.int, c: '!' + a.c, e: function () { return a.e() == 0 ? 1n : 0n; } }; }
    a = cond(d - 1); b = cond(d - 1); return k === 6 ? { t: I.int, c: '(' + a.c + ' && ' + b.c + ')', e: function () { return a.e() && b.e() ? 1n : 0n; } } : { t: I.int, c: '(' + a.c + ' || ' + b.c + ')', e: function () { return a.e() || b.e() ? 1n : 0n; } };
  }
  function ex(d) {
    var k = rnd(20), a, b, c, t, p;
    if (d <= 0 || k < 4) { p = rnd(4) ? place(d) : null; return p ? { t: p.as || p.t, c: p.c, e: p.get } : lit(anyType()); }      // narrow bit fields count as int
    if (k < 11) { a = ex(d - 1); b = ex(d - 1); return two(pick(a.t.float || b.t.float ? ['+', '-', '*', '/'] : ['+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>']), a, b); }
    if (k === 11) return cond(d);
    if (k === 12) { c = cond(d - 1); a = ex(d - 1); b = ex(d - 1); t = usual(a.t, b.t); return { t: t, c: '(' + c.c + ' ? ' + a.c + ' : ' + b.c + ')', e: function () { return c.e() ? conv(a.e(), a.t, t) : conv(b.e(), b.t, t); } }; }
    if (k < 16) { a = cast(ex(d - 1), anyType()); return { t: a.t, c: '(' + a.c + ')', e: a.e }; }
    if (k === 16) { a = ex(d - 1); t = promote(a.t); return { t: t, c: '(-' + a.c + ')', e: function () { var v = conv(a.e(), a.t, t); return t.float ? -v : calc('-', 0n, v, t); } }; }
    if (k === 17) { a = whole(d - 1); t = promote(a.t); return { t: t, c: '(~' + a.c + ')', e: function () { return calc('^', conv(a.e(), a.t, t), -1n, t); } }; }
    a = whole(d - 1); b = lit(I.int); return two(pick(['&', '>>', '<<', '*', '/', '%', '+']), a, b);
  }
  function call(f, d) {
    var as = f.params.map(function (p) { return given(ex(Math.min(d, 1)), p); });
    return { t: f.t, c: f.name + '(' + as.map(function (x) { return x.c; }).join(', ') + ')', e: function () { return f.run(as.map(function (x) { return x.e(); })); } };
  }
  // ---- places: variables, elements, fields, things behind pointers
  function place(d) {
    var k = rnd(9), ok, v, i;
    if (k < 5 || d < 0) { ok = vars.concat(globals); return ok.length ? pick(ok) : null; }
    if (k < 7) { v = pick(arrays); i = index(v.n, d); return { t: v.t, c: (rnd(3) ? v.name : v.ptr) + '[' + i.c + ']', get: function () { return v.data[i.e()]; }, set: function (x) { v.data[i.e()] = x; }, once: true }; }
    v = pick(structs); i = index(v.n, d); var f = pick(v.fields), way = rnd(3), jx = f.n ? rnd(f.n) : 0;
    return { t: f.t, bits: f.bits, as: !f.bits || f.bits > 32 ? f.t : f.bits < 32 || f.t.signed ? I.int : I.unsigned, c: (way === 0 ? v.name + '[' + i.c + '].' : way === 1 ? '(' + v.name + ' + ' + i.c + ')->' : v.ptr + '[' + i.c + '].') + f.name + (f.n ? '[' + jx + ']' : ''), get: function () { var x = v.data[i.e()][f.name]; return f.n ? x[jx] : x; }, set: function (x) { if (f.bits) x = f.t.signed ? BigInt.asIntN(f.bits, x) : BigInt.asUintN(f.bits, x); var o = v.data[i.e()]; if (f.n) o[f.name][jx] = x; else o[f.name] = x; }, once: true };
  }
  function index(n, d) { var x = rnd(3) ? whole(Math.min(d, 1)) : lit(I.int), m = BigInt(n - 1); return { c: '(' + x.c + ' & ' + m + ')', e: function () { return Number(BigInt.asUintN(64, conv(x.e(), x.t, promote(x.t))) & m); } }; }
  function zero(t) { return t.float ? 0 : 0n; }
  var arrays = [], structs = [];
  function local(t, name) { var k = name; return { t: t, c: name, get: function () { return frame[k]; }, set: function (x) { frame[k] = x; } }; }
  function setAll(p, x) { return function () { if (--fuel < 0) return; p.set(conv(x.e(), x.t, p.t)); }; }

  // ---- statements: {c, run} where run gives back undefined, 'break', 'continue', or {ret: v}
  function block(d, n, ret) {
    var save = vars, list = [];
    vars = vars.slice();
    for (var i = 0; i < n; i++) list.push(st(d, ret));
    vars = save;
    return { c: '{\n' + list.map(function (x) { return x.c; }).join('\n') + '\n}', run: function () { for (var i = 0; i < list.length; i++) { var r = list[i].run(); if (r) return r; } } };
  }
  function st(d, ret) {
    var k = rnd(22), t, x, p, op, name, a, b, c, n;
    if (k < 4) { t = anyType(); name = 'v' + uid++; x = given(ex(3), t); p = local(t, name); p.reg = !rnd(6); vars.push(p); return { c: (p.reg ? 'register ' : '') + t.name + ' ' + name + ' = ' + x.c + ';', run: function () { frame[name] = x.e(); } }; }
    if (k < 9 || d <= 0) {
      p = place(1); if (!p || !p.set) return st(0, ret);
      if (rnd(3)) { x = given(ex(3), p.t); return { c: p.c + ' = ' + x.c + ';', run: setAll(p, x) }; }
      if (rnd(3) === 0) { op = pick(['++', '--']); a = rnd(2); return { c: (a ? op : '') + p.c + (a ? '' : op) + ';', run: function () { var o = p.get(), u = p.t.float ? p.t : promote(p.t), v = calc(op[0], conv(o, p.t, u), p.t.float ? 1 : 1n, u); p.set(conv(v, u, p.t)); } }; }
      x = ex(2); if (x.t.float && !p.t.float) x = cast(x, pick(MAIN)); x.set = null;
      op = pick(p.t.float || x.t.float ? ['+', '-', '*'] : ['+', '-', '*', '&', '|', '^', '<<', '>>', '/', '%']);
      x = { t: x.t, c: x.c, e: x.e }; a = two(op, { t: p.as || p.t, c: '@', e: p.get }, x);
      b = a.c.replace(/^\(@ (<<|>>|.) /, '').slice(0, -1);
      return { c: p.c + ' ' + op + '= ' + b + ';', run: function () { p.set(conv(a.e(), a.t, p.t)); } };
    }
    if (k === 9) { a = pick(structs); b = index(a.n, 1); c = index(a.n, 1); return { c: a.name + '[' + b.c + '] = ' + a.ptr + '[' + c.c + '];', run: function () { var o = a.data[c.e()], r = {}; Object.keys(o).forEach(function (f) { r[f] = Array.isArray(o[f]) ? o[f].slice() : o[f]; }); a.data[b.e()] = r; } }; }
    if (k < 13) { c = cond(3); a = block(d - 1, 1 + rnd(3), ret); b = rnd(2) ? block(d - 1, 1 + rnd(3), ret) : null; return { c: 'if (' + c.c + ') ' + a.c + (b ? ' else ' + b.c : ''), run: function () { return c.e() ? a.run() : b ? b.run() : undefined; } }; }
    if (k < 16) {
      n = 1 + rnd(8); name = 'i' + uid++; var save = vars, kind = rnd(3); vars = vars.concat([{ t: I.int, c: name, get: function () { return frame[name]; }, set: function () { } }]);
      var keep = vars; vars[vars.length - 1].set = null; loops++;
      a = block(d - 1, 1 + rnd(3), ret); c = rnd(3) === 0 ? cond(2) : null; var word = pick(['break', 'continue']), w = c ? '\nif (' + c.c + ') ' + word + ';' : '', more = c && word === 'continue' ? st(0, ret) : null;
      loops--; vars = save;
      var body = '{\n' + a.c + w + (more ? '\n' + more.c : '') + '\n}';
      return { c: '{ int ' + name + (kind === 0 ? ';\nfor (' + name + ' = 0; ' + name + ' < ' + n + '; ' + name + '++) ' + body : kind === 1 ? ' = -1;\nwhile (++' + name + ' < ' + n + ') ' + body : ' = -1;\ndo { ' + name + '++; ' + body.replace(/^\{/, '').replace(/\}$/, '') + '} while (' + name + ' < ' + (n - 1) + ');') + ' }', run: function () { for (frame[name] = 0n; frame[name] < n; frame[name]++) { if (--fuel < 0) return; var r = a.run(); if (r === 'break') return; if (r && r !== 'continue') return r; if (r === 'continue') continue; if (c && c.e()) { if (word === 'break') return; continue; } if (more) more.run(); } } };
    }
    if (k === 16) {                                  // switch, some cases run on into the next one
      x = whole(2); var m = pick([3n, 7n, 15n]), step = pick([1n, 1n, 1000n, 70000n]), off = BigInt(pick([0, 0, -5, 100])), parts = [], used = {}, dflt = rnd(6), i;
      t = promote(x.t); if (t.bits < 32 || step > 1n) t = usual(t, I.int);
      for (i = 0; i < 6; i++) { var val = BigInt(rnd(Number(m) + 1)); if (used[val]) continue; used[val] = 1; parts.push({ v: val, dflt: i === dflt, b: block(d - 1, 1 + rnd(2), ret), brk: rnd(3) > 0 }); }
      var tt = usual(promote(x.t), I.int), key = function (v) { return conv(v * step + off, I['long long'], tt); };
      return { c: 'switch ((' + x.c + ' & ' + m + ') * ' + step + ' + ' + off + ') {\n' + parts.map(function (q) { return (q.dflt ? 'default: ' : '') + 'case ' + (key(q.v) < 0n ? '(' + key(q.v) + ')' : key(q.v)) + (tt.signed ? '' : 'u') + ': ' + q.b.c + (q.brk ? ' break;' : ''); }).join('\n') + '\n}', run: function () {
        var v = conv(BigInt.asUintN(64, conv(x.e(), x.t, tt)) & m, I['long long'], tt), at = parts.findIndex(function (q) { return q.v === v; }); if (at < 0) at = parts.findIndex(function (q) { return q.dflt; });
        if (at >= 0) for (; at < parts.length; at++) { var r = parts[at].b.run(); if (r === 'break') return; if (r) return r; if (parts[at].brk) return; }
      } };
    }
    if (k === 17) { p = pick(vars.concat(globals).filter(function (v) { return v.set && !v.bits && !v.reg; }).concat([null])); if (!p) return st(0, ret); x = given(ex(2), p.t); name = 'p' + uid++; return { c: '{ ' + p.t.name + ' *' + name + ' = &' + p.c + '; *' + name + ' = ' + x.c + '; }', run: function () { p.set(x.e()); }, addr: true }; }
    if (k === 18 && ret && rnd(3) === 0) { x = given(ex(3), ret); return { c: 'return ' + x.c + ';', run: function () { return { ret: x.e() }; } }; }
    if (k >= 19 && funs.length && (loops === 0 || rnd(4) === 0)) {      // calls stand alone: they change things, and C leaves the order open
      x = given(call(pick(funs), 2), t = anyType()); name = 'v' + uid++; p = local(t, name); vars.push(p);
      return { c: t.name + ' ' + name + ' = ' + x.c + ';', run: function () { frame[name] = x.e(); } };
    }
    x = ex(3); return { c: 'note(' + (x.t.float ? 'bits(' + x.c + ')' : x.c) + ');', run: function () { note(x.t.float ? bits(x.e()) : BigInt.asUintN(64, x.e())); } };
  }
  var acc = 0n, buf = new DataView(new ArrayBuffer(8));
  function note(v) { acc = BigInt.asUintN(64, (acc ^ v) * 1099511628211n + 7n); }
  function bits(v) { if (v !== v) return 0n; buf.setFloat64(0, v); return buf.getBigUint64(0); }
  function start(t) { return lit(t); }

  // ---- the program
  var i, j, k, t, x;
  vars = [];
  for (i = 0; i < 6; i++) (function () { t = anyType(); x = start(t); var g = { t: t, c: 'g' + i, v: x.e(), get: function () { return g.v; }, set: function (v) { g.v = v; } }; globals.push(g); decl.push((rnd(2) ? 'static ' : '') + t.name + ' ' + g.c + ' = ' + x.c + ';'); })();
  for (i = 0; i < 3; i++) { t = i === 0 ? pick(INTS) : anyType(); var n = pick([4, 8, 16]), a = { t: t, n: n, name: 'a' + i, ptr: 'q' + i, data: [] }, init = []; for (j = 0; j < n; j++) { x = start(t); if (j < 3) { init.push(x.c); a.data.push(x.e()); } else a.data.push(zero(t)); } arrays.push(a); decl.push('static ' + t.name + ' a' + i + '[' + n + '] = { ' + init.join(', ') + ' }, *q' + i + ' = a' + i + ';'); }
  for (i = 0; i < 2; i++) {
    var st0 = { name: 's' + i, ptr: 'z' + i, n: 4, fields: [], data: [] }, nf = 2 + rnd(5);
    for (j = 0; j < nf; j++) { k = rnd(4); t = k === 0 ? pick([I.int, I.unsigned, I['unsigned char'], I.short, I['long long'], I['unsigned long long'], I.unsigned]) : anyType(); st0.fields.push({ name: 'f' + j, t: t, bits: k === 0 ? 1 + rnd(t.bits) : 0, n: k === 1 && rnd(2) ? 2 + rnd(3) : 0 }); }
    for (j = 0; j < 4; j++) { var o = {}; st0.fields.forEach(function (f) { o[f.name] = f.n ? new Array(f.n).fill(zero(f.t)) : zero(f.t); }); st0.data.push(o); }
    structs.push(st0);
    decl.push('static struct S' + i + ' { ' + st0.fields.map(function (f) { return f.t.name + ' ' + f.name + (f.bits ? ' : ' + f.bits : f.n ? '[' + f.n + ']' : '') + ';'; }).join(' ') + ' } s' + i + '[4], *z' + i + ' = s' + i + ';');
  }
  var text = [];
  function fun(i) {
    var f = { name: 'fn' + i, t: anyType(), params: [] }, np = rnd(4) ? rnd(5) : 6 + rnd(8), names = [];
    for (var j = 0; j < np; j++) { f.params.push(anyType()); names.push('v' + uid++); }
    vars = f.params.map(function (p, j) { return local(p, names[j]); });
    var hold = funs; if (i > 2) funs = hold.slice(0, 2);
    var b = block(2, 2 + rnd(3), f.t), last = given(ex(3), f.t); vars = []; funs = hold;
    var head = f.t.name + ' ' + f.name + '(' + (np ? f.params.map(function (p, j) { return p.name + ' ' + names[j]; }).join(', ') : 'void') + ')';
    text.push((rnd(2) ? 'static ' : '') + head + '\n' + b.c.slice(0, -1) + 'return ' + last.c + ';\n}');
    f.run = function (as) { if (--fuel < 0) return zero(f.t); var save = frame; frame = {}; as.forEach(function (v, j) { frame[names[j]] = v; }); var r = b.run(), v = r && r.ret !== undefined ? r.ret : last.e(); frame = save; return v; };
    funs.push(f);
  }
  for (i = 0; i < 4; i++) fun(i);
  var main = block(3, 7, null);
  fuel = 1e6; frame = {}; main.run();
  if (fuel < 1000) return program(seed + 1000003, opts);              // it would run for too long
  var seen = [];
  function show(t, c, v) { seen.push([c, t.name, String(v)]); note(t.float ? bits(v) : BigInt.asUintN(64, v)); out.push((t.float ? 'note(bits(' + c + '))' : 'note(' + c + ')') + ';'); }
  var mid = acc;
  globals.forEach(function (g) { show(g.t, g.c, g.v); });
  arrays.forEach(function (a) { a.data.forEach(function (v, j) { show(a.t, a.name + '[' + j + ']', v); }); });
  structs.forEach(function (v) { v.data.forEach(function (o, j) { v.fields.forEach(function (f) { if (f.n) o[f.name].forEach(function (x, q) { show(f.t, v.name + '[' + j + '].' + f.name + '[' + q + ']', x); }); else show(f.t, v.name + '[' + j + '].' + f.name, o[f.name]); }); }); });
  var c = '#include <stdio.h>\n#include <string.h>\nstatic unsigned long long acc;\nstatic void note(unsigned long long v) { acc = (acc ^ v) * 1099511628211ull + 7; }\n' +
    'static unsigned long long bits(double v) { unsigned long long r; if (v != v) return 0; memcpy(&r, &v, 8); return r; }\n' +
    'static double lim(double v, double lo, double hi) { return v != v ? 0 : v > hi ? hi : v < lo ? lo : v; }\n' +
    decl.join('\n') + '\n' + text.join('\n') + '\nint main(void)\n{\n' + main.c + '\nprintf("%016llx\\n", acc);\n' + out.join('\n') + '\nprintf("%016llx\\n", acc);\nreturn 0;\n}\n';
  return { c: c, out: mid.toString(16).padStart(16, '0') + '\n' + acc.toString(16).padStart(16, '0') + '\n', values: seen };
}
module.exports = { program: program };
if (require.main === module) { var p = program(+process.argv[2] || 1); console.log(p.c + '/* must print:\n' + p.out + '*/'); }
