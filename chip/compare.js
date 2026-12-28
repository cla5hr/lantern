#!/usr/bin/env node
'use strict';
// Our own simulator (sim.js) against the one of Yosys: the same Verilog in both, the same random inputs, everything has to be equal in every tick.
// Needs the tools of build.js.   node chip/compare.js words [SEED]      random expressions of all kinds and sizes
//                                node chip/compare.js core [TICKS]      the processor with random programs
var fs = require('fs'), path = require('path'), B = require('./build.js'), Sim = require('./sim.js');
var s = 1;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
function word() { return rnd(3) ? rnd(65536) * 65536 + rnd(65536) : pick([0, 0xFFFFFFFF, 1, 0x80000000, 0x7FFFFFFF, 2, 31, 32, 33, 64]); }
function wide() { return BigInt(word()) << 96n | BigInt(word()) << 64n | BigInt(word()) << 32n | BigInt(word()); }

// A module full of random expressions over inputs of many sizes, some signed.
function words(count) {
  var sizes = [1, 3, 8, 13, 16, 31, 32, 33, 40, 63, 64, 65, 90, 128], names = [], out = [];
  sizes.forEach(function (w) { names.push(['u' + w, w, false], ['s' + w, w, true]); });
  function leaf() {
    var v = pick(names), k = rnd(12), lo, w;
    if (k === 0) return pick(["8'd200", "-5", "3", "16'shFFF0", "4'b1010", "1'b1", "64'hFEDCBA9876543210", "33'h1_0000_0001", "7'sh41", "32'hFFFFFFFF", "0"]);
    if (k === 1) { lo = rnd(v[1]); w = 1 + rnd(v[1] - lo); return v[0] + (v[1] === 1 ? '' : '[' + (lo + w - 1) + ':' + lo + ']'); }
    if (k === 2 && v[1] > 1) return v[0] + '[u3]';
    if (k === 3 && v[1] > 8) return v[0] + '[u3 +: ' + (1 + rnd(5)) + ']';
    return v[0];
  }
  function expr(d) {
    if (d === 0 || rnd(9) === 0) return leaf();
    var k = rnd(20), n, l, i;
    if (k < 3) return '(' + expr(d - 1) + ' + ' + expr(d - 1) + ')';
    if (k < 5) return '(' + expr(d - 1) + ' - ' + expr(d - 1) + ')';
    if (k < 8) return '(' + expr(d - 1) + ' ' + pick(['&', '|', '^', '~^']) + ' ' + expr(d - 1) + ')';
    if (k < 9) return '(' + pick(['~', '-', '!', '&', '|', '^', '~&', '~|', '~^']) + expr(d - 1) + ')';
    if (k < 12) return '(' + expr(d - 1) + ' ' + pick(['<', '<=', '>', '>=', '==', '!=']) + ' ' + expr(d - 1) + ')';
    if (k < 14) return '(' + expr(d - 1) + ' ' + pick(['<<', '>>', '>>>']) + ' ' + pick(['u3', 'u8', '5', 'u13', 'u8[5:0]', 's8']) + ')';
    if (k < 16) return '(' + expr(d - 1) + ' ? ' + expr(d - 1) + ' : ' + expr(d - 1) + ')';
    if (k < 17) { l = []; for (i = 1 + rnd(3); i >= 0; i--) l.push(leafSized()); return '{' + l.join(', ') + '}'; }
    if (k < 18) return '{' + (1 + rnd(5)) + '{' + leafSized() + '}}';
    if (k < 19) return pick(['$signed', '$unsigned']) + '(' + expr(d - 1) + ')';
    return pick(['s8', 'u13', 's16', 's31', 'u8']) + ' * ' + pick(['s16', 'u8', 's8', 'u31']);
  }
  function leafSized() { for (;;) { var l = leaf(); if (!/^(-5|3|0)$/.test(l)) return l; } } // numbers without a size can't stand in { }
  for (var i = 0; i < count; i++) { var w = pick([1, 5, 8, 16, 32, 33, 48, 64, 70, 100, 128]); out.push([w, rnd(2) === 0, expr(1 + rnd(4))]); }
  return 'module words (input wire clk, ' + names.map(function (v) { return 'input wire ' + (v[2] ? 'signed ' : '') + '[' + (v[1] - 1) + ':0] ' + v[0]; }).join(', ') + ', ' +
    out.map(function (o, i) { return 'output ' + (i % 2 ? 'reg ' : 'wire ') + (o[1] ? 'signed ' : '') + '[' + (o[0] - 1) + ':0] x' + i; }).join(', ') + ');\n' +
    out.map(function (o, i) { return i % 2 ? '  always @(posedge clk) x' + i + ' <= ' + o[2] + ';' : '  assign x' + i + ' = ' + o[2] + ';'; }).join('\n') + '\nendmodule\n';
}
function compareWords(seed) {
  s = seed; var n = 300, text = words(n), file = path.join(B.OUT, 'words.v'); fs.mkdirSync(B.OUT, { recursive: true }); fs.writeFileSync(file, text);
  var a = Sim.load([file], { top: 'words' }), b = new B.Other(new B.Tools(null).cxx([file], 'words')), bad = {}, count = 0;
  var ins = a.net.inputs.filter(function (g) { return g.name !== 'clk'; });
  for (var t = 0; t < 3000; t++) {
    ins.forEach(function (g) { var v = g.w > 32 ? BigInt.asUintN(g.w, wide()) : Number(BigInt.asUintN(g.w, BigInt(word()))); a.set(g.name, v); b.set(g.name, v); });
    a.run(1); b.run(1);
    for (var i = 0; i < n; i++) { count++; if (BigInt(a.get('x' + i)) !== BigInt(b.get('x' + i))) bad[i] = (bad[i] || 0) + 1; }
  }
  var lines = text.split('\n'); Object.keys(bad).slice(0, 8).forEach(function (i) { console.log(bad[i] + ' times: ' + lines[1 + +i] + '   ours ' + a.get('x' + i).toString(16) + ', theirs ' + b.get('x' + i).toString(16)); });
  console.log('words ' + seed + ': ' + (n - Object.keys(bad).length) + ' of ' + n + ' expressions equal in all ticks, ' + count + ' values');
  return Object.keys(bad).length === 0;
}
var cmd = process.argv[2];
if (cmd === 'words') process.exit(compareWords(+process.argv[3] || 1) ? 0 : 1);
