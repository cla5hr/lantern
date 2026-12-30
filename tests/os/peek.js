'use strict';
// Reads the variables of a program that runs in a test's machine, by their names. The program has to be made for that:
//   files['apps/editor.lx'] = peek.made('apps/editor.tlw');  var p = peek.at(h, 'apps/editor.lx');  p('_it.says')  p('_it.rows', 2)
// Numbers and texts come as they are, structs as objects, Vecs and slices as arrays; the second argument says how deep.
var C = require('../../toolchain/compile.js'), K = require('../../toolchain/look.js'), done = {};
function made(src) { return (done[src] || (done[src] = Buffer.from(C.toFile(C.compile(src, { look: true, cache: true }))))); }
function at(h, name, src) {
  var file = made(src || name.replace('.lx', '.tlw')), n = file.readInt32LE(28), u = K.unpack(file.subarray(file.length - n)), B = 0x10000;
  var base = 0, console_ = h.console;                   // the newest one that starts from now on
  h.console = function (l) { if (l.indexOf('start ') === 0 && l.indexOf('/sys/' + name + ' ') > 0) base = parseInt(/data ([0-9a-f]+)/.exec(l)[1], 16); return console_.call(this, l); };
  return function (path, deep) {
    var b = h.m.cpu.U8, data = base;
    if (!base) throw new Error(name + ' was not started');
    function word(a) { a -= B; return a >= 0 && a + 4 <= b.length ? b[a] | b[a + 1] << 8 | b[a + 2] << 16 | b[a + 3] << 24 : 0; }
    function value(t, a, d) {
      var k = t.k, i, r, e, o = {};
      if (k === 'b') return b[a - B] !== 0;
      if (k === 'i' || k === 'u' || k === 'e') return t.size === 1 ? b[a - B] : t.size === 2 ? b[a - B] | b[a - B + 1] << 8 : word(a);
      if (k === 'f') { var v = new DataView(b.buffer, b.byteOffset + a - B, 8); return t.size === 4 ? v.getFloat32(0, true) : v.getFloat64(0, true); }
      if (t.name === 'str' || t.name === 'StrBuf') return Buffer.from(b.subarray(word(a) - B, word(a) - B + word(a + 4))).toString();
      if (k === 'p') return word(a) && d > 0 && u.types[t.to].k === 't' ? value(u.types[t.to], word(a), d - 1) : word(a);
      if (k === 's' || /^Vec</.test(t.name)) { e = u.types[k === 's' ? t.to : u.types[t.fields[0].t].to]; r = []; if (d > 0) for (i = 0; i < Math.min(word(a + 4), 500); i++) r.push(value(e, word(a) + i * e.size, d - 1)); return d > 0 ? r : word(a + 4); }
      if (k === 'a') { r = []; for (i = 0; i < t.n && d > 0; i++) r.push(value(u.types[t.to], a + i * u.types[t.to].size, d - 1)); return r; }
      if (k === 't') { if (d > 0) t.fields.forEach(function (f) { o[f.name] = value(u.types[f.t], a + f.off, d - 1); }); return o; }
      return word(a);
    }
    var parts = path.split('.'), g = u.globals.filter(function (x) { return x.name === parts[0]; })[0], t = u.types[g.t], a = data + g.off;
    parts.slice(1).forEach(function (p) { if (t.k === 'p') { a = word(a); t = u.types[t.to]; } var f = t.fields.filter(function (x) { return x.name === p; })[0]; a += f.off; t = u.types[f.t]; });
    return value(t, a, deep === undefined ? 1 : deep);
  };
}
module.exports = { made: made, at: at };
