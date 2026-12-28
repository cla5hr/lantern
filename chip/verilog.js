'use strict';
// Reads Verilog, the language in which the chip is described, and makes trees of it. Only the part of the language
// that chip/*.v uses is known here; anything else is an error with file and line, never a silent guess.
//   parse(text, file) -> [{name, params, ports, items, file}]
//
// Expressions:  {k: 'num', v: BigInt, care: BigInt or null, w, s}   w = width, s = signed; care: the bits that are not ?
//               {k: 'id', n}  {k: 'at', a, i}  {k: 'part', a, hi, lo}  {k: 'plus', a, lo, w}
//               {k: 'cat', list}  {k: 'rep', n, e}  {k: 'un', op, a}  {k: 'bin', op, a, b}  {k: 'cond', c, a, b}  {k: 'call', n, args}
// Statements:   {k: 'block', list}  {k: 'if', c, t, f}  {k: 'case', z, e, arms: [{labels, body}], other}  {k: 'for', v, from, c, step, body}
//               {k: 'set', to, e, late}   late = the arrow <=, which takes effect only when the clock has ticked
//               {k: 'load', file, mem}    $readmemh

var TOKEN = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\(\*(?!\))[\s\S]*?\*\)|`(?:default_nettype|timescale)[^\n]*|(\d+\s*)?'(s?)([bdh])\s*([0-9a-fA-F_xXzZ?]+)|\d[\d_]*|"[^"\n]*"|\$?[A-Za-z_][\w$]*|<<<|>>>|===|!==|<<|>>|<=|>=|==|!=|&&|\|\||~&|~\||~\^|\^~|\+:|-:|[-+*\/%&|^~!<>=?:;,.#@(){}\[\]]/y;

function Reader(text, file) {
  this.file = file; this.t = []; this.p = 0;
  var line = 1, at = 0;
  while (at < text.length) {
    TOKEN.lastIndex = at;
    var m = TOKEN.exec(text);
    if (!m) throw new Error(file + ':' + line + ': unknown sign ' + JSON.stringify(text.slice(at, at + 12)));
    var s = m[0];
    // "(*" of always @(*) is not the beginning of a note to the tools
    if (!/^(\s|\/\/|\/\*|\(\*|`)/.test(s)) this.t.push({ s: s, line: line, num: m[3] ? m : null });
    for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) line++;
    at += s.length;
  }
  this.t.push({ s: '<end of file>', line: line, num: null });
}
var R = Reader.prototype;
R.fail = function (why) { throw new Error(this.file + ':' + this.t[this.p].line + ': ' + why + ' at "' + this.t[this.p].s + '"'); };
R.is = function (s) { return this.t[this.p].s === s; };
R.take = function (s) { if (this.t[this.p].s === s) { this.p++; return true; } return false; };
R.need = function (s) { if (!this.take(s)) this.fail('expected "' + s + '"'); };
R.name = function () { var s = this.t[this.p].s; if (!/^[A-Za-z_]/.test(s) || KEYWORDS[s]) this.fail('expected a name'); this.p++; return s; };
var KEYWORDS = Object.create(null);
('module endmodule input output wire reg integer signed parameter localparam assign always initial begin end if else case casez endcase default for posedge ' +
  'function endfunction').split(' ').forEach(function (w) { KEYWORDS[w] = true; });

// ---- expressions ----
var LEVEL = Object.create(null);                 // how strongly an operator binds
[['||'], ['&&'], ['|'], ['^', '~^', '^~'], ['&'], ['==', '!=', '===', '!=='], ['<', '<=', '>', '>='], ['<<', '>>', '<<<', '>>>'], ['+', '-'], ['*', '/', '%']]
  .forEach(function (ops, i) { ops.forEach(function (o) { LEVEL[o] = i + 1; }); });
var UNARY = { '+': 1, '-': 1, '!': 1, '~': 1, '&': 1, '|': 1, '^': 1, '~&': 1, '~|': 1, '~^': 1, '^~': 1 };

R.expr = function () {
  var c = this.binary(1);
  if (!this.take('?')) return c;
  var a = this.expr(); this.need(':');
  return { k: 'cond', c: c, a: a, b: this.expr() };
};
R.binary = function (min) {
  var a = this.unary();
  for (;;) {
    var op = this.t[this.p].s, l = LEVEL[op], line = this.t[this.p].line;
    if (!l || l < min) return a;
    this.p++;
    a = { k: 'bin', op: op, a: a, b: this.binary(l + 1), line: line };
  }
};
R.unary = function () {
  var op = this.t[this.p].s;
  if (UNARY[op]) { this.p++; return { k: 'un', op: op, a: this.unary() }; }
  return this.primary();
};
R.primary = function () {
  var t = this.t[this.p], e, list, a;
  if (t.num) { this.p++; return number(t.num, this); }
  if (/^\d/.test(t.s)) { this.p++; return { k: 'num', v: BigInt(t.s.replace(/_/g, '')), care: null, w: 32, s: true }; }
  if (this.take('(')) { e = this.expr(); this.need(')'); return e; }
  if (this.take('{')) {
    a = this.expr();
    if (this.is('{')) {                                         // {4{x}}
      this.p++; list = [this.expr()]; while (this.take(',')) list.push(this.expr());
      this.need('}'); this.need('}');
      return { k: 'rep', n: a, e: list.length === 1 ? list[0] : { k: 'cat', list: list } };
    }
    list = [a]; while (this.take(',')) list.push(this.expr());
    this.need('}');
    return { k: 'cat', list: list };
  }
  if (t.s[0] === '$') {
    this.p++; this.need('('); e = this.expr(); this.need(')');
    return { k: 'call', n: t.s, args: [e], line: t.line };
  }
  var n = this.name();
  if (this.take('(')) {
    list = [this.expr()]; while (this.take(',')) list.push(this.expr());
    this.need(')');
    return { k: 'call', n: n, args: list, line: t.line };
  }
  return this.selects({ k: 'id', n: n, line: t.line });
};
R.selects = function (e) {                       // x[3]  x[7:4]  x[i +: 8]  mem[i][7:0]
  while (this.take('[')) {
    var a = this.expr();
    if (this.take(':')) e = { k: 'part', a: e, hi: a, lo: this.expr(), line: e.line };
    else if (this.take('+:')) e = { k: 'plus', a: e, lo: a, w: this.expr(), line: e.line };
    else e = { k: 'at', a: e, i: a, line: e.line };
    this.need(']');
  }
  return e;
};
function number(m, r) {
  var w = m[1] ? parseInt(m[1], 10) : 32, base = m[3], digits = m[4].replace(/_/g, '').toLowerCase(), v = 0n, care = 0n, any = false;
  if (base === 'd') { if (!/^\d+$/.test(digits)) r.fail('bad number'); v = BigInt(digits); } else {
    var bits = base === 'h' ? 4n : 1n;
    for (var i = 0; i < digits.length; i++) {
      var c = digits[i]; v <<= bits; care <<= bits;
      if (c === '?' || c === 'z') any = true; else {
        if (c === 'x' || (base === 'b' && c > '1')) r.fail('bad digit in a number');
        v |= BigInt(parseInt(c, 16)); care |= (1n << bits) - 1n;
      }
    }
    if (any) care |= ~((1n << (BigInt(digits.length) * bits)) - 1n) & ((1n << BigInt(w)) - 1n);
  }
  var mask = (1n << BigInt(w)) - 1n;
  if (v > mask) r.fail('the number is wider than its ' + w + ' bits');
  return { k: 'num', v: v, care: any ? care & mask : null, w: w, s: m[2] === 's' };
}

// ---- statements ----
R.statement = function () {
  var line = this.t[this.p].line, s, list, e, z;
  if (this.take('begin')) {
    if (this.take(':')) this.name();
    list = []; while (!this.take('end')) { s = this.statement(); if (s) list.push(s); }
    return { k: 'block', list: list };
  }
  if (this.take(';')) return null;
  if (this.take('if')) {
    this.need('('); e = this.expr(); this.need(')');
    var t = this.statement(), f = this.take('else') ? this.statement() : null;
    return { k: 'if', c: e, t: t, f: f, line: line };
  }
  if ((z = this.is('casez')) || this.is('case')) {
    this.p++; this.need('('); e = this.expr(); this.need(')');
    s = { k: 'case', z: z, e: e, arms: [], other: null, line: line };
    while (!this.take('endcase')) {
      if (this.take('default')) { this.take(':'); s.other = this.statement(); continue; }
      list = [this.expr()]; while (this.take(',')) list.push(this.expr());
      this.need(':');
      s.arms.push({ labels: list, body: this.statement() });
    }
    return s;
  }
  if (this.take('for')) {
    this.need('('); var v = this.name(); this.need('='); var from = this.expr(); this.need(';');
    var c = this.expr(); this.need(';');
    if (this.name() !== v) this.fail('a loop has to count its own variable'); this.need('='); var step = this.expr(); this.need(')');
    return { k: 'for', v: v, from: from, c: c, step: step, body: this.statement(), line: line };
  }
  if (this.take('$readmemh')) {
    this.need('('); var file = this.t[this.p++].s; this.need(','); var mem = this.name(); this.need(')'); this.need(';');
    return { k: 'load', file: file.slice(1, -1), mem: mem, line: line };
  }
  var to = this.target(), late = this.take('<=');
  if (!late) this.need('=');
  e = this.expr(); this.need(';');
  return { k: 'set', to: to, e: e, late: late, line: line };
};
R.target = function () {                         // what may stand left of = and <=
  if (this.take('{')) { var l = [this.target()]; while (this.take(',')) l.push(this.target()); this.need('}'); return { k: 'cat', list: l }; }
  return this.selects({ k: 'id', n: this.name(), line: this.t[this.p].line });
};

// ---- modules ----
R.range = function () { if (!this.take('[')) return null; var hi = this.expr(); this.need(':'); var lo = this.expr(); this.need(']'); return { hi: hi, lo: lo }; };
R.module = function () {
  var m = { name: this.name(), params: [], ports: [], items: [], file: this.file }, self = this;
  function params(kind, end) { // [signed] [7:0] A = 1, B = 2
    var signed = self.take('signed'), r = self.range();
    do {
      if (self.take('parameter')) { signed = self.take('signed'); r = self.range(); }
      var line = self.t[self.p].line, n = self.name(); self.need('=');
      m[kind === 'parameter' ? 'params' : 'items'].push({ k: kind, n: n, e: self.expr(), range: r, s: signed, line: line });
    } while (self.take(','));
    self.need(end);
  }
  if (this.take('#')) { this.need('('); this.need('parameter'); params('parameter', ')'); }
  if (this.take('(') && !this.take(')')) {
    var dir = null, signed = false, r = null, reg = false;
    do {
      if (this.is('input') || this.is('output')) { dir = this.t[this.p++].s; reg = this.take('reg'); if (!reg) this.take('wire'); signed = this.take('signed'); r = this.range(); }
      if (!dir) this.fail('a port needs input or output');
      m.ports.push({ dir: dir, n: this.name(), range: r, s: signed, reg: reg });
    } while (this.take(','));
    this.need(')');
  }
  this.need(';');
  while (!this.take('endmodule')) this.item(m, params);
  return m;
};
R.item = function (m, params) {
  var t = this.t[this.p], line = t.line, n, r, s, l;
  if (this.take('localparam')) return params('localparam', ';');
  if (this.take('integer')) { do m.items.push({ k: 'integer', n: this.name() }); while (this.take(',')); this.need(';'); return; }
  if (this.is('wire') || this.is('reg')) {
    var reg = this.t[this.p++].s === 'reg'; s = this.take('signed'); r = this.range();
    do {
      line = this.t[this.p].line; n = this.name();
      var depth = this.range(), e = this.take('=') ? this.expr() : null;
      m.items.push({ k: 'signal', n: n, reg: reg, s: s, range: r, depth: depth, line: line, init: reg ? e : null });
      if (e && !reg) m.items.push({ k: 'assign', to: { k: 'id', n: n, line: line }, e: e, line: line });
    } while (this.take(','));
    this.need(';'); return;
  }
  if (this.take('assign')) {
    do { line = this.t[this.p].line; l = this.target(); this.need('='); m.items.push({ k: 'assign', to: l, e: this.expr(), line: line }); } while (this.take(','));
    this.need(';'); return;
  }
  if (this.take('always')) {
    this.need('@'); var clock = null;
    if (!this.take('*')) {
      this.need('(');
      if (!this.take('*')) { this.need('posedge'); clock = this.name(); }
      this.need(')');
    }
    m.items.push({ k: 'always', clock: clock, body: this.statement(), line: line }); return;
  }
  if (this.take('initial')) { m.items.push({ k: 'initial', body: this.statement(), line: line }); return; }
  if (this.take('function')) {
    s = this.take('signed'); r = this.range(); n = this.name(); var f = { k: 'function', n: n, range: r, s: s, args: [], locals: [], body: null, line: line };
    this.need('(');
    do { this.need('input'); this.take('wire'); s = this.take('signed'); r = this.range(); f.args.push({ n: this.name(), range: r, s: s }); } while (this.take(','));
    this.need(')'); this.need(';');
    while (this.is('reg') || this.is('integer')) {
      if (this.take('integer')) { do f.locals.push({ n: this.name(), loop: true }); while (this.take(',')); } else {
        this.p++; s = this.take('signed'); r = this.range(); do f.locals.push({ n: this.name(), range: r, s: s }); while (this.take(','));
      }
      this.need(';');
    }
    f.body = this.statement(); this.need('endfunction'); m.items.push(f); return;
  }
  // a part of another kind: name #(.A(1)) name (.port(wire), …);
  var part = { k: 'part', module: this.name(), params: [], n: null, ports: [], line: line }, self = this;
  function list(out) {
    self.need('(');
    if (self.take(')')) return;
    do { self.need('.'); var l = self.t[self.p].line, a = self.name(); self.need('('); out.push({ n: a, e: self.is(')') ? null : self.expr(), line: l }); self.need(')'); } while (self.take(','));
    self.need(')');
  }
  if (this.take('#')) list(part.params);
  part.n = this.name(); list(part.ports); this.need(';');
  m.items.push(part);
};
function parse(text, file) {
  var r = new Reader(text, file || 'text'), out = [];
  while (!r.is('<end of file>')) { r.need('module'); out.push(r.module()); }
  return out;
}
module.exports = { parse: parse };
