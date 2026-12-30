'use strict';
// Random valid modules for tests/js/wasm.test.js. A module is a tree of typed expressions, so that it is always valid; sums of floats have their NaN
// made the usual one at once, because the standard leaves open which one comes out. make(seed) → { bytes, calls: [[export, [arguments]]…] }.
var A = require('./wasm_text.js'), OPS = A.OPS, T = A.T, u = A.u, s = A.s;
function rng(seed) { var a = seed >>> 0; return function (n) { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }; }
var NUM = ['i32', 'i64', 'f32', 'f64'], INTS = [0, 1, -1, 2, 7, 8, 31, 32, 33, 63, 64, 127, 128, 255, 256, 32767, 32768, 65535, 65536, 0x7FFFFFFF, -0x80000000, 0x12345678, -559038737, 1000003];
var LONGS = [0n, 1n, -1n, 2n, 10n, 31n, 32n, 33n, 63n, 64n, 0xFFFFFFFFn, 0x100000000n, 0x80000000n, -0x80000000n, 0x7FFFFFFFFFFFFFFFn, -0x8000000000000000n, 0x123456789ABCDEFn, -987654321987654321n, 1000000007n, 0x8000000000000001n - 0x10000000000000000n, 0x20000000000001n, 0x4000008000000001n];
var FLOATS = [0, -0, 1, -1, 0.5, 1.5, 2.5, -2.5, 0.1, 3.99, 1e10, -1e10, 2147483647, 2147483648, -2147483648, -2147483649, 4294967295, 4294967296, 9223372036854775807, -9223372036854775808, 18446744073709551615, 1e-40, 5e-324, 1.7976931348623157e308, 3.4028234663852886e38, Infinity, -Infinity, NaN, 16777217, 0.49999999999999994];
var UN = { i32: ['i32.clz', 'i32.ctz', 'i32.popcnt', 'i32.extend8_s', 'i32.extend16_s'], i64: ['i64.clz', 'i64.ctz', 'i64.popcnt', 'i64.extend8_s', 'i64.extend16_s', 'i64.extend32_s'] };
var BIN = {}, FUN = {}, FBIN = {}, REL = {};
['i32', 'i64'].forEach(function (t) { BIN[t] = 'add sub mul div_s div_u rem_s rem_u and or xor shl shr_s shr_u rotl rotr add sub and shl shr_u add mul'.split(' ').map(function (o) { return t + '.' + o; }); REL[t] = 'eq ne lt_s lt_u gt_s gt_u le_s le_u ge_s ge_u'.split(' ').map(function (o) { return t + '.' + o; }); });
['f32', 'f64'].forEach(function (t) { FBIN[t] = 'add sub mul div min max'.split(' ').map(function (o) { return t + '.' + o; }); FUN[t] = 'ceil floor trunc nearest sqrt'.split(' ').map(function (o) { return t + '.' + o; }); REL[t] = 'eq ne lt gt le ge'.split(' ').map(function (o) { return t + '.' + o; }); });
var CONV = { i32: [['i32.wrap_i64', 'i64'], ['i32.trunc_f32_s', 'f32'], ['i32.trunc_f32_u', 'f32'], ['i32.trunc_f64_s', 'f64'], ['i32.trunc_f64_u', 'f64'], ['i32.reinterpret_f32', 'f32'], ['i32.trunc_sat_f32_s', 'f32'], ['i32.trunc_sat_f32_u', 'f32'], ['i32.trunc_sat_f64_s', 'f64'], ['i32.trunc_sat_f64_u', 'f64'], ['i64.eqz', 'i64'], ['i32.eqz', 'i32']],
  i64: [['i64.extend_i32_s', 'i32'], ['i64.extend_i32_u', 'i32'], ['i64.extend_i32_u', 'i32'], ['i64.trunc_f32_s', 'f32'], ['i64.trunc_f32_u', 'f32'], ['i64.trunc_f64_s', 'f64'], ['i64.trunc_f64_u', 'f64'], ['i64.reinterpret_f64', 'f64'], ['i64.trunc_sat_f32_s', 'f32'], ['i64.trunc_sat_f32_u', 'f32'], ['i64.trunc_sat_f64_s', 'f64'], ['i64.trunc_sat_f64_u', 'f64']],
  f32: [['f32.convert_i32_s', 'i32'], ['f32.convert_i32_u', 'i32'], ['f32.convert_i64_s', 'i64'], ['f32.convert_i64_u', 'i64'], ['f32.demote_f64', 'f64', 1], ['f32.reinterpret_i32', 'i32']],
  f64: [['f64.convert_i32_s', 'i32'], ['f64.convert_i32_u', 'i32'], ['f64.convert_i64_s', 'i64'], ['f64.convert_i64_u', 'i64'], ['f64.promote_f32', 'f32', 1], ['f64.reinterpret_i64', 'i64']] };
var LOAD = { i32: ['i32.load', 'i32.load', 'i32.load8_s', 'i32.load8_u', 'i32.load16_s', 'i32.load16_u'], i64: ['i64.load', 'i64.load', 'i64.load8_s', 'i64.load8_u', 'i64.load16_s', 'i64.load16_u', 'i64.load32_s', 'i64.load32_u'], f32: ['f32.load'], f64: ['f64.load'] };
var STORE = { i32: ['i32.store', 'i32.store', 'i32.store8', 'i32.store16'], i64: ['i64.store', 'i64.store', 'i64.store8', 'i64.store16', 'i64.store32'], f32: ['f32.store'], f64: ['f64.store'] };

exports.make = function (seed, size) {
  var r = rng(seed * 7919 + 13), types = [], funcs = [], globals = [], nimp = 4, traps = r(3) === 0;
  function pick(a) { return a[r(a.length)]; }
  function sig(p, q) { var k = p.join() + '>' + q.join(), i = types.findIndex(function (t) { return t.k === k; }); if (i < 0) { i = types.length; types.push({ k: k, p: p, r: q }); } return i; }
  function anyTypes(n) { var l = []; for (var i = 0; i < n; i++) l.push(r(5) ? pick(NUM) : 'i32'); return l; }
  var imports = [[['i32', 'f64'], ['f64']], [['i64'], ['i64']], [['f32', 'i32', 'i64', 'f64', 'i32', 'i64', 'i32', 'i64', 'f32'], ['i32']], [['i32'], []]];
  imports.forEach(function (x) { funcs.push({ sig: sig(x[0], x[1]) }); });
  NUM.forEach(function (t) { globals.push({ t: t, m: 1 }); globals.push({ t: t, m: 0 }); }); globals.push({ t: 'i32', m: 1 });
  var nf = 4 + r(4), bodies = [];
  for (var i = 0; i < nf; i++) funcs.push({ sig: sig(anyTypes(r(12) === 0 ? 14 : r(6)), r(6) === 0 ? anyTypes(2 + r(3)) : r(5) ? [pick(NUM)] : []) });
  function constant(t) {
    if (t === 'i32') return [0x41].concat(s(r(3) ? pick(INTS) : r(2) ? r(64) : r(0x7FFFFFFF) - r(0x7FFFFFFF)));
    if (t === 'i64') return [0x42].concat(s(r(3) ? pick(LONGS) : BigInt.asIntN(64, BigInt(r(0x7FFFFFFF)) * BigInt(r(0x7FFFFFFF)) * 4n + BigInt(r(8)))));
    var x = r(4) ? pick(FLOATS) : (r(2000) - 1000) / 8;
    return t === 'f32' ? [0x43].concat(A.f32(x)) : [0x44].concat(A.f64(x));
  }
  function body(me) {
    var ty = types[funcs[me].sig], locals = ty.p.slice(), fuel = size || 60, labels = [], rounds = [];
    var extra = anyTypes(3 + r(6)); locals = locals.concat(extra);
    var base = locals.length; NUM.forEach(function (t) { locals.push(t); });       // one of each type for the NaNs
    function local(t) { var l = []; locals.forEach(function (x, i) { if (x === t && i < base) l.push(i); }); return l.length ? pick(l) : -1; }
    function fix(t, code) { if (t[0] !== 'f') return code; var x = base + NUM.indexOf(t); return code.concat([0x22], u(x), constantNaN(t), [0x20], u(x), [0x20], u(x), OPS[t + '.eq'], [0x1B]); }
    function constantNaN(t) { return t === 'f32' ? [0x43].concat(A.f32(NaN)) : [0x44].concat(A.f64(NaN)); }
    function address(n) { // an expression for a place in memory; now and then one outside
      var a = r(4) && local('i32') >= 0 ? [0x20].concat(u(local('i32'))) : expr('i32', 2);
      if (!(traps && r(25) === 0)) a = a.concat([0x41], s(r(3) ? 0xFFF : 0xFFF8), OPS['i32.and']);
      return a;
    }
    function memarg(n) { return u(r(n + 1)).concat(u(r(3) ? r(16) : traps && r(12) === 0 ? pick([65530, 65536, 0x7FFFFFFF, 0xFFFFFFFF]) : r(5) ? r(200) : 8180 + r(30))); }
    function width(o) { return /8/.test(o.split('.')[1]) ? 0 : /16/.test(o.split('.')[1]) ? 1 : /32/.test(o.split('.')[1]) || /32/.test(o.split('.')[0]) ? 2 : 3; }
    function call(k) { var c = types[funcs[k].sig], o = []; c.p.forEach(function (t) { o = o.concat(expr(t, 2)); }); return o.concat([0x10], u(k)); }
    function expr(t, d) { // code that leaves one value of type t
      fuel--;
      var k = d <= 0 || fuel < 0 ? r(3) : r(26), x, o;
      switch (k) {
        case 0: return constant(t);
        case 1: case 2: case 3: case 4: x = local(t); return x < 0 ? constant(t) : [0x20].concat(u(x));
        case 5: x = globals.map(function (g, i) { return i; }).filter(function (i) { return globals[i].t === t; }); return [0x23].concat(u(pick(x)));
        case 6: case 7: case 8: case 9: case 10:
          if (t[0] === 'f') return fix(t, expr(t, d - 1).concat(expr(t, d - 1), OPS[pick(FBIN[t])]));
          o = pick(BIN[t]);
          if (/div|rem/.test(o) && !(traps && r(6) === 0)) return expr(t, d - 1).concat(expr(t, d - 1), t === 'i32' ? [0x41].concat(s(0x7FFF)) : [0x42].concat(s(r(2) ? 0x7FFFFFFFFn : 0xFFFn)), OPS[t + '.and'], t === 'i32' ? [0x41, 1] : [0x42, 1], OPS[t + '.or'], OPS[o]);
          return expr(t, d - 1).concat(r(3) ? expr(t, d - 1) : constant(t), OPS[o]);
        case 11: if (t[0] === 'f') return r(3) ? fix(t, expr(t, d - 1).concat(OPS[pick(FUN[t])])) : r(2) ? expr(t, d - 1).concat(OPS[t + pick(['.abs', '.neg'])]) : expr(t, d - 1).concat(expr(t, d - 1), OPS[t + '.copysign']); return expr(t, d - 1).concat(OPS[pick(UN[t])]);
        case 12: case 13: if (t === 'i32') { x = pick(NUM); return expr(x, d - 1).concat(expr(x, d - 1), OPS[pick(REL[x])]); } /* falls through */
        case 14: case 15:
          x = pick(CONV[t]); o = OPS[x[0]]; o = o[0] === 0xFC ? [0xFC].concat(u(o[1])) : o;
          if (/trunc_f/.test(x[0]) && !(traps && r(4) === 0)) { // into the range first
            return fix(x[1], expr(x[1], d - 1).concat(x[1] === 'f32' ? [0x43].concat(A.f32(0)) : [0x44].concat(A.f64(0)), OPS[x[1] + '.max'], x[1] === 'f32' ? [0x43].concat(A.f32(1e9)) : [0x44].concat(A.f64(1e9)), OPS[x[1] + '.min'])).concat(x[1] === 'f32' ? [0x43].concat(A.f32(0)) : [0x44].concat(A.f64(0)), OPS[x[1] + '.copysign'], r(2) ? [] : OPS[x[1] + '.abs'], [0x22], u(base + NUM.indexOf(x[1])), x[1] === 'f32' ? [0x43].concat(A.f32(3)) : [0x44].concat(A.f64(3)), [0x20], u(base + NUM.indexOf(x[1])), [0x20], u(base + NUM.indexOf(x[1])), OPS[x[1] + '.eq'], [0x1B], o);
          }
          o = expr(x[1], d - 1).concat(o); return x[2] ? fix(t, o) : o;
        case 16: case 17: case 18: o = pick(LOAD[t]); return address().concat(OPS[o], memarg(width(o)));
        case 19: return expr(t, d - 1).concat(expr(t, d - 1), expr('i32', d - 1), r(4) ? [0x1B] : [0x1C, 1, T[t]]);
        case 20: x = local(t); return x < 0 ? constant(t) : expr(t, d - 1).concat([0x22], u(x));
        case 21: { // if with a value
          x = expr('i32', d - 1); labels.push([t]); o = x.concat([0x04, T[t]], stmts(1, d - 1), expr(t, d - 1), [0x05], stmts(1, d - 1), expr(t, d - 1), [0x0B]); labels.pop(); return o;
        }
        case 22: { // block with a value and jumps to its end
          labels.push([t]); o = [0x02, T[t]].concat(stmts(1, d - 1), expr(t, d - 1), expr('i32', d - 1), [0x0D, 0], r(3) ? [] : [0x1A].concat(expr(t, d - 1), [0x0C, 0], junk()), [0x0B]); labels.pop(); return o;
        }
        case 23: x = []; funcs.forEach(function (f, i) { var q = types[f.sig].r; if ((i < me || i < nimp) && q.length === 1 && q[0] === t) x.push(i); }); return x.length ? call(pick(x)) : constant(t);
        case 24: { // through the table
          x = funcs.map(function (f, i) { return i; }).filter(function (i) { return i >= nimp && i < me && types[funcs[i].sig].r.length === 1 && types[funcs[i].sig].r[0] === t; }); if (!x.length) return constant(t);
          x = pick(x); o = []; types[funcs[x].sig].p.forEach(function (q) { o = o.concat(expr(q, 1)); });
          return o.concat([0x41], s(traps && r(4) === 0 ? r(funcs.length + 6) : x), [0x11], u(funcs[x].sig), u(0));
        }
        default: if (t === 'i32') return r(2) ? [0x3F, 0] : r(3) ? [0xD2].concat(u(pick(funcs.map(function (f, i) { return i; }))), [0xD1]) : expr('i32', d - 1).concat([0x41, 1], OPS['i32.and'], [0x40, 0]); return constant(t);
      }
    }
    function junk() { var n = r(4), o = []; for (var i = 0; i < n; i++) o = o.concat([[0x1A], [0x6A, 0x1A], [0x00], [0x41, 5, 0x1A], [0x02, 0x40, 0x0B], [0x04, 0x40, 0x05, 0x0B], [0x42, 7, 0x42, 9, 0x7C, 0x1A], [0x0D, 0, 0x0C, 0], [0x20, 0, 0x1A]][r(locals.length ? 9 : 8)]); return n && r(2) ? o : []; }
    function stmts(n, d) { var o = []; for (var i = r(n + 1); i > 0; i--) o = o.concat(stmt(d)); return o; }
    function results(l, d) { var o = []; l.forEach(function (t) { o = o.concat(expr(t, d)); }); return o; }
    function stmt(d) {
      fuel--; if (fuel < 0) return [];
      var k = r(d <= 0 ? 8 : 22), t, x, o;
      switch (k) {
        case 0: case 1: case 2: t = pick(NUM); x = local(t); return x < 0 ? [] : expr(t, 3).concat([0x21], u(x));
        case 3: x = pick(globals.map(function (g, i) { return i; }).filter(function (i) { return globals[i].m; })); return expr(globals[x].t, 2).concat([0x24], u(x));
        case 4: case 5: case 6: t = pick(NUM); o = pick(STORE[t]); return address().concat(expr(t, 2), OPS[o], memarg(width(o)));
        case 7: return expr(pick(NUM), 2).concat([0x1A]);
        case 8: case 9: o = expr('i32', 2); labels.push([]); o = o.concat([0x04, 0x40], stmts(3, d - 1), r(2) ? [0x05].concat(stmts(3, d - 1)) : [], [0x0B]); labels.pop(); return o;
        case 10: case 11: labels.push([]); o = [0x02, 0x40].concat(stmts(2, d - 1), expr('i32', 2), [0x0D, 0], stmts(2, d - 1), [0x0B]); labels.pop(); return o;
        case 12: case 13: case 14: { // a loop with a counter that nobody else touches
          if (labels.length > 4 || rounds.length > 1) return [];
          x = locals.length; locals.push('i32'); rounds.push(x); var turns = [0x41].concat(s(1 + r(rounds.length > 1 ? 4 : 12))), up = [0x20].concat(u(x), [0x41, 1, 0x6A, 0x22], u(x));
          if (r(3)) { labels.push(null); o = [0x41, 0, 0x21].concat(u(x), [0x03, 0x40], stmts(4, d - 1), up, turns, OPS['i32.lt_s'], [0x0D, 0], [0x0B]); labels.pop(); } else { // the test in the middle, back with a plain jump
            labels.push([], null); o = [0x41, 0, 0x21].concat(u(x), [0x02, 0x40, 0x03, 0x40], stmts(2, d - 1), up, turns, OPS['i32.gt_s'], [0x0D, 1], stmts(2, d - 1), [0x0C, 0], junk(), [0x0B, 0x0B]); labels.pop(); labels.pop();
          }
          rounds.pop(); return o;
        }
        case 15: { // a jump somewhere, perhaps with values
          x = r(labels.length); t = labels[labels.length - 1 - x]; if (t === null) return [];
          o = results(t, 1).concat(expr('i32', 2), [0x0D], u(x)); t.forEach(function () { o.push(0x1A); }); return o;
        }
        case 16: { // br_table over blocks
          var n = 1 + r(4), i; o = []; for (i = 0; i < n; i++) { o.push(0x02, 0x40); labels.push([]); }
          o = o.concat(expr('i32', 2), r(2) ? [0x41].concat(s(7), OPS['i32.and']) : [], [0x0E], u(n + 1)); for (i = 0; i < n + 1; i++) o = o.concat(u(r(n))); o = o.concat(u(r(n)), junk());
          for (i = 0; i < n; i++) { o.push(0x0B); labels.pop(); o = o.concat(stmts(1, d - 1)); } return o;
        }
        case 17: x = funcs.map(function (f, i) { return i; }).filter(function (i) { return i < me; }); x = pick(x); o = call(x); types[funcs[x].sig].r.forEach(function () { o.push(0x1A); }); return o;
        case 18: { // several values out of a block
          t = anyTypes(2 + r(2)); labels.push(t); o = [0x02].concat(s(sig([], t)), stmts(1, d - 1), results(t, 1), r(2) ? expr('i32', 1).concat([0x0D, 0]) : [], [0x0B]); labels.pop();
          t.slice().reverse().forEach(function (q) { var l = local(q); o = o.concat(l < 0 ? [0x1A] : [0x21].concat(u(l))); }); return o;
        }
        case 19: { // values into a loop or an if
          t = anyTypes(1 + r(2)); x = pick([0x02, 0x04]); o = results(t, 1).concat(x === 4 ? expr('i32', 1) : [], [x], s(sig(t, []))); labels.push([]); var drop = t.map(function () { return 0x1A; });
          o = o.concat(drop, stmts(1, d - 1), x === 4 ? [0x05].concat(drop, stmts(1, d - 1)) : [], [0x0B]); labels.pop(); return o;
        }
        case 20: { x = r(4); function part() { return [0x41].concat(s(r(2) ? r(64) : r(0xF000))); }
          if (x === 0) return part().concat(part(), [0x41], s(r(400)), [0xFC, 10, 0, 0]); if (x === 1) return part().concat(expr('i32', 1), [0x41], s(r(300)), [0xFC, 11, 0]);
          if (x === 2) return part().concat([0x41], s(r(6)), [0x41], s(r(traps ? 9 : 4)), [0xFC, 8, 1, 0]); return traps && r(3) === 0 ? [0xFC, 9, 1] : part().concat(expr('i32', 1), [0x41, 0], [0xFC, 11, 0]); }
        default: return traps && r(6) === 0 ? expr('i32', 2).concat([0x04, 0x40, 0x00, 0x0B]) : [];
      }
    }
    var code = [], n = 3 + r(8); labels.push(ty.r);
    for (var i = 0; i < n; i++) code = code.concat(stmt(3));
    code = code.concat(r(8) ? results(ty.r, 3) : results(ty.r, 3).concat([0x0F], junk()));
    var mine = locals.slice(ty.p.length).map(function (t) { return [1, T[t]]; });
    code = A.vec(mine).concat(code, [0x0B]);
    return u(code.length).concat(code);
  }
  for (i = 0; i < nf; i++) bodies.push(body(nimp + i));
  function ts(l) { return A.vec(l.map(function (t) { return [T[t]]; })); }
  var ex = []; for (i = 0; i < nf; i++) ex.push(A.text('f' + i).concat([0], u(nimp + i)));
  globals.forEach(function (g, i) { if (g.m) ex.push(A.text('g' + i).concat([3], u(i))); }); ex.push(A.text('mem').concat([2, 0]), A.text('tab').concat([1, 0]));
  var all = funcs.map(function (f, i) { return u(i); }), bytes = [].concat(A.HEAD, A.section(1, types.map(function (t) { return [0x60].concat(ts(t.p), ts(t.r)); })),
    A.section(2, imports.map(function (x, i) { return A.text('e').concat(A.text('i' + i), [0], u(funcs[i].sig)); })), A.section(3, bodies.map(function (b, i) { return u(funcs[nimp + i].sig); })),
    A.section(4, [[0x70, 0].concat(u(all.length + 3))]), A.section(5, [[1, 1, 3]]), A.section(6, globals.map(function (g) { return [T[g.t], g.m].concat(constant(g.t), [0x0B]); })), A.section(7, ex),
    A.section(9, [[0, 0x41, 0, 0x0B].concat(A.vec(all))]), [12, 1, 2], A.section(10, bodies), A.section(11, [[0, 0x41].concat(s(100), [0x0B], A.vec([[1], [2], [255], [128], [7], [0], [0x80], [0x7F], [0xC0], [0x7F]])), [1].concat(A.vec([[9], [8], [7], [6], [250], [251]]))]));
  var calls = [];
  for (i = 0; i < nf; i++) for (var j = 0; j < 3; j++) calls.push(['f' + i, types[funcs[nimp + i].sig].p.map(function (t) { return t === 'i32' ? pick(INTS) : t === 'i64' ? pick(LONGS) : pick(FLOATS); })]);
  return { bytes: new Uint8Array(bytes), calls: calls };
};
exports.rng = rng;
