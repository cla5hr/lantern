'use strict';
// Machines for the system tests: the real kernel with test programs on its system disk.
//   var h = host.machine({ 'apps/desktop.lx': 'tests/os/kernel_main.tlw' }, {files: {'share/x.txt': 'text'}, user: store, ...})
// The program in the desktop's place is the first (and only) one the kernel starts.
// Other options go to host/headless.js.
var fs = require('fs'), path = require('path'), C = require('../../toolchain/compile.js'), H = require('../../host/headless.js'), Symbols = require('../../host/trace.js').Symbols;
var extra = {}, over = process.env.LANTERN_OVERLAY;   // a directory whose sources go before the project's own
if (over) (function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else if (/\.tlw$/.test(e.name)) extra[pre + e.name] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n'); }); })(over, '');
var done = {};
function compile(src, entry) { return done[src] || (done[src] = C.compile(src, { entry: entry, extra: extra, cache: true })); }
// The archive format of tools/build.js, from {path: Buffer}.
function archive(files) {
  var ents = [], index = {}, names = [], nameLen = 0;
  function add(p, kind, data) {
    var cut = p.lastIndexOf('/'), parent = cut < 0 ? -1 : dir(p.slice(0, cut)), nm = Buffer.from(p.slice(cut + 1));
    index[p] = ents.length; ents.push([parent, nameLen, nm.length, kind, data]); names.push(nm); nameLen += nm.length; return ents.length - 1;
  }
  function dir(p) { return index[p] !== undefined ? index[p] : add(p, 2, null); }
  Object.keys(files).sort().forEach(function (p) { add(p, 1, files[p]); });
  var at = (16 + ents.length * 32 + nameLen + 511) & -512, head = Buffer.alloc(at), parts = [head];
  [0x5359534C, ents.length, nameLen, at].forEach(function (v, i) { head.writeUInt32LE(v, i * 4); });
  ents.forEach(function (e, i) {
    [e[0], e[1], e[2], e[3], e[4] ? at : 0, e[4] ? e[4].length : 0, 1700000000, 0].forEach(function (v, k) { head.writeInt32LE(v, 16 + i * 32 + k * 4); });
    if (e[4]) { var pad = -e[4].length & 511; parts.push(e[4], Buffer.alloc(pad)); at += e[4].length + pad; }
  });
  Buffer.concat(names).copy(head, 16 + ents.length * 32);
  return Buffer.concat(parts);
}
function image(programs, more, syms) { // {kernel, system} as tools/build.js makes them
  var k = compile('os/kernel.tlw', 'k_start'), r = C.relocate(k, 0x11000, 0x810000), files = {}, p; if (syms) syms.kernel = k;
  for (p in programs) { files[p] = Buffer.from(C.toFile(compile(programs[p]))); if (syms) syms[p.replace(/[\/.]/g, '_')] = compile(programs[p]); }
  for (p in more) files[p] = Buffer.from(more[p]);
  return { kernel: { bin: Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]), codeBytes: r.code.byteLength, bss: k.bss, entry: k.entry }, system: archive(files) };
}
function machine(programs, opts) {
  opts = opts || {};
  var syms = {}, h = new H.Headless(image(programs, opts.files, syms), opts);
  h.sym = function (name, base) { return syms[name] ? new Symbols(syms[name], base) : null; };
  return h;
}
// Counts "ok NAME" and "FAIL NAME ..." lines; prints everything else that looks like trouble.
function tally(h, expect) {
  var ok = 0, bad = 0;
  h.output.forEach(function (l) { if (/^ok /.test(l)) ok++; else if (/^FAIL/.test(l)) { bad++; console.log(l); } });
  if (h.halted || bad) console.log(h.output.slice(-60).join('\n'));
  if (h.halted) bad++;
  if (expect && ok + bad !== expect) { bad++; console.log('expected ' + expect + ' checks, saw ' + (ok + bad)); }
  return [ok, bad];
}
module.exports = { machine: machine, image: image, Store: H.Store, tally: tally, compile: compile };
