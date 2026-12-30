'use strict';
// Name resolution, type checking and lowering of the Tallow syntax tree to a small
// register-based intermediate code (consumed by backend.js).
//
// An instruction is {op, a, b, c, d, imm, ...} with the operand roles of the Wick
// instruction of the same name; register numbers are virtual, and virtual register 0 is
// always zero. Extra operations: li (imm | sym+add), mov, fconst (v), addr (slot+imm),
// param (n), call. Memory instructions may name a `slot` or `sym` or outgoing/incoming
// argument area instead of base register b.
var P = require('./parse.js'), CompileError = P.CompileError;

// ---- types -----------------------------------------------------------------------
var tid = 0;
function mk(o) { o.id = ++tid; return o; }
var I8 = mk({ k: 'int', name: 'i8', size: 1, align: 1, signed: true }), U8 = mk({ k: 'int', name: 'u8', size: 1, align: 1, signed: false });
var I16 = mk({ k: 'int', name: 'i16', size: 2, align: 2, signed: true }), U16 = mk({ k: 'int', name: 'u16', size: 2, align: 2, signed: false });
var I32 = mk({ k: 'int', name: 'i32', size: 4, align: 4, signed: true }), U32 = mk({ k: 'int', name: 'u32', size: 4, align: 4, signed: false });
var BOOL = mk({ k: 'bool', name: 'bool', size: 1, align: 1 }), VOID = mk({ k: 'void', name: 'void', size: 0, align: 1 });
var F64 = mk({ k: 'float', name: 'f64', size: 8, align: 8 }), F32 = mk({ k: 'float', name: 'f32', size: 4, align: 4 });
var NULLT = mk({ k: 'null', name: 'null', size: 4, align: 4 });
var PRIM = { i8: I8, u8: U8, i16: I16, u16: U16, i32: I32, u32: U32, 'int': I32, bool: BOOL, f64: F64, f32: F32, 'void': VOID }; Object.setPrototypeOf(PRIM, null);
function ptr(t) { return t._ptr || (t._ptr = mk({ k: 'ptr', to: t, name: '*' + t.name, size: 4, align: 4 })); }
function slice(t) { return t._slice || (t._slice = mk({ k: 'slice', of: t, name: t === U8 ? 'str' : '[]' + t.name, size: 8, align: 4 })); }
function array(t, n) {
  if (!t._arr) t._arr = new Map();
  if (!t._arr.has(n)) t._arr.set(n, mk({ k: 'array', of: t, n: n, name: '[' + n + ']' + t.name }));
  return t._arr.get(n);
}
var fnTypes = new Map();
function fntype(ps, ret) {
  var key = ps.map(function (p) { return p.id; }).join(',') + '>' + ret.id;
  if (!fnTypes.has(key)) fnTypes.set(key, mk({ k: 'fn', params: ps, ret: ret, size: 4, align: 4, name: 'fn(' + ps.map(function (p) { return p.name; }).join(', ') + ')' + (ret === VOID ? '' : ' -> ' + ret.name) }));
  return fnTypes.get(key);
}
var STR = slice(U8);
// A name that no other type has: private types get their file in front. For the symbols of generic functions.
function full(t) {
  if (t._full) return t._full;
  var s = t.name, all = function (a) { return a.map(full).join(', '); };
  if (t.k === 'ptr') s = '*' + full(t.to);
  else if (t.k === 'slice' && t !== STR) s = '[]' + full(t.of);
  else if (t.k === 'array') s = '[' + t.n + ']' + full(t.of);
  else if (t.k === 'fn') s = 'fn(' + all(t.params) + ')' + (t.ret === VOID ? '' : ' -> ' + full(t.ret));
  else if (t.k === 'struct' || t.k === 'enum') s = PP.key(t.decl.name, t.decl.file) + (t.k === 'struct' && t.args.length ? '<' + all(t.args) + '>' : '');
  return t._full = s;
}
function isInt(t) { return t.k === 'int' || t.k === 'enum'; }
function isScalar(t) { return t.k !== 'struct' && t.k !== 'array' && t.k !== 'slice' && t.k !== 'void'; }
function isAgg(t) { return t.k === 'struct' || t.k === 'array'; }
function wrapInt(v, t) {
  if (t.size === 4) return t.signed === false ? v >>> 0 : v | 0;
  if (t.size === 1) return t.signed ? (v << 24) >> 24 : v & 255;
  return t.signed ? (v << 16) >> 16 : v & 0xffff;
}
var LOAD = { 1: { t: 'lb', f: 'lbu' }, 2: { t: 'lh', f: 'lhu' } };
function loadOp(t) {
  if (t.k === 'float') return t === F64 ? 'fld' : 'flw';
  if (t.k === 'bool') return 'lbu';
  if (t.size === 4) return 'lw';
  return LOAD[t.size][t.signed ? 't' : 'f'];
}
function storeOp(t) { return t.k === 'float' ? (t === F64 ? 'fst' : 'fsw') : t.size === 4 ? 'sw' : t.size === 2 ? 'sh' : 'sb'; }

// ---- program ---------------------------------------------------------------------
// host: {read(path) -> string|Uint8Array|null (path relative to the project root)}
function Program(host) {
  this.host = host; this.files = []; this.src = {}; this.names = new Map(); this.methods = new Map();
  this.structs = new Map(); this.insts = new Map(); this.queue = []; this.data = new Map(); this.strs = new Map();
  this.fns = []; this.sigCache = new Map(); this.look = false;      // look: for a debugger, see look.js
}
var PP = Program.prototype;
PP.isLib = function (file) { return file.indexOf('lib/') === 0; };      // not the user's own: stays as fast as ever
PP.fail = function (msg, n) { throw new CompileError(msg, n && n.file, n && n.line, n && n.col, n && this.src[n.file]); };
function normalise(path) {
  var out = [];
  path.split('/').forEach(function (s) { if (s === '..') out.pop(); else if (s !== '.' && s !== '') out.push(s); });
  return out.join('/');
}
PP.locate = function (path, from, n, binary) {
  var dir = from ? from.replace(/[^/]*$/, '') : '', tries = [normalise(path), normalise(dir + path)];
  for (var i = 0; i < 2; i++) { var d = this.host.read(tries[i], binary); if (d !== null) return { path: tries[i], data: d }; }
  this.fail("cannot find '" + path + "'", n);
};
PP.key = function (name, file) { return name.charCodeAt(0) === 95 ? file + ':' + name : name; };
PP.load = function (path, from, n) {
  var f = this.locate(path, from, n, false), self = this;
  if (this.src[f.path] !== undefined) return;
  this.src[f.path] = f.data; this.files.push(f.path);
  var items = P.parse(f.data, f.path);
  items.forEach(function (it) {
    if (it.k === 'import') return self.load(it.path, f.path, it);
    if (it.k === 'fn' && it.impl) {
      var mkey = self.key(it.impl, it.file) + '.' + it.name;
      if (self.methods.has(mkey)) self.fail("method '" + it.name + "' is already defined for " + it.impl, it);
      self.methods.set(mkey, it); return;
    }
    if (PRIM[it.name]) self.fail("'" + it.name + "' is a built-in type", it);
    var key = self.key(it.name, it.file), old = self.names.get(key);
    if (old) self.fail("'" + it.name + "' is already defined at " + old.file + ':' + old.line, it);
    self.names.set(key, it);
  });
};
PP.find = function (name, file) { return this.names.get(this.key(name, file)); };

PP.type = function (a, env, n) {
  var self = this;
  switch (a.k) {
    case 'ptr': return ptr(this.type(a.to, env));
    case 'slice': return slice(this.type(a.of, env));
    case 'array':
      var c = this.constant(a.n, env);
      if (!c || !isInt(c.t) || c.v < 0) this.fail('array length must be a constant', a);
      return array(this.type(a.of, env), c.v);
    case 'fntype': return fntype(a.params.map(function (p) { return self.type(p, env); }), a.ret ? this.type(a.ret, env) : VOID);
    case 'named':
      if (env && env.has(a.name)) return env.get(a.name);
      if (PRIM[a.name]) return PRIM[a.name];
      if (a.name === 'str') return STR;
      var d = this.find(a.name, a.file);
      if (!d) this.fail("unknown type '" + a.name + "'", a);
      if (d.k === 'alias') { if (d.busy) this.fail('type alias refers to itself', d); d.busy = true; var r = this.type(d.type, null); d.busy = false; return r; }
      if (d.k === 'enumdef') return this.enumType(d);
      if (d.k !== 'structdef') this.fail("'" + a.name + "' is not a type", a);
      if (d.tparams.length !== a.args.length) this.fail(a.name + ' needs ' + d.tparams.length + ' type argument(s)', a);
      return this.structType(d, a.args.map(function (x) { return self.type(x, env); }));
  }
  this.fail('bad type', a);
};
PP.enumType = function (d) {
  if (!d.type) {
    d.type = mk({ k: 'enum', name: d.name, size: 4, align: 4, signed: true, decl: d, vals: new Map() });
    var v = 0, self = this;
    d.items.forEach(function (it) {
      if (it.e) { var c = self.constant(it.e, null); if (!c || !isInt(c.t)) self.fail('enum value must be a constant integer', it.e); v = c.v; }
      if (d.type.vals.has(it.name)) self.fail('duplicate enum name', { file: d.file, line: it.line, col: it.col });
      d.type.vals.set(it.name, v | 0); v++;
    });
  }
  return d.type;
};
PP.structType = function (d, args) {
  var key = this.key(d.name, d.file) + '<' + args.map(function (a) { return a.id; }).join(',') + '>';
  var t = this.structs.get(key);
  if (!t) {
    var env = new Map(); d.tparams.forEach(function (p, i) { env.set(p, args[i]); });
    t = mk({ k: 'struct', name: d.name + (args.length ? '<' + args.map(function (a) { return a.name; }).join(', ') + '>' : ''), decl: d, args: args, env: env, fields: null });
    this.structs.set(key, t);
  }
  return t;
};
// Sizes are computed on demand, so types may refer to each other through pointers.
PP.fits = function (t, size) { if (size > 2147483000) this.fail(t.name + ' is larger than any memory'); };
PP.size = function (t, n) {
  if (t.size !== undefined) return t.size;
  if (t.k === 'array') { var s = this.size(t.of, n); this.fits(t, s * t.n); t.align = t.of.align; t.size = s * t.n; return t.size; }
  if (t.busy) this.fail(t.name + ' contains itself; use a pointer', t.decl);
  t.busy = true;
  var off = 0, al = 1, self = this; t.fields = new Map();
  t.decl.fields.forEach(function (f) {
    var ft = self.type(f.type, t.env); self.size(ft, t.decl);
    if (ft === VOID) self.fail('field cannot be void', { file: t.decl.file, line: f.line, col: f.col });
    if (t.fields.has(f.name)) self.fail("duplicate field '" + f.name + "'", { file: t.decl.file, line: f.line, col: f.col });
    off = (off + ft.align - 1) & -ft.align;
    t.fields.set(f.name, { t: ft, off: off }); self.fits(t, off + ft.size); off += ft.size; al = Math.max(al, ft.align);
  });
  t.align = al; t.busy = false; t.size = (off + al - 1) & -al;
  return t.size;
};
PP.fields = function (t) { this.size(t); return t.fields; };

// Compile-time constants: {t, v, ut} (ut = untyped literal) or null.
PP.constant = function (e, env, locals) {
  var a, b, c, d;
  switch (e.k) {
    case 'int': return { t: e.v > 2147483647 ? U32 : I32, v: e.v > 2147483647 ? e.v >>> 0 : e.v | 0, ut: true };
    case 'float': return { t: F64, v: e.v, ut: true };
    case 'bool': return { t: BOOL, v: e.v ? 1 : 0 };
    case 'sizeof': return { t: I32, v: this.size(this.type(e.type, env), e), ut: true };
    case 'name':
      if (locals && locals(e.name)) return null;
      d = this.find(e.name, e.file);
      if (!d || d.k !== 'const') return null;
      return this.constDecl(d);
    case 'field':
      if (e.e.k === 'name' && !(locals && locals(e.e.name))) {
        d = this.find(e.e.name, e.file);
        if (d && d.k === 'enumdef') { var t = this.enumType(d); if (!t.vals.has(e.name)) this.fail(d.name + " has no value '" + e.name + "'", e); return { t: t, v: t.vals.get(e.name) }; }
      }
      return null;
    case 'as':
      a = this.constant(e.e, env, locals); if (!a) return null;
      t = this.type(e.type, env);
      if (isInt(t) && a.t.k === 'float') return { t: t, v: wrapInt(Math.max(t === U32 ? 0 : -2147483648, Math.min(t === U32 ? 4294967295 : 2147483647, Math.trunc(a.v) || 0)), t) };
      if (isInt(t) && a.t.k !== 'float') return { t: t, v: wrapInt(a.v, t) };
      if (t.k === 'float') return { t: F64, v: t === F32 ? Math.fround(a.v) : a.v };
      return null;
    case 'cond':
      a = this.constant(e.c, env, locals); if (!a) return null;
      return this.constant(a.v ? e.a : e.b, env, locals);
    case 'logic':
      a = this.constant(e.l, env, locals); if (!a) return null;
      if (e.op === '&&' ? !a.v : a.v) return { t: BOOL, v: a.v ? 1 : 0 };
      b = this.constant(e.r, env, locals); return b && { t: BOOL, v: b.v ? 1 : 0 };
    case 'un':
      a = this.constant(e.e, env, locals); if (!a) return null;
      if (e.op === '!') return { t: BOOL, v: a.v ? 0 : 1 };
      if (a.t.k === 'float') return e.op === '-' ? { t: F64, v: -a.v, ut: a.ut } : null;
      if (!isInt(a.t)) return null;
      t = this.promote(a.t); return { t: t, v: wrapInt(e.op === '-' ? -a.v : ~a.v, t), ut: a.ut };
    case 'bin':
      a = this.constant(e.l, env, locals); if (!a) return null;
      b = this.constant(e.r, env, locals); if (!b) return null;
      return this.fold(e.op, a, b, e);
  }
  return null;
};
PP.fold = function (op, a, b, n) {
  var ut = a.ut && b.ut, x = a.v, y = b.v;
  var cmp = { '==': x === y, '!=': x !== y, '<': x < y, '<=': x <= y, '>': x > y, '>=': x >= y }[op];
  if (cmp !== undefined) return { t: BOOL, v: cmp ? 1 : 0 };
  if (a.t.k === 'float' || b.t.k === 'float') {
    switch (op) { case '+': x += y; break; case '-': x -= y; break; case '*': x *= y; break; case '/': x /= y; break; default: this.fail("'" + op + "' does not work on floats", n); }
    return { t: F64, v: x, ut: ut };
  }
  if (!isInt(a.t) || !isInt(b.t)) return null;
  // the same type as at run time (arith in lowerfn.js)
  var t = (op === '<<' || op === '>>' || b.ut && !a.ut ? a.t === U32 : a.ut && !b.ut ? b.t === U32 : a.t === U32 || b.t === U32) ? U32 : I32;
  if ((op === '/' || op === '%') && y === 0) this.fail('constant division by zero', n);
  switch (op) {
    case '+': x += y; break; case '-': x -= y; break; case '*': x = Math.imul(x, y); break;
    case '/': x = Math.trunc(x / y); break; case '%': x = x % y; break;
    case '&': x &= y; break; case '|': x |= y; break; case '^': x ^= y; break;
    case '<<': x <<= y; break; case '>>': x = t === U32 ? x >>> y : x >> y; break;
  }
  return { t: t, v: wrapInt(x, t), ut: ut };
};
PP.promote = function (t) { return t.k === 'int' && t.size < 4 || t.k === 'enum' ? I32 : t; };
PP.constDecl = function (d) {
  if (d.val !== undefined) return d.val;
  if (d.busy) this.fail("constant '" + d.name + "' depends on itself", d);
  d.busy = true;
  var c = this.constant(d.e, null);
  if (c && d.type) {
    var t = this.type(d.type, null);
    if (t.k === 'float') c = { t: F64, v: c.v }; else if (isInt(t) && c.t.k !== 'float') c = { t: t, v: wrapInt(c.v, t) };
    else if (t.k !== c.t.k) this.fail('constant does not fit type ' + t.name, d);
  }
  d.busy = false; d.val = c;
  return c;
};

// ---- static data -----------------------------------------------------------------
PP.string = function (bytes) {
  var key = String.fromCharCode.apply(null, bytes.length < 4000 ? bytes : []) + (bytes.length < 4000 ? '' : '#' + bytes.length + '#' + this.strs.size);
  var s = this.strs.get(key);
  if (!s) { s = '"' + this.strs.size; this.strs.set(key, s); this.data.set(s, { bytes: Uint8Array.from(bytes), align: 1, relocs: [] }); }
  return s;
};
PP.embed = function (n) {
  var f = this.locate(n.path, n.file, n, true), s = 'embed:' + f.path;
  if (!this.data.has(s)) this.data.set(s, { bytes: Uint8Array.from(f.data), align: 4, relocs: [] });
  return { sym: s, len: f.data.length };
};
// Type of a constant initialiser without an annotation.
PP.initType = function (e) {
  if (e.k === 'str' || e.k === 'embed') return STR;
  if (e.k === 'struct') return this.type(e.type, null);
  if (e.k === 'array_lit') { if (!e.items.length) this.fail('an empty table needs a type', e); return array(this.initType(e.items[0]), e.items.length); }
  if (e.k === 'repeat') return array(this.initType(e.e), this.constant(e.n, null).v);
  var c = this.constant(e, null); if (c) return c.t === U32 && c.ut ? U32 : c.t;
  if (e.k === 'name') { var d = this.find(e.name, e.file); if (d && d.k === 'fn') return this.signature(d).type; if (d && d.k === 'const') return this.globalType(d); }
  this.fail('initialiser must be constant', e);
};
PP.globalType = function (d) { return d.gtype || (d.gtype = d.type ? this.type(d.type, null) : this.initType(d.e)); };
PP.globalSym = function (d) { // storage for a global variable or constant table
  if (d.sym) return d.sym;
  var t = this.globalType(d); d.sym = '$' + this.key(d.name, d.file);
  var size = this.size(t, d);
  if (t === VOID) this.fail('void variable', d);
  var out = { size: size, align: Math.max(4, t.align), relocs: [], bytes: null, decl: d };
  this.data.set(d.sym, out);
  if (d.e) { out.bytes = new Uint8Array(size); this.fill(out, 0, t, d.e); }
  return d.sym;
};
PP.fill = function (out, off, t, e) {
  var dv = new DataView(out.bytes.buffer), self = this, i;
  if (t.k === 'struct') {
    if (e.k !== 'struct') { var cd = e.k === 'name' && this.find(e.name, e.file); if (cd && cd.k === 'const') return this.fill(out, off, t, cd.e); this.fail('expected a constant ' + t.name, e); }
    if (this.type(e.type, null) !== t) this.fail('expected a ' + t.name, e);
    var fs = this.fields(t);
    e.fields.forEach(function (f) { var d = fs.get(f.name); if (!d) self.fail(t.name + " has no field '" + f.name + "'", { file: e.file, line: f.line, col: f.col }); self.fill(out, off + d.off, d.t, f.e); });
    return;
  }
  if (t.k === 'array') {
    var es = this.size(t.of);
    if (e.k === 'repeat') { var n = this.constant(e.n, null); if (!n || n.v !== t.n) this.fail('wrong length for ' + t.name, e); for (i = 0; i < t.n; i++) this.fill(out, off + i * es, t.of, e.e); return; }
    if (e.k === 'str' && t.of === U8 && e.v.length <= t.n) { out.bytes.set(e.v, off); return; }
    if (e.k !== 'array_lit') this.fail('expected a constant table', e);
    if (e.items.length > t.n) this.fail('too many values for ' + t.name, e);
    e.items.forEach(function (x, i) { self.fill(out, off + i * es, t.of, x); }); return;
  }
  if (t.k === 'slice') {
    var sym, len;
    if (e.k === 'str' && t === STR) { sym = this.string(e.v); len = e.v.length; }
    else if (e.k === 'embed' && t === STR) { var em = this.embed(e); sym = em.sym; len = em.len; }
    else if (e.k === 'array_lit' || e.k === 'repeat') {
      len = e.k === 'repeat' ? this.constant(e.n, null).v : e.items.length; if (len === 0) return;
      var at = array(t.of, len), sub = { size: this.size(at), align: Math.max(4, at.align), relocs: [], bytes: new Uint8Array(this.size(at)) };
      sym = '#' + this.data.size; this.data.set(sym, sub); this.fill(sub, 0, at, e);
    } else if (e.k === 'name' && (cd = this.find(e.name, e.file)) && cd.k === 'const') {
      var ct = this.globalType(cd);
      if (ct.k === 'array' && ct.of === t.of) { sym = this.globalSym(cd); len = ct.n; } else if (ct === t) return this.fill(out, off, t, cd.e); else this.fail('expected ' + t.name, e);
    } else this.fail('expected a constant ' + t.name, e);
    out.relocs.push({ at: off, sym: sym, add: 0 }); dv.setInt32(off + 4, len, true); return;
  }
  var c = this.constant(e, null);
  if (c) {
    if (t.k === 'float' && c.t.k !== 'bool') { if (t === F64) dv.setFloat64(off, c.v, true); else dv.setFloat32(off, c.v, true); return; }
    if (c.t.k === 'float' || (c.t.k === 'bool') !== (t.k === 'bool') || t.k === 'ptr' || t.k === 'fn') this.fail('expected a constant ' + t.name + ', found ' + c.t.name, e);
    if (t.size === 4) dv.setInt32(off, c.v, true); else if (t.size === 2) dv.setInt16(off, c.v, true); else dv.setInt8(off, c.v);
    return;
  }
  if (e.k === 'null' && (t.k === 'ptr' || t.k === 'fn')) return;
  if (e.k === 'name' && t.k === 'fn') {
    var fd = this.find(e.name, e.file);
    if (fd && fd.k === 'fn') { var fi = this.instance(fd, []); if (fi.type !== t) this.fail('expected ' + t.name + ', found ' + fi.type.name, e); out.relocs.push({ at: off, sym: fi.sym, add: 0 }); return; }
  }
  if (e.k === 'addr' && e.e.k === 'name' && t.k === 'ptr') {
    var gd = this.find(e.e.name, e.file);
    if (gd && (gd.k === 'global' || gd.k === 'const')) { if (this.globalType(gd) !== t.to && t.to !== VOID) this.fail('expected ' + t.name, e); out.relocs.push({ at: off, sym: this.globalSym(gd), add: 0 }); return; }
  }
  this.fail('initialiser must be a constant ' + t.name, e);
};

// ---- functions -------------------------------------------------------------------
PP.signature = function (d) { // non-generic
  return this.instance(d, []);
};
PP.instance = function (d, targs) {
  var key = targs.map(function (t) { return t.id; }).join(',');
  if (!d.insts) d.insts = new Map();
  var inst = d.insts.get(key);
  if (inst) return inst;
  var env = new Map(), self = this, names = (d.itparams || []).concat(d.tparams);
  names.forEach(function (n, i) { env.set(n, targs[i]); });
  var base = d.impl ? this.key(d.impl, d.file) : null, it = (d.itparams || []).length;
  function lst(a) { return a.length ? '<' + a.map(full).join(', ') + '>' : ''; }
  var sym = d.impl ? base + lst(targs.slice(0, it)) + '.' + d.name + lst(targs.slice(it)) : this.key(d.name, d.file) + lst(targs);
  var ps = d.params.map(function (p) { return self.type(p.type, env); }), ret = d.ret ? this.type(d.ret, env) : VOID;
  inst = { sym: sym, decl: d, env: env, params: ps, ret: ret, type: fntype(ps, ret), fn: null };
  if (d.insts.size === 2000) this.fail("'" + d.name + "' is needed for 2000 different types; does it call itself with a larger one each time?", d);
  d.insts.set(key, inst); this.queue.push(inst);
  return inst;
};
PP.unify = function (a, t, env, names) { // bind type parameters in syntax a from type t
  var self = this;
  if (a.k === 'named') {
    if (names.has(a.name)) { if (!env.has(a.name) && t !== NULLT) env.set(a.name, t); return; }
    if (t.k === 'struct' && a.args.length && t.decl.name === a.name) a.args.forEach(function (x, i) { self.unify(x, t.args[i], env, names); });
    else if (a.name === 'str') return;
    return;
  }
  if (a.k === 'ptr' && t.k === 'ptr') return this.unify(a.to, t.to, env, names);
  if (a.k === 'slice' && (t.k === 'slice' || t.k === 'array')) return this.unify(a.of, t.of, env, names);
  if (a.k === 'array' && t.k === 'array') return this.unify(a.of, t.of, env, names);
  if (a.k === 'fntype' && t.k === 'fn') { a.params.forEach(function (p, i) { if (t.params[i]) self.unify(p, t.params[i], env, names); }); if (a.ret) this.unify(a.ret, t.ret, env, names); }
};

// Compiles everything reachable from `entry` (plus type checks all plain functions).
PP.compile = function (root, entry) {
  var self = this;
  this.load(root, '', null);
  if (this.names.has('rt_out')) this.hasCore = true;
  this.names.forEach(function (d) {
    if (d.k === 'fn' && !d.tparams.length) self.instance(d, []);
    if (d.k === 'global') self.globalSym(d);
    if (d.k === 'const') { if (!self.constDecl(d) && !(d.e.k === 'str')) self.globalSym(d); }
    if (d.k === 'enumdef') self.enumType(d);
    if (d.k === 'structdef' && !d.tparams.length) self.size(self.structType(d, []));
  });
  this.methods.forEach(function (d) {
    var od = self.find(d.impl, d.file);
    if (!od || (od.k !== 'structdef' && od.k !== 'enumdef')) self.fail("'" + d.impl + "' is not a struct or enum", d);
    if (od.k === 'enumdef' && d.self) self.fail('enum impls can only have functions without self', d);
    if (od.k === 'structdef' && od.tparams.length !== d.itparams.length) self.fail('impl ' + d.impl + ' needs ' + od.tparams.length + ' type parameter(s)', d);
    if (!d.tparams.length && !d.itparams.length) self.instance(d, []);
  });
  var Lower = require('./lowerfn.js').Lower;
  while (this.queue.length) { var i = this.queue.shift(); i.fn = new Lower(this, i).run(); this.fns.push(i.fn); }
  var e = this.names.get(entry);
  if (!e || e.k !== 'fn') this.fail("no function '" + entry + "' to start from (import lib/std.tlw?)");
  return this;
};
module.exports = { Program: Program, ptr: ptr, slice: slice, array: array, fntype: fntype, isInt: isInt, isScalar: isScalar, isAgg: isAgg,
  wrapInt: wrapInt, loadOp: loadOp, storeOp: storeOp, I8: I8, U8: U8, I16: I16, U16: U16, I32: I32, U32: U32, BOOL: BOOL, VOID: VOID,
  F64: F64, F32: F32, NULLT: NULLT, STR: STR };
