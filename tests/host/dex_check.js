'use strict';
// Reads a classes.dex the way Android does before it runs one, and shares nothing with tools/dex.js: the numbers and rules below were written down
// a second time, from Android's description of the format and of what its verifier refuses.
//   read(bytes)            -> {strings, types, protos, fields, methods, classes}; throws at the first broken rule
//   verify(dex, api, min)  -> list of faults: every instruction, every register, every call, on every way through every method
//   Machine(dex, world)    runs methods: a small machine of the same kind, with a stand-in for Android (world) that the test provides.
//                          run() goes from the beginning to the end; exec() is the same as a generator, for a thread: it stops after every step, and where it waits
var crypto = require('crypto');
function need(ok, what) { if (!ok) throw new Error('dex: ' + what); }

function read(b) {
  var h = [], i, d = {}, at, map = {}, kinds = [], end = 0;
  need(b.length >= 0x70 && b.toString('latin1', 0, 8) === 'dex\n035\0', 'magic');
  var x = 1, y = 0; for (i = 12; i < b.length; i++) { x = (x + b[i]) % 65521; y = (y + x) % 65521; } need(b.readUInt32LE(8) === (y * 65536 + x) >>> 0, 'check sum');
  need(crypto.createHash('sha1').update(b.subarray(32)).digest().equals(b.subarray(12, 32)), 'SHA-1');
  for (i = 0; i < 20; i++) h.push(b.readUInt32LE(32 + i * 4));
  need(h[0] === b.length && h[1] === 0x70 && h[2] === 0x12345678 && h[3] === 0 && h[4] === 0, 'header'); need(h[18] % 4 === 0 && h[19] % 4 === 0 && h[19] + h[18] === b.length, 'data section');
  need(h[5] % 4 === 0 && h[5] >= h[19], 'map'); at = 0x70;
  [[6, 4], [8, 4], [10, 12], [12, 8], [14, 8], [16, 32]].forEach(function (t) { need(h[t[0]] === 0 ? h[t[0] + 1] === 0 : h[t[0] + 1] === at, 'table ' + t[0]); at += h[t[0]] * t[1]; }); need(at === h[19], 'data begins after the tables');
  var n = b.readUInt32LE(h[5]), last = -1;
  for (i = 0; i < n; i++) { var k = b.readUInt16LE(h[5] + 4 + i * 12), c = b.readUInt32LE(h[5] + 8 + i * 12), o = b.readUInt32LE(h[5] + 12 + i * 12); need(o > last && !map[k] && c > 0 && b.readUInt16LE(h[5] + 6 + i * 12) === 0, 'map entry ' + i); last = o; map[k] = [c, o]; kinds.push(k); }
  need(map[0][0] === 1 && map[0][1] === 0 && map[0x1000][0] === 1 && map[0x1000][1] === h[5] && h[5] + 4 + n * 12 === b.length, 'map: its own entries');
  [[1, 6], [2, 8], [3, 10], [4, 12], [5, 14], [6, 16]].forEach(function (t) { need(h[t[1]] === 0 ? !map[t[0]] : map[t[0]] && map[t[0]][0] === h[t[1]] && map[t[0]][1] === h[t[1] + 1], 'map and header agree on ' + t[0]); });
  function leb() { var r = 0, s = 0, v, from = at; do { v = b[at++]; r |= (v & 127) << s; s += 7; } while (v & 128); need(at - from <= 5 && (at - from === 1 || v !== 0), 'number longer than needed'); return r >>> 0; }
  function sleb() { var r = 0, s = 0, v; do { v = b[at++]; r |= (v & 127) << s; s += 7; } while (v & 128); return s < 32 && v & 64 ? r | -1 << s : r; }
  // The data: every kind in one piece, in the order of the map, nothing but zeros in between.
  var seen = {}, pieces = {};
  function section(kind, align, one) {
    var m = map[kind], i, p; if (!m) return; at = m[1];
    for (i = 0; i < m[0]; i++) { p = at; while (at % align) need(b[at++] === 0, 'not empty between things'); if (i === 0) need(p === at, 'place of a section'); seen[kind + ':' + at] = 0; one(at); }
    pieces[kind] = [m[1], at];
  }
  function used(kind, o, what) { need(seen[kind + ':' + o] !== undefined, what + ' points to nothing'); seen[kind + ':' + o]++; }
  var texts = {}, lists = {}, codes = {}, datas = {};
  section(0x2002, 1, function (o) {
    var n = leb(), s = '', v, u; for (; ;) { v = b[at++]; if (v === 0) break; if (v < 0x80) u = v; else if ((v & 0xe0) === 0xc0) { need((b[at] & 0xc0) === 0x80, 'letters'); u = (v & 31) << 6 | b[at++] & 63; need(u === 0 || u >= 0x80, 'letters'); } else { need((v & 0xf0) === 0xe0 && (b[at] & 0xc0) === 0x80 && (b[at + 1] & 0xc0) === 0x80, 'letters'); u = (v & 15) << 12 | (b[at++] & 63) << 6 | b[at++] & 63; need(u >= 0x800, 'letters'); } s += String.fromCharCode(u); }
    need(s.length === n, 'length of a string'); texts[o] = s;
  });
  section(0x1001, 4, function (o) { var n = b.readUInt32LE(at), l = [], i; need(n > 0, 'empty list'); at += 4; for (i = 0; i < n; i++, at += 2) l.push(b.readUInt16LE(at)); lists[o] = l; });
  section(0x2001, 4, function (o) {
    var c = { regs: b.readUInt16LE(at), ins: b.readUInt16LE(at + 2), outs: b.readUInt16LE(at + 4), debug: b.readUInt32LE(at + 8), u: [], tries: [] }, t = b.readUInt16LE(at + 6), n = b.readUInt32LE(at + 12), i, l, from, hs = {}, k, q, g; at += 16;
    need(c.ins <= c.regs && c.debug === 0 && n > 0, 'code'); for (i = 0; i < n; i++, at += 2) c.u.push(b.readUInt16LE(at));
    if (t) {
      if (n & 1) { need(b.readUInt16LE(at) === 0, 'padding'); at += 2; }
      for (i = 0; i < t; i++, at += 8) c.tries.push({ from: b.readUInt32LE(at), n: b.readUInt16LE(at + 4), at: b.readUInt16LE(at + 6) });
      from = at; l = leb(); need(l > 0, 'handlers');
      for (i = 0; i < l; i++) { k = at - from; q = sleb(); g = { go: [], all: -1 }; for (var j = 0; j < Math.abs(q); j++) g.go.push([leb(), leb()]); if (q <= 0) g.all = leb(); need(q !== 0 || g.all >= 0, 'handler'); hs[k] = g; }
      c.tries.forEach(function (t, i) { need(hs[t.at], 'handler of a try'); t.h = hs[t.at]; need(t.n > 0 && t.from + t.n <= n && (i === 0 || c.tries[i - 1].from + c.tries[i - 1].n <= t.from), 'try'); });
    }
    codes[o] = c;
  });
  section(0x2000, 1, function (o) {
    var n = [leb(), leb(), leb(), leb()], r = { sf: [], f: [], direct: [], virt: [] };
    [r.sf, r.f].forEach(function (l, k) { var was = 0, i, d; for (i = 0; i < n[k]; i++) { d = leb(); need(i === 0 || d > 0, 'fields in order'); was += d; l.push([was, leb()]); } });
    [r.direct, r.virt].forEach(function (l, k) { var was = 0, i, d; for (i = 0; i < n[k + 2]; i++) { d = leb(); need(i === 0 || d > 0, 'methods in order'); was += d; l.push([was, leb(), leb()]); } });
    datas[o] = r;
  });
  kinds.filter(function (k) { return k > 6; }).forEach(function (k, i, l) { need(k === 0x1000 || pieces[k], 'unknown section ' + k); if (i) { var e = pieces[l[i - 1]][1]; for (; e < map[k][1]; e++) need(b[e] === 0, 'something between sections'); need(pieces[l[i - 1]][1] <= map[k][1], 'sections overlap'); } else need(map[k][1] === h[19], 'data that no section owns'); });
  // The tables, in the order that the format demands.
  d.strings = []; for (i = 0; i < h[6]; i++) { o = b.readUInt32LE(h[7] + i * 4); used(0x2002, o, 'a string'); d.strings.push(texts[o]); need(i === 0 || d.strings[i - 1] < d.strings[i], 'strings in order'); }
  d.types = []; last = -1; for (i = 0; i < h[8]; i++) { o = b.readUInt32LE(h[9] + i * 4); need(o > last && o < h[6], 'types in order'); last = o; d.types.push(d.strings[o]); need(/^\[*([VZBSCIJFD]|L[\w$\/]+;)$/.test(d.strings[o]), 'type ' + d.strings[o]); }
  function T(i) { need(i < d.types.length, 'type number'); return d.types[i]; } function sh(t) { return t.length > 1 ? 'L' : t; }
  d.protos = []; for (i = 0, last = null; i < h[10]; i++) { o = h[11] + i * 12; k = b.readUInt32LE(o + 8); if (k) used(0x1001, k, 'a list of types'); k = [b.readUInt32LE(o + 4)].concat(k ? lists[k] : []); need(!last || order(last, k) < 0, 'protos in order'); last = k; d.protos.push({ ret: T(k[0]), args: k.slice(1).map(T) }); need(d.strings[b.readUInt32LE(o)] === d.protos[i].ret.slice(0, 0) + k.map(T).map(sh).join(''), 'short form of a proto'); need(k.slice(1).every(function (t) { return T(t) !== 'V'; }), 'void as an argument'); }
  function order(p, q) { for (var i = 0; i < p.length && i < q.length; i++) if (p[i] !== q[i]) return p[i] - q[i]; return p.length - q.length; }
  function member(from, count, second) { var l = [], was = null; for (var i = 0; i < count; i++) { var o = from + i * 8, k = [b.readUInt16LE(o), b.readUInt32LE(o + 4), b.readUInt16LE(o + 2)]; need(!was || order(was, k) < 0, 'members in order'); was = k; need(k[1] < d.strings.length, 'name'); l.push({ of: T(k[0]), name: d.strings[k[1]], x: second(k[2]) }); } return l; }
  d.fields = member(h[13], h[12], T).map(function (f) { return { of: f.of, name: f.name, type: f.x }; });
  d.methods = member(h[15], h[14], function (p) { need(p < d.protos.length, 'proto number'); return d.protos[p]; }).map(function (m) { return { of: m.of, name: m.name, ret: m.x.ret, args: m.x.args }; });
  d.classes = []; var had = {}; for (i = 0; i < h[16]; i++) {
    o = h[17] + i * 32; var w = []; for (k = 0; k < 8; k++) w.push(b.readUInt32LE(o + k * 4));
    need(w[4] === 0xffffffff && w[5] === 0 && w[7] === 0, 'class: things this test does not know'); if (w[3]) used(0x1001, w[3], 'interfaces'); used(0x2000, w[6], 'a class');
    c = { name: T(w[0]), flags: w[1], sup: T(w[2]), faces: w[3] ? lists[w[3]].map(T) : [], fields: {}, methods: {} }; need(!had[c.name] && !(c.flags & ~0x11), 'class ' + c.name); had[c.name] = 1; d.classes.push(c);
    need(datas[w[6]].sf.length === 0, 'static fields'); datas[w[6]].f.forEach(function (f) { var q = d.fields[f[0]]; need(q && q.of === c.name && !(f[1] & ~0x57) && (f[1] & 0x50) !== 0x50, 'field of a class'); c.fields[q.name + ':' + q.type] = f[1]; });
    ['direct', 'virt'].forEach(function (k) { datas[w[6]][k].forEach(function (m) { var q = d.methods[m[0]], special = q.name.charAt(0) === '<'; need(q && q.of === c.name && !(m[1] & ~0x1001f), 'method of a class'); need((k === 'direct') === !!(m[1] & 0x1000a) && special === !!(m[1] & 0x10000), 'kind of method ' + q.name); used(0x2001, m[2], 'code'); c.methods[q.name + '(' + q.args.join('') + ')' + q.ret] = { ref: q, flags: m[1], code: codes[m[2]], cls: c }; }); });
  }
  d.classes.forEach(function (c, i) { [c.sup].concat(c.faces).forEach(function (s) { need(!had[s] || d.classes.slice(0, i).some(function (e) { return e.name === s; }), 'a class before what it is made from'); }); });
  Object.keys(seen).forEach(function (k) { need(seen[k] > 0, 'nobody uses ' + k); need(seen[k] === 1 || /^4097:/.test(k), 'used twice: ' + k); });
  return d;
}

// ---- instructions: number -> [name, format, what the operand names] -------------------------------------------------------------
var OP = {}; (function () {
  function a(n, name, f, x) { OP[n] = [name, f, x]; }
  a(0, 'nop', '10x'); a(1, 'move', '12x'); a(7, 'move-object', '12x'); a(10, 'move-result', '11x'); a(11, 'move-result-wide', '11x'); a(12, 'move-result-object', '11x'); a(13, 'move-exception', '11x'); a(14, 'return-void', '10x'); a(15, 'return', '11x'); a(17, 'return-object', '11x');
  a(18, 'const', '11n'); a(19, 'const', '21s'); a(20, 'const', '31i'); a(21, 'const', '21h'); a(22, 'const-wide', '21s'); a(23, 'const-wide', '31i'); a(26, 'const-string', '21c', 'strings'); a(31, 'check-cast', '21c', 'types'); a(32, 'instance-of', '22c', 'types'); a(33, 'array-length', '12x'); a(34, 'new-instance', '21c', 'types'); a(35, 'new-array', '22c', 'types'); a(39, 'throw', '11x'); a(40, 'goto', '10t'); a(41, 'goto', '20t'); a(49, 'cmp-long', '23x');
  ['eq', 'ne', 'lt', 'ge', 'gt', 'le'].forEach(function (c, i) { a(50 + i, 'if-' + c, '22t'); a(56 + i, 'if-' + c + 'z', '21t'); });
  [['', 0], ['-wide', 1], ['-object', 2], ['-boolean', 3], ['-byte', 4]].forEach(function (k) { a(68 + k[1], 'aget' + k[0], '23x'); a(75 + k[1], 'aput' + k[0], '23x'); a(82 + k[1], 'iget' + k[0], '22c', 'fields'); a(89 + k[1], 'iput' + k[0], '22c', 'fields'); a(96 + k[1], 'sget' + k[0], '21c', 'fields'); a(103 + k[1], 'sput' + k[0], '21c', 'fields'); });
  ['virtual', 'super', 'direct', 'static', 'interface'].forEach(function (k, i) { a(110 + i, 'invoke-' + k, '35c', 'methods'); a(116 + i, 'invoke-' + k, '3rc', 'methods'); });
  ['add', 'sub', 'mul', 'div', 'rem', 'and', 'or', 'xor', 'shl', 'shr', 'ushr'].forEach(function (k, i) { a(0x90 + i, k + '-int', '23x'); a(0xb0 + i, k + '-int', '12x'); a(0xd8 + i, (k === 'sub' ? 'rsub' : k) + '-int-lit', '22b'); if (i < 8) a(0xd0 + i, (k === 'sub' ? 'rsub' : k) + '-int-lit', '22s'); });
  a(0x9b, 'add-long', '23x'); a(0x9c, 'sub-long', '23x');
})();
var SIZE = { '10x': 1, '12x': 1, '11n': 1, '11x': 1, '10t': 1, '20t': 2, '21t': 2, '21s': 2, '21h': 2, '21c': 2, '22t': 2, '22c': 2, '22b': 2, '22s': 2, '23x': 2, '31i': 3, '35c': 3, '3rc': 3 };
function s8(v) { return v << 24 >> 24; } function s16(v) { return v << 16 >> 16; }
function decode(dex, u, at) { // one instruction: {op, r: registers, v: number, to: target, ref, next}
  var w = u[at], o = OP[w & 255], a = w >> 8, q, n, i; need(o, 'unknown instruction ' + (w & 255).toString(16)); q = { op: o[0], f: o[1], r: [], next: at + SIZE[o[1]] }; need(q.next <= u.length, 'instruction cut off');
  switch (o[1]) {
    case '10x': need(a === 0, 'not empty'); break; case '12x': q.r = [a & 15, a >> 4]; break; case '11n': q.r = [a & 15]; q.v = a << 24 >> 28; break; case '11x': q.r = [a]; break;
    case '10t': q.to = at + s8(a); break; case '20t': need(a === 0, 'not empty'); q.to = at + s16(u[at + 1]); break; case '21t': q.r = [a]; q.to = at + s16(u[at + 1]); break; case '21s': q.r = [a]; q.v = s16(u[at + 1]); break; case '21h': q.r = [a]; q.v = u[at + 1] << 16; break;
    case '21c': q.r = [a]; n = u[at + 1]; break; case '22t': q.r = [a & 15, a >> 4]; q.to = at + s16(u[at + 1]); break; case '22c': q.r = [a & 15, a >> 4]; n = u[at + 1]; break; case '22b': q.r = [a, u[at + 1] & 255]; q.v = s8(u[at + 1] >> 8); break; case '22s': q.r = [a & 15, a >> 4]; q.v = s16(u[at + 1]); break;
    case '23x': q.r = [a, u[at + 1] & 255, u[at + 1] >> 8]; break; case '31i': q.r = [a]; q.v = u[at + 1] | u[at + 2] << 16; break;
    case '35c': n = u[at + 1]; i = a >> 4; need(i <= 5, 'too many registers'); q.r = [u[at + 2] & 15, u[at + 2] >> 4 & 15, u[at + 2] >> 8 & 15, u[at + 2] >> 12, a & 15].slice(0, i); break;
    case '3rc': n = u[at + 1]; for (i = 0; i < a; i++) q.r.push(u[at + 2] + i); break;
  }
  if (q.to !== undefined) need(q.to !== at && q.to >= 0 && q.to < u.length, 'jump out of the method');
  if (o[2]) { need(n < dex[o[2]].length, 'number of ' + o[2]); q.ref = dex[o[2]][n]; }
  return q;
}

// ---- the table of Android (android_api.txt) ------------------------------------------------------------------------------------
function api(text) {
  var all = {}, c; function L(n) { return 'L' + n.replace(/\./g, '/') + ';'; }
  text.split(/\r?\n/).forEach(function (l) { var w = l.trim().split(/\s+/); if (!w[0] || w[0][0] === '#') return; if (w[0] === 'class') { c = all[L(w[1])] = { name: L(w[1]), face: w[2] === 'interface', sup: w[2] === '-' || w[2] === 'interface' ? null : L(w[2]), faces: w.slice(3).map(L), has: {} }; } else c.has[w[2]] = { kind: w[0], since: +w[1] }; });
  return all;
}
function sig(m) { return m.name + '(' + m.args.join('') + ')' + m.ret; }

// Follows every way through every method with the kinds of values in the registers, as Android's verifier does. since: the Android version from which
// the app runs; what is newer may stand only in methods whose name ends with it (whole30), and these are called behind a question for the version.
function verify(dex, table, since) {
  var faults = [], ours = {}; dex.classes.forEach(function (c) { ours[c.name] = c; });
  function known(t) { return ours[t] || table[t]; }
  function isFace(t) { return !ours[t] && table[t] && table[t].face; }
  function is(a, b) { // can a be used as b?
    if (a === b || b === 'Ljava/lang/Object;' || isFace(b)) return true;             // like Android: whether something has an interface is asked when it is called
    if (a[0] === '[' || b[0] === '[') return a[0] === '[' && b[0] === '[' && b.length > 2 && a.length > 2 && is(a.slice(1), b.slice(1));
    var c = known(a); return !!c && !!c.sup && is(c.sup, b);
  }
  function join(a, b) { var x = a; if (a[0] === '[' || b[0] === '[' || isFace(a) || isFace(b)) return 'Ljava/lang/Object;'; while (x && !is(b, x)) x = known(x).sup; return x || 'Ljava/lang/Object;'; }
  function level(n) { var m = /(\d\d);?$/.exec(n); return m ? +m[1] : since; }
  // A class that takes the place of something newer than the oldest Android says so in its name, too (Back33): older ones never touch it.
  dex.classes.forEach(function (c) { c.faces.concat([c.sup]).forEach(function (f) { var t = table[f], k = t ? Math.min.apply(null, Object.keys(t.has).map(function (s) { return t.has[s].since; })) : 0; if (k !== Infinity && k > level(c.name)) faults.push(c.name + ': ' + f + ' came with Android version ' + k); }); });
  function find(t, s) { for (var c = t; c;) { var k = ours[c] ? ours[c].methods[s] : table[c] && table[c].has[s]; if (k) return { k: k, in: c, ours: !!ours[c] }; c = known(c) && known(c).sup; } return null; }
  dex.classes.forEach(function (c) { Object.keys(c.methods).forEach(function (s) { try { one(c, s, c.methods[s]); } catch (e) { faults.push(c.name + ' ' + s + ': ' + e.message); } }); });
  // every method of a class of Android that the app replaces has to be there, spelled like this, or it would never be called
  dex.classes.forEach(function (c) { Object.keys(c.methods).forEach(function (s) { var m = c.methods[s], up; if (m.flags & 0x10008 || !(m.flags & 5)) return; up = find(c.sup, s) || c.faces.map(function (f) { return table[f].has[s]; })[0]; if (!up) faults.push(c.name + ' ' + s + ': public, but replaces nothing of Android'); }); });
  return faults;

  function one(cls, name, m) {
    var c = m.code, u = c.u, starts = {}, at, q, work = [0], state = {}, args = m.ref.args.slice(), st = [], r, isInit = m.ref.name === '<init>', newer = Math.max(level(m.ref.name), level(cls.name));
    function bad(w) { throw new Error(w + ' (at ' + at + (q ? ', ' + q.op : '') + ')'); }
    for (at = 0; at < u.length; at = q.next) { q = decode(dex, u, at); starts[at] = q; }
    c.tries.forEach(function (t) { at = t.from; if (!starts[t.from] || t.from + t.n < u.length && !starts[t.from + t.n]) bad('try between instructions'); t.h.go.forEach(function (g) { if (!starts[g[1]] || starts[g[1]].op !== 'move-exception') bad('handler does not begin with move-exception'); if (!is(dex.types[g[0]], 'Ljava/lang/Throwable;')) bad('catches what is not thrown'); }); });
    for (r = 0; r < c.regs; r++) st.push(null);
    r = c.regs - c.ins; if (!(m.flags & 8)) st[r++] = isInit ? { t: 'new', of: cls.name, at: -1 } : { t: 'ref', of: cls.name };
    args.forEach(function (t) { var v = kind(t); st[r++] = v; if (v.t === 'long') st[r++] = { t: 'high' }; }); if (r !== c.regs) { at = 0; bad('registers for the arguments'); }
    state[0] = st;
    function kind(t) { return t === 'J' || t === 'D' ? { t: 'long', of: t } : t.length === 1 ? { t: 'num', of: t } : { t: 'ref', of: t }; }
    function same(a, b) { return a === b || a && b && a.t === b.t && a.of === b.of && a.at === b.at && a.v === b.v; }
    function merge(a, b) {
      if (same(a, b)) return a; if (!a || !b) return null;
      if (a.t === 'const' && b.t === 'const') return { t: 'const', v: Math.max(Math.abs(a.v), Math.abs(b.v)) };      // the wider of both; 0 and 1 stay good for yes and no
      if (b.t === 'const') { var x = a; a = b; b = x; }
      if (a.t === 'const') { if (b.t === 'num') return b.of === 'Z' && a.v !== 0 && a.v !== 1 ? { t: 'num', of: 'I' } : b; if (b.t === 'ref' && a.v === 0) return b; return null; }
      if (a.t === 'ref' && b.t === 'ref') return { t: 'ref', of: join(a.of, b.of) };
      if (a.t === 'num' && b.t === 'num' && a.of !== 'F' && b.of !== 'F') return { t: 'num', of: 'I' };
      return null;
    }
    function flow(to, s) { if (!starts[to]) bad('jump between instructions'); var old = state[to]; if (!old) { state[to] = s.slice(); work.push(to); return; } var n = s.map(function (v, i) { return merge(old[i], v); }); if (n.some(function (v, i) { return !same(v, old[i]); })) { state[to] = n; work.push(to); } }
    function fits(v, t) { // can the value v be handed over as t?
      if (!v) return false; if (t.length > 1) return v.t === 'const' && v.v === 0 || v.t === 'ref' && is(v.of, t);
      if (t === 'J') return v.t === 'long' && v.of === 'J'; if (v.t === 'const') return t === 'Z' ? v.v === 0 || v.v === 1 : t === 'B' ? v.v >= -128 && v.v < 128 : t === 'S' ? v.v >= -32768 && v.v < 32768 : t === 'C' ? v.v >= 0 && v.v < 65536 : true; if (v.t !== 'num') return false;
      return t === 'F' ? v.of === 'F' : t === 'Z' || t === 'B' || t === 'S' || t === 'C' ? v.of === t : v.of !== 'F';
    }
    while (work.length) {
      at = work.pop(); q = starts[at]; var s = state[at].slice(), R = q.r, go = true, i, f, to, res;
      if (R.some(function (r) { return r >= c.regs; })) bad('register does not exist');
      var get = function (r, t) { if (!fits(s[r], t)) bad('v' + r + ' is not ' + t + ' but ' + JSON.stringify(s[r])); return s[r]; };
      var set = function (r, v) { if (s[r] && s[r].t === 'high') s[r - 1] = null; if (s[r] && s[r].t === 'long') s[r + 1] = null; s[r] = v; if (v && v.t === 'long') { if (r + 1 >= c.regs) bad('no room for a long'); if (s[r + 1] && s[r + 1].t === 'long') s[r + 2] = null; s[r + 1] = { t: 'high' }; } };
      var long = function (r) { if (!s[r] || s[r].t !== 'long' || !s[r + 1] || s[r + 1].t !== 'high') bad('v' + r + ' is not a long'); };
      var ref = function (r) { if (!s[r] || s[r].t !== 'ref') bad('v' + r + ' is no object: ' + JSON.stringify(s[r])); return s[r].of; };
      // what goes wrong inside of a try continues at its handler, with the registers as they were before
      if (/^(invoke|new|aget|aput|iget|iput|sget|sput|const-string|check|array|throw)/.test(q.op)) c.tries.forEach(function (t) { if (at >= t.from && at < t.from + t.n) t.h.go.forEach(function (g) { flow(g[1], s); }); });
      if (/^move-result/.test(q.op)) bad('result of nothing');
      if (q.op === 'move-exception') { to = null; c.tries.forEach(function (t) { t.h.go.forEach(function (g) { if (g[1] === at) to = to ? join(to, dex.types[g[0]]) : dex.types[g[0]]; }); }); if (!to) bad('no handler'); set(R[0], { t: 'ref', of: to }); }
      else if (q.op === 'move') { if (!s[R[1]] || s[R[1]].t !== 'num' && s[R[1]].t !== 'const') bad('not a number'); set(R[0], s[R[1]]); }
      else if (q.op === 'move-object') { if (!s[R[1]] || !(s[R[1]].t === 'ref' || s[R[1]].t === 'const' && s[R[1]].v === 0)) bad('not an object'); set(R[0], s[R[1]]); }
      else if (q.op === 'const') set(R[0], { t: 'const', v: q.v }); else if (q.op === 'const-wide') set(R[0], { t: 'long', of: 'J' }); else if (q.op === 'const-string') set(R[0], { t: 'ref', of: 'Ljava/lang/String;' });
      else if (/^return/.test(q.op)) {
        go = false; if (isInit && !(s[c.regs - c.ins] && s[c.regs - c.ins].t === 'ref')) bad('the object was never begun');
        if (q.op === 'return-void') { if (m.ref.ret !== 'V') bad('returns nothing'); } else { if ((q.op === 'return-object') !== (m.ref.ret.length > 1) || /[VJD]/.test(m.ref.ret[0]) && m.ref.ret.length === 1) bad('wrong kind of return'); get(R[0], m.ref.ret); }
      }
      else if (q.op === 'new-instance') { if (q.ref[0] !== 'L' || !known(q.ref) || isFace(q.ref)) bad('new ' + q.ref); if (ours[q.ref] && level(q.ref) > newer) bad('new ' + q.ref + ' in what older ones run'); s = s.map(function (v) { return v && v.t === 'new' && v.at === at ? null : v; }); set(R[0], { t: 'new', of: q.ref, at: at }); }
      else if (q.op === 'new-array') { get(R[1], 'I'); if (q.ref[0] !== '[') bad('not a row'); set(R[0], { t: 'ref', of: q.ref }); }
      else if (q.op === 'goto') { go = false; flow(q.to, s); }
      else if (/^if-..z$/.test(q.op)) { if (/(eq|ne)z/.test(q.op)) { if (!s[R[0]] || !/^(num|const|ref)$/.test(s[R[0]].t)) bad('nothing to compare'); } else get(R[0], 'I'); flow(q.to, s); }
      else if (/^if/.test(q.op)) { if (s[R[0]] && s[R[1]] && s[R[0]].t === 'ref' && s[R[1]].t === 'ref' && /(eq|ne)$/.test(q.op)) { } else { get(R[0], 'I'); get(R[1], 'I'); } flow(q.to, s); }
      else if (q.op === 'cmp-long' || /^(add|sub)-long$/.test(q.op)) { long(R[1]); long(R[2]); set(R[0], q.op === 'cmp-long' ? { t: 'num', of: 'I' } : { t: 'long', of: 'J' }); }
      else if (/^\w+-int(-lit)?$/.test(q.op)) { R.slice(q.f === '12x' ? 0 : 1).forEach(function (r) { get(r, 'I'); }); set(R[0], { t: 'num', of: 'I' }); }
      else if (q.op === 'check-cast') { if (!s[R[0]] || !(s[R[0]].t === 'ref' || s[R[0]].t === 'const' && s[R[0]].v === 0)) bad('not an object'); if (q.ref[0] !== '[' && !known(q.ref)) bad('unknown: ' + q.ref); set(R[0], { t: 'ref', of: q.ref }); }
      else if (q.op === 'instance-of') { if (!s[R[1]] || s[R[1]].t !== 'ref') bad('not an object'); if (q.ref[0] !== '[' && !known(q.ref)) bad('unknown: ' + q.ref); set(R[0], { t: 'num', of: 'Z' }); }
      else if (q.op === 'array-length') { if (ref(R[1])[0] !== '[') bad('not a row'); set(R[0], { t: 'num', of: 'I' }); }
      else if (q.op === 'throw') { if (!is(ref(R[0]), 'Ljava/lang/Throwable;')) bad('throws what can not be thrown'); go = false; }
      else if (/^a(get|put)/.test(q.op)) { to = ref(R[1]); get(R[2], 'I'); if (to[0] !== '[' || (to.length > 2 ? 'object' : { Z: 'boolean', B: 'byte', J: 'wide', I: undefined, F: undefined }[to[1]]) !== q.op.split('-')[1]) bad('not such a row: ' + to); if (/^aget/.test(q.op)) set(R[0], kind(to.slice(1))); else if (to === '[J') long(R[0]); else get(R[0], to === '[B' ? 'I' : to.slice(1)); }
      else if (/^[is](get|put)/.test(q.op)) {
        f = q.ref; i = q.op[0] === 's'; to = q.op.split('-')[1]; if ((f.type.length > 1 ? 'object' : { Z: 'boolean', J: 'wide', I: undefined, F: undefined }[f.type]) !== to) bad('kind of field ' + f.name);
        res = ours[f.of] ? ours[f.of].fields[f.name + ':' + f.type] : table[f.of] && table[f.of].has[f.name + ':' + f.type]; if (res === undefined) bad('no such field: ' + f.of + f.name + ':' + f.type);
        if (!ours[f.of]) { if ((res.kind === 'sfield') !== i) bad('static or not'); if (res.since > newer) bad(f.name + ' came with Android version ' + res.since); } else { if (i) bad('not static'); if (res & 16 && /put/.test(q.op) && !(isInit && f.of === cls.name)) bad('final field'); }
        var on = i ? null : s[R[1]]; if (!i && !(isInit && on && on.t === 'new' && on.at === -1 && f.of === cls.name && /put/.test(q.op))) { if (!is(ref(R[1]), f.of)) bad('field of something else'); }
        if (/get/.test(q.op)) set(R[0], kind(f.type)); else { if (f.type === 'J') long(R[0]); get(R[0], f.type); }
      }
      else if (/^invoke/.test(q.op)) {
        f = q.ref; to = find(f.of, sig(f)); if (!to) bad('no such method: ' + f.of + sig(f)); i = q.op.slice(7);
        var is0 = to.ours ? (to.k.flags & 8 ? 'static' : to.k.flags & 0x10002 ? 'direct' : 'virtual') : to.k.kind; if ((i === 'super' ? 'virtual' : i) !== is0) bad('called as ' + i + ', is ' + is0 + ': ' + f.name); if ((i === 'interface') !== !!isFace(f.of)) bad('interface or not: ' + f.of);
        if (!to.ours && to.k.since > newer) bad(f.name + ' came with Android version ' + to.k.since); if (to.ours && /\d\d$/.test(f.name) && !Object.keys(starts).some(function (a) { return starts[a].ref && starts[a].ref.name === 'SDK_INT'; })) bad('called without asking for the version');
        if (q.r.length > c.outs) bad('more registers handed over than declared');
        var k = 0; if (i !== 'static') {
          if (f.name === '<init>') { on = s[R[0]]; if (!on || on.t !== 'new') bad('begins what is not new'); if (on.at === -1 ? f.of !== cls.sup && f.of !== cls.name : f.of !== on.of) bad('begins it as something else'); res = { t: 'ref', of: on.of }; s = s.map(function (v) { return v && v.t === 'new' && v.at === on.at ? res : v; }); }
          else { if (!is(ref(R[0]), f.of)) bad('called on something else: ' + s[R[0]].of + ' for ' + f.of); if (i === 'super' && f.of !== cls.sup && !is(cls.sup, f.of)) bad('super'); }
          k = 1;
        }
        f.args.forEach(function (t) { if (t === 'J') { long(R[k]); if (R[k + 1] !== R[k] + 1) bad('halves of a long'); k += 2; } else get(R[k++], t); }); if (k !== R.length) bad('number of arguments');
        to = starts[q.next]; if (to && /^move-result/.test(to.op)) { // both are one step
          if ({ 'move-result': f.ret.length === 1 && !/[VJD]/.test(f.ret), 'move-result-object': f.ret.length > 1, 'move-result-wide': f.ret === 'J' }[to.op] !== true) bad('kind of result');
          if (to.r[0] >= c.regs) bad('register'); set(to.r[0], kind(f.ret)); if (!state[q.next]) state[q.next] = s.slice(); at = q.next; q = to;
        }
      }
      else if (q.op !== 'nop') bad('this test does not know it');
      if (go) { if (q.next >= u.length) bad('runs over the end'); if (starts[q.next].op === 'move-exception') bad('runs into a handler'); flow(q.next, s); }
    }
    Object.keys(starts).forEach(function (a) { if (!state[a]) { at = +a; q = starts[a]; bad('never reached'); } });
  }
}

// ---- running it ------------------------------------------------------------------------------------------------------------------
// Objects of the app are {cls, f: fields}; everything of Android is whatever world makes of it:
//   world.call('android.webkit.WebView.loadUrl', on, args, kind), world.make('android.webkit.WebView'), world.get('android.os.Build$VERSION.SDK_INT', on)
function Thrown(e) { this.e = e; }                      // e: {type: 'Ljava/io/IOException;'}
function Machine(dex, table, world) { this.dex = dex; this.table = table; this.world = world; this.ours = {}; this.steps = 0; this.most = 1e6; this.deep = 0; this.thread = null; var o = this.ours; dex.classes.forEach(function (c) { o[c.name] = c; }); }
function plain(t) { return t.slice(1, -1).replace(/\//g, '.'); }
Machine.prototype.is = function (t, up) { // is a t also an up?
  var o = this.ours[t], a = o ? null : this.table[t], self = this; if (t === up || up === 'Ljava/lang/Object;') return true;
  return !!(o || a) && [(o || a).sup].concat((o || a).faces).some(function (n) { return !!n && self.is(n, up); });
};
function typeOf(o) { return typeof o === 'string' ? 'Ljava/lang/String;' : o.cls ? o.cls : o.type && /^L.*;$/.test(o.type) ? o.type : o.made ? 'L' + o.made.replace(/\./g, '/') + ';' : null; }      // null: a thing of the stand-in that does not say what it is
Machine.prototype.create = function (name) { var c = this.ours[name], f = {}; Object.keys(c.fields).forEach(function (k) { var t = k.split(':')[1]; f[k.split(':')[0]] = t.length > 1 ? null : t === 'J' ? 0n : 0; }); return { cls: name, f: f }; };
Machine.prototype.method = function (cls, s) { // cls: where to begin looking
  for (var t = cls; t; t = this.ours[t] ? this.ours[t].sup : this.table[t] && this.table[t].sup) if (this.ours[t] && this.ours[t].methods[s]) return this.ours[t].methods[s];
  throw new Error('nobody has ' + s);
};
Machine.prototype.invoke = function (cls, s, args) { return this.run(this.method(cls, s), args); };
// What a call into Android gives back when the thread has to wait there: exec() hands it out, and goes on with the answer.
function Wait(what, promise) { this.what = what; this.promise = promise; }
Machine.prototype.run = function (m, args) { // the thread of the window: from the beginning to the end. If it has to wait for anything, the phone would stand still
  var r, was = this.thread; if (!this.deep++) this.steps = 0; this.thread = null;
  try { r = this.exec(m, args).next(); if (!r.done) throw new Error('the thread of the window waits for ' + r.value.what); return r.value; } finally { this.deep--; this.thread = was; }
};
var INT = { add: function (a, b) { return a + b; }, sub: function (a, b) { return a - b; }, rsub: function (a, b) { return b - a; }, mul: Math.imul, rem: function (a, b) { need(b !== 0, 'divided by 0'); return a % b; }, div: function (a, b) { need(b !== 0, 'divided by 0'); return a / b; }, and: function (a, b) { return a & b; }, or: function (a, b) { return a | b; }, xor: function (a, b) { return a ^ b; }, shl: function (a, b) { return a << b; }, shr: function (a, b) { return a >> b; }, ushr: function (a, b) { return a >>> b; } };
function row(t, n) { need(n >= 0, 'a row shorter than nothing'); return t === '[B' ? new Int8Array(n) : t === '[I' ? new Int32Array(n) : Array(n).fill(t === '[J' ? 0n : null); }
Machine.prototype.exec = function* (m, args) {
  var self = this, c = m.code, v = [], k = c.regs - c.ins, at = 0, q, r, res, caught = null, h, x, l, i, own, on;
  if (!(m.flags & 8)) v[k++] = args.shift(); m.ref.args.forEach(function (t) { v[k++] = args.shift(); if (t === 'J') k++; });
  function deref(o) { if (o === null || o === undefined || o === 0) throw new Thrown({ type: 'Ljava/lang/NullPointerException;' }); return o; }
  function within(o, i) { need(i >= 0 && i < deref(o).length, 'outside of a row: ' + i + ' of ' + o.length + ' in ' + m.ref.name); return o; }
  for (; ;) {
    if (this.thread) yield; else { if (++this.steps > this.most) throw new Error('never ends'); if (this.world.between) this.world.between(); }      // other threads may do something between any two steps
    q = c.at && c.at[at]; if (!q) { q = decode(self.dex, c.u, at); (c.at || (c.at = {}))[at] = q; } r = q.r;
    try {
      h = q.next;
      if (q.op === 'const') v[r[0]] = q.v; else if (q.op === 'const-wide') v[r[0]] = BigInt(q.v); else if (q.op === 'const-string') v[r[0]] = q.ref;
      else if (/^move-result/.test(q.op)) v[r[0]] = res; else if (q.op === 'move-exception') v[r[0]] = caught; else if (/^move/.test(q.op)) v[r[0]] = v[r[1]];
      else if (q.op === 'return-void') return undefined; else if (/^return/.test(q.op)) return q.op === 'return-object' && v[r[0]] === 0 ? null : v[r[0]];
      else if (q.op === 'goto') h = q.to; else if (/^if/.test(q.op)) { var a = v[r[0]], b = r.length > 1 ? v[r[1]] : 0, z = /z$/.test(q.op); if (a === null || a === false) a = 0; if (a === true) a = 1; if (b === null) b = 0; x = q.op.slice(3, 5); if (typeof a !== 'number' && z) { a = 1; } if (x === 'eq' ? a === b : x === 'ne' ? a !== b : x === 'lt' ? a < b : x === 'ge' ? a >= b : x === 'gt' ? a > b : a <= b) h = q.to; }
      else if (q.op === 'cmp-long') v[r[0]] = v[r[1]] < v[r[2]] ? -1 : v[r[1]] > v[r[2]] ? 1 : 0; else if (q.op === 'sub-long') v[r[0]] = v[r[1]] - v[r[2]]; else if (q.op === 'add-long') v[r[0]] = v[r[1]] + v[r[2]];
      else if (/^\w+-int(-lit)?$/.test(q.op)) { a = q.f === '12x' ? v[r[0]] : v[r[1]]; b = q.v !== undefined ? q.v : q.f === '12x' ? v[r[1]] : v[r[2]]; need(typeof a === 'number' && typeof b === 'number', q.op + ' of ' + a + ', ' + b); v[r[0]] = INT[/^\w+/.exec(q.op)[0]](a, b) | 0; }
      else if (q.op === 'new-instance') v[r[0]] = self.ours[q.ref] ? self.create(q.ref) : self.world.make(plain(q.ref)); else if (q.op === 'new-array') v[r[0]] = row(q.ref, v[r[1]]); else if (q.op === 'array-length') v[r[0]] = deref(v[r[1]]).length;
      else if (q.op === 'check-cast') { x = v[r[0]]; if (x && typeOf(x) && !self.is(typeOf(x), q.ref)) throw new Thrown({ type: 'Ljava/lang/ClassCastException;' }); } else if (q.op === 'instance-of') { x = v[r[1]]; need(!x || typeOf(x), 'instance-of something of the stand-in'); v[r[0]] = x && self.is(typeOf(x), q.ref) ? 1 : 0; }
      else if (q.op === 'throw') throw new Thrown(deref(v[r[0]]));
      else if (/^aget/.test(q.op)) v[r[0]] = within(v[r[1]], v[r[2]])[v[r[2]]]; else if (/^aput/.test(q.op)) within(v[r[1]], v[r[2]])[v[r[2]]] = v[r[0]];
      else if (/^iget/.test(q.op)) v[r[0]] = self.ours[q.ref.of] ? deref(v[r[1]]).f[q.ref.name] : self.world.get(plain(q.ref.of) + '.' + q.ref.name, deref(v[r[1]])); else if (/^iput/.test(q.op)) deref(v[r[1]]).f[q.ref.name] = q.ref.type.length > 1 && v[r[0]] === 0 ? null : v[r[0]]; else if (/^sget/.test(q.op)) v[r[0]] = self.world.get(plain(q.ref.of) + '.' + q.ref.name, null);
      else if (/^invoke/.test(q.op)) {
        l = []; i = 0; if (q.op !== 'invoke-static') l.push(deref(v[r[i++]])); q.ref.args.forEach(function (t) { x = v[r[i++]]; if (t === 'J') i++; l.push(t.length > 1 && x === 0 ? null : t === 'Z' ? !!x : x); });
        x = sig(q.ref); own = null; if (q.op === 'invoke-virtual' || q.op === 'invoke-interface') { for (k = l[0].cls; k && self.ours[k]; k = self.ours[k].sup) if (self.ours[k].methods[x]) { own = self.ours[k].methods[x]; break; } } else if (self.ours[q.ref.of]) own = self.ours[q.ref.of].methods[x];
        if (own) res = yield* self.exec(own, l); else { on = q.op === 'invoke-static' ? null : l.shift(); res = self.world.call(plain(q.ref.of) + '.' + q.ref.name, on, l, q.op.slice(7), x); if (res instanceof Wait) res = yield res; if (res === true) res = 1; if (res === false) res = 0; if (res === undefined) res = null; if (q.ref.name === '<init>' && typeof res === 'string') v[r[0]] = res; }      // a new String is not filled in afterwards, it is the answer
      } else throw new Error('can not run ' + q.op);
      at = h;
    } catch (e) {
      if (!(e instanceof Thrown)) throw e;
      x = -1; c.tries.forEach(function (t) { if (x < 0 && at >= t.from && at < t.from + t.n) t.h.go.forEach(function (g) { if (x < 0 && self.is(e.e.type, self.dex.types[g[0]])) x = g[1]; }); });
      if (x < 0) throw e; caught = e.e; at = x;
    }
  }
};
module.exports = { read: read, verify: verify, api: api, Machine: Machine, Thrown: Thrown, Wait: Wait, sig: sig };
