'use strict';
// For the tests of the compiler written in Tallow (bin/tlw.tlw, tlw/): runs it without the system.
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var TMP = path.join(C.ROOT, 'build', 'tmp-self'), image = null;
fs.mkdirSync(TMP, { recursive: true });
function compiler() { return image || (image = C.compile('bin/tlw.tlw')); }
// Runs tlw with args; files are seen from the project. -> {code, out, log, ms, error}
function tlw(args, opts) {
  var log = '', r = U.run((opts && opts.img) || compiler(), Object.assign({ args: args, root: C.ROOT, limit: 300000, log: function (b) { log += Buffer.from(b).toString('utf8'); } }, opts));
  if (r.error) log += r.error + '\n    at ' + r.trace.join('\n    at ');
  return { code: r.code, out: Buffer.from(r.out, 'latin1').toString('utf8'), log: log, ms: r.ms, error: r.error, r: r };
}
// The program file made by each of the two compilers, or the message.
function mine(file, more, opts) {
  var out = 'build/tmp-self/out' + process.pid + '.lx', abs = path.join(C.ROOT, out); if (fs.existsSync(abs)) fs.unlinkSync(abs);
  var r = tlw(['build', file, '-o', out].concat(more || []), opts), data = null; if (fs.existsSync(abs)) { data = fs.readFileSync(abs); fs.unlinkSync(abs); }
  return { data: data, text: r.log.replace(/\n$/, ''), ms: r.ms, error: r.error, out: r.out, r: r.r };
}
function theirs(file, opts) { try { return { data: Buffer.from(C.toFile(C.compile(file, opts))) }; } catch (e) { return { data: null, text: e.message, stack: e.stack }; } }
// '' if both files are the same, else where they differ first
function differ(a, b, file, opts) {
  if (a.equals(b)) return '';
  var img = C.compile(file, opts), n = Math.min(a.length, b.length), i = 0; while (i < n && a[i] === b[i]) i++;
  var head = [4, 8, 12, 16, 20].map(function (o) { return b.readInt32LE(o) + (a.readInt32LE(o) !== b.readInt32LE(o) ? ' (mine ' + a.readInt32LE(o) + ')' : ''); }).join(', ');
  var k = 32; while (k < n && a[k] === b[k]) k++;
  var at = k - 32, s = img.syms.filter(function (s) { return !s.data && s.off <= at && at < s.off + ((s.size + 15) & -16); })[0];
  return 'code, data, bss, entry, relocs: ' + head + '; first difference ' + (at < img.code.length * 4 ? 'in ' + (s ? s.name + ' + ' + (at - s.off) + ' (' + s.file + ')' : '?') : 'after the code, + ' + (at - img.code.length * 4));
}
// Compiles each file with both; prints the differences and the summary, sets the exit code.
function compare(files, what, opts) {
  var same = 0, bytes = 0, js = 0, ours = 0, warn = 0;
  files.forEach(function (f) {
    var kernel = f === 'os/kernel.tlw', o = kernel ? { entry: 'k_start' } : {}, t, m, d;
    // The sources belong to people who are working on them: if the other compiler says something else than a moment
    // ago, a file was saved in between, and both have to look again.
    for (var turn = 0; turn < 4; turn++) {
      var t0 = Date.now(); t = theirs(f, o); var t1 = Date.now(); m = mine(f, ['--plain'].concat(kernel ? ['--entry', 'k_start'] : []), opts);
      if (t.data && m.data) d = differ(m.data, t.data, f, o); else { var text = (m.text + m.out).replace(/\n$/, ''); d = t.data || m.data || text !== t.text ? 'the other compiler: ' + (t.text || 'a program') + '\n  tlw: ' + (m.data ? 'a program' : text) : ''; }
      if (!d) break;
      var again = theirs(f, o); if (again.text === t.text && (!again.data || again.data.equals(t.data))) break;
    }
    js += t1 - t0; ours += m.ms; if (m.data) bytes += m.data.length;
    if (/: warning: /.test(m.text + m.out) && t.data) { warn++; console.log(f + ': ' + (m.text + m.out).trim()); } // a trap in that program, not a fault of tlw
    if (d) console.log('DIFFERENT ' + f + ': ' + d); else same++;
  });
  console.log(what + ': ' + same + ' of ' + files.length + ' give the same bytes or message (' + (bytes / 1024 | 0) + ' KB of programs; ' + js + ' ms there, ' + (ours | 0) + ' ms in tlw)' + (warn ? ', ' + warn + ' with a WARNING' : ''));
  process.exitCode = same === files.length ? 0 : 1;
}
function sources(dir) { // programs as tools/build.js finds them
  return fs.readdirSync(path.join(C.ROOT, dir)).sort().map(function (f) { return /\.tlw$/.test(f) ? dir + '/' + f : fs.existsSync(path.join(C.ROOT, dir, f, 'main.tlw')) ? dir + '/' + f + '/main.tlw' : null; }).filter(Boolean);
}
// A program file read back, to be run by host/usermode.js
function readImage(b) {
  var h = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return b.readUInt32LE(i * 4); }), code = new Int32Array(h[1] / 4), p = 32, relocs = [];
  for (var i = 0; i < code.length; i++, p += 4) code[i] = b.readInt32LE(p);
  var data = new Uint8Array(b.subarray(p, p + h[2])); p += h[2];
  for (i = 0; i < h[5]; i++, p += 4) { var r = b.readUInt32LE(p); relocs.push({ seg: r & 0x40000000 ? 'd' : 'c', at: r & 0x3fffffff, target: r >>> 31 ? 'd' : 'c' }); }
  return { code: code, data: data, bss: h[3], entry: h[4], relocs: relocs, syms: [] };
}
// For small programs: starting the translator and clearing 256 MB would take longer than the work
var SMALL = { ram: 32 << 20, interp: true };
module.exports = { compare: compare, sources: sources, image: readImage, SMALL: SMALL, tlw: tlw, mine: mine, theirs: theirs, differ: differ, compiler: compiler, ROOT: C.ROOT, TMP: TMP };
