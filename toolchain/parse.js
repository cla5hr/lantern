'use strict';
// Lexer and parser for Tallow (spec/language.md). Produces a plain-object syntax tree.
function CompileError(msg, file, line, col, src) {
  var where = file ? file + ':' + line + (col ? ':' + col : '') + ': ' : '';
  var text = '';
  if (src && line) {
    var l = src.split('\n')[line - 1];
    if (l !== undefined) text = '\n    ' + l.replace(/\t/g, ' ') + (col ? '\n    ' + ' '.repeat(Math.max(0, col - 1)) + '^' : '');
  }
  this.name = 'CompileError'; this.message = where + 'error: ' + msg + text; this.stack = this.message;
}
CompileError.prototype = Object.create(Error.prototype);

var KEYWORDS = new Set(('import const var let fn asm struct enum impl type if else while loop for in match return break continue defer ' +
  'new as true false null sizeof embed').split(' '));
var OPS = ['<<=', '>>=', '..=', '...', '::', '->', '=>', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '..', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '+', '-', '*', '/', '%', '&', '|', '^', '!', '~', '<', '>', '=', '(', ')', '{', '}', '[', ']',
  ',', ';', ':', '.', '?'];

function utf8(cp, out) {
  if (cp < 0x80) out.push(cp);
  else if (cp < 0x800) out.push(0xC0 | cp >> 6, 0x80 | cp & 63);
  else if (cp < 0x10000) out.push(0xE0 | cp >> 12, 0x80 | cp >> 6 & 63, 0x80 | cp & 63);
  else out.push(0xF0 | cp >> 18, 0x80 | cp >> 12 & 63, 0x80 | cp >> 6 & 63, 0x80 | cp & 63);
}

// Tokens of recently read files: test runs compile the same libraries over and over.
var lexed = new Map();
function lex(src, file) {
  var e = lexed.get(file);
  if (!e || e.src !== src) { e = { src: src, toks: lexAll(src, file) }; if (lexed.size > 200) lexed.clear(); lexed.set(file, e); }
  return e.toks.slice();
}
function lexAll(src, file) {
  var toks = [], i = 0, line = 1, ls = 0, n = src.length, asmState = 0;
  function err(m) { throw new CompileError(m, file, line, i - ls + 1, src); }
  function escape(out, inChar) { // at the char after the backslash
    var c = src[i++];
    switch (c) {
      case 'n': return 10; case 't': return 9; case 'r': return 13; case '0': return 0; case '\\': return 92;
      case '"': return 34; case "'": return 39; case 'b': return 8; case 'e': return 27;
      case 'x': var h = src.substr(i, 2); if (!/^[0-9a-fA-F]{2}$/.test(h)) err('bad \\x escape'); i += 2; return out ? -1 - parseInt(h, 16) : parseInt(h, 16);
      case 'u': var m = /^\{([0-9a-fA-F]{1,6})\}/.exec(src.substr(i, 9)); if (!m) err('bad \\u{...} escape'); i += m[0].length; return parseInt(m[1], 16);
      default: err('unknown escape \\' + c);
    }
  }
  while (true) {
    while (i < n) {
      var ch = src.charCodeAt(i);
      if (ch === 10) { line++; i++; ls = i; }
      else if (ch === 32 || ch === 9 || ch === 13) i++;
      else if (ch === 47 && src.charCodeAt(i + 1) === 47) { while (i < n && src.charCodeAt(i) !== 10) i++; }
      else if (ch === 47 && src.charCodeAt(i + 1) === 42) {
        var sl = line; i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; ls = i + 1; } i++; }
        if (i >= n) { line = sl; err('unterminated comment'); }
        i += 2;
      } else break;
    }
    var t = { t: 'eof', v: null, line: line, col: i - ls + 1 };
    if (i >= n) { toks.push(t); return toks; }
    var c = src[i], s = i;
    if (/[A-Za-z_]/.test(c)) {
      while (i < n && /[\w]/.test(src[i])) i++;
      t.v = src.slice(s, i); t.t = KEYWORDS.has(t.v) ? t.v : 'id';
      if (t.t === 'asm') asmState = 1;
    } else if (/[0-9]/.test(c)) {
      var m = /^(0x[0-9a-fA-F_]+|0b[01_]+)/.exec(src.substr(i, 40));
      if (m) { i += m[0].length; t.t = 'int'; t.v = Number(m[0].replace(/_/g, '')); }
      else {
        m = /^\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?/.exec(src.substr(i, 400));
        i += m[0].length;
        t.v = Number(m[0].replace(/_/g, '')); t.t = m[1] || m[2] ? 'float' : 'int';
      }
      if (/[A-Za-z_]/.test(src[i] || '')) err('bad number');
      if (t.t === 'int' && t.v > 4294967295) err('integer literal too large for 32 bits (use a float literal)');
    } else if (c === '"') {
      i++; var out = [];
      for (;;) {
        if (i >= n || src[i] === '\n') err('unterminated string');
        if (src[i] === '"') { i++; break; }
        if (src[i] === '\\') { i++; var e = escape(true); if (e < 0) out.push(-1 - e); else utf8(e, out); continue; }
        var cp = src.codePointAt(i); utf8(cp, out); i += cp > 0xffff ? 2 : 1;
      }
      t.t = 'str'; t.v = out;
    } else if (c === '`') {
      i++; out = [];
      while (i < n && src[i] !== '`') { cp = src.codePointAt(i); if (cp === 10) { line++; ls = i + 1; } if (cp !== 13) utf8(cp, out); i += cp > 0xffff ? 2 : 1; }
      if (i >= n) err('unterminated raw string');
      i++; t.t = 'str'; t.v = out;
    } else if (c === "'") {
      i++;
      if (src[i] === '\\') { i++; t.v = escape(false); } else { t.v = src.codePointAt(i); i += t.v > 0xffff ? 2 : 1; }
      if (src[i] !== "'") err('unterminated character literal');
      i++; t.t = 'int'; t.ch = true;
    } else {
      for (var k = 0; k < OPS.length; k++) if (src.startsWith(OPS[k], i)) break;
      if (k === OPS.length) err('unexpected character ' + JSON.stringify(c));
      t.t = t.v = OPS[k]; i += t.v.length;
      if (asmState && t.t === '{') {
        toks.push(t); asmState = 0;
        var start = i, l0 = line;
        while (i < n && src[i] !== '}') { if (src[i] === '\n') { line++; ls = i + 1; } i++; }
        if (i >= n) err('unterminated asm body');
        toks.push({ t: 'raw', v: src.slice(start, i), line: l0, col: 1 });
        continue;
      }
    }
    toks.push(t);
  }
}

// Built-in types are never generic, so `x as u32 < y` is a comparison.
var PRIM = { i8: 1, u8: 1, i16: 1, u16: 1, i32: 1, u32: 1, int: 1, bool: 1, f64: 1, f32: 1, str: 1, void: 1 }; Object.setPrototypeOf(PRIM, null);
var BIN = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '|': 4, '^': 5, '&': 6, '<<': 7, '>>': 7, '+': 8, '-': 8, '*': 9, '/': 9, '%': 9 };
var ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);

function parse(src, file) {
  var toks = lex(src, file), p = 0, noStruct = false;
  var tok = toks[0];
  function adv() { var t = tok; tok = toks[++p]; return t; }
  function peek(k) { return toks[Math.min(p + (k || 1), toks.length - 1)]; }
  function err(m, t) { t = t || tok; throw new CompileError(m, file, t.line, t.col, src); }
  function show(t) { return t.t === 'eof' ? 'end of file' : t.t === 'id' || t.t === 'int' ? "'" + t.v + "'" : t.t === 'str' ? 'string' : "'" + t.t + "'"; }
  function is(t) { return tok.t === t; }
  function eat(t) { if (tok.t === t) { adv(); return true; } return false; }
  function need(t, what) { if (tok.t !== t) err('expected ' + (what || "'" + t + "'") + ' but found ' + show(tok)); return adv(); }
  function name() { return need('id', 'a name').v; }
  function node(k, t, o) { o = o || {}; o.k = k; o.line = t.line; o.col = t.col; o.file = file; return o; }

  function typeArgs() { // after '<'
    var a = [];
    do a.push(type()); while (eat(','));
    if (is('>>')) { tok = { t: '>', v: '>', line: tok.line, col: tok.col + 1 }; toks[p] = tok; }
    else if (is('>=') || is('>>=')) err("put a space after '>'");
    else need('>');
    return a;
  }
  function type() {
    var t = tok;
    if (eat('*')) return node('ptr', t, { to: type() });
    if (eat('[')) {
      if (eat(']')) return node('slice', t, { of: type() });
      var n = expr(); need(']'); return node('array', t, { n: n, of: type() });
    }
    if (eat('fn')) {
      need('('); var ps = [];
      while (!is(')')) { if (is('id') && peek().t === ':') { adv(); adv(); } ps.push(type()); if (!eat(',')) break; }
      need(')');
      return node('fntype', t, { params: ps, ret: eat('->') ? type() : null });
    }
    if (is('id')) {
      var nm = adv().v;
      if (is('<') && !PRIM[nm]) { adv(); return node('named', t, { name: nm, args: typeArgs() }); }
      return node('named', t, { name: nm, args: [] });
    }
    err('expected a type but found ' + show(tok));
  }

  // ---- expressions ----
  function withStruct(ok, fn) { var o = noStruct; noStruct = !ok; var r = fn(); noStruct = o; return r; }
  function expr() {
    var c = binary(1);
    if (is('?')) {
      var t = adv(), a = expr(); need(':'); var b = expr();
      return node('cond', t, { c: c, a: a, b: b });
    }
    return c;
  }
  function binary(min) {
    var l = cast();
    for (;;) {
      var pr = BIN[tok.t];
      if (!pr || pr < min) return l;
      var t = adv(), r = binary(pr + 1);
      if (pr === 3 && BIN[tok.t] === 3) err('comparisons cannot be chained; use &&');
      l = node(t.t === '&&' || t.t === '||' ? 'logic' : 'bin', t, { op: t.t, l: l, r: r });
    }
  }
  function cast() {
    var e = unary();
    while (is('as')) { var t = adv(); e = node('as', t, { e: e, type: type() }); }
    return e;
  }
  function unary() {
    var t = tok;
    switch (t.t) {
      case '-': adv();
        if ((is('int') || is('float')) && peek().t !== '.') { var v = adv(); return node(v.t, t, { v: -v.v }); }
        return node('un', t, { op: '-', e: unary() });
      case '!': case '~': adv(); return node('un', t, { op: t.t, e: unary() });
      case '&': adv(); return node('addr', t, { e: unary() });
      case '&&': err("write '& &' for a double address");
      case '*': adv(); return node('deref', t, { e: unary() });
    }
    return postfix(primary());
  }
  function args() { // after '('
    return withStruct(true, function () {
      var a = [];
      while (!is(')')) { a.push(expr()); if (!eat(',')) break; }
      need(')'); return a;
    });
  }
  function postfix(e) {
    for (;;) {
      var t = tok;
      if (eat('(')) e = node('call', t, { f: e, args: args() });
      else if (eat('.')) { e = node('field', t, { e: e, name: is('int') ? err('expected a field name') : name() }); }
      else if (is('::') && (e.k === 'name' || e.k === 'field')) { adv(); need('<'); e.targs = typeArgs(); if (is('{') && !noStruct && e.k === 'name') e = structLit(node('named', t, { name: e.name, args: e.targs }), t); }
      else if (eat('[')) {
        e = withStruct(true, function () {
          var lo = null, hi = null;
          if (!is('..')) lo = expr();
          if (is('..') || is('..=')) {
            if (is('..=')) err('slices use an exclusive upper bound');
            adv(); if (!is(']')) hi = expr();
            need(']'); return node('range', t, { e: e, lo: lo, hi: hi });
          }
          need(']'); return node('index', t, { e: e, i: lo });
        });
      } else return e;
    }
  }
  function structLit(ty, t) {
    need('{');
    return withStruct(true, function () {
      var f = [];
      while (!is('}')) { var ft = tok, n = name(); f.push({ name: n, e: eat(':') ? expr() : node('name', ft, { name: n }), line: ft.line, col: ft.col }); if (!eat(',')) break; }
      need('}'); return node('struct', t, { type: ty, fields: f });
    });
  }
  function primary() {
    var t = tok;
    switch (t.t) {
      case 'int': case 'float': adv(); return node(t.t, t, { v: t.v, ch: t.ch });
      case 'str': adv(); return node('str', t, { v: t.v });
      case 'true': case 'false': adv(); return node('bool', t, { v: t.t === 'true' });
      case 'null': adv(); return node('null', t);
      case '(': adv(); return withStruct(true, function () { var e = expr(); need(')'); return e; });
      case '[': adv();
        return withStruct(true, function () {
          var a = [];
          while (!is(']')) {
            a.push(expr());
            if (a.length === 1 && eat(';')) { var n = expr(); need(']'); return node('repeat', t, { e: a[0], n: n }); }
            if (!eat(',')) break;
          }
          need(']'); return node('array_lit', t, { items: a });
        });
      case 'sizeof': adv(); need('('); var ty = type(); need(')'); return node('sizeof', t, { type: ty });
      case 'embed': adv(); need('('); var s = need('str', 'a file name'); need(')'); return node('embed', t, { path: Buffer.from(s.v).toString() });
      case 'new': adv();
        if (is('[') && peek().t !== ']') { adv(); var cnt = withStruct(true, expr); need(']'); return node('newarr', t, { n: cnt, of: type() }); }
        ty = type();
        if (is('{') && !noStruct) return node('new', t, { type: ty, init: structLit(ty, t) });
        return node('new', t, { type: ty, init: null });
      case 'id': adv();
        if (is('{') && !noStruct && /^_?[A-Z]/.test(t.v)) return structLit(node('named', t, { name: t.v, args: [] }), t);
        return node('name', t, { name: t.v });
    }
    err('expected an expression but found ' + show(tok));
  }

  // ---- statements ----
  function block() {
    var t = need('{'), body = withStruct(true, function () {
      var b = [];
      while (!is('}')) { if (is('eof')) err("missing '}' (block opened on line " + t.line + ')'); b.push(stmt()); }
      return b;
    });
    adv();
    return node('block', t, { body: body });
  }
  function head() { return withStruct(false, expr); }
  function simple() { // expression, assignment or declaration, without the terminator
    var t = tok;
    if (is('var') || is('let')) {
      adv(); var nt = tok, n = name(), ty = eat(':') ? type() : null, e = eat('=') ? expr() : null;
      if (!ty && !e) err("'" + n + "' needs a type or a value", nt);
      if (t.t === 'let' && !e) err("'let " + n + "' needs a value", nt);
      return node('var', nt, { name: n, type: ty, e: e, mut: t.t === 'var' });
    }
    switch (t.t) {
      case 'return': adv(); return node('return', t, { e: is(';') || is(',') || is('}') ? null : expr() });
      case 'break': case 'continue': adv(); return node(t.t, t, { label: is('id') ? adv().v : null });
      case 'defer': adv(); return node('defer', t, { s: is('{') ? block() : simple() });
    }
    e = expr();
    if (ASSIGN.has(tok.t)) { var o = adv(); return node('assign', o, { op: o.t.slice(0, -1), l: e, r: expr() }); }
    if (is('++') || is('--')) { o = adv(); return node('assign', o, { op: o.t[0], l: e, r: node('int', o, { v: 1 }) }); }
    return node('expr', t, { e: e });
  }
  function stmt() {
    var t = tok, label = null;
    if (is(';')) { adv(); return node('block', t, { body: [] }); }
    if (is('id') && peek().t === ':' && ['while', 'for', 'loop'].indexOf(peek(2).t) >= 0) { label = adv().v; adv(); t = tok; }
    switch (tok.t) {
      case '{': return block();
      case 'if': return ifStmt();
      case 'while': adv(); return node('while', t, { c: head(), body: block(), label: label });
      case 'loop': adv(); return node('while', t, { c: null, body: block(), label: label });
      case 'for': return forStmt(label);
      case 'match': return matchStmt();
    }
    var s = simple();
    if (!(s.k === 'defer' && s.s.k === 'block')) need(';');
    else eat(';');
    return s;
  }
  function ifStmt() {
    var t = need('if'), c = head(), a = block(), b = null;
    if (eat('else')) b = is('if') ? ifStmt() : block();
    return node('if', t, { c: c, a: a, b: b });
  }
  function forStmt(label) {
    var t = need('for');
    if (is('var') || is(';')) {
      var init = is(';') ? null : simple(); need(';');
      var c = is(';') ? null : head(); need(';');
      var step = is('{') ? null : withStruct(false, simple);
      return node('cfor', t, { init: init, c: c, step: step, body: block(), label: label });
    }
    var idx = null, ref = eat('&'), nm = name();
    if (eat(',')) { if (ref) err('the index comes first and has no &'); idx = nm; ref = eat('&'); nm = name(); }
    need('in');
    var a = head();
    if (is('..') || is('..=')) {
      if (idx || ref) err('a range loop has one plain variable');
      var inc = adv().t === '..=', b = head();
      return node('range_for', t, { name: nm, a: a, b: b, inc: inc, body: block(), label: label });
    }
    return node('each', t, { name: nm, index: idx, ref: ref, e: a, body: block(), label: label });
  }
  function matchStmt() {
    var t = need('match'), e = head(), arms = [], def = null;
    need('{');
    withStruct(true, function () {
      while (!is('}')) {
        var at = tok, pats = null;
        if (eat('else')) { if (def) err('second else arm'); }
        else {
          pats = [];
          do {
            var lo = binary(4), hi = null, inc = false;
            if (is('..') || is('..=')) { inc = adv().t === '..='; hi = binary(4); }
            pats.push({ lo: lo, hi: hi, inc: inc });
          } while (eat(',') && !is('=>'));
        }
        need('=>');
        var body;
        if (is('{')) { body = block(); eat(','); }
        else if (is('if') || is('while') || is('for') || is('loop') || is('match')) { body = stmt(); eat(','); }
        else { body = simple(); if (!eat(',') && !eat(';') && !is('}')) err("expected ',' after this match arm"); }
        if (pats) arms.push({ pats: pats, body: body, line: at.line, col: at.col }); else def = body;
      }
    });
    need('}');
    return node('match', t, { e: e, arms: arms, def: def });
  }

  // ---- items ----
  function tparams() { var a = []; if (eat('<')) { do a.push(name()); while (eat(',')); need('>'); } return a; }
  function fn(isAsm, impl) {
    var t = need('fn'), nm = tok, n = name(), tp = tparams(), ps = [], self = false;
    need('(');
    while (!is(')')) {
      var pt = tok;
      if (impl && ps.length === 0 && is('id') && tok.v === 'self') {
        adv(); self = true;
        if (eat(':')) type();
        ps.push({ name: 'self', type: node('ptr', pt, { to: impl.type }), line: pt.line, col: pt.col });
      } else { var pn = name(); need(':'); ps.push({ name: pn, type: type(), line: pt.line, col: pt.col }); }
      if (!eat(',')) break;
    }
    need(')');
    var ret = eat('->') ? type() : null, body;
    if (isAsm) { need('{'); body = need('raw'); need('}'); }
    else body = block();
    return node('fn', nm, { name: n, tparams: tp, params: ps, ret: ret, body: body, asm: isAsm, self: self, endLine: toks[p - 1].line });
  }
  function item(out) {
    var t = tok;
    switch (t.t) {
      case 'import': adv(); var s = need('str', 'a file name'); need(';'); out.push(node('import', t, { path: Buffer.from(s.v).toString() })); return;
      case 'const': case 'var': adv();
        var nt = tok, n = name(), ty = eat(':') ? type() : null, e = eat('=') ? expr() : null; need(';');
        if (t.t === 'const' && !e) err("constant '" + n + "' needs a value", nt);
        if (!ty && !e) err("'" + n + "' needs a type or a value", nt);
        out.push(node(t.t === 'const' ? 'const' : 'global', nt, { name: n, type: ty, e: e })); return;
      case 'type': adv(); nt = tok; n = name(); need('='); ty = type(); need(';'); out.push(node('alias', nt, { name: n, type: ty })); return;
      case 'fn': out.push(fn(false, null)); return;
      case 'asm': adv(); out.push(fn(true, null)); return;
      case 'struct':
        adv(); nt = tok; n = name(); var tp = tparams(), fs = []; need('{');
        while (!is('}')) { var ft = tok, fnm = name(); need(':'); fs.push({ name: fnm, type: type(), line: ft.line, col: ft.col }); if (!eat(',') && !eat(';')) break; }
        need('}'); eat(';'); out.push(node('structdef', nt, { name: n, tparams: tp, fields: fs })); return;
      case 'enum':
        adv(); nt = tok; n = name(); fs = []; need('{');
        while (!is('}')) { ft = tok; fnm = name(); fs.push({ name: fnm, e: eat('=') ? expr() : null, line: ft.line, col: ft.col }); if (!eat(',')) break; }
        need('}'); eat(';'); out.push(node('enumdef', nt, { name: n, items: fs })); return;
      case 'impl':
        adv(); nt = tok; ty = type(); need('{');
        if (ty.k !== 'named') err('impl needs a struct or enum name', nt);
        var tps = ty.args.map(function (a) { if (a.k !== 'named' || a.args.length) err('impl type arguments must be plain names', nt); return a.name; });
        while (!is('}')) {
          var isAsm = eat('asm');
          if (!is('fn')) err("expected 'fn' but found " + show(tok));
          var f = fn(isAsm, { type: ty }); f.impl = ty.name; f.itparams = tps; out.push(f);
        }
        need('}'); return;
    }
    err('expected a declaration (fn, struct, enum, impl, const, var, type, import) but found ' + show(tok));
  }
  var items = [];
  while (!is('eof')) item(items);
  return items;
}
module.exports = { parse: parse, lex: lex, CompileError: CompileError, utf8: utf8 };
