'use strict';
// Lowers one function instance to intermediate code. See lower.js for the format.
var L = require('./lower.js');
var ptr = L.ptr, slice = L.slice, array = L.array, isInt = L.isInt, isScalar = L.isScalar, isAgg = L.isAgg, loadOp = L.loadOp, storeOp = L.storeOp;
var I32 = L.I32, U32 = L.U32, U8 = L.U8, BOOL = L.BOOL, VOID = L.VOID, F64 = L.F64, F32 = L.F32, NULLT = L.NULLT, STR = L.STR;
var ALU = { '+': 'add', '-': 'sub', '*': 'mul', '&': 'and', '|': 'or', '^': 'xor', '<<': 'shl' };
var FLT = { '+': 'fadd', '-': 'fsub', '*': 'fmul', '/': 'fdiv' };
var MATH1 = { sqrt: 'fsqrt', floor: 'ffloor', ceil: 'fceil', trunc: 'ftrunc', rint: 'frint' }; Object.setPrototypeOf(MATH1, null);
var NATURAL = { lw: 2, lh: 1, lhu: 1, lb: 0, lbu: 0, fld: 3, flw: 2, sw: 2, sh: 1, sb: 0, fst: 3, fsw: 2 };

function addressed(n, out) { // names whose address is taken somewhere in the body
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { for (var i = 0; i < n.length; i++) addressed(n[i], out); return; }
  if (n.k === 'addr') { var e = n.e; while (e.k === 'field' || e.k === 'index') e = e.e; if (e.k === 'name') out.add(e.name); }
  for (var key in n) if (key !== 'type' && typeof n[key] === 'object') addressed(n[key], out);
}

function Lower(prog, inst) {
  this.p = prog; this.inst = inst; this.env = inst.env; this.d = inst.decl; this.file = inst.decl.file;
  this.fn = { sym: inst.sym, blocks: [], cls: ['i'], slots: [], out: 0, name: inst.sym, file: this.file, line: inst.decl.line, asm: null };
  this.scope = null; this.loops = []; this.line = inst.decl.line; this.cur = null;
  // Made to be looked into (tlw build --look): what each variable holds is also in a place of its own on the stack, and every
  // statement begins with a `hint` that a debugger can replace. vars: a chain, `vis` is its newest visible link (from 1). See look.js.
  this.look = this.fn.look = !!prog.look && !prog.isLib(this.file); this.fn.vars = []; this.vis = 0; this.quiet = this.still = false; this.fn.ret = inst.ret; this.fn.end = inst.decl.endLine || inst.decl.line;
  this.peeked = new Map();             // node -> what peekType found: asked once each, however deep `a ? b : c` are nested
}
var X = Lower.prototype;
X.fail = function (m, n) { this.p.fail(m, n && n.line ? { file: n.file || this.file, line: n.line, col: n.col } : { file: this.file, line: this.line, col: 0 }); };
X.v = function (c) { this.fn.cls.push(c); return this.fn.cls.length - 1; };
X.block = function () { var b = { id: this.fn.blocks.length, ins: [], term: null, live: false, line: this.line }; this.fn.blocks.push(b); return b; };
X.emit = function (o) { o.line = this.line; if (this.cur.live) this.cur.ins.push(o); return o; };
X.op3 = function (op, b, c, cls) { var a = this.v(cls || 'i'); this.emit({ op: op, a: a, b: b, c: c }); return a; };
X.opi = function (op, b, imm) { var a = this.v('i'); this.emit({ op: op, a: a, b: b, imm: imm }); return a; };
X.op2 = function (op, b, cls) { var a = this.v(cls || 'i'); this.emit({ op: op, a: a, b: b }); return a; };
X.li = function (v) { if (v === 0) return 0; var a = this.v('i'); this.emit({ op: 'li', a: a, imm: v | 0 }); return a; };
X.sym = function (s, add) { var a = this.v('i'); this.emit({ op: 'li', a: a, sym: s, add: add | 0 }); return a; };
X.fc = function (v) { var a = this.v('f'); this.emit({ op: 'fconst', a: a, v: v }); return a; };
X.slot = function (size, align) { this.fn.slots.push({ size: Math.max(4, size), align: Math.max(4, align || 4) }); return this.fn.slots.length - 1; };
X.start = function (b) { b.order = this.nstart = (this.nstart || 0) + 1; this.cur = b; };
X.jmp = function (t) { if (this.cur.live) { this.cur.term = { op: 'jmp', t: t, line: this.line }; t.live = true; } this.cur = { ins: [], live: false }; };
X.br = function (cc, a, b, t, f) { if (this.cur.live) { this.cur.term = { op: 'br', cc: cc, a: a, b: b, t: t, f: f, line: this.line }; t.live = f.live = true; } this.cur = { ins: [], live: false }; };
X.stop = function (term) { if (this.cur.live) { term.line = this.line; this.cur.term = term; } this.cur = { ins: [], live: false }; };

// ---- scopes ----
X.push = function () { this.scope = { up: this.scope, names: new Map(), defers: [], depth: this.scope ? this.scope.depth + 1 : 0, vis: this.vis }; return this.scope; };
X.pop = function () { var s = this.scope; if (this.cur.live) this.runDefers(s); this.scope = s.up; this.vis = s.vis; };
// ---- for debuggers ----
X.hint = function () { if (this.look && !this.still && this.cur.live) this.emit({ op: 'hint', a: 0, b: 0, imm: 8, vis: this.vis }); };
X.note = function (name, t, slot, ref) { if (!this.look) return; this.size(t); this.fn.vars.push({ name: name, t: t, slot: slot, ref: !!ref, up: this.vis }); this.vis = this.fn.vars.length; };
X.nul = function (r) { if (this.look && !this.quiet) this.emit({ op: 'chk', a: 0, b: r, note: 1 }); return r; };   // stops at the very place where a null pointer is used
X.shadow = function (l) { // a variable in registers: a copy of it for the debugger
  if (l.at === undefined) return;
  var m = { slot: l.at, off: l.atOff || 0 };
  if (l.t.k === 'slice') { this.storeAt(I32, m, l.r, 0); this.storeAt(I32, m, l.n, 4); } else this.storeAt(l.t, m, l.r);
};
X.follow = function (name, l) { if (this.look) { this.size(l.t); l.at = this.slot(l.t.size, l.t.align); this.note(name, l.t, l.at); } return l; };
X.runDefers = function (s) {
  for (var i = s.defers.length - 1; i >= 0; i--) {
    var save = this.scope, d = s.defers.splice(i); this.scope = s; this.inDefer = true; this.stmt(d[0].s); this.inDefer = false; this.scope = save;
    Array.prototype.push.apply(s.defers, d);
  }
};
X.unwind = function (to) { for (var s = this.scope; s !== to; s = s.up) this.runDefers(s); };
X.local = function (name) { for (var s = this.scope; s; s = s.up) { var x = s.names.get(name); if (x) return x; } return null; };
X.constant = function (e) { var self = this; return this.p.constant(e, this.env, function (n) { return !!self.local(n); }); };
X.type = function (a) { return this.p.type(a, this.env); };
X.size = function (t) { return this.p.size(t, { file: this.file, line: this.line }); };
X.declare = function (name, t, mut, n) {
  // -> location; scalars and slices live in registers unless their address is taken
  if (t === VOID) this.fail("'" + name + "' would have no value (void)", n);
  var loc;
  if (!isAgg(t) && !this.taken.has(name)) {
    loc = { k: 'var', t: t, r: this.v(t.k === 'float' ? 'f' : 'i'), mut: mut, name: name };
    if (t.k === 'slice') loc.n = this.v('i');
    this.follow(name, loc);
  } else { this.size(t); loc = { k: 'm', t: t, slot: this.slot(t.size, t.align), off: 0, mut: mut, name: name }; this.note(name, t, loc.slot); }
  this.scope.names.set(name, loc);
  return loc;
};

// ---- memory ----
X.memArgs = function (o, m, extra) {
  o.imm = m.off + (extra || 0);
  if (m.slot !== undefined) o.slot = m.slot; else if (m.sym !== undefined) o.sym = m.sym; else o.b = m.b;
  return o;
};
X.addr = function (m) { // address of a memory location in a register
  var a;
  if (m.x !== undefined) { var i = m.sh ? this.opi('shli', m.x, m.sh) : m.x; a = this.addr({ b: m.b, slot: m.slot, sym: m.sym, off: m.off }); return this.op3('add', a, i); }
  if (m.slot !== undefined) { a = this.v('i'); this.emit({ op: 'addr', a: a, slot: m.slot, imm: m.off }); return a; }
  if (m.sym !== undefined) return this.sym(m.sym, m.off);
  if (m.off < -8192 || m.off > 8191) return this.op3('add', m.b, this.li(m.off));
  return m.off ? this.opi('addi', m.b, m.off) : m.b;
};
X.loadAt = function (t, m, extra) {
  var op = loadOp(t), a = this.v(t.k === 'float' ? 'f' : 'i');
  if (m.x !== undefined) {
    if (m.sh === NATURAL[op] && !extra) {
      var b = m.b; if (b === undefined || m.off) b = this.addr({ b: m.b, slot: m.slot, sym: m.sym, off: m.off });
      this.emit({ op: op + 'x', a: a, b: b, c: m.x }); return a;
    }
    m = { b: this.addr(m), off: 0 };
  }
  this.emit(this.memArgs({ op: op, a: a }, m, extra)); return a;
};
X.storeAt = function (t, m, r, extra) {
  var op = storeOp(t);
  if (m.x !== undefined) {
    if (m.sh === NATURAL[op] && !extra) {
      var b = m.b; if (b === undefined || m.off) b = this.addr({ b: m.b, slot: m.slot, sym: m.sym, off: m.off });
      this.emit({ op: op + 'x', a: r, b: b, c: m.x }); return;
    }
    m = { b: this.addr(m), off: 0 };
  }
  this.emit(this.memArgs({ op: op, a: r }, m, extra));
};
X.load = function (l) { // location -> value
  var t = l.t;
  if (l.k === 'var') return t.k === 'slice' ? { t: t, k: 's', p: l.r, n: l.n } : { t: t, k: 'r', r: l.r };
  if (isAgg(t)) return l;
  if (t.k === 'slice') { if (l.x !== undefined) l = { k: 'm', t: t, b: this.addr(l), off: 0 }; return { t: t, k: 's', p: this.loadAt(I32, l, 0), n: this.loadAt(I32, l, 4) }; }
  return { t: t, k: 'r', r: this.loadAt(t, l) };
};
X.reg = function (v) { // scalar value -> register
  if (v.k === 'r') return v.r;
  if (v.k === 'c') return v.t.k === 'float' ? this.fc(v.v) : this.li(v.v);
  if (v.k === 'm' && isScalar(v.t)) return this.load(v).r;
  this.fail('expected a simple value, found ' + v.t.name);
};
X.copy = function (dst, src, t) { // struct/array copy between locations
  var n = this.size(t), i;
  if (n === 0) return;
  if (n <= 40 && (t.align >= 4)) {
    if (dst.x !== undefined) dst = { b: this.addr(dst), off: 0 };
    if (src.x !== undefined) src = { b: this.addr(src), off: 0 };
    var rs = []; for (i = 0; i < n; i += 4) rs.push(this.loadAt(I32, src, i));
    for (i = 0; i < n; i += 4) this.storeAt(I32, dst, rs[i >> 2], i);
    return;
  }
  this.emit({ op: 'mcpy', a: this.addr(dst), b: this.addr(src), c: this.li(n) });
};
X.zero = function (m, t) {
  var n = this.size(t), i;
  if (n <= 32 && t.align >= 4) { for (i = 0; i < n; i += 4) this.storeAt(I32, m, 0, i); return; }
  this.emit({ op: 'mset', a: this.addr(m), b: 0, c: this.li(n) });
};
X.store = function (l, v) { this.put(l, v); if (l.at !== undefined) this.shadow(l); };
X.put = function (l, v) { // v already has type l.t
  var t = l.t;
  if (l.k === 'var') {
    if (t.k === 'slice') { // both halves may refer to the old value
      var p = v.p, n = v.n; if (n === l.r) n = this.op2('mov', n);
      this.emit({ op: 'mov', a: l.r, b: p }); this.emit({ op: 'mov', a: l.n, b: n }); return;
    }
    if (t.k === 'float') { this.emit(v.k === 'c' ? { op: 'fconst', a: l.r, v: v.v } : { op: 'fmov', a: l.r, b: this.reg(v) }); return; }
    if (v.k === 'c' && v.v !== 0) { this.emit({ op: 'li', a: l.r, imm: v.v | 0 }); return; }
    this.emit({ op: 'mov', a: l.r, b: this.reg(v) }); return;
  }
  if (isAgg(t)) return this.copy(l, v, t);
  if (t.k === 'slice') { if (l.x !== undefined) l = { k: 'm', t: t, b: this.addr(l), off: 0 }; this.storeAt(I32, l, v.p, 0); this.storeAt(I32, l, v.n, 4); return; }
  this.storeAt(t, l, this.reg(v));
};
X.zeroValue = function (t) {
  if (t.k === 'slice') return { t: t, k: 's', p: 0, n: 0 };
  return { t: t, k: 'c', v: 0 };
};

// ---- conversions ----
X.coerce = function (v, t, n) {
  var f = v.t;
  if (f === t) return v;
  if (isInt(t) && isInt(f)) return this.toInt(v, t);
  if (t.k === 'float') {
    if (isInt(f)) {
      if (v.k === 'c') return { t: t, k: 'c', v: t === F32 ? Math.fround(v.v) : v.v };
      var r = this.op2(f === U32 ? 'futod' : 'fitod', this.reg(v), 'f'); return { t: t, k: 'r', r: t === F32 ? this.op2('fsgl', r, 'f') : r };
    }
    if (f.k === 'float') {
      if (v.k === 'c') return { t: t, k: 'c', v: t === F32 ? Math.fround(v.v) : v.v };
      return { t: t, k: 'r', r: t === F32 ? this.op2('fsgl', this.reg(v), 'f') : this.reg(v) };
    }
  }
  if (f === NULLT && (t.k === 'ptr' || t.k === 'fn')) return { t: t, k: 'c', v: 0 };
  if (f === NULLT && t.k === 'slice') return { t: t, k: 's', p: 0, n: 0 };
  if (t.k === 'ptr' && f.k === 'ptr' && (t.to === VOID || f.to === VOID)) return { t: t, k: 'r', r: this.reg(v) };
  if (t.k === 'slice' && f.k === 'array' && f.of === t.of) return { t: t, k: 's', p: this.addr(v), n: this.li(f.n) };
  this.fail('expected ' + t.name + ', found ' + f.name, n);
};
X.toInt = function (v, t) {
  if (v.k === 'c') return { t: t, k: 'c', v: L.wrapInt(v.v, t) };
  var f = v.t, r = this.reg(v);
  if (t.size === 4 || (f.size < t.size && !(f.signed && !t.signed)) || (f.size === t.size && f.signed === t.signed) || (f.size < t.size && f.signed === t.signed)) return { t: t, k: 'r', r: r };
  if (t.size === 1) return { t: t, k: 'r', r: t.signed ? this.op2('sxb', r) : this.opi('andi', r, 255) };
  return { t: t, k: 'r', r: t.signed ? this.op2('sxh', r) : this.op2('zxh', r) };
};
X.cast = function (v, t, n) {
  var f = v.t, r;
  if (f === t) return v;
  if (isInt(t)) {
    if (f.k === 'float') {
      if (v.k === 'c') { var lo = t === U32 ? 0 : -2147483648, hi = t === U32 ? 4294967295 : 2147483647; return { t: t, k: 'c', v: L.wrapInt(Math.max(lo, Math.min(hi, Math.trunc(v.v) || 0)), t) }; }
      r = this.op2(t === U32 ? 'fdtou' : 'fdtoi', this.reg(v)); return this.toInt({ t: t === U32 ? U32 : I32, k: 'r', r: r }, t);
    }
    if (f.k === 'bool') return v.k === 'c' ? { t: t, k: 'c', v: v.v } : { t: t, k: 'r', r: v.r };
    if (f.k === 'ptr' || f.k === 'fn' || f === NULLT) return this.toInt({ t: U32, k: f === NULLT ? 'c' : 'r', v: 0, r: f === NULLT ? 0 : this.reg(v) }, t);
  }
  if ((t.k === 'ptr' || t.k === 'fn') && (isInt(f) || f.k === 'ptr' || f.k === 'fn')) return v.k === 'c' ? { t: t, k: 'c', v: v.v } : { t: t, k: 'r', r: this.reg(v) };
  if (t.k === 'slice' && f.k === 'slice') this.fail('cannot reinterpret a slice; use slice_of(p as *T, n)', n);
  return this.coerce(v, t, n);
};

// ---- lvalues ----
X.writable = function (l, n) { if (l.k === 'var' && !l.mut) this.fail("'" + l.name + "' cannot be assigned (declare it with var)", n); };
// Returns a location or null when the expression is not one.
X.lval = function (e) {
  var l, t, b, f;
  switch (e.k) {
    case 'name':
      l = this.local(e.name); if (l) return l;
      var d = this.p.find(e.name, e.file);
      if (d && (d.k === 'global' || (d.k === 'const' && !this.p.constDecl(d)))) {
        t = this.p.globalType(d);
        if (d.k === 'const' && t.k === 'slice') return null;
        return { k: 'm', t: t, sym: this.p.globalSym(d), off: 0, mut: d.k === 'global' };
      }
      return null;
    case 'deref':
      b = this.expr(e.e); if (b.t.k !== 'ptr') this.fail('cannot dereference ' + b.t.name, e);
      if (b.t.to === VOID) this.fail('cannot dereference *void', e);
      this.size(b.t.to); return { k: 'm', t: b.t.to, b: this.nul(this.reg(b)), off: 0, mut: true };
    case 'field':
      b = this.lval(e.e) || this.expr(e.e);
      if (b.k === 'var' && b.t.k === 'slice') { if (e.name === 'len') return { k: 'var', t: I32, r: b.n, mut: b.mut, name: e.name, at: b.at, atOff: 4 }; if (e.name === 'ptr') return { k: 'var', t: ptr(b.t.of), r: b.r, mut: b.mut, name: e.name, at: b.at }; }
      if (b.k === 'm' && b.t.k === 'slice' && (e.name === 'len' || e.name === 'ptr')) {
        if (b.x !== undefined) b = { k: 'm', t: b.t, b: this.addr(b), off: 0 };
        return { k: 'm', t: e.name === 'len' ? I32 : ptr(b.t.of), b: b.b, slot: b.slot, sym: b.sym, off: b.off + (e.name === 'len' ? 4 : 0), mut: true };
      }
      if (b.t.k === 'ptr') { t = b.t.to; b = { k: 'm', t: t, b: this.nul(this.reg(b.k === 'var' || b.k === 'm' ? this.load(b) : b)), off: 0 }; }
      if (b.t.k !== 'struct') { if (b.k === 's' || b.t.k === 'array' && e.name === 'len') { this.had = { e: e, v: b }; return null; } this.fail((b.t.k === 'ptr' ? 'pointer to pointer' : b.t.name) + " has no field '" + e.name + "'", e); }
      f = this.p.fields(b.t).get(e.name);
      if (!f) this.fail(b.t.name + " has no field '" + e.name + "'", e);
      return { k: 'm', t: f.t, b: b.b, slot: b.slot, sym: b.sym, off: b.off + f.off, mut: true };
    case 'index':
      b = this.lval(e.e) || this.expr(e.e); t = b.t;
      if (t.k !== 'array' && t.k !== 'slice' && t.k !== 'ptr') this.fail('cannot index ' + t.name, e);
      if (t.k !== 'array') b = b.k === 'var' || b.k === 'm' ? this.load(b) : b;
      var iv = this.expr(e.i, I32); if (!isInt(iv.t)) this.fail('index must be an integer, found ' + iv.t.name, e.i);
      var el = t.k === 'ptr' ? t.to : t.of, es = this.size(el);
      if (el === VOID) this.fail('cannot index *void', e);
      if (t.k === 'array' && b.x !== undefined) b = { k: 'm', t: t, b: this.addr(b), off: 0 };
      if (iv.k === 'c' && t.k === 'array') {
        if (iv.v < 0 || iv.v >= t.n) this.fail('index ' + iv.v + ' is outside ' + t.name, e.i);
        return { k: 'm', t: el, b: b.b, slot: b.slot, sym: b.sym, off: b.off + iv.v * es, mut: true };
      }
      var i = this.reg(iv);
      if (t.k === 'slice') { this.emit({ op: 'chk', a: i, b: b.n }); b = { b: b.p, off: 0 }; }
      else if (t.k === 'array') this.emit({ op: 'chk', a: i, b: this.li(t.n) });
      else b = { b: this.nul(this.reg(b)), off: 0 };
      if (iv.k === 'c' && Math.abs(iv.v * es) < 1 << 24) return { k: 'm', t: el, b: b.b, slot: b.slot, sym: b.sym, off: b.off + iv.v * es, mut: true };
      var sh = es === 1 ? 0 : es === 2 ? 1 : es === 4 ? 2 : es === 8 ? 3 : -1;
      // indexed addressing only for single values: struct fields and nested elements need a plain address
      if (sh >= 0 && el.k !== 'struct' && el.k !== 'array') return { k: 'm', t: el, b: b.b, slot: b.slot, sym: b.sym, off: b.off, x: i, sh: sh, mut: true };
      return { k: 'm', t: el, b: this.op3('add', this.addr({ b: b.b, slot: b.slot, sym: b.sym, off: b.off }), this.scale(i, es)), off: 0, mut: true };
  }
  return null;
};
X.scale = function (r, n) {
  if (n === 1) return r;
  if ((n & (n - 1)) === 0) return this.opi('shli', r, 31 - Math.clz32(n));
  return n < 8192 ? this.opi('muli', r, n) : this.op3('mul', r, this.li(n));
};

// ---- expressions ----
X.truth = function (v, n) { if (v.t.k !== 'bool' && !isInt(v.t) && v.t.k !== 'ptr' && v.t.k !== 'fn') this.fail('expected a condition, found ' + v.t.name, n); };
X.cond = function (e, t, f) {
  if (e.k === 'logic') {
    var m = this.block();
    if (e.op === '&&') this.cond(e.l, m, f); else this.cond(e.l, t, m);
    this.start(m); return this.cond(e.r, t, f);
  }
  if (e.k === 'un' && e.op === '!') return this.cond(e.e, f, t);
  this.line = e.line;
  if (e.k === 'bin') { var c = this.compare(e, true); if (c) { if (c.k === 'c') return this.jmp(c.v ? t : f); return this.br(c.cc, c.a, c.b, t, f); } }
  var v = this.expr(e); this.truth(v, e);
  if (v.k === 'c') return this.jmp(v.v ? t : f);
  this.br('bne', this.reg(v), 0, t, f);
};
var CC = { '==': 'beq', '!=': 'bne', '<': 'blt', '>=': 'bge' };
// Comparison operators. For branches returns {cc,a,b}; otherwise a bool value.
X.compare = function (e, branch) {
  var op = e.op;
  if (['==', '!=', '<', '<=', '>', '>='].indexOf(op) < 0) return null;
  var k = this.constant(e); if (k) return { t: BOOL, k: 'c', v: k.v };
  var a = this.expr(e.l), b = this.expr(e.r, a.t), eq = op === '==' || op === '!=', r, self = this;
  this.line = e.line;
  function flag(r, neg) { return branch ? { cc: neg ? 'beq' : 'bne', a: r, b: 0 } : { t: BOOL, k: 'r', r: neg ? self.opi('xori', r, 1) : r }; }
  if (a.t === STR && b.t === STR && eq) {
    if (!this.p.names.has('str_eq')) this.fail('comparing strings needs lib/core.tlw', e);
    return flag(this.callSym(this.p.names.get('str_eq'), [a, b]).r, op === '!=');
  }
  if (a.t.k === 'float' || b.t.k === 'float') {
    a = this.reg(this.coerce(a, F64, e)); b = this.reg(this.coerce(b, F64, e));
    if (op === '>' || op === '>=') { r = a; a = b; b = r; op = op === '>' ? '<' : '<='; }
    r = this.v('i'); this.emit({ op: op === '<' ? 'flt' : op === '<=' ? 'fle' : 'feq', a: r, b: a, c: b });
    return flag(r, op === '!=');
  }
  var ok = isInt(a.t) && isInt(b.t) || a.t.k === 'bool' && b.t.k === 'bool' && eq || (a.t.k === 'ptr' || a.t === NULLT || a.t.k === 'fn') && (b.t.k === 'ptr' || b.t === NULLT || b.t.k === 'fn') &&
    (a.t === b.t || a.t === NULLT || b.t === NULLT || a.t.to === VOID || b.t.to === VOID);
  if (!ok) this.fail('cannot compare ' + a.t.name + ' with ' + b.t.name, e);
  var uns = !isInt(a.t) && a.t.k !== 'bool';
  if (isInt(a.t) && !eq) uns = this.unsignedPair(a, b, op, e);
  a = this.reg(a); b = this.reg(b);
  if (op === '>' || op === '<=') { r = a; a = b; b = r; op = op === '>' ? '<' : '>='; }
  if (branch) return { cc: CC[op] + (uns && !eq ? 'u' : ''), a: a, b: b };
  if (eq) return { t: BOOL, k: 'r', r: this.op3(op === '==' ? 'seq' : 'sne', a, b) };
  if (op === '<') return { t: BOOL, k: 'r', r: this.op3(uns ? 'sltu' : 'slt', a, b) };
  return { t: BOOL, k: 'r', r: this.op3(uns ? 'sleu' : 'sle', b, a) };
};
X.unsignedPair = function (a, b, op, e) {
  var au = a.t === U32, bu = b.t === U32;
  if (au === bu) return au;
  // smaller unsigned types fit either way; literals adapt
  if (a.ut || b.ut) { var c = a.ut ? a : b, o = a.ut ? b : a; if (o.t === U32 || c.t === U32) { if (c.v < 0) this.fail("'" + op + "' between u32 and a negative number", e); return true; } }
  if ((a.t.size < 4 && !a.t.signed) || (b.t.size < 4 && !b.t.signed)) return true;
  this.fail("'" + op + "' mixes signed and unsigned (" + a.t.name + ', ' + b.t.name + '); cast one side', e);
};
X.arith = function (op, a, b, e) {
  if (a.k === 'c' && b.k === 'c' && (isInt(a.t) || a.t.k === 'float') && (isInt(b.t) || b.t.k === 'float')) { var f = this.p.fold(op, a, b, e); return { t: f.t, k: 'c', v: f.v, ut: f.ut }; }
  var es, r;
  if (a.t.k === 'ptr' && isInt(b.t) && (op === '+' || op === '-')) {
    es = a.t.to === VOID ? 1 : this.size(a.t.to);
    if (b.k === 'c') return { t: a.t, k: 'r', r: this.op3('add', this.reg(a), this.li(op === '+' ? b.v * es : -b.v * es)) };
    return { t: a.t, k: 'r', r: this.op3(ALU[op], this.reg(a), this.scale(this.reg(b), es)) };
  }
  if (a.t.k === 'ptr' && b.t === a.t && op === '-') {
    es = this.size(a.t.to); r = this.op3('sub', this.reg(a), this.reg(b));
    return { t: I32, k: 'r', r: es === 1 ? r : (es & (es - 1)) === 0 ? this.opi('sari', r, 31 - Math.clz32(es)) : this.op3('div', r, this.li(es)) };
  }
  if ((a.t.k === 'float' && (isInt(b.t) || b.t.k === 'float')) || (b.t.k === 'float' && isInt(a.t))) {
    if (!FLT[op]) this.fail("'" + op + "' does not work on floats", e);
    var x = this.reg(this.coerce(a, F64, e)), y = this.reg(this.coerce(b, F64, e));
    return { t: F64, k: 'r', r: this.op3(FLT[op], x, y, 'f') };
  }
  if (a.t.k === 'bool' && b.t.k === 'bool' && (op === '&' || op === '|' || op === '^')) return { t: BOOL, k: 'r', r: this.op3(ALU[op], this.reg(a), this.reg(b)) };
  if (!isInt(a.t) || !isInt(b.t)) this.fail("'" + op + "' does not work on " + a.t.name + ' and ' + b.t.name, e);
  var t = a.t === U32 || b.t === U32 ? U32 : I32;
  if (op === '<<' || op === '>>') t = a.t === U32 ? U32 : I32;
  else if (a.ut && !b.ut) t = b.t === U32 ? U32 : I32; else if (b.ut && !a.ut) t = a.t === U32 ? U32 : I32;
  if (op === '/' || op === '%') {
    if (this.unsignedPair(a, b, op, e)) t = a.t === U32 || b.t === U32 ? U32 : I32;
    var u = t === U32;
    if (b.k === 'c' && b.v > 0 && (b.v & (b.v - 1)) === 0) {
      var sh = 31 - Math.clz32(b.v), ar = this.reg(a);
      if (u) return { t: t, k: 'r', r: op === '/' ? this.opi('shri', ar, sh) : this.op3('and', ar, this.li(b.v - 1)) };
      if (sh === 0) return op === '/' ? { t: t, k: 'r', r: ar } : { t: t, k: 'c', v: 0 };
      var bias = this.opi('shri', this.opi('sari', ar, 31), 32 - sh), s = this.op3('add', ar, bias);
      if (op === '/') return { t: t, k: 'r', r: this.opi('sari', s, sh) };
      return { t: t, k: 'r', r: this.op3('sub', ar, this.opi('shli', this.opi('sari', s, sh), sh)) };
    }
    return { t: t, k: 'r', r: this.op3((op === '/' ? 'div' : 'rem') + (u ? 'u' : ''), this.reg(a), this.reg(b)) };
  }
  if (op === '>>') return { t: t, k: 'r', r: this.op3(t === U32 ? 'shr' : 'sar', this.reg(a), this.reg(b)) };
  if (op === '*' && b.k === 'c' && b.v > 0 && (b.v & (b.v - 1)) === 0) return { t: t, k: 'r', r: this.opi('shli', this.reg(a), 31 - Math.clz32(b.v)) };
  return { t: t, k: 'r', r: this.op3(ALU[op], this.reg(a), this.reg(b)) };
};
X.temp = function (t) { this.size(t); return { k: 'm', t: t, slot: this.slot(t.size, t.align), off: 0 }; };
X.string = function (bytes) { return { t: STR, k: 's', p: bytes.length ? this.sym(this.p.string(bytes), 0) : 0, n: this.li(bytes.length) }; };

// Evaluates e; `want` is only a hint for literals.
X.expr = function (e, want) {
  this.line = e.line;
  var c = this.constant(e), v, t, l, r, self = this;
  if (c) return { t: c.t, k: 'c', v: c.v, ut: c.ut };
  switch (e.k) {
    case 'null': return { t: NULLT, k: 'c', v: 0 };
    case 'str': return this.string(e.v);
    case 'embed': r = this.p.embed(e); return { t: STR, k: 's', p: this.sym(r.sym, 0), n: this.li(r.len) };
    case 'name':
      l = this.lval(e); if (l) return this.load(l);
      var d = this.p.find(e.name, e.file);
      if (!d) this.fail("unknown name '" + e.name + "'", e);
      if (d.k === 'fn') {
        if (d.tparams.length && !e.targs) {
          if (!want || want.k !== 'fn') this.fail("'" + e.name + "' is generic; give its types with ::<...>", e);
          var env = new Map(), names = new Set(d.tparams);
          d.params.forEach(function (p, i) { if (want.params[i]) self.p.unify(p.type, want.params[i], env, names); });
          if (d.ret) this.p.unify(d.ret, want.ret, env, names);
          v = this.p.instance(d, d.tparams.map(function (n) { if (!env.has(n)) self.fail("cannot infer '" + n + "' for " + e.name, e); return env.get(n); }));
        } else v = this.p.instance(d, (e.targs || []).map(function (a) { return self.type(a); }));
        return { t: v.type, k: 'r', r: this.sym(v.sym, 0) };
      }
      if (d.k === 'const') { // constant slice
        t = this.p.globalType(d);
        if (d.e.k === 'str') return this.string(d.e.v);
        if (d.e.k === 'embed') return this.expr(d.e);
        l = { k: 'm', t: t, sym: this.p.globalSym(d), off: 0 }; return this.load(l);
      }
      this.fail("'" + e.name + "' is a type, not a value", e); break;
    case 'field':
      l = this.had && this.had.e === e ? null : this.lval(e); if (l) return this.load(l);
      v = this.had.v; this.had = null;                       // lval has worked it out already: a call must not happen twice
      if (v.t.k === 'array' && e.name === 'len') return { t: I32, k: 'c', v: v.t.n };
      if (v.k === 's') { if (e.name === 'len') return { t: I32, k: 'r', r: v.n }; if (e.name === 'ptr') return { t: ptr(v.t.of), k: 'r', r: v.p }; }
      this.fail(v.t.name + " has no field '" + e.name + "'", e); break;
    case 'index': case 'deref': return this.load(this.lval(e));
    case 'range': return this.range(e);
    case 'addr':
      if (e.e.k === 'name' && !this.local(e.e.name)) { d = this.p.find(e.e.name, e.e.file); if (d && d.k === 'fn') return this.expr(e.e, want); }
      v = this.quiet; this.quiet = true; l = this.lval(e.e); this.quiet = v;      // an address may be worked out from null, too
      if (!l || l.k === 'var') this.fail(l ? "cannot take the address of '" + (e.e.name || 'this') + "'" : 'cannot take the address of a temporary value', e);
      return { t: ptr(l.t), k: 'r', r: this.addr(l) };
    case 'un':
      v = this.expr(e.e);
      if (e.op === '!') { this.truth(v, e); return { t: BOOL, k: 'r', r: this.opi('seqi', this.reg(v), 0) }; }
      if (v.t.k === 'float' && e.op === '-') return { t: F64, k: 'r', r: this.op2('fneg', this.reg(v), 'f') };
      if (!isInt(v.t)) this.fail("'" + e.op + "' does not work on " + v.t.name, e);
      return { t: this.p.promote(v.t), k: 'r', r: e.op === '-' ? this.op3('sub', 0, this.reg(v)) : this.opi('xori', this.reg(v), -1) };
    case 'bin':
      v = this.compare(e, false); if (v) return v;
      l = this.expr(e.l); r = this.expr(e.r); this.line = e.line; return this.arith(e.op, l, r, e);
    case 'logic':
      var y = this.block(), n = this.block(), z = this.block(); r = this.v('i');
      this.cond(e, y, n);
      this.start(y); this.emit({ op: 'li', a: r, imm: 1 }); this.jmp(z);
      this.start(n); this.emit({ op: 'mov', a: r, b: 0 }); this.jmp(z);
      this.start(z); return { t: BOOL, k: 'r', r: r };
    case 'cond': return this.ternary(e, want);
    case 'as': t = this.type(e.type); return this.cast(this.expr(e.e, t), t, e);
    case 'call': return this.call(e, want);
    case 'struct': t = this.type(e.type); if (t.k !== 'struct') this.fail(t.name + ' is not a struct', e); l = this.temp(t); this.into(l, e); return l;
    case 'array_lit':
      if (want && (want.k === 'slice' || want.k === 'array')) t = want.of;
      else { if (!e.items.length) this.fail('cannot tell the type of an empty array literal', e); t = this.peekType(e.items[0]); }
      l = this.temp(array(t, want && want.k === 'array' ? want.n : e.items.length)); this.into(l, e); return l;
    case 'repeat':
      c = this.constant(e.n); if (!c) this.fail('repeat count must be constant', e);
      l = this.temp(array(want && (want.k === 'array' || want.k === 'slice') ? want.of : this.peekType(e.e), c.v)); this.into(l, e); return l;
    case 'new':
      t = this.type(e.type); r = this.alloc(this.li(this.size(t)), e);
      if (e.init) this.into({ k: 'm', t: t, b: r, off: 0 }, e.init, true);
      return { t: ptr(t), k: 'r', r: r };
    case 'newarr':
      t = this.type(e.of); n = this.reg(this.coerce(this.expr(e.n, I32), I32, e.n));
      if (!this.p.names.has('rt_alloc_array')) this.fail('new needs lib/std.tlw', e);
      r = this.callSym(this.p.names.get('rt_alloc_array'), [{ t: I32, k: 'r', r: n }, { t: I32, k: 'c', v: this.size(t) }]).r;
      return { t: slice(t), k: 's', p: r, n: n };
  }
  this.fail('cannot use this expression here', e);
};
X.peekType = function (e) { // type of a literal element without generating code
  var known = this.peeked.get(e); if (known) return known;
  var save = this.cur, cls = this.fn.cls.length, slots = this.fn.slots.length, blocks = this.fn.blocks.length;
  this.cur = { ins: [], live: false }; var t = this.expr(e).t; this.cur = save;
  this.fn.cls.length = cls; this.fn.slots.length = slots; this.fn.blocks.length = blocks;
  this.peeked.set(e, t); return t;
};
X.alloc = function (n, e) {
  if (!this.p.names.has('rt_alloc')) this.fail('new needs lib/std.tlw', e);
  return this.callSym(this.p.names.get('rt_alloc'), [{ t: I32, k: 'r', r: n }]).r;
};
X.range = function (e) {
  var b = this.lval(e.e) || this.expr(e.e), t = b.t, p, n;
  if (t.k === 'array') { p = this.addr(b); n = this.li(t.n); }
  else { b = b.k === 'var' || b.k === 'm' ? this.load(b) : b; if (t.k === 'slice') { p = b.p; n = b.n; } else if (t.k === 'ptr') { p = this.reg(b); if (!e.hi) this.fail('slicing a pointer needs an upper bound', e); } else this.fail('cannot slice ' + t.name, e); }
  var el = t.k === 'ptr' ? t.to : t.of, es = this.size(el), lo = e.lo ? this.coerce(this.expr(e.lo, I32), I32, e.lo) : { t: I32, k: 'c', v: 0 };
  var hi = e.hi ? this.coerce(this.expr(e.hi, I32), I32, e.hi) : null, h = hi ? this.reg(hi) : n, l = this.reg(lo);
  this.line = e.line;
  if (t.k !== 'ptr') {
    // 0 <= lo <= hi <= len, using index < length + 1
    if (hi) this.emit({ op: 'chk', a: h, b: this.opi('addi', n, 1) });
    if (l !== 0) this.emit({ op: 'chk', a: l, b: this.opi('addi', h, 1) });
  }
  if (l === 0) return { t: slice(el), k: 's', p: p, n: h };
  return { t: slice(el), k: 's', p: this.op3('add', p, lo.k === 'c' ? this.li(lo.v * es) : this.scale(l, es)), n: this.op3('sub', h, l) };
};
X.ternary = function (e, want) {
  var a = this.block(), b = this.block(), z = this.block(), c = this.constant(e.c), self = this;
  if (c) return this.expr(c.v ? e.a : e.b, want);
  // settle the common type first
  var ta = want && (isAgg(want) || want.k === 'slice' || want.k === 'ptr') ? want : null, tb;
  if (!ta) {
    ta = this.peekType(e.a); tb = this.peekType(e.b);
    var ca = this.constant(e.a), cb = this.constant(e.b);
    if (ta === NULLT) ta = tb; else if (ta.k === 'array') ta = slice(ta.of);
    else if (isInt(ta) && tb.k === 'float') ta = F64;
    else if (isInt(ta) && isInt(tb) && ta !== tb) ta = ca && ca.ut && !(cb && cb.ut) ? tb : cb && cb.ut ? ta : (ta === U32 || tb === U32 ? U32 : I32);
    if (ta === NULLT) this.fail('cannot tell the type of this expression', e);
  }
  var save = this.scope, out;
  if (isAgg(ta)) out = this.temp(ta); else { out = { k: 'var', t: ta, r: this.v(ta.k === 'float' ? 'f' : 'i'), mut: true }; if (ta.k === 'slice') out.n = this.v('i'); }
  this.cond(e.c, a, b);
  this.start(a); this.store(out, this.coerce(this.expr(e.a, ta), ta, e.a)); this.jmp(z);
  this.start(b); this.store(out, this.coerce(this.expr(e.b, ta), ta, e.b)); this.jmp(z);
  this.start(z); return this.load(out);
};
// Evaluates e straight into fresh memory (nothing in e can refer to it).
X.into = function (l, e, zeroed) {
  var t = l.t, self = this, es, i;
  this.line = e.line;
  if (t.k === 'struct' && e.k === 'struct') {
    var et = this.type(e.type); if (et !== t) this.fail('expected ' + t.name + ', found ' + et.name, e);
    var fs = this.p.fields(t), seen = new Set();
    e.fields.forEach(function (f) {
      if (!fs.has(f.name)) self.fail(t.name + " has no field '" + f.name + "'", f);
      if (seen.has(f.name)) self.fail("field '" + f.name + "' given twice", f); seen.add(f.name);
    });
    if (!zeroed && seen.size < fs.size) this.zero(l, t);
    e.fields.forEach(function (f) { var d = fs.get(f.name); self.into({ k: 'm', t: d.t, b: l.b, slot: l.slot, sym: l.sym, off: l.off + d.off }, f.e); });
    return;
  }
  if (t.k === 'array' && e.k === 'array_lit') {
    es = this.size(t.of);
    if (e.items.length > t.n) this.fail('too many values for ' + t.name, e);
    if (e.items.length < t.n && !zeroed) this.zero(l, t);
    e.items.forEach(function (x, i) { self.into({ k: 'm', t: t.of, b: l.b, slot: l.slot, sym: l.sym, off: l.off + i * es }, x); });
    return;
  }
  if (t.k === 'array' && e.k === 'repeat') {
    var n = this.constant(e.n); if (!n || n.v !== t.n) this.fail('expected ' + t.name, e);
    var v = this.coerce(this.expr(e.e, t.of), t.of, e.e); es = this.size(t.of);
    if (v.k === 'c' && v.v === 0 && !Object.is(v.v, -0)) { if (!zeroed) this.zero(l, t); return; }
    if (es === 1) { this.emit({ op: 'mset', a: this.addr(l), b: this.reg(v), c: this.li(t.n) }); return; }
    if (es === 4 && t.of.k !== 'float') { this.emit({ op: 'msetw', a: this.addr(l), b: this.reg(v), c: this.li(t.n) }); return; }
    if (t.n > 64) this.fail('repeat this large needs a 1- or 4-byte element; use a loop', e);
    for (i = 0; i < t.n; i++) this.store({ k: 'm', t: t.of, b: l.b, slot: l.slot, sym: l.sym, off: l.off + i * es }, v);
    return;
  }
  if (t.k === 'struct' && e.k === 'call') { var r = this.call(e, t, l); if (r !== l) this.store(l, this.coerce(r, t, e)); return; }
  this.store(l, this.coerce(this.expr(e, t), t, e));
};

// ---- calls ----
// args: values already of the parameter types
X.callSym = function (d, args) { var i = this.p.instance(d, []); return this.invoke(i.type, { sym: i.sym }, args.map(function (a, k) { return a; }), null); };
X.invoke = function (ft, target, args, dest) {
  var ia = [], fa = [], off = 0, self = this, ret = ft.ret, retMem = null, late = [];
  function int(r) { if (ia.length < 8) ia.push(r); else { late.push({ op: 'sw', a: r, out: off }); off += 4; } }
  if (isAgg(ret)) { retMem = dest || this.temp(ret); int(this.addr(retMem)); }
  args.forEach(function (v, i) {
    var t = ft.params[i];
    if (t.k === 'float') { var r = self.reg(v); if (fa.length < 8) fa.push(r); else { off = (off + 7) & -8; late.push({ op: 'fst', a: r, out: off }); off += 8; } }
    else if (t.k === 'slice') { int(v.p); int(v.n); }
    else if (isAgg(t)) { var m = v; if (!v.fresh) { m = self.temp(t); self.copy(m, v, t); } int(self.addr(m)); }
    else int(self.reg(v));
  });
  late.forEach(function (o) { self.emit(o); });
  this.fn.out = Math.max(this.fn.out, (off + 7) & -8);
  var o = { op: 'call', ia: ia, fa: fa, r0: -1, r1: -1, rf: -1 };
  if (target.sym) o.sym = target.sym; else o.t = target.r;
  var out = null;
  if (ret.k === 'float') { o.rf = this.v('f'); out = { t: ret, k: 'r', r: o.rf }; }
  else if (ret.k === 'slice') { o.r0 = this.v('i'); o.r1 = this.v('i'); out = { t: ret, k: 's', p: o.r0, n: o.r1 }; }
  else if (retMem) { out = retMem; }
  else if (ret !== VOID) { o.r0 = this.v('i'); out = { t: ret, k: 'r', r: o.r0 }; }
  else out = { t: VOID, k: 'void' };
  this.emit(o);
  return out;
};
X.args = function (ps, es, n, what) {
  var self = this;
  if (ps.length !== es.length) this.fail(what + ' takes ' + ps.length + ' argument(s), not ' + es.length, n);
  return es.map(function (e, i) { var v = self.coerce(self.expr(e, ps[i]), ps[i], e); return v; });
};
X.callFn = function (d, targs, e, self0, dest, want) { // call a declared function or method
  var self = this, names = (d.itparams || []).concat(d.tparams), es = e.args, ps = d.params, extra = self0 ? 1 : 0, inst, vals;
  if (ps.length !== es.length + extra) this.fail("'" + d.name + "' takes " + (ps.length - extra) + ' argument(s), not ' + es.length, e);
  if (names.length === targs.length) {
    inst = this.p.instance(d, targs);
    vals = es.map(function (x, i) { var t = inst.params[i + extra]; return self.coerce(self.expr(x, t), t, x); });
  } else { // infer
    var env = new Map(), set = new Set(names);
    targs.forEach(function (t, i) { env.set(names[i], t); });
    if (want && d.ret && want !== NULLT) { var tmp = new Map(env); this.p.unify(d.ret, want, tmp, set); }
    vals = es.map(function (x, i) {
      var hint = null; // a parameter type that is already fully known helps literals and function names
      try { hint = self.p.type(ps[i + extra].type, env); } catch (err) { hint = null; }
      var v = self.expr(x, hint); self.p.unify(ps[i + extra].type, v.t, env, set); return v;
    });
    if (want && d.ret) this.p.unify(d.ret, want, env, set);
    inst = this.p.instance(d, names.map(function (n) { if (!env.has(n)) self.fail("cannot infer type '" + n + "' for " + d.name + '; write ' + d.name + '::<...>(...)', e); return env.get(n); }));
    vals = vals.map(function (v, i) { return self.coerce(v, inst.params[i + extra], es[i]); });
  }
  if (self0) vals.unshift(self0);
  this.line = e.line;
  return this.invoke(inst.type, { sym: inst.sym }, vals, dest);
};
X.call = function (e, want, dest) {
  var f = e.f, d, v = null, self = this, t;
  if (f.k === 'name' && !this.local(f.name)) {
    d = this.p.find(f.name, f.file);
    if (d && d.k === 'fn') return this.callFn(d, (f.targs || []).map(function (a) { return self.type(a); }), e, null, dest, want);
    if (!d) { v = this.builtin(f.name, e, want); if (v) return v; this.fail("unknown function '" + f.name + "'", f); }
  }
  if (f.k === 'field') {
    if (f.e.k === 'name' && !this.local(f.e.name)) {
      d = this.p.find(f.e.name, f.e.file);
      if (d && (d.k === 'structdef' || d.k === 'enumdef')) {
        var m = this.p.methods.get(this.p.key(d.name, d.file) + '.' + f.name);
        if (!m) this.fail("'" + d.name + "' has no function '" + f.name + "'", f);
        if (m.self) this.fail("'" + f.name + "' needs a value: x." + f.name + '(...)', f);
        return this.callFn(m, (f.targs || []).map(function (a) { return self.type(a); }), e, null, dest, want);
      }
    }
    var b = this.lval(f.e) || this.expr(f.e), st = b.t, recv = null;
    if (st.k === 'ptr' && st.to.k === 'struct') { st = st.to; m = 1; } else m = 0;
    if (st.k === 'struct') {
      var md = this.p.methods.get(this.p.key(st.decl.name, st.decl.file) + '.' + f.name);
      if (md) {
        if (!md.self) this.fail("'" + f.name + "' has no self; call it as " + st.decl.name + '.' + f.name, f);
        recv = { t: ptr(st), k: 'r', r: m ? this.reg(b.k === 'var' || b.k === 'm' ? this.load(b) : b) : this.addr(b) };
        return this.callFn(md, st.args.concat((f.targs || []).map(function (a) { return self.type(a); })), e, recv, dest, want);
      }
      var fd = this.p.fields(st).get(f.name);
      if (!fd) this.fail(st.name + " has no method or field '" + f.name + "'", f);
      // a function stored in a field; the object was already evaluated above
      if (m) b = { b: this.reg(b.k === 'var' || b.k === 'm' ? this.load(b) : b), off: 0 };
      v = this.load({ k: 'm', t: fd.t, b: b.b, slot: b.slot, sym: b.sym, off: b.off + fd.off });
    } else this.fail(st.name + " has no method '" + f.name + "'", f);
  }
  if (!v) v = this.expr(f);
  if (v.t.k !== 'fn') this.fail('cannot call a value of type ' + v.t.name, e);
  var target = this.reg(v), vals = this.args(v.t.params, e.args, e, 'this function');
  this.line = e.line;
  return this.invoke(v.t, { r: target }, vals, dest);
};
X.core = function (name, n) { var d = this.p.names.get(name); if (!d) this.fail('this needs lib/core.tlw (' + name + ')', n); return d; };
// Two steps, so that arguments which print something themselves don't get mixed in.
X.formatPrep = function (es) {
  var self = this;
  return es.map(function (x) {
    var fn, v;
    self.line = x.line;
    if (x.k === 'call' && x.f.k === 'name' && (x.f.name === 'hex' || x.f.name === 'ch') && x.args.length === 1 && !self.p.find(x.f.name, x.f.file))
      return [self.core(x.f.name === 'hex' ? 'fmt_hex' : 'fmt_char', x), self.cast(self.expr(x.args[0]), U32, x)];
    v = self.expr(x);
    if (v.t === STR) fn = 'fmt_str';
    else if (v.t.k === 'array' && v.t.of === U8) { v = self.coerce(v, STR, x); fn = 'fmt_str'; }
    else if (v.t === U32) fn = 'fmt_uint';
    else if (isInt(v.t)) { fn = 'fmt_int'; v = self.coerce(v, I32, x); }
    else if (v.t.k === 'float') { fn = 'fmt_f64'; v = self.coerce(v, F64, x); }
    else if (v.t.k === 'bool') fn = 'fmt_bool';
    else if (v.t.k === 'ptr' || v.t.k === 'fn' || v.t === NULLT) { fn = 'fmt_hex'; v = self.cast(v, U32, x); }
    else self.fail('cannot print a ' + v.t.name, x);
    return [self.core(fn, x), v];
  });
};
X.formatEmit = function (sb, list) { var self = this; list.forEach(function (p) { self.callSym(p[0], [sb, p[1]]); }); };
X.builtin = function (name, e, want) {
  var a = e.args, self = this, v, w, t, r;
  function need(n) { if (a.length !== n) self.fail(name + ' takes ' + n + ' argument(s), not ' + a.length, e); }
  function int(i) { var x = self.expr(a[i], I32); if (!isInt(x.t)) self.fail('expected an integer, found ' + x.t.name, a[i]); return x; }
  function flo(i) { return self.reg(self.coerce(self.expr(a[i], F64), F64, a[i])); }
  function pt(i) { var x = self.expr(a[i]); if (x.t.k === 'array') x = self.coerce(x, slice(x.t.of), a[i]); if (x.k === 's') return x.p; if (x.t.k !== 'ptr' && x.t !== NULLT) self.fail('expected a pointer, found ' + x.t.name, a[i]); return self.reg(x); }
  var V = { t: VOID, k: 'void' };
  switch (name) {
    case 'slice_of': need(2); v = this.expr(a[0]); if (v.t.k !== 'ptr') this.fail('slice_of needs a pointer', a[0]); return { t: slice(v.t.to), k: 's', p: this.reg(v), n: this.reg(int(1)) };
    case 'min': case 'max':
      need(2); v = this.expr(a[0], want); w = this.expr(a[1], want);
      if (v.k === 'c' && w.k === 'c') return (name === 'min') === (v.v <= w.v) ? v : w;
      if (v.t.k === 'float' || w.t.k === 'float') return { t: F64, k: 'r', r: this.op3('f' + name, this.reg(this.coerce(v, F64, a[0])), this.reg(this.coerce(w, F64, a[1])), 'f') };
      if (!isInt(v.t) || !isInt(w.t)) this.fail(name + ' needs numbers', e);
      if (this.unsignedPair(v, w, name, e) && (v.t === U32 || w.t === U32)) {
        var x = this.reg(v), y = this.reg(w), c = this.op3('sltu', x, y); r = this.v('i');
        this.emit({ op: 'sel', a: r, b: c, c: name === 'min' ? x : y, d: name === 'min' ? y : x }); return { t: U32, k: 'r', r: r };
      }
      return { t: I32, k: 'r', r: this.op3(name, this.reg(v), this.reg(w)) };
    case 'abs':
      need(1); v = this.expr(a[0], want);
      if (v.t.k === 'float') return { t: F64, k: 'r', r: this.op2('fabs', this.reg(v), 'f') };
      if (!isInt(v.t)) this.fail('abs needs a number', e);
      r = this.reg(v); return { t: I32, k: 'r', r: this.op3('max', r, this.op3('sub', 0, r)) };
    case 'sqrt': case 'floor': case 'ceil': case 'trunc': case 'rint': need(1); return { t: F64, k: 'r', r: this.op2(MATH1[name], flo(0), 'f') };
    case 'clz': case 'ctz': case 'popcount': need(1); return { t: I32, k: 'r', r: this.op2(name === 'popcount' ? 'popc' : name, this.reg(int(0))) };
    case 'rotl': need(2); v = this.reg(int(0)); return { t: U32, k: 'r', r: this.op3('rotl', v, this.reg(int(1))) };
    case 'mulhu': case 'mulh': need(2); v = this.reg(int(0)); return { t: name === 'mulh' ? I32 : U32, k: 'r', r: this.op3(name, v, this.reg(int(1))) };
    case 'to_int32': need(1); return { t: I32, k: 'r', r: this.op2('fdtoim', flo(0)) };
    case 'f64_lo': case 'f64_hi': need(1); return { t: U32, k: 'r', r: this.op2(name === 'f64_lo' ? 'fgetlo' : 'fgethi', flo(0)) };
    case 'f64_make': need(2); v = this.reg(int(0)); return { t: F64, k: 'r', r: this.op3('fmake', v, this.reg(int(1)), 'f') };
    case 'memcopy': need(3); v = pt(0); w = pt(1); this.emit({ op: 'mcpy', a: v, b: w, c: this.reg(int(2)) }); return V;
    case 'memfill': case 'memfill32': need(3); v = pt(0); w = this.reg(int(1)); this.emit({ op: name === 'memfill' ? 'mset' : 'msetw', a: v, b: w, c: this.reg(int(2)) }); return V;
    case 'free':
      need(1); v = this.expr(a[0]); if (v.k !== 's' && v.t.k !== 'ptr' && v.t !== NULLT) this.fail('free needs a pointer or slice', a[0]);
      this.callSym(this.core('rt_free', e), [{ t: ptr(U8), k: 'r', r: v.k === 's' ? v.p : this.reg(v) }]); return V;
    case 'assert':
      need(1); var ok = this.block(), bad = this.block(); this.cond(a[0], ok, bad);
      this.start(bad); this.panic(e, [{ k: 'str', v: Buffer.from('assertion failed: ' + this.text(a[0])), line: e.line, file: e.file }]); this.start(ok); return V;
    case 'panic': this.panic(e, a); return V;
    case 'print': case 'println':
      w = this.formatPrep(a); v = this.callSym(this.core('rt_out', e), []); this.formatEmit(v, w);
      if (name === 'println') this.callSym(this.core('fmt_char', e), [v, { t: U32, k: 'c', v: 10 }]);
      this.callSym(this.core('rt_out_done', e), []); return V;
    case 'format':
      if (!a.length) this.fail('format needs a *StrBuf first', e);
      v = this.expr(a[0]); if (v.t.k !== 'ptr' || v.t.to.name !== 'StrBuf') this.fail('format needs a *StrBuf first, found ' + v.t.name, a[0]);
      w = this.formatPrep(a.slice(1)); this.formatEmit({ t: v.t, k: 'r', r: this.reg(v) }, w); return V;
    case 'hash_of':
      need(1); v = this.expr(a[0]);
      if (v.t === STR) return this.callSym(this.core('str_hash', e), [v]);
      if (!isInt(v.t) && v.t.k !== 'ptr' && v.t.k !== 'bool') this.fail('cannot hash a ' + v.t.name, a[0]);
      r = this.op3('mul', this.reg(v), this.li(0x9E3779B1 | 0)); return { t: U32, k: 'r', r: this.op3('xor', r, this.opi('shri', r, 15)) };
    case 'sys':
      var n = this.constant(a[0] || e); if (!n) this.fail('the system call number must be constant', e); if ((n.v | 0) < 0 || (n.v | 0) > 65535) this.fail('the number of a system call goes from 0 to 65535', e);
      v = a.slice(1).reduce(function (o, x) { var q = self.expr(x); if (q.t.k === 'array') q = self.coerce(q, slice(q.t.of), x); if (q.k === 's') o.push(q.p, q.n); else if (q.t.k === 'float' || isAgg(q.t)) self.fail('system calls take integers, pointers and slices', x); else o.push(self.reg(q)); return o; }, []);
      if (v.length > 8) this.fail('too many system call arguments', e);
      r = this.v('i'); this.emit({ op: 'call', sys: n.v, ia: v, fa: [], r0: r, r1: -1, rf: -1 }); return { t: I32, k: 'r', r: r };
    case 'port_in': need(1); return { t: I32, k: 'r', r: this.opi('in', this.reg(int(0)), 0) };
    case 'port_out': need(2); v = this.reg(int(0)); w = this.expr(a[1]); this.emit({ op: 'out', a: this.reg(w), b: v, imm: 0 }); return V;
    case 'sreg_read': need(1); r = this.v('i'); n = this.constant(a[0]); if (!n) this.fail('register number must be constant', e); this.emit({ op: 'rds', a: r, imm: n.v }); return { t: I32, k: 'r', r: r };
    case 'sreg_write': need(2); n = this.constant(a[0]); if (!n) this.fail('register number must be constant', e); v = this.expr(a[1]); this.emit({ op: 'wrs', a: this.reg(v), imm: n.v }); return V;
    case 'code_changed': need(2); v = this.reg(this.cast(this.expr(a[0]), U32, e)); this.emit({ op: 'fencei', a: v, b: this.reg(int(1)) }); return V;
    case 'mem_hint': need(3); n = this.constant(a[2]); v = this.reg(this.cast(this.expr(a[0]), U32, e)); this.emit({ op: 'hint', a: v, b: this.reg(int(1)), imm: n.v }); return V;
    case 'stack_pointer': need(0); r = this.v('i'); this.emit({ op: 'getsp', a: r }); return { t: U32, k: 'r', r: r };
  }
  return null;
};
X.text = function (e) { var s = (this.p.src[e.file] || '').split('\n')[e.line - 1] || ''; return s.trim().replace(/^assert\s*\(/, '').replace(/\)\s*;.*$/, ''); };
X.panic = function (n, es) {
  var list = this.formatPrep(es);
  this.formatEmit(this.callSym(this.core('rt_panic_begin', n), [this.string(Buffer.from(n.file + ':' + n.line + ': '))]), list);
  this.callSym(this.core('rt_panic_end', n), []);
  this.stop({ op: 'trap' });
};

// ---- statements ----
X.body = function (b) { this.push(); for (var i = 0; i < b.body.length; i++) this.stmt(b.body[i]); this.pop(); };
var HEADED = { block: true, 'while': true, defer: true };     // the others begin with a hint
X.stmt = function (s) {
  var t, l, v, r, a, b, z, self = this;
  this.line = s.line;
  if (this.look && !HEADED[s.k]) this.hint();
  switch (s.k) {
    case 'block': return this.body(s);
    case 'expr': v = this.expr(s.e); return;
    case 'var':
      if (this.scope.names.has(s.name)) this.fail("'" + s.name + "' is already declared in this block", s);
      if (s.type) t = this.type(s.type);
      if (!s.e) { l = this.declare(s.name, t, s.mut, s); if (isAgg(t)) this.zero(l, t); else this.store(l, this.zeroValue(t)); return; }
      if (s.e.k === 'array_lit' && !t) t = array(this.peekType(s.e.items[0] || s), s.e.items.length);
      if (s.e.k === 'repeat' && !t) { v = this.constant(s.e.n); if (!v) this.fail('repeat count must be constant', s.e); t = array(this.peekType(s.e.e), v.v); }
      if (s.e.k === 'struct' && !t) t = this.type(s.e.type);
      if (t && isAgg(t)) { // build in place; the name is not visible inside its own initialiser
        this.size(t); var m = { k: 'm', t: t, slot: this.slot(t.size, t.align), off: 0, mut: s.mut, name: s.name };
        this.into(m, s.e); this.scope.names.set(s.name, m); this.note(s.name, t, m.slot); return;
      }
      v = this.expr(s.e, t);
      if (!t) { t = v.t; if (t === NULLT) this.fail("give '" + s.name + "' a type", s); if (t === F32) t = F64; if (t.k === 'int' && t.size < 4 && v.k === 'c' && v.ut) t = I32; }
      v = this.coerce(v, t, s.e);
      l = this.declare(s.name, t, s.mut, s); this.store(l, v); return;
    case 'assign':
      l = this.lval(s.l); if (!l) this.fail('cannot assign to this', s.l);
      if (s.l.k === 'name' && l.k === 'm' && l.mut === false) this.fail("'" + s.l.name + "' cannot be assigned", s.l);
      this.writable(l, s.l);
      if (!s.op) {
        v = this.coerce(this.expr(s.r, l.t), l.t, s.r);
        this.line = s.line; this.store(l, v); return;
      }
      if (l.k === 'm' && l.x !== undefined && l.sh !== NATURAL[loadOp(l.t)]) l = { k: 'm', t: l.t, b: this.addr(l), off: 0 };
      if (isAgg(l.t) || l.t.k === 'slice') this.fail("'" + s.op + "=' does not work on " + l.t.name, s);
      a = this.load(l); b = this.expr(s.r, l.t); this.line = s.line;
      this.store(l, this.coerce(l.t.k === 'float' || a.t.k === 'ptr' || a.t.k === 'bool' ? this.arith(s.op, a, b, s) : this.compound(s, a, b), l.t, s)); return;
    case 'if':
      a = this.block(); b = s.b ? this.block() : null; z = this.block();
      this.cond(s.c, a, b || z);
      this.start(a); this.body(s.a); this.jmp(z);
      if (b) { this.start(b); if (s.b.k === 'if') { this.push(); this.stmt(s.b); this.pop(); } else this.body(s.b); this.jmp(z); }
      this.start(z); return;
    case 'while':
      a = this.block(); b = this.block(); z = this.block();
      this.jmp(a); this.start(a); if (s.c) { this.hint(); this.cond(s.c, b, z); } else this.jmp(b);
      this.loop(s, a, z, b); this.jmp(a); this.start(z); return;
    case 'cfor':
      this.push(); r = this.still; this.still = true; if (s.init) this.stmt(s.init); this.still = r;
      a = this.block(); b = this.block(); var c = this.block(); z = this.block();
      this.jmp(a); this.start(a); if (s.c) { this.hint(); this.cond(s.c, b, z); } else this.jmp(b);
      this.loop(s, c, z, b); this.jmp(c); this.start(c); this.still = true; if (s.step) this.stmt(s.step); this.still = r; this.jmp(a);
      this.start(z); this.pop(); return;
    case 'range_for':
      v = this.expr(s.a, I32); r = this.expr(s.b, I32);
      if (!isInt(v.t) || !isInt(r.t)) this.fail('a range needs integers', s);
      t = v.ut || r.ut ? (v.ut ? r.t : v.t) : v.t; t = this.p.promote(t); if (this.unsignedPair(v, r, '..', s) && t !== U32 && (v.t === U32 || r.t === U32)) t = U32;
      this.push();
      var end = r.k === 'c' ? this.li(r.v) : this.op2('mov', this.reg(r)), i = this.v('i'), ge = t === U32 ? 'bgeu' : 'bge', first = this.reg(v);
      this.emit({ op: 'mov', a: i, b: first });
      l = { k: 'var', t: t, r: i, mut: false, name: s.name }; this.scope.names.set(s.name, l); this.follow(s.name, l);
      if (this.taken.has(s.name)) this.fail('cannot take the address of a loop variable', s);
      a = this.block(); b = this.block(); c = this.block(); z = this.block();
      this.jmp(a); this.start(a); this.shadow(l); this.hint();
      if (s.inc) this.br(ge, end, i, b, z); else this.br(ge, i, end, z, b);
      this.loop(s, c, z, b); this.jmp(c); this.start(c);
      if (s.inc) { var d = this.block(); this.br('beq', i, end, z, d); this.start(d); }
      this.emit({ op: 'addi', a: i, b: i, imm: 1 }); this.jmp(a);
      this.start(z); this.pop(); return;
    case 'each': return this.each(s);
    case 'match': return this.match(s);
    case 'return': return this.ret(s);
    case 'break': case 'continue':
      if (this.inDefer && !this.loops.length) this.fail(s.k + ' inside defer', s);
      for (i = this.loops.length - 1; i >= 0; i--) if (!s.label || this.loops[i].label === s.label) break;
      if (i < 0) this.fail(s.label ? "no loop is labelled '" + s.label + "'" : s.k + ' outside a loop', s);
      l = this.loops[i]; if (this.cur.live) this.unwind(l.scope); this.jmp(s.k === 'break' ? l.brk : l.cont); return;
    case 'defer': if (this.inDefer) this.fail('defer inside defer', s); this.scope.defers.push(s); return;
  }
  this.fail('unexpected statement', s);
};
X.compound = function (s, a, b) {
  // `x op= y` keeps the type of x, so mixed signs are fine: y is converted first
  if (a.t.k === 'int' && a.t.size === 4 && isInt(b.t) && s.op !== '<<' && s.op !== '>>') { var ut = b.ut; b = this.toInt(b, a.t); b.ut = ut; }
  return this.arith(s.op, a, b, s);
};
X.loop = function (s, cont, brk, body) {
  this.loops.push({ label: s.label, cont: cont, brk: brk, scope: this.scope });
  this.start(body); this.body(s.body); this.loops.pop();
};
X.each = function (s) {
  var v = this.lval(s.e) || this.expr(s.e), t = v.t, p, n;
  if (t.k === 'array') { p = this.addr(v); n = this.li(t.n); }
  else { v = v.k === 'var' || v.k === 'm' ? this.load(v) : v; if (t.k !== 'slice') this.fail('cannot loop over ' + t.name + (t.k === 'struct' ? ' (did you mean .items()?)' : ''), s.e); p = this.op2('mov', v.p); n = this.op2('mov', v.n); }
  var es = this.size(t.of), i = this.v('i'), a = this.block(), b = this.block(), c = this.block(), z = this.block(), l;
  this.emit({ op: 'mov', a: i, b: 0 }); this.push();
  this.jmp(a); this.start(a); this.hint(); this.br('bge', i, n, z, b); this.start(b);
  if (s.index) { l = { k: 'var', t: I32, r: i, mut: false, name: s.index }; this.scope.names.set(s.index, l); this.follow(s.index, l); this.shadow(l); }
  var q = this.v('i'); var at = (es === 1 || es === 2 || es === 4 || es === 8) && t.of.k !== 'struct' && t.of.k !== 'array' ? { k: 'm', t: t.of, b: p, off: 0, x: i, sh: 31 - Math.clz32(es) } : { k: 'm', t: t.of, b: this.op3('add', p, this.scale(i, es)), off: 0 };
  if (s.ref) { l = this.declare(s.name, ptr(t.of), false, s); this.store(l, { t: ptr(t.of), k: 'r', r: this.addr(at) }); }
  else { l = this.declare(s.name, t.of, false, s); this.store(l, this.load(at)); }
  this.loops.push({ label: s.label, cont: c, brk: z, scope: this.scope }); this.body(s.body); this.loops.pop();
  this.jmp(c); this.start(c); this.emit({ op: 'addi', a: i, b: i, imm: 1 }); this.jmp(a);
  this.start(z); this.pop();
};
X.match = function (s) {
  var v = this.expr(s.e), z = this.block(), def = s.def ? this.block() : z, self = this;
  if (v.t.k === 'bool') v = this.cast(v, I32, s);
  var bodies = s.arms.map(function () { return self.block(); });
  if (v.t === STR) {
    // group by length first, then compare contents
    var groups = new Map(), order = [];
    v = { t: STR, k: 's', p: v.p, n: v.n };
    s.arms.forEach(function (arm, i) {
      arm.pats.forEach(function (p) {
        var bytes = p.lo.k === 'str' ? p.lo.v : null;
        if (!bytes && p.lo.k === 'name') { var cd = self.p.find(p.lo.name, p.lo.file); if (cd && cd.k === 'const' && cd.e.k === 'str') bytes = cd.e.v; }
        if (!bytes || p.hi) self.fail('expected a string constant', p.lo);
        if (!groups.has(bytes.length)) { groups.set(bytes.length, []); order.push(bytes.length); }
        groups.get(bytes.length).push([bytes, bodies[i]]);
      });
    });
    var gb = new Map(); order.forEach(function (n) { gb.set(n, self.block()); });
    this.select(v.n, order.map(function (n) { return { lo: n, hi: n, b: gb.get(n) }; }), def, false);
    order.forEach(function (n) {
      self.start(gb.get(n));
      groups.get(n).forEach(function (g, i, all) {
        var next = i + 1 < all.length ? self.block() : def;
        if (n === 0) self.jmp(g[1]);
        else self.br('bne', self.callSym(self.core('rt_same', s), [{ t: ptr(U8), k: 'r', r: v.p }, { t: ptr(U8), k: 'r', r: self.sym(self.p.string(g[0]), 0) }, { t: I32, k: 'c', v: n }]).r, 0, g[1], next);
        if (next !== def) self.start(next);
      });
    });
  } else {
    if (!isInt(v.t)) this.fail('match works on integers, enums and strings, not ' + v.t.name, s.e);
    var uns = v.t === U32, cases = [], r = this.op2('mov', this.reg(v));
    s.arms.forEach(function (arm, i) {
      arm.pats.forEach(function (p) {
        var lo = self.constant(p.lo), hi = p.hi ? self.constant(p.hi) : lo;
        if (!lo || !hi || lo.t.k === 'float' || hi.t.k === 'float') self.fail('match patterns must be constant integers', p.lo);
        lo = uns ? lo.v >>> 0 : lo.v | 0; hi = uns ? hi.v >>> 0 : hi.v | 0; if (p.hi && !p.inc) hi--;
        if (hi < lo) self.fail('empty range', p.lo);
        cases.push({ lo: lo, hi: hi, b: bodies[i], n: p.lo });
      });
    });
    var seen = new Map(); cases.forEach(function (c) { if (c.lo === c.hi) { if (seen.has(c.lo)) self.fail('this value was already matched on line ' + seen.get(c.lo), c.n); seen.set(c.lo, c.n.line); } });
    this.select(r, cases, def, uns);
  }
  s.arms.forEach(function (arm, i) { self.start(bodies[i]); self.push(); self.stmt(arm.body); self.pop(); self.jmp(z); });
  if (s.def) { this.start(def); this.push(); this.stmt(s.def); this.pop(); this.jmp(z); }
  this.start(z);
};
X.select = function (r, cases, def, uns) { // dispatch an integer to the first matching case
  var self = this, lo = Infinity, hi = -Infinity;
  cases.forEach(function (c) { lo = Math.min(lo, c.lo); hi = Math.max(hi, c.hi); });
  if (cases.length >= 4 && hi - lo < Math.min(2048, cases.length * 8 + 32)) {
    var table = new Array(hi - lo + 1).fill(def);
    for (var i = cases.length - 1; i >= 0; i--) for (var k = cases[i].lo; k <= cases[i].hi; k++) table[k - lo] = cases[i].b;
    if (!this.cur.live) { this.cur = { ins: [], live: false }; return; }
    var x = lo === 0 ? r : this.op3('add', r, this.li(-lo | 0));
    table.forEach(function (b) { b.live = true; }); def.live = true;
    this.stop({ op: 'switch', a: x, table: table, def: def }); return;
  }
  cases.forEach(function (c) {
    var next = self.block();
    if (c.lo === c.hi) self.br('beq', r, self.li(c.lo | 0), c.b, next);
    else if (c.hi - c.lo === 4294967295) self.jmp(c.b);
    else { var d = c.lo === 0 ? r : self.op3('add', r, self.li(-c.lo | 0)); self.br('bltu', d, self.li(c.hi - c.lo + 1), c.b, next); }
    self.start(next);
  });
  this.jmp(def);
};
X.ret = function (s) {
  var t = this.inst.ret, v = null, vals = [], f = -1;
  if (this.inDefer) this.fail('return inside defer', s);
  if (s.e) {
    if (t === VOID) this.fail('this function returns nothing', s.e);
    if (isAgg(t)) {
      if (this.anyDefers() || (s.e.k !== 'call' && s.e.k !== 'struct')) { v = this.coerce(this.expr(s.e, t), t, s.e); this.copy(this.retLoc, v, t); }
      else { var tmp = this.temp(t); this.into(tmp, s.e); this.copy(this.retLoc, tmp, t); }
    } else {
      v = this.coerce(this.expr(s.e, t), t, s.e);
      if (t.k === 'slice') vals = this.anyDefers() ? [this.op2('mov', v.p), this.op2('mov', v.n)] : [v.p, v.n];
      else if (t.k === 'float') f = this.anyDefers() ? this.op2('fmov', this.reg(v), 'f') : this.reg(v);
      else vals = [this.anyDefers() ? this.op2('mov', this.reg(v)) : this.reg(v)];
    }
  } else if (t !== VOID) this.fail('return needs a ' + t.name, s);
  if (this.cur.live) this.unwind(null);
  this.stop({ op: 'ret', vals: vals, f: f });
};
X.anyDefers = function () { for (var s = this.scope; s; s = s.up) if (s.defers.length) return true; return false; };

X.run = function () {
  var d = this.d, self = this, inst = this.inst;
  if (d.asm) {
    var items = require('./asm.js').parse(d.body.v, function (n) { var c = self.p.find(n, d.file); if (c && c.k === 'const') { c = self.p.constDecl(c); if (c) return c.v; } return undefined; }, d.file + ':' + d.name);
    items.forEach(function (it) {
      if (it.sym === undefined) return;
      var g = self.p.find(it.sym, d.file); if (!g) self.fail("unknown name '" + it.sym + "' in asm", d);
      it.sym = g.k === 'fn' ? self.p.instance(g, []).sym : self.p.globalSym(g);
    });
    this.fn.asm = items; return this.fn;
  }
  this.taken = new Set(); addressed(d.body, this.taken);
  this.cur = this.block(); this.cur.live = true; this.push();
  // incoming arguments
  var ni = 0, nf = 0, off = 0;
  function int(name) {
    var r = self.v('i');
    if (ni < 8) self.emit({ op: 'param', a: r, n: ni++ }); else { self.emit({ op: 'lw', a: r, inarg: off }); off += 4; }
    return r;
  }
  var pend = [];
  if (isAgg(inst.ret)) { this.size(inst.ret); this.retLoc = { k: 'm', t: inst.ret, b: int(), off: 0 }; }
  d.params.forEach(function (p, i) {
    var t = inst.params[i], r;
    if (self.scope.names.has(p.name)) self.fail("duplicate parameter '" + p.name + "'", p);
    if (t === VOID) self.fail('a parameter cannot be void', p);
    self.size(t);
    if (isAgg(t)) { r = int(); self.scope.names.set(p.name, { k: 'm', t: t, b: r, off: 0, mut: true, name: p.name }); pend.push([p, t, null, r]); return; }
    var v;
    if (t.k === 'slice') { var q = int(); v = { t: t, k: 's', p: q, n: int() }; }
    else if (t.k === 'float') { r = self.v('f'); if (nf < 8) self.emit({ op: 'param', a: r, n: nf++, f: true }); else { off = (off + 7) & -8; self.emit({ op: 'fld', a: r, inarg: off }); off += 8; } v = { t: t, k: 'r', r: r }; }
    else v = { t: t, k: 'r', r: int() };
    pend.push([p, t, v]);
  });
  pend.forEach(function (x) {
    if (!x[2]) { if (self.look) { var s = self.slot(4, 4); self.storeAt(I32, { slot: s, off: 0 }, x[3]); self.note(x[0].name, x[1], s, true); } return; }
    var l = self.declare(x[0].name, x[1], true, x[0]); self.store(l, x[2]); });
  this.line = d.line;
  this.body(d.body);
  this.line = d.endLine;
  if (this.cur.live) {
    this.hint();
    if (inst.ret !== VOID) this.p.fail("'" + d.name + "' can end without returning a " + inst.ret.name, { file: this.file, line: d.endLine });
    this.stop({ op: 'ret', vals: [], f: -1 });
  }
  // lay blocks out in the order their code was generated
  this.fn.blocks = this.fn.blocks.filter(function (b) { return b.live; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  return this.fn;
};
module.exports = { Lower: Lower };
