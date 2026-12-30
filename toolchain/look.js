'use strict';
// What a debugger wants to know about a program: names, types and places of its variables, and which instruction
// belongs to which line. Only made for `tlw build --look`; it stands behind everything else in the program file, the last
// word of the header says how long it is. lib/look.tlw reads it, tlw/look.tlw writes the same bytes.
//
// All numbers are varints (7 bits a byte, the lowest first; those that can be negative with the sign in bit 0), a text is its
// length and its bytes. LOOK, version 1, and then:
//   the folder in which the user's files are, if it isn't the one with the libraries (only on the machine itself)
//   files:     how many, each: name, 1 if it is the user's own (0: a library, translated as always)
//   types:     how many, each: letter, name, size, and what it is made of; see `made`
//   functions: how many, in the order of the code, each: name, file, line, last line, offset / 16 after the one before, size / 4, bytes
//              of its frame, where the return address is kept in that + 1 (0: in ra), offset / 4 of the first instruction for which that is true, own,
//              if own: the type of the result, how many variables, each: name, type, 1 = the place holds its address, offset from sp, the variable
//                      declared before it that can be seen there, too (from 1; 0 none)
//              how many rows (none for assembler), each: offset / 4 after the row before, then the lines between them * 4 + 2 (another file: its number follows) + 1
//                      (a statement begins with this instruction, a `hint` to be replaced: the newest variable seen there follows)
//   globals:   how many, each: name, file, type, offset in the data
var LETTER = { int: 'i', 'enum': 'e', bool: 'b', float: 'f', 'void': 'v', 'null': 'n', ptr: 'p', slice: 's', array: 'a', fn: 'c', struct: 't' };

function Out() { this.b = []; }
Out.prototype.num = function (v) { v >>>= 0; while (v > 127) { this.b.push(v & 127 | 128); v >>>= 7; } this.b.push(v); };
Out.prototype.sign = function (v) { this.num(v << 1 ^ v >> 31); };
Out.prototype.text = function (s) { var t = Buffer.from(s, 'utf8'); this.num(t.length); for (var i = 0; i < t.length; i++) this.b.push(t[i]); };

// parts: [{sym, f, o}] functions in the order of the code; o: what the assembler made of f, its place included
function pack(prog, parts, dataOrder, addr) {
  var out = new Out(), body = new Out(), types = [], numbers = new Map(), files = new Map();
  function type(t) { // its number; new ones are described later
    if (!numbers.has(t)) { numbers.set(t, types.length); types.push(t); prog.size(t); }
    return numbers.get(t);
  }
  prog.files.forEach(function (f, i) { files.set(f, i); });
  var globals = dataOrder.map(function (s) { return prog.data.get(s).decl ? { d: prog.data.get(s).decl, off: addr.get(s).off } : null; }).filter(function (g) { return g && g.d.k === 'global' && !prog.isLib(g.d.file); });
  body.num(parts.length);
  var last = 0;
  parts.forEach(function (p) {
    var f = p.f, o = p.o, items = f.asm || o.items, file = files.get(f.file), line = f.line, at = 0, rows = [], ready = 0;
    body.text(p.sym); body.num(file); body.num(f.line); body.num(f.end); body.num((o.base - last) >> 4); last = o.base; body.num(o.size >> 2);
    if (!f.asm) for (ready = f.ready; items[ready].op === undefined;) ready++;
    body.num(f.frame | 0); body.num(f.asm ? 0 : f.raOff + 1); body.num(f.asm ? 0 : items[ready].pos >> 2); body.num(f.look && !f.asm ? 1 : 0);
    if (f.look && !f.asm) {
      body.num(type(f.ret)); body.num(f.vars.length);
      f.vars.forEach(function (v) { body.text(v.name); body.num(type(v.t)); body.num(v.ref ? 1 : 0); body.num(f.slotOff[v.slot]); body.num(v.up); });
    }
    items.forEach(function (it) {
      if (it.op === undefined || !it.line || f.asm) return;
      var to = files.get(it.file || f.file), stmt = it.op === 'hint' && it.imm === 8;
      if (!stmt && it.line === line && to === file && rows.length) return;
      rows.push([(it.pos - at) >> 2, it.line - line, to === file ? -1 : to, stmt ? it.vis : -1]); at = it.pos; line = it.line; file = to;
    });
    body.num(rows.length);
    rows.forEach(function (r) { body.num(r[0]); body.num((r[1] << 1 ^ r[1] >> 31) << 2 | (r[2] >= 0 ? 2 : 0) | (r[3] >= 0 ? 1 : 0)); if (r[2] >= 0) body.num(r[2]); if (r[3] >= 0) body.num(r[3]); });
  });
  body.num(globals.length);
  globals.forEach(function (g) { body.text(g.d.name); body.num(files.get(g.d.file)); body.num(type(prog.globalType(g.d))); body.num(g.off); });
  Buffer.from('LOOK').forEach(function (c) { out.b.push(c); }); out.num(1); out.text('');
  out.num(prog.files.length); prog.files.forEach(function (f) { out.text(f); out.num(prog.isLib(f) ? 0 : 1); });
  var kinds = new Out();
  for (var i = 0; i < types.length; i++) made(types[i]);        // the list grows meanwhile
  function made(t) {
    kinds.b.push(LETTER[t.k].charCodeAt(0)); if (t.k === 'int' && !t.signed) kinds.b[kinds.b.length - 1] = 117;      // u
    kinds.text(t.name); kinds.num(t.size);
    if (t.k === 'ptr') kinds.num(type(t.to)); else if (t.k === 'slice') kinds.num(type(t.of));
    else if (t.k === 'array') { kinds.num(type(t.of)); kinds.num(t.n); }
    else if (t.k === 'enum') { kinds.num(t.vals.size); t.vals.forEach(function (v, n) { kinds.text(n); kinds.sign(v); }); }
    else if (t.k === 'struct') { var fs = prog.fields(t); kinds.num(fs.size); fs.forEach(function (f, n) { kinds.text(n); kinds.num(type(f.t)); kinds.num(f.off); }); }
  }
  out.num(types.length);
  return Uint8Array.from(out.b.concat(kinds.b, body.b));
}
// The same bytes read back, for the tests.
function unpack(b) {
  var p = 0, u = { files: [], types: [], functions: [], globals: [] };
  function num() { var v = 0, s = 0, c; do { c = b[p++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v >>> 0; }
  function sign() { var v = num(); return v >>> 1 ^ -(v & 1); }
  function text() { var n = num(); p += n; return Buffer.from(b.subarray(p - n, p)).toString('utf8'); }
  function many(f) { var out = []; for (var n = num(); n > 0; n--) out.push(f(out)); return out; }
  if (Buffer.from(b.subarray(0, 4)).toString() !== 'LOOK') throw new Error('no data for a debugger');
  p = 4; u.version = num(); u.folder = text(); u.files = many(function () { return { name: text(), own: num() }; });
  u.types = many(function () {
    var t = { k: String.fromCharCode(b[p++]), name: text(), size: num() };
    if (t.k === 'p' || t.k === 's' || t.k === 'a') t.to = num();
    if (t.k === 'a') t.n = num(); else if (t.k === 'e') t.vals = many(function () { return [text(), sign()]; }); else if (t.k === 't') t.fields = many(function () { return { name: text(), t: num(), off: num() }; });
    return t;
  });
  var base = 0;
  u.functions = many(function () {
    var f = { name: text(), file: num(), line: num(), end: num(), off: base += num() * 16, size: num() * 4, frame: num(), ra: num() - 1, ready: num() * 4, own: num(), vars: [], rows: [] }, at = 0, line = f.line, file = f.file;
    if (f.own) { f.ret = num(); f.vars = many(function () { return { name: text(), t: num(), ref: num(), off: num(), up: num() }; }); }
    f.rows = many(function () { at += num() * 4; var w = num(), z = w >>> 2; line += z >>> 1 ^ -(z & 1); if (w & 2) file = num(); return { at: at, line: line, file: file, vis: w & 1 ? num() : -1 }; });
    return f;
  });
  u.globals = many(function () { return { name: text(), file: num(), t: num(), off: num() }; });
  u.rest = b.length - p;
  return u;
}
module.exports = { pack: pack, unpack: unpack };
