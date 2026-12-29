#!/usr/bin/env node
'use strict';
// Builds everything: font, kernel, programs, system disk image and the single HTML page.
//   node tools/build.js [--programs] [--force] [-q]
// Programs: apps/NAME.tlw or apps/NAME/main.tlw -> /sys/apps/NAME.lx, bin/NAME.tlw -> /sys/bin/NAME.lx.
// Directories web/ and share/ are copied to /sys/web and /sys/share.
var fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'build');
function abs(p) { return path.join(ROOT, p); }
function stamp(p) { try { var s = fs.statSync(abs(p)); return p + ':' + s.size + ':' + s.mtimeMs; } catch (e) { return p + ':gone'; } }
function toolStamp() { return fs.readdirSync(abs('toolchain')).map(function (f) { return stamp('toolchain/' + f); }).concat([stamp('host/isa.js')]).join(); }
function programs() {
  var list = [{ src: 'os/kernel.tlw', name: 'kernel', entry: 'k_start' }];
  [['apps', 'apps'], ['bin', 'bin']].forEach(function (d) {
    if (!fs.existsSync(abs(d[0]))) return;
    fs.readdirSync(abs(d[0])).sort().forEach(function (f) {
      var m = /^(\w+)\.tlw$/.exec(f), src = m ? d[0] + '/' + f : d[0] + '/' + f + '/main.tlw';
      if (fs.existsSync(abs(src))) list.push({ src: src, name: m ? m[1] : f, dest: d[1] + '/' + (m ? m[1] : f) + '.lx' });
    });
  });
  list.forEach(function (p) { p.base = path.join(OUT, 'obj', (p.dest || 'kernel').replace(/[\/.]/g, '_')); });
  return list;
}
function fresh(p, tools) { try { var m = JSON.parse(fs.readFileSync(p.base + '.json', 'utf8')); return m.tools === tools && m.files.every(function (f) { return stamp(f.slice(0, f.indexOf(':'))) === f; }) && fs.existsSync(p.base + '.bin'); } catch (e) { return false; } }
// Compiles one program into build/obj: .bin (kernel: raw parts; program: .lx) and .json (symbols, inputs).
function one(p) {
  var C = require('../toolchain/compile.js'), img = C.compile(p.src, { entry: p.entry }), tools = toolStamp(), inside = [];
  img.files.forEach(function (f) { fs.readFileSync(abs(f), 'utf8').replace(/\bembed\("([^"]+)"\)/g, function (m, e) { inside.push(e); }); });     // a file inside the program counts as well
  var files = Array.from(new Set(img.files.concat(inside))).map(stamp), bin, meta;
  if (p.entry) {
    var r = C.relocate(img, 0x11000, 0x810000); bin = Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]);
    meta = { codeBytes: r.code.byteLength, bss: img.bss, entry: img.entry };
  } else bin = Buffer.from(C.toFile(img));
  fs.mkdirSync(path.dirname(p.base), { recursive: true });
  function put(f, d) { fs.writeFileSync(f + '.' + process.pid, d); // several builds may run at once, and Windows does not replace a file that another one is reading
    for (var turn = 0; ; turn++) try { fs.renameSync(f + '.' + process.pid, f); return; } catch (e) { if (turn > 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50); }
  }
  put(p.base + '.bin', bin);
  put(p.base + '.json', JSON.stringify({ tools: tools, files: files, src: p.src, meta: meta, size: [img.code.length * 4, img.data.length, img.bss], syms: img.syms.filter(function (s) { return !s.data; }).map(function (s) { return { name: s.name, off: s.off, size: s.size, file: s.file, frame: s.frame, ra: s.ra, lines: s.lines }; }) }));
}
function compileAll(opts, done) {
  var tools = toolStamp(), all = programs(), todo = all.filter(function (p) { return opts.force || !fresh(p, tools); }), running = 0, failed = [], next = 0, max = +process.env.LANTERN_JOBS || Math.min(8, Math.max(2, os.cpus().length - 4));
  function step() {
    if (next === todo.length && running === 0) return done(failed, all, todo.length);
    while (running < max && next < todo.length) (function (p) {
      running++;
      cp.execFile(process.execPath, [__filename, '--one', p.src], { cwd: ROOT, maxBuffer: 1 << 24 }, function (err, out, errout) { running--; if (err) failed.push({ p: p, message: (errout || out || String(err)).trim() }); else if (!opts.quiet) console.log('  ' + p.src); step(); });
    })(todo[next++]);
  }
  step();
}
// System disk: magic, entry count, names length, 0; entries of 8 words; names; file data on sector boundaries.
function systemImage(files) { // files: [{path: 'apps/x.lx', data: Buffer}]
  var ents = [], index = {}, names = [], nameLen = 0, now = Math.floor(Date.now() / 1000);
  function add(p, kind, data) {
    var cut = p.lastIndexOf('/'), parent = cut < 0 ? -1 : dir(p.slice(0, cut)), nm = Buffer.from(p.slice(cut + 1));
    index[p] = ents.length; ents.push({ parent: parent, no: nameLen, nl: nm.length, kind: kind, data: data }); names.push(nm); nameLen += nm.length; return ents.length - 1;
  }
  function dir(p) { return index[p] !== undefined ? index[p] : add(p, 2, null); }
  files.slice().sort(function (a, b) { return a.path < b.path ? -1 : 1; }).forEach(function (f) { add(f.path, 1, f.data); });
  var at = 16 + ents.length * 32 + nameLen; at = (at + 511) & -512; var head = Buffer.alloc(at), parts = [head], start = at;
  head.writeUInt32LE(0x5359534C, 0); head.writeUInt32LE(ents.length, 4); head.writeUInt32LE(nameLen, 8); head.writeUInt32LE(start, 12);
  var there = new Map(); // two names for the same data
  ents.forEach(function (e, i) {
    var o = 16 + i * 32, old = there.get(e.data); [e.parent, e.no, e.nl, e.kind, e.data ? old || at : 0, e.data ? e.data.length : 0, now, 0].forEach(function (v, k) { head.writeInt32LE(v, o + k * 4); });
    if (e.data && !old) { there.set(e.data, at); parts.push(e.data); at += e.data.length; var pad = -at & 511; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; } }
  });
  Buffer.concat(names).copy(head, 16 + ents.length * 32);
  return Buffer.concat(parts);
}
function walk(dir, pre, out) { if (fs.existsSync(dir)) fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) { var p = path.join(dir, e.name); if (e.isDirectory()) walk(p, pre + e.name + '/', out); else out.push({ path: pre + e.name, data: fs.readFileSync(p) }); }); return out; }
function load(all) { // what a host needs to start the machine
  var k = all[0], bin = fs.readFileSync(k.base + '.bin'), m = JSON.parse(fs.readFileSync(k.base + '.json', 'utf8')).meta;
  var files = all.slice(1).map(function (p) { return { path: p.dest, data: fs.readFileSync(p.base + '.bin') }; });
  var py = files.filter(function (f) { return f.path === 'bin/python.lx'; })[0]; if (py) files.push({ path: 'bin/py.lx', data: py.data }); // its short name
  walk(abs('web'), 'web/', files); walk(abs('share'), 'share/', files);
  walk(abs('lib'), 'share/tallow/lib/', files); walk(abs('tlw'), 'share/tallow/tlw/', files); // the sources, for the compiler on the machine
  walk(abs('cc'), 'share/tallow/cc/', files);
  ['tlw', 'cc'].forEach(function (n) { var f = abs('bin/' + n + '.tlw'); if (fs.existsSync(f)) files.push({ path: 'share/tallow/bin/' + n + '.tlw', data: fs.readFileSync(f) }); });
  walk(abs('doom'), 'share/doom/', []).forEach(function (f) { if (!/check\.c$/.test(f.path)) files.push(f); });      // our part of Doom, to build it on the machine
  if (fs.existsSync(abs('share/tallow/tutorial.html'))) files.push({ path: 'web/almanac.example/tutorial.html', data: fs.readFileSync(abs('share/tallow/tutorial.html')) });
  return { kernel: { bin: bin, codeBytes: m.codeBytes, bss: m.bss, entry: m.entry }, system: systemImage(files) };
}
function build(opts, done) {
  var t = Date.now();
  require('./font.js').build(true); // only if a drawing is newer than the tables
  compileAll(opts, function (failed, all, n) {
    if (failed.length) {
      failed.forEach(function (f) { console.error(f.message + '\n'); });
      if (!opts.tolerant || failed.some(function (f) { return f.p.entry; })) return done(new Error(failed.length + ' program(s) failed to compile'));
      console.error('(continuing without: ' + failed.map(function (f) { return f.p.src; }).join(', ') + ')');
      all = all.filter(function (p) { return !failed.some(function (f) { return f.p === p; }); });
    }
    var img = load(all), size = 0;
    if (!opts.programs) size = require('./page.js').page(img, path.join(OUT, 'lantern.html'));
    if (!opts.quiet) console.log(n + ' of ' + all.length + ' programs compiled, system disk ' + (img.system.length / 1024 | 0) + ' KB' + (size ? ', page ' + (size / 1024 | 0) + ' KB' : '') + ', ' + (Date.now() - t) + ' ms');
    done(null, img, all);
  });
}
// One program, compiled only if something of it has changed -> its name without .bin and .json
function single(src) { var p = programs().filter(function (q) { return q.src === src; })[0]; if (!fresh(p, toolStamp())) one(p); return p.base; }
module.exports = { build: build, programs: programs, single: single, ROOT: ROOT };
if (require.main === module) {
  var argv = process.argv.slice(2);
  if (argv[0] === '--one') { try { one(programs().filter(function (p) { return p.src === argv[1]; })[0]); } catch (e) { console.error(e.name === 'CompileError' || /^(link|asm|.*: )/.test(e.message) ? e.message : e.stack); process.exit(1); } }
  else build({ programs: argv.indexOf('--programs') >= 0, force: argv.indexOf('--force') >= 0, quiet: argv.indexOf('-q') >= 0 }, function (err) { if (err) { console.error(err.message); process.exit(1); } });
}
