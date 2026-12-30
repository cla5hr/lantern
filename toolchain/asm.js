'use strict';
// Assembler back end: turns symbolic instruction lists into words. Used by the
// compiler directly and by the text front end (`asm fn` bodies, tests).
//
// Items: {label: name} | {op, a, b, c, d, imm, target, sym, add, table, line}
//   target: local label (branches, j, switch tables)
//   sym/add: link-time symbol (li, call)
var isa = require('../host/isa.js');

function fits14(v) { return v >= -8192 && v <= 8191; }
function fits19(v) { return v >= -262144 && v <= 262143; }
var INVERT = { beq: 'bne', bne: 'beq', blt: 'bge', bge: 'blt', bltu: 'bgeu', bgeu: 'bltu' };

function sizeOf(it) {
  if (it.label !== undefined) return 0;
  if (it.op === 'li') return 8;
  if (it.op === 'switch') return 4 + 4 * it.table.length;
  if (it.long) return 8;
  return 4;
}
// Returns {words, relocs:[{at, sym, add, call}], lines:[[offset, line]], size}
function assemble(items, where) {
  var labels, i, it, again, pos;
  do {
    again = false; labels = Object.create(null); pos = 0;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.label !== undefined) labels[it.label] = pos; else { it.pos = pos; pos += sizeOf(it); }
    }
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.op === undefined || it.target === undefined) continue;
      if (labels[it.target] === undefined) throw new Error((where || 'asm') + ': unknown label ' + it.target);
      if (INVERT[it.op] && !it.long && !fits14((labels[it.target] - it.pos) >> 2)) { it.long = true; again = true; }
    }
  } while (again);
  var words = [], relocs = [], lines = [];
  for (i = 0; i < items.length; i++) {
    it = items[i];
    if (it.op === undefined) continue;
    var e = isa.byName[it.op], w = 0, imm = it.imm | 0;
    if (!e) throw new Error((where || 'asm') + ': unknown instruction ' + it.op);
    if (it.line) lines.push([it.pos, it.line]);
    w = e.op;
    switch (e.fmt) {
      case 'abcd': w |= it.d << 23; /* falls through */
      case 'abc': w |= it.c << 18; /* falls through */
      case 'ab': w |= it.b << 13 | it.note << 18; /* falls through */
      case 'a': w |= it.a << 8; break;
      case 'abi': case 'mem':
        if (!fits14(imm)) throw new Error((where || 'asm') + ': immediate out of range in ' + it.op + ' ' + imm);
        w |= it.a << 8 | it.b << 13 | imm << 18; break;
      case 'ai':
        if (!fits19(imm)) throw new Error((where || 'asm') + ': immediate out of range in ' + it.op + ' ' + imm);
        w |= it.a << 8 | imm << 13; break;
      case 'li':
        w |= it.a << 8; words.push(w | 0);
        if (it.sym !== undefined) { relocs.push({ at: it.pos + 4, sym: it.sym, add: it.add | 0, call: false }); w = 0; } else w = imm;
        break;
      case 'bra':
        if (it.long) {
          words.push(isa.byName[INVERT[it.op]].op | it.a << 8 | it.b << 13 | 2 << 18);
          w = 0x56 | ((labels[it.target] - it.pos - 4) >> 2) << 8;
        } else w |= it.a << 8 | it.b << 13 | ((labels[it.target] - it.pos) >> 2) << 18;
        break;
      case 'off':
        if (it.sym !== undefined) relocs.push({ at: it.pos, sym: it.sym, add: 0, call: true });
        else w |= ((labels[it.target] - it.pos) >> 2) << 8;
        break;
      case 'switch':
        w |= it.a << 8 | it.table.length << 13; words.push(w | 0);
        for (var k = 0; k < it.table.length; k++) {
          if (labels[it.table[k]] === undefined) throw new Error((where || 'asm') + ': unknown label ' + it.table[k]);
          words.push(labels[it.table[k]] - it.pos);
        }
        continue;
      case 'n': w |= imm << 8; break;
    }
    words.push(w | 0);
  }
  return { words: words, relocs: relocs, lines: lines, size: pos };
}

// ---- text front end ----------------------------------------------------------------
// One instruction or `label:` per line; `;` and `//` start comments.
// resolve(name) may map extra names (e.g. constants) to numbers.
function parse(text, resolve, where) {
  var items = [], lines = text.split('\n');
  for (var i = 0; i < lines.length; i++) {
    var s = lines[i].replace(/(\/\/|;).*$/, '').trim(), m;
    while ((m = /^([A-Za-z_.$][\w.$]*):\s*/.exec(s))) { items.push({ label: m[1] }); s = s.slice(m[0].length); }
    if (!s) continue;
    m = /^(\S+)\s*(.*)$/.exec(s);
    var it = one(m[1], m[2] ? m[2].split(/\s*,\s*/) : [], (where || 'asm') + ':' + (i + 1));
    items.push(it);
  }
  function num(x, at) {
    if (/^-?(0x[0-9a-f]+|\d+)$/i.test(x)) return x[0] === '-' ? -Number(x.slice(1)) : Number(x);
    if (/^'.'$/.test(x)) return x.charCodeAt(1);
    var v = resolve && resolve(x);
    if (typeof v === 'number') return v;
    throw new Error(at + ': bad number ' + x);
  }
  function reg(x, kind, at) {
    if (kind === 'f' || kind === 'F') { var m = /^f(\d+)$/.exec(x); if (m && +m[1] < 16) return +m[1]; }
    else if (isa.regNum[x] !== undefined) return isa.regNum[x];
    throw new Error(at + ': bad register ' + x);
  }
  function one(op, a, at) {
    if (op === 'mv') { op = 'addi'; a = [a[0], a[1], '0']; }
    if (op === 'nop') { op = 'addi'; a = ['zero', 'zero', '0']; }
    var e = isa.byName[op], it = { op: op };
    if (!e) throw new Error(at + ': unknown instruction ' + op);
    var k = e.kinds;
    function need(n) { if (a.length !== n) throw new Error(at + ': ' + op + ' needs ' + n + ' operands'); }
    switch (e.fmt) {
      case 'abcd': need(4); it.d = reg(a[3], k[3], at); /* falls through */
      case 'abc': if (e.fmt === 'abc') need(3); it.c = reg(a[2], k[2], at); /* falls through */
      case 'ab': if (e.fmt === 'ab') need(2); it.b = reg(a[1], k[1], at); /* falls through */
      case 'a': if (e.fmt === 'a') need(1); it.a = reg(a[0], k[0], at); break;
      case 'abi': need(3); it.a = reg(a[0], k[0], at); it.b = reg(a[1], k[1], at); it.imm = num(a[2], at); break;
      case 'ai': need(2); it.a = reg(a[0], k[0], at); it.imm = num(a[1], at); break;
      case 'li': need(2); it.a = reg(a[0], k[0], at);
        if (a[1][0] === '&') { it.sym = a[1].slice(1); it.add = 0; } else it.imm = num(a[1], at); break;
      case 'mem': need(2); it.a = reg(a[0], k[0], at);
        var m = /^(.*)\((\w+)\)$/.exec(a[1]); if (!m) throw new Error(at + ': expected offset(reg)');
        it.imm = m[1] ? num(m[1].trim(), at) : 0; it.b = reg(m[2], 'i', at); break;
      case 'bra': need(3); it.a = reg(a[0], 'i', at); it.b = reg(a[1], 'i', at); it.target = a[2]; break;
      case 'off': need(1); if (a[0][0] === '&') it.sym = a[0].slice(1); else it.target = a[0]; break;
      case 'switch': it.a = reg(a[0], 'i', at); it.table = a.slice(1); break;
      case 'n': need(1); it.imm = num(a[0], at); break;
      default: need(0);
    }
    return it;
  }
  return items;
}
module.exports = { assemble: assemble, parse: parse, fits14: fits14, fits19: fits19 };
