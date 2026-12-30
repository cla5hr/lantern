'use strict';
// Random Tallow programs about values: structs and arrays that are copied, passed and returned, small integer types,
// slices of slices, text, defer, labels, generics, methods, function pointers, many variables at once. Each program is
// built twice from one description, as Tallow and as JavaScript, and both must print the same.
// Usage: node tests/lang/values.test.js [programs] [seed]     FUZZ_SAVE=1 keeps a program that differs in build/values.tlw and .js
var N = +process.argv[2] || 120, seed = +process.argv[3] || 1, s;
if (N > 60 && !process.env.FUZZ_CHILD) {
  var W = Math.min(+process.env.LANTERN_JOBS || 3, 6), per = Math.ceil(N / W), left = W, total = 0, failed = false;
  for (var q = 0; q < W; q++) require('child_process').execFile(process.execPath, [__filename, per, seed + q * per], { env: Object.assign({}, process.env, { FUZZ_CHILD: '1' }) }, function (err, out) {
    var m = /^ok (\d+)/m.exec(out); if (m) total += +m[1]; if (err) { failed = true; console.log((out || String(err)).slice(0, 900)); }
    if (--left === 0) { console.log('language values: ' + total + ' of ' + W * per + ' random programs agree with the reference' + (failed ? ' (FAILURES above)' : '')); process.exit(failed ? 1 : 0); }
  });
  return;
}
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
function rnd(n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var x = s ^ s >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 13; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
var INTS = { i8: 'i8', u8: 'u8', i16: 'i16', u16: 'u16', i32: 'i32', u32: 'u32' };
// Values in JavaScript: numbers (always in the range of their type), arrays for arrays, objects for structs, {a, o, n} for slices.
var LIB = `
const wrap = { i8: x => x << 24 >> 24, u8: x => x & 255, i16: x => x << 16 >> 16, u16: x => x & 65535, i32: x => x | 0, u32: x => x >>> 0, f64: x => x, f32: x => Math.fround(x), bool: x => x };
const copy = v => Array.isArray(v) ? v.map(copy) : v && typeof v === 'object' && !v.a ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;
const set = (to, from) => { from = copy(from); for (const k of Object.keys(from)) to[k] = from[k]; };
const S = (a, o, n) => ({ a, o, n }), of = a => S(a, 0, a.length), at = (z, i) => { if (i < 0 || i >= z.n) throw Error('range'); return z.o + i; };
const cut = (z, x, y) => { if (y < 0 || y > z.n || x < 0 || x > y) throw Error('range'); return S(z.a, z.o + x, y - x); };
const text = t => of(Array.from(Buffer.from(t))), same = (x, y) => { if (x.n !== y.n) return false; for (let i = 0; i < x.n; i++) if (x.a[x.o + i] !== y.a[y.o + i]) return false; return true; };
const show = z => Buffer.from(z.a.slice(z.o, z.o + z.n)).toString('latin1');
const sat = x => x !== x ? 0 : Math.max(-2147483648, Math.min(2147483647, Math.trunc(x))), usat = x => x !== x ? 0 : Math.max(0, Math.min(4294967295, Math.trunc(x)));
const out = []; let line = ''; const print = (...a) => { for (const x of a) line += typeof x === 'number' ? (Object.is(x, -0) ? '0' : String(x)) : String(x); }, println = (...a) => { print(...a); out.push(line); line = ''; };
`;
function gen() {
  var structs = [], fns = [], T = [], J = [], uid = 0, vars, loops, inLoop = 0, depthNow = 0, nest = 0, consts = [];
  function P(t, j) { return { t: t, j: j === undefined ? t : j }; }
  // ---- types: {k: 'int'|'f64'|'f32'|'bool'|'str'|'arr'|'struct'|'slice', n: name in Tallow}
  function int(n) { return { k: 'int', n: n }; }
  var F64 = { k: 'f64', n: 'f64' }, F32 = { k: 'f32', n: 'f32' }, BOOL = { k: 'bool', n: 'bool' }, STR = { k: 'str', n: 'str' }, I32 = int('i32'), U32 = int('u32');
  function scalar() { var k = rnd(12); return k < 7 ? int(pick(Object.keys(INTS))) : k < 9 ? F64 : k < 10 ? F32 : k < 11 ? BOOL : STR; }
  function arr(of, n) { return { k: 'arr', of: of, len: n, n: '[' + n + ']' + of.n }; }
  function aggregate(d) { return rnd(3) && structs.length ? pick(structs) : arr(d > 0 && rnd(3) === 0 ? aggregate(d - 1) : scalar(), pick([1, 2, 3, 4, 5, 7, 9, 17])); }
  function anyType() { return rnd(2) ? scalar() : aggregate(1); }
  function same(a, b) { return a.n === b.n; }
  function isNum(t) { return t.k === 'int' || t.k === 'f64' || t.k === 'f32'; }
  function wr(t, j) { return 'wrap.' + (t.k === 'int' ? t.n : t.k) + '(' + j + ')'; }
  // ---- places: every variable, and what lies inside. {t, j, type, mut}
  function places(want, mut) { // a random path from a variable to something of the type `want`
    if (!vars.length) return null;
    for (var tries = 0; tries < 12; tries++) {
      var v = pick(vars), x = { t: v.t, j: v.j, type: v.type, mut: v.mut, deep: false };
      for (var d = 0; d < 4; d++) {
        if (same(x.type, want) && (!mut || x.mut) && (rnd(3) || !(x.type.k === 'struct' || x.type.k === 'arr'))) return x;
        if (x.type.k === 'struct') { var f = pick(x.type.fields); x = { t: x.t + '.' + f.name, j: x.j + '.' + f.name, type: f.type, mut: x.agg === false ? false : true, deep: true }; }
        else if (x.type.k === 'arr') { var i = index(x.type.len); x = { t: x.t + '[' + i.t + ']', j: x.j + '[' + i.j + ']', type: x.type.of, mut: true, deep: true }; }
        else if (x.type.k === 'slice') { i = rnd(2) ? P(String(rnd(x.type.least)), null) : index(x.type.least); if (i.j === null) i.j = i.t; x = { t: x.t + '[' + i.t + ']', j: x.j + '.a[at(' + x.j + ', ' + i.j + ')]', type: x.type.of, mut: true, deep: true }; }
        else break;
      }
    }
    return null;
  }
  function index(n) { if (nest > 0 || rnd(3) === 0) return P(String(rnd(n))); nest++; var e = small(1); nest--; return n & (n - 1) ? P('((' + e.t + ' & 0xFFFF) % ' + n + ')', '((' + e.j + ' & 0xFFFF) % ' + n + ')') : P('(' + e.t + ' & ' + (n - 1) + ')', '(' + e.j + ' & ' + (n - 1) + ')'); }
  function small(d) { return ex(I32, d); }
  function lit(t) {
    if (t.k === 'f64' || t.k === 'f32') { var v = pick([0, 0.5, 1, -2.25, 3.75, 1024, -7, 0.125, 65537.5]); return P(v % 1 === 0 ? '(' + v + '.0)' : '(' + v + ')', '(' + v + ')'); }
    if (t.k === 'bool') return P(pick(['true', 'false']));
    if (t.k === 'str') { var w = pick(['', 'a', 'ab', 'lamp', 'moth', 'lampmoth', 'x\\n'.slice(0, 1), 'wick and tallow']); return P('"' + w + '"', 'text("' + w + '")'); }
    var n = pick([0, 1, 2, 3, 5, 100, 127, 128, 200, 255, 256, 32767, 32768, 65535, 2147483647, rnd(1000), -1, -128, -5]);
    if (t.n[0] === 'u' && n < 0) n = -n;
    n = { i8: n << 24 >> 24, u8: n & 255, i16: n << 16 >> 16, u16: n & 65535, i32: n | 0, u32: n >>> 0 }[t.n];
    return rnd(3) ? P('(' + n + ' as ' + t.n + ')', '(' + n + ')') : t.n === 'i32' ? P('(' + n + ')') : P('(' + n + ' as ' + t.n + ')', '(' + n + ')');
  }
  // the 32-bit type in which arithmetic on t happens
  function wide(t) { return t.n === 'u32' ? U32 : I32; }
  function ex(t, d) {
    var a, b, c, op, p, k = rnd(14);
    if (d <= 0 || k < 2 || nest > 0 && d > 1) { p = rnd(5) ? places(t, false) : null; if (p) return p; if (t.k === 'struct' || t.k === 'arr') return make(t, 0); c = consts.filter(function (x) { return same(x.type, t); }); return c.length && rnd(2) ? pick(c) : lit(t); }
    if (k === 2) { a = ex(BOOL, d - 1); b = ex(t, d - 1); c = ex(t, d - 1); if (t.k === 'struct' || t.k === 'arr') return b; return P('(' + a.t + ' ? ' + b.t + ' : ' + c.t + ')', '(' + a.j + ' ? ' + b.j + ' : ' + c.j + ')'); }
    if (k === 3 && !inLoop && depthNow === 0) { var f = fns.filter(function (g) { return same(g.ret, t); }); if (f.length) { f = pick(f); return call(f, d - 1); } }
    if (t.k === 'struct' || t.k === 'arr') { p = rnd(3) ? places(t, false) : null; return p || make(t, d - 1); }
    if (t.k === 'str') {
      p = places(STR, false) || lit(STR);
      if (rnd(2)) return p;
      return P('cut_(' + p.t + ', ' + (a = small(d - 1)).t + ')', 'cut_(' + p.j + ', ' + a.j + ')');
    }
    if (t.k === 'bool') {
      if (k < 9) { var o = pick([I32, U32, F64, int('u8'), int('i8'), int('i16'), int('u16')]); op = pick(['==', '!=', '<', '<=', '>', '>=']); a = ex(o, d - 1); b = ex(o, d - 1); return P('(' + a.t + ' ' + op + ' ' + b.t + ')', '(' + a.j + ' ' + op.replace(/^(==|!=)$/, '$1=') + ' ' + b.j + ')'); }
      if (k < 11 && vars.length) { a = ex(STR, d - 1); b = ex(STR, d - 1); op = rnd(2); return P('(' + a.t + (op ? ' == ' : ' != ') + b.t + ')', '(' + (op ? '' : '!') + 'same(' + a.j + ', ' + b.j + '))'); }
      op = pick(vars.length ? ['&&', '||', '&', '|', '^'] : ['&&', '||']); a = ex(BOOL, d - 1); b = ex(BOOL, d - 1); return P('(' + a.t + ' ' + op + ' ' + b.t + ')', op.length > 1 ? '(' + a.j + ' ' + op + ' ' + b.j + ')' : '!!(' + a.j + ' ' + op + ' ' + b.j + ')');
    }
    if (t.k === 'f64' || t.k === 'f32') {
      if (k < 6) { o = pick([I32, U32, int('u8'), int('i16')]); a = ex(o, d - 1); return P('(' + a.t + ' as ' + t.n + ')', wr(t, a.j)); }
      a = ex(pick([F64, F32]), d - 1); b = ex(pick([F64, F32]), d - 1);
      if (k === 6 && vars.length) { op = pick(['min', 'max']); a = P(op + '(' + a.t + ', ' + b.t + ')', 'Math.' + op + '(' + a.j + ', ' + b.j + ')'); }
      else if (k === 7 && vars.length) { op = pick(['floor', 'ceil', 'trunc', 'abs']); a = P(op + '(' + a.t + ')', 'Math.' + op + '(' + a.j + ')'); }
      else { op = pick(['+', '-', '*']); a = P('(' + a.t + ' ' + op + ' ' + b.t + ')', '(' + a.j + ' ' + op + ' ' + b.j + ')'); }
      return t.k === 'f32' ? P('(' + a.t + ' as f32)', wr(t, a.j)) : a;
    }
    // integers: arithmetic on small types is done in 32 bits and cut when it is stored
    var w = wide(t), r;
    if (k === 4) { a = ex(int(pick(Object.keys(INTS))), d - 1); return P('(' + a.t + ' as ' + t.n + ')', wr(t, a.j)); }
    if (k === 5) { a = ex(F64, d - 1); return P('(' + a.t + ' as ' + t.n + ')', wr(t, (t.n === 'u32' ? 'usat(' : 'sat(') + a.j + ')')); }
    if (k === 6) { a = ex(t, d - 1); op = pick(['-', '~']); r = P('(' + op + a.t + ')', '(' + op + a.j + ')'); }
    else {
      var small_ = Object.keys(INTS).filter(function (n) { return n !== 'u32'; });
      a = ex(w === U32 ? pick([U32, int('u8'), int('u16')]) : int(pick(small_)), d - 1); b = ex(w === U32 ? U32 : int(pick(small_)), d - 1); op = pick(['+', '-', '*', '&', '|', '^', '<<', '>>', '/', '%']);
      if (w === U32 && (op === '<<' || op === '>>')) a = ex(U32, d - 1);
      if (op === '*') r = P('(' + a.t + ' * ' + b.t + ')', 'Math.imul(' + a.j + ', ' + b.j + ')');
      else if (op === '/' || op === '%') { if (rnd(2)) { c = pick([1, 2, 3, 8, 10, 64, 1000]); b = P(w === U32 ? '(' + c + ' as u32)' : String(c), String(c)); } else b = P('(' + b.t + ' | 1)', '((' + b.j + ' | 1)' + (w === U32 ? ' >>> 0)' : ')')); if (w === U32) a = P('(' + a.t + ' as u32)', '(' + a.j + ' >>> 0)'); r = P('(' + a.t + ' ' + op + ' ' + b.t + ')', '(' + a.j + ' ' + op + ' ' + b.j + ')'); if (op === '/') r.j = 'Math.trunc' + r.j; }
      else if (op === '<<' || op === '>>') { b = rnd(2) ? P(String(rnd(32))) : P('(' + (c = small(d - 1)).t + ' & 31)', '(' + c.j + ' & 31)'); r = P('(' + a.t + ' ' + op + ' ' + b.t + ')', '(' + a.j + ' ' + (op === '>>' && w === U32 ? '>>>' : op) + ' ' + b.j + ')'); }
      else r = P('(' + a.t + ' ' + op + ' ' + b.t + ')', '(' + a.j + ' ' + op + ' ' + b.j + ')');
    }
    return same(t, w) ? P(r.t, wr(w, r.j)) : P('(' + r.t + ' as ' + t.n + ')', wr(t, r.j));
  }
  function make(t, d) { // a new struct or array
    if (t.k === 'arr') {
      if (rnd(3) === 0 && t.of.k === 'int') { var v = ex(t.of, 1); return P('[' + v.t + '; ' + t.len + ']', 'Array(' + t.len + ').fill(' + v.j + ')'); }
      var xs = []; for (var i = 0; i < t.len; i++) xs.push(part(t.of, d));
      return P('[' + xs.map(function (x) { return x.t; }).join(', ') + ']', '[' + xs.map(function (x) { return x.j; }).join(', ') + ']');
    }
    var fs = t.fields.map(function (f) { return rnd(5) ? [f, part(f.type, d)] : [f, null]; });
    return P('(' + t.n + ' { ' + fs.filter(function (f) { return f[1]; }).map(function (f) { return f[0].name + ': ' + f[1].t; }).join(', ') + ' })', '({ ' + fs.map(function (f) { return f[0].name + ': ' + (f[1] ? f[1].j : zero(f[0].type)); }).join(', ') + ' })');
  }
  function part(t, d) { var x = ex(t, d); return t.k === 'struct' || t.k === 'arr' ? P(x.t, 'copy(' + x.j + ')') : x; }
  function zero(t) { return t.k === 'arr' ? '[' + Array(t.len).fill(zero(t.of)).join(', ') + ']' : t.k === 'struct' ? '({ ' + t.fields.map(function (f) { return f.name + ': ' + zero(f.type); }).join(', ') + ' })' : t.k === 'str' ? 'text("")' : t.k === 'bool' ? 'false' : '0'; }
  function call(f, d) {
    depthNow++; var as = f.params.map(function (p) { return part(p, Math.min(d, 1)); }); depthNow--;
    return P(f.name + '(' + as.map(function (x) { return x.t; }).join(', ') + ')', f.name + '(' + as.map(function (x) { return x.j; }).join(', ') + ')');
  }
  // prints everything inside a value
  function dump(t, tx, jx) {
    if (t.k === 'arr') { var i = 'k' + uid++; var b = dump(t.of, tx + '[' + i + ']', jx + '[' + i + ']'); return P('for ' + i + ' in 0..' + t.len + ' { ' + b.t + ' }', 'for (let ' + i + ' = 0; ' + i + ' < ' + t.len + '; ' + i + '++) { ' + b.j + ' }'); }
    if (t.k === 'struct') { var bs = t.fields.map(function (f) { return dump(f.type, tx + '.' + f.name, jx + '.' + f.name); }); return P(bs.map(function (x) { return x.t; }).join(' '), bs.map(function (x) { return x.j; }).join(' ')); }
    if (t.k === 'slice') return P('println(' + tx + '.len);', 'println(' + jx + '.n);');
    return P('println(' + tx + ');', t.k === 'str' ? 'println(show(' + jx + '));' : 'println(' + jx + ');');
  }
  function cat(a) { // the statements of one block; what comes after a `defer` stands in try { ... } finally in JavaScript
    var t = [], j = [], late = [];
    a.forEach(function (x) { t.push(x.t); j.push(x.j); if (x.late) { j.push('try {'); late.push(x.late); } });
    while (late.length) j.push('} finally { println("end ", ' + late.pop() + '); }');
    return P(t.join('\n'), j.join('\n'));
  }
  function scoped(f) { var save = vars; var r = f(); vars = save; return r; }
  function block(d) { return scoped(function () { var n = 1 + rnd(4), o = []; for (var i = 0; i < n; i++) o.push(st(d)); return cat(o); }); }
  function declare(t, e, how) {
    var name = 'v' + uid++; vars = vars.concat([{ t: name, j: name, type: t, mut: how !== 'let' }]);
    var agg = t.k === 'arr' || t.k === 'struct';
    return P((how || 'var') + ' ' + name + (e && rnd(2) && t.k !== 'f32' && !(t.k === 'arr') && !(t.k === 'int') ? '' : ': ' + t.n) + (e ? ' = ' + e.t : '') + ';', 'let ' + name + ' = ' + (e ? agg ? 'copy(' + e.j + ')' : e.j : zero(t)) + ';');
  }
  function st(d) {
    var k = rnd(17), t, a, b, e, p, name, r;
    if (k < 3) { t = anyType(); return declare(t, rnd(5) ? ex(t, 2) : null, 'var'); }
    if (k < 7) { // assignment
      t = rnd(3) ? scalar() : aggregate(1); p = places(t, true); if (!p) return declare(t, ex(t, 2), 'var');
      if (t.k === 'struct' || t.k === 'arr') { e = ex(t, 2); return P(p.t + ' = ' + e.t + ';', 'set(' + p.j + ', ' + e.j + ');'); }
      if (t.k === 'int' && rnd(2)) { var op = pick(['+', '-', '*', '&', '|', '^', '<<', '>>']); if (op === '<<' || op === '>>') { b = String(rnd(32)); return P(p.t + ' ' + op + '= ' + b + ';', p.j + ' = ' + wr(t, p.j + ' ' + (op === '>>' && t.n === 'u32' ? '>>>' : op) + ' ' + b) + ';'); } e = ex(t.n === 'u32' ? U32 : I32, 2); return P(p.t + ' ' + op + '= ' + e.t + ';', p.j + ' = ' + wr(t, op === '*' ? 'Math.imul(' + p.j + ', ' + e.j + ')' : p.j + ' ' + op + ' ' + e.j) + ';'); }
      e = ex(t, 3); return P(p.t + ' = ' + e.t + ';', p.j + ' = ' + e.j + ';');
    }
    if (k === 7) { // a slice of an array or of another slice, and what is written through it
      var from = vars.filter(function (v) { return v.type.k === 'slice' && v.type.least > 1 || v.type.k === 'arr' && v.type.len > 1 && v.type.of.k !== 'arr'; });
      if (!from.length) return st(d);
      var v = pick(from), len = v.type.k === 'arr' ? v.type.len : v.type.least, x = rnd(len), y = x + 1 + rnd(len - x); name = 's' + uid++;
      var src = v.type.k === 'arr' ? 'of(' + v.j + ')' : v.j; r = rnd(4);
      t = { k: 'slice', of: v.type.of, least: r === 0 && v.type.k === 'arr' ? len : y - x, n: '[]' + v.type.of.n };
      vars = vars.concat([{ t: name, j: name, type: t, mut: false }]);
      if (r === 0 && v.type.k === 'arr') return P('let ' + name + ': ' + t.n + ' = ' + v.t + ';', 'const ' + name + ' = ' + src + ';');
      return P('let ' + name + ' = ' + v.t + '[' + (x ? x : '') + '..' + y + '];', 'const ' + name + ' = cut(' + src + ', ' + x + ', ' + y + ');');
    }
    if (k === 8) { // loops over values and over places
      from = vars.filter(function (v) { return v.type.k === 'arr' || v.type.k === 'slice'; }); if (!from.length || inLoop > 1) return st(d); v = pick(from); name = 'x' + uid++; var ix = 'i' + uid++, ref = rnd(2) && (v.type.of.k === 'struct' || v.type.of.k === 'int');
      var of = v.type.of, el = v.type.k === 'arr' ? v.j + '[' + ix + ']' : v.j + '.a[' + v.j + '.o + ' + ix + ']', nn = v.type.k === 'arr' ? v.type.len : v.j + '.n';
      return scoped(function () {
        vars = vars.concat([{ t: ref ? '(*' + name + ')' : name, j: ref ? el : name, type: of, mut: !!ref }, { t: ix, j: ix, type: I32, mut: false }]);
        inLoop++; var b = block(d - 1); inLoop--;
        return P('for ' + ix + ', ' + (ref ? '&' : '') + name + ' in ' + v.t + ' {\n' + b.t + '\n}', 'for (let ' + ix + ' = 0; ' + ix + ' < ' + nn + '; ' + ix + '++) {\n' + (ref ? '' : 'let ' + name + ' = copy(' + el + ');\n') + b.j + '\n}');
      });
    }
    if (k === 9 && d > 0) { // match on a text or an integer, with ranges
      if (rnd(2)) { e = ex(STR, 2); var words = ['', 'a', 'ab', 'lamp', 'moth', 'lampmoth'].filter(function () { return rnd(3); }), tt = [], jj = []; words.forEach(function (w) { var b = block(d - 1); tt.push('"' + w + '" => {\n' + b.t + '\n}'); jj.push('if (show(m) === "' + w + '") {\n' + b.j + '\n} else '); }); b = block(d - 1); return P('match ' + e.t + ' {\n' + tt.join('\n') + '\nelse => {\n' + b.t + '\n}\n}', '{ const m = ' + e.j + ';\n' + jj.join('') + '{\n' + b.j + '\n} }'); }
      t = int(pick(['i32', 'u8', 'i8', 'u32'])); e = ex(t, 2); tt = []; jj = []; var lo = t.n[0] === 'u' ? 0 : -130;
      for (var i = 2 + rnd(5); i > 0; i--) { var hi = lo + pick([0, 0, 1, 3, 40, 100]); b = block(d - 1); tt.push((hi > lo ? lo + '..=' + hi : lo) + ' => {\n' + b.t + '\n}'); jj.push('if (m >= ' + lo + ' && m <= ' + hi + ') {\n' + b.j + '\n} else '); lo = hi + 1 + rnd(30); }
      b = block(d - 1); return P('match ' + e.t + ' {\n' + tt.join('\n') + '\nelse => {\n' + b.t + '\n}\n}', '{ const m = ' + e.j + ';\n' + jj.join('') + '{\n' + b.j + '\n} }');
    }
    if (k === 10 && d > 0 && inLoop < 2) { // labelled loops
      name = 'l' + uid++; ix = 'i' + uid++; var n = 1 + rnd(6);
      return scoped(function () {
        vars = vars.concat([{ t: ix, j: ix, type: I32, mut: false }]); loops.push(name); inLoop++; var b = block(d - 1); inLoop--; loops.pop(); r = rnd(3);
        if (r === 0) return P(name + ': for ' + ix + ' in 0..' + n + ' {\n' + b.t + '\n}', name + ': for (let ' + ix + ' = 0; ' + ix + ' < ' + n + '; ' + ix + '++) {\n' + b.j + '\n}');
        if (r === 1) return P(name + ': for var ' + ix + ' = ' + n + '; ' + ix + ' > 0; ' + ix + ' -= 2 {\n' + b.t + '\n}', name + ': for (let ' + ix + ' = ' + n + '; ' + ix + ' > 0; ' + ix + ' -= 2) {\n' + b.j + '\n}');
        return P('{ var ' + ix + ' = 0; ' + name + ': while ' + ix + ' < ' + n + ' { ' + ix + '++;\n' + b.t + '\n} }', '{ let ' + ix + ' = 0; ' + name + ': while (' + ix + ' < ' + n + ') { ' + ix + '++;\n' + b.j + '\n} }');
      });
    }
    if (k === 11 && loops.length) { e = ex(BOOL, 2); r = pick(['break ', 'continue ']) + pick(loops) + ';'; return P('if ' + e.t + ' { ' + r + ' }', 'if (' + e.j + ') ' + r); }
    if (k === 12) { // defer: call and arguments at the end of the block
      e = ex(I32, 1); return { t: 'defer println("end ", ' + e.t + ');', j: '', late: e.j };
    }
    if (k === 13) { t = anyType(); e = ex(t, 1); if (t.k === 'struct' || t.k === 'arr') { p = places(t, false); if (!p) return declare(t, e, 'let'); return dump(t, p.t, p.j); } return P('println(' + e.t + ');', t.k === 'str' ? 'println(show(' + e.j + '));' : 'println(' + e.j + ');'); }
    if (d <= 0) { e = small(2); return P('acc = (acc ^ ' + e.t + ') * 16777619;', 'acc = Math.imul(acc ^ ' + e.j + ', 16777619);'); }
    e = ex(BOOL, 2); a = block(d - 1); if (rnd(2)) return P('if ' + e.t + ' {\n' + a.t + '\n}', 'if (' + e.j + ') {\n' + a.j + '\n}'); b = block(d - 1); return P('if ' + e.t + ' {\n' + a.t + '\n} else {\n' + b.t + '\n}', 'if (' + e.j + ') {\n' + a.j + '\n} else {\n' + b.j + '\n}');
  }
  // structs, constants, globals
  var i, k;
  for (i = 0; i < 2 + rnd(4); i++) { var fs = [], nf = 1 + rnd(6); for (k = 0; k < nf; k++) fs.push({ name: 'f' + k, type: rnd(4) ? scalar() : aggregate(1) }); var sd = { k: 'struct', n: 'S' + i, fields: fs }; structs.push(sd); T.push('struct S' + i + ' { ' + fs.map(function (f) { return f.name + ': ' + f.type.n; }).join(', ') + ' }'); }
  vars = [];
  for (i = 0; i < 4; i++) { var ct = int(pick(Object.keys(INTS))), ce = ex(ct, 3); consts.push({ t: 'C' + i, j: 'C' + i, type: ct }); T.push('const C' + i + ': ' + ct.n + ' = ' + ce.t + ';'); J.push('const C' + i + ' = ' + ce.j + ';'); }
  var globals = [{ t: 'acc', j: 'acc', type: I32, mut: false }];
  for (i = 0; i < 6; i++) { var gt = anyType(); globals.push({ t: 'g' + i, j: 'g' + i, type: gt, mut: true }); T.push('var g' + i + ': ' + gt.n + ';'); J.push('let g' + i + ' = ' + zero(gt) + ';'); }
  function body(ret, params) {
    vars = globals.concat(params); loops = []; inLoop = 0;
    var o = []; for (var i = 0; i < 6; i++) o.push(st(2));
    var r = ret ? part(ret, 2) : null; if (ret) o.push(P('return ' + r.t + ';', 'return ' + r.j + ';'));
    return cat(o);
  }
  for (i = 0; i < 4; i++) {
    var ps = [], np = pick([0, 1, 2, 3, 4, 9]), ret = anyType(); for (k = 0; k < np; k++) ps.push(anyType());
    var b = body(ret, ps.map(function (t, k) { return { t: 'p' + k, j: 'p' + k, type: t, mut: true }; }));
    T.push('fn fn' + i + '(' + ps.map(function (t, k) { return 'p' + k + ': ' + t.n; }).join(', ') + ') -> ' + ret.n + ' {\n' + b.t + '\n}'); J.push('function fn' + i + '(' + ps.map(function (t, k) { return 'p' + k; }).join(', ') + ') {\n' + b.j + '\n}');
    fns.push({ name: 'fn' + i, params: ps, ret: ret });
  }
  var many = []; vars = globals.slice(); loops = []; for (i = 0; i < 24; i++) { var mt = pick([I32, U32, F64, int('u8')]); many.push(declare(mt, ex(mt, 2), 'var')); }   // more than there are registers
  var keep = vars, main = many; for (i = 0; i < 12; i++) main.push(st(3));
  globals.concat(keep.slice(globals.length)).forEach(function (v) { main.push(dump(v.type, v.t, v.j)); });
  main = cat(main);
  return {
    t: 'import "lib/std.tlw";\nvar acc: i32;\nfn cut_(s: str, n: i32) -> str { let k = (n & 7) % (s.len + 1); return n & 8 ? s[k..] : s[..k]; }\n' + T.join('\n') + '\nfn main(args: []str) -> i32 {\n' + main.t + '\nreturn 0;\n}\n',
    j: LIB + 'let acc = 0; const cut_ = (z, n) => { const k = (n & 7) % (z.n + 1); return n & 8 ? cut(z, k, z.n) : cut(z, 0, k); };\n' + J.join('\n') + '\n(function () {\n' + main.j + '\n})();\nreturn out;'
  };
}
var good = 0;
for (var n = 0; n < N; n++) {
  s = Math.imul(seed + n, 2654435761) >>> 0; var p = gen(), want, got, r = null;
  function save() { if (process.env.FUZZ_SAVE) { require('fs').writeFileSync('build/values.tlw', p.t); require('fs').writeFileSync('build/values.js', p.j); } }
  try { want = new Function('Buffer', p.j)(Buffer).join('\n'); } catch (e) { console.log('the reference of program ' + (seed + n) + ' fails: ' + e.message); save(); process.exit(1); }
  var modes = [[{}, {}], [{ noinline: true }, n % 3 === 0 ? { check: true } : {}]];
  if (n % 2 === 0) modes.push([{ look: true }, n % 4 === 0 ? { check: true } : {}]);
  for (var m = 0; m < modes.length; m++) {
    try { r = U.run(C.compile('z.tlw', Object.assign({ cache: true, extra: { 'z.tlw': p.t } }, modes[m][0])), Object.assign({ limit: 30000, ram: 32 << 20 }, modes[m][1])); got = r.out.replace(/\n$/, ''); if (r.error) got += '\n' + r.error + '\n' + r.trace.join('\n'); } catch (e) { got = e.message || e.stack; }
    if (got !== want) {
      var a = want.split('\n'), b = got.split('\n'), i = 0; while (a[i] === b[i]) i++;
      console.log('MISMATCH program ' + (seed + n) + ' mode ' + m + ' line ' + (i + 1) + ': want ' + a[i] + ', got ' + b.slice(i, i + 4).join(' / ')); save();
      console.log('ok ' + good); process.exit(1);
    }
  }
  good++;
}
console.log('ok ' + good);
