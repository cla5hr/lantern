#!/usr/bin/env node
'use strict';
// Tallow command line: build, run and inspect programs.
var fs = require('fs'), path = require('path'), C = require('../toolchain/compile.js'), isa = require('../host/isa.js');
var argv = process.argv.slice(2), cmd = argv.shift();
function usage() {
  console.log('tlw build FILE.tlw [-o OUT.lx] [--stack N] [--look]   --look: with everything a debugger needs\ntlw run [options] FILE.tlw [args...]   options: --interp --check --root DIR --shot FILE.png --events FILE.json --frames N --stdin FILE --time --limit MS\ntlw check FILE.tlw                   type-check only\ntlw asm FILE.tlw FUNCTION             show the generated code');
  process.exit(2);
}
function guard(f) { try { return f(); } catch (e) { if (e.name === 'CompileError' || /^(link|.*asm|\S+\.tlw:)/.test(e.message)) { console.error(e.message); process.exit(1); } throw e; } }
var o = { args: [] }, file = null;
while (argv.length) {
  var a = argv.shift();
  if (file && cmd === 'run') { o.args.push(a); continue; }
  if (a === '-o') o.out = argv.shift(); else if (a === '--stack') o.stack = +argv.shift(); else if (a === '--interp') o.interp = true; else if (a === '--look') o.look = true; else if (a === '--check') o.check = true;
  else if (a === '--time') o.time = true; else if (a === '--root' || a === '--shot' || a === '--stdin' || a === '--events' || a === '--frames' || a === '--limit') o[a.slice(2)] = argv.shift();
  else if (a[0] === '-' && a.length > 1) usage(); else if (!file) file = a; else o.args.push(a);
}
if (!file) usage();
if (cmd === 'build' || cmd === 'check') {
  var img = guard(function () { return C.compile(file, { look: o.look }); });
  if (cmd === 'build') {
    var out = o.out || path.join(C.ROOT, 'build', path.basename(file, '.tlw') + '.lx');
    fs.writeFileSync(out, C.toFile(img, o.stack)); console.log(out + ': ' + img.code.length * 4 + ' bytes code, ' + img.data.length + ' data, ' + img.bss + ' bss');
  }
} else if (cmd === 'asm') {
  var shown = false;
  guard(function () {
    return C.compile(file, { look: o.look, dump: function (s) { return s === o.args[0]; }, log: function (s, items) {
      shown = true;
      items.forEach(function (it) {
        if (it.label) return console.log(it.label + ':');
        var e = isa.byName[it.op], k = e.kinds, r = ['a', 'b', 'c', 'd'].slice(0, k.length).map(function (f, i) { return /f/i.test(k[i]) ? 'f' + it[f] : isa.REGS[it[f]]; });
        if (it.imm !== undefined) r.push(it.imm); if (it.sym) r.push('&' + it.sym + (it.add ? '+' + it.add : '')); if (it.target) r.push(it.target); if (it.table) r.push(it.table.join(' '));
        console.log('    ' + it.op.padEnd(8) + r.join(', ') + (it.line ? '    ; ' + it.line : ''));
      });
    } });
  });
  if (!shown) { console.error((o.args[0] || 'the function') + ' is not in the program: unknown, never called, or built into its callers'); process.exit(1); }
} else if (cmd === 'run') {
  var t = Date.now(); img = guard(function () { return C.compile(file, { look: o.look }); }); var ct = Date.now() - t;
  if (o.events) o.events = JSON.parse(fs.readFileSync(o.events, 'utf8'));
  if (o.stdin) o.stdin = fs.readFileSync(o.stdin === '-' ? 0 : o.stdin);
  if (o.frames) o.frames = +o.frames; if (o.limit) o.limit = +o.limit;
  o.echo = true; o.out = function (b) { process.stdout.write(b); };
  try { o.net = require('../host/netsim.js').create(); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  var r = require('../host/usermode.js').run(img, o);
  if (r.error) { console.error('\n' + r.error); r.trace.forEach(function (l) { console.error('    at ' + l); }); }
  if (o.time) { var j = r.cpu.jit; console.error('compile ' + ct + ' ms, run ' + r.ms.toFixed(1) + ' ms' + (j ? '; translated ' + j.stats.regions + ' regions, ' + j.stats.insns + ' instructions in ' + j.stats.ms + ' ms' : '')); }
  process.exitCode = r.code & 255;
} else usage();
