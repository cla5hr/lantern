'use strict';
// A small assembler for the tests: WebAssembly's text form in, the bytes of a module out. Knows folded and flat code, names, and every
// operation Flit does (exports.OPS). What it can't read it refuses with the place. exports.Bytes and .module build modules without text (wasm_rand.js).
var OPS = {}, KIND = {}; // name → [bytes…]; name → what follows: '' m(emory) l(ocal) g(lobal) f(unc) t(able) b(lock) …
function op(code, names, kind) { names.trim().split(/\s+/).forEach(function (n, i) { if (n !== '_') { OPS[n] = [code + i]; KIND[n] = kind || ''; } }); }
op(0x00, 'unreachable nop'); op(0x0F, 'return'); op(0x1A, 'drop'); op(0x1B, 'select', 'select');
op(0x0C, 'br br_if', 'label'); op(0x0E, 'br_table', 'labels'); op(0x10, 'call', 'func'); op(0x11, 'call_indirect', 'indirect');
op(0x20, 'local.get local.set local.tee', 'local'); op(0x23, 'global.get global.set', 'global'); op(0x25, 'table.get table.set', 'table');
op(0x28, 'i32.load i64.load f32.load f64.load i32.load8_s i32.load8_u i32.load16_s i32.load16_u i64.load8_s i64.load8_u i64.load16_s i64.load16_u i64.load32_s i64.load32_u i32.store i64.store f32.store f64.store i32.store8 i32.store16 i64.store8 i64.store16 i64.store32', 'mem');
op(0x3F, 'memory.size memory.grow', 'zero'); op(0x41, 'i32.const', 'i32'); op(0x42, 'i64.const', 'i64'); op(0x43, 'f32.const', 'f32'); op(0x44, 'f64.const', 'f64');
op(0x45, 'i32.eqz i32.eq i32.ne i32.lt_s i32.lt_u i32.gt_s i32.gt_u i32.le_s i32.le_u i32.ge_s i32.ge_u i64.eqz i64.eq i64.ne i64.lt_s i64.lt_u i64.gt_s i64.gt_u i64.le_s i64.le_u i64.ge_s i64.ge_u f32.eq f32.ne f32.lt f32.gt f32.le f32.ge f64.eq f64.ne f64.lt f64.gt f64.le f64.ge');
op(0x67, 'i32.clz i32.ctz i32.popcnt i32.add i32.sub i32.mul i32.div_s i32.div_u i32.rem_s i32.rem_u i32.and i32.or i32.xor i32.shl i32.shr_s i32.shr_u i32.rotl i32.rotr');
op(0x79, 'i64.clz i64.ctz i64.popcnt i64.add i64.sub i64.mul i64.div_s i64.div_u i64.rem_s i64.rem_u i64.and i64.or i64.xor i64.shl i64.shr_s i64.shr_u i64.rotl i64.rotr');
op(0x8B, 'f32.abs f32.neg f32.ceil f32.floor f32.trunc f32.nearest f32.sqrt f32.add f32.sub f32.mul f32.div f32.min f32.max f32.copysign');
op(0x99, 'f64.abs f64.neg f64.ceil f64.floor f64.trunc f64.nearest f64.sqrt f64.add f64.sub f64.mul f64.div f64.min f64.max f64.copysign');
op(0xA7, 'i32.wrap_i64 i32.trunc_f32_s i32.trunc_f32_u i32.trunc_f64_s i32.trunc_f64_u i64.extend_i32_s i64.extend_i32_u i64.trunc_f32_s i64.trunc_f32_u i64.trunc_f64_s i64.trunc_f64_u f32.convert_i32_s f32.convert_i32_u f32.convert_i64_s f32.convert_i64_u f32.demote_f64 f64.convert_i32_s f64.convert_i32_u f64.convert_i64_s f64.convert_i64_u f64.promote_f32 i32.reinterpret_f32 i64.reinterpret_f64 f32.reinterpret_i32 f64.reinterpret_i64 i32.extend8_s i32.extend16_s i64.extend8_s i64.extend16_s i64.extend32_s');
op(0xD0, 'ref.null', 'heap'); op(0xD1, 'ref.is_null'); op(0xD2, 'ref.func', 'func');
'i32.trunc_sat_f32_s i32.trunc_sat_f32_u i32.trunc_sat_f64_s i32.trunc_sat_f64_u i64.trunc_sat_f32_s i64.trunc_sat_f32_u i64.trunc_sat_f64_s i64.trunc_sat_f64_u memory.init data.drop memory.copy memory.fill table.init elem.drop table.copy table.grow table.size table.fill'.split(' ')
  .forEach(function (n, i) { OPS[n] = [0xFC, i]; KIND[n] = i < 8 ? '' : ['data0', 'data', 'zero2', 'zero', 'tinit', 'elem', 'tables', 'table', 'table', 'table'][i - 8]; });
OPS.block = [2]; OPS.loop = [3]; OPS['if'] = [4]; OPS['else'] = [5]; OPS.end = [11];
var T = { i32: 0x7F, i64: 0x7E, f32: 0x7D, f64: 0x7C, funcref: 0x70, externref: 0x6F };
function u(n) { var o = []; n = n >>> 0; do { var b = n & 127; n >>>= 7; o.push(n ? b | 128 : b); } while (n); return o; }
function s(n) { var o = []; n = BigInt(n); for (;;) { var b = Number(n & 127n); n >>= 7n; if (n === 0n && !(b & 64) || n === -1n && b & 64) { o.push(b); return o; } o.push(b | 128); } }
var dv = new DataView(new ArrayBuffer(8));
function f32(x) { dv.setFloat32(0, x, true); return bits(4); }
function f64(x) { dv.setFloat64(0, x, true); return bits(8); }
function bits(n) { return Array.from(new Uint8Array(dv.buffer, 0, n)); }
function text(t) { var b = Array.from(Buffer.from(t, 'utf8')); return u(b.length).concat(b); }
function vec(items) { return u(items.length).concat([].concat.apply([], items)); }
function section(id, items) { if (!items.length) return []; var b = []; items.forEach(function (x) { for (var i = 0; i < x.length; i++) b.push(x[i]); }); b = u(items.length).concat(b); return [id].concat(u(b.length), b); }
var HEAD = [0, 0x61, 0x73, 0x6D, 1, 0, 0, 0];

// ---- reading ----
function parse(src) {
  var re = /\s+|;;[^\n]*|\(;[\s\S]*?;\)|\(|\)|"(?:[^"\\]|\\.)*"|[^\s()";]+/g, m, stack = [[]], at = 0;
  while ((m = re.exec(src))) {
    if (m.index !== at) throw new Error('text: ' + src.slice(at, at + 20));
    at = re.lastIndex; var t = m[0];
    if (/^\s|^;;|^\(;/.test(t)) continue;
    if (t === '(') stack.push([]); else if (t === ')') { var l = stack.pop(); stack[stack.length - 1].push(l); } else stack[stack.length - 1].push(t);
  }
  if (stack.length !== 1) throw new Error('text: brackets');
  return stack[0];
}
function string(t) { // "…" with \hh → bytes
  var o = [], b = Buffer.from(t.slice(1, -1), 'latin1').toString('latin1'), i = 0, e = { n: 10, t: 9, r: 13, '"': 34, "'": 39, '\\': 92 };
  for (; i < b.length; i++) { if (b[i] !== '\\') { o.push(b.charCodeAt(i)); continue; } if (e[b[i + 1]] !== undefined && !/^[0-9a-f]{2}/i.test(b.substr(i + 1, 2))) { o.push(e[b[++i]]); } else { o.push(parseInt(b.substr(i + 1, 2), 16)); i += 2; } }
  return o;
}
function name(t) { return Buffer.from(string(t)).toString('utf8'); }
function num(t) { t = t.replace(/_/g, ''); var neg = t[0] === '-'; if (/^[+-]/.test(t)) t = t.slice(1); var v = BigInt(t); return neg ? -v : v; }
function float(t, wide) { // also inf, nan, nan:0x…, 0x1.8p3
  t = t.replace(/_/g, ''); var neg = t[0] === '-', x = t.replace(/^[+-]/, ''), m;
  if (/^nan/.test(x)) { m = x.length > 3 ? BigInt(x.slice(4)) : wide ? 1n << 51n : 1n << 22n; if (wide) { dv.setBigUint64(0, (neg ? 1n << 63n : 0n) | 0x7FFn << 52n | m, true); return bits(8); } dv.setUint32(0, Number((neg ? 1n << 31n : 0n) | 0xFFn << 23n | m), true); return bits(4); }
  var v; if (x === 'inf') v = Infinity; else if ((m = /^0x([0-9a-f]*)\.?([0-9a-f]*)(?:p([+-]?\d+))?$/i.exec(x))) v = Number(BigInt('0x' + (m[1] || '0') + (m[2] || ''))) * Math.pow(2, (m[3] | 0) - 4 * m[2].length); else v = Number(x);
  if (neg) v = -v; return wide ? f64(v) : f32(v);
}

exports.assemble = function (src) {
  var top = parse(src), mod = top.length === 1 && top[0][0] === 'module' ? top[0].slice(1) : top;
  if (typeof mod[0] === 'string') mod.shift();
  var types = [], sp = { func: {}, table: {}, memory: {}, global: {}, type: {}, elem: {}, data: {} }, n = { func: 0, table: 0, memory: 0, global: 0, elem: 0, data: 0 };
  var S = { imports: [], funcs: [], tables: [], mems: [], globals: [], exports: [], elems: [], code: [], datas: [], start: [] }, later = [], inits = false;
  function idx(space, t) { if (/^\$/.test(t)) { if (sp[space][t] === undefined) throw new Error('text: no ' + space + ' ' + t); return sp[space][t]; } return Number(t); }
  function sigKey(p, r) { return p.join() + '>' + r.join(); }
  function typeOf(p, r) { var k = sigKey(p, r), i = types.findIndex(function (t) { return t.k === k; }); if (i < 0) { i = types.length; types.push({ k: k, p: p, r: r }); } return i; }
  function sig(l, names) { // takes (type) (param) (result) from the front of l
    var p = [], r = [], ty = -1;
    while (Array.isArray(l[0]) && /^(type|param|result)$/.test(l[0][0])) {
      var c = l.shift();
      if (c[0] === 'type') ty = idx('type', c[1]);
      else if (c[0] === 'param') { if (/^\$/.test(c[1])) { if (names) names[c[1]] = p.length; p.push(c[2]); } else c.slice(1).forEach(function (t) { p.push(t); }); } else c.slice(1).forEach(function (t) { r.push(t); });
    }
    if (ty >= 0) return ty;
    return typeOf(p, r);
  }
  function tcode(t) { if (T[t] === undefined) throw new Error('text: type ' + t); return [T[t]]; }
  function limits(l) { var a = Number(l.shift()), b = l.length && /^\d/.test(l[0]) ? Number(l.shift()) : null; return b === null ? [0].concat(u(a)) : [1].concat(u(a), u(b)); }
  function gtype(t) { return Array.isArray(t) ? tcode(t[1]).concat(1) : tcode(t).concat(0); }
  // first the types that have names, then everything that is numbered
  mod.forEach(function (d) { if (d[0] === 'type') { var l = d.slice(1), nm = /^\$/.test(l[0]) ? l.shift() : null, f = l[0].slice(1), p = [], r = []; f.forEach(function (c) { if (c[0] === 'param') (/^\$/.test(c[1]) ? c.slice(2) : c.slice(1)).forEach(function (t) { p.push(t); }); else c.slice(1).forEach(function (t) { r.push(t); }); }); if (nm) sp.type[nm] = types.length; types.push({ k: sigKey(p, r), p: p, r: r }); } });
  var K = { func: 0, table: 1, memory: 2, global: 3 };
  mod.forEach(function (d) { // imports, written either way, come first
    var l = d.slice(1), kind = d[0];
    if (kind === 'import') { var x = l[2].slice(); kind = x.shift(); var nm = /^\$/.test(x[0]) ? x.shift() : null; imp(kind, nm, l[0], l[1], x); }
  });
  function imp(kind, nm, a, b, x) {
    if (nm) sp[kind][nm] = n[kind]; n[kind]++;
    var t = kind === 'func' ? u(sig(x)) : kind === 'table' ? (function () { var lm = limits(x); return tcode(x[0]).concat(lm); })() : kind === 'memory' ? limits(x) : gtype(x[0]);
    S.imports.push(text(name(a)).concat(text(name(b)), [K[kind]], t));
  }
  mod.forEach(function (d) {
    var l = d.slice(1), kind = d[0]; if (K[kind] === undefined && kind !== 'elem' && kind !== 'data') return;
    var nm = /^\$/.test(l[0]) ? l.shift() : null, me = n[kind]++; if (nm) sp[kind][nm] = me;
    while (Array.isArray(l[0]) && l[0][0] === 'export') { S.exports.push(text(name(l.shift()[1])).concat([K[kind]], u(me))); }
    later.push([kind, l, me]);
  });
  function expr(l) { return code(l, { names: {}, count: 0 }).concat(11); }
  later.forEach(function (d) {
    var l = d[1], o;
    if (d[0] === 'func') {
      var names = {}, ty = sig(l, names), ctx = { names: names, count: types[ty].p.length }, groups = [];
      while (Array.isArray(l[0]) && l[0][0] === 'local') { o = l.shift().slice(1); if (/^\$/.test(o[0])) { names[o[0]] = ctx.count++; groups.push([1].concat(tcode(o[1]))); } else o.forEach(function (t) { ctx.count++; groups.push([1].concat(tcode(t))); }); }
      S.funcs.push(u(ty)); var body = vec(groups).concat(code(l, ctx), 11); S.code.push(u(body.length).concat(body));
    } else if (d[0] === 'table') {
      if (Array.isArray(l[1])) { var fs = l[1].slice(1); S.tables.push(tcode(l[0]).concat([1], u(fs.length), u(fs.length))); S.elems.push([0, 0x41, 0, 11].concat(vec(fs.map(function (f) { return u(idx('func', f)); })))); n.elem++; } else { o = limits(l); S.tables.push(tcode(l[0]).concat(o)); }
    } else if (d[0] === 'memory') S.mems.push(limits(l));
    else if (d[0] === 'global') S.globals.push(gtype(l[0]).concat(expr(l.slice(1))));
    else if (d[0] === 'data') { o = l; var act = Array.isArray(o[0]), bytes = [].concat.apply([], o.slice(act ? 1 : 0).map(string)); S.datas.push((act ? [0].concat(expr(o[0][0] === 'offset' ? o[0].slice(1) : [o[0]])) : [1]).concat(u(bytes.length), bytes)); }
    else if (d[0] === 'elem') { // (elem [declare|(table t)] [(offset)] func f… | funcref (ref.null func) …)
      var mode = 1, tab = 0, off; o = l;
      if (o[0] === 'declare') { mode = 3; o.shift(); }
      if (Array.isArray(o[0]) && o[0][0] === 'table') tab = idx('table', o.shift()[1]);
      if (Array.isArray(o[0]) && mode === 1) { off = o.shift(); mode = 0; }
      var fn = o[0] === 'func' || o[0] === undefined || /^[$\d]/.test(o[0]); if (o[0] === 'func') o.shift();
      var rt = fn ? 'funcref' : o.shift(), items = fn ? o.map(function (f) { return u(idx('func', f)); }) : o.map(function (x) { return expr([x]); });
      var flag = (mode === 0 ? tab || rt !== 'funcref' ? 2 : 0 : mode) | (fn ? 0 : 4);
      S.elems.push([flag].concat(mode === 0 && flag & 2 ? u(tab) : [], mode === 0 ? expr(off[0] === 'offset' ? off.slice(1) : [off]) : [], (flag & 3) ? fn ? [0] : tcode(rt) : [], vec(items)));
    }
  });
  mod.forEach(function (d) { if (d[0] === 'export') S.exports.push(text(name(d[1])).concat([K[d[2][0]]], u(idx(d[2][0], d[2][1])))); if (d[0] === 'start') S.start = u(idx('func', d[1])); });

  function code(l, ctx) {
    var out = [], labels = [], at = 0;
    function label(t) { if (/^\$/.test(t)) { var i = labels.lastIndexOf(t); if (i < 0) throw new Error('text: no label ' + t); return labels.length - 1 - i; } return Number(t); }
    function btype(l) { var r = []; if (!Array.isArray(l[0]) || !/^(type|param|result)$/.test(l[0][0])) return [0x40]; var save = types.length, t = sig(l), y = types[t]; if (!y.p.length && y.r.length === 1) { if (types.length > save) types.pop(); return tcode(y.r[0]); } if (!y.p.length && !y.r.length) { if (types.length > save) types.pop(); return [0x40]; } return s(t); }
    function one(w, l) { // the operation w; what it needs behind it is taken from l
      var o = OPS[w], k = KIND[w]; if (!o) throw new Error('text: ' + w);
      o = o[0] === 0xFC ? [0xFC].concat(u(o[1])) : o;
      switch (k) {
        case '': return o;
        case 'local': { var x = l.shift(); return o.concat(u(/^\$/.test(x) ? ctx.names[x] === undefined ? bad(x) : ctx.names[x] : Number(x))); }
        case 'global': return o.concat(u(idx('global', l.shift()))); case 'func': return o.concat(u(idx('func', l.shift())));
        case 'label': return o.concat(u(label(l.shift())));
        case 'labels': { var ls = []; while (typeof l[0] === 'string' && /^(\$|\d)/.test(l[0])) ls.push(label(l.shift())); return o.concat(u(ls.length - 1), [].concat.apply([], ls.map(u))); }
        case 'indirect': { var tb = typeof l[0] === 'string' && /^(\$|\d)/.test(l[0]) ? idx('table', l.shift()) : 0; var ty = sig(l); return o.concat(u(ty), u(tb)); }
        case 'mem': { var off = 0, al = { 8: 0, 16: 1, 32: 2 }[(/(8|16|32)(_|$)/.exec(w.split('.')[1]) || [])[1]]; if (al === undefined) al = /64/.test(w.split('.')[0]) ? 3 : 2; while (typeof l[0] === 'string' && /^(offset|align)=/.test(l[0])) { var e = l.shift().split('='); if (e[0] === 'offset') off = Number(e[1]); else al = Math.log2(Number(e[1])); } return o.concat(u(al), u(off)); }
        case 'zero': return o.concat(0); case 'zero2': return o.concat(0, 0); case 'heap': return o.concat({ func: 0x70, extern: 0x6F }[l.shift()]);
        case 'i32': case 'i64': return o.concat(s(k === 'i32' ? BigInt.asIntN(32, num(l.shift())) : BigInt.asIntN(64, num(l.shift())))); case 'f32': return o.concat(float(l.shift(), false)); case 'f64': return o.concat(float(l.shift(), true));
        case 'data': inits = true; return o.concat(u(idx('data', l.shift()))); case 'data0': inits = true; return o.concat(u(idx('data', l.shift())), 0); case 'elem': return o.concat(u(idx('elem', l.shift())));
        case 'table': return o.concat(u(typeof l[0] === 'string' && /^(\$|\d)/.test(l[0]) ? idx('table', l.shift()) : 0));
        case 'tables': { if (typeof l[0] === 'string' && /^(\$|\d)/.test(l[0])) { var a = idx('table', l.shift()); return o.concat(u(a), u(idx('table', l.shift()))); } return o.concat(0, 0); }
        case 'tinit': { var q = l.shift(), t2 = 0; if (typeof l[0] === 'string' && /^(\$|\d)/.test(l[0])) { t2 = idx('table', q); q = l.shift(); } return o.concat(u(idx('elem', q)), u(t2)); }
        case 'select': if (Array.isArray(l[0]) && l[0][0] === 'result') return [0x1C, 1].concat(tcode(l.shift()[1])); return o;
      }
    }
    function bad(x) { throw new Error('text: no local ' + x); }
    function add(b) { for (var i = 0; i < b.length; i++) out.push(b[i]); }
    function fold(e) {
      var l = e.slice(), w = l.shift();
      if (w === 'block' || w === 'loop' || w === 'if') {
        var nm = /^\$/.test(l[0]) ? l.shift() : null, bt = btype(l);
        if (w === 'if') { while (l.length && !(Array.isArray(l[0]) && l[0][0] === 'then')) fold(l.shift()); add([4].concat(bt)); labels.push(nm); seq(l[0].slice(1)); if (l[1]) { out.push(5); seq(l[1].slice(1)); } } else { add(OPS[w].concat(bt)); labels.push(nm); seq(l); }
        labels.pop(); out.push(11); return;
      }
      var o = one(w, l); l.forEach(fold); add(o);
    }
    function seq(l0) {
      var l = l0.slice();
      while (l.length) {
        var x = l.shift();
        if (Array.isArray(x)) { fold(x); continue; }
        if (x === 'block' || x === 'loop' || x === 'if') { var nm = typeof l[0] === 'string' && /^\$/.test(l[0]) ? l.shift() : null; add(OPS[x].concat(btype(l))); labels.push(nm); } else if (x === 'else' || x === 'end') { if (x === 'end') labels.pop(); out.push(OPS[x][0]); } else add(one(x, l));
      }
    }
    labels.push(null); seq(l); return out;
  }
  var ty = types.map(function (t) { return [0x60].concat(vec(t.p.map(tcode)), vec(t.r.map(tcode))); });
  return new Uint8Array([].concat(HEAD, section(1, ty), section(2, S.imports), section(3, S.funcs), section(4, S.tables), section(5, S.mems), section(6, S.globals), section(7, S.exports),
    S.start.length ? [8].concat(u(S.start.length), S.start) : [], section(9, S.elems), inits ? [12].concat(u(u(S.datas.length).length), u(S.datas.length)) : [], section(10, S.code), section(11, S.datas)));
};
exports.OPS = OPS; exports.T = T; exports.u = u; exports.s = s; exports.f32 = f32; exports.f64 = f64; exports.text = text; exports.vec = vec; exports.section = section; exports.HEAD = HEAD;
if (require.main === module) process.stdout.write(Buffer.from(exports.assemble(require('fs').readFileSync(process.argv[2], 'utf8'))));
