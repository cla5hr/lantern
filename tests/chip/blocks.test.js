'use strict';
// Copies and fills (mcpy, mset, msetw) on the chip beside the reference: any length, any alignment, overlapping in both directions, at the
// ends of memory, with loads and stores close by that fill the caches before and look at the result afterwards.
//   node tests/chip/blocks.test.js [programs] [seed] [number of one program: only this one]
var isa = require('../../host/isa.js'), Follow = require('../../chip/chip.js').Follow;
var N = +process.argv[2] || 400, seed = +process.argv[3] || 1, only = +process.argv[4] || 0, s = 0, f = new Follow({ ram: 1 << 20 }), TOP = 0x110000, DATA = 0x100000, B = f.board, blocks = 0, traps = 0, instructions = 0;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function ri(op, a, b, i) { return op | a << 8 | b << 13 | i << 18; }
function li(r, v) { return [0x2D | r << 8, v | 0]; }
for (var n = 0; n < N; n++) {
  if (only && seed + n !== only) continue;
  s = Math.imul(seed + n, 2654435761) >>> 0;
  var w = [], ops = [], i, k = 60, area = 1 << (6 + rnd(8));
  for (i = 0; i < k; i++) {
    var op = 0x81 + rnd(3), len = rnd(4) === 0 ? rnd(8) : rnd(3) ? rnd(100) : rnd(area), to = DATA + rnd(area), from = op === 0x81 ? (rnd(3) ? to + rnd(81) - 40 : DATA + rnd(area)) : rnd(65536) << 16 | rnd(65536);
    if (rnd(12) === 0) to = TOP - rnd(70); else if (op === 0x81 && rnd(20) === 0) from = TOP - rnd(70);
    if (rnd(1500)) len = Math.min(len, (TOP - to) >> (op === 0x83 ? 2 : 0), op === 0x81 ? TOP - from : 1e9);
    if (rnd(2000) === 0) len = -1 - rnd(1000);
    ops.push([isa.byOp[op].name, isa.hex(to), isa.hex(from), len].join(' '));
    w = w.concat(li(1, to), li(2, from), li(3, len)); var looks = to > TOP - 80 || to < DATA + 64 ? 0 : rnd(4), after = looks;
    while (looks--) w.push(ri(rnd(2) ? 0x30 : 0x35, 4 + rnd(5), 1, rnd(120) - 60 & ~3));    // lw or sw near the target
    w.push(op | 1 << 8 | 2 << 13 | 3 << 18);
    for (looks = after; looks-- > 0;) w.push(ri(0x30 + (rnd(2) ? 0 : 8), 4 + rnd(5), 1, rnd(120) - 60 & ~7));
  }
  w.push(0x91 | 5 << 8);
  var init = []; for (i = 0; i < 16384; i++) init.push(Math.imul(i + 1, 0x01020408 + n * 257) | 0);
  B.M32.fill(0, 0, 1024); f.cpu.M32.fill(0, 0, 1024); for (i = 0; i < 32; i++) B.R[i] = i; for (i = 0; i < 16; i++) B.F[i] = i;
  f.load(DATA, init); f.load(isa.RAM_START, w); B.sim.set('slow', rnd(12)); B.sim.set('rough', rnd(2));
  try {
    f.start(isa.RAM_START); f.cpu.M32[0] = 0; var end = f.run(3000000);
    if (end !== 'halt') throw f.differ('it does not end: ' + end);
    f.compare(0x11000, TOP);
  } catch (e) {
    console.log('MISMATCH in program ' + (seed + n) + ' ' + (e.differs ? e.message : e.stack));
    if (only) console.log(ops.join('\n')); process.exit(1);
  }
  if (B.halted.cause === 2) traps++; blocks += k; instructions += f.count;
}
console.log('copies and fills on the chip: ' + (N - traps) + ' programs with ' + k + ' blocks each ran to the end, ' + traps + ' to the same memory fault; memory and ' + instructions + ' instructions identical');
