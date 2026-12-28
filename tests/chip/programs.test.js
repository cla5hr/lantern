'use strict';
// Real programs in Tallow, compiled by the project's compiler, on the simulated chip: those of the language tests, whose output is known, and
// the examples that come with Lantern, whose output and pictures have to be the same as with the ordinary engine. System calls are done by
// host/usermode.js; for each of them the chip stops, and goes on afterwards.
//   node tests/chip/programs.test.js [part of a name]
var fs = require('fs'), path = require('path'), isa = require('../../host/isa.js'), host = require('../../host/cpu.js'), usermode = require('../../host/usermode.js');
var C = require('../../toolchain/compile.js'), Board = require('../../chip/chip.js').Board, Real = host.Cpu, RAM = 32 << 20, root = path.join(__dirname, '../..'), pass = 0, fail = 0, ticks = 0, instructions = 0, calls = 0;
function Chip() { this.b = new Board({ ram: RAM, slow: 6 }); this.b.U8.fill(0); this.ram = this.b.ram; this.M32 = this.b.M32; this.U8 = this.b.U8; this.F64 = this.b.F64; this.F32 = this.b.F32; this.DV = new DataView(this.U8.buffer, this.U8.byteOffset, this.ram); this.jit = null; this.onSys = this.onTrap = null; this.halted = null; }
Chip.prototype.reset = function (pc) { this.pc = pc; this.stop = false; };
Chip.prototype.run = function () {
  var b = this.b, M = this.M32, i, end, h;
  for (i = 1; i < 32; i++) b.R[i] = M[i]; for (i = 0; i < 16; i++) b.F[i] = this.F64[16 + i];     // where the harness expects the registers
  b.reset(this.pc); end = b.run(+process.env.TICKS || 1e8); ticks += b.ticks; instructions += b.sim.get('finished');
  if (end !== 'halt') throw new Error('it ends with ' + end);
  for (i = 0; i < 200; i++) b.sim.run(1);                                                                       // what is still on its way to the memory
  for (i = 1; i < 32; i++) M[i] = b.R[i]; for (i = 0; i < 16; i++) this.F64[16 + i] = b.F[i];
  h = b.halted; this.pc = h.epc; this.stop = false; if (h.cause === 6) { calls++; this.onSys(h.info); } else this.onTrap(h.cause, h.epc, h.info, h.info2);
  return this.stop ? 'stop' : 'budget';
};
function run(img, opts, chip) { // time stands still and chance is the same every time, so that two runs can be compared
  var now = Date.now, hr = process.hrtime.bigint, chance = Math.random, dice = 1;
  host.Cpu = chip ? Chip : Real; Date.now = function () { return 1767261600000; }; process.hrtime.bigint = function () { return 0n; }; Math.random = function () { dice = Math.imul(dice, 48271) >>> 0; return dice / 4294967296; };
  try { return usermode.run(img, Object.assign({ ram: RAM, stack: 1 << 18, interp: true, log: function () { } }, opts)); } finally { host.Cpu = Real; Date.now = now; process.hrtime.bigint = hr; Math.random = chance; }
}
function said(r) { return Buffer.from(r.out, 'latin1').toString('utf8').replace(/\n$/, '') + (r.error ? '\n' + r.error + '\n' + r.trace.join('\n') : ''); }
function check(name, want, got) {
  if (got === want) { pass++; return; } fail++; var a = want.split('\n'), b = got.split('\n'), i = 0; while (a[i] === b[i]) i++;
  console.log('FAIL ' + name + ', line ' + (i + 1) + '\n    want ' + a[i] + '\n    got  ' + b[i]);
}
function each(dir, f) { dir = path.join(root, dir); fs.readdirSync(dir).filter(function (n) { return /\.tlw$/.test(n) && n.indexOf(process.argv[2] || '') >= 0; }).sort().forEach(function (n) { try { f(n, path.join(dir, n)); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + e.stack); } }); }
each('tests/lang/ok', function (n, file) {
  var want = fs.readFileSync(file, 'utf8').replace(/\r/g, '').split('\n').filter(function (l) { return l.startsWith('//> '); }).map(function (l) { return l.slice(4); }).join('\n');
  check(n, want, said(run(C.compile(file), {}, true)));
});
var shot = path.join(root, 'build/chip/program.png'); fs.mkdirSync(path.dirname(shot), { recursive: true });
each('share/tallow/examples', function (n, file) {
  var img = C.compile(file), out = [true, false].map(function (chip) {
    var r = run(img, { frames: 3, args: [n], stdin: 'one\ntwo two\nthree\n', shot: shot }, chip), w = r.last;
    return said(r) + '\n' + (w ? w.w + ' x ' + w.h + ' ' + require('crypto').createHash('sha256').update(r.cpu.U8.subarray(w.px - isa.BASE, w.px - isa.BASE + w.w * w.h * 4)).digest('hex') : 'no picture');
  });
  if (process.argv[2]) console.log(out[0]); check(n, out[1], out[0]);
});
console.log('Tallow programs on the chip: ' + pass + ' of ' + (pass + fail) + ' say and show what they should, ' + instructions + ' instructions, ' + calls + ' system calls, ' + (ticks / instructions).toFixed(2) + ' ticks per instruction'); process.exitCode = fail ? 1 : 0;
