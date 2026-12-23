'use strict';
// Wick reference engine (plain JavaScript) and the dispatcher that mixes it with
// translated code. Written in a conservative subset of JavaScript on purpose: this
// same file also runs inside the Moth browser on the machine it implements.
var isa = require('./isa.js');
var BASE = isa.BASE, CODE_END = isa.CODE_END, ST = isa.ST, SR = isa.SR;
var BUDGET_W = ST.BUDGET >> 2, SREG_W = ST.SREG >> 2;
var HOT = 48;               // times a place is reached before it is translated

function mulhu(a, b) {
  var al = a & 0xffff, ah = a >>> 16, bl = b & 0xffff, bh = b >>> 16;
  var ll = Math.imul(al, bl) >>> 0, lh = Math.imul(al, bh) >>> 0, hl = Math.imul(ah, bl) >>> 0, hh = Math.imul(ah, bh) >>> 0;
  var mid = (ll >>> 16) + (lh & 0xffff) + (hl & 0xffff);
  return (hh + (lh >>> 16) + (hl >>> 16) + (mid >>> 16)) | 0;
}
function mulh(a, b) {
  var h = mulhu(a, b);
  if (a < 0) h = (h - b) | 0;
  if (b < 0) h = (h - a) | 0;
  return h;
}
function popc(x) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}
function rint(x) {
  if (!(Math.abs(x) < 4503599627370496)) return x;
  if (x < 0 || (x === 0 && 1 / x < 0)) return -((-x + 4503599627370496) - 4503599627370496);
  return (x + 4503599627370496) - 4503599627370496;
}

// opts: ram (bytes), wasm (bool), jit (constructor or null), portIn, portOut
function Cpu(opts) {
  this.ram = opts.ram || 256 * 1024 * 1024;
  this.memory = null;
  this.jit = null;
  this.slotMap = this.ram;                       // wasm offset of the callr slot map
  if (opts.jit) {
    var pages = Math.ceil((this.ram + (CODE_END >> 2)) / 65536);
    this.memory = new WebAssembly.Memory({ initial: pages, maximum: pages });
    this.buffer = this.memory.buffer;
  } else {
    this.buffer = new ArrayBuffer(this.ram);
  }
  this.M32 = new Int32Array(this.buffer);
  this.U8 = new Uint8Array(this.buffer);
  this.I8 = new Int8Array(this.buffer);
  this.I16 = new Int16Array(this.buffer);
  this.U16 = new Uint16Array(this.buffer);
  this.F64 = new Float64Array(this.buffer);
  this.F32 = new Float32Array(this.buffer);
  this.DV = new DataView(this.buffer);
  this.pc = 0;
  this.pending = 0;          // interrupt lines
  this.waiting = false;      // in wfi
  this.halted = null;        // {cause, epc, info, info2}
  this.portIn = opts.portIn || function () { return 0; };
  this.portOut = opts.portOut || function () { };
  this.onSys = opts.onSys || null;     // host handles `sys` itself (user-mode emulation)
  this.onTrap = opts.onTrap || null;   // host sees traps first; return true if handled
  this.stop = false;                   // set by a port write to leave run()
  this.left = 0;                       // budget when the interpreter began (see trap)
  this.entry = null;                   // pc>>2 -> table slot of translated code
  this.count = null;
  this.shadow = null;                  // memory checker (tools only)
  if (opts.jit) {
    this.entry = new Int32Array(CODE_END >> 2);
    this.count = new Uint8Array(CODE_END >> 2);
    this.jit = new opts.jit(this);
  }
}
Cpu.prototype.reset = function (pc) {
  for (var i = 0; i < 1024; i++) this.M32[i] = 0;
  this.pc = pc; this.pending = 0; this.waiting = false; this.halted = null; this.stop = false;
};
Cpu.prototype.trap = function (cause, epc, info, info2) {
  if (this.onTrap !== null && this.onTrap(cause, epc, info, info2)) return;
  var S = this.M32;
  // Traps cost something, and a program can't have more budget than there was, whatever it wrote over the reserved page:
  // run() must come to an end. A handler whose first instruction fails would be called forever: the machine stops.
  S[BUDGET_W] = Math.min(S[BUDGET_W], this.left) - 50;
  if (S[SREG_W + SR.EVEC] === 0 || (cause < 16 && S[SREG_W] === 0 && epc === S[SREG_W + SR.EVEC])) {
    this.halted = { cause: cause, epc: epc, info: info, info2: info2 };
    this.pc = epc;
    return;
  }
  S[SREG_W + SR.ESTATUS] = S[SREG_W];
  S[SREG_W] = 0;
  S[SREG_W + SR.EPC] = epc;
  S[SREG_W + SR.CAUSE] = cause;
  S[SREG_W + SR.EINFO] = info;
  S[SREG_W + SR.EINFO2] = info2;
  this.pc = S[SREG_W + SR.EVEC];
};
// Runs until about `budget` instructions were executed, or the machine halts, sleeps
// or is stopped. Returns 'budget' | 'halt' | 'idle' | 'stop'.
Cpu.prototype.run = function (budget) {
  var S = this.M32, jit = this.jit, entry = this.entry, count = this.count;
  S[BUDGET_W] = this.left = budget;
  this.stop = false;
  for (;;) {
    if (this.halted !== null) return 'halt';
    if (this.stop) return 'stop';
    if (this.pending !== 0) {
      this.waiting = false;
      if ((S[SREG_W] & 1) !== 0) {
        var line = 31 - Math.clz32(this.pending & -this.pending);
        this.trap(16 + line, this.pc, 0, 0);
      }
    } else if (this.waiting) return 'idle';
    if (S[BUDGET_W] <= 0) return 'budget';
    if (jit !== null) {
      var idx = this.pc >>> 2;
      if (idx < entry.length) {
        var slot = entry[idx];
        if (slot === 0 && count[idx] >= HOT) slot = jit.compile(this.pc);
        if (slot > 0) { jit.enter(slot, this.pc); continue; }
        if (count[idx] < 255) count[idx]++;
      }
    }
    this.interp(jit !== null);
  }
};
Cpu.prototype.fetchOK = function (pc) { return pc >= isa.RAM_START && pc < CODE_END; };

// The interpreter proper. Leaves by returning after updating this.pc.
Cpu.prototype.interp = function (mixed) {
  var M = this.M32, U8 = this.U8, F64 = this.F64, DV = this.DV;
  var lim1 = this.ram - 1, lim2 = this.ram - 2, lim4 = this.ram - 4, lim8 = this.ram - 8, entry = this.entry, count = this.count;
  var pc = this.pc | 0, budget = M[BUDGET_W] | 0;
  this.left = budget;
  var w = 0, a = 0, b = 0, c = 0, ea = 0, x = 0, y = 0, t = 0, fx = 0.0;
  for (;;) {
    w = M[(pc - 65536) >> 2] | 0;
    a = (w >> 8) & 31; b = (w >> 13) & 31; c = (w >> 18) & 31;
    // `continue` = fall through to the next instruction; `break` = control transfer to t
    switch (w & 255) {
      case 0x01: if (a !== 0) M[a] = M[b] + M[c]; pc += 4; continue;
      case 0x02: if (a !== 0) M[a] = M[b] - M[c]; pc += 4; continue;
      case 0x03: if (a !== 0) M[a] = Math.imul(M[b], M[c]); pc += 4; continue;
      case 0x04: if (a !== 0) M[a] = mulh(M[b], M[c]); pc += 4; continue;
      case 0x05: if (a !== 0) M[a] = mulhu(M[b], M[c]); pc += 4; continue;
      case 0x06: if (M[c] === 0) { this.trap(3, pc, 0, 0); return; } if (a !== 0) M[a] = (M[b] / M[c]) | 0; pc += 4; continue;
      case 0x07: if (M[c] === 0) { this.trap(3, pc, 0, 0); return; } if (a !== 0) M[a] = ((M[b] >>> 0) / (M[c] >>> 0)) >>> 0; pc += 4; continue;
      case 0x08: if (M[c] === 0) { this.trap(3, pc, 0, 0); return; } if (a !== 0) M[a] = (M[b] % M[c]) | 0; pc += 4; continue;
      case 0x09: if (M[c] === 0) { this.trap(3, pc, 0, 0); return; } if (a !== 0) M[a] = (M[b] >>> 0) % (M[c] >>> 0); pc += 4; continue;
      case 0x0A: if (a !== 0) M[a] = M[b] & M[c]; pc += 4; continue;
      case 0x0B: if (a !== 0) M[a] = M[b] | M[c]; pc += 4; continue;
      case 0x0C: if (a !== 0) M[a] = M[b] ^ M[c]; pc += 4; continue;
      case 0x0D: if (a !== 0) M[a] = M[b] << (M[c] & 31); pc += 4; continue;
      case 0x0E: if (a !== 0) M[a] = M[b] >>> (M[c] & 31); pc += 4; continue;
      case 0x0F: if (a !== 0) M[a] = M[b] >> (M[c] & 31); pc += 4; continue;
      case 0x10: x = M[b]; y = M[c] & 31; if (a !== 0) M[a] = y === 0 ? x : (x << y) | (x >>> (32 - y)); pc += 4; continue;
      case 0x11: if (a !== 0) M[a] = M[b] === M[c] ? 1 : 0; pc += 4; continue;
      case 0x12: if (a !== 0) M[a] = M[b] !== M[c] ? 1 : 0; pc += 4; continue;
      case 0x13: if (a !== 0) M[a] = M[b] < M[c] ? 1 : 0; pc += 4; continue;
      case 0x14: if (a !== 0) M[a] = (M[b] >>> 0) < (M[c] >>> 0) ? 1 : 0; pc += 4; continue;
      case 0x15: if (a !== 0) M[a] = M[b] <= M[c] ? 1 : 0; pc += 4; continue;
      case 0x16: if (a !== 0) M[a] = (M[b] >>> 0) <= (M[c] >>> 0) ? 1 : 0; pc += 4; continue;
      case 0x17: if (a !== 0) M[a] = M[b] < M[c] ? M[b] : M[c]; pc += 4; continue;
      case 0x18: if (a !== 0) M[a] = M[b] > M[c] ? M[b] : M[c]; pc += 4; continue;
      case 0x19: if (a !== 0) M[a] = Math.clz32(M[b]); pc += 4; continue;
      case 0x1A: x = M[b]; if (a !== 0) M[a] = x === 0 ? 32 : 31 - Math.clz32(x & -x); pc += 4; continue;
      case 0x1B: if (a !== 0) M[a] = popc(M[b]); pc += 4; continue;
      case 0x1C: if (a !== 0) M[a] = (M[b] << 24) >> 24; pc += 4; continue;
      case 0x1D: if (a !== 0) M[a] = (M[b] << 16) >> 16; pc += 4; continue;
      case 0x1E: if (a !== 0) M[a] = M[b] & 0xffff; pc += 4; continue;
      case 0x1F: if (a !== 0) M[a] = M[b] !== 0 ? M[c] : M[(w >> 23) & 31]; pc += 4; continue;
      case 0x20: if (a !== 0) M[a] = M[b] + (w >> 18); pc += 4; continue;
      case 0x21: if (a !== 0) M[a] = Math.imul(M[b], w >> 18); pc += 4; continue;
      case 0x22: if (a !== 0) M[a] = M[b] & (w >> 18); pc += 4; continue;
      case 0x23: if (a !== 0) M[a] = M[b] | (w >> 18); pc += 4; continue;
      case 0x24: if (a !== 0) M[a] = M[b] ^ (w >> 18); pc += 4; continue;
      case 0x25: if (a !== 0) M[a] = M[b] << c; pc += 4; continue;
      case 0x26: if (a !== 0) M[a] = M[b] >>> c; pc += 4; continue;
      case 0x27: if (a !== 0) M[a] = M[b] >> c; pc += 4; continue;
      case 0x28: if (a !== 0) M[a] = M[b] < (w >> 18) ? 1 : 0; pc += 4; continue;
      case 0x29: if (a !== 0) M[a] = (M[b] >>> 0) < ((w >> 18) >>> 0) ? 1 : 0; pc += 4; continue;
      case 0x2A: if (a !== 0) M[a] = M[b] === (w >> 18) ? 1 : 0; pc += 4; continue;
      case 0x2B: if (a !== 0) M[a] = M[b] !== (w >> 18) ? 1 : 0; pc += 4; continue;
      case 0x2C: if (a !== 0) M[a] = w >> 13; pc += 4; continue;
      case 0x2D: if (a !== 0) M[a] = M[(pc - 65532) >> 2]; pc += 8; continue;
      case 0x2E: if (a !== 0) M[a] = M[b] > (w >> 18) ? 1 : 0; pc += 4; continue;
      case 0x2F: if (a !== 0) M[a] = (M[b] >>> 0) > ((w >> 18) >>> 0) ? 1 : 0; pc += 4; continue;

      case 0x30: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,4,pc);@*/
        x = (ea & 3) === 0 ? M[ea >> 2] : DV.getInt32(ea, true); if (a !== 0) M[a] = x; pc += 4; continue;
      case 0x31: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,2,pc);@*/
        if (a !== 0) M[a] = ((U8[ea] | (U8[ea + 1] << 8)) << 16) >> 16; pc += 4; continue;
      case 0x32: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,2,pc);@*/
        if (a !== 0) M[a] = U8[ea] | (U8[ea + 1] << 8); pc += 4; continue;
      case 0x33: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,1,pc);@*/
        if (a !== 0) M[a] = (U8[ea] << 24) >> 24; pc += 4; continue;
      case 0x34: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,1,pc);@*/
        if (a !== 0) M[a] = U8[ea]; pc += 4; continue;
      case 0x35: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,4,pc);@*/
        if ((ea & 3) === 0) M[ea >> 2] = M[a]; else DV.setInt32(ea, M[a], true); pc += 4; continue;
      case 0x36: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,2,pc);@*/
        x = M[a]; U8[ea] = x; U8[ea + 1] = x >> 8; pc += 4; continue;
      case 0x37: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,1,pc);@*/
        U8[ea] = M[a]; pc += 4; continue;
      case 0x38: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim8) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,8,pc);@*/
        F64[16 + (a & 15)] = (ea & 7) === 0 ? F64[ea >> 3] : DV.getFloat64(ea, true); pc += 4; continue;
      case 0x39: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim8) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,8,pc);@*/
        if ((ea & 7) === 0) F64[ea >> 3] = F64[16 + (a & 15)]; else DV.setFloat64(ea, F64[16 + (a & 15)], true); pc += 4; continue;
      case 0x3A: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,4,pc);@*/
        F64[16 + (a & 15)] = DV.getFloat32(ea, true); pc += 4; continue;
      case 0x3B: ea = (M[b] + (w >> 18) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,4,pc);@*/
        DV.setFloat32(ea, F64[16 + (a & 15)], true); pc += 4; continue;
      case 0x3C: ea = (M[b] + (M[c] << 2) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,4,pc);@*/
        x = (ea & 3) === 0 ? M[ea >> 2] : DV.getInt32(ea, true); if (a !== 0) M[a] = x; pc += 4; continue;
      case 0x3D: ea = (M[b] + (M[c] << 1) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,2,pc);@*/
        if (a !== 0) M[a] = ((U8[ea] | (U8[ea + 1] << 8)) << 16) >> 16; pc += 4; continue;
      case 0x3E: ea = (M[b] + (M[c] << 1) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,2,pc);@*/
        if (a !== 0) M[a] = U8[ea] | (U8[ea + 1] << 8); pc += 4; continue;
      case 0x3F: ea = (M[b] + M[c] - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,1,pc);@*/
        if (a !== 0) M[a] = (U8[ea] << 24) >> 24; pc += 4; continue;
      case 0x40: ea = (M[b] + M[c] - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,1,pc);@*/
        if (a !== 0) M[a] = U8[ea]; pc += 4; continue;
      case 0x41: ea = (M[b] + (M[c] << 2) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,4,pc);@*/
        if ((ea & 3) === 0) M[ea >> 2] = M[a]; else DV.setInt32(ea, M[a], true); pc += 4; continue;
      case 0x42: ea = (M[b] + (M[c] << 1) - 65536) >>> 0; if (ea > lim2) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,2,pc);@*/
        x = M[a]; U8[ea] = x; U8[ea + 1] = x >> 8; pc += 4; continue;
      case 0x43: ea = (M[b] + M[c] - 65536) >>> 0; if (ea > lim1) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,1,pc);@*/
        U8[ea] = M[a]; pc += 4; continue;
      case 0x44: ea = (M[b] + (M[c] << 3) - 65536) >>> 0; if (ea > lim8) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,8,pc);@*/
        F64[16 + (a & 15)] = (ea & 7) === 0 ? F64[ea >> 3] : DV.getFloat64(ea, true); pc += 4; continue;
      case 0x45: ea = (M[b] + (M[c] << 3) - 65536) >>> 0; if (ea > lim8) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,8,pc);@*/
        if ((ea & 7) === 0) F64[ea >> 3] = F64[16 + (a & 15)]; else DV.setFloat64(ea, F64[16 + (a & 15)], true); pc += 4; continue;
      case 0x46: ea = (M[b] + (M[c] << 2) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.rd(ea,4,pc);@*/
        F64[16 + (a & 15)] = DV.getFloat32(ea, true); pc += 4; continue;
      case 0x47: ea = (M[b] + (M[c] << 2) - 65536) >>> 0; if (ea > lim4) { this.trap(2, pc, ea + 65536 | 0, 0); return; } /*@this.shadow.wr(ea,4,pc);@*/
        DV.setFloat32(ea, F64[16 + (a & 15)], true); pc += 4; continue;

      case 0x50: if (M[a] === M[b]) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x51: if (M[a] !== M[b]) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x52: if (M[a] < M[b]) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x53: if (M[a] >= M[b]) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x54: if ((M[a] >>> 0) < (M[b] >>> 0)) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x55: if ((M[a] >>> 0) >= (M[b] >>> 0)) { t = pc + ((w >> 18) << 2); break; } pc += 4; continue;
      case 0x56: t = pc + ((w >> 8) << 2); break;
      case 0x57: M[31] = pc + 4; pc = pc + ((w >> 8) << 2); /*@this.poisonCall();@*/
        budget -= 8;
        if (budget < 0 || (mixed && (entry[pc >> 2] > 0 || ++count[pc >> 2] >= HOT))) { this.pc = pc; M[BUDGET_W] = budget; return; }
        continue;
      case 0x58: t = M[a]; M[31] = pc + 4; pc = t; /*@this.poisonCall();@*/
        budget -= 8;
        if ((pc & 15) !== 0 || (pc >>> 0) >= CODE_END) { this.trap(2, pc, pc, 0); return; }
        if (budget < 0 || (mixed && (entry[pc >> 2] > 0 || ++count[pc >> 2] >= HOT))) { this.pc = pc; M[BUDGET_W] = budget; return; }
        continue;
      case 0x59: pc = M[a] & -4; budget -= 8;
        if (budget < 0 || mixed) { this.pc = pc; M[BUDGET_W] = budget; return; }
        continue;
      case 0x5A: pc = M[31] & -4; budget -= 8; /*@this.poisonRet();@*/
        if (budget < 0 || (mixed && entry[pc >> 2] > 0)) { this.pc = pc; M[BUDGET_W] = budget; return; }
        continue;
      case 0x5B: x = M[a] >>> 0; y = w >>> 13;
        t = x < y ? (pc + M[(pc + 4 + (x << 2) - 65536) >> 2]) & -4 : pc + 4 + (y << 2);
        break;

      case 0x60: F64[16 + (a & 15)] = F64[16 + (b & 15)] + F64[16 + (c & 15)]; pc += 4; continue;
      case 0x61: F64[16 + (a & 15)] = F64[16 + (b & 15)] - F64[16 + (c & 15)]; pc += 4; continue;
      case 0x62: F64[16 + (a & 15)] = F64[16 + (b & 15)] * F64[16 + (c & 15)]; pc += 4; continue;
      case 0x63: F64[16 + (a & 15)] = F64[16 + (b & 15)] / F64[16 + (c & 15)]; pc += 4; continue;
      case 0x64: F64[16 + (a & 15)] = Math.min(F64[16 + (b & 15)], F64[16 + (c & 15)]); pc += 4; continue;
      case 0x65: F64[16 + (a & 15)] = Math.max(F64[16 + (b & 15)], F64[16 + (c & 15)]); pc += 4; continue;
      case 0x66: F64[16 + (a & 15)] = Math.sqrt(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x67: F64[16 + (a & 15)] = -F64[16 + (b & 15)]; pc += 4; continue;
      case 0x68: F64[16 + (a & 15)] = Math.abs(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x69: F64[16 + (a & 15)] = Math.floor(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x6A: F64[16 + (a & 15)] = Math.ceil(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x6B: F64[16 + (a & 15)] = Math.trunc(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x6C: F64[16 + (a & 15)] = rint(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x6D: F64[16 + (a & 15)] = F64[16 + (b & 15)]; pc += 4; continue;
      case 0x6E: F64[16 + (a & 15)] = Math.fround(F64[16 + (b & 15)]); pc += 4; continue;
      case 0x70: if (a !== 0) M[a] = F64[16 + (b & 15)] === F64[16 + (c & 15)] ? 1 : 0; pc += 4; continue;
      case 0x71: if (a !== 0) M[a] = F64[16 + (b & 15)] < F64[16 + (c & 15)] ? 1 : 0; pc += 4; continue;
      case 0x72: if (a !== 0) M[a] = F64[16 + (b & 15)] <= F64[16 + (c & 15)] ? 1 : 0; pc += 4; continue;
      case 0x73: F64[16 + (a & 15)] = M[b]; pc += 4; continue;
      case 0x74: F64[16 + (a & 15)] = M[b] >>> 0; pc += 4; continue;
      case 0x75: fx = F64[16 + (b & 15)]; if (a !== 0) M[a] = fx !== fx ? 0 : fx >= 2147483647 ? 2147483647 : fx <= -2147483648 ? -2147483648 : fx | 0; pc += 4; continue;
      case 0x76: fx = F64[16 + (b & 15)]; if (a !== 0) M[a] = fx !== fx || fx <= 0 ? 0 : fx >= 4294967295 ? -1 : fx >>> 0; pc += 4; continue;
      case 0x77: if (a !== 0) M[a] = F64[16 + (b & 15)] | 0; pc += 4; continue;
      case 0x78: if (a !== 0) M[a] = M[32 + ((b & 15) << 1)]; pc += 4; continue;
      case 0x79: if (a !== 0) M[a] = M[33 + ((b & 15) << 1)]; pc += 4; continue;
      case 0x7A: x = M[b]; y = M[c]; a = (a & 15) << 1; M[32 + a] = x; M[33 + a] = y; pc += 4; continue;

      case 0x80: if ((M[a] >>> 0) >= (M[b] >>> 0)) { this.trap(4, pc, M[a], M[b]); return; } pc += 4; continue;
      case 0x81: case 0x82: case 0x83:
        if (!this.bulk(w & 255, M[a], M[b], M[c], pc)) return;
        budget = Math.max(-1, budget - 8 - (M[c] >>> ((w & 255) === 0x83 ? 1 : 3))); pc += 4; continue;   // by its length

      case 0x90: M[BUDGET_W] = budget - 20; this.pc = pc + 4;
        if (this.onSys !== null) { this.onSys(w >> 8); return; }
        this.trap(6, pc + 4, w >> 8, 0); return;
      case 0x91: M[BUDGET_W] = budget; this.trap(5, pc, w >> 8, 0); return;
      case 0x92: case 0x93: case 0x94: case 0x95: case 0x96: case 0x97: case 0x98:
        M[BUDGET_W] = budget = budget - 4;            // an eret that returns to itself must end too
        if ((M[SREG_W] & 2) !== 0) { this.trap(7, pc, w, 0); return; }
        this.pc = pc;
        this.priv(w, a, b);
        if ((w & 255) !== 0x94 || this.stop) return;
        pc += 4; continue;
      case 0x99: /*@this.hint(M[a],M[b],w>>18,pc);@*/ pc += 4; continue;
      default: this.trap(1, pc, w, 0); return;
    }
    // taken branch or jump to t
    if (t <= pc) {
      budget -= 8;
      if (budget < 0 || (mixed && (entry[t >> 2] > 0 || ++count[t >> 2] >= HOT))) { this.pc = t; M[BUDGET_W] = budget; return; }
    }
    pc = t;
  }
};
Cpu.prototype.bulk = function (op, a, b, c, pc) {
  var n = c >>> 0;
  if (n === 0) return true;
  var bytes = op === 0x83 ? n * 4 : n, d = (a - BASE) >>> 0;
  if (d + bytes > this.ram) { this.trap(2, pc, a, 0); return false; }
  /*@this.shadow.wr(d,bytes,pc);@*/
  if (op === 0x81) {
    var s = (b - BASE) >>> 0;
    if (s + bytes > this.ram) { this.trap(2, pc, b, 0); return false; }
    /*@this.shadow.rd(s,bytes,pc);@*/
    this.U8.copyWithin(d, s, s + n);
  } else if (op === 0x82) this.U8.fill(b & 255, d, d + n);
  else if ((d & 3) === 0) this.M32.fill(b, d >> 2, (d >> 2) + n);
  else for (var i = 0; i < n; i++) this.DV.setInt32(d + i * 4, b, true);
  return true;
};
// Privileged instructions; this.pc points at the instruction.
Cpu.prototype.priv = function (w, a, b) {
  var M = this.M32, n = w >> 13;
  switch (w & 255) {
    case 0x92: M[SREG_W] = M[SREG_W + SR.ESTATUS]; this.pc = M[SREG_W + SR.EPC] & -4; return;
    case 0x93: this.pc += 4; if (this.pending === 0) this.waiting = true; return;
    case 0x94: n = this.portIn((M[b] + (w >> 18)) | 0) | 0; if (a !== 0) M[a] = n; break;
    case 0x95: this.portOut((M[b] + (w >> 18)) | 0, M[a]); break;
    case 0x96: if (a !== 0) M[a] = n === SR.PENDING ? this.pending : M[SREG_W + (n & 15)]; break;
    case 0x97: M[SREG_W + (n & 15)] = M[a]; break;
    case 0x98: if (this.jit !== null) this.jit.invalidate(M[a], M[b]); break;
  }
  this.pc += 4;
};
Cpu.prototype.poisonCall = function () {
  var M = this.M32, i;
  for (i = 9; i <= 15; i++) M[i] = 0x5BAD0000 + i;
  M[28] = 0x5BAD001C;
};
Cpu.prototype.poisonRet = function () {
  var M = this.M32, i;
  this.poisonCall();
  for (i = 3; i <= 8; i++) M[i] = 0x5BAD0000 + i;
  for (i = 1; i <= 7; i++) this.F64[16 + i] = -7.77e77;
};
Cpu.prototype.hint = function (a, b, n, pc) {
  if (this.shadow !== null) this.shadow.hint(a, b, n, pc);
};
module.exports = { Cpu: Cpu, HOT: HOT, rint: rint, mulh: mulh, mulhu: mulhu, popc: popc };
