'use strict';
// Wick instruction table, shared by the assembler, both engines and the disassembler.
// kinds: one letter per register operand (a,b,c,d): i = integer, f = float.
// Lowercase = read, uppercase = written.
var T = [
  // op, name, format, kinds
  [0x01, 'add', 'abc', 'Iii'], [0x02, 'sub', 'abc', 'Iii'], [0x03, 'mul', 'abc', 'Iii'],
  [0x04, 'mulh', 'abc', 'Iii'], [0x05, 'mulhu', 'abc', 'Iii'], [0x06, 'div', 'abc', 'Iii'],
  [0x07, 'divu', 'abc', 'Iii'], [0x08, 'rem', 'abc', 'Iii'], [0x09, 'remu', 'abc', 'Iii'],
  [0x0A, 'and', 'abc', 'Iii'], [0x0B, 'or', 'abc', 'Iii'], [0x0C, 'xor', 'abc', 'Iii'],
  [0x0D, 'shl', 'abc', 'Iii'], [0x0E, 'shr', 'abc', 'Iii'], [0x0F, 'sar', 'abc', 'Iii'],
  [0x10, 'rotl', 'abc', 'Iii'], [0x11, 'seq', 'abc', 'Iii'], [0x12, 'sne', 'abc', 'Iii'],
  [0x13, 'slt', 'abc', 'Iii'], [0x14, 'sltu', 'abc', 'Iii'], [0x15, 'sle', 'abc', 'Iii'],
  [0x16, 'sleu', 'abc', 'Iii'], [0x17, 'min', 'abc', 'Iii'], [0x18, 'max', 'abc', 'Iii'],
  [0x19, 'clz', 'ab', 'Ii'], [0x1A, 'ctz', 'ab', 'Ii'], [0x1B, 'popc', 'ab', 'Ii'],
  [0x1C, 'sxb', 'ab', 'Ii'], [0x1D, 'sxh', 'ab', 'Ii'], [0x1E, 'zxh', 'ab', 'Ii'],
  [0x1F, 'sel', 'abcd', 'Iiii'],
  [0x20, 'addi', 'abi', 'Ii'], [0x21, 'muli', 'abi', 'Ii'], [0x22, 'andi', 'abi', 'Ii'],
  [0x23, 'ori', 'abi', 'Ii'], [0x24, 'xori', 'abi', 'Ii'], [0x25, 'shli', 'abi', 'Ii'],
  [0x26, 'shri', 'abi', 'Ii'], [0x27, 'sari', 'abi', 'Ii'], [0x28, 'slti', 'abi', 'Ii'],
  [0x29, 'sltui', 'abi', 'Ii'], [0x2A, 'seqi', 'abi', 'Ii'], [0x2B, 'snei', 'abi', 'Ii'],
  [0x2C, 'lis', 'ai', 'I'], [0x2D, 'li', 'li', 'I'], [0x2E, 'sgti', 'abi', 'Ii'],
  [0x2F, 'sgtui', 'abi', 'Ii'],
  [0x30, 'lw', 'mem', 'Ii'], [0x31, 'lh', 'mem', 'Ii'], [0x32, 'lhu', 'mem', 'Ii'],
  [0x33, 'lb', 'mem', 'Ii'], [0x34, 'lbu', 'mem', 'Ii'], [0x35, 'sw', 'mem', 'ii'],
  [0x36, 'sh', 'mem', 'ii'], [0x37, 'sb', 'mem', 'ii'], [0x38, 'fld', 'mem', 'Fi'],
  [0x39, 'fst', 'mem', 'fi'], [0x3A, 'flw', 'mem', 'Fi'], [0x3B, 'fsw', 'mem', 'fi'],
  [0x3C, 'lwx', 'abc', 'Iii'], [0x3D, 'lhx', 'abc', 'Iii'], [0x3E, 'lhux', 'abc', 'Iii'],
  [0x3F, 'lbx', 'abc', 'Iii'], [0x40, 'lbux', 'abc', 'Iii'], [0x41, 'swx', 'abc', 'iii'],
  [0x42, 'shx', 'abc', 'iii'], [0x43, 'sbx', 'abc', 'iii'], [0x44, 'fldx', 'abc', 'Fii'],
  [0x45, 'fstx', 'abc', 'fii'], [0x46, 'flwx', 'abc', 'Fii'], [0x47, 'fswx', 'abc', 'fii'],
  [0x50, 'beq', 'bra', 'ii'], [0x51, 'bne', 'bra', 'ii'], [0x52, 'blt', 'bra', 'ii'],
  [0x53, 'bge', 'bra', 'ii'], [0x54, 'bltu', 'bra', 'ii'], [0x55, 'bgeu', 'bra', 'ii'],
  [0x56, 'j', 'off', ''], [0x57, 'call', 'off', ''], [0x58, 'callr', 'a', 'i'],
  [0x59, 'jr', 'a', 'i'], [0x5A, 'ret', '', ''], [0x5B, 'switch', 'switch', 'i'],
  [0x60, 'fadd', 'abc', 'Fff'], [0x61, 'fsub', 'abc', 'Fff'], [0x62, 'fmul', 'abc', 'Fff'],
  [0x63, 'fdiv', 'abc', 'Fff'], [0x64, 'fmin', 'abc', 'Fff'], [0x65, 'fmax', 'abc', 'Fff'],
  [0x66, 'fsqrt', 'ab', 'Ff'], [0x67, 'fneg', 'ab', 'Ff'], [0x68, 'fabs', 'ab', 'Ff'],
  [0x69, 'ffloor', 'ab', 'Ff'], [0x6A, 'fceil', 'ab', 'Ff'], [0x6B, 'ftrunc', 'ab', 'Ff'],
  [0x6C, 'frint', 'ab', 'Ff'], [0x6D, 'fmov', 'ab', 'Ff'], [0x6E, 'fsgl', 'ab', 'Ff'],
  [0x70, 'feq', 'abc', 'Iff'], [0x71, 'flt', 'abc', 'Iff'], [0x72, 'fle', 'abc', 'Iff'],
  [0x73, 'fitod', 'ab', 'Fi'], [0x74, 'futod', 'ab', 'Fi'], [0x75, 'fdtoi', 'ab', 'If'],
  [0x76, 'fdtou', 'ab', 'If'], [0x77, 'fdtoim', 'ab', 'If'], [0x78, 'fgetlo', 'ab', 'If'],
  [0x79, 'fgethi', 'ab', 'If'], [0x7A, 'fmake', 'abc', 'Fii'],
  [0x80, 'chk', 'ab', 'ii'], [0x81, 'mcpy', 'abc', 'iii'], [0x82, 'mset', 'abc', 'iii'],
  [0x83, 'msetw', 'abc', 'iii'],
  [0x90, 'sys', 'n', ''], [0x91, 'brk', 'n', ''], [0x92, 'eret', '', ''], [0x93, 'wfi', '', ''],
  [0x94, 'in', 'abi', 'Ii'], [0x95, 'out', 'abi', 'ii'], [0x96, 'rds', 'ai', 'I'],
  [0x97, 'wrs', 'ai', 'i'], [0x98, 'fencei', 'ab', 'ii'], [0x99, 'hint', 'abi', 'ii']
];
var REGS = ['zero', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 't0', 't1', 't2', 't3', 't4', 't5', 't6',
  's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 'at', 'tp', 'sp', 'ra'];
var byName = Object.create(null), byOp = [];
for (var i = 0; i < T.length; i++) {
  var e = { op: T[i][0], name: T[i][1], fmt: T[i][2], kinds: T[i][3] };
  byName[e.name] = e; byOp[e.op] = e;
}
var regNum = Object.create(null);
for (var r = 0; r < 32; r++) { regNum[REGS[r]] = r; regNum['r' + r] = r; }

var CAUSE = { ILLEGAL: 1, MEMFAULT: 2, DIVZERO: 3, BOUNDS: 4, BREAK: 5, SYSCALL: 6, PRIV: 7, IRQ: 16 };
var CAUSE_NAME = ['none', 'illegal instruction', 'bad memory access', 'division by zero', 'index out of bounds',
  'break', 'system call', 'privileged instruction'];

// Implementation layout. Guest address = wasm address + BASE.
var BASE = 0x10000;            // guest address of wasm address 0
var RAM_START = 0x11000;       // first usable guest address
var CODE_END = 0x810000;       // end of the code zone
// Offsets inside the reserved page (byte offsets from wasm address 0).
var ST = { R: 0, F: 128, PC: 256, SREG: 260, BUDGET: 320, TRAPARG: 324, TRAPARG2: 328, TRAPC: 332 };
var SR = { STATUS: 0, ESTATUS: 1, EPC: 2, CAUSE: 3, EINFO: 4, EINFO2: 5, EVEC: 6, SCR0: 7, PENDING: 11 };

function hex(n) { return '0x' + (n >>> 0).toString(16); }
function disasm(w, pc, next) {
  var e = byOp[w & 255];
  if (!e) return '.word ' + hex(w);
  var k = e.kinds, a = (w >> 8) & 31, b = (w >> 13) & 31, c = (w >> 18) & 31, d = (w >> 23) & 31;
  function rg(i, n) { var x = k[i]; return x === 'f' || x === 'F' ? 'f' + n : REGS[n]; }
  switch (e.fmt) {
    case 'abc': return e.name + ' ' + rg(0, a) + ', ' + rg(1, b) + ', ' + rg(2, c);
    case 'ab': return e.name + ' ' + rg(0, a) + ', ' + rg(1, b);
    case 'abcd': return e.name + ' ' + rg(0, a) + ', ' + rg(1, b) + ', ' + rg(2, c) + ', ' + rg(3, d);
    case 'abi': return e.name + ' ' + rg(0, a) + ', ' + rg(1, b) + ', ' + (w >> 18);
    case 'ai': return e.name + ' ' + rg(0, a) + ', ' + (w >> 13);
    case 'li': return e.name + ' ' + rg(0, a) + ', ' + hex(next || 0);
    case 'mem': return e.name + ' ' + rg(0, a) + ', ' + (w >> 18) + '(' + REGS[b] + ')';
    case 'bra': return e.name + ' ' + rg(0, a) + ', ' + rg(1, b) + ', ' + hex(pc + (w >> 18) * 4);
    case 'off': return e.name + ' ' + hex(pc + (w >> 8) * 4);
    case 'a': return e.name + ' ' + rg(0, a);
    case 'switch': return e.name + ' ' + rg(0, a) + ', ' + (w >> 13);
    case 'n': return e.name + ' ' + (w >> 8);
    default: return e.name;
  }
}
module.exports = { T: T, byName: byName, byOp: byOp, REGS: REGS, regNum: regNum, CAUSE: CAUSE, CAUSE_NAME: CAUSE_NAME,
  BASE: BASE, RAM_START: RAM_START, CODE_END: CODE_END, ST: ST, SR: SR, disasm: disasm, hex: hex };
