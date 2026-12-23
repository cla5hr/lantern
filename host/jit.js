'use strict';
// Translates regions of Wick code (a function body, or the rest of one starting at a
// resume point) into WebAssembly functions. Signature: (depth, pc) -> next pc.
// An odd result means a trap is pending in the reserved page.
// The budget is a global while translated code runs: memory belongs to programs, and one that wrote over the budget
// would never give the page its turn.
var isa = require('./isa.js');
var BASE = isa.BASE, CODE_END = isa.CODE_END, ST = isa.ST, byOp = isa.byOp;
var MAX_DEPTH = 300, MAX_INSNS = 40000, BATCH = 24, BATCH_INSNS = 20000, LOOP_SLICE = 20000, MAX_CASES = 4096, MAX_SLOTS = 65536;
// caller-side effects of the calling convention (see spec/cpu.md)
var UNDEF_CALL = 0, UNDEF_RET = 0, r;
for (r = 9; r <= 15; r++) UNDEF_CALL |= 1 << r;
UNDEF_CALL |= 1 << 28;
UNDEF_RET = UNDEF_CALL;
for (r = 3; r <= 8; r++) UNDEF_RET |= 1 << r;
var UNDEF_RET_F = 0xFE;

function uleb(o, v) { v >>>= 0; while (v > 127) { o.push((v & 127) | 128); v >>>= 7; } o.push(v); }
function sleb(o, v) {
  v |= 0;
  for (;;) { var b = v & 127; v >>= 7; if ((v === 0 && !(b & 64)) || (v === -1 && (b & 64))) { o.push(b); return; } o.push(b | 128); }
}
function str(o, s) { uleb(o, s.length); for (var i = 0; i < s.length; i++) o.push(s.charCodeAt(i)); }
function section(out, id, body) { out.push(id); uleb(out, body.length); append(out, body); }
function append(out, a) { for (var i = 0; i < a.length; i++) out.push(a[i]); }

// ---- region analysis -------------------------------------------------------------
function Block(pc) {
  this.pc = pc; this.end = pc; this.kind = ''; this.succ = []; this.pred = [];
  this.rpo = -1; this.idom = null; this.kids = []; this.merge = false; this.loop = false;
  this.dI = 0; this.dF = 0; this.lI = 0; this.lF = 0; this.calls = null; this.cost = 0; this.owed = 0; this.size = 0;
}
// left to the interpreter
var EXITS = { sys: 1, brk: 1, eret: 1, wfi: 1, 'in': 1, out: 1, rds: 1, wrs: 1, fencei: 1 };

function exits(w, e) { return !e || EXITS[e.name] || (e.name === 'switch' && w >>> 13 > MAX_CASES); }

// cuts: addresses where the region ends (see regionAt)
function discover(M, entry, cuts, most) {
  var leaders = new Map(), work = [entry], insns = 0, callees = [], seen = new Set(), lo = entry, hi = entry;
  leaders.set(entry, new Block(entry));
  function target(pc) { if (!leaders.has(pc)) { leaders.set(pc, new Block(pc)); work.push(pc); } }
  while (work.length) {
    var pc = work.pop();
    for (;;) {
      if (seen.has(pc)) break;
      if (pc < isa.RAM_START || pc >= CODE_END || insns > most || (cuts && cuts.has(pc))) break;
      seen.add(pc); insns++;
      if (pc < lo) lo = pc; if (pc >= hi) hi = pc + 8;
      var w = M[(pc - BASE) >> 2], e = byOp[w & 255];
      if (exits(w, e)) break;
      if (e.fmt === 'bra') { target(pc + ((w >> 18) << 2)); target(pc + 4); break; }
      if (e.name === 'j') { target(pc + ((w >> 8) << 2)); break; }
      if (e.name === 'ret' || e.name === 'jr') break;
      if (e.name === 'switch') {
        var n = w >> 13;
        for (var i = 0; i < n; i++) target((pc + M[(pc + 4 + i * 4 - BASE) >> 2]) & -4);
        insns += n; if (pc + 4 + n * 4 > hi) hi = pc + 4 + n * 4;
        target(pc + 4 + n * 4);
        break;
      }
      if (e.name === 'call') callees.push(pc + ((w >> 8) << 2));
      pc += e.name === 'li' ? 8 : 4;
    }
  }
  // split into blocks
  var list = Array.from(leaders.values());
  list.forEach(function (b) {
    var pc = b.pc;
    for (;;) {
      if (pc !== b.pc && leaders.has(pc)) { b.kind = 'fall'; b.end = pc; link(b, pc); return; }
      if (!seen.has(pc)) { b.kind = 'exit'; b.end = pc; return; }
      var w = M[(pc - BASE) >> 2], e = byOp[w & 255];
      if (exits(w, e)) { b.kind = 'exit'; b.end = pc; return; }
      if (e.fmt === 'bra') { b.kind = 'bra'; b.end = pc; link(b, pc + ((w >> 18) << 2)); link(b, pc + 4); return; }
      if (e.name === 'j') { b.kind = 'fall'; b.end = pc; link(b, pc + ((w >> 8) << 2)); return; }
      if (e.name === 'ret' || e.name === 'jr') { b.kind = e.name; b.end = pc; return; }
      if (e.name === 'switch') {
        b.kind = 'switch'; b.end = pc;
        var n = w >> 13;
        for (var i = 0; i < n; i++) link(b, (pc + M[(pc + 4 + i * 4 - BASE) >> 2]) & -4);
        link(b, pc + 4 + n * 4);
        for (i = 0; i <= n; i++) b.succ[i].merge = true;
        return;
      }
      pc += e.name === 'li' ? 8 : 4;
    }
  });
  function link(b, pc) { var t = leaders.get(pc); b.succ.push(t); }
  return { entry: leaders.get(entry), blocks: list, callees: callees, insns: insns, lo: lo, hi: hi, loops: false, pays: false, calls: [] };
}

function order(reg) {
  // iterative postorder
  var post = [], stack = [[reg.entry, 0]], visited = new Set([reg.entry]);
  while (stack.length) {
    var top = stack[stack.length - 1];
    if (top[1] < top[0].succ.length) {
      var s = top[0].succ[top[1]++];
      if (!visited.has(s)) { visited.add(s); stack.push([s, 0]); }
    } else { post.push(top[0]); stack.pop(); }
  }
  post.reverse();
  var i, j;
  for (i = 0; i < post.length; i++) post[i].rpo = i;
  post.forEach(function (b) { b.size = b.end - b.pc + 4; });
  for (i = 0; i < post.length; i++) {
    var b = post[i], seen = new Set();
    for (j = 0; j < b.succ.length; j++) if (!seen.has(b.succ[j])) { seen.add(b.succ[j]); b.succ[j].pred.push(b); }
  }
  reg.blocks = post;
  // dominators (Cooper, Harvey, Kennedy)
  reg.entry.idom = reg.entry;
  // Two rounds do for loops with one way in. Where there are others it can take very many: then every loop counts as bad.
  for (var changed = true, rounds = 0; changed && rounds < 6; rounds++) {
    changed = false;
    for (i = 1; i < post.length; i++) {
      var nd = null, x = post[i];
      for (j = 0; j < x.pred.length; j++) {
        var p = x.pred[j];
        if (p.idom === null) continue;
        if (nd === null) { nd = p; continue; }
        var q = nd;
        while (p !== q) { while (p.rpo > q.rpo) p = p.idom; while (q.rpo > p.rpo) q = q.idom; }
        nd = q;
      }
      if (x.idom !== nd) { x.idom = nd; changed = true; }
    }
  }
  reg.reducible = true; reg.bad = [];
  for (i = 0; i < post.length; i++) {
    b = post[i];
    if (i > 0) b.idom.kids.push(b);
    var fwd = 0;
    for (j = 0; j < b.pred.length; j++) {
      p = b.pred[j];
      if (p.rpo >= b.rpo) {
        b.loop = reg.loops = true;
        var d = p; while (d.rpo > b.rpo) d = d.idom;
        if (d !== b || changed) { reg.reducible = false; reg.bad.push(b.pc); }
      } else fwd++;
    }
    if (fwd > 1) b.merge = true;
  }
  for (i = post.length - 1; i > 0; i--) post[i].idom.size += post[i].size;      // with everything that is only reached through it
  // a conditional branch with both arms to the same block
  for (i = 0; i < post.length; i++) if (post[i].kind === 'bra' && post[i].succ[0] === post[i].succ[1]) post[i].succ[0].merge = true;
}

// The region at pc. Resuming in the middle of a loop can give a graph with loops that have two ways in, and those
// run slowly (see dispatch). Then the region ends where such a loop begins: its head becomes a region of its own.
function regionAt(M, pc, jit) {
  var cuts = null, reg, most = jit.knot && pc >= jit.knot.lo && pc < jit.knot.hi ? 1500 : MAX_INSNS;
  for (var i = 0; i < 8; i++) {
    reg = discover(M, pc, cuts, most); order(reg);
    if (reg.reducible || most < MAX_INSNS) break;
    // Hopelessly tangled: a dispatch loop for the next stretch. Not for more, because browsers run out of memory over large ones.
    if (reg.bad.length > 40 || i === 6) { most = 1500; cuts = null; jit.knot = { lo: reg.lo, hi: reg.hi }; continue; }
    cuts = cuts || new Set(); reg.bad.forEach(function (b) { if (b !== pc) cuts.add(b); });
  }
  costs(reg);
  return reg;
}
// Where the budget is charged: at the head of every loop, and on every path again after about 32 instructions. So a turn
// costs what it does, whichever way it takes, and small functions without loops pay nothing but their call.
function costs(reg) {
  if (!reg.loops && reg.insns <= 64) return;
  reg.pays = true;
  reg.blocks.forEach(function (b) {
    var n = ((b.end - b.pc) >> 2) + 1;
    b.pred.forEach(function (p) { if (p.rpo < b.rpo) n = Math.max(n, p.owed + ((b.end - b.pc) >> 2) + 1); });
    if (b.loop) b.cost = n + 4; else if (n > 32) b.cost = n; else b.owed = n;
  });
  reg.blocks.forEach(function (b) {
    if (b.loop) b.cost += b.pred.reduce(function (n, p) { return p.rpo >= b.rpo ? Math.max(n, p.owed) : n; }, 0);
  });
}

// Walks a block's instructions (not its terminator).
function each(M, b, fn) {
  for (var pc = b.pc; pc < b.end;) { var w = M[(pc - BASE) >> 2]; fn(pc, w, byOp[w & 255]); pc += (w & 255) === LI ? 8 : 4; }
}
// What an instruction does to registers: bit k = operand k (a, b, c, d) is an integer (I) or float (F) register that is read (R) or written (W).
var LI = 0x2D, CALL = 0x57, CALLR = 0x58, RI = new Uint8Array(256), RF = new Uint8Array(256), WI = new Uint8Array(256), WF = new Uint8Array(256);
isa.T.forEach(function (t) { for (var i = 0; i < t[3].length; i++) ({ i: RI, f: RF, I: WI, F: WF })[t[3][i]][t[0]] |= 1 << i; });
function mask(which, w, wide) { // the registers those operands name
  var m = 0;
  if (which & 1) m = 1 << ((w >> 8) & wide);
  if (which & 2) m |= 1 << ((w >> 13) & wide);
  if (which & 4) m |= 1 << ((w >> 18) & wide);
  if (which & 8) m |= 1 << ((w >> 23) & wide);
  return m;
}

function analyse(M, reg) {
  var blocks = reg.blocks, uI = 0, uF = 0, i, j, changed;
  // One walk over every block: its instructions, and what is written between its calls.
  blocks.forEach(function (b) {
    var wI = 0, wF = 0;
    b.words = []; b.at = [];
    for (var pc = b.pc; pc < b.end;) {
      var w = M[(pc - BASE) >> 2], op = w & 255;
      b.words.push(w);
      if (op === CALL || op === CALLR) { b.at.push([wI & -2, wF]); wI = 0; wF = 0; if (op === CALLR) uI |= 1 << ((w >> 8) & 31); }
      else { var x = mask(WI[op], w, 31), y = mask(WF[op], w, 15); wI |= x; wF |= y; uI |= x | mask(RI[op], w, 31); uF |= y | mask(RF[op], w, 15); }
      pc += op === LI ? 8 : 4;
    }
    b.wI = wI & -2; b.wF = wF;
  });
  // forward: which registers may hold values not yet written back; a call writes back all of them
  function dirtyOut(b) { b.oI = b.at.length ? b.wI : b.dI | b.wI; b.oF = b.at.length ? b.wF : b.dF | b.wF; }
  for (changed = true; changed;) {
    changed = false;
    for (i = 0; i < blocks.length; i++) {
      var b = blocks[i]; dirtyOut(b);
      for (j = 0; j < b.succ.length; j++) {
        var s = b.succ[j];
        if ((s.dI | b.oI) !== s.dI || (s.dF | b.oF) !== s.dF) { s.dI |= b.oI; s.dF |= b.oF; changed = true; }
      }
    }
  }
  // Backward liveness; write-backs count as reads. For each block: in = g | (out & ~k).
  blocks.forEach(function (b) {
    dirtyOut(b);
    if (b.at.length) { b.at[0][0] |= b.dI; b.at[0][1] |= b.dF; }
    b.at.forEach(function (d) { d[0] &= ~UNDEF_CALL & 0x7FFFFFFF; });        // ra is on its way already
    var w = M[(b.end - BASE) >> 2], tI = 0, tF = 0, gI = 0, kI = 0, gF = 0, kF = 0, n = b.at.length;
    if (b.kind === 'bra') tI = mask(3, w, 31);
    else if (b.kind === 'switch') tI = 1 << ((w >> 8) & 31);
    else if (b.kind === 'exit') { tI = b.oI; tF = b.oF; }
    else if (b.kind === 'jr') { tI = b.oI | 1 << ((w >> 8) & 31); tF = b.oF; }
    else if (b.kind === 'ret') { tI = b.oI & ~UNDEF_RET | 1 << 31; tF = b.oF & ~UNDEF_RET_F; }
    b.tI = tI & -2; b.tF = tF;
    for (var q = b.words.length - 1; q >= 0; q--) {
      w = b.words[q]; var op = w & 255;
      if (op === CALL || op === CALLR) { n--; gI = b.at[n][0] | (op === CALLR ? 1 << ((w >> 8) & 31) : 0); gF = b.at[n][1]; kI = kF = -1; continue; }
      var x = mask(WI[op], w, 31), y = mask(WF[op], w, 15);
      gI = gI & ~x | mask(RI[op], w, 31); kI |= x; gF = gF & ~y | mask(RF[op], w, 15); kF |= y;
    }
    if (b.loop) { gI |= b.dI; gF |= b.dF; }       // budget exit writes back
    b.gI = gI; b.kI = kI; b.gF = gF; b.kF = kF;
  });
  function after(b, f) { var l = f ? b.tF : b.tI; for (var k = 0; k < b.succ.length; k++) l |= f ? b.succ[k].lF : b.succ[k].lI; return l; }
  for (changed = true; changed;) {
    changed = false;
    for (i = blocks.length - 1; i >= 0; i--) {
      b = blocks[i];
      var lI = (b.gI | after(b, false) & ~b.kI) & -2, lF = b.gF | after(b, true) & ~b.kF;
      if (lI !== b.lI || lF !== b.lF) { b.lI = lI; b.lF = lF; changed = true; }
    }
  }
  blocks.forEach(function (b) {
    uI |= b.lI | b.dI | b.oI; uF |= b.lF | b.dF | b.oF;
    b.calls = [];
    if (b.at.length) { // what lives on after each call
      var lI = after(b, false), lF = after(b, true), n = b.at.length;
      for (var q = b.words.length - 1; n > 0; q--) {
        var w = b.words[q], op = w & 255;
        if (op === CALL || op === CALLR) {
          n--; b.calls.unshift({ dI: b.at[n][0], dF: b.at[n][1], lI: lI, lF: lF }); uI |= b.at[n][0] | lI; uF |= b.at[n][1] | lF;
          lI = b.at[n][0] | (op === CALLR ? 1 << ((w >> 8) & 31) : 0); lF = b.at[n][1]; continue;
        }
        lI = (lI & ~mask(WI[op], w, 31) | mask(RI[op], w, 31)); lF = lF & ~mask(WF[op], w, 15) | mask(RF[op], w, 15);
      }
    }
    b.words = null;
  });
  reg.uI = uI & -2; reg.uF = uF;
}

// ---- code generation -------------------------------------------------------------
var OPS = { add: 0x6A, sub: 0x6B, mul: 0x6C, and: 0x71, or: 0x72, xor: 0x73, shl: 0x74, shr: 0x76, sar: 0x75, rotl: 0x77,
  seq: 0x46, sne: 0x47, slt: 0x48, sltu: 0x49, sle: 0x4C, sleu: 0x4D,
  addi: 0x6A, muli: 0x6C, andi: 0x71, ori: 0x72, xori: 0x73, shli: 0x74, shri: 0x76, sari: 0x75,
  slti: 0x48, sltui: 0x49, seqi: 0x46, snei: 0x47, sgti: 0x4A, sgtui: 0x4B,
  clz: 0x67, ctz: 0x68, popc: 0x69,
  beq: 0x46, bne: 0x47, blt: 0x48, bge: 0x4E, bltu: 0x49, bgeu: 0x4F,
  fadd: 0xA0, fsub: 0xA1, fmul: 0xA2, fdiv: 0xA3, fmin: 0xA4, fmax: 0xA5,
  fsqrt: 0x9F, fneg: 0x9A, fabs: 0x99, ffloor: 0x9C, fceil: 0x9B, ftrunc: 0x9D, frint: 0x9E,
  feq: 0x61, flt: 0x63, fle: 0x65, fitod: 0xB7, futod: 0xB8 };
// name: [wasm opcode, scale shift for indexed forms]
var LOADS = { lw: 0x28, lh: 0x2E, lhu: 0x2F, lb: 0x2C, lbu: 0x2D, fld: 0x2B, flw: 0x2A };
var STORES = { sw: 0x36, sh: 0x3B, sb: 0x3A, fst: 0x39, fsw: 0x38 };
var SHIFT = { lw: 2, lh: 1, lhu: 1, lb: 0, lbu: 0, fld: 3, flw: 2, sw: 2, sh: 1, sb: 0, fst: 3, fsw: 2 };

function Gen(jit, reg, local) {
  this.jit = jit; this.M = jit.cpu.M32; this.reg = reg; this.o = []; this.ctx = [];
  this.local = local;                 // pc -> function index inside this module
  this.gi = new Int32Array(32); this.gf = new Int32Array(16);
  var n = 2, i;
  for (i = 1; i < 32; i++) if (reg.uI & (1 << i)) this.gi[i] = n++;
  this.t0 = n++; this.t1 = n++; this.bud = n++;
  this.nI = n - 2;
  for (i = 0; i < 16; i++) if (reg.uF & (1 << i)) this.gf[i] = n++;
  this.nF = n - 2 - this.nI;
}
var G = Gen.prototype;
G.get = function (r) { if (r === 0) { this.o.push(0x41, 0); } else { this.o.push(0x20); uleb(this.o, this.gi[r]); } };
G.set = function (r) { if (r === 0) this.o.push(0x1A); else { this.o.push(0x21); uleb(this.o, this.gi[r]); } };
G.getf = function (r) { this.o.push(0x20); uleb(this.o, this.gf[r & 15]); };
G.setf = function (r) { this.o.push(0x21); uleb(this.o, this.gf[r & 15]); };
G.lget = function (l) { this.o.push(0x20); uleb(this.o, l); };
G.lset = function (l) { this.o.push(0x21); uleb(this.o, l); };
G.ltee = function (l) { this.o.push(0x22); uleb(this.o, l); };
G.con = function (v) { this.o.push(0x41); sleb(this.o, v); };
G.op = function (x) { this.o.push(x); };
G.charge = function () { this.o.push(0x23, 0); this.lget(this.bud); this.o.push(0x6B, 0x24, 0); };      // budget -= bud
G.big = function (r, least, shift) { // a long copy or fill is charged by its length and checked at the next turn of the loop
  this.get(r); this.con(least); this.o.push(0x4B, 0x04, 0x40);
  if (shift) { this.get(r); this.con(shift); this.o.push(0x76, 0x10, 3); }
  this.con(LOOP_SLICE); this.lset(this.bud); this.o.push(0x0B);
};
G.writeBack = function (dI, dF) {
  var o = this.o, i;
  for (i = 1; i < 32; i++) if (dI & (1 << i)) { o.push(0x41, 0); this.get(i); o.push(0x36, 2); uleb(o, i * 4); }
  for (i = 0; i < 16; i++) if (dF & (1 << i)) { o.push(0x41, 0); this.getf(i); o.push(0x39, 3); uleb(o, ST.F + i * 8); }
};
G.reload = function (lI, lF) {
  var o = this.o, i;
  for (i = 1; i < 32; i++) if (lI & (1 << i)) { o.push(0x41, 0, 0x28, 2); uleb(o, i * 4); this.set(i); }
  for (i = 0; i < 16; i++) if (lF & (1 << i)) { o.push(0x41, 0, 0x2B, 3); uleb(o, ST.F + i * 8); this.setf(i); }
};
G.address = function (w, name, indexed) {
  var b = (w >> 13) & 31;
  if (indexed) {
    this.get(b); this.get((w >> 18) & 31);
    if (SHIFT[name]) { this.con(SHIFT[name]); this.op(0x74); }
    this.op(0x6A); this.con(-BASE); this.op(0x6A);
  } else if (b === 0) this.con((w >> 18) - BASE);
  else { this.get(b); this.con((w >> 18) - BASE); this.op(0x6A); }
};
G.insn = function (pc, w, e) {
  var o = this.o, n = e.name, a = (w >> 8) & 31, b = (w >> 13) & 31, c = (w >> 18) & 31, f = e.fmt;
  var indexed = false, base = n;
  if (f === 'mem' || (n.charCodeAt(n.length - 1) === 120 && (LOADS[n.slice(0, -1)] || STORES[n.slice(0, -1)]))) {
    if (f !== 'mem') { indexed = true; base = n.slice(0, -1); }
    this.address(w, base, indexed);
    if (LOADS[base]) {
      o.push(LOADS[base], 0, 0);
      if (base === 'fld') this.setf(a); else if (base === 'flw') { o.push(0xBB); this.setf(a); } else this.set(a);
    } else {
      if (base === 'fst') this.getf(a); else if (base === 'fsw') { this.getf(a); o.push(0xB6); } else this.get(a);
      o.push(STORES[base], 0, 0);
    }
    return;
  }
  switch (n) {
    case 'add': case 'sub': case 'mul': case 'and': case 'or': case 'xor': case 'shl': case 'shr': case 'sar': case 'rotl':
    case 'seq': case 'sne': case 'slt': case 'sltu': case 'sle': case 'sleu':
      if (a === 0) return;
      this.get(b); this.get(c); o.push(OPS[n]); this.set(a); return;
    case 'addi': case 'muli': case 'andi': case 'ori': case 'xori': case 'shli': case 'shri': case 'sari':
    case 'slti': case 'sltui': case 'seqi': case 'snei': case 'sgti': case 'sgtui':
      if (a === 0) return;
      if (b === 0 && n === 'addi') { this.con(w >> 18); this.set(a); return; }
      this.get(b);
      if ((w >> 18) !== 0 || n !== 'addi') { this.con(w >> 18); o.push(OPS[n]); }
      this.set(a); return;
    case 'mulh': case 'mulhu':
      this.get(b); o.push(n === 'mulh' ? 0xAC : 0xAD); this.get(c); o.push(n === 'mulh' ? 0xAC : 0xAD);
      o.push(0x7E, 0x42, 32, 0x88, 0xA7); this.set(a); return;
    case 'div': case 'divu': case 'rem': case 'remu':
      this.get(c); o.push(0x45, 0x04, 0x40); this.con(pc); this.con(3); this.con(0); this.con(0); o.push(0x10, 0, 0x0F, 0x0B);
      if (n === 'div') {
        this.get(c); this.con(-1); o.push(0x46, 0x04, 0x7F); this.con(0); this.get(b); o.push(0x6B, 0x05);
        this.get(b); this.get(c); o.push(0x6D, 0x0B);
      } else { this.get(b); this.get(c); o.push(n === 'divu' ? 0x6E : n === 'rem' ? 0x6F : 0x70); }
      this.set(a); return;
    case 'min': case 'max':
      this.get(b); this.get(c); this.get(b); this.get(c); o.push(n === 'min' ? 0x48 : 0x4A, 0x1B); this.set(a); return;
    case 'clz': case 'ctz': case 'popc': this.get(b); o.push(OPS[n]); this.set(a); return;
    case 'sxb': this.get(b); o.push(0xC0); this.set(a); return;
    case 'sxh': this.get(b); o.push(0xC1); this.set(a); return;
    case 'zxh': this.get(b); this.con(0xffff); o.push(0x71); this.set(a); return;
    case 'sel': this.get(c); this.get((w >> 23) & 31); this.get(b); o.push(0x1B); this.set(a); return;
    case 'lis': if (a) { this.con(w >> 13); this.set(a); } return;
    case 'li': if (a) { this.con(this.M[(pc + 4 - BASE) >> 2]); this.set(a); } return;
    case 'fadd': case 'fsub': case 'fmul': case 'fdiv': case 'fmin': case 'fmax':
      this.getf(b); this.getf(c); o.push(OPS[n]); this.setf(a); return;
    case 'fsqrt': case 'fneg': case 'fabs': case 'ffloor': case 'fceil': case 'ftrunc': case 'frint':
      this.getf(b); o.push(OPS[n]); this.setf(a); return;
    case 'fmov': this.getf(b); this.setf(a); return;
    case 'fsgl': this.getf(b); o.push(0xB6, 0xBB); this.setf(a); return;
    case 'feq': case 'flt': case 'fle': this.getf(b); this.getf(c); o.push(OPS[n]); this.set(a); return;
    case 'fitod': case 'futod': this.get(b); o.push(OPS[n]); this.setf(a); return;
    case 'fdtoi': this.getf(b); o.push(0xFC, 2); this.set(a); return;
    case 'fdtou': this.getf(b); o.push(0xFC, 3); this.set(a); return;
    case 'fdtoim':
      this.getf(b); o.push(0xFC, 2); this.ltee(this.t0); this.con(-0x7fffffff); o.push(0x6A); this.con(1);
      o.push(0x4D, 0x04, 0x7F); this.getf(b); o.push(0x10, 1, 0x05); this.lget(this.t0); o.push(0x0B); this.set(a); return;
    case 'fgetlo': this.getf(b); o.push(0xBD, 0xA7); this.set(a); return;
    case 'fgethi': this.getf(b); o.push(0xBD, 0x42, 32, 0x88, 0xA7); this.set(a); return;
    case 'fmake': this.get(c); o.push(0xAD, 0x42, 32, 0x86); this.get(b); o.push(0xAD, 0x84, 0xBF); this.setf(a); return;
    case 'chk':
      this.get(a); this.get(b); o.push(0x4F, 0x04, 0x40); this.con(pc); this.con(4); this.get(a); this.get(b);
      o.push(0x10, 0, 0x0F, 0x0B); return;
    case 'mcpy': case 'mset':
      this.get(c); o.push(0x04, 0x40);
      this.get(a); this.con(-BASE); o.push(0x6A);
      this.get(b); if (n === 'mcpy') { this.con(-BASE); o.push(0x6A); }
      this.get(c);
      if (n === 'mcpy') o.push(0xFC, 10, 0, 0); else o.push(0xFC, 11, 0);
      this.big(c, 4096, 3); o.push(0x0B); return;
    case 'msetw': this.get(a); this.con(-BASE); o.push(0x6A); this.get(b); this.get(c); o.push(0x10, 2); this.big(c, 1024, 0); return;
    case 'hint': return;
    default: throw new Error('jit: unhandled ' + n);
  }
};
G.call = function (pc, w, e, info) {
  var o = this.o, tgt = 0;
  // ra goes straight to the reserved page
  if (e.name === 'callr') { this.get((w >> 8) & 31); this.lset(this.t1); } else tgt = pc + ((w >> 8) << 2);
  o.push(0x41, 0); this.con(pc + 4); o.push(0x36, 2); uleb(o, 31 * 4);
  this.writeBack(info.dI, info.dF);
  this.lget(0); this.con(MAX_DEPTH); o.push(0x4E, 0x04, 0x40);
  if (e.name === 'callr') this.lget(this.t1); else this.con(tgt);
  o.push(0x0F, 0x0B);
  if (e.name === 'callr') {
    // misaligned or outside the code zone: let the dispatcher raise the trap
    this.lget(this.t1); this.con(15); o.push(0x71); this.lget(this.t1); this.con(CODE_END); o.push(0x4F, 0x72, 0x04, 0x40);
    this.lget(this.t1); this.con(2); this.lget(this.t1); this.con(0); o.push(0x10, 0, 0x0F, 0x0B);
    this.lget(0); this.con(1); o.push(0x6A); this.lget(this.t1);
    this.lget(this.t1); this.con(2); o.push(0x76, 0x28, 2); uleb(o, this.jit.cpu.slotMap);
    o.push(0x11, 0, 0);
  } else {
    this.lget(0); this.con(1); o.push(0x6A); this.con(tgt);
    var fi = this.local.get(tgt);
    if (fi !== undefined) { o.push(0x10); uleb(o, fi); this.reg.calls.push(tgt); }
    else { this.con(this.jit.slotFor(tgt)); o.push(0x11, 0, 0); }
  }
  this.ltee(this.t0); this.con(pc + 4); o.push(0x47, 0x04, 0x40); this.lget(this.t0); o.push(0x0F, 0x0B);
  this.reload(info.lI, info.lF);
};
G.straight = function (b) {
  var self = this, k = 0;
  each(this.M, b, function (pc, w, e) {
    if (e.name === 'call' || e.name === 'callr') self.call(pc, w, e, b.calls[k++]); else self.insn(pc, w, e);
  });
};
G.loopHead = function (b) {
  // charge the budget now and then; leave the region when it is used up
  var o = this.o;
  this.lget(this.bud); this.con(b.cost); o.push(0x6A); this.ltee(this.bud); this.con(LOOP_SLICE);
  o.push(0x4A, 0x04, 0x40);
  this.charge(); this.con(0); this.lset(this.bud);
  o.push(0x23, 0); this.con(0); o.push(0x48, 0x04, 0x40);
  this.writeBack(b.dI, b.dF); this.con(b.pc); o.push(0x0F, 0x0B, 0x0B);
};
G.pay = function (b) { // at the beginning of a block
  if (b.loop) this.loopHead(b);
  else if (b.cost) { this.lget(this.bud); this.con(b.cost); this.o.push(0x6A); this.lset(this.bud); }
};
G.leave = function (b) {
  var w = this.M[(b.end - BASE) >> 2];
  if (this.reg.pays) this.charge();
  if (b.kind === 'exit') { this.writeBack(b.oI, b.oF); this.con(b.end); }
  else if (b.kind === 'jr') { this.writeBack(b.oI, b.oF); this.get((w >> 8) & 31); this.con(-4); this.op(0x71); }
  else { this.writeBack(b.oI & ~UNDEF_RET, b.oF & ~UNDEF_RET_F); this.get(31); this.con(-4); this.op(0x71); }
  this.op(0x0F);
};
G.cond = function (b) {
  var w = this.M[(b.end - BASE) >> 2];
  this.get((w >> 8) & 31); this.get((w >> 13) & 31); this.op(OPS[byOp[w & 255].name]);
};
G.label = function (kind, t) {
  for (var i = this.ctx.length - 1; i >= 0; i--) if (this.ctx[i].kind === kind && this.ctx[i].t === t) return this.ctx.length - 1 - i;
  throw new Error('jit: no label');
};
// Structured control flow from the dominator tree (Ramsey, "Beyond Relooper").
G.tree = function (x) {
  var o = this.o, opened;
  for (;;) {
    opened = false;
    var ys = x.kids.filter(function (k) { return k.merge; });
    if (x.loop) { o.push(0x03, 0x40); this.ctx.push({ kind: 'loop', t: x }); this.within(x, ys, ys.length - 1); this.ctx.pop(); o.push(0x0B, 0x00); return; }
    if (ys.length === 0) { x = this.node(x); if (x === null) return; continue; }
    // the last merge child can be emitted in tail position
    var last = ys[ys.length - 1];
    o.push(0x02, 0x40); this.ctx.push({ kind: 'block', t: last });
    this.within(x, ys, ys.length - 2);
    this.ctx.pop(); o.push(0x0B);
    x = last;
  }
};
G.within = function (x, ys, i) {
  var o = this.o, j;
  for (j = i; j >= 0; j--) { o.push(0x02, 0x40); this.ctx.push({ kind: 'block', t: ys[j] }); }
  var next = this.node(x);
  if (next !== null) this.tree(next);
  for (j = 0; j <= i; j++) { this.ctx.pop(); o.push(0x0B); this.tree(ys[j]); }
};
// Emits a block; returns a successor that should be emitted next in place, or null.
G.node = function (x) {
  this.pay(x);
  this.straight(x);
  var o = this.o;
  if (x.kind === 'fall') return this.goto(x, x.succ[0]);
  if (x.kind === 'bra') {
    this.cond(x);
    var t = x.succ[0], f = x.succ[1];
    if (t.rpo > x.rpo && !t.merge && f.rpo > x.rpo && !f.merge && t.size > f.size) { o.push(0x45); var other = t; t = f; f = other; }    // the smaller part goes inside: long rows of `if` don't nest
    if (t.rpo <= x.rpo) { o.push(0x0D); uleb(o, this.label('loop', t)); }
    else if (t.merge) { o.push(0x0D); uleb(o, this.label('block', t)); }
    else { o.push(0x04, 0x40); this.ctx.push({ kind: 'if', t: null }); this.tree(t); this.ctx.pop(); o.push(0x0B); }
    return this.goto(x, f);
  }
  if (x.kind === 'switch') {
    var n = x.succ.length - 1;
    this.get((this.M[(x.end - BASE) >> 2] >> 8) & 31);
    o.push(0x0E); uleb(o, n);
    for (var i = 0; i <= n; i++) uleb(o, x.succ[i].rpo <= x.rpo ? this.label('loop', x.succ[i]) : this.label('block', x.succ[i]));
    return null;
  }
  this.leave(x);
  return null;
};
G.goto = function (x, t) {
  var o = this.o;
  if (t.rpo <= x.rpo) { o.push(0x0C); uleb(o, this.label('loop', t)); return null; }
  if (t.merge) { o.push(0x0C); uleb(o, this.label('block', t)); return null; }
  return t;
};
// Fallback for irreducible graphs: a dispatch loop.
G.dispatch = function () {
  var o = this.o, bs = this.reg.blocks, i, self = this;
  o.push(0x03, 0x40);
  for (i = 0; i < bs.length; i++) o.push(0x02, 0x40);
  this.lget(this.t1); o.push(0x0E); uleb(o, bs.length - 1);
  for (i = 0; i < bs.length; i++) uleb(o, i);
  bs.forEach(function (b, k) {
    o.push(0x0B);
    self.pay(b);
    self.straight(b);
    var top = bs.length - 1 - k;
    if (b.kind === 'fall') { self.con(b.succ[0].rpo); }
    else if (b.kind === 'bra') { self.con(b.succ[0].rpo); self.con(b.succ[1].rpo); self.cond(b); o.push(0x1B); }
    else if (b.kind === 'switch') {
      var n = b.succ.length - 1, w = self.M[(b.end - BASE) >> 2];
      self.con(b.succ[n].rpo);
      for (var j = 0; j < n; j++) { self.con(b.succ[j].rpo); self.get((w >> 8) & 31); self.con(j); o.push(0x46); /* cond picks */ self.pick(); }
    } else { self.leave(b); return; }
    self.lset(self.t1); o.push(0x0C); uleb(o, top);
  });
  o.push(0x0B);
};
G.pick = function () { // stack: old new cond -> cond ? new : old
  this.o.push(0x45, 0x1B);
};
G.body = function () {
  var o = this.o, r = this.reg;
  // entry charge
  o.push(0x23, 0); this.con(12); o.push(0x6B); this.ltee(this.t0); o.push(0x24, 0);
  this.lget(this.t0); this.con(0); o.push(0x48, 0x04, 0x40); this.con(r.entry.pc); o.push(0x0F, 0x0B);
  this.reload(r.entry.lI, r.entry.lF);
  var at = o.length, plain = !r.reducible;
  if (!plain) try { this.tree(r.entry); } catch (e) { // blocks nested too deeply for a recursive walk
    if (!deep(e)) throw e;
    plain = true; o.length = at; this.ctx = []; r.calls = [];
  }
  if (plain) this.dispatch();
  o.push(0x00, 0x0B);
  var out = [];
  uleb(out, 2); uleb(out, this.nI); out.push(0x7F); uleb(out, this.nF); out.push(0x7C);
  var full = []; uleb(full, out.length + o.length);
  return [full, out, o];
};

function deep(e) { return e instanceof RangeError || e.name === 'InternalError'; }   // too much recursion, in all browsers

// ---- modules ---------------------------------------------------------------------
var HDR = [0, 0x61, 0x73, 0x6D, 1, 0, 0, 0];
// type numbers in both modules: 0 (i32 i32) i32, 1 trap, 2 toint, 3 msetw, 4 charge
function types(out) { section(out, 1, [5, 0x60, 2, 0x7F, 0x7F, 1, 0x7F, 0x60, 4, 0x7F, 0x7F, 0x7F, 0x7F, 1, 0x7F, 0x60, 1, 0x7C, 1, 0x7F, 0x60, 3, 0x7F, 0x7F, 0x7F, 0, 0x60, 1, 0x7F, 0]); }
function imports(names) {
  var im = [3 + names.length];
  str(im, 'e'); str(im, 'm'); im.push(2, 0); uleb(im, 1);
  str(im, 'e'); str(im, 't'); im.push(1, 0x70, 0); uleb(im, 1);
  str(im, 'e'); str(im, 'b'); im.push(3, 0x7F, 1);
  names.forEach(function (n, i) { str(im, 'e'); str(im, n); im.push(0, i + 1); });
  return im;
}
function helperModule(ram) {
  var out = HDR.slice(); types(out); section(out, 2, imports([]));
  section(out, 3, [4, 3, 4, 0, 0]);
  var ex = [4]; ['msetw', 'charge', 'stub', 'run'].forEach(function (n, i) { str(ex, n); ex.push(0, i); }); section(out, 7, ex);
  // msetw(d, val, n): fill words; nothing is written unless all of it lies in memory
  var body = [1, 1, 0x7E,                                    // local 3: i64
    0x20, 2, 0x45, 0x04, 0x40, 0x0F, 0x0B, 0x20, 0, 0xAD, 0x20, 2, 0xAD, 0x42, 2, 0x86, 0x7C, 0x42]; sleb(body, ram);
  body.push(0x56, 0x04, 0x40, 0x00, 0x0B, 0x20, 2, 0x41); sleb(body, 1024); body.push(0x4B, 0x04, 0x40, 0x20, 2, 0x41, 1, 0x76, 0x10, 1, 0x0B,
    0x20, 1, 0xAD, 0x22, 3, 0x20, 3, 0x42, 32, 0x86, 0x84, 0x21, 3,
    0x02, 0x40, 0x03, 0x40, 0x20, 2, 0x41, 2, 0x49, 0x0D, 1,
    0x20, 0, 0x20, 3, 0x37, 0, 0, 0x20, 0, 0x41, 8, 0x6A, 0x21, 0, 0x20, 2, 0x41, 2, 0x6B, 0x21, 2, 0x0C, 0, 0x0B, 0x0B,
    0x20, 2, 0x04, 0x40, 0x20, 0, 0x20, 1, 0x36, 0, 0, 0x0B, 0x0B);
  // charge(n): budget -= n, unless it is used up already (so that it can't wrap around)
  var charge = [0, 0x23, 0, 0x41, 0, 0x4E, 0x04, 0x40, 0x23, 0, 0x20, 0, 0x6B, 0x24, 0, 0x0B, 0x0B];
  var stub = [0, 0x20, 1, 0x0B];                             // not translated: back to the dispatcher
  // run(slot, pc): the way in from outside; takes the budget from the reserved page and puts the rest back
  var run = [0, 0x41, 0, 0x28, 2]; uleb(run, ST.BUDGET); run.push(0x24, 0, 0x41, 0, 0x20, 1, 0x20, 0, 0x11, 0, 0, 0x21, 0, 0x41, 0, 0x23, 0, 0x36, 2); uleb(run, ST.BUDGET); run.push(0x20, 0, 0x0B);
  var code = [4]; [body, charge, stub, run].forEach(function (f) { uleb(code, f.length); append(code, f); });
  section(out, 10, code);
  return new Uint8Array(out);
}

function Jit(cpu) {
  this.cpu = cpu;
  this.table = new WebAssembly.Table({ element: 'anyfunc', initial: 8192 });
  this.budget = new WebAssembly.Global({ value: 'i32', mutable: true }, 0);
  var h = new WebAssembly.Instance(new WebAssembly.Module(helperModule(cpu.ram)), { e: { m: cpu.memory, t: this.table, b: this.budget } }).exports;
  this.stub = h.stub; this.start = h.run;
  this.next = 1;
  this.slots = new Map();                 // pc -> slot (allocated, maybe still a stub); a slot stays with its pc, for translated calls name it
  this.regs = new Map();                  // pc -> {pc, lo, hi, calls} of what is translated: where its instructions lie, what it calls without a slot
  for (var i = 0; i < 8192; i++) this.table.set(i, this.stub);
  var S = cpu.M32;
  this.imports = { e: {
    m: cpu.memory, t: this.table, b: this.budget,
    trap: function (pc, cause, x, y) { S[ST.TRAPC >> 2] = cause; S[ST.TRAPARG >> 2] = x; S[ST.TRAPARG2 >> 2] = y; return pc | 1; },
    toint: function (x) { return x | 0; },
    msetw: h.msetw, charge: h.charge
  } };
  this.asyncOnly = false; this.busy = false; this.late = []; this.stats = { modules: 0, regions: 0, insns: 0, bytes: 0, ms: 0, refused: 0 };
  this.refusal = null;
  this.knot = null;                       // where the last hopelessly tangled code lies (see regionAt)
}
var J = Jit.prototype;
J.slotFor = function (pc) {
  var s = this.slots.get(pc);
  if (s !== undefined) return s;
  s = this.next++;
  if (s >= this.table.length) {
    var old = this.table.length; this.table.grow(old);
    for (var i = old; i < old * 2; i++) this.table.set(i, this.stub);
  }
  this.slots.set(pc, s);
  return s;
};
// Returns the slot of translated code for pc, or 0 if it is not available (yet).
J.compile = function (pc) {
  if (this.busy) return 0;
  if (this.next > MAX_SLOTS) this.flush();
  var t0 = Date.now(), S = this.cpu.M32, slot = 0;
  try { slot = this.batch(pc, BATCH); }
  catch (e) {
    try { slot = this.batch(pc, 1); }
    catch (e2) { this.cpu.entry[pc >> 2] = -1; this.stats.refused++; this.refusal = e2; }      // the interpreter can always do it
  }
  this.stats.ms += Date.now() - t0;
  return slot;
};
J.batch = function (pc, most) {
  var cpu = this.cpu, M = cpu.M32, regs = [], queue = [pc], seen = new Set([pc]), total = 0;
  while (queue.length && regs.length < most && total < BATCH_INSNS) {
    var p = queue.shift();
    if (cpu.entry[p >> 2] !== 0) continue;
    var rg = regionAt(M, p, this);
    if (rg.insns === 0 || (rg.entry.kind === 'exit' && rg.entry.end === p)) { cpu.entry[p >> 2] = -1; continue; }
    analyse(M, rg);
    regs.push(rg); total += rg.insns;
    rg.callees.forEach(function (c) {
      if (!seen.has(c) && c > 0 && c < CODE_END && cpu.count[c >> 2] > 0) { seen.add(c); queue.push(c); }
    });
  }
  if (cpu.entry[pc >> 2] === -1) return 0;
  M[ST.BUDGET >> 2] -= total * 2000;      // translating takes time too
  var local = new Map(), self = this;
  regs.forEach(function (rg, i) { local.set(rg.entry.pc, 4 + i); });
  var out = HDR.slice(), i;
  types(out); section(out, 2, imports(['trap', 'toint', 'msetw', 'charge']));
  var fs = []; uleb(fs, regs.length); for (i = 0; i < regs.length; i++) fs.push(0); section(out, 3, fs);
  var ex = []; uleb(ex, regs.length); for (i = 0; i < regs.length; i++) { str(ex, 'f' + i); ex.push(0); uleb(ex, 4 + i); } section(out, 7, ex);
  var bodies = [], size = 0, cnt = []; uleb(cnt, regs.length);
  regs.forEach(function (rg) {
    var parts = new Gen(self, rg, local).body();
    parts.forEach(function (p) { bodies.push(p); size += p.length; });
  });
  var names = []; uleb(names, regs.length);
  regs.forEach(function (rg, i) { uleb(names, 4 + i); str(names, 'w_' + rg.entry.pc.toString(16)); });
  var nm = []; str(nm, 'name'); nm.push(1); uleb(nm, names.length); append(nm, names);
  var tail = []; section(tail, 0, nm);
  out.push(10); uleb(out, size + cnt.length); append(out, cnt);
  var bytes = new Uint8Array(out.length + size + tail.length), at = out.length;
  bytes.set(out);
  bodies.forEach(function (p) { bytes.set(p, at); at += p.length; });
  bytes.set(tail, at);
  this.stats.modules++; this.stats.regions += regs.length; this.stats.insns += total; this.stats.bytes += bytes.length;
  var made = regs.map(function (rg) { return { pc: rg.entry.pc, lo: rg.lo, hi: rg.hi, calls: rg.calls }; });
  if (!this.asyncOnly) {
    try {
      this.install(made, new WebAssembly.Instance(new WebAssembly.Module(bytes), this.imports));
      return cpu.entry[pc >> 2];
    } catch (err) {
      if (!(err instanceof RangeError) || !/thread|sync/i.test(err.message)) throw err;
      this.asyncOnly = true;      // this browser refuses large synchronous compiles
    }
  }
  this.busy = true; this.late = [];
  WebAssembly.instantiate(bytes, this.imports).then(function (res) {
    self.busy = false;
    // instructions that changed meanwhile: start again
    if (!self.late.some(function (l) { return made.some(function (r) { return touches(r, l[0], l[1]); }); })) self.install(made, res.instance);
  }, function (e) {
    self.busy = false; self.refusal = e; self.stats.refused++;
    made.forEach(function (r) { cpu.entry[r.pc >> 2] = -1; });
  });
  return 0;
};
J.install = function (made, inst) {
  var cpu = this.cpu, self = this;
  made.forEach(function (r, i) {
    var pc = r.pc, slot = self.slotFor(pc);
    self.table.set(slot, inst.exports['f' + i]);
    self.regs.set(pc, r);
    cpu.entry[pc >> 2] = slot;
    if ((pc & 15) === 0) cpu.M32[(cpu.slotMap + (pc >> 2)) >> 2] = slot;
  });
};
J.enter = function (slot, pc) {
  var cpu = this.cpu, next;
  try { next = this.start(slot, pc); }
  catch (e) {
    cpu.M32[ST.BUDGET >> 2] = this.budget.value;
    if (!(e instanceof WebAssembly.RuntimeError)) {
      if (deep(e)) { cpu.halted = { cause: 99, epc: pc, info: 0, info2: 0, message: 'host stack overflow' }; return; }
      throw e;
    }
    // best effort: the innermost translated function names the faulting region
    var m = /w_([0-9a-f]+)/.exec(e.stack || ''), at = m ? parseInt(m[1], 16) : pc;
    this.lastFault = e.stack;
    cpu.trap(2, at, 0, 0);
    return;
  }
  if (next & 1) {
    var S = cpu.M32;
    cpu.trap(S[ST.TRAPC >> 2], next & -2, S[ST.TRAPARG >> 2], S[ST.TRAPARG2 >> 2]);
  } else cpu.pc = next;
};
function touches(r, start, end) { return r.lo < end && r.hi > start; }
// Forgets everything made of instructions in [start, start + len), and what calls it directly.
J.invalidate = function (start, len) {
  var cpu = this.cpu, end = start + len, gone = new Set(), regs = this.regs, more;
  if (this.busy) this.late.push([start, end]);
  this.knot = null;
  regs.forEach(function (r) { if (touches(r, start, end)) gone.add(r.pc); });
  if (gone.size) do {
    more = false;
    regs.forEach(function (r) { if (!gone.has(r.pc) && r.calls.some(function (c) { return gone.has(c); })) { gone.add(r.pc); more = true; } });
  } while (more);
  gone.forEach(this.drop, this);
  var a = Math.max(0, start >>> 2), b = Math.min(cpu.entry.length, (end + 3) >>> 2);
  if (a < b) { cpu.entry.fill(0, a, b); cpu.count.fill(0, a, b); }
};
J.drop = function (pc) {
  var cpu = this.cpu;
  this.table.set(this.slots.get(pc), this.stub); this.regs.delete(pc); cpu.entry[pc >> 2] = 0;
  if ((pc & 15) === 0) cpu.M32[(cpu.slotMap + (pc >> 2)) >> 2] = 0;
};
// Hours of new programs have used many slots: start from nothing, nobody is inside translated code now.
J.flush = function () { Array.from(this.regs.keys()).forEach(this.drop, this); this.slots.clear(); this.next = 1; };
module.exports = { Jit: Jit };
