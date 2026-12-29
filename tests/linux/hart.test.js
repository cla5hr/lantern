'use strict';
// The processor of Burrow: random programs with loops, faults, interrupts and changes of mode run in the translator, the
// interpreter (tests/linux/rig.tlw compares the two) and a model of its own (model.js); all three must agree after every
// stretch. Then every arithmetic instruction with all pairs of awkward numbers.   node tests/linux/hart.test.js [cases] [seed] [tell about this one]
var C = require('../../toolchain/compile.js'), run = require('../../host/usermode.js').run, fs = require('fs'), path = require('path'), X = require('./model.js'), A = X.A, RAM = X.RAM;
var count = +process.argv[2] || 500, seed = +process.argv[3] || 1, dir = path.join(__dirname, '../../build/tmp-linux'), HANDLER = RAM + 0x2000, BODY = RAM + 0x4000, SAVE = RAM + 0xF0000, MIDDLE = RAM + 0x80000;
function rng(s) { s = Math.imul(s, 0x9E3779B1) | 1; return function (n) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) % n; }; }
var ODD = [0, 1, -1, 2, -2, 31, 32, 33, 0x7fffffff, -0x80000000, -0x7fffffff, 0xffff, 0x10000, 0x8000, 0x7fff, -0x8000, 0xff, 0x80, 0x7f, 0x55555555, 10, -10, 0x12345678];
var F7 = [[0, 8], [1, 8], [32, 2]], CSRS = [0x300, 0x300, 0x300, 0x304, 0x304, 0x306, 0x341, 0x342, 0x343, 0x344, 0x301, 0xB00, 0xB02, 0xB80, 0xB82, 0xC00, 0xC01, 0xC02, 0xC80, 0xC82, 0xF14, 0x3A0, 0x3B0, 0x310, 0x123, 0x180, 0x7C0, 0xF11, 0x100];
// What a trap does: step over the instruction; after a jump to nowhere go to the beginning; a call from user mode may return to machine mode.
function handler(r) {
  var h = [A.csr(1, 31, 0x340, 31), A.store(2, 30, 31, 0), A.csr(2, 30, 0x342, 0)], at = {}, fix = [];
  function b(f3, x, y, l) { fix.push([h.length, f3, x, y, l]); h.push(0); }
  b(4, 30, 0, 'out'); h.push(A.addi(30, 30, -1)); b(0, 30, 0, 'far'); h.push(A.addi(30, 30, -7)); b(1, 30, 0, 'over'); if (r(2)) h.push.apply(h, A.li(30, 0x1800).concat([A.csr(2, 0, 0x300, 30)]));
  at.over = h.length; h.push(A.csr(2, 30, 0x341, 0), A.addi(30, 30, 4), A.csr(1, 0, 0x341, 30)); b(0, 0, 0, 'out');
  at.far = h.length; h.push(A.load(2, 30, 31, 4), A.csr(1, 0, 0x341, 30));
  at.out = h.length; if (r(3) === 0) h.push(A.csr(7, 0, 0x304, 8)); h.push(A.load(2, 30, 31, 0), A.csr(1, 31, 0x340, 31), A.mret);
  fix.forEach(function (f) { h[f[0]] = A.branch(f[1], f[2], f[3], (at[f[4]] - f[0]) * 4); });
  return h;
}
// x5, x8, x9 hold addresses; only what is written here on purpose changes them. x8 wanders about in the middle of memory.
function program(r) {
  var p = [], n = 40 + r(260), wild = r(4) === 0, k, calls = [], q;
  function reg() { return r(12) ? 10 + r(r(3) ? 8 : 20) : r(32); }
  function dest() { var d = reg(); return d === 5 || d === 8 || d === 9 ? 6 : d; }
  function base() { return [8, 8, 8, 5, 5, 9][r(6)]; }
  function off() { return r(4) ? r(64) * 4 : r(4096) - 2048; }
  function awkward() { return r(2) ? ODD[r(ODD.length)] : r(0x7fffffff) * (r(2) ? 1 : -1); }
  p = p.concat(A.li(31, HANDLER | (r(3) === 0 ? 1 : 0)), [A.csr(1, 0, 0x305, 31)], A.li(31, SAVE), [A.csr(1, 0, 0x340, 31)], A.li(30, BODY), [A.store(2, 30, 31, 4)]);
  if (r(2)) p = p.concat(A.li(30, r(2) ? 0x888 : r(4096)), [A.csr(1, 0, 0x304, 30), A.csr(6, 0, 0x300, 8)]);
  p.push(A.addi(30, 0, 0));
  q = p.length; p.push(0);                                        // some functions first; the later ones may call the earlier
  for (k = r(5); k > 0; k--) {
    var from = p.length, len = 1 + r(14), deep = calls.length && r(3) === 0;
    if (deep) p.push(A.addi(7, 1, 0));
    while (p.length < from + len) p.push(r(3) ? A.op(0, r(8), 10 + r(8), reg(), reg()) : r(2) ? A.load(2, 10 + r(8), base(), off()) : A.store(2, reg(), base(), off()));
    if (deep) p.push(A.jal(1, (calls[r(calls.length)] - p.length) * 4), A.addi(1, 7, 0));
    if (r(2)) p.push(A.branch(r(2), reg(), reg(), 8 - (r(2) ? 4 * r(len) + 8 : 0) || 8));
    p.push(A.op(0, 0, 10, 11, 12), A.jalr(0, 1, r(20) ? 0 : 4)); calls.push(from);
  }
  p[q] = A.jal(0, (p.length - q) * 4);
  for (k = p.length; p.length < n;) {
    var c = r(100), t, f;
    if (c < 24) { f = F7[r(3)]; t = r(f[1]); if (f[0] === 32) t = t ? 5 : 0; p.push(A.op(f[0], t, dest(), reg(), reg())); }
    else if (c < 40) { t = r(8); p.push(t === 1 || t === 5 ? A.imm(t, dest(), reg(), r(32) | (t === 5 && r(2) ? 0x400 : 0)) : A.imm(t, dest(), reg(), r(3) ? r(64) - 32 : r(4096))); }
    else if (c < 53) p.push(A.load([0, 1, 2, 4, 5][r(5)], dest(), base(), off()));
    else if (c < 63) p.push(A.store(r(3), reg(), base(), off()));
    else if (c < 69) p.push(A.amo([0, 1, 2, 3, 2, 3, 4, 8, 12, 16, 20, 24, 28][t = r(13)], dest(), base(), t === 2 || t === 4 ? 0 : reg()));
    else if (c < 80) { t = r(3) ? -r(30) : r(30); t = Math.max(k - p.length, t); p.push(A.branch([0, 1, 4, 5, 6, 7][r(6)], reg(), reg(), (t || 1) * 4 + (r(60) ? 0 : 2))); }
    else if (c < 82 && calls.length) p.push(A.jal(1, (calls[r(calls.length)] - p.length) * 4));
    else if (c < 83) { t = Math.max(k - p.length, r(40) - 20) || 1; p.push(A.jal([0, 0, 1][r(3)], t * 4)); }
    else if (c < 85) { t = Math.max(k - p.length, r(30) - 10); p.push(A.auipc(6, 0), A.jalr([0, 1, 6][r(3)], 6, t * 4 + (r(30) ? r(2) : 2))); }
    else if (c < 88) p.push(A.lui(dest(), r(1 << 20) << 12)); else if (c < 89) p.push(A.auipc(dest(), r(1 << 20) << 12));
    else if (c < 92) p.push(A.addi(8, 8, r(20) ? (r(33) - 16) * 4 : r(4) - 1)); else if (c < 93) p.push(A.imm(7, 8, 8, -4));
    else if (c < 95) { t = [MIDDLE, MIDDLE, RAM, RAM + X.size, 0x10000000, 0x20000000, 0][r(7)]; p.push(A.lui(5, t)); if (t === MIDDLE && r(2)) p.push(A.addi(5, 5, r(256) * 4)); }
    else if (c < 98) { t = r(2) ? 0x300 : CSRS[r(CSRS.length)]; f = [1, 2, 3, 5, 6, 7][r(6)]; p.push(A.csr(f, dest(), t, r(3) ? (f > 4 ? 8 : 0) : f > 4 ? r(32) : reg())); }
    else if (c < 99) { // to user mode, and on
      if (r(3)) p.push(A.csr(1, 0, 0x300, 0), A.auipc(6, 0), A.addi(6, 6, 16), A.csr(1, 0, 0x341, 6), A.mret); else p.push(A.ecall);
    } else { t = r(8); p.push(t === 0 ? A.ecall : t === 1 ? A.ebreak : t === 2 ? A.wfi : t === 3 ? A.fence : t === 4 ? A.fencei : t === 5 && wild ? A.csr(1, dest(), 0x340, reg()) : t === 6 ? A.mret : ((r(65536) * 65536 + (r(65536) & 0xff80)) | [0x03, 0x13, 0x23, 0x2f, 0x33, 0x63, 0x67, 0x73, 0x0f, r(128)][r(10)]) >>> 0); }
  }
  p.push(A.jal(0, (k - p.length) * 4));
  var regs = []; for (var i = 1; i < 32; i++) regs.push(awkward()); regs[7] = MIDDLE + r(64) * 4; regs[4] = MIDDLE + 1024;
  regs[8] = [RAM + r(64), RAM + X.size - r(64), 0x10000000 + r(1024) * 4, 0x90000000 + r(100), RAM + X.size - 4096 + r(64) - 32, RAM + X.size - 4100 + r(16)][r(6)];
  return { regs: regs, steps: 1500 + r(3000), blocks: [[HANDLER, vectors(handler(r))], [BODY, p]] };
}
X.size = 1 << 20;
function vectors(h) { return h; }
// Every instruction with two numbers and with one and a constant, for all pairs of awkward ones: the results go to memory.
function table(ops) {
  var p = [], n = 0;
  ops.forEach(function (o) { p.push(o(12, 10, 11), A.store(2, 12, 8, 0), A.addi(8, 8, 4)); n++; });
  var q = A.li(20, MIDDLE - 0x10000).concat(A.li(21, MIDDLE - 0x10000 + ODD.length * 4), A.li(8, MIDDLE)), a = q.length;
  q.push(A.addi(22, 20, 0)); var b = q.length; q.push(A.load(2, 10, 20, 0), A.load(2, 11, 22, 0)); q = q.concat(p); q.push(A.addi(22, 22, 4)); q.push(A.branch(1, 22, 21, (b - q.length) * 4)); q.push(A.addi(20, 20, 4)); q.push(A.branch(1, 20, 21, (a - q.length) * 4)); q.push(A.jal(0, 0));
  var regs = []; for (var i = 0; i < 31; i++) regs.push(0);
  return { regs: regs, steps: q.length + ODD.length * ODD.length * (n * 3 + 6), blocks: [[BODY, q], [MIDDLE - 0x10000, ODD]] };
}
function tables() {
  var ops = [], out = [], f; function op(f7, f3) { return function (d, a, b) { return A.op(f7, f3, d, a, b); }; } function imm(f3, i) { return function (d, a) { return A.imm(f3, d, a, i); }; }
  for (f = 0; f < 8; f++) ops.push(op(0, f), op(1, f)); ops.push(op(32, 0), op(32, 5));
  [0, 1, -1, 2047, -2048, 31].forEach(function (i) { [0, 2, 3, 4, 6, 7].forEach(function (f) { ops.push(imm(f, i)); }); }); [0, 1, 15, 31].forEach(function (i) { ops.push(imm(1, i), imm(5, i), imm(5, i | 0x400)); });
  [0, 1, 4, 5, 6, 7].forEach(function (f) { ops.push(function (d, a, b) { return A.branch(f, a, b, 12); }); });      // skips the store and the step
  while (ops.length) out.push(table(ops.splice(0, 12)));
  return out;
}
// Instructions that change: a function gets a new one in its middle again and again, in the same page as the loop and in another one.
function changing(far) {
  var i, fresh = [], p = A.li(20, MIDDLE - 0x10000).concat(A.li(9, BODY + far + 8), A.li(8, MIDDLE), [A.addi(10, 0, 100), A.addi(11, 0, 7)]), again = p.length;
  for (i = 0; i < 60; i++) fresh.push(A.op(i % 3 === 2 ? 1 : 0, i % 8, 12, 10, 11));
  p.push(A.load(2, 6, 20, 0), A.store(2, 6, 9, 0), A.fencei); for (i = 0; i < 3; i++) p.push(A.auipc(6, far), A.jalr(1, 6, -p.length * 4), A.store(2, 12, 8, 0), A.addi(8, 8, 4), A.addi(10, 10, 3));
  p.push(A.addi(20, 20, 4)); p = p.concat(A.li(21, MIDDLE - 0x10000 + 240)); p.push(A.branch(1, 20, 21, (again - p.length) * 4)); p.push(A.jal(0, 0));
  var regs = []; for (i = 0; i < 31; i++) regs.push(0);
  return { regs: regs, steps: 4000, blocks: [[BODY, p], [BODY + far, [A.addi(12, 0, 5), A.addi(13, 13, 1), A.addi(0, 0, 0), A.addi(12, 12, 1), A.jalr(0, 1, 0)]], [MIDDLE - 0x10000, fresh]] };
}
var list = tables().concat([changing(0x800), changing(0x5000), changing(0x800)]), directed = list.length, r = rng(seed); while (list.length < directed + count) list.push(program(r));
var words = [0x52495654, list.length];
list.forEach(function (c, i) { words.push(i * 7919 + seed, c.steps, BODY); c.regs.forEach(function (v) { words.push(v); }); words.push(c.blocks.length); c.blocks.forEach(function (b) { words.push(b[0], b[1].length); b[1].forEach(function (w) { words.push(w); }); }); });
fs.mkdirSync(dir, { recursive: true });
var name = 'cases-' + process.pid + '.bin', file = path.join(dir, name); fs.writeFileSync(file, Buffer.from(Int32Array.from(words, function (w) { return w | 0; }).buffer));
var res = run(C.compile('tests/linux/rig.tlw'), { args: [name].concat(process.argv.slice(4)), root: dir, limit: 100000 }), lines = res.out.split('\n'), bad = 0, steps = 0;
fs.unlinkSync(file);
if (res.error) { console.log(res.error + '\n  ' + res.trace.join('\n  ')); bad++; }
var m = new X.Model(1 << 20), kinds = {}, end = null;
lines.forEach(function (line) {
  var p = line.trim().split(' ');
  if (p[0] === 'END') { end = p; return; } if (p[0] !== 'case') { if (/DIFF|differ|^trans|^inter/.test(line)) console.log(line); return; }
  var c = list[+p[1]]; m.reset(); m.pc = BODY; c.regs.forEach(function (v, i) { m.x[i + 1] = v; }); c.blocks.forEach(function (b) { b[1].forEach(function (w, i) { m.mem.writeUInt32LE(w >>> 0, b[0] - RAM + i * 4); }); });
  for (var i = 2; i < p.length; i++) {
    if (p[i][0] === 'i') { var q = +p[i].slice(1); if (q > 0) m.mip |= 1 << q; else m.mip &= ~(1 << -q); continue; }
    if (p[i] === 'memory') { if (m.sum() !== parseInt(p[i + 1], 16)) { bad++; console.log('case ' + p[1] + ': memory is not as in the model'); } break; }
    var s = p[i].split(':'), n = +s[0], at = m.done;
    for (; n > 0; n--) { m.step(); if (m.mcause !== m.last) { m.last = m.mcause; kinds[m.mcause] = 1; } } steps += +s[0];
    if (m.state() !== parseInt(s[1], 16)) { bad++; if (bad < 5) console.log('case ' + p[1] + ', instructions ' + at + ' to ' + m.done + ': not as in the model\n  model pc ' + m.pc.toString(16) + ' status ' + m.mstatus.toString(16) + ' cause ' + m.mcause.toString(16) + ' epc ' + m.mepc.toString(16) + ' tval ' + m.mtval.toString(16) + ' done ' + m.done + ' x ' + Array.from(m.x, function (v) { return (v >>> 0).toString(16); }).join(' ')); break; }
  }
});
if (!end || +end[1]) bad++;
console.log((list.length - bad) + ' of ' + list.length + ' programs the same in translator, interpreter and model: ' + steps + ' instructions, ' + Object.keys(kinds).length + ' kinds of traps; ' + (end ? end[2] + ' regions translated' : 'the rig did not finish'));
process.exitCode = bad ? 1 : 0;
