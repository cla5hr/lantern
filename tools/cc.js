#!/usr/bin/env node
'use strict';
// C on the command line, with Lantern's own compiler (bin/cc.tlw): the same program that runs on the machine, without the system.
//   node tools/cc.js run|build|check|pre|asm ... as `cc` itself (node tools/cc.js alone tells more)
//   before the command: --interp --check --root DIR --shot FILE.png --events FILE.json --frames N --stdin FILE --time --limit MS, for `run`
var fs = require('fs'), path = require('path'), os = require('os'), B = require('./build.js'), U = require('../host/usermode.js');
var WIN = path.sep === '\\', TMP = path.join(os.tmpdir(), 'lantern-cc');
function here(p) { p = path.resolve(p).replace(/\\/g, '/'); return WIN ? '/' + p : p; }          // a path of the host as programs see it
function there(p) {                                  // and back
  p = p.replace(/\0/g, '?');
  if (WIN) p = p.replace(/^.+\/([a-z]:(\/|$))/i, '/$1');           // C:/x after the current folder: programs here don't know that it is absolute
  if (/^\/sys\/share\/c(\/|$)/.test(p)) return path.join(B.ROOT, 'share', 'c', p.slice(12));
  if (/^\/tmp\//.test(p)) { fs.mkdirSync(TMP, { recursive: true }); return path.join(TMP, p.slice(5)); }
  return WIN && /^\/[a-z]:/i.test(p) ? p.slice(1).replace(/^(..)$/, '$1/') : p;
}
var compiler = null;
function readImage(b, syms) {                        // a program file, to be run by host/usermode.js
  var h = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return b.readUInt32LE(i * 4); }), code = new Int32Array(h[1] / 4), p = 32, relocs = [];
  for (var i = 0; i < code.length; i++, p += 4) code[i] = b.readInt32LE(p);
  var data = new Uint8Array(b.subarray(p, p + h[2])); p += h[2];
  for (i = 0; i < h[5]; i++, p += 4) { var r = b.readUInt32LE(p); relocs.push({ seg: r & 0x40000000 ? 'd' : 'c', at: r & 0x3fffffff, target: r >>> 31 ? 'd' : 'c' }); }
  return { code: code, data: data, bss: h[3], entry: h[4], stack: h[6], relocs: relocs, syms: syms || [] };
}
// Runs the compiler with these arguments. -> {code, out, log, ms}
function cc(args, opts) {
  if (!compiler) { var base = B.single('bin/cc.tlw'); compiler = readImage(fs.readFileSync(base + '.bin'), JSON.parse(fs.readFileSync(base + '.json', 'utf8')).syms); }
  var log = '', r = U.run(compiler, Object.assign({ args: args, path: there, cwd: here('.'), limit: 60000, log: function (b) { log += Buffer.from(b).toString('utf8'); } }, opts));
  if (r.error) log += r.error + '\n    at ' + r.trace.join('\n    at ') + '\n';
  return { code: r.code, out: Buffer.from(r.out, 'latin1').toString('utf8'), log: log, ms: r.ms, error: r.error, jit: r.cpu.jit };
}
var count = 0;
// Compiles; files and options as for `cc build`. -> {img or null, log, ms, bytes}
function build(args, opts) {
  fs.mkdirSync(TMP, { recursive: true });
  var base = path.join(TMP, 'x' + process.pid + '_' + count++), named = args.indexOf('-o');
  var r = cc(['build'].concat(args, named < 0 ? ['-o', here(base + '.lx')] : [], ['--map', here(base + '.map')]), opts), out = named < 0 ? base + '.lx' : there(args[named + 1]), img = null, bytes = 0;
  if (!r.code) { var b = fs.readFileSync(out); bytes = b.length; img = readImage(b, JSON.parse(fs.readFileSync(base + '.map', 'utf8'))); }
  [base + '.lx', base + '.map'].forEach(function (f) { if (fs.existsSync(f)) fs.unlinkSync(f); });
  return { img: img, log: r.log, ms: r.ms, bytes: bytes, out: r.out, jit: r.jit };
}
function run(img, opts) { return U.run(img, Object.assign({ path: there, cwd: here('.'), stack: img.stack }, opts)); }
module.exports = { cc: cc, build: build, run: run, readImage: readImage, here: here, there: there };
if (require.main === module) {
  var argv = process.argv.slice(2), o = {}, a;
  while (argv.length && argv[0].slice(0, 2) === '--') {
    a = argv.shift().slice(2);
    if (a === 'interp' || a === 'check' || a === 'time') o[a] = true;
    else if (/^(root|shot|events|frames|stdin|limit|ram)$/.test(a)) o[a] = argv.shift();
    else { console.error('there is no option --' + a); process.exit(2); }
  }
  if (argv[0] === 'run' || /\.c$/i.test(argv[0] || '')) {
    if (argv[0] === 'run') argv.shift();
    // what belongs to the compiler ends with the last .c file in the first run of them
    var n = 0, some = false;
    while (n < argv.length) { if (/^-(-stack|-home|[IDUo])$/.test(argv[n])) n += 2; else if (argv[n][0] === '-' && argv[n].length > 1) n++; else if (/\.c$/i.test(argv[n])) { some = true; n++; } else break; if (some && argv[n] === '--') { argv.splice(n, 1); break; } }
    var b = build(argv.slice(0, n)); process.stderr.write(b.log);
    if (!b.img) process.exit(1);
    if (o.events) o.events = JSON.parse(fs.readFileSync(o.events, 'utf8'));
    if (o.stdin) o.stdin = fs.readFileSync(o.stdin === '-' ? 0 : o.stdin);
    ['frames', 'limit', 'ram'].forEach(function (k) { if (o[k]) o[k] = +o[k]; });
    if (o.root) { o.path = null; o.cwd = '/'; }
    o.args = argv.slice(n); o.echo = true; o.out = function (x) { process.stdout.write(x); };
    var r = run(b.img, o);
    if (r.error) { console.error('\n' + r.error); r.trace.forEach(function (l) { console.error('    at ' + l); }); }
    if (o.time) { var j = r.cpu.jit; console.error('compile ' + b.ms.toFixed(0) + ' ms, run ' + r.ms.toFixed(1) + ' ms' + (j ? '; translated ' + j.stats.regions + ' regions, ' + j.stats.insns + ' instructions in ' + j.stats.ms + ' ms' : '')); }
    process.exitCode = r.code & 255;
  } else {
    var c = cc(argv, { out: function (x) { process.stdout.write(x); }, log: function (x) { process.stderr.write(x); } });
    if (c.error) process.stderr.write(c.log);
    process.exitCode = c.code & 255;
  }
}
