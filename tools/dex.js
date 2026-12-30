'use strict';
// A small assembler for Android's virtual machine: text like phone/app.smali -> the bytes of a classes.dex (version 035, which every Android reads).
//   dex.assemble(text) -> Buffer
// It knows only what that file needs. What is not a mistake of spelling is found by tests/host/apk.test.js, which reads the result again
// with a table and rules of its own, as Android would.
var crypto = require('crypto');
// name: [number, format]. The formats are those of Android's own description: 12x is two code units long, has one unit… and so on;
// c:   a string, type, field or method follows.
var OPS = {
  'nop': [0x00, '10x'], 'move': [0x01, '12x'], 'move-object': [0x07, '12x'], 'move-result': [0x0a, '11x'], 'move-result-wide': [0x0b, '11x'], 'move-result-object': [0x0c, '11x'], 'move-exception': [0x0d, '11x'],
  'return-void': [0x0e, '10x'], 'return': [0x0f, '11x'], 'return-object': [0x11, '11x'], 'const/4': [0x12, '11n'], 'const/16': [0x13, '21s'], 'const': [0x14, '31i'], 'const/high16': [0x15, '21h'], 'const-wide/16': [0x16, '21s'], 'const-wide/32': [0x17, '31i'],
  'const-string': [0x1a, '21c', 'string'], 'check-cast': [0x1f, '21c', 'type'], 'instance-of': [0x20, '22c', 'type'], 'array-length': [0x21, '12x'], 'new-instance': [0x22, '21c', 'type'], 'new-array': [0x23, '22c', 'type'], 'throw': [0x27, '11x'], 'goto': [0x28, '10t'], 'goto/16': [0x29, '20t'],
  'cmp-long': [0x31, '23x'], 'if-eq': [0x32, '22t'], 'if-ne': [0x33, '22t'], 'if-lt': [0x34, '22t'], 'if-ge': [0x35, '22t'], 'if-gt': [0x36, '22t'], 'if-le': [0x37, '22t'],
  'if-eqz': [0x38, '21t'], 'if-nez': [0x39, '21t'], 'if-ltz': [0x3a, '21t'], 'if-gez': [0x3b, '21t'], 'if-gtz': [0x3c, '21t'], 'if-lez': [0x3d, '21t'],
  'aget': [0x44, '23x'], 'aget-wide': [0x45, '23x'], 'aget-object': [0x46, '23x'], 'aget-byte': [0x48, '23x'], 'aput': [0x4b, '23x'], 'aput-wide': [0x4c, '23x'], 'aput-object': [0x4d, '23x'], 'aput-byte': [0x4f, '23x'],
  'iget': [0x52, '22c', 'field'], 'iget-wide': [0x53, '22c', 'field'], 'iget-object': [0x54, '22c', 'field'], 'iget-boolean': [0x55, '22c', 'field'], 'iput': [0x59, '22c', 'field'], 'iput-wide': [0x5a, '22c', 'field'], 'iput-object': [0x5b, '22c', 'field'], 'iput-boolean': [0x5c, '22c', 'field'],
  'sget': [0x60, '21c', 'field'], 'sget-object': [0x62, '21c', 'field'],
  'invoke-virtual': [0x6e, '35c', 'method'], 'invoke-super': [0x6f, '35c', 'method'], 'invoke-direct': [0x70, '35c', 'method'], 'invoke-static': [0x71, '35c', 'method'], 'invoke-interface': [0x72, '35c', 'method'], 'invoke-direct/range': [0x76, '3rc', 'method'],
  'add-int': [0x90, '23x'], 'sub-int': [0x91, '23x'], 'rem-int': [0x94, '23x'], 'ushr-int': [0x9a, '23x'], 'add-long': [0x9b, '23x'], 'sub-long': [0x9c, '23x'], 'add-int/2addr': [0xb0, '12x'], 'sub-int/2addr': [0xb1, '12x'], 'and-int/2addr': [0xb5, '12x'], 'or-int/2addr': [0xb6, '12x'],
  'and-int/lit16': [0xd5, '22s'], 'add-int/lit8': [0xd8, '22b'], 'rsub-int/lit8': [0xd9, '22b'], 'mul-int/lit8': [0xda, '22b'], 'and-int/lit8': [0xdd, '22b'], 'shl-int/lit8': [0xe0, '22b'], 'ushr-int/lit8': [0xe2, '22b']
};
var FLAGS = { 'public': 1, 'private': 2, 'protected': 4, 'static': 8, 'final': 16, 'volatile': 64, 'constructor': 0x10000 };
function fail(n, what) { throw new Error('line ' + n + ': ' + what); }
function pieces(s) { var out = [], re = /\[*(?:[VZBSCIJFD]|L[^;]+;)/g, m, end = 0; while ((m = re.exec(s))) { if (m.index !== end) return null; out.push(m[0]); end = re.lastIndex; } return end === s.length ? out : null; }
function method(s, n) { var m = /^(\[*L[^;]+;)->([\w<>$]+)\(([^)]*)\)(\S+)$/.exec(s), a = m && pieces(m[3]), r = m && pieces(m[4]); if (!a || !r || r.length !== 1) fail(n, 'not a method: ' + s); return { of: m[1], name: m[2], args: a, ret: r[0] }; }
function field(s, n) { var m = /^(L[^;]+;)->([\w$]+):(\S+)$/.exec(s), t = m && pieces(m[3]); if (!t || t.length !== 1) fail(n, 'not a field: ' + s); return { of: m[1], name: m[2], type: m[3] }; }
function number(s, n) { if (!/^-?(0x[0-9a-f]+|\d+)$/i.test(s)) fail(n, 'not a number: ' + s); return s.charAt(0) === '-' ? -Number(s.slice(1)) : Number(s); }
function protoOf(m) { return m.ret + '(' + m.args.join('') + ')'; }
function words(args) { return args.reduce(function (n, t) { return n + (t === 'J' || t === 'D' ? 2 : 1); }, 0); }

// ---- reading ---------------------------------------------------------------------------------------------------------------
function parse(text) {
  var classes = [], c = null, m = null;
  function flags(l, n) { return l.reduce(function (a, w) { if (!FLAGS[w]) fail(n, 'not a flag: ' + w); return a | FLAGS[w]; }, 0); }
  text.split(/\r?\n/).forEach(function (line, i) {
    var n = i + 1, s = '', q = false, k, w, a, str;
    for (k = 0; k < line.length; k++) { if (line[k] === '\\' && q) { s += line[k] + line[++k]; continue; } if (line[k] === '"') q = !q; if (line[k] === '#' && !q) break; s += line[k]; }      // a comment
    s = s.trim(); if (!s) return;
    w = s.split(/\s+/);
    if (w[0] === '.class') { c = { name: w[w.length - 1], flags: flags(w.slice(1, -1), n), sup: null, faces: [], fields: [], methods: [], line: n }; classes.push(c); return; }
    if (!c) fail(n, 'no class yet');
    if (w[0] === '.super') { c.sup = w[1]; return; }
    if (w[0] === '.implements') { c.faces.push(w[1]); return; }
    if (w[0] === '.field') { a = w[w.length - 1].split(':'); c.fields.push({ of: c.name, name: a[0], type: a[1], flags: flags(w.slice(1, -1), n) }); return; }
    if (w[0] === '.method') { m = method(c.name + '->' + w[w.length - 1], n); m.flags = flags(w.slice(1, -1), n); m.locals = 0; m.code = []; m.labels = {}; m.tries = []; m.line = n; c.methods.push(m); return; }
    if (w[0] === '.end') { m = null; return; }
    if (!m) fail(n, 'outside of a method: ' + s);
    if (w[0] === '.locals') { m.locals = number(w[1], n); return; }
    if (w[0] === '.catch') { a = /^\.catch (\S+) \{(:\w+) \.\. (:\w+)\} (:\w+)$/.exec(s); if (!a) fail(n, 'not a .catch'); m.tries.push({ type: a[1], from: a[2], to: a[3], go: a[4], line: n }); return; }
    if (s.charAt(0) === ':') { if (m.labels[s] !== undefined) fail(n, 'label twice: ' + s); m.labels[s] = m.code.length; return; }
    if (!OPS[w[0]]) fail(n, 'unknown: ' + w[0]);
    a = s.slice(w[0].length).trim(); str = /"/.test(a) ? a.indexOf('"') : -1;
    var parts = str >= 0 ? a.slice(0, str).split(',').map(function (x) { return x.trim(); }).filter(Boolean).concat([JSON.parse(a.slice(str))]) : null, regs = /^\{([^}]*)\}\s*,\s*(.*)$/.exec(a);
    if (!parts) parts = regs ? [regs[1], regs[2]] : a ? a.split(',').map(function (x) { return x.trim(); }) : [];
    m.code.push({ op: w[0], a: parts, line: n });
  });
  return classes;
}

// ---- writing ---------------------------------------------------------------------------------------------------------------
function uleb(v) { var b = []; do { b.push(v & 127 | (v > 127 ? 128 : 0)); v >>>= 7; } while (v); return b; }
function sleb(v) { var b = [], x; for (; ;) { x = v & 127; v >>= 7; if (v === 0 && !(x & 64) || v === -1 && x & 64) { b.push(x); return b; } b.push(x | 128); } }
function mutf(s) { var b = [], i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c && c < 128) b.push(c); else if (c < 0x800) b.push(0xc0 | c >> 6, 0x80 | c & 63); else b.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63); } return b; }      // letters of 16 bits each, 0 in two bytes
function assemble(text) {
  var classes = parse(text), strings = {}, types = {}, protos = {}, fields = {}, methods = {}, by = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };      // JavaScript compares letters of 16 bits, as the format wants it
  function str(s) { strings[s] = 0; return s; }
  function type(t) { str(t); types[t] = 0; return t; }
  function short(t) { return t.length > 1 ? 'L' : t; }
  function addMethod(m) { var p = protoOf(m); type(m.of); str(m.name); type(m.ret); m.args.forEach(type); m.shorty = str(short(m.ret) + m.args.map(short).join('')); protos[p] = m; methods[m.of + '->' + m.name + ' ' + p] = m; }
  function addField(f) { type(f.of); str(f.name); type(f.type); fields[f.of + '->' + f.name + ':' + f.type] = f; }
  classes.forEach(function (c) {
    type(c.name); type(c.sup); c.faces.forEach(type); c.fields.forEach(addField); c.methods.forEach(addMethod);
    c.methods.forEach(function (m) {
      m.code.forEach(function (q) {
        var kind = OPS[q.op][2], last = q.a[q.a.length - 1];
        if (kind === 'string') q.ref = str(last); else if (kind === 'type') q.ref = type(last);
        else if (kind === 'field') { q.ref = field(last, q.line); addField(q.ref); } else if (kind === 'method') { q.ref = method(last, q.line); addMethod(q.ref); }
      });
      m.tries.forEach(function (t) { type(t.type); });
    });
  });
  // The tables, each in the order that the format prescribes.
  var S = Object.keys(strings).sort(by); S.forEach(function (s, i) { strings[s] = i; });
  var T = Object.keys(types).sort(function (a, b) { return strings[a] - strings[b]; }); T.forEach(function (t, i) { types[t] = i; });
  function list(a, b) { for (var i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return types[a[i]] - types[b[i]]; return a.length - b.length; }
  var P = Object.keys(protos).sort(function (a, b) { a = protos[a]; b = protos[b]; return types[a.ret] - types[b.ret] || list(a.args, b.args); }); P.forEach(function (p, i) { protos[p] = { m: protos[p], i: i }; });
  var F = Object.keys(fields).sort(function (a, b) { a = fields[a]; b = fields[b]; return types[a.of] - types[b.of] || strings[a.name] - strings[b.name] || types[a.type] - types[b.type]; }); F = F.map(function (f, i) { var v = fields[f]; fields[f] = i; return v; });
  var M = Object.keys(methods).sort(function (a, b) { a = methods[a]; b = methods[b]; return types[a.of] - types[b.of] || strings[a.name] - strings[b.name] || protos[protoOf(a)].i - protos[protoOf(b)].i; }); M = M.map(function (m, i) { var v = methods[m]; methods[m] = i; return v; });
  function indexOf(q) { var k = OPS[q.op][2], r = q.ref; return k === 'string' ? strings[r] : k === 'type' ? types[r] : k === 'field' ? fields[r.of + '->' + r.name + ':' + r.type] : methods[r.of + '->' + r.name + ' ' + protoOf(r)]; }

  function code(m) { // the code_item of one method
    var ins = words(m.args) + (m.flags & 8 ? 0 : 1), regs = m.locals + ins, outs = 0, at = 0, u = [], tries = [], lists = [], out, b, w;
    var SIZE = { '10x': 1, '12x': 1, '11x': 1, '11n': 1, '10t': 1, '20t': 2, '21s': 2, '21h': 2, '21c': 2, '21t': 2, '22t': 2, '22c': 2, '22b': 2, '22s': 2, '23x': 2, '31i': 3, '35c': 3, '3rc': 3 };
    m.code.forEach(function (q) { q.at = at; at += SIZE[OPS[q.op][1]]; });
    function spot(l, n) { if (m.labels[l] === undefined) fail(n, 'no label ' + l); return m.labels[l] < m.code.length ? m.code[m.labels[l]].at : at; }
    m.code.forEach(function (q) {
      var o = OPS[q.op], f = o[1], a = q.a, n = q.line, r, v;
      function reg(s, most) { var x = /^([vp])(\d+)$/.exec(s), k = x && +x[2] + (x[1] === 'p' ? m.locals : 0); if (!x || k >= regs || k > most) fail(n, 'register: ' + s); return k; }
      function within(v, lo, hi) { if (v < lo || v > hi) fail(n, 'number too large: ' + v); return v; }
      function jump(l, lo, hi) { var d = spot(l, n) - q.at; if (d === 0) fail(n, 'a jump to itself'); return within(d, lo, hi); }
      function want(k) { if (a.length !== k) fail(n, k + ' operands expected'); }
      if (f === '10x') { want(0); u.push(o[0]); }
      else if (f === '12x') { want(2); u.push(o[0] | reg(a[0], 15) << 8 | reg(a[1], 15) << 12); }
      else if (f === '11x') { want(1); u.push(o[0] | reg(a[0], 255) << 8); }
      else if (f === '11n') { want(2); u.push(o[0] | reg(a[0], 15) << 8 | (within(number(a[1], n), -8, 7) & 15) << 12); }
      else if (f === '10t') { want(1); u.push(o[0] | (jump(a[0], -128, 127) & 255) << 8); }
      else if (f === '20t') { want(1); u.push(o[0], jump(a[0], -32768, 32767) & 0xffff); }
      else if (f === '21s') { want(2); u.push(o[0] | reg(a[0], 255) << 8, within(number(a[1], n), -32768, 32767) & 0xffff); }
      else if (f === '21h') { want(2); v = number(a[1], n); if (v & 0xffff) fail(n, 'the lower half is not 0'); u.push(o[0] | reg(a[0], 255) << 8, v >>> 16); }
      else if (f === '31i') { want(2); v = number(a[1], n); within(v, -2147483648, 4294967295); u.push(o[0] | reg(a[0], 255) << 8, v & 0xffff, v >>> 16 & 0xffff); }
      else if (f === '21t') { want(2); u.push(o[0] | reg(a[0], 255) << 8, jump(a[1], -32768, 32767) & 0xffff); }
      else if (f === '22t') { want(3); u.push(o[0] | reg(a[0], 15) << 8 | reg(a[1], 15) << 12, jump(a[2], -32768, 32767) & 0xffff); }
      else if (f === '21c') { want(2); u.push(o[0] | reg(a[0], 255) << 8, indexOf(q)); }
      else if (f === '22c') { want(3); u.push(o[0] | reg(a[0], 15) << 8 | reg(a[1], 15) << 12, indexOf(q)); }
      else if (f === '22b') { want(3); u.push(o[0] | reg(a[0], 255) << 8, reg(a[1], 255) | (within(number(a[2], n), -128, 127) & 255) << 8); }
      else if (f === '22s') { want(3); u.push(o[0] | reg(a[0], 15) << 8 | reg(a[1], 15) << 12, within(number(a[2], n), -32768, 32767) & 0xffff); }
      else if (f === '23x') { want(3); u.push(o[0] | reg(a[0], 255) << 8, reg(a[1], 255) | reg(a[2], 255) << 8); }
      else { // calls: the registers of what is handed over
        v = words(q.ref.args) + (q.op === 'invoke-static' ? 0 : 1); outs = Math.max(outs, v);
        if (f === '3rc') { r = /^(\w+) \.\. (\w+)$/.exec(a[0]); if (!r) fail(n, 'a range is written {v0 .. v5}'); if (reg(r[2], 65535) - reg(r[1], 65535) + 1 !== v) fail(n, v + ' registers expected'); u.push(o[0] | v << 8, indexOf(q), reg(r[1], 65535)); }
        else { r = a[0].trim() ? a[0].split(',').map(function (x) { return reg(x.trim(), 15); }) : []; if (r.length !== v || v > 5) fail(n, v + ' registers expected'); u.push(o[0] | v << 12 | (r[4] || 0) << 8, indexOf(q), (r[0] || 0) | (r[1] || 0) << 4 | (r[2] || 0) << 8 | (r[3] || 0) << 12); }
      }
    });
    if (u.length !== at) throw new Error('sizes: ' + m.name);
    lists = uleb(m.tries.length);
    m.tries.map(function (t) { return { from: spot(t.from, t.line), to: spot(t.to, t.line), type: t.type, go: spot(t.go, t.line), line: t.line }; }).sort(function (a, b) { return a.from - b.from; }).forEach(function (t, i, l) {
      if (t.to <= t.from || i && l[i - 1].to > t.from) fail(t.line, 'empty or overlapping .catch');
      tries.push([t.from, t.to - t.from, lists.length]); lists = lists.concat(sleb(1), uleb(types[t.type]), uleb(t.go));
    });
    out = Buffer.alloc(16 + u.length * 2 + (tries.length ? (u.length & 1) * 2 + tries.length * 8 : 0));
    [regs, ins, outs, tries.length].forEach(function (v, i) { out.writeUInt16LE(v, i * 2); }); out.writeUInt32LE(0, 8); out.writeUInt32LE(u.length, 12);
    for (b = 0; b < u.length; b++) out.writeUInt16LE(u[b] & 0xffff, 16 + b * 2);
    w = 16 + u.length * 2 + (u.length & 1) * 2;
    tries.forEach(function (t, i) { out.writeUInt32LE(t[0], w + i * 8); out.writeUInt16LE(t[1], w + i * 8 + 4); out.writeUInt16LE(t[2], w + i * 8 + 6); });
    return tries.length ? Buffer.concat([out, Buffer.from(lists)]) : out;
  }

  // The file: a header, the tables, then the data; a map at the end tells where each kind begins.
  var idsAt = [0x70], sizes = [S.length * 4, T.length * 4, P.length * 12, F.length * 8, M.length * 8, classes.length * 32], i, data = [], pos, map = [], lists = {}, codes = [], stringAt = [], classAt = [], head, k;
  for (i = 0; i < 6; i++) idsAt.push(idsAt[i] + sizes[i]);
  pos = idsAt[6];
  function put(b, align) { var pad = align ? -pos & align - 1 : 0, at = pos + pad; if (pad) data.push(Buffer.alloc(pad)); data.push(Buffer.from(b)); pos = at + b.length; return at; }
  function section(kind, n, f) { if (!n) return; var first = f(0), j; for (j = 1; j < n; j++) f(j); map.push([kind, n, first]); }
  classes.forEach(function (c) { c.methods.forEach(function (m) { codes.push(m); }); });
  section(0x2001, codes.length, function (i) { return codes[i].codeAt = put(code(codes[i]), 4); });
  var L = []; P.forEach(function (p) { var a = protos[p].m.args; if (a.length && lists[a.join()] === undefined) { lists[a.join()] = 0; L.push(a); } }); classes.forEach(function (c) { if (c.faces.length && lists[c.faces.join()] === undefined) { lists[c.faces.join()] = 0; L.push(c.faces); } });
  section(0x1001, L.length, function (i) { var b = Buffer.alloc(4 + L[i].length * 2); b.writeUInt32LE(L[i].length, 0); L[i].forEach(function (t, j) { b.writeUInt16LE(types[t], 4 + j * 2); }); return lists[L[i].join()] = put(b, 4); });
  section(0x2002, S.length, function (i) { return stringAt[i] = put(uleb(S[i].length).concat(mutf(S[i]), [0])); });
  section(0x2000, classes.length, function (i) {
    var c = classes[i], out = [], inst = c.fields.slice(), direct, virt;
    function order(l, f) { return l.map(function (x) { return [f(x), x]; }).sort(function (a, b) { return a[0] - b[0]; }); }
    function run(l, f) { var was = 0; l.forEach(function (x) { out = out.concat(uleb(x[0] - was), f(x[1])); was = x[0]; }); }
    function mi(m) { return methods[m.of + '->' + m.name + ' ' + protoOf(m)]; }
    c.fields.forEach(function (f) { if (f.flags & 8) fail(c.line, 'static fields are not known here'); });
    direct = c.methods.filter(function (m) { return m.flags & 0x1000a; }); virt = c.methods.filter(function (m) { return !(m.flags & 0x1000a); });
    out = out.concat(uleb(0), uleb(inst.length), uleb(direct.length), uleb(virt.length));
    run(order(inst, function (f) { return fields[f.of + '->' + f.name + ':' + f.type]; }), function (f) { return uleb(f.flags); });
    [direct, virt].forEach(function (l) { run(order(l, mi), function (m) { return uleb(m.flags).concat(uleb(m.codeAt)); }); });
    return classAt[i] = put(out);
  });
  var mapAt = pos + (-pos & 3), ids = [[0, 1, 0]]; [S, T, P, F, M, classes].forEach(function (l, i) { if (l.length) ids.push([i + 1, l.length, idsAt[i]]); });
  map = ids.concat(map, [[0x1000, 1, mapAt]]); k = Buffer.alloc(4 + map.length * 12); k.writeUInt32LE(map.length, 0);
  map.forEach(function (e, i) { k.writeUInt16LE(e[0], 4 + i * 12); k.writeUInt32LE(e[1], 8 + i * 12); k.writeUInt32LE(e[2], 12 + i * 12); });
  put(k, 4);
  head = Buffer.alloc(idsAt[6]); head.write('dex\n035\0', 0, 'latin1');
  [pos, 0x70, 0x12345678, 0, 0, mapAt, S.length, idsAt[0], T.length, idsAt[1], P.length, idsAt[2], F.length, F.length ? idsAt[3] : 0, M.length, idsAt[4], classes.length, idsAt[5], pos - idsAt[6], idsAt[6]].forEach(function (v, i) { head.writeUInt32LE(v, 32 + i * 4); });
  S.forEach(function (s, i) { head.writeUInt32LE(stringAt[i], idsAt[0] + i * 4); });
  T.forEach(function (t, i) { head.writeUInt32LE(strings[t], idsAt[1] + i * 4); });
  P.forEach(function (p, i) { var m = protos[p].m; head.writeUInt32LE(strings[m.shorty], idsAt[2] + i * 12); head.writeUInt32LE(types[m.ret], idsAt[2] + i * 12 + 4); head.writeUInt32LE(m.args.length ? lists[m.args.join()] : 0, idsAt[2] + i * 12 + 8); });
  F.forEach(function (f, i) { head.writeUInt16LE(types[f.of], idsAt[3] + i * 8); head.writeUInt16LE(types[f.type], idsAt[3] + i * 8 + 2); head.writeUInt32LE(strings[f.name], idsAt[3] + i * 8 + 4); });
  M.forEach(function (m, i) { head.writeUInt16LE(types[m.of], idsAt[4] + i * 8); head.writeUInt16LE(protos[protoOf(m)].i, idsAt[4] + i * 8 + 2); head.writeUInt32LE(strings[m.name], idsAt[4] + i * 8 + 4); });
  classes.forEach(function (c, i) { [types[c.name], c.flags, types[c.sup], c.faces.length ? lists[c.faces.join()] : 0, 0xffffffff, 0, classAt[i], 0].forEach(function (v, j) { head.writeUInt32LE(v, idsAt[5] + i * 32 + j * 4); }); });
  var all = Buffer.concat([head].concat(data));
  crypto.createHash('sha1').update(all.subarray(32)).digest().copy(all, 12);
  all.writeUInt32LE(adler(all.subarray(12)), 8);
  return all;
}
function adler(b) { var a = 1, c = 0, i; for (i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; c = (c + a) % 65521; } return (c * 65536 + a) >>> 0; }
module.exports = { assemble: assemble };
