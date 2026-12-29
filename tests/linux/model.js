'use strict';
// The processor of Burrow (rv32ima, machine and user mode) a second time: slow, plain, and written from the public description
// without looking at apps/burrow/hart.tlw. The tests compare both. Also a small assembler.
var RAM = 0x80000000, M32 = 0xffffffffn;
function s64(x) { return BigInt(x | 0); } function u64(x) { return BigInt(x >>> 0); }
function Model(size) { this.size = size; this.mem = Buffer.alloc(size); this.x = new Int32Array(32); this.reset(); }
var P = Model.prototype;
P.reset = function () {
  this.mem.fill(0); this.x.fill(0); this.pc = RAM; this.user = false; this.done = 0;
  this.mstatus = 0x1800; this.mie = 0; this.mip = 0; this.mtvec = 0; this.mscratch = 0; this.mepc = 0; this.mcause = 0; this.mtval = 0; this.mcounteren = 0;
  this.cycOff = 0n; this.retOff = 0n; this.resv = null; this.dev = { n: 0, sum: 0 };
};
function Trap(cause, tval) { this.cause = cause; this.tval = tval >>> 0; }
P.trap = function (cause, tval) {
  var ie = (this.mstatus >> 3) & 1;
  this.mepc = this.pc; this.mcause = cause >>> 0; this.mtval = tval >>> 0;
  this.mstatus = (ie << 7) | (this.user ? 0 : 0x1800); this.user = false;
  this.pc = ((this.mtvec & ~3) + ((cause >>> 31) && (this.mtvec & 1) ? 4 * (cause & 0x7fffffff) : 0)) >>> 0;
};
P.load = function (at, n, cause) {
  var o = at - RAM, d = this.dev;
  if (o >= 0 && o + n <= this.size) return this.mem.readUIntLE(o, n);
  if (at >= 0x10000000 && at < 0x10001000 && at % n === 0) { d.n++; return ((Math.imul(at, 31) + Math.imul(d.n, 0x01000193) + d.sum) >>> 0) >>> (32 - n * 8); }
  throw new Trap(cause, at);
};
P.store = function (at, n, v) {
  var o = at - RAM, d = this.dev;
  if (o >= 0 && o + n <= this.size) { this.mem.writeUIntLE(n === 4 ? v >>> 0 : (v & ((1 << (n * 8)) - 1)), o, n); return; }
  if (at >= 0x10000000 && at < 0x10001000 && at % n === 0) { d.sum = (((d.sum << 5) | (d.sum >>> 27)) ^ at ^ (n === 4 ? v : v & ((1 << (n * 8)) - 1))) | 0; return; }
  throw new Trap(7, at);
};
P.csr = function (n) { // value, or null if there is none
  var c;
  if (this.user) { if ([0xC00, 0xC01, 0xC02, 0xC80, 0xC81, 0xC82].indexOf(n) < 0 || !((this.mcounteren >> (n & 31)) & 1)) return null; }
  switch (n) {
    case 0x300: return this.mstatus; case 0x301: return 0x40000000 | 1 << 8 | 1 << 12 | 1 | 1 << 20; case 0x304: return this.mie; case 0x305: return this.mtvec; case 0x306: return this.mcounteren;
    case 0x340: return this.mscratch; case 0x341: return this.mepc; case 0x342: return this.mcause; case 0x343: return this.mtval; case 0x344: return this.mip;
    case 0x310: case 0x320: case 0xF11: case 0xF12: case 0xF13: case 0xF14: case 0xF15: case 0xC01: case 0xC81: return 0;
    case 0xB00: case 0xC00: case 0xB80: case 0xC80: c = BigInt(this.done) + this.cycOff; return Number((n & 0x80 ? c >> 32n : c) & M32);
    case 0xB02: case 0xC02: case 0xB82: case 0xC82: c = BigInt(this.done) + this.retOff; return Number((n & 0x80 ? c >> 32n : c) & M32);
  }
  return (n >= 0x3A0 && n <= 0x3A3) || (n >= 0x3B0 && n <= 0x3BF) ? 0 : null;
};
P.setCsr = function (n, v) {
  v = v >>> 0; var self = this;
  function counter(k, high) { var c = (BigInt(self.done) + self[k]) & 0xffffffffffffffffn; c = high ? (c & M32) | BigInt(v) << 32n : (c & ~M32) | BigInt(v); self[k] = (c - BigInt(self.done)) & 0xffffffffffffffffn; }
  switch (n) {
    case 0x300: this.mstatus = (v & 0x88) | ((v >> 11 & 3) === 3 ? 0x1800 : 0); break;
    case 0x304: this.mie = v & 0x888; break; case 0x305: this.mtvec = (v & ~2) >>> 0; break; case 0x306: this.mcounteren = v & 7; break;
    case 0x340: this.mscratch = v; break; case 0x341: this.mepc = (v & ~3) >>> 0; break; case 0x342: this.mcause = v; break; case 0x343: this.mtval = v; break;
    case 0xB00: counter('cycOff', false); break; case 0xB80: counter('cycOff', true); break; case 0xB02: counter('retOff', false); break; case 0xB82: counter('retOff', true); break;
  }
};
P.alu = function (f3, f7, a, b, w) {
  a |= 0; b |= 0;
  if (f7 === 1) switch (f3) {
    case 0: return Number(BigInt.asIntN(32, s64(a) * s64(b))); case 1: return Number(BigInt.asIntN(32, s64(a) * s64(b) >> 32n));
    case 2: return Number(BigInt.asIntN(32, s64(a) * u64(b) >> 32n)); case 3: return Number(BigInt.asIntN(32, u64(a) * u64(b) >> 32n));
    case 4: return b === 0 ? -1 : a === -2147483648 && b === -1 ? a : Math.trunc(a / b); case 5: return b === 0 ? -1 : Math.floor((a >>> 0) / (b >>> 0)) | 0;
    case 6: return b === 0 ? a : a === -2147483648 && b === -1 ? 0 : (a % b) | 0; case 7: return b === 0 ? a : ((a >>> 0) % (b >>> 0)) | 0;
  }
  if (f7 === 0x20) { if (f3 === 0) return (a - b) | 0; if (f3 === 5) return a >> (b & 31); }
  if (f7 === 0) switch (f3) {
    case 0: return (a + b) | 0; case 1: return a << (b & 31); case 2: return a < b ? 1 : 0; case 3: return (a >>> 0) < (b >>> 0) ? 1 : 0;
    case 4: return a ^ b; case 5: return (a >>> (b & 31)) | 0; case 6: return a | b; case 7: return a & b;
  }
  throw new Trap(2, w);
};
P.exec = function () {
  var pc = this.pc, x = this.x, o = pc - RAM;
  if (!(o >= 0 && o < this.size)) throw new Trap(1, pc);
  var w = this.mem.readUInt32LE(o), op = w & 127, rd = w >>> 7 & 31, f3 = w >>> 12 & 7, a = x[w >>> 15 & 31], b = x[w >>> 20 & 31], f7 = w >>> 25, imm = (w | 0) >> 20, next = (pc + 4) >>> 0, r = null, t, n, old;
  function jump(to) { to >>>= 0; if (to & 3) throw new Trap(0, to); return to; }
  switch (op) {
    case 0x37: r = w & 0xfffff000; break;
    case 0x17: r = pc + (w & 0xfffff000); break;
    case 0x6f: t = ((w | 0) >> 31 << 20) | (w & 0xff000) | (w >>> 20 & 1) << 11 | (w >>> 21 & 0x3ff) << 1; r = next; next = jump(pc + t); break;
    case 0x67: if (f3) throw new Trap(2, w); r = next; next = jump((a + imm) & ~1); break;
    case 0x63:
      switch (f3) { case 0: t = a === b; break; case 1: t = a !== b; break; case 4: t = a < b; break; case 5: t = a >= b; break; case 6: t = (a >>> 0) < (b >>> 0); break; case 7: t = (a >>> 0) >= (b >>> 0); break; default: throw new Trap(2, w); }
      if (t) next = jump(pc + (((w | 0) >> 31 << 12) | (w >>> 7 & 1) << 11 | (w >>> 25 & 63) << 5 | (w >>> 8 & 15) << 1));
      break;
    case 0x03: t = (a + imm) >>> 0; if (f3 === 3 || f3 > 5) throw new Trap(2, w); n = 1 << (f3 & 3); r = this.load(t, n, 5); if (f3 === 0) r = r << 24 >> 24; if (f3 === 1) r = r << 16 >> 16; break;
    case 0x23: if (f3 > 2) throw new Trap(2, w); this.store((a + (((w | 0) >> 25 << 5) | rd)) >>> 0, 1 << f3, b); break;
    case 0x13: r = this.alu(f3, f3 === 1 || f3 === 5 ? f7 : 0, a, f3 === 1 || f3 === 5 ? w >>> 20 & 31 : imm, w); if (f3 === 1 && f7) throw new Trap(2, w); if (f3 === 5 && f7 !== 0 && f7 !== 32) throw new Trap(2, w); break;
    case 0x33: r = this.alu(f3, f7, a, b, w); break;
    case 0x0f: if (f3 > 1) throw new Trap(2, w); break;
    case 0x2f:
      n = w >>> 27; if (f3 !== 2 || [0, 1, 2, 3, 4, 8, 12, 16, 20, 24, 28].indexOf(n) < 0 || (n === 2 && (w >>> 20 & 31))) throw new Trap(2, w);
      t = a >>> 0; if (t & 3) throw new Trap(n === 2 ? 4 : 6, t); if (t - RAM < 0 || t - RAM >= this.size) throw new Trap(n === 2 ? 5 : 7, t);
      old = this.load(t, 4) | 0; r = old;
      if (n === 2) { this.resv = t; break; }
      if (n === 3) { r = this.resv === t ? 0 : 1; if (r === 0) this.store(t, 4, b); this.resv = null; break; }
      this.store(t, 4, { 0: old + b, 1: b, 4: old ^ b, 8: old | b, 12: old & b, 16: Math.min(old, b), 20: Math.max(old, b), 24: Math.min(old >>> 0, b >>> 0), 28: Math.max(old >>> 0, b >>> 0) }[n]);
      break;
    case 0x73:
      if (f3 === 0) {
        if (w === 0x73) throw new Trap(this.user ? 8 : 11, 0); if (w === 0x100073) throw new Trap(3, pc);
        if (w === 0x10500073) break;                              // WFI: here nothing more than a pause
        if (w === 0x30200073 && !this.user) { this.user = (this.mstatus & 0x1800) === 0; this.mstatus = (this.mstatus >> 7 & 1) << 3 | 0x80; next = this.mepc; break; }
        throw new Trap(2, w);
      }
      if (f3 === 4) throw new Trap(2, w);
      n = w >>> 20; var rs = w >>> 15 & 31, puts = (f3 & 3) === 1 || rs !== 0, by = f3 > 4 ? rs : a;
      if (puts && n >> 10 === 3) throw new Trap(2, w);
      old = this.csr(n); if (old === null) throw new Trap(2, w);
      if (puts) this.setCsr(n, (f3 & 3) === 1 ? by : (f3 & 3) === 2 ? old | by : old & ~by);
      r = old; break;
    default: throw new Trap(2, w);
  }
  if (r !== null && rd) x[rd] = r;
  this.pc = next;
};
P.step = function () {
  var due = this.mip & this.mie;
  if (due && (this.user || this.mstatus & 8)) this.trap(0x80000000 + (due & 0x800 ? 11 : due & 8 ? 3 : 7), 0);
  try { this.exec(); } catch (e) { if (!(e instanceof Trap)) throw e; this.trap(e.cause, e.tval); }
  this.done++;
};
function fold(a, b) { return (Math.imul(a ^ b, 0x01000193) ^ (a >>> 15)) >>> 0; }
P.state = function () {
  var s = 0x811C9DC5, d = this.dev; this.x.forEach(function (v) { s = fold(s, v); });
  [this.pc, this.mstatus, this.mie, this.mip, this.mtvec, this.mscratch, this.mepc, this.mcause, this.mtval, this.user ? 1 : 0, this.done, d.sum, d.n].forEach(function (v) { s = fold(s, v); });
  return s;
};
P.sum = function () { var s = 0, w = new Uint32Array(this.mem.buffer, this.mem.byteOffset, this.size >> 2); for (var i = 0; i < w.length; i++) if (w[i]) s = fold(s, w[i] + i); return s; };

// ---- instructions as numbers ----
var A = {
  r: function (f7, b, a, f3, d, op) { return (f7 << 25 | b << 20 | a << 15 | f3 << 12 | d << 7 | op) >>> 0; },
  op: function (f7, f3, d, a, b) { return A.r(f7, b, a, f3, d, 0x33); },
  imm: function (f3, d, a, i) { return A.r(0, 0, a, f3, d, 0x13) + (i & 0xfff) * 1048576; },
  addi: function (d, a, i) { return A.imm(0, d, a, i); },
  load: function (f3, d, a, i) { return A.r(0, 0, a, f3, d, 3) + (i & 0xfff) * 1048576; },
  store: function (f3, b, a, i) { return A.r(i >> 5 & 127, b, a, f3, i & 31, 0x23); },
  branch: function (f3, a, b, o) { return A.r((o >> 12 & 1) << 6 | (o >> 5 & 63), b, a, f3, (o & 30) | (o >> 11 & 1), 0x63); },
  jal: function (d, o) { return ((o >> 20 & 1) << 31 | (o >> 1 & 1023) << 21 | (o >> 11 & 1) << 20 | (o & 0xff000) | d << 7 | 0x6f) >>> 0; },
  jalr: function (d, a, i) { return A.r(0, 0, a, 0, d, 0x67) + (i & 0xfff) * 1048576; },
  lui: function (d, v) { return ((v & 0xfffff000) | d << 7 | 0x37) >>> 0; }, auipc: function (d, v) { return ((v & 0xfffff000) | d << 7 | 0x17) >>> 0; },
  li: function (d, v) { return [A.lui(d, (v + 0x800) | 0), A.addi(d, d, v)]; },
  amo: function (f5, d, a, b) { return A.r(f5 << 2, b, a, 2, d, 0x2f); },
  csr: function (f3, d, n, a) { return A.r(0, 0, a, f3, d, 0x73) + n * 1048576; },
  ecall: 0x73, ebreak: 0x100073, mret: 0x30200073, wfi: 0x10500073, fence: 0x0ff0000f, fencei: 0x100f
};
module.exports = { Model: Model, A: A, RAM: RAM, fold: fold };
