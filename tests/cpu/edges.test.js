'use strict';
// Things a careless or hostile program can do to the engines, one by one: instructions that change behind the
// translator's back, long fills, endless traps, a budget that is written over, functions of extreme shape, a browser
// that refuses to translate, wild numbers in the ports of the machine. Everything must end, and end the same way.
var isa = require('../../host/isa.js'), asm = require('../../toolchain/asm.js'), Cpu = require('../../host/cpu.js').Cpu, Jit = require('../../host/jit.js').Jit, Mach = require('../../host/machine.js');
var CODE = isa.RAM_START, RAM = 16 << 20, pass = 0, fail = 0;
function check(name, ok, more) { if (ok) pass++; else { fail++; console.log('FAIL ' + name + (more ? ': ' + more : '')); } }
// text: functions, each after a line "fn NAME"; every one begins on a 16-byte boundary
function build(text) {
  var parts = text.split(/^\s*fn\s+(\w+)\s*$/m), at = CODE, sym = {}, objs = [], words = [];
  for (var i = 1; i < parts.length; i += 2) { var o = asm.assemble(asm.parse(parts[i + 1], null, parts[i]), parts[i]); o.base = at; sym[parts[i]] = at; at += (o.size + 15) & -16; objs.push(o); }
  objs.forEach(function (o) {
    o.relocs.forEach(function (r) { var t = sym[r.sym]; if (r.call) o.words[r.at >> 2] = 0x57 | ((t - o.base - r.at) >> 2) << 8; else o.words[r.at >> 2] = t; });
    o.words.forEach(function (w, i) { words[((o.base - CODE) >> 2) + i] = w; });
  });
  for (i = 0; i < words.length; i++) words[i] |= 0;
  return words;
}
function cpuWith(words, jit, hot) {
  var c = new Cpu({ ram: RAM, jit: jit ? Jit : null }); c.reset(CODE); c.M32.set(words, (CODE - isa.BASE) >> 2); c.M32[30] = 0xA00000;
  if (jit && hot) c.count.fill(200, CODE >> 2, (CODE >> 2) + words.length);
  c.done = false; c.onSys = function () { c.done = true; c.stop = true; };
  return c;
}
function go(c, rounds, budget) { for (var i = 0; i < (rounds || 2000) && !c.done && !c.halted; i++) c.run(budget || 100000); return c; }
function both(name, text, test, o) {
  o = o || {}; var words = typeof text === 'string' ? build(text) : text;
  [false, true].forEach(function (jit) {
    var c = cpuWith(words, jit, true), e = null; if (o.init) o.init(c);
    try { go(c, o.rounds, o.budget); } catch (x) { e = x; }
    check(name + (jit ? ' (translator)' : ' (interpreter)'), !e && test(c) && (!jit || !c.jit.stats.refused), e ? e.stack.slice(0, 300) : 'done ' + c.done + ', halted ' + JSON.stringify(c.halted) + ', a0 ' + c.M32[1] + (jit && c.jit.refusal ? ', refused ' + c.jit.refusal : ''));
  });
}
var LOOP = '\n  lis s0, 60\nagain:\n  call &g\n  addi s0, s0, -1\n  bne s0, zero, again\n';
var G = '\nfn g\n  addi sp, sp, -16\n  sw ra, 0(sp)\n  call &f\n  lw ra, 0(sp)\n  addi sp, sp, 16\n  ret\n';
// ---- instructions that change ----
both('a word in the middle of a function changes', 'fn main' + LOOP + '  li t0, &f\n  li t1, &new\n  lw t2, 0(t1)\n  addi t0, t0, 16\n  sw t2, 0(t0)\n  lis t1, 4\n  fencei t0, t1\n  call &g\n  sys 1' + G +
  'fn f\n  lis a0, 0\n  addi a0, a0, 1\n  addi a0, a0, 1\n  addi a0, a0, 1\n  addi a0, a0, 1\n  ret\nfn new\n  addi a0, a0, 1000\n', function (c) { return c.done && c.M32[1] === 1003; });
both('only what is called changes, not the caller', 'fn main' + LOOP + '  li t0, &f\n  li t1, &new\n  lw t2, 0(t1)\n  sw t2, 0(t0)\n  lis t1, 4\n  fencei t0, t1\n  call &g\n  sys 1' + G + 'fn f\n  lis a0, 1\n  ret\nfn new\n  lis a0, 1000\n', function (c) { return c.done && c.M32[1] === 1000; });
(function () { // the place of a forgotten function in the table must not go to another one while old code still calls it
  var words = build('fn main\n  call &g\n  sys 1' + G + 'fn f\n  lis a0, 1\n  ret\nfn h\n  lis a0, 7\n  ret\n'), c = cpuWith(words, true), f = CODE + 48, h = CODE + 64;
  c.jit.compile(f); c.jit.compile(CODE + 16); c.jit.invalidate(f, 8); c.jit.compile(h); c.count[f >> 2] = 0; go(c);
  check('a forgotten function is not mistaken for a new one', c.done && c.M32[1] === 1, 'a0 ' + c.M32[1]);
})();
(function () { // many programs in a row at the same place, as over hours
  var c = null, wrong = 0;
  for (var i = 0; i < 300; i++) {
    var words = build('fn main' + LOOP + '  sys 1' + G + 'fn f\n  lis a0, ' + i + '\n  ret\n');
    if (!c) c = cpuWith(words, true); else { c.M32.set(words, (CODE - isa.BASE) >> 2); c.jit.invalidate(CODE, words.length * 4); c.pc = CODE; c.done = false; }
    if (i === 100) c.jit.next = 70000;                           // as if the table were full
    go(c); if (!c.done || c.M32[1] !== i) wrong++;
  }
  check('300 programs one after the other', wrong === 0 && c.jit.regs.size < 12 && c.jit.next < 1000, wrong + ' wrong, ' + c.jit.regs.size + ' regions kept, next slot ' + c.jit.next);
})();
// ---- everything ends ----
both('one call of run() stops after some long fills', 'fn main\n  li s0, 100000\nagain:\n  li a0, 0x900000\n  li a2, 0x100000\n  mset a0, zero, a2\n  li a1, 0xA00000\n  mcpy a0, a1, a2\n  li a2, 0x40000\n  msetw a0, zero, a2\n  addi s0, s0, -1\n  bne s0, zero, again\n  sys 1\n',
  function (c) { return !c.done && c.M32[16] > 99900; }, { rounds: 1, budget: 4000000 });
both('a trap handler that cannot run stops the machine', 'fn main\n  li t0, 0x20000\n  wrs t0, 6\n  brk 5\n', function (c) { return c.halted && c.halted.cause === 1; });
both('a program that jumps to the trap handler is only a program', 'fn main\n  li t0, &handler\n  wrs t0, 6\n  wrs t0, 2\n  lis t1, 3\n  wrs t1, 1\n  eret\nfn handler\n  wrs t0, 7\n  addi a0, a0, 1\n  sys 1\n', function (c) { return c.done && c.M32[1] === 1; });
both('an endless pair of traps gives the page its turn', 'fn main\n  li t0, &handler\n  wrs t0, 6\n  brk 5\nfn handler\n  addi a0, a0, 1\n  eret\n', function (c) { return !c.halted && c.M32[1] > 10; }, { rounds: 3 });
both('a return from a trap to itself gives the page its turn', 'fn main\n  li t0, &here\n  wrs t0, 2\n  j on\non:\n  call &here\nfn here\n  eret\n', function (c) { return !c.halted; }, { rounds: 3 });
both('a program that writes over the budget gives the page its turn', 'fn main\n  li s0, 0x10140\n  li s1, 0x7fffffff\nagain:\n  sw s1, 0(s0)\n  call &f\n  j again\nfn f\n  addi a0, a0, 1\n  ret\n', function (c) { return !c.done && c.M32[1] > 0 && c.M32[1] < 3e6; }, { rounds: 3 });
both('short loops in functions are paid for', 'fn main\n  li s0, 3000000\nagain:\n  call &f\n  addi s0, s0, -1\n  bne s0, zero, again\n  sys 1\nfn f\n  lis t0, 1000\nturn:\n  addi t0, t0, -1\n  bne t0, zero, turn\n  ret\n', function (c) { return c.M32[16] > 2990000; }, { rounds: 1, budget: 4000000 });
// ---- memory ----
both('a fill that is too long writes nothing', 'fn main\n  li a0, 0x900000\n  lis a1, 7\n  lis a2, -1\n  msetw a0, a1, a2\n  sys 1\n', function (c) { return c.halted && c.halted.cause === 2 && c.M32[(0x900000 - isa.BASE) >> 2] === 0 && c.M32[(0xB00000 - isa.BASE) >> 2] === 0; });
both('the last bytes of memory', 'fn main\n  li a1, ' + (isa.BASE + RAM - 1) + '\n  lis a2, 77\n  sb a2, 0(a1)\n  lbu a0, 0(a1)\n  lh a3, -1(a1)\n  lw a4, -3(a1)\n  fld f0, -7(a1)\n  lis a2, 1\n  mset a1, a2, a2\n  lbu a5, 0(a1)\n  sys 1\n', function (c) { return c.done && c.M32[1] === 77 && c.M32[4] === 77 << 8 && c.M32[5] === 77 << 24 && c.M32[6] === 1; });
both('an empty fill anywhere', 'fn main\n  lis a0, -5\n  mset a0, zero, zero\n  msetw a0, zero, zero\n  mcpy a0, a0, zero\n  sys 1\n', function (c) { return c.done; });
// ---- odd instructions ----
both('a switch with an impossible number of cases', [0x20 | 1 << 8 | 1 << 13, 0x5B | 1 << 8 | -4 << 13, 0x90 | 1 << 8], function (c) { return c.halted || c.done || c.pc !== 0; }, { rounds: 3 });
both('a switch to an odd address', build('fn main\n  lis a0, 0\n  switch a0, x, y\nx:\n  lis a0, 5\ny:\n  sys 1\n').map(function (w, i) { return i === 2 ? w + 3 : w; }), function (c) { return c.done && c.M32[1] === 5; });
both('a float register beyond the last', [0x20 | 1 << 8 | 9 << 18, 0x73 | 18 << 8 | 1 << 13, 0x60 | 19 << 8 | 18 << 13 | 2 << 18, 0x75 | 1 << 8 | 3 << 13, 0x90 | 1 << 8], function (c) { return c.done && c.M32[1] === 18 && c.M32[(isa.ST.SREG >> 2)] === 0; });
// ---- functions of extreme shape: they are translated, quickly ----
function ri(op, a, b, i) { return op | a << 8 | b << 13 | i << 18; }
[['nested ifs', function (n) { var w = []; for (var i = 0; i < n / 4; i++) w.push(ri(0x51, 1, 2, 3), ri(0x20, 3, 3, 1), 0x90 | 2 << 8, ri(0x20, 4, 4, 1)); return w; }],
  ['one long block', function (n) { var w = []; for (var i = 0; i < n; i++) w.push(ri(0x20, 4, 4, 1)); return w; }],
  ['jumps in all directions', function (n) { var w = [], s = 7; for (var i = 0; i < n; i++) { s = Math.imul(s, 1103515245) + 12345 >>> 0; w.push(i % 5 ? ri(0x20, 4, 4, 1) : ri(0x54, 1, 2, Math.max(-i, Math.min(n - i, (s >>> 8) % 8000 - 4000)))); } return w; }]
].forEach(function (k) {
  var words = k[1](39000); words.push(0x90 | 1 << 8); var t = Date.now();
  both('39000 instructions, ' + k[0], words, function (c) { return c.done; }); t = Date.now() - t;
  check(k[0] + ' take ' + t + ' ms', t < 8000);
});
// ---- a browser that refuses ----
(function () {
  var words = build('fn main' + LOOP + '  sys 1' + G + 'fn f\n  addi a0, a0, 1\n  ret\n'), Real = WebAssembly.Module, inst = WebAssembly.instantiate, c;
  function refuse(e) { c = cpuWith(words, true); WebAssembly.Module = function () { throw e; }; go(c); WebAssembly.Module = Real; }
  refuse(new WebAssembly.CompileError('not today'));
  check('without translation the interpreter goes on', c.done && c.M32[1] === 60 && c.jit.stats.refused > 0);
  refuse(new RangeError('WebAssembly.Instance(): Out of memory: Cannot allocate Wasm memory for new instance'));
  check('without memory for translations the interpreter goes on', c.done && c.M32[1] === 60 && !c.jit.asyncOnly);
  refuse(new RangeError('WebAssembly.Module is disallowed on the main thread, if the buffer size is larger than 8MB'));
  check('translations made in the background: the interpreter goes on meanwhile', c.done && c.M32[1] === 60 && c.jit.asyncOnly && c.jit.busy);
  var changed = build('fn main' + LOOP + '  sys 1' + G + 'fn f\n  addi a0, a0, 2\n  ret\n');
  c.M32.set(changed, (CODE - isa.BASE) >> 2); c.jit.invalidate(CODE, changed.length * 4); c.count.fill(200, CODE >> 2, (CODE >> 2) + 40);
  setTimeout(function () {
    check('a translation of what is no longer there is thrown away', !c.jit.busy && c.jit.regs.size === 0, c.jit.regs.size + ' kept');
    c.pc = CODE; c.M32[1] = 0; c.done = false; go(c);
    setTimeout(function () {
      check('and made again', c.done && c.M32[1] === 120 && c.jit.regs.size > 0, 'a0 ' + c.M32[1] + ', ' + c.jit.regs.size); c.pc = CODE; c.M32[1] = 0; c.done = false; go(c); check('and used', c.done && c.M32[1] === 120);
      WebAssembly.instantiate = function () { return Promise.reject(new RangeError('no memory')); }; c = cpuWith(words, true); c.jit.asyncOnly = true; go(c);
      setTimeout(function () { check('refused in the background too', !c.jit.busy && c.jit.stats.refused === 1); WebAssembly.instantiate = inst; ports(); }, 50);
    }, 50);
  }, 50);
})();
// ---- the ports of the machine with wild numbers ----
function ports() {
  var wild = [0, 1, -1, 2, 5, 15, 16, 255, 512, 65535, 65536, 0x10ffc, 0x7fffffff, -0x80000000, -0x7fffffff, -512, -65536, RAM, RAM + 65536, RAM + 65535, RAM + 65536 - 512, RAM - 1, 0x900000, 0x200000, 1 << 24];
  var s = 1, err = null, last = '', got = 0, t = Date.now(); function rnd(n) { s = Math.imul(s, 1103515245) + 12345 >>> 0; return (s >>> 8) % n; }
  var store = new Mach.Store(4096), conn = { status: function () { return 1; }, waiting: function () { return 9; }, send: function (d) { got = Math.max(got, d.length); return d.length; }, recv: function (n) { return new Uint8Array(Math.max(0, Math.min(n, 40))); }, close: function () { } };
  var m = new Mach.Machine({ Cpu: Cpu, Jit: null, ram: RAM, kernel: { code: new Int32Array(4), data: new Uint8Array(4), bss: 0, entry: 0 }, system: new Uint8Array(5000), user: store, width: 64, height: 48, now: function () { return 5; },
    net: { open: function (h) { got = Math.max(got, h.length); return conn; } }, onClip: function (b) { got = Math.max(got, b.length); }, onFile: function () { } });
  for (var i = 0; i < 60000 && !err; i++) {
    if (i % 50 === 0) { m.setClip(new Uint8Array(100)); m.give('a name.txt', i % 100 ? new Uint8Array(300) : null, 1, 1); m.input.length = 0; m.on = true; for (var k = 0; k < 8; k++) m.cpu.M32[((0x900000 - isa.BASE) >> 2) + k] = wild[rnd(wild.length)]; }
    var p = pickPort(), v = wild[rnd(wild.length)];
    try { last = 'port ' + p.toString(16) + ' value ' + v; if (rnd(3)) m.portOut(p, v); else { var r = m.portIn(p); if (typeof r !== 'number' && r !== undefined) err = new Error('port_in gives ' + typeof r); } } catch (e) { err = e; }
  }
  function pickPort() { var x = rnd(0x90); return rnd(4) ? [0x40, 0x41, 0x42, 0x43, 0x44, 0x44, 0x50, 0x51, 0x53, 0x54, 0x56, 0x71, 0x72, 0x83, 0x85, 0x87, 0x88, 0x89, 0x86][rnd(19)] : x; }
  check('ports survive wild numbers', !err, last + ': ' + (err && err.stack.slice(0, 300)));
  check('no more memory goes out than there is, in time', got <= RAM && Date.now() - t < 20000, got + ' bytes, ' + (Date.now() - t) + ' ms');
  // ---- a kernel that asks for much, again and again: the slice ends after each, so that the page can go on. The clock goes on by 1 ms whenever it is looked at ----
  [[0x72, 't0', 'the clipboard'], [0x88, 't0', 'a file for outside'], [0x54, 't1', 'a line'], [0x44, 't3', 'the disk'], [0x24, 't1', 'the screen'], [0x67, 't0', 'samples', 100]].forEach(function (w) {
    var n = 0, time = 0, c, out, x = new Mach.Machine({ Cpu: Cpu, Jit: Jit, ram: RAM, kernel: { code: new Int32Array(build('fn main\n  li t0, 0x800000\n  li t1, 0x300000\n  sw t1, 0(t0)\n  li t1, ' + (w[3] || 65536) + '\n  sw t1, 4(t0)\n  lis t3, 1\n  li t2, 0x40\n  out t3, t2, 0\n  li t2, 0x42\n  out t0, t2, 0\n  lis t1, 128\n  li t2, 0x43\n  out t1, t2, 0\n  li t2, 0x87\n  out t0, t2, 0\n  li t2, ' + w[0] + '\nagain:\n  out ' + w[1] + ', t2, 0\n  j again\n')), data: new Uint8Array(4), bss: 0, entry: 0 }, system: new Uint8Array(512), user: new Mach.Store(4096), width: 64, height: 48, now: function () { return time++; }, onClip: function () { }, onFile: function () { }, onPresent: function () { } });
    c = x.cpu; out = c.portOut; c.portOut = function (p, v) { if (p === w[0] && ++n > 3000) c.stop = true; out.call(c, p, v); }; x.run(5); check('much at once ends a slice: ' + w[2], n > 0 && n < 10 && !c.halted, n + ' times' + (c.halted ? ', halted' : ''));
  });
  // ---- files for outside are not even collected where none can go out ----
  m.o.onFile = null; m.portOut(0x87, 0x20000); m.portOut(0x88, 0x20000); check('files that can\'t go out are not collected', m.parcel === null);
  console.log('engines at their edges: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
}
