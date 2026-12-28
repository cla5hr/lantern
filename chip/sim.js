'use strict';
// Runs chips. Takes the Verilog files, makes one WebAssembly function of them that does one tick of the clock after the other,
// and lets JavaScript set the inputs and look at everything. Needs nothing but this folder.
//   var chip = require('./sim.js').load(['wick.v'], { top: 'wick', stop: 'port_wait' });
//   chip.set('reset', 1); chip.run(1); chip.get('pc'); chip.memory('ram')[0]
// run(n) ticks up to n times, but stops before a tick in which the signal named by `stop` is 1 (not before the first one).
// Two kinds of values only, 0 and 1: what a real chip has at power-on where the text says nothing is taken as 0.
//
//   node chip/sim.js FILE.v... --top NAME        says how large the thing is and whether it is understood
var fs = require('fs'), path = require('path'), parse = require('./verilog.js').parse, N = require('./net.js');
var K = N.K, SLICE = N.SLICE, CAT = N.CAT, BIN = N.BIN, NOT = N.NOT, MUX = N.MUX, REF = N.REF, isK = N.isK;

// ---- order: every process after those whose results it uses ----
function uses(body, reads, writes, late) {
  function value(e) {
    switch (e.op) {
      case 'const': return;
      case 'ref': reads.add(e.sig); return;
      case 'next': return;
      case 'rd': value(e.a); return;
      case 'cat': e.l.forEach(value); return;
      case 'mux': value(e.c); value(e.a); value(e.b); return;
      default: value(e.a); if (e.b) value(e.b);
    }
  }
  (function list(l) {
    l.forEach(function (x) {
      switch (x.s) {
        case 'set': value(x.e); (x.late ? late : writes).add(x.sig); return;
        case 'write': value(x.a); value(x.e); return;
        case 'if': value(x.c); list(x.t); list(x.f); return;
        case 'case': value(x.e); x.arms.forEach(function (a) { list(a.do); }); list(x.other); return;
      }
    });
  })(body);
}
// Which bits does it set at all, and which on every way through it? `sure` ones are Maps from the signal to its bits.
function settled(body, any) {
  var sure = new Map();
  function add(m, g, bits) { m.set(g, (m.get(g) || 0n) | bits); }
  function common(maps) { var m = new Map(); maps[0].forEach(function (bits, g) { maps.forEach(function (o) { bits &= o.get(g) || 0n; }); if (bits) m.set(g, bits); }); m.forEach(function (bits, g) { add(sure, g, bits); }); }
  body.forEach(function (x) {
    if (x.s === 'set') { var bits = N.ones(x.w) << BigInt(x.lo); add(any, x.sig, bits); add(sure, x.sig, bits); }
    else if (x.s === 'if') common([settled(x.t, any), settled(x.f, any)]);
    else if (x.s === 'case') {
      var ways = x.arms.map(function (a) { return settled(a.do, any); }), w = x.e.w, all = w <= 10, v;
      function meant(v) { return x.arms.some(function (a) { return a.is.some(function (l) { return (v & l.care) === (l.v & l.care); }); }); }
      for (v = 0n; all && v < 1n << BigInt(w); v++) all = meant(v);
      if (!all) ways.push(settled(x.other, any)); if (ways.length) common(ways);
    }
  });
  return sure;
}
function order(net, keep) {
  var comb = [], ticks = [], by = new Map(), wanted = [];
  net.procs.forEach(function (p) {
    p.reads = new Set(); p.writes = new Set(); p.late = new Set(); uses(p.body, p.reads, p.writes, p.late);
    if (p.clocked) { ticks.push(p); p.late.forEach(function (g) { if (g.clocked && g.clocked !== p) throw new Error(g.name + ' is set in two places: ' + p.name + ', ' + g.clocked.name); g.clocked = p; }); return; }
    if (p.late.size) throw new Error(p.name + ': <= belongs into always @(posedge …)');
    var any = new Map(), sure = settled(p.body, any);
    any.forEach(function (bits, g) {
      if (bits !== (sure.get(g) || 0n)) throw new Error(g.name + ' does not always get a value in ' + p.name + ': a wire can not remember');
      if ((g.driven || 0n) & bits) throw new Error(g.name + ' is set in ' + p.name + ' and in ' + by.get(g)[0].name); g.driven = (g.driven || 0n) | bits;
    });
    comb.push(p); p.writes.forEach(function (g) { if (!by.has(g)) by.set(g, []); by.get(g).push(p); });
  });
  ticks.forEach(function (p) {
    p.writes.forEach(function (g) { g.inner = p; });
    var c = p.clock, turns = 0;                                 // there is one clock: follow its wire to the outside
    while (by.has(c)) { var d = by.get(c)[0].body; if (d.length !== 1 || d[0].e.op !== 'ref' || turns++ > 50) throw new Error(p.name + ': the clock ' + p.clock.name + ' is not a plain wire'); c = d[0].e.sig; }
    if (net.clock && net.clock !== c) throw new Error('two clocks: ' + net.clock.name + ' and ' + c.name); net.clock = c;
  });
  net.signals.forEach(function (g) { if (g.clocked && by.has(g)) throw new Error(g.name + ' is set in ' + g.clocked.name + ' and in ' + by.get(g)[0].name); });
  net.procs.forEach(function (p) { p.reads.forEach(function (g) { if (g.inner && g.inner !== p) throw new Error(g.name + ' is set with = in ' + g.inner.name + ' and used in ' + p.name); }); });
  // only what is needed, inputs first
  var sorted = [], state = new Map();
  function visit(p, from) {
    var s = state.get(p); if (s === 2) return;
    if (s === 1) { var i = from.indexOf(p); throw new Error('a circle of wires:\n  ' + from.slice(i).concat(p).map(function (q) { return q.name + ' ' + q.part + ' sets ' + Array.from(q.writes).slice(0, 4).map(function (g) { return g.name; }).join(' '); }).join('\n  ')); }
    state.set(p, 1); from.push(p);
    p.reads.forEach(function (g) { if (!p.writes.has(g)) (by.get(g) || []).forEach(function (q) { visit(q, from); }); });
    from.pop(); state.set(p, 2); sorted.push(p);
  }
  function need(g) { (by.get(g) || []).forEach(function (q) { visit(q, []); }); }
  ticks.forEach(function (p) { p.reads.forEach(need); }); keep.forEach(need);
  return { comb: sorted, ticks: ticks, unused: comb.length - sorted.length };
}

// ---- WebAssembly ----
var I32 = 0x7F, I64 = 0x7E;
function Code() { this.o = []; this.types = []; this.cache = new Map(); }
var C = Code.prototype;
C.b = function () { for (var i = 0; i < arguments.length; i++) this.o.push(arguments[i]); };
C.u = function (v) { while (v > 127) { this.o.push((v & 127) | 128); v = Math.floor(v / 128); } this.o.push(v); };
C.i32 = function (v) { v = Number(BigInt.asIntN(32, BigInt(v))); this.o.push(0x41); for (;;) { var b = v & 127; v >>= 7; if ((v === 0 && !(b & 64)) || (v === -1 && (b & 64))) { this.o.push(b); return; } this.o.push(b | 128); } };
C.i64 = function (v) { v = BigInt.asIntN(64, BigInt(v)); this.o.push(0x42); for (;;) { var b = Number(v & 127n); v >>= 7n; if ((v === 0n && !(b & 64)) || (v === -1n && (b & 64))) { this.o.push(b); return; } this.o.push(b | 128); } };
C.local = function (type) { this.types.push(type); return this.types.length + 1; };       // 0 and 1 are the parameters
C.get = function (i) { this.o.push(0x20); this.u(i); };
C.put = function (i) { this.o.push(0x21); this.u(i); };
C.k = function (wide, v) { if (wide) this.i64(v); else this.i32(v); };
// Where a signal lives: one local for up to 64 bits, more for wider ones.
C.home = function (g) { if (!g.at) { g.at = []; for (var lo = 0; lo < g.w; lo += 64) g.at.push(this.local(g.w > 32 ? I64 : I32)); } return g.at; };
C.next = function (g) { if (!g.nx) { this.home(g); g.nx = g.at.map(function () { return this.local(g.w > 32 ? I64 : I32); }, this); } return g.nx; };

// low(e): the same value, made only of steps that work on up to 64 bits. Steps on wider ones are written out at once, into locals.
C.low = function (e) {
  var self = this, i, r, a, b, n;
  if (e.w > 64) throw new Error('low() of ' + e.w + ' bits');
  function lows(op) { a = self.low(e.a); b = e.b && self.low(e.b); return { op: op || e.op, w: e.w, a: a, b: b }; }
  switch (e.op) {
    case 'const': return e;
    case 'ref': return { op: 'loc', w: e.w, i: this.home(e.sig)[0] };
    case 'next': return { op: 'loc', w: e.w, i: this.next(e.sig)[0] };
    case 'loc': return e;
    case 'rd': if (e.mem.w > 64) throw new Error('memory ' + e.mem.name + ' is too wide'); return { op: 'rd', w: e.w, mem: e.mem, a: this.low(e.a) };
    case 'slice': if (e.a.w > 64) return this.piece(e.a, e.lo, e.w); return SLICE(this.low(e.a), e.lo, e.w);
    case 'cat': return CAT(e.l.map(function (x) { return self.low(x); }));
    case 'not': return NOT(this.low(e.a));
    case 'mux': return MUX(this.low(e.c), this.low(e.a), this.low(e.b));
    case 'sext': return { op: 'sext', w: e.w, a: this.low(e.a) };
    case 'any': if (e.a.w <= 64) return lows(); r = null; for (i = 0; i < e.a.w; i += 64) { n = this.piece(e.a, i, Math.min(64, e.a.w - i)); n = { op: 'any', w: 1, a: n }; r = r ? BIN('or', r, n) : n; } return r;
    case 'par': if (e.a.w <= 64) return lows(); r = K(1, 0); for (i = 0; i < e.a.w; i += 64) r = BIN('xor', r, { op: 'par', w: 1, a: this.piece(e.a, i, Math.min(64, e.a.w - i)) }); return r;
    case 'eq': if (e.a.w <= 64) return lows(); r = K(1, 1); for (i = 0; i < e.a.w; i += 64) { n = Math.min(64, e.a.w - i); r = BIN('and', r, BIN('eq', this.piece(e.a, i, n), this.piece(e.b, i, n))); } return r;
    case 'ltu': case 'lts':
      if (e.a.w <= 64) return lows(); r = K(1, 0);
      for (i = 0; i < e.a.w; i += 64) { n = Math.min(64, e.a.w - i); a = this.piece(e.a, i, n); b = this.piece(e.b, i, n); r = BIN('or', BIN(i + n === e.a.w ? e.op : 'ltu', a, b), BIN('and', BIN('eq', a, b), r)); }
      return r;
    default: return lows();
  }
};
C.piece = function (e, lo, w) { // bits lo … lo+w-1 of a wide value, w up to 64
  var self = this, out, at, home, k, n;
  if (e.w <= 64) return SLICE(this.low(e), lo, w);
  switch (e.op) {
    case 'const': return K(w, e.v >> BigInt(lo));
    case 'ref': case 'next':
      home = e.op === 'ref' ? this.home(e.sig) : this.next(e.sig); out = [];
      while (w > 0) { k = lo >> 6; n = Math.min(w, 64 - (lo & 63)); out.push(SLICE({ op: 'loc', w: Math.min(64, e.w - k * 64), i: home[k], wide: true }, lo & 63, n)); lo += n; w -= n; }
      return CAT(out);
    case 'cat':
      out = []; at = 0;
      e.l.forEach(function (x) { var a = Math.max(lo, at), b = Math.min(lo + w, at + x.w); if (a < b) out.push(self.piece(x, a - at, b - a)); at += x.w; });
      return CAT(out);
    case 'and': case 'or': case 'xor': return BIN(e.op, this.piece(e.a, lo, w), this.piece(e.b, lo, w));
    case 'not': return NOT(this.piece(e.a, lo, w));
    case 'mux': return MUX(this.once(e.c), this.piece(e.a, lo, w), this.piece(e.b, lo, w));
    case 'slice': return this.piece(e.a, e.lo + lo, w);
    case 'sext':
      if (lo + w <= e.a.w) return this.piece(e.a, lo, w);
      k = this.piece(e.a, e.a.w - 1, 1); if (lo >= e.a.w) return N.SEXT(k, w);
      return CAT([this.piece(e.a, lo, e.a.w - lo), N.SEXT(k, w - (e.a.w - lo))]);
    default: return this.piece(REF(this.hold(e)), lo, w);
  }
};
C.once = function (e) { // a small value that is needed several times
  if (isK(e) || e.op === 'ref') return this.low(e);
  var g = this.cache.get(e); if (!g) { var x = this.low(e); g = { op: 'loc', w: e.w, i: this.local(e.w > 32 ? I64 : I32) }; this.emit(x); this.put(g.i); this.cache.set(e, g); }
  return g;
};
C.hold = function (e) { // sums and shifts of more than 64 bits, 64 at a time
  var g = this.cache.get(e), i, n, a, b, c, self = this, parts = Math.ceil(e.w / 64); if (g) return g;
  g = { name: 'wide', w: e.w }; this.home(g); this.cache.set(e, g);
  function keep(x) { var l = { op: 'loc', w: 64, i: self.local(I64), wide: true }; self.emit(x); self.put(l.i); return l; }
  function whole(x, i) { return N.CAT([self.piece(x, i, Math.min(64, x.w - i))].concat(x.w - i < 64 ? [K(64 - (x.w - i), 0)] : [])); }
  var ea = e.a, eb = e.b;
  if (e.op === 'neg') { eb = ea; ea = K(e.w, 0); }
  if (e.op === 'add' || e.op === 'sub' || e.op === 'neg') {
    var carry = null, up = e.op === 'add';
    for (i = 0; i < parts; i++) {
      a = keep(whole(ea, i * 64)); b = keep(whole(eb, i * 64)); c = keep(BIN(up ? 'add' : 'sub', a, b));
      var over = up ? BIN('ltu', c, a) : BIN('ltu', a, b);
      if (carry) { b = keep(BIN(up ? 'add' : 'sub', c, CAT([carry, K(63, 0)]))); over = BIN('or', over, up ? BIN('ltu', b, c) : BIN('ltu', c, b)); c = b; }
      if (i < parts - 1) { n = this.local(I32); this.emit(over); this.put(n); carry = { op: 'loc', w: 1, i: n }; }
      n = Math.min(64, e.w - i * 64); this.emit(SLICE(c, 0, n)); if (n <= 32) this.b(0xAD); this.put(g.at[i]);
    }
    return g;
  }
  if (e.op === 'shl' || e.op === 'shr' || e.op === 'sar') { // by steps: 64, 32, 16, …
    n = this.once(e.b); var steps = 0, x = ea, last = null; while (1 << steps < e.w) steps++;
    if (n.w > steps) last = NOT(BIN('ltu', n, K(n.w, e.w)));
    for (i = Math.min(steps, n.w) - 1; i >= 0; i--) {
      var t = { name: 'step', w: e.w }, v = MUX(SLICE(n, i, 1), N.SHIFT(e.op, x, K(8, 1 << i)), x); this.home(t); this.wide(t.at, v); x = REF(t);
    }
    if (last) x = MUX(last, e.op === 'sar' ? N.SEXT(SLICE(x, e.w - 1, 1), e.w) : K(e.w, 0), x);
    this.wide(g.at, x); return g;
  }
  if (e.op === 'mul') { // as at school, with digits of 32 bits
    var sum = K(e.w, 0), j;
    for (i = 0; i < e.w; i += 32) for (j = 0; i + j < e.w; j += 32) {
      a = N.WIDEN(SLICE(ea, i, Math.min(32, e.w - i)), 64, false); b = N.WIDEN(SLICE(eb, j, Math.min(32, e.w - j)), 64, false);
      sum = BIN('add', sum, SLICE(CAT([K(i + j, 0), BIN('mul', a, b), K(e.w, 0)].filter(function (y) { return y.w; })), 0, e.w));
    }
    this.wide(g.at, sum); return g;
  }
  throw new Error('no way to do ' + e.op + ' with ' + e.w + ' bits');
};
C.wide = function (at, e) { // all pieces first, then all into their places
  for (var i = 0; i < at.length; i++) { var n = Math.min(64, e.w - i * 64), p = this.piece(e, i * 64, n); this.emit(p); if (e.w > 64 && n <= 32) this.b(0xAD); }
  for (i = at.length - 1; i >= 0; i--) this.put(at[i]);
};

function cost(e) { switch (e.op) { case 'const': case 'loc': return 1; case 'rd': return 4 + cost(e.a); case 'cat': return e.l.reduce(function (n, x) { return n + 2 + cost(x); }, 0); case 'mux': return 2 + cost(e.c) + cost(e.a) + cost(e.b); default: return 1 + cost(e.a) + (e.b ? cost(e.b) : 0); } }
// Leaves the value on the stack: an i32 for up to 32 bits, else an i64; what is above its size is 0.
C.emit = function (e) {
  var w = e.w, wide = w > 32, self = this, a = e.a, b = e.b, n, at;
  function both() { self.emit(a); self.emit(b); }
  function cut() { if (w !== 32 && w !== 64) { self.k(wide, N.ones(w)); self.b(wide ? 0x83 : 0x71); } }
  function signed(x) { // as a full signed number
    self.emit(x); var big = x.w > 32, k = (big ? 64 : 32) - x.w; if (!k) return;
    if (!big && x.w === 8) { self.b(0xC0); return; } if (!big && x.w === 16) { self.b(0xC1); return; }
    self.k(big, k); self.b(big ? 0x86 : 0x74); self.k(big, k); self.b(big ? 0x87 : 0x75);
  }
  switch (e.op) {
    case 'const': this.k(wide, e.v); return;
    case 'loc': this.get(e.i); if (e.wide && !wide) this.b(0xA7); return;
    case 'slice':
      var big = a.w > 32 || (a.op === 'loc' && a.wide);
      if (a.op === 'loc') this.get(a.i); else this.emit(a);
      if (e.lo) { this.k(big, e.lo); this.b(big ? 0x88 : 0x76); }
      if (big && !wide) this.b(0xA7);
      if (e.lo + w < a.w) cut(); return;
    case 'cat':
      at = 0; n = 0;
      e.l.forEach(function (x) {
        if (!(isK(x) && x.v === 0n)) { self.emit(x); if (wide && x.w <= 32) self.b(0xAD); if (at) { self.k(wide, at); self.b(wide ? 0x86 : 0x74); } if (n++) self.b(wide ? 0x84 : 0x72); }
        at += x.w;
      });
      if (!n) this.k(wide, 0); return;
    case 'not': this.emit(a); if (w === 1) { this.b(0x45); return; } this.k(wide, N.ones(w)); this.b(wide ? 0x85 : 0x73); return;
    case 'and': both(); this.b(wide ? 0x83 : 0x71); return;
    case 'or': both(); this.b(wide ? 0x84 : 0x72); return;
    case 'xor': both(); this.b(wide ? 0x85 : 0x73); return;
    case 'add': both(); this.b(wide ? 0x7C : 0x6A); cut(); return;
    case 'sub': both(); this.b(wide ? 0x7D : 0x6B); cut(); return;
    case 'mul': both(); this.b(wide ? 0x7E : 0x6C); cut(); return;
    case 'neg': this.k(wide, 0); this.emit(a); this.b(wide ? 0x7D : 0x6B); cut(); return;
    case 'sext':
      if (a.w === 1) { this.k(wide, 0); this.emit(a); if (wide) this.b(0xAD); this.b(wide ? 0x7D : 0x6B); cut(); return; }
      signed(a); if (wide && a.w <= 32) this.b(0xAC); cut(); return;
    case 'any': this.emit(a); if (a.w === 1) return; if (a.w > 32) { this.b(0x50, 0x45); return; } this.b(0x45, 0x45); return;
    case 'par': this.emit(a); if (a.w > 32) this.b(0x7B, 0xA7); else this.b(0x69); this.i32(1); this.b(0x71); return;
    case 'eq': if (isK(b) && b.v === 0n) { this.emit(a); this.b(a.w > 32 ? 0x50 : 0x45); return; } both(); this.b(a.w > 32 ? 0x51 : 0x46); return;
    case 'ltu': both(); this.b(a.w > 32 ? 0x54 : 0x49); return;
    case 'lts': signed(a); signed(b); this.b(a.w > 32 ? 0x53 : 0x48); return;
    case 'shl': case 'shr': case 'sar':
      var room = wide ? 64 : 32, safe = Math.pow(2, b.w) <= room;
      if (b.w > 32) throw new Error('shift by a number of ' + b.w + ' bits');
      if (e.op === 'sar') signed(a); else this.emit(a);
      if (safe) this.emit(b); else if (e.op === 'sar') { n = this.local(I32); this.emit(b); this.put(n); this.get(n); this.i32(room - 1); this.get(n); this.i32(room); this.b(0x49, 0x1B); } else { n = this.local(I32); this.emit(b); this.b(0x22); this.u(n); }
      if (wide) this.b(0xAD);
      this.b(e.op === 'shl' ? (wide ? 0x86 : 0x74) : e.op === 'shr' ? (wide ? 0x88 : 0x76) : (wide ? 0x87 : 0x75));
      if (e.op !== 'shr') cut();
      if (!safe && e.op !== 'sar') { this.k(wide, 0); this.get(n); this.i32(room); this.b(0x49, 0x1B); }
      return;
    case 'mux':
      if (cost(a) + cost(b) < 9) { both(); this.emit(e.c); this.b(0x1B); return; }
      this.emit(e.c); this.b(0x04, wide ? I64 : I32); this.emit(a); this.b(0x05); this.emit(b); this.b(0x0B); return;
    case 'rd': this.read(e); return;
  }
  throw new Error('no code for ' + e.op);
};
var SHAPE = [[8, 0x2D, 0x31, 0x3A, 0x3C, 0], [16, 0x2F, 0x33, 0x3B, 0x3D, 1], [32, 0x28, 0x35, 0x36, 0x3E, 2], [64, 0, 0x29, 0, 0x37, 3]]; // bits, loads into i32 and i64, stores, alignment
function shape(w) { return SHAPE.find(function (s) { return w <= s[0]; }); }
// How a word of a memory is found: the number, and whether it can lie outside.
C.within = function (mem, a) { return Math.pow(2, a.w) <= mem.depth ? null : BIN('ltu', a, K(a.w, mem.depth)); };
C.address = function (mem, a) { this.emit(a); if (a.w > 32) this.b(0xA7); var s = shape(mem.w)[5]; if (s) { this.i32(s); this.b(0x74); } };
C.read = function (e) {
  var s = shape(e.mem.w), wide = e.w > 32, ok = this.within(e.mem, e.a);
  if (ok) { this.emit(ok); this.b(0x04, wide ? I64 : I32); }
  this.address(e.mem, e.a); this.b(wide ? s[2] : s[1], s[5]); this.u(e.mem.offset);
  if (ok) { this.b(0x05); this.k(wide, 0); this.b(0x0B); }
};

// ---- actions ----
C.list = function (l) { l.forEach(function (x) { this.cache.clear(); this[x.s](x); }, this); };
C.set = function (x) {
  var at = x.late ? this.next(x.sig) : this.home(x.sig), first = x.lo >> 6, last = (x.lo + x.w - 1) >> 6, k, big = x.sig.w > 32, puts = [];
  for (k = first; k <= last; k++) {
    var lo = Math.max(x.lo, k * 64), hi = Math.min(x.lo + x.w, k * 64 + 64), room = Math.min(64, x.sig.w - k * 64), whole = hi - lo === room;
    var p = this.piece(x.e, lo - x.lo, hi - lo);
    if (!whole) { this.get(at[k]); this.k(big, ~(N.ones(hi - lo) << BigInt(lo & 63))); this.b(big ? 0x83 : 0x71); }
    this.emit(p); if (big && p.w <= 32) this.b(0xAD);
    if (!whole) { if (lo & 63) { this.k(big, lo & 63); this.b(big ? 0x86 : 0x74); } this.b(big ? 0x84 : 0x72); }
    puts.push(at[k]);
  }
  while (puts.length) this.put(puts.pop());
};
C.write = function (x) { // remembered now, done when the tick is over
  var q = { mem: x.mem, lo: x.lo, w: x.e.w, on: this.local(I32), a: this.local(I32), v: this.local(x.e.w > 32 ? I64 : I32) }, a = this.low(x.a), v = this.low(x.e), ok = this.within(x.mem, a);
  this.address(x.mem, a); this.put(q.a); this.emit(v); this.put(q.v);
  if (ok) this.emit(ok); else this.i32(1);
  this.put(q.on); this.queue.push(q);
};
C.if = function (x) {
  var c = this.low(x.c), t = x.t, f = x.f;
  if (!t.length) { c = NOT(c); t = f; f = []; }
  this.emit(c); this.b(0x04, 0x40); this.list(t); if (f.length) { this.b(0x05); this.list(f); } this.b(0x0B);
};
C.case = function (x) {
  var e = this.once(x.e), full = N.ones(e.w), plain = e.w <= 12 && x.arms.length > 4 && x.arms.every(function (a) { return a.is.every(function (l) { return l.care === full; }); }), n = x.arms.length, i;
  if (plain) { // a table of jumps
    var table = new Array(1 << e.w).fill(n); x.arms.forEach(function (a, k) { a.is.forEach(function (l) { if (table[Number(l.v)] === n) table[Number(l.v)] = k; }); });
    while (table.length > 1 && table[table.length - 1] === n) table.pop();
    this.b(0x02, 0x40); for (i = 0; i <= n; i++) this.b(0x02, 0x40);
    this.emit(e); this.b(0x0E); this.u(table.length); table.forEach(this.u, this); this.u(n); this.b(0x0B);
    x.arms.forEach(function (a, k) { this.list(a.do); this.b(0x0C); this.u(n - k); this.b(0x0B); }, this);
    this.list(x.other); this.b(0x0B); return;
  }
  x.arms.forEach(function (a) {
    var hit = null; a.is.forEach(function (l) { var t = BIN('eq', BIN('and', e, K(e.w, l.care)), K(e.w, l.v & l.care)); hit = hit ? BIN('or', hit, t) : t; });
    this.emit(hit); this.b(0x04, 0x40); this.list(a.do); this.b(0x05);
  }, this);
  this.list(x.other); for (i = 0; i < n; i++) this.b(0x0B);
};

// ---- the whole thing ----
// Layout of the memory: signals first, 8 bytes for every 64 bits, then the memories of the chip.
function compile(net, opts) {
  var c = new Code(), keep = net.outputs.slice(), at = 0, all = opts.keep === true, home = [];
  c.queue = [];
  function named(n) { var g = net.names[n]; if (!g || g.depth) throw new Error('no signal ' + n); return g; }
  if (opts.keep && !all) opts.keep.forEach(function (n) { keep.push(named(n)); });
  if (all) net.signals.forEach(function (g) { if (g.kind !== 'temp') keep.push(g); });
  var stop = opts.stop ? named(opts.stop) : null; if (stop) keep.push(stop);
  var plan = order(net, keep), ticks = plan.ticks, regs = net.signals.filter(function (g) { return g.clocked; });
  keep.concat(regs, net.inputs).forEach(function (g) { if (g.offset === undefined) { g.offset = at; at += 8 * Math.ceil(g.w / 64); home.push(g); } });
  net.mems.forEach(function (m) { at = (at + 63) & -64; m.offset = at; at += m.depth * (shape(m.w) ? shape(m.w)[0] / 8 : 8); });
  function move(g, out) { c.home(g).forEach(function (l, k) { var big = g.w > 32; c.i32(0); if (out) { c.get(l); c.b(big ? 0x37 : 0x36); } else c.b(big ? 0x29 : 0x28); c.b(big ? 3 : 2); c.u(g.offset + 8 * k); if (!out) c.put(l); }); }
  var done = c.local(I32);
  home.forEach(function (g) { move(g, false); });
  c.b(0x02, 0x40, 0x03, 0x40);
  plan.comb.forEach(function (p) { c.list(p.body); });
  c.get(done); c.get(0); c.b(0x4F, 0x0D, 1);                    // as many ticks as wanted
  if (stop) { c.get(c.home(stop)[0]); c.get(done); c.get(1); c.b(0x4F, 0x71, 0x0D, 1); }
  regs.forEach(function (g) { var a = c.home(g), n = c.next(g); a.forEach(function (l, k) { c.get(l); c.put(n[k]); }); });
  var before = c.o; c.o = [];
  ticks.forEach(function (p) { c.list(p.body); });
  var body = c.o; c.o = before;
  c.queue.forEach(function (q) { c.i32(0); c.put(q.on); });
  body.forEach(function (b) { c.o.push(b); });
  c.queue.forEach(function (q) {
    var s = shape(q.mem.w), t = shape(q.w), big = s[0] === 64;
    c.get(q.on); c.b(0x04, 0x40); c.get(q.a);
    if ((q.lo === 0 && q.w === q.mem.w) || (q.lo % 8 === 0 && q.w === t[0])) { c.get(q.v); c.b(q.w > 32 ? t[4] : t[3], t[5]); c.u(q.mem.offset + q.lo / 8); } else {
      c.get(q.a); c.b(big ? s[2] : s[1], s[5]); c.u(q.mem.offset); c.k(big, ~(N.ones(q.w) << BigInt(q.lo))); c.b(big ? 0x83 : 0x71);
      c.get(q.v); if (big && q.w <= 32) c.b(0xAD); c.k(big, q.lo); c.b(big ? 0x86 : 0x74, big ? 0x84 : 0x72); c.b(big ? s[4] : s[3], s[5]); c.u(q.mem.offset);
    }
    c.b(0x0B);
  });
  regs.forEach(function (g) { var a = c.home(g), n = c.next(g); a.forEach(function (l, k) { c.get(n[k]); c.put(l); }); });
  c.get(done); c.i32(1); c.b(0x6A); c.put(done); c.b(0x0C, 0, 0x0B, 0x0B);
  home.forEach(function (g) { if (g.kind !== 'input') move(g, true); });
  c.get(done); c.b(0x0B);

  var out = new Code(), x;
  function section(id, f) { x = new Code(); f(x); out.b(id); out.u(x.o.length); x.o.forEach(function (b) { out.o.push(b); }); }
  function text(s) { x.u(s.length); for (var i = 0; i < s.length; i++) x.b(s.charCodeAt(i)); }
  out.b(0, 0x61, 0x73, 0x6D, 1, 0, 0, 0);
  section(1, function (x) { x.b(1, 0x60, 2, I32, I32, 1, I32); });
  section(2, function (x) { x.b(1); text('m'); text('m'); x.b(2, 0); x.u(Math.ceil(at / 65536)); });
  section(3, function (x) { x.b(1, 0); });
  section(7, function (x) { x.b(1); text('run'); x.b(0, 0); });
  section(10, function (x) {
    var runs = []; c.types.forEach(function (t) { var r = runs[runs.length - 1]; if (r && r[1] === t) r[0]++; else runs.push([1, t]); });
    var head = new Code(); head.u(runs.length); runs.forEach(function (r) { head.u(r[0]); head.b(r[1]); });
    x.b(1); x.u(head.o.length + c.o.length); head.o.forEach(function (b) { x.o.push(b); }); c.o.forEach(function (b) { x.o.push(b); });
  });
  return { bytes: new Uint8Array(out.o), pages: Math.ceil(at / 65536), comb: plan.comb.length, ticks: ticks.length, unused: plan.unused, regs: regs, locals: c.types.length };
}

function Chip(net, made, read) {
  var self = this, m = new WebAssembly.Memory({ initial: made.pages });
  this.net = net; this.made = made; this.buffer = m.buffer; this.view = new DataView(m.buffer); this.ticks = 0;
  this.go = new WebAssembly.Instance(new WebAssembly.Module(made.bytes), { m: { m: m } }).exports.run;
  this.read = read; this.reset();
}
var P = Chip.prototype;
P.reset = function () { // as after power-on
  var self = this; new Uint8Array(this.buffer).fill(0); this.ticks = 0;
  this.made.regs.forEach(function (g) { if (g.init) self.poke(g, g.init); });
  this.net.mems.forEach(function (m) { if (!m.init) return; var a = self.memory(m.name); self.read(m.init).toString().replace(/\/\/.*/g, '').split(/\s+/).filter(Boolean).forEach(function (h, i) { a[i] = m.w > 32 ? BigInt('0x' + h) : parseInt(h, 16); }); });
  this.run(0);
};
P.signal = function (n) { var g = this.net.names[n]; if (!g || g.offset === undefined) throw new Error('no signal ' + n + (g ? ' (not kept)' : '')); return g; };
P.poke = function (g, v) { v = BigInt.asUintN(g.w, BigInt(v)); for (var k = 0; k * 64 < g.w; k++) this.view.setBigUint64(g.offset + 8 * k, (v >> BigInt(64 * k)) & N.ones(64), true); };
P.set = function (n, v) { var g = this.signal(n); if (g.w <= 32) this.view.setInt32(g.offset, v, true); else this.poke(g, v); if (g.w < 32) this.view.setInt32(g.offset, v & ((1 << g.w) - 1), true); };
P.get = function (n) { // a number for up to 32 bits, else a BigInt
  var g = this.signal(n), v = 0n; if (g.w <= 32) return this.view.getUint32(g.offset, true);
  for (var k = Math.ceil(g.w / 64) - 1; k >= 0; k--) v = v << 64n | this.view.getBigUint64(g.offset + 8 * k, true); return v;
};
P.memory = function (n) { // the words of a memory; changes are seen by the chip
  var m = this.net.names[n]; if (!m || !m.depth) throw new Error('no memory ' + n);
  return new { 8: Uint8Array, 16: Uint16Array, 32: Uint32Array, 64: BigUint64Array }[shape(m.w)[0]](this.buffer, m.offset, m.depth);
};
P.run = function (n, careful) { var k = this.go(n, careful ? 0 : 1); this.ticks += k; return k; }; // careful: stops also before the very first tick

// files: names of files, or {name, text}
function load(files, opts) {
  var dirs = [], modules = [];
  files.forEach(function (f) { if (typeof f === 'string') { dirs.push(path.dirname(f)); f = { name: path.basename(f), text: fs.readFileSync(f, 'utf8') }; } parse(f.text, f.name).forEach(function (m) { modules.push(m); }); });
  var net = N.build(modules, opts.top || modules[modules.length - 1].name, opts.params), made = compile(net, opts);
  return new Chip(net, made, opts.read || function (n) { for (var i = 0; i < dirs.length; i++) if (fs.existsSync(path.join(dirs[i], n))) return fs.readFileSync(path.join(dirs[i], n), 'utf8'); throw new Error('no file ' + n); });
}
module.exports = { load: load };
if (require.main === module) {
  var args = process.argv.slice(2), top = null, files = [];
  while (args.length) { var a = args.shift(); if (a === '--top') top = args.shift(); else files.push(a); }
  if (!files.length) { console.log('node chip/sim.js FILE.v... --top NAME'); process.exit(2); }
  var chip = load(files, { top: top }), bits = chip.made.regs.reduce(function (n, g) { return n + g.w; }, 0);
  console.log(chip.net.parts + ' parts, ' + chip.net.signals.length + ' signals, ' + bits + ' bits of registers, ' + chip.net.mems.length + ' memories; ' + chip.made.bytes.length + ' bytes of WebAssembly');
}
