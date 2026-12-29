'use strict';
// A kernel of our own for the tests of Burrow, put together here: it looks like an image of Linux at its head, says hello at the serial line, waits
// with WFI, and answers to letters: Q switches off, R starts anew, T prints a dot five milliseconds later, H says H on the second line and shows what came there,
// X does things that are forbidden (a "!" for each), D shows where the device tree is, Enter gives a new prompt, everything else comes back.
var A = require('./model.js').A, RAM = 0x80000000;
function asm(base, write) { // write(o): o(word or [words]), o.at('name'), o.b(f3, a, b, 'name'), o.j(d, 'name'), o.la(d, 'name')
  var w = [], at = {}, fix = [];
  function o(x) { [].concat(x).forEach(function (v) { w.push(v >>> 0); }); }
  o.at = function (n) { at[n] = w.length * 4; };
  o.b = function (f3, a, b, n) { fix.push([w.length, function (d) { return [A.branch(f3, a, b, d)]; }, n]); w.push(0); };
  o.j = function (d, n) { fix.push([w.length, function (x) { return [A.jal(d, x)]; }, n]); w.push(0); };
  o.la = function (d, n) { var k = w.length; fix.push([k, function () { return A.li(d, base + at[n]); }, n]); w.push(0, 0); };
  write(o); fix.forEach(function (f) { if (at[f[2]] === undefined) throw new Error('no ' + f[2]); f[1](at[f[2]] - f[0] * 4).forEach(function (v, i) { w[f[0] + i] = v >>> 0; }); });
  return Buffer.from(Uint32Array.from(w).buffer);
}
var S0 = 8, S1 = 9, S2 = 18, S3 = 19, S4 = 20, T0 = 5, T1 = 6, T2 = 7, A0 = 10, A1 = 11, RA = 1, T3 = 28;
function tiny(text) {
  var body = asm(RAM + 64, function (o) {
    o(A.addi(S3, A1, 0)); o(A.li(S0, 0x10000000)); o(A.li(S1, 0x0c000000)); o(A.li(S2, 0x11004000)); o.la(T0, 'trap'); o(A.csr(1, 0, 0x305, T0));
    o.la(A0, 'hello'); o.j(RA, 'print');
    o([A.addi(T0, 0, 1), A.store(0, T0, S0, 1), A.store(2, T0, S1, 40)]); o(A.li(T1, 0x0c002000)); o(A.addi(T0, 0, 1024)); o(A.store(2, T0, T1, 0)); o(A.li(T1, 0x0c200000)); o(A.store(2, 0, T1, 0));      // line, source 10, its priority, the threshold
    o(A.addi(T0, 0, -1)); o([A.store(2, T0, S2, 4), A.store(2, T0, S2, 0)]); o(A.li(T0, 0x880)); o([A.csr(1, 0, 0x304, T0), A.csr(6, 0, 0x300, 8)]);
    o.at('rest'); o(A.wfi); o.j(0, 'rest');
    o.at('print'); o(A.load(4, T0, A0, 0)); o.b(1, T0, 0, 'more'); o(A.jalr(0, RA, 0)); o.at('more'); o([A.store(0, T0, S0, 0), A.addi(A0, A0, 1)]); o.j(0, 'print');
    o.at('trap'); o(A.csr(2, T0, 0x342, 0)); o.b(4, T0, 0, 'news'); o([A.csr(2, T0, 0x341, 0), A.addi(T0, T0, 4), A.csr(1, 0, 0x341, T0), A.addi(T0, 0, 33), A.store(0, T0, S0, 0), A.mret]);
    o.at('news'); o([A.imm(7, T0, T0, 15), A.addi(T1, 0, 7)]); o.b(0, T0, T1, 'alarm'); o(A.li(S4, 0x0c200004)); o(A.load(2, S1 + 14, S4, 0)); o(A.load(4, T2, S0, 0));
    ['Q', 'R', 'T', 'H', 'X', 'D', '\r'].forEach(function (c) { o(A.addi(T1, 0, c.charCodeAt(0))); o.b(0, T2, T1, 'do' + c); }); o(A.store(0, T2, S0, 0));
    o.at('done'); o([A.store(2, S1 + 14, S4, 0), A.mret]);
    o.at('alarm'); o([A.addi(T0, 0, 46), A.store(0, T0, S0, 0), A.addi(T0, 0, -1), A.store(2, T0, S2, 0), A.store(2, T0, S2, 4), A.mret]);
    ['Q', 'R'].forEach(function (c) { o.at('do' + c); o(A.li(T0, 0x11100000)); o(A.li(T1, c === 'Q' ? 0x5555 : 0x7777)); o(A.store(2, T1, T0, 0)); o.j(0, 'done'); });
    o.at('doT'); o(A.li(T0, 0x1100bff8)); o([A.load(2, T1, T0, 0)]); o(A.li(T0, 5000)); o([A.op(0, 0, T1, T1, T0), A.store(2, T1, S2, 0), A.store(2, 0, S2, 4)]); o.j(0, 'done');
    o.at('doH'); o([A.addi(T0, 0, 72), A.csr(1, 0, 0x139, T0), A.csr(2, T0, 0x140, 0)]); o.b(5, T0, 0, 'got'); o(A.addi(T0, 0, 45)); o.at('got'); o(A.store(0, T0, S0, 0)); o.j(0, 'done');
    // what is forbidden, inside a trap: the place to go back to has to be kept
    o.at('doX'); o(A.csr(2, 21, 0x341, 0)); [A.load(2, T0, 0, 0), A.store(2, T0, 0, 4), 0, 0xffffffff, A.csr(2, T0, 0x7c0, 0), A.load(2, T0, S0, 2047)].forEach(function (bad) { o(bad); }); o(A.csr(1, 0, 0x341, 21)); o.j(0, 'done');
    o.at('doD'); o(A.addi(A0, S3, 0)); o(A.addi(T1, 0, 28)); o.at('digit'); o([A.op(0, 5, T0, A0, T1), A.imm(7, T0, T0, 15), A.addi(T0, T0, 65), A.store(0, T0, S0, 0), A.addi(T1, T1, -4)]); o.b(5, T1, 0, 'digit'); o.j(0, 'done');
    o.at('do\r'); o.la(A0, 'prompt'); o.j(RA, 'print'); o.j(0, 'done');
    o.at('hello'); o(words(text || 'Tiny says hello\r\n~ # ')); o.at('prompt'); o(words('\r\n~ # '));
  });
  var head = Buffer.alloc(64); head.writeUInt32LE(A.jal(0, 64), 0); head.write('RISCV', 48, 'latin1'); head.write('RSC\x05', 56, 'latin1');
  var all = Buffer.alloc(Math.max(65536, 64 + body.length)); head.copy(all); body.copy(all, 64); return all;
}
function words(s) { var b = Buffer.from(s + '\0', 'latin1'), l = []; b = Buffer.concat([b, Buffer.alloc(-b.length & 3)]); for (var i = 0; i < b.length; i += 4) l.push(b.readUInt32LE(i)); return l; }
module.exports = { tiny: tiny, asm: asm };
