// A small part of Wick: an assembler and a machine that goes one instruction at a time. The words are the real ones, see
// the Almanac's page about the processor; registers and numbers are the only operands.
const NAMES = ['zero', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];
const REG = { add: 0x01, sub: 0x02, mul: 0x03, div: 0x06, rem: 0x08, and: 0x0A, or: 0x0B, xor: 0x0C, shl: 0x0D, slt: 0x13, min: 0x17, max: 0x18 };
const IMM = { addi: 0x20, muli: 0x21, andi: 0x22, shli: 0x25 }, JUMP = { beq: 0x50, bne: 0x51, blt: 0x52, bge: 0x53 };
const reg = (w, n) => { const k = NAMES.indexOf(w); if (k < 0) throw new Error('line ' + n + ': there is no register “' + w + '” here'); return k; };
const int = (w, n) => { if (!/^-?\d+$/.test(w || '')) throw new Error('line ' + n + ': “' + (w || '') + '” is not a number'); return +w; };

export function assemble(text) {
  const code = [], labels = {}, lines = text.split('\n');
  lines.forEach((l, i) => {
    let s = l.replace(/;.*/, '').trim(); const m = /^(\w+):\s*/.exec(s);
    if (m) { labels[m[1]] = code.length; s = s.slice(m[0].length); }
    if (s) code.push({ words: s.split(/[\s,]+/), line: i });
  });
  return code.map((c, at) => {
    const [op, a, b, d] = c.words, n = c.line + 1; let word;
    const to = w => { if (!(w in labels)) throw new Error('line ' + n + ': there is no place called “' + w + '”'); return labels[w] - at; };
    if (op in REG) word = REG[op] | reg(a, n) << 8 | reg(b, n) << 13 | reg(d, n) << 18;
    else if (op in IMM) word = IMM[op] | reg(a, n) << 8 | reg(b, n) << 13 | int(d, n) << 18;
    else if (op in JUMP) word = JUMP[op] | reg(a, n) << 8 | reg(b, n) << 13 | to(d) << 18;
    else if (op === 'lis') word = 0x2C | reg(a, n) << 8 | int(b, n) << 13;
    else if (op === 'j') word = 0x56 | to(a) << 8;
    else if (op === 'brk') word = 0x91;
    else throw new Error('line ' + n + ': “' + op + '” is not in this exhibit');
    return { word: word >>> 0, line: c.line, text: c.words.join(' ') };
  });
}

// One step: looks only at the word, as the real one does. Returns false when it is over.
export function step(m, code) {
  const c = code[m.pc]; if (!c) return false;
  const w = c.word, op = w & 255, a = w >>> 8 & 31, b = w >>> 13 & 31, d = w >>> 18 & 31, k = (w | 0) >> 18, r = m.r; let v, next = m.pc + 1;
  switch (op) {
    case 0x01: v = r[b] + r[d]; break; case 0x02: v = r[b] - r[d]; break; case 0x03: v = Math.imul(r[b], r[d]); break;
    case 0x06: case 0x08: if (!r[d]) throw new Error('trap 3: division by zero'); v = op === 6 ? r[b] / r[d] : r[b] % r[d]; break;
    case 0x0A: v = r[b] & r[d]; break; case 0x0B: v = r[b] | r[d]; break; case 0x0C: v = r[b] ^ r[d]; break; case 0x0D: v = r[b] << r[d]; break;
    case 0x13: v = r[b] < r[d] ? 1 : 0; break; case 0x17: v = Math.min(r[b], r[d]); break; case 0x18: v = Math.max(r[b], r[d]); break;
    case 0x20: v = r[b] + k; break; case 0x21: v = Math.imul(r[b], k); break; case 0x22: v = r[b] & k; break; case 0x25: v = r[b] << k; break;
    case 0x2C: v = (w | 0) >> 13; break;
    case 0x50: if (r[a] === r[b]) next = m.pc + k; break; case 0x51: if (r[a] !== r[b]) next = m.pc + k; break;
    case 0x52: if (r[a] < r[b]) next = m.pc + k; break; case 0x53: if (r[a] >= r[b]) next = m.pc + k; break;
    case 0x56: next = m.pc + ((w | 0) >> 8); break;
    case 0x91: return false;
  }
  m.changed = v === undefined ? 0 : a; if (v !== undefined && a) r[a] = v | 0;
  m.pc = next; m.steps++; return true;
}
export const machine = () => ({ r: new Int32Array(16), pc: 0, steps: 0, changed: 0 });
export const names = NAMES;
export const hex = w => w.toString(16).toUpperCase().padStart(8, '0');
