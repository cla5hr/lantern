'use strict';
// Optimiser, inliner, register allocator and code emitter for the intermediate code
// produced by lowerfn.js, plus the linker.
var isa = require('../host/isa.js'), asm = require('./asm.js');
var fits14 = asm.fits14, fits19 = asm.fits19;
var KINDS = { mov: 'Ii', li: 'I', fconst: 'F', addr: 'I', getsp: 'I' };
isa.T.forEach(function (t) { if (!KINDS[t[1]]) KINDS[t[1]] = t[3]; });
var F4 = ['a', 'b', 'c', 'd'];
var MEM = {}; ['lw', 'lh', 'lhu', 'lb', 'lbu', 'sw', 'sh', 'sb', 'fld', 'fst', 'flw', 'fsw'].forEach(function (x) { MEM[x] = true; });
var IMPURE = { call: 1, sw: 1, sh: 1, sb: 1, fst: 1, fsw: 1, swx: 1, shx: 1, sbx: 1, fstx: 1, fswx: 1, chk: 1, mcpy: 1, mset: 1, msetw: 1, div: 1, divu: 1, rem: 1, remu: 1,
  'in': 1, out: 1, rds: 1, wrs: 1, fencei: 1, hint: 1, wfi: 1 };

function kindsOf(x) { return x.op === 'param' ? (x.f ? 'F' : 'I') : KINDS[x.op]; }
// Calls use(reg, setter) for every register read.
function eachUse(x, use) {
  if (x.op === 'call') {
    for (var i = 0; i < x.ia.length; i++) { var n = use(x.ia[i], 'i'); if (n !== undefined) x.ia[i] = n; }
    for (i = 0; i < x.fa.length; i++) { n = use(x.fa[i], 'f'); if (n !== undefined) x.fa[i] = n; }
    if (x.t !== undefined) { n = use(x.t, 'i'); if (n !== undefined) x.t = n; }
    return;
  }
  var k = kindsOf(x);
  for (i = 0; i < k.length; i++) {
    var c = k.charCodeAt(i); if (c < 97) continue;
    var r = x[F4[i]]; if (r === undefined) continue;
    n = use(r, k[i]); if (n !== undefined) x[F4[i]] = n;
  }
}
function eachDef(x, def) {
  if (x.op === 'call') { if (x.r0 > 0) def(x.r0, 'i'); if (x.r1 > 0) def(x.r1, 'i'); if (x.rf > 0) def(x.rf, 'f'); return; }
  var k = kindsOf(x); if (k.charCodeAt(0) < 97) def(x.a, k[0] === 'F' ? 'f' : 'i');
}
function termUse(t, use) {
  var n;
  if (t.op === 'br') { n = use(t.a, 'i'); if (n !== undefined) t.a = n; n = use(t.b, 'i'); if (n !== undefined) t.b = n; }
  else if (t.op === 'switch') { n = use(t.a, 'i'); if (n !== undefined) t.a = n; }
  else if (t.op === 'ret') { t.vals = t.vals.map(function (r) { var m = use(r, 'i'); return m === undefined ? r : m; }); if (t.f > 0) { n = use(t.f, 'f'); if (n !== undefined) t.f = n; } }
}
function succs(t) { return t.op === 'jmp' ? [t.t] : t.op === 'br' ? [t.t, t.f] : t.op === 'switch' ? t.table.concat([t.def]) : []; }
function retarget(t, map) {
  if (t.t) t.t = map(t.t); if (t.op === 'br') t.f = map(t.f);
  if (t.op === 'switch') { t.table = t.table.map(map); t.def = map(t.def); }
}

// ---- cleanup and local simplification --------------------------------------------
function cleanFlow(fn) {
  function follow(b) { var n = 0; while (b.ins.length === 0 && b.term.op === 'jmp' && b.term.t !== b && n++ < 50) b = b.term.t; return b; }
  fn.blocks.forEach(function (b) { retarget(b.term, follow); if (b.term.op === 'br' && b.term.t === b.term.f) b.term = { op: 'jmp', t: b.term.t, line: b.term.line }; });
  var seen = new Set(), stack = [fn.blocks[0]], preds = new Map();
  while (stack.length) { var b = stack.pop(); if (seen.has(b)) continue; seen.add(b); succs(b.term).forEach(function (s) { preds.set(s, (preds.get(s) || 0) + 1); stack.push(s); }); }
  fn.blocks = fn.blocks.filter(function (b) { return seen.has(b); });
  var gone = new Set();
  fn.blocks.forEach(function (b) {
    if (gone.has(b)) return;
    while (b.term.op === 'jmp' && preds.get(b.term.t) === 1 && b.term.t !== b && b.term.t !== fn.blocks[0]) {
      var t = b.term.t; gone.add(t); b.ins = b.ins.concat(t.ins); b.term = t.term;
    }
  });
  if (gone.size) fn.blocks = fn.blocks.filter(function (b) { return !gone.has(b); });
}
var COMM = { add: 1, mul: 1, and: 1, or: 1, xor: 1, seq: 1, sne: 1 };
var IMM = { and: 'andi', or: 'ori', xor: 'xori', shl: 'shli', shr: 'shri', sar: 'sari', seq: 'seqi', sne: 'snei', slt: 'slti', sltu: 'sltui' };
function foldInt(op, a, b) {
  switch (op) {
    case 'add': return (a + b) | 0; case 'sub': return (a - b) | 0; case 'mul': return Math.imul(a, b); case 'and': return a & b; case 'or': return a | b;
    case 'xor': return a ^ b; case 'shl': return a << (b & 31); case 'shr': return (a >>> (b & 31)) | 0; case 'sar': return a >> (b & 31);
    case 'seq': return a === b ? 1 : 0; case 'sne': return a !== b ? 1 : 0; case 'slt': return a < b ? 1 : 0; case 'sltu': return a >>> 0 < b >>> 0 ? 1 : 0;
    case 'sle': return a <= b ? 1 : 0; case 'sleu': return a >>> 0 <= b >>> 0 ? 1 : 0; case 'min': return Math.min(a, b); case 'max': return Math.max(a, b);
  }
  return null;
}
var FROMI = { addi: 'add', muli: 'mul', andi: 'and', ori: 'or', xori: 'xor', shli: 'shl', shri: 'shr', sari: 'sar', seqi: 'seq', snei: 'sne', slti: 'slt', sltui: 'sltu' };

function simplify(fn) {
  var n = fn.cls.length, defs = new Int32Array(n), global = new Array(n), changed = false;
  fn.blocks.forEach(function (b) { b.ins.forEach(function (x) { eachDef(x, function (r) { defs[r]++; }); }); });
  function single(r) { return r === 0 || defs[r] === 1; }
  function describe(x) { // value of x.a in terms of other registers
    switch (x.op) {
      case 'mov': return { k: 'copy', r: x.b };
      case 'fmov': return { k: 'copy', r: x.b };
      case 'li': return x.sym !== undefined ? { k: 'sym', sym: x.sym, add: x.add | 0 } : { k: 'const', v: x.imm | 0 };
      case 'addi': return { k: 'add', r: x.b, v: x.imm };
      case 'addr': return { k: 'slot', slot: x.slot, v: x.imm | 0 };
    }
    return null;
  }
  fn.blocks.forEach(function (b) { b.ins.forEach(function (x) { if (x.a !== undefined && defs[x.a] === 1) { var d = describe(x); if (d && (d.r === undefined || single(d.r))) global[x.a] = d; } }); });
  fn.blocks.forEach(function (b) {
    var local = new Map(), users = new Map();
    function val(r) { if (r === 0) return { k: 'const', v: 0 }; return local.get(r) || global[r] || null; }
    function root(r) { for (var i = 0; i < 20; i++) { var v = r === 0 ? null : val(r); if (v && v.k === 'copy') r = v.r; else if (v && v.k === 'const' && v.v === 0 && fn.cls[r] === 'i') return 0; else return r; } return r; }
    function con(r) { var v = val(r); return v && v.k === 'const' ? v.v : null; }
    function kill(r) { local.delete(r); var u = users.get(r); if (u) { u.forEach(function (q) { var v = local.get(q); if (v && v.r === r) local.delete(q); }); users.delete(r); } }
    var out = [];
    b.ins.forEach(function (x) {
      eachUse(x, function (r) { var q = root(r); if (q !== r) { changed = true; return q; } });
      var op = x.op, cb, cc, v;
      if (FROMI[op] && (cb = con(x.b)) !== null) { x = { op: 'li', a: x.a, imm: foldInt(FROMI[op], cb, x.imm), line: x.line, file: x.file }; op = 'li'; changed = true; }
      if (x.c !== undefined && kindsOf(x) === 'Iii' && !MEM[op.slice(0, -1)]) {
        cb = con(x.b); cc = con(x.c);
        var f = cb !== null && cc !== null ? foldInt(op, cb, cc) : null;
        if (f !== null) x = { op: 'li', a: x.a, imm: f, line: x.line, file: x.file };
        else {
          if (cb !== null && cc === null && COMM[op]) { v = x.b; x.b = x.c; x.c = v; cc = cb; cb = null; }
          if (cc !== null) {
            if (op === 'add' && fits14(cc)) x = { op: 'addi', a: x.a, b: x.b, imm: cc, line: x.line, file: x.file };
            else if (op === 'sub' && fits14(-cc)) x = { op: 'addi', a: x.a, b: x.b, imm: -cc, line: x.line, file: x.file };
            else if (op === 'mul' && cc > 0 && (cc & (cc - 1)) === 0) x = { op: 'shli', a: x.a, b: x.b, imm: 31 - Math.clz32(cc), line: x.line, file: x.file };
            else if (op === 'mul' && fits14(cc)) x = { op: 'muli', a: x.a, b: x.b, imm: cc, line: x.line, file: x.file };
            else if (op === 'shl' || op === 'shr' || op === 'sar') x = { op: IMM[op], a: x.a, b: x.b, imm: cc & 31, line: x.line, file: x.file };
            else if (IMM[op] && fits14(cc)) x = { op: IMM[op], a: x.a, b: x.b, imm: cc, line: x.line, file: x.file };
            else if (op === 'sle' && fits14(cc) && cc < 8191) x = { op: 'slti', a: x.a, b: x.b, imm: cc + 1, line: x.line, file: x.file };
            else if (op === 'sleu' && cc >= 0 && cc < 8191) x = { op: 'sltui', a: x.a, b: x.b, imm: cc + 1, line: x.line, file: x.file };
          } else if (cb !== null) {
            if (op === 'slt' && fits14(cb)) x = { op: 'sgti', a: x.a, b: x.c, imm: cb, line: x.line, file: x.file };
            else if (op === 'sltu' && fits14(cb)) x = { op: 'sgtui', a: x.a, b: x.c, imm: cb, line: x.line, file: x.file };
            else if (op === 'sle' && fits14(cb - 1)) x = { op: 'sgti', a: x.a, b: x.c, imm: cb - 1, line: x.line, file: x.file };
            else if (op === 'sleu' && cb > 0 && fits14(cb - 1)) x = { op: 'sgtui', a: x.a, b: x.c, imm: cb - 1, line: x.line, file: x.file };
          }
        }
        op = x.op;
      }
      if (op === 'addi') {
        v = val(x.b);
        if (v && v.k === 'add' && fits14(v.v + x.imm)) { x = { op: 'addi', a: x.a, b: v.r, imm: v.v + x.imm, line: x.line, file: x.file }; changed = true; }
        else if (v && v.k === 'sym') { x = { op: 'li', a: x.a, sym: v.sym, add: v.add + x.imm, line: x.line, file: x.file }; changed = true; }
        else if (v && v.k === 'slot') { x = { op: 'addr', a: x.a, slot: v.slot, imm: v.v + x.imm, line: x.line, file: x.file }; changed = true; }
        if (x.op === 'addi' && x.imm === 0) x = { op: 'mov', a: x.a, b: x.b, line: x.line, file: x.file };
      }
      if (op.charCodeAt(op.length - 1) === 120 && MEM[op.slice(0, -1)] && x.c !== undefined && (cc = con(x.c)) !== null) { // constant index
        var sh = { lw: 2, sw: 2, flw: 2, fsw: 2, lh: 1, lhu: 1, sh: 1, fld: 3, fst: 3 }[op.slice(0, -1)] || 0;
        if (Math.abs(cc) < 1 << 20) { x = { op: op.slice(0, -1), a: x.a, b: x.b, imm: cc << sh, line: x.line, file: x.file }; op = x.op; changed = true; }
      }
      if (MEM[op] && x.b !== undefined) {
        v = val(x.b);
        if (v && v.k === 'add' && fits14(v.v + x.imm)) { x.b = v.r; x.imm += v.v; changed = true; v = val(x.b); }
        if (v && v.k === 'sym') { delete x.b; x.sym = v.sym; x.imm += v.add; changed = true; }
        else if (v && v.k === 'slot') { delete x.b; x.slot = v.slot; x.imm += v.v; changed = true; }
      }
      if (op === 'chk' && (cb = con(x.a)) !== null && (cc = con(x.b)) !== null && cb >>> 0 < cc >>> 0) { changed = true; return; }
      eachDef(x, kill);
      if (x.a !== undefined && x.op !== 'param' && x.op !== 'call') {
        var d = describe(x);
        if (d && d.r !== x.a && kindsOf(x).charCodeAt(0) < 97) {
          local.set(x.a, d);
          if (d.r) { if (!users.has(d.r)) users.set(d.r, []); users.get(d.r).push(x.a); }
        }
      }
      if ((x.op === 'mov' || x.op === 'fmov') && x.a === x.b) return;
      out.push(x);
    });
    b.ins = out;
    termUse(b.term, function (r) { var q = root(r); if (q !== r) { changed = true; return q; } });
    if (b.term.op === 'br') {
      var p = con(b.term.a), q = con(b.term.b), t = b.term;
      if (p !== null && q !== null) {
        var y = { beq: p === q, bne: p !== q, blt: p < q, bge: p >= q, bltu: p >>> 0 < q >>> 0, bgeu: p >>> 0 >= q >>> 0 }[t.cc];
        b.term = { op: 'jmp', t: y ? t.t : t.f, line: t.line }; changed = true;
      }
    }
  });
  // drop computations nobody reads
  var uses = new Int32Array(n), again = true;
  function count(d) { return function (r) { uses[r] += d; }; }
  fn.blocks.forEach(function (b) { b.ins.forEach(function (x) { eachUse(x, count(1)); }); termUse(b.term, count(1)); });
  while (again) {
    again = false;
    fn.blocks.forEach(function (b) {
      b.ins = b.ins.filter(function (x) {
        if (IMPURE[x.op]) return true;
        var live = false; eachDef(x, function (r) { if (uses[r] > 0) live = true; });
        if (live) return true;
        eachUse(x, count(-1)); again = changed = true; return false;
      });
    });
  }
  return changed;
}
function optimise(fn) {
  if (fn.asm) return;
  cleanFlow(fn);
  for (var i = 0; i < 6; i++) { if (!simplify(fn)) break; cleanFlow(fn); }
}

// ---- inlining --------------------------------------------------------------------
function sizeOfFn(fn) { return fn.blocks.reduce(function (n, b) { return n + b.ins.length + 1; }, 0); }
function inlinable(fn) {
  if (fn.asm || fn.look || fn.blocks.length > 10 || sizeOfFn(fn) > 26) return false;
  var frame = fn.slots.reduce(function (n, s) { return n + s.size; }, 0);
  if (frame > 64) return false;
  return fn.blocks.every(function (b) { return b.term.op !== 'trap' && b.ins.every(function (x) { return x.op !== 'call' && x.op !== 'getsp' && x.inarg === undefined; }); });
}
function inlineInto(fn, table) {
  if (fn.asm) return false;
  var did = false, size = sizeOfFn(fn);
  for (var bi = 0; bi < fn.blocks.length; bi++) {
    var b = fn.blocks[bi];
    for (var i = 0; i < b.ins.length; i++) {
      var x = b.ins[i], callee = x.op === 'call' && x.sym !== undefined ? table.get(x.sym) : null;
      if (!callee || callee === fn || !callee.canInline || size > 6000) continue;
      did = true; size += sizeOfFn(callee);
      var rest = { id: -1, ins: b.ins.slice(i + 1), term: b.term, live: true }, base = fn.cls.length - 1, sbase = fn.slots.length, map = new Map();
      for (var k = 1; k < callee.cls.length; k++) fn.cls.push(callee.cls[k]);
      callee.slots.forEach(function (s) { fn.slots.push(s); });
      callee.blocks.forEach(function (cb) { map.set(cb, { id: -1, ins: [], term: null, live: true }); });
      var shift = function (r) { return r > 0 ? r + base : r; };
      callee.blocks.forEach(function (cb) {
        var nb = map.get(cb);
        nb.ins = cb.ins.map(function (y) {
          var z = Object.assign({}, y); z.file = y.file || callee.file;
          if (z.op === 'param') return z.f ? { op: 'fmov', a: shift(z.a), b: x.fa[z.n], line: x.line } : { op: 'mov', a: shift(z.a), b: x.ia[z.n], line: x.line };
          var ks = kindsOf(z); for (var q = 0; q < ks.length; q++) if (z[F4[q]] !== undefined) z[F4[q]] = shift(z[F4[q]]);
          if (z.slot !== undefined) z.slot += sbase;
          return z;
        });
        var t = cb.term;
        if (t.op === 'ret') {
          if (x.r0 > 0) nb.ins.push({ op: 'mov', a: x.r0, b: shift(t.vals[0] || 0), line: x.line });
          if (x.r1 > 0) nb.ins.push({ op: 'mov', a: x.r1, b: shift(t.vals[1] || 0), line: x.line });
          if (x.rf > 0) nb.ins.push({ op: 'fmov', a: x.rf, b: shift(t.f), line: x.line });
          nb.term = { op: 'jmp', t: rest, line: x.line };
        } else {
          t = Object.assign({}, t); if (t.a !== undefined) t.a = shift(t.a); if (t.b !== undefined) t.b = shift(t.b);
          retarget(t, function (s) { return map.get(s); }); nb.term = t;
        }
      });
      b.ins = b.ins.slice(0, i); b.term = { op: 'jmp', t: map.get(callee.blocks[0]), line: x.line };
      var fresh = callee.blocks.map(function (cb) { return map.get(cb); });
      Array.prototype.splice.apply(fn.blocks, [bi + 1, 0].concat(fresh, [rest]));
      bi += fresh.length;      // continue with `rest`
      break;
    }
  }
  return did;
}

// ---- register allocation ---------------------------------------------------------
var CALLER_I = [9, 10, 11, 12, 13, 8, 7, 6, 5, 4, 3, 2, 1], CALLEE_I = [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27];
var CALLER_F = [5, 4, 3, 2, 1, 0], CALLEE_F = [8, 9, 10, 11, 12, 13, 14, 15];
var S1 = 15, S2 = 14, AT = 28, SP = 30, RA = 31, TP = 29;

function sinkConstants(fn) { // give each use of a constant its own short-lived copy
  var defs = new Int32Array(fn.cls.length), con = new Map();
  fn.blocks.forEach(function (b) { b.ins.forEach(function (x) { eachDef(x, function (r) { defs[r]++; }); }); });
  fn.blocks.forEach(function (b) { b.ins.forEach(function (x) { if ((x.op === 'li' || x.op === 'addr') && defs[x.a] === 1) con.set(x.a, x); }); });
  if (!con.size) return;
  fn.blocks.forEach(function (b) {
    var out = [];
    function sub(r) { var c = con.get(r); if (!c) return; fn.cls.push('i'); var n = fn.cls.length - 1, y = Object.assign({}, c); y.a = n; out.push(y); return n; }
    b.ins.forEach(function (x) { if (con.has(x.a) && (x.op === 'li' || x.op === 'addr')) return; eachUse(x, sub); out.push(x); });
    termUse(b.term, sub);
    b.ins = out;
  });
}

function allocate(fn) {
  var n = fn.cls.length, words = (n + 31) >> 5, blocks = fn.blocks, i, w;
  blocks.forEach(function (b) {
    b.gen = new Uint32Array(words); b.kill = new Uint32Array(words); b.in_ = new Uint32Array(words); b.out_ = new Uint32Array(words);
    function use(r) { if (r > 0 && !(b.kill[r >> 5] & (1 << (r & 31)))) b.gen[r >> 5] |= 1 << (r & 31); }
    b.ins.forEach(function (x) { eachUse(x, use); eachDef(x, function (r) { b.kill[r >> 5] |= 1 << (r & 31); }); });
    termUse(b.term, use);
  });
  for (var changed = true; changed;) {
    changed = false;
    for (i = blocks.length - 1; i >= 0; i--) {
      var b = blocks[i], ss = succs(b.term), done = new Set();
      ss.forEach(function (s) { if (done.has(s)) return; done.add(s); for (w = 0; w < words; w++) b.out_[w] |= s.in_[w]; });
      for (w = 0; w < words; w++) { var v = (b.gen[w] | (b.out_[w] & ~b.kill[w])) >>> 0; if (v !== b.in_[w]) { b.in_[w] = v; changed = true; } }
    }
  }
  // loop depth from back edges in layout order
  var index = new Map(); blocks.forEach(function (b, k) { index.set(b, k); b.depth = 0; });
  blocks.forEach(function (b, k) { succs(b.term).forEach(function (s) { var h = index.get(s); if (h <= k) for (var q = h; q <= k; q++) blocks[q].depth++; }); });
  var start = new Int32Array(n).fill(0x7fffffff), end = new Int32Array(n).fill(-2), weight = new Float64Array(n), calls = [], hint = new Int32Array(n).fill(-1), pos = 0, moves = [];
  function touch(r, p) { if (r <= 0) return; if (p < start[r]) start[r] = p; if (p > end[r]) end[r] = p; }
  blocks.forEach(function (b) {
    var from = pos, wt = Math.pow(8, Math.min(b.depth, 6));
    b.ins.forEach(function (x) {
      eachUse(x, function (r) { touch(r, pos); weight[r] += wt; });
      eachDef(x, function (r) { touch(r, x.op === 'param' ? -1 : pos + 1); weight[r] += wt; });
      if (x.op === 'call') {
        calls.push(pos);
        for (var k = 0; k < x.ia.length; k++) if (x.ia[k]) hint[x.ia[k]] = k + 1;
        for (k = 0; k < x.fa.length; k++) hint[x.fa[k]] = k;
        if (x.r0 > 0) hint[x.r0] = 1; if (x.r1 > 0) hint[x.r1] = 2; if (x.rf > 0) hint[x.rf] = 0;
      } else if (x.op === 'param') hint[x.a] = x.f ? x.n : x.n + 1;
      else if (x.op === 'mov' || x.op === 'fmov') moves.push([x.a, x.b]);
      pos += 2;
    });
    termUse(b.term, function (r) { touch(r, pos); weight[r] += wt; });
    if (b.term.op === 'ret') { b.term.vals.forEach(function (r, k) { if (r && hint[r] < 0) hint[r] = k + 1; }); if (b.term.f > 0 && hint[b.term.f] < 0) hint[b.term.f] = 0; }
    pos += 2;
    for (w = 0; w < words; w++) {
      var x = b.in_[w]; while (x) { var bit = 31 - Math.clz32(x & -x); x &= x - 1; touch(w * 32 + bit, from - 1); }
      x = b.out_[w]; while (x) { bit = 31 - Math.clz32(x & -x); x &= x - 1; touch(w * 32 + bit, pos - 1); }
    }
  });
  function crosses(r) { // is a call strictly inside the live range?
    var lo = 0, hi = calls.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (calls[m] <= start[r]) lo = m + 1; else hi = m; }
    return lo < calls.length && calls[lo] < end[r];
  }
  var list = []; for (i = 1; i < n; i++) if (end[i] >= -1) list.push(i);
  list.sort(function (a, b) { return start[a] - start[b] || a - b; });
  var loc = new Int32Array(n).fill(-1), spill = new Int32Array(n).fill(-1), usedI = new Set(), usedF = new Set(), partner = new Map();
  moves.forEach(function (m) { if (m[0] && m[1]) { if (!partner.has(m[0])) partner.set(m[0], []); if (!partner.has(m[1])) partner.set(m[1], []); partner.get(m[0]).push(m[1]); partner.get(m[1]).push(m[0]); } });
  var busyI = new Int32Array(32), busyF = new Int32Array(16), active = [];
  function newSpill(r) { fn.slots.push({ size: fn.cls[r] === 'f' ? 8 : 4, align: fn.cls[r] === 'f' ? 8 : 4 }); spill[r] = fn.slots.length - 1; loc[r] = -1; }
  list.forEach(function (r) {
    active = active.filter(function (q) { if (end[q] >= start[r]) return true; (fn.cls[q] === 'f' ? busyF : busyI)[loc[q]] = 0; return false; });
    var f = fn.cls[r] === 'f', busy = f ? busyF : busyI, x = crosses(r), callee = f ? CALLEE_F : CALLEE_I, caller = f ? CALLER_F : CALLER_I, cand = [], k, used = f ? usedF : usedI;
    if (partner.has(r)) partner.get(r).forEach(function (q) { if (loc[q] >= 0) cand.push(loc[q]); });
    if (hint[r] >= 0) cand.push(hint[r]);
    cand = cand.filter(function (q) { return !busy[q] && (x ? callee : caller.concat(callee)).indexOf(q) >= 0; });
    if (!cand.length && !x) for (k = 0; k < caller.length; k++) if (!busy[caller[k]]) { cand.push(caller[k]); break; }
    if (!cand.length) for (k = 0; k < callee.length; k++) if (!busy[callee[k]]) { cand.push(callee[k]); break; }
    if (cand.length) { loc[r] = cand[0]; busy[cand[0]] = 1; active.push(r); if (callee.indexOf(cand[0]) >= 0) used.add(cand[0]); return; }
    // nothing free: spill the cheapest interval that would help
    var best = r, bw = weight[r] / (end[r] - start[r] + 1);
    active.forEach(function (q) {
      if ((fn.cls[q] === 'f') !== f || (x && callee.indexOf(loc[q]) < 0) || start[q] === -1 && start[r] === -1) return;
      var qw = weight[q] / (end[q] - start[q] + 1); if (qw < bw) { bw = qw; best = q; }
    });
    if (best === r) { newSpill(r); return; }
    loc[r] = loc[best]; newSpill(best); active.splice(active.indexOf(best), 1); active.push(r);
  });
  fn.loc = loc; fn.spill = spill; fn.savedI = Array.from(usedI).sort(function (a, b) { return a - b; }); fn.savedF = Array.from(usedF).sort(function (a, b) { return a - b; });
  fn.leaf = calls.length === 0;
}

// ---- emission --------------------------------------------------------------------
var INV = { beq: 'bne', bne: 'beq', blt: 'bge', bge: 'blt', bltu: 'bgeu', bgeu: 'bltu' };
function emit(fn, pool) {
  var items = [], loc = fn.loc, spill = fn.spill, off = fn.out, line = 0, file = null;
  var slotOff = fn.slots.map(function (s) { off = (off + s.align - 1) & -s.align; var o = off; off += s.size; return o; });
  off = (off + 7) & -8;
  var saveF = fn.savedF.map(function () { var o = off; off += 8; return o; }), saveI = fn.savedI.map(function () { var o = off; off += 4; return o; });
  var raOff = off; if (!fn.leaf) off += 4;
  var frame = (off + 7) & -8;
  function put(o) { o.line = line; o.file = file; items.push(o); return o; }
  function li(r, v) { if (fits19(v)) put({ op: 'lis', a: r, imm: v }); else put({ op: 'li', a: r, imm: v }); }
  function spMem(op, r, o, tmp) { // load/store at sp+o
    if (fits14(o)) return put({ op: op, a: r, b: SP, imm: o });
    tmp = op === 'lw' ? r : tmp || AT;
    li(tmp, o); put({ op: 'add', a: tmp, b: tmp, c: SP }); put({ op: op, a: r, b: tmp, imm: 0 });
  }
  function rd(r, tmp) { if (r === 0) return 0; if (loc[r] >= 0) return loc[r]; if (spill[r] < 0) return 0; spMem('lw', tmp, slotOff[spill[r]]); return tmp; }
  function rf(r, tmp) { if (loc[r] >= 0) return loc[r]; if (spill[r] < 0) return tmp; spMem('fld', tmp, slotOff[spill[r]]); return tmp; }
  function parallel(moves, isF) { // [{d, s}] physical registers, all distinct destinations
    moves = moves.filter(function (m) { return m.d !== m.s; });
    var mv = isF ? 'fmov' : 'addi', tmp = isF ? 7 : S1;
    while (moves.length) {
      var i = moves.findIndex(function (m) { return !moves.some(function (q) { return q !== m && q.s === m.d; }); });
      if (i < 0) { var c = moves[0].s; put(isF ? { op: mv, a: tmp, b: c } : { op: mv, a: tmp, b: c, imm: 0 }); moves.forEach(function (m) { if (m.s === c) m.s = tmp; }); continue; }
      var m = moves.splice(i, 1)[0]; put(isF ? { op: mv, a: m.d, b: m.s } : { op: mv, a: m.d, b: m.s, imm: 0 });
    }
  }
  function sources(list, first, isF) { // move virtual registers into consecutive physical ones
    var regs = [], later = [];
    list.forEach(function (r, i) {
      var d = first + i;
      if (!isF && r === 0) later.push(function () { put({ op: 'lis', a: d, imm: 0 }); });
      else if (loc[r] >= 0) regs.push({ d: d, s: loc[r] });
      else if (spill[r] >= 0) later.push(function () { spMem(isF ? 'fld' : 'lw', d, slotOff[spill[r]], S1); });   // AT may hold the call target
    });
    parallel(regs, isF); later.forEach(function (f) { f(); });
  }
  function results(list, isF) { // physical -> virtual: [{v, p}]
    var regs = [];
    list.forEach(function (m) { if (m.v <= 0) return; if (loc[m.v] >= 0) regs.push({ d: loc[m.v], s: m.p }); else if (spill[m.v] >= 0) spMem(isF ? 'fst' : 'sw', m.p, slotOff[spill[m.v]]); });
    parallel(regs, isF);
  }
  line = fn.line; file = fn.file;
  var check = !fn.leaf || frame > 512, over = false;
  if (frame) {
    if (fits14(-frame)) put({ op: 'addi', a: SP, b: SP, imm: -frame }); else { li(AT, -frame); put({ op: 'add', a: SP, b: SP, c: AT }); }
    if (check) { put({ op: 'lw', a: AT, b: TP, imm: 0 }); put({ op: 'bltu', a: SP, b: AT, target: '$over' }); over = true; }
    if (!fn.leaf) spMem('sw', RA, raOff);
    fn.savedI.forEach(function (r, i) { spMem('sw', r, saveI[i]); }); fn.savedF.forEach(function (r, i) { spMem('fst', r, saveF[i]); });
  }
  fn.frame = frame; fn.raOff = fn.leaf ? -1 : raOff; fn.slotOff = slotOff; fn.ready = items.length;     // ready: here the frame is complete
  var ps = [], pf = [];
  fn.blocks[0].ins.forEach(function (x) { if (x.op === 'param') (x.f ? pf : ps).push({ v: x.a, p: x.f ? x.n : x.n + 1 }); });
  results(ps, false); results(pf, true);
  function epilogue() {
    if (frame) {
      fn.savedF.forEach(function (r, i) { spMem('fld', r, saveF[i]); }); fn.savedI.forEach(function (r, i) { spMem('lw', r, saveI[i]); });
      if (!fn.leaf) spMem('lw', RA, raOff);
      if (fits14(frame)) put({ op: 'addi', a: SP, b: SP, imm: frame }); else { li(AT, frame); put({ op: 'add', a: SP, b: SP, c: AT }); }
    }
    put({ op: 'ret' });
  }
  var ids = new Map(); fn.blocks.forEach(function (b, i) { ids.set(b, 'B' + i); });
  fn.blocks.forEach(function (b, bi) {
    items.push({ label: 'B' + bi });
    b.ins.forEach(function (x) {
      line = x.line; file = x.file || fn.file;
      var op = x.op, k, o, d, r;
      if (op === 'param') return;
      if (op === 'call') {
        if (x.t !== undefined) { r = rd(x.t, AT); if (r !== AT) put({ op: 'addi', a: AT, b: r, imm: 0 }); }
        sources(x.ia, 1, false); sources(x.fa, 0, true);
        if (x.sys !== undefined) put({ op: 'sys', imm: x.sys }); else if (x.sym !== undefined) put({ op: 'call', sym: x.sym }); else put({ op: 'callr', a: AT });
        if (fn.look && x.sys === undefined) put({ op: 'hint', a: 0, b: 0, imm: 9 });      // here a debugger sees what came back
        results([{ v: x.r0, p: 1 }, { v: x.r1, p: 2 }], false); results([{ v: x.rf, p: 0 }], true);
        return;
      }
      k = kindsOf(x);
      var isDef = k.charCodeAt(0) < 97, df = k[0] === 'F', t = 0;
      if (isDef) d = loc[x.a] >= 0 ? loc[x.a] : df ? 7 : S1;
      switch (op) {
        case 'mov': r = x.b === 0 ? 0 : rd(x.b, d); if (r !== d) put(r === 0 ? { op: 'lis', a: d, imm: 0 } : { op: 'addi', a: d, b: r, imm: 0 }); break;
        case 'li': if (x.sym !== undefined) put({ op: 'li', a: d, sym: x.sym, add: x.add }); else li(d, x.imm); break;
        case 'addr': o = slotOff[x.slot] + (x.imm | 0); if (fits14(o)) put({ op: 'addi', a: d, b: SP, imm: o }); else { li(d, o); put({ op: 'add', a: d, b: d, c: SP }); } break;
        case 'getsp': put({ op: 'addi', a: d, b: SP, imm: 0 }); break;
        case 'fconst':
          if (Number.isInteger(x.v) && Math.abs(x.v) < 262144 && !Object.is(x.v, -0)) { if (x.v === 0) put({ op: 'fitod', a: d, b: 0 }); else { put({ op: 'lis', a: AT, imm: x.v }); put({ op: 'fitod', a: d, b: AT }); } }
          else { put({ op: 'li', a: AT, sym: pool(x.v), add: 0 }); put({ op: 'fld', a: d, b: AT, imm: 0 }); }
          break;
        default:
          o = { op: op };
          if (x.imm !== undefined) o.imm = x.imm; if (x.note) o.note = 1; if (x.vis !== undefined) o.vis = x.vis;
          if (isDef) o.a = d; else if (k.length) o.a = k[0] === 'f' ? rf(x.a, 7) : rd(x.a, S1);
          if (MEM[op]) {
            if (x.b !== undefined) { o.b = rd(x.b, S2); if (!fits14(o.imm)) { put({ op: 'li', a: AT, imm: o.imm }); put({ op: 'add', a: AT, b: AT, c: o.b }); o.b = AT; o.imm = 0; } put(o); }
            else if (x.sym !== undefined) { put({ op: 'li', a: AT, sym: x.sym, add: x.imm }); o.b = AT; o.imm = 0; put(o); }
            else spMem(op, o.a, x.out !== undefined ? x.out : x.inarg !== undefined ? frame + x.inarg : slotOff[x.slot] + x.imm);
            break;
          }
          for (var i = 1; i < k.length; i++) { // up to three spilled sources
            var f = F4[i];
            if (k[i] === 'f') o[f] = rf(x[f], i === 1 ? 6 : 7); else { t++; o[f] = rd(x[f], isDef ? (t === 1 ? S1 : t === 2 ? S2 : AT) : (t === 1 ? S2 : AT)); }
          }
          put(o);
      }
      if (isDef && loc[x.a] < 0 && spill[x.a] >= 0) spMem(df ? 'fst' : 'sw', d, slotOff[spill[x.a]]);
    });
    var t = b.term, next = fn.blocks[bi + 1]; line = t.line || line; file = fn.file;
    function go(s) { if (s !== next) put({ op: 'j', target: ids.get(s) }); }
    if (t.op === 'jmp') go(t.t);
    else if (t.op === 'br') {
      var a = rd(t.a, S1), c = rd(t.b, S2);
      if (t.t === next) put({ op: INV[t.cc], a: a, b: c, target: ids.get(t.f) });
      else { put({ op: t.cc, a: a, b: c, target: ids.get(t.t) }); go(t.f); }
    } else if (t.op === 'switch') { put({ op: 'switch', a: rd(t.a, S1), table: t.table.map(function (s) { return ids.get(s); }) }); go(t.def); }
    else if (t.op === 'ret') { sources(t.vals, 1, false); if (t.f > 0) sources([t.f], 0, true); epilogue(); }
    else put({ op: 'brk', imm: 1 });
  });
  if (over) { items.push({ label: '$over' }); put({ op: 'brk', imm: 2 }); }
  return items;
}

// ---- linking ---------------------------------------------------------------------
// Returns {code: Int32Array, data: Uint8Array, bss, relocs: [{seg, at, target}], entry, syms}
// where a relocated word holds an offset inside segment `target` ('c' or 'd').
function build(prog, entry, opts) {
  opts = opts || {};
  var table = new Map(), order = [], state = new Map(), pool = new Map();
  prog.fns.forEach(function (f) { table.set(f.sym, f); });
  function callees(f) {
    var out = [];
    if (f.asm) f.asm.forEach(function (it) { if (it.sym !== undefined) out.push(it.sym); });
    else f.blocks.forEach(function (b) { b.ins.forEach(function (x) { if (x.sym !== undefined) out.push(x.sym); }); });
    return out;
  }
  // bottom-up over the call graph so small functions are inlined into small functions
  function visit(root) {
    var stack = [[root, null, 0]];
    state.set(root, 1);
    while (stack.length) {
      var top = stack[stack.length - 1], f = top[0];
      if (top[1] === null) { optimise(f); top[1] = callees(f); }
      if (top[2] < top[1].length) { var g = table.get(top[1][top[2]++]); if (g && !state.has(g)) { state.set(g, 1); stack.push([g, null, 0]); } continue; }
      stack.pop();
      if (!opts.noinline && inlineInto(f, table)) optimise(f);
      f.canInline = inlinable(f);
    }
  }
  // only what the program can reach is worth optimising
  var live = new Set(), queue = [entry];
  while (queue.length) {
    var q = queue.pop(); if (live.has(q)) continue; live.add(q);
    if (table.has(q)) callees(table.get(q)).forEach(function (c) { queue.push(c); });
    else if (prog.data.has(q)) prog.data.get(q).relocs.forEach(function (r) { queue.push(r.sym); });
  }
  prog.fns.forEach(function (f) { if (live.has(f.sym) && !state.has(f)) visit(f); });
  // reachability
  var dataUsed = new Set(), dataOrder = [], seen = new Set(), work = [entry];
  while (work.length) {
    var s = work.pop();
    if (seen.has(s)) continue; seen.add(s);
    if (table.has(s)) { order.push(s); callees(table.get(s)).reverse().forEach(function (q) { work.push(q); }); }
    else if (prog.data.has(s)) { dataUsed.add(s); dataOrder.push(s); prog.data.get(s).relocs.forEach(function (r) { work.push(r.sym); }); }
    else throw new Error('link: undefined symbol ' + s);
  }
  function constant(v) {
    var b = new Float64Array([v]), u = new Uint32Array(b.buffer), key = '%' + u[1].toString(16) + '_' + u[0].toString(16);
    if (!pool.has(key)) { pool.set(key, true); prog.data.set(key, { bytes: new Uint8Array(b.buffer.slice(0)), align: 8, relocs: [] }); dataOrder.push(key); }
    return key;
  }
  var addr = new Map(), pos = 0, objs = [], syms = [];
  order.forEach(function (s) {
    var f = table.get(s), items;
    if (f.asm) items = f.asm; else { sinkConstants(f); allocate(f); items = emit(f, constant); }
    if (opts.dump && opts.dump(s)) opts.log(s, items, f);
    var o = asm.assemble(items, s); o.items = items;
    addr.set(s, { seg: 'c', off: pos }); objs.push(o); o.base = pos;
    syms.push({ name: s, off: pos, size: o.size, file: f.file, frame: f.frame | 0, ra: f.asm ? -1 : f.raOff, lines: lineTable(items, f.file) });
    pos = (pos + o.size + 15) & -16;
  });
  function lineTable(items, file) { var out = [], lf = null, ll = 0; items.forEach(function (it) { if (it.op && it.line && (it.line !== ll || it.file !== lf)) { out.push([it.pos, it.file || file, it.line]); ll = it.line; lf = it.file; } }); return out; }
  var code = new Int32Array(pos >> 2), dsize = 0, relocs = [];
  dataOrder.forEach(function (s) { var d = prog.data.get(s); if (d.bytes) { dsize = (dsize + d.align - 1) & -d.align; addr.set(s, { seg: 'd', off: dsize }); dsize += d.bytes.length; } });
  dsize = (dsize + 15) & -16;
  var bss = dsize;
  dataOrder.forEach(function (s) { var d = prog.data.get(s); if (!d.bytes) { bss = (bss + d.align - 1) & -d.align; addr.set(s, { seg: 'd', off: bss }); bss += d.size; } });
  bss = ((bss + 15) & -16) - dsize;
  var data = new Uint8Array(dsize), dv = new DataView(data.buffer);
  objs.forEach(function (o) {
    code.set(o.words, o.base >> 2);
    o.relocs.forEach(function (r) {
      var t = addr.get(r.sym), at = o.base + r.at;
      if (r.call) { if (t.seg !== 'c') throw new Error('link: call to data ' + r.sym); code[at >> 2] = 0x57 | ((t.off - at) >> 2) << 8; }
      else { code[at >> 2] = t.off + r.add; relocs.push({ seg: 'c', at: at, target: t.seg }); }
    });
  });
  dataOrder.forEach(function (s) {
    var d = prog.data.get(s); if (!d.bytes) return;
    var a = addr.get(s); data.set(d.bytes, a.off);
    d.relocs.forEach(function (r) { var t = addr.get(r.sym); dv.setInt32(a.off + r.at, t.off + r.add, true); relocs.push({ seg: 'd', at: a.off + r.at, target: t.seg }); });
  });
  dataOrder.forEach(function (s) { if (s[0] === '$') syms.push({ name: s.slice(1), data: true, off: addr.get(s).off, size: prog.data.get(s).size }); });
  return { code: code, data: data, bss: bss, relocs: relocs, entry: addr.get(entry).off, syms: syms,
    look: prog.look ? require('./look.js').pack(prog, order.map(function (s, i) { return { sym: s, f: table.get(s), o: objs[i] }; }), dataOrder, addr) : null };
}
// Executable file: see "Program files" in spec/os.md
function toFile(img, stack) {
  var look = img.look || [], n = 32 + img.code.length * 4 + img.data.length + img.relocs.length * 4 + look.length, out = new Uint8Array(n), dv = new DataView(out.buffer), p = 32;
  [0x314B4357, img.code.length * 4, img.data.length, img.bss, img.entry, img.relocs.length, stack || 262144, look.length].forEach(function (v, i) { dv.setUint32(i * 4, v, true); });
  for (var i = 0; i < img.code.length; i++, p += 4) dv.setInt32(p, img.code[i], true);
  out.set(img.data, p); p += img.data.length;
  img.relocs.forEach(function (r) { dv.setUint32(p, (r.at | (r.seg === 'd' ? 0x40000000 : 0) | (r.target === 'd' ? 0x80000000 : 0)) >>> 0, true); p += 4; });
  out.set(look, p);
  return out;
}
// Applies relocations for fixed load addresses; returns {code, data} ready to copy.
function relocate(img, codeBase, dataBase) {
  var code = Int32Array.from(img.code), data = Uint8Array.from(img.data), dv = new DataView(data.buffer);
  img.relocs.forEach(function (r) {
    var base = r.target === 'c' ? codeBase : dataBase;
    if (r.seg === 'c') code[r.at >> 2] = code[r.at >> 2] + base; else dv.setInt32(r.at, dv.getInt32(r.at, true) + base, true);
  });
  return { code: code, data: data };
}
module.exports = { build: build, toFile: toFile, relocate: relocate };
