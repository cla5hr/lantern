'use strict';
// Random programs on the chip (chip/*.v, simulated) and on the reference (host/cpu.js) side by side: after every instruction the pc, the
// register it wrote and the trap it caused have to be the same, at the end all registers and the memory. Two kinds of programs: such
// as a compiler writes, and wild ones, half of them with interrupts at any moment. The memory answers after 0 to 20 ticks.
//   node tests/chip/lockstep.test.js [programs] [seed] [number of one program: only this one, and show it]
var isa = require('../../host/isa.js'), Follow = require('../../chip/chip.js').Follow, P = require('../cpu/programs.js');
var N = +process.argv[2] || 700, seed = +process.argv[3] || 1, only = +process.argv[4] || 0, nofloat = process.env.NOFLOAT;
var pending = false, f = new Follow({ ram: 16 << 20, portIn: function (p) { if (p === 0x12) { f.board.pending = 0; return 0; } return p * 77; } });
var B = f.board, ends = {}, long = 0, touched = 0, irqs = 0, instructions = 0, ticks = 0, good = 0, s = isa.ST.SREG >> 2;
function both(put) { put(B.M32, B.R, B.F); put(f.cpu.M32, f.cpu.M32, null); }
function strip(words) { return nofloat ? words.map(function (w) { var o = w & 255; return (o >= 0x38 && o < 0x3C) || (o >= 0x44 && o < 0x48) || (o >= 0x60 && o < 0x7B) ? 0x20 : w; }) : words; }
function at(a) { return (a - isa.BASE) >> 2; }
function finish(n, kind, limit, words, base, from, to, often, dice) {
  var end = null, turns = 0;
  try {
    while (!end && B.ticks < limit) {
      if (often && turns++ < 2000) B.pending = 1 << dice(4); 
      end = f.run(often ? 1 + dice(300) : 20000); if (end === 'ticks') end = null; else if (end === 'idle') { if (often) { end = null; continue; } }
    }
    if (!end) long++; else if (end === 'touched') touched++; else {
      f.compare(from, to); good++; var c = end === 'halt' ? B.halted.cause : 0; ends[c] = (ends[c] || 0) + 1;
    }
  } catch (e) {
    console.log('MISMATCH in ' + kind + ' program ' + n + (often ? ' with interrupts' : '') + (end ? ', which ends with ' + end : '') + ' ' + (e.differs ? e.message : e.stack));
    if (only) words.forEach(function (w, i) { console.log((base + i * 4).toString(16) + '  ' + isa.disasm(w, base + i * 4, words[i + 1])); });
    process.exit(1);
  }
  irqs += f.irqs; instructions += f.count; ticks += B.ticks; B.pending = 0;
}
function memory(dice) { B.sim.set('slow', dice(3) ? dice(8) : 20); B.sim.set('rough', dice(2)); }

// ---- such as a compiler writes (as tests/cpu/lockstep.js runs them) ----
var G = P.compiled(), i, n;
for (n = 0; n < N; n++) {
  if (n % 2 || (only && only !== seed + n)) continue;
  G.seed(Math.imul(seed + n, 2654435761));
  var words = strip(G.link(G.program()).map(function (w) { return w | 0; })), init = [];
  for (i = 0; i < 2000; i++) init.push(G.rnd(3) === 0 ? G.pick(G.CONST) : (G.rnd(65536) << 16 | G.rnd(65536)));
  for (i = 0; i < words.length; i++) words[i] |= 0;
  B.M32.fill(0, 0, 1024); f.cpu.M32.fill(0, 0, 1024); f.load(isa.RAM_START, words); f.load(G.DATA, init.slice(0, G.DLEN / 4 + 600));
  for (i = 1; i < 26; i++) B.R[i] = init[i + 100];
  for (i = 0; i < 16; i++) B.F[i] = init[i + 50] / 3;
  B.R[26] = G.DATA; B.R[27] = 0; B.R[28] = B.R[29] = 0; B.R[30] = 0xA00000; B.R[31] = 0;
  memory(G.rnd); f.start(isa.RAM_START);
  finish(seed + n, 'a compiled', 300000, words, isa.RAM_START, G.DATA, G.DATA + G.DLEN + 2400, false, G.rnd);
}

// ---- such as nobody writes (as tests/cpu/wild.test.js runs them) ----
var W = P.wild();
for (n = 0; n < N; n++) {
  if (n % 2 === 0 || (only && only !== seed + n)) continue;
  W.seed(Math.imul(seed + n, 2654435761));
  words = strip(W.program(W.rnd(3) > 0)); var user = W.rnd(4) === 0 ? 2 : 0, often = W.rnd(2) === 0; init = [];
  for (i = 0; i < 700; i++) init.push(i >= 630 ? W.pick(W.FLOATS) || 0 : W.rnd(2) ? W.pick(W.EDGE) : W.word());
  // interrupts give an eret something to return to, and the handler would be entered for a trap as well
  if (often) words = words.map(function (w) { return (w & 255) === 0x92 ? 0x91 : w; });
  B.M32.fill(0, 0, 1024); f.cpu.M32.fill(0, 0, 1024);
  f.load(W.CODE, words); f.load(W.DATA, init.slice(0, 600)); f.load(W.HANDLER, strip(W.handler)); f.load(W.TOP - 64, new Array(16).fill(0));
  // first the system registers, then the program, in its mode
  var begin = [0x2C | 28 << 8 | (1 + user) << 13, 0x97 | 28 << 8 | 1 << 13, 0x2D | 28 << 8, W.CODE, 0x97 | 28 << 8 | 2 << 13, 0x2D | 28 << 8, often ? W.HANDLER : 0, 0x97 | 28 << 8 | 6 << 13, 0x92];
  f.load(0x6F0000, begin);
  for (i = 1; i < 24; i++) B.R[i] = init[600 + i]; B.R[24] = W.DATA; B.R[25] = 0x600000; B.R[26] = 4; B.R[27] = 40; for (i = 28; i < 32; i++) B.R[i] = 0;
  for (i = 0; i < 16; i++) B.F[i] = init[630 + i];
  memory(W.rnd); f.start(0x6F0000);
  finish(seed + n, 'a wild', 60000, words, W.CODE, W.DATA, W.DATA + 10400, often, W.rnd);
}
console.log('chip beside the reference: ' + good + ' of ' + N + ' random programs identical in all ' + instructions + ' instructions (' + long + ' cut off as too long, ' + touched + ' left out: they read the page that belongs to the machine); ends by cause ' + JSON.stringify(ends) + ', ' + irqs + ' interrupts; ' + ticks + ' ticks, ' + (ticks / instructions).toFixed(2) + ' per instruction');
