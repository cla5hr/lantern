'use strict';
// Maps addresses back to functions and source lines, and unwinds stacks.
function Symbols(img, codeBase) { this.syms = img.syms.filter(function (s) { return !s.data; }); this.base = codeBase; this.end = codeBase + img.code.length * 4; }
Symbols.prototype.find = function (pc) {
  var o = pc - this.base, lo = 0, hi = this.syms.length - 1;
  while (lo <= hi) { var m = (lo + hi) >> 1, s = this.syms[m]; if (o < s.off) hi = m - 1; else if (o >= s.off + s.size) lo = m + 1; else return s; }
  return null;
};
Symbols.prototype.where = function (pc) {
  var s = this.find(pc); if (!s) return '0x' + (pc >>> 0).toString(16);
  var o = pc - this.base - s.off, line = null;
  for (var i = 0; i < s.lines.length && s.lines[i][0] <= o; i++) line = s.lines[i];
  return s.name + (line ? '  (' + line[1] + ':' + line[2] + ')' : '');
};
Symbols.prototype.unwind = function (cpu, pc, max) {
  var M = cpu.M32, sp = M[30], out = [this.where(pc)], self = this, s = this.find(pc);
  function word(a) { a = (a - 65536) >>> 0; return a < cpu.ram - 4 && !(a & 3) ? M[a >> 2] : 0; }
  function isRet(a) { return a > self.base + 4 && a < self.end && !(a & 3) && ((word(a - 4) & 255) === 0x57 || (word(a - 4) & 255) === 0x58); }
  if (!s) { if (!isRet(M[31])) return out; pc = M[31]; }
  else {
    var r = s.ra >= 0 ? word(sp + s.ra) : 0;
    if (s.ra >= 0 && isRet(r)) { pc = r; sp += s.frame; } else if (isRet(M[31])) { pc = M[31]; if (s.ra < 0 && !cpu.jit) sp += s.frame; } else return out;
  }
  for (var n = 0; n < (max || 40); n++) {
    out.push(this.where(pc - 4)); s = this.find(pc - 4);
    if (!s || s.ra < 0) break;
    r = word(sp + s.ra); sp += s.frame;
    if (!isRet(r)) break; pc = r;
  }
  return out;
};
module.exports = { Symbols: Symbols };
