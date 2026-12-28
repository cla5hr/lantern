'use strict';
// Generates random Wick programs and runs them on both engines, comparing the final
// registers, memory and trap. Usage: node tests/cpu/lockstep.js [programs] [seed]
// Large runs are split across worker processes with disjoint seed ranges.
var isa = require('../../host/isa.js');
var Cpu = require('../../host/cpu.js').Cpu, Jit = require('../../host/jit.js').Jit;
var N = +process.argv[2] || 400, seed = +process.argv[3] || 1;
if (N > 600 && !process.env.LOCKSTEP_CHILD) {
  var W = Math.min(+process.env.LANTERN_JOBS || 8, Math.ceil(N / 300)), per = Math.ceil(N / W), left = W, failed = false;
  for (var q = 0; q < W; q++) (function (q) {
    require('child_process').execFile(process.execPath, [__filename, per, seed + q * per],
      { env: Object.assign({}, process.env, { LOCKSTEP_CHILD: '1' }) }, function (err, out) {
        process.stdout.write(out); if (err) failed = true;
        if (--left === 0) process.exit(failed ? 1 : 0);
      });
  })(q);
  return;
}
var G = require('./programs.js').compiled(), rnd = G.rnd, pick = G.pick, CONST = G.CONST, DATA = G.DATA, DLEN = G.DLEN;
var a = new Cpu({ ram: 16 * 1024 * 1024 }), b = new Cpu({ ram: 16 * 1024 * 1024, jit: Jit });
function run(cpu, words, init, maxRounds) {
  cpu.reset(isa.RAM_START);
  if (cpu.jit) { cpu.jit.invalidate(isa.RAM_START, 0x40000); cpu.count.fill(200, isa.RAM_START >> 2, (isa.RAM_START + words.length * 4) >> 2); }
  for (var i = 0; i < words.length; i++) cpu.M32[(isa.RAM_START - isa.BASE >> 2) + i] = words[i] | 0;
  for (i = 0; i < DLEN / 4 + 600; i++) cpu.M32[(DATA - isa.BASE >> 2) + i] = init[i];
  for (i = 1; i < 26; i++) cpu.M32[i] = init[i + 100];
  for (i = 0; i < 16; i++) cpu.F64[16 + i] = init[i + 50] / 3;
  cpu.M32[26] = DATA; cpu.M32[27] = 0; cpu.M32[30] = 0xA00000; cpu.M32[31] = 0;
  var done = false;
  cpu.onSys = function () { done = true; cpu.stop = true; };
  var rounds = 0;
  while (!done && cpu.halted === null && rounds++ < maxRounds) cpu.run(20000);
  return { done: done, trap: cpu.halted, rounds: rounds };
}
var traps = 0, slow = 0, regions = 0;
for (var n = 0; n < N; n++) {
  G.seed(Math.imul(seed + n, 2654435761));
  var fns = G.program(), words = G.link(fns), init = [];
  for (var i = 0; i < 2000; i++) init.push(rnd(3) === 0 ? pick(CONST) : (rnd(65536) << 16 | rnd(65536)));
  var ra = run(a, words, init, 600), rb = ra.done || ra.trap ? run(b, words, init, 200000) : null, bad = null; // the engines count budget differently
  if (!ra.done && !ra.trap) { slow++; continue; }
  if (ra.trap) {
    traps++;
    if (!rb.trap || rb.trap.cause !== ra.trap.cause || (ra.trap.cause !== 2 && (rb.trap.epc !== ra.trap.epc || rb.trap.info !== ra.trap.info))) bad = 'trap ' + JSON.stringify(ra) + ' vs ' + JSON.stringify(rb);
  } else {
    if (!rb.done) bad = 'did not finish ' + JSON.stringify(rb);
    for (i = 1; i < 32 && !bad; i++) if (i !== 28 && i !== 14 && i !== 15 && i !== 31 && a.M32[i] !== b.M32[i]) bad = 'r' + i + ' ' + a.M32[i] + ' vs ' + b.M32[i];
    for (i = 0; i < 16 && !bad; i++) if (!Object.is(a.F64[16 + i], b.F64[16 + i])) bad = 'f' + i + ' ' + a.F64[16 + i] + ' vs ' + b.F64[16 + i];
  }
  for (i = 0; i < DLEN / 4 && !bad; i++) { var o = (DATA - isa.BASE >> 2) + i; if (a.M32[o] !== b.M32[o] && !(a.F32[o] !== a.F32[o] && b.F32[o] !== b.F32[o]) && !(a.F64[o >> 1] !== a.F64[o >> 1] && b.F64[o >> 1] !== b.F64[o >> 1])) bad = 'mem+' + i * 4 + ' ' + isa.hex(a.M32[o]) + ' vs ' + isa.hex(b.M32[o]); }
  if (bad) {
    console.log('rounds: interpreter ' + ra.rounds + ', translator ' + rb.rounds);
    console.log('MISMATCH program ' + (seed + n) + ': ' + bad);
    if (process.argv[4]) for (i = 0; i < words.length; i++) if (words[i] !== undefined) console.log((isa.RAM_START + i * 4).toString(16) + '  ' + isa.disasm(words[i], isa.RAM_START + i * 4, words[i + 1]));
    process.exit(1);
  }
}
console.log('cpu lockstep: ' + (N - slow) + '/' + N + ' programs identical on both engines (' + traps + ' ended in the same trap, ' + slow + ' skipped as too long); ' + b.jit.stats.regions + ' regions translated');
