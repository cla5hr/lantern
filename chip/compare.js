#!/usr/bin/env node
'use strict';
// Our own simulator (sim.js) against the one of Yosys: the same Verilog in both, the same random inputs, everything has to be equal in every tick.
// Needs the tools of build.js.   node chip/compare.js words [SEED]      random expressions of all kinds and sizes
//                                node chip/compare.js keep              writes 100 of them, with what comes out in the simulator of Yosys,
//                                                             to tests/chip: so our simulator can be tested without any tools
//                                node chip/compare.js core [MILLIONS] [SEED]    the processor with random programs and interrupts:
//                                                             every register of the chip, for part of the time in every tick
//                                node chip/compare.js desk [MS]        the whole computer while it starts the real system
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
// The whole processor with its memory (bench.v): random programs as in tests/chip/lockstep.test.js, on two boards that differ only in the simulator.
function compareCore(millions, seed) {
  var C = require('./chip.js'), W = require('../tests/cpu/programs.js').wild(), files = C.files(['bench.v']), size = 1 << 22, params = { WORDS: size };
  var ours = Sim.load(files, { top: 'bench', stop: 'stop', params: params, keep: true }), theirs = new B.Other(new B.Tools(null).cxx(files, 'bench', params), { stop: 'stop' });
  function board(sim) { var b = new C.Board({ ram: size * 4, sim: sim, portIn: function (p) { if (p === 0x12) b.pending = 0; return p * 77 + b.ticks; } }); return b; }
  var a = board(ours), b = board(theirs), regs = [], unknown = 0, ticks = 0, looks = 0, programs = 0, differs = false, n, i, ends = {};
  ours.made.regs.forEach(function (g) { try { if (theirs.find(g.name).w !== g.w) throw 0; regs.push(g.name); } catch (e) { unknown++; } });
  var mems = ours.net.mems.map(function (m) { return m.name; }).filter(function (n) { try { return theirs.find(n).depth === ours.memory(n).length; } catch (e) { return false; } });
  function both(f) { f(a); f(b); }
  function look(what) {
    looks++;
    for (var i = 0; i < regs.length; i++) { var x = ours.get(regs[i]), y = theirs.get(regs[i]); if (x !== y) { console.log('program ' + programs + ', tick ' + a.ticks + what + ': ' + regs[i] + ' is ' + x.toString(16) + ', in the other simulator ' + y.toString(16)); differs = true; return; } }
  }
  function lookAll() {
    mems.forEach(function (n) { if (differs) return; var x = ours.memory(n), y = theirs.memory(n), i = 0; while (i < x.length && x[i] === y[i]) i++; if (i < x.length) { console.log('after program ' + programs + ' the memory ' + n + ' differs'); differs = true; } });
  }
  W.seed(seed);
  while (ticks < millions * 1e6 && !differs) {
    var words = W.program(true), init = [], often = W.rnd(2), slow = W.rnd(12), rough = W.rnd(2), user = W.rnd(4) === 0 ? 2 : 0; programs++;
    for (i = 0; i < 700; i++) init.push(i >= 630 ? 0 : W.rnd(2) ? W.pick(W.EDGE) : W.word());
    var begin = [0x2C | 28 << 8 | (1 + user) << 13, 0x97 | 28 << 8 | 1 << 13, 0x2D | 28 << 8, W.CODE, 0x97 | 28 << 8 | 2 << 13, 0x2D | 28 << 8, often ? W.HANDLER : 0, 0x97 | 28 << 8 | 6 << 13, 0x92], floats = init.slice(630).map(function () { return W.pick(W.FLOATS) || 0; });
    both(function (o) {
      o.M32.set(words, (W.CODE - 65536) >> 2); o.M32.set(init.slice(0, 600), (W.DATA - 65536) >> 2); o.M32.set(W.handler, (W.HANDLER - 65536) >> 2); o.M32.set(begin, 0x6E0000 >> 2);
      for (i = 1; i < 32; i++) o.R[i] = i < 24 ? init[600 + i] : i === 24 ? W.DATA : i === 25 ? 0x600000 : i < 28 ? 4 : 0; for (i = 0; i < 16; i++) o.F[i] = floats[i];
      o.pending = 0; o.sim.set('slow', slow); o.sim.set('rough', rough); o.sim.set('writing', 0); o.reset(0x6F0000);
    });
    for (n = 0; n < 700 && !differs; n++) {
      var step = n < 400 ? 1 : 97, irq = often && W.rnd(200) === 0 ? 1 << W.rnd(4) : 0; both(function (o) { o.pending |= irq; });
      var x = a.run(step), y = b.run(step); if (x !== y || a.ticks !== b.ticks) { console.log('program ' + programs + ' ends with ' + x + ' and with ' + y); differs = true; } look(''); if (x !== 'ticks' && x !== 'idle') { ends[x] = (ends[x] || 0) + 1; break; }
      if (x === 'idle' && !often) break;
    }
    ticks += a.ticks; if (programs % 50 === 0) lookAll();
  }
  if (!differs) lookAll();
  console.log('core ' + seed + ': ' + (differs ? 'DIFFERENT' : 'equal') + ' after ' + programs + ' programs with ' + ticks + ' ticks; ' + regs.length + ' of ' + (regs.length + unknown) + ' registers compared ' + looks + ' times, and ' + mems.length + ' memories');
  return !differs;
}
// The whole computer (desk.v) with the real system on its card, in both simulators.
function compareDesk(ms, done) {
  var C = require('./chip.js'), files = C.files(['system.v', 'screen.v', 'desk.v', 'board/sdram.v']), Desk = require('./boot.js').Desk;
  var ours = Sim.load(files, { top: 'desk', stop: 'stop', params: { MHZ: 40 }, keep: true }), theirs = new B.Other(new B.Tools(null).cxx(files, 'desk', { MHZ: 40 }), { stop: 'stop' });
  require('../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
    if (err) throw err; var card = require('./card.js').make(img), a = new Desk({ image: card, sim: ours }), b = new Desk({ image: card, sim: theirs }), bad = '', looks = 0;
    var regs = ours.made.regs.map(function (g) { return g.name; }).filter(function (n) { try { theirs.find(n); return true; } catch (e) { return false; } }), mems = ours.net.mems.map(function (m) { return m.name; }).filter(function (n) { try { theirs.find(n); return true; } catch (e) { return false; } });
    for (var t = 1; t <= ms && !bad; t++) {
      a.until_ms(t); b.until_ms(t); looks++; if (a.ticks !== b.ticks) bad = 'ticks';
      regs.forEach(function (n) { if (!bad && ours.get(n) !== theirs.get(n)) bad = n; });
      if (t % 10 === 0 || t === ms) mems.forEach(function (n) { var x = ours.memory(n), y = theirs.memory(n), i = 0; while (i < x.length && x[i] === y[i]) i++; if (!bad && i < x.length) bad = 'memory ' + n; });
    }
    console.log('desk: ' + (bad ? 'DIFFERENT after ' + t + ' ms: ' + bad : 'equal') + ' in ' + a.ticks + ' ticks, ' + ours.get('finished') + ' instructions; ' + regs.length + ' registers compared ' + looks + ' times, ' + mems.length + ' memories every 10 ms; the system said: ' + a.output.join(' / ')); done(!bad);
  });
}
function keep() { // for tests/chip/simulator.test.js
  var n = 100, dir = path.join(__dirname, '../tests/chip'), text = words(n), file = path.join(B.OUT, 'words.v'), out = []; fs.mkdirSync(B.OUT, { recursive: true }); fs.writeFileSync(file, text);
  var b = new B.Other(new B.Tools(null).cxx([file], 'words')), ins = inputs(text); s = 78;
  for (var t = 0; t < 400; t++) { ins.forEach(function (g) { b.set(g[0], BigInt.asUintN(g[1], wide())); }); b.run(1); for (var i = 0; i < n; i++) out[i] = hash(out[i], b.get('x' + i)); }
  fs.writeFileSync(path.join(dir, 'words.v'), '// Made by chip/compare.js keep: random expressions. The second number in a line of words.txt is what Yosys makes of them.\n' + text);
  fs.writeFileSync(path.join(dir, 'words.txt'), out.map(function (h, i) { return 'x' + i + ' ' + h; }).join('\n') + '\n'); console.log('tests/chip/words.v, words.txt'); return true;
}
function inputs(text) { var l = [], m, e = /input wire (?:signed )?\[(\d+):0\] (\w+)/g; while ((m = e.exec(text))) l.push([m[2], +m[1] + 1]); return l; }
function hash(h, v) { v = BigInt(v); h = h === undefined ? 2166136261 : h; for (var k = 0; k < 4; k++) h = Math.imul(h ^ Number(v >> BigInt(32 * k) & 0xFFFFFFFFn), 16777619) >>> 0 ^ h >>> 15; return h >>> 0; }
module.exports = { inputs: inputs, hash: hash, wide: wide, seed: function (n) { s = n; } };
if (require.main === module) {
  var cmd = process.argv[2], more = process.argv.slice(3).map(Number);
  if (cmd === 'words') process.exitCode = compareWords(more[0] || 1) ? 0 : 1;
  else if (cmd === 'core') process.exitCode = compareCore(more[0] || 2, more[1] || 1) ? 0 : 1;
  else if (cmd === 'desk') compareDesk(more[0] || 130, function (ok) { process.exitCode = ok ? 0 : 1; });
  else if (cmd === 'keep') { s = 77; keep(); }
  else { console.log('words, keep or core; see the top of the file'); process.exitCode = 2; }
}
