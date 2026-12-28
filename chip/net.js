'use strict';
// Turns the trees of verilog.js into one flat net: all parts put into each other, all sizes known, all loops unrolled.
//   build(modules, top, params) -> {signals, mems, procs, inputs, outputs, names, parts}
// A signal is {name, w, s, …}; a memory {name, w, depth, init}; a process is {clocked, body, name}: something that computes its outputs
// whenever its inputs change, or (clocked) when the clock ticks.
//
// Values: nodes {op, w, …} whose result has exactly w bits. All rules of Verilog about sizes and signs are applied here.
//   const v | ref sig | next sig | rd mem a | slice a lo | cat l (lowest first) | not a | neg a | sext a | any a | par a
//   and or xor add sub mul shl shr sar eq ltu lts: a b | mux c a b
// Actions: {s: 'set', sig, lo, w, e, late} | {s: 'write', mem, a, lo, e} | {s: 'if', c, t, f} | {s: 'case', e, arms: [{is: [{v, care}], do}], other}
//   t, f, do, other: lists

function K(w, v) { return { op: 'const', w: w, v: BigInt.asUintN(w, BigInt(v)) }; }
function isK(e) { return e.op === 'const'; }
function ones(w) { return (1n << BigInt(w)) - 1n; }
function REF(sig) { return { op: 'ref', w: sig.w, sig: sig }; }
function CAT(l) { // lowest first
  var out = [], w = 0;
  l.forEach(function (e) {
    w += e.w; if (e.op === 'cat') { e.l.forEach(push); return; } push(e);
  });
  function push(e) {
    var p = out[out.length - 1];
    if (p && isK(p) && isK(e)) { out[out.length - 1] = K(p.w + e.w, p.v | e.v << BigInt(p.w)); return; }
    if (p && p.op === 'slice' && e.op === 'slice' && p.a === e.a && p.lo + p.w === e.lo) { out[out.length - 1] = SLICE(p.a, p.lo, p.w + e.w); return; }
    out.push(e);
  }
  return out.length === 1 ? out[0] : { op: 'cat', w: w, l: out };
}
function SLICE(e, lo, w) {
  if (lo === 0 && w === e.w) return e;
  if (lo + w > e.w) throw new Error('bits ' + (lo + w - 1) + ':' + lo + ' of something with ' + e.w + ' bits');
  if (isK(e)) return K(w, e.v >> BigInt(lo));
  if (e.op === 'slice') return SLICE(e.a, e.lo + lo, w);
  if (e.op === 'cat') {
    var out = [], at = 0;
    e.l.forEach(function (x) { var a = Math.max(lo, at), b = Math.min(lo + w, at + x.w); if (a < b) out.push(SLICE(x, a - at, b - a)); at += x.w; });
    return CAT(out);
  }
  if (e.op === 'sext' && lo + w <= e.a.w) return SLICE(e.a, lo, w);
  if (e.op === 'and' || e.op === 'or' || e.op === 'xor') return BIN(e.op, SLICE(e.a, lo, w), SLICE(e.b, lo, w));
  if (e.op === 'not') return NOT(SLICE(e.a, lo, w));
  if (lo === 0 && (e.op === 'add' || e.op === 'sub' || e.op === 'mul')) return BIN(e.op, SLICE(e.a, 0, w), SLICE(e.b, 0, w));
  return { op: 'slice', w: w, a: e, lo: lo };
}
function NOT(a) { return isK(a) ? K(a.w, ~a.v) : a.op === 'not' ? a.a : { op: 'not', w: a.w, a: a }; }
function BIN(op, a, b) { // a and b have the same width; so has the result, but for comparisons
  var w = a.w, k = isK(a) && isK(b), A = a.v, B = b.v;
  if (a.w !== b.w) throw new Error(op + ' of ' + a.w + ' and ' + b.w + ' bits');
  switch (op) {
    case 'and': if (k) return K(w, A & B); if (isK(a)) return BIN(op, b, a); if (isK(b)) { if (B === 0n) return b; if (B === ones(w)) return a; } break;
    case 'or': if (k) return K(w, A | B); if (isK(a)) return BIN(op, b, a); if (isK(b)) { if (B === 0n) return a; if (B === ones(w)) return b; } break;
    case 'xor': if (k) return K(w, A ^ B); if (isK(a)) return BIN(op, b, a); if (isK(b)) { if (B === 0n) return a; if (B === ones(w)) return NOT(a); } break;
    case 'add': if (k) return K(w, A + B); if (isK(b) && B === 0n) return a; if (isK(a) && A === 0n) return b; break;
    case 'sub': if (k) return K(w, A - B); if (isK(b) && B === 0n) return a; break;
    case 'mul': if (k) return K(w, A * B); break;
    case 'eq': if (k) return K(1, A === B ? 1 : 0); if (isK(a)) return BIN(op, b, a); if (w === 1 && isK(b)) return B ? a : NOT(a); return { op: op, w: 1, a: a, b: b };
    case 'ltu': if (k) return K(1, A < B ? 1 : 0); return { op: op, w: 1, a: a, b: b };
    case 'lts': if (k) return K(1, BigInt.asIntN(w, A) < BigInt.asIntN(w, B) ? 1 : 0); return { op: op, w: 1, a: a, b: b };
  }
  return { op: op, w: w, a: a, b: b };
}
function SHIFT(op, a, n) {
  if (isK(n)) {
    var k = n.v >= BigInt(a.w) ? a.w : Number(n.v), top = op === 'sar' ? SEXTof(SLICE(a, a.w - 1, 1), k) : K(k || 1, 0);
    if (k === 0) return a;
    if (k === a.w) return op === 'sar' ? top : K(a.w, 0);
    return op === 'shl' ? CAT([K(k, 0), SLICE(a, 0, a.w - k)]) : CAT([SLICE(a, k, a.w - k), top]);
  }
  return { op: op, w: a.w, a: a, b: n };
}
function SEXTof(a, w) { return w === 0 ? K(1, 0) : w === a.w ? a : isK(a) ? K(w, BigInt.asIntN(a.w, a.v)) : { op: 'sext', w: w, a: a }; }
function WIDEN(e, w, s) { return w < e.w ? SLICE(e, 0, w) : w === e.w ? e : s ? SEXTof(e, w) : CAT([e, K(w - e.w, 0)]); }
function MUX(c, a, b) { return isK(c) ? (c.v ? a : b) : a === b ? a : isK(a) && isK(b) && a.v === b.v ? a : { op: 'mux', w: a.w, c: c, a: a, b: b }; }
function BOOL(e) { return e.w === 1 ? e : isK(e) ? K(1, e.v ? 1 : 0) : { op: 'any', w: 1, a: e }; }

function build(modules, topName, params) {
  var byName = Object.create(null), net = { signals: [], mems: [], procs: [], inputs: [], outputs: [], names: Object.create(null), parts: 0 };
  modules.forEach(function (m) { if (byName[m.name]) throw new Error('module ' + m.name + ' is there twice'); byName[m.name] = m; });

  function signal(name, w, s, kind) {
    var g = { id: net.signals.length, name: name, w: w, s: s, kind: kind, init: 0n };
    net.signals.push(g); net.names[name] = g; return g;
  }
  // One module in its place: `outer` gives values for its parameters, `prefix` its name in the net.
  function place(m, prefix, given) {
    var names = Object.create(null), fresh = 0, items = m.items;
    net.parts++;
    function fail(x, why) { throw new Error(m.file + ':' + ((x && x.line) || '?') + ': ' + why); }
    function find(x) { var f = names[x.n]; if (!f) fail(x, 'unknown name ' + x.n); return f; }
    function constant(e) { var v = value(e, null); if (!isK(v)) fail(e, 'this has to be a constant'); return isSigned(e) ? BigInt.asIntN(v.w, v.v) : v.v; }
    function int(e) { return Number(constant(e)); }
    function widthOf(range) { if (!range) return 1; return int(range.hi) - int(range.lo) + 1; }
    function lowest(range) { return range ? int(range.lo) : 0; }   // [31:2]: the number of the last bit
    function origin(e) { return (e.k === 'id' && find(e).from) || 0; }
    function minus(n, k) { return k ? BIN('sub', n.w < 32 ? WIDEN(n, 32, false) : n, K(Math.max(n.w, 32), k)) : n; }

    // ---- how wide and whether signed something is by itself ----
    function size(e) {
      var f;
      switch (e.k) {
        case 'num': return e.w;
        case 'id': f = find(e); if (f.t === 'mem') fail(e, 'a whole memory can not be used'); return f.w;
        case 'at': return e.a.k === 'id' && find(e.a).t === 'mem' ? find(e.a).mem.w : 1;
        case 'part': return int(e.hi) - int(e.lo) + 1;
        case 'plus': return int(e.w);
        case 'cat': return e.list.reduce(function (n, x) { return n + size(x); }, 0);
        case 'rep': return int(e.n) * size(e.e);
        case 'un': return e.op === '~' || e.op === '-' || e.op === '+' ? size(e.a) : 1;
        case 'bin': if (/^(==|!=|===|!==|<|<=|>|>=|&&|\|\|)$/.test(e.op)) return 1; if (/^(<<|>>|<<<|>>>)$/.test(e.op)) return size(e.a); return Math.max(size(e.a), size(e.b));
        case 'cond': return Math.max(size(e.a), size(e.b));
        case 'call': if (e.n === '$signed' || e.n === '$unsigned') return size(e.args[0]); if (e.n === '$clog2') return 32; f = names[e.n]; if (!f || f.t !== 'fn') fail(e, 'unknown function ' + e.n); return widthOf(f.ast.range);
      }
      throw new Error('size of ' + e.k);
    }
    function isSigned(e) {
      switch (e.k) {
        case 'num': return e.s;
        case 'id': return find(e).s;
        case 'un': return (e.op === '~' || e.op === '-' || e.op === '+') && isSigned(e.a);
        case 'bin': if (/^(==|!=|===|!==|<|<=|>|>=|&&|\|\|)$/.test(e.op)) return false; if (/^(<<|>>|<<<|>>>)$/.test(e.op)) return isSigned(e.a); return isSigned(e.a) && isSigned(e.b);
        case 'cond': return isSigned(e.a) && isSigned(e.b);
        case 'call': return e.n === '$signed' || e.n === '$clog2' || (e.n[0] !== '$' && names[e.n].ast.s);
        default: return false;
      }
    }
    // ---- values. `pre`: a list that takes the actions which have to happen before (calls of functions) ----
    function value(e, pre) { return sized(e, size(e), isSigned(e), pre); }
    function bool(e, pre) { return BOOL(value(e, pre)); }
    function base(e, pre) { // what a selection is made from
      if (e.k === 'id' || e.k === 'at' || e.k === 'part' || e.k === 'plus') return value(e, pre);
      fail(e, 'only names can have [ ]');
    }
    // The value of e in a place that is w bits wide and signed or not.
    function sized(e, w, s, pre) {
      var a, b, f, n;
      switch (e.k) {
        case 'num': return WIDEN(K(e.w, e.v), w, s && e.s);
        case 'id': f = find(e); if (f.t === 'const') return WIDEN(K(f.w, f.v), w, s); if (f.t !== 'sig') fail(e, 'a whole memory can not be used'); return WIDEN(REF(f.sig), w, s);
        case 'at':
          if (e.a.k === 'id' && find(e.a).t === 'mem') { f = find(e.a).mem; return WIDEN({ op: 'rd', w: f.w, mem: f, a: value(e.i, pre) }, w, false); }
          a = base(e.a, pre); n = minus(value(e.i, pre), origin(e.a));
          if (isK(n)) return WIDEN(n.v < BigInt(a.w) ? SLICE(a, Number(n.v), 1) : K(1, 0), w, false);
          return WIDEN(SLICE(SHIFT('shr', a, n), 0, 1), w, false);
        case 'part': a = base(e.a, pre); return WIDEN(SLICE(a, int(e.lo) - origin(e.a), int(e.hi) - int(e.lo) + 1), w, false);
        case 'plus':
          a = base(e.a, pre); b = int(e.w); n = minus(value(e.lo, pre), origin(e.a));
          if (isK(n)) return WIDEN(SLICE(a, Number(n.v), b), w, false);
          return WIDEN(SLICE(SHIFT('shr', a, n), 0, b), w, false);
        case 'cat': return WIDEN(CAT(e.list.map(function (x) { return value(x, pre); }).reverse()), w, false);
        case 'rep': a = value(e.e, pre); n = int(e.n); b = []; if (n < 1) fail(e, 'nothing repeated'); if (a.w === 1) return WIDEN(SEXTof(a, n), w, false); while (n--) b.push(a); return WIDEN(CAT(b), w, false);
        case 'un':
          switch (e.op) {
            case '+': return sized(e.a, w, s, pre);
            case '-': a = sized(e.a, w, s, pre); return isK(a) ? K(w, -a.v) : { op: 'neg', w: w, a: a };
            case '~': return NOT(sized(e.a, w, s, pre));
          }
          a = value(e.a, pre);
          switch (e.op) {
            case '!': case '~|': b = NOT(BOOL(a)); break;
            case '|': b = BOOL(a); break;
            case '&': b = BIN('eq', a, K(a.w, -1)); break;
            case '~&': b = NOT(BIN('eq', a, K(a.w, -1))); break;
            default: b = a.w === 1 ? a : isK(a) ? K(1, a.v.toString(2).replace(/0/g, '').length & 1) : { op: 'par', w: 1, a: a }; if (e.op !== '^') b = NOT(b);
          }
          return WIDEN(b, w, false);
        case 'bin':
          switch (e.op) {
            case '&&': return WIDEN(BIN('and', bool(e.a, pre), bool(e.b, pre)), w, false);
            case '||': return WIDEN(BIN('or', bool(e.a, pre), bool(e.b, pre)), w, false);
            case '<<': case '<<<': return SHIFT('shl', sized(e.a, w, s, pre), value(e.b, pre));
            case '>>': return SHIFT('shr', sized(e.a, w, s, pre), value(e.b, pre));
            case '>>>': return SHIFT(s ? 'sar' : 'shr', sized(e.a, w, s, pre), value(e.b, pre));
            case '+': return BIN('add', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '-': return BIN('sub', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '*': return BIN('mul', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '&': return BIN('and', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '|': return BIN('or', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '^': return BIN('xor', sized(e.a, w, s, pre), sized(e.b, w, s, pre));
            case '~^': case '^~': return NOT(BIN('xor', sized(e.a, w, s, pre), sized(e.b, w, s, pre)));
          }
          if (e.op === '/' || e.op === '%') { a = constant(e.a); b = constant(e.b); return K(w, e.op === '/' ? a / b : a % b); }
          n = Math.max(size(e.a), size(e.b)); f = isSigned(e.a) && isSigned(e.b);
          a = sized(e.a, n, f, pre); b = sized(e.b, n, f, pre); f = f ? 'lts' : 'ltu';
          switch (e.op) {
            case '==': case '===': a = BIN('eq', a, b); break;
            case '!=': case '!==': a = NOT(BIN('eq', a, b)); break;
            case '<': a = BIN(f, a, b); break;
            case '>': a = BIN(f, b, a); break;
            case '<=': a = NOT(BIN(f, b, a)); break;
            case '>=': a = NOT(BIN(f, a, b)); break;
          }
          return WIDEN(a, w, false);
        case 'cond': return MUX(bool(e.c, pre), sized(e.a, w, s, pre), sized(e.b, w, s, pre));
        case 'call':
          if (e.n === '$signed' || e.n === '$unsigned') return WIDEN(value(e.args[0], pre), w, s && e.n === '$signed');
          if (e.n === '$clog2') { a = constant(e.args[0]); for (n = 0; 1n << BigInt(n) < a;) n++; return K(w, n); }
          return WIDEN(call(e, pre), w, s);
      }
      throw new Error('value of ' + e.k);
    }
    // Functions are put in where they are called.
    function call(e, pre) {
      var ast = names[e.n].ast, id = e.n + '$' + fresh++, keep = [];
      if (!pre) fail(e, 'no functions in constants');
      if (ast.args.length !== e.args.length) fail(e, e.n + ' takes ' + ast.args.length + ' values');
      var given = ast.args.map(function (a, i) { var w = widthOf(a.range); return sized(e.args[i], Math.max(w, size(e.args[i])), isSigned(e.args[i]), pre); });
      function put(n, entry) { keep.push([n, names[n]]); names[n] = entry; }
      var sig = signal(prefix + id, widthOf(ast.range), ast.s, 'temp');
      ast.args.forEach(function (a, i) {
        var w = widthOf(a.range), g = signal(prefix + id + '.' + a.n, w, a.s, 'temp');
        pre.push({ s: 'set', sig: g, lo: 0, w: w, e: SLICE(given[i], 0, w), late: false }); given[i] = g;
      });
      ast.args.forEach(function (a, i) { put(a.n, { t: 'sig', sig: given[i], w: given[i].w, s: a.s, from: lowest(a.range) }); });
      ast.locals.forEach(function (l) { if (l.loop) return put(l.n, { t: 'loop' }); var g = signal(prefix + id + '.' + l.n, widthOf(l.range), l.s, 'temp'); put(l.n, { t: 'sig', sig: g, w: g.w, s: l.s, from: lowest(l.range) }); });
      put(e.n, { t: 'sig', sig: sig, w: sig.w, s: ast.s, ast: ast, from: lowest(ast.range) });
      statement(ast.body, pre);
      while (keep.length) { var x = keep.pop(); names[x[0]] = x[1]; }
      return REF(sig);
    }
    // ---- statements ----
    function store(to, e, late, out) { // e has the width of `to`
      var f, sig, n, w, mask;
      if (to.k === 'cat') { var at = 0; to.list.slice().reverse().forEach(function (x) { var k = size(x); store(x, SLICE(e, at, k), late, out); at += k; }); return; }
      if (to.k === 'id') { f = find(to); if (f.t !== 'sig') fail(to, to.n + ' can not be set'); out.push({ s: 'set', sig: f.sig, lo: 0, w: f.w, e: e, late: late, line: to.line }); return; }
      var lo = to.k === 'part' ? K(32, int(to.lo)) : value(to.k === 'at' ? to.i : to.lo, out), inner = to.a;
      w = e.w;
      if (inner.k === 'id' && find(inner).t === 'mem') { if (!late) fail(to, 'memories are written with <='); out.push({ s: 'write', mem: find(inner).mem, a: lo, lo: 0, e: e }); return; }
      if (inner.k === 'at' && inner.a.k === 'id' && find(inner.a).t === 'mem') { // mem[i][7:0] <= …
        if (!isK(lo) || !late) fail(to, 'parts of memory words are written with <= and at a fixed place');
        out.push({ s: 'write', mem: find(inner.a).mem, a: value(inner.i, out), lo: Number(lo.v), e: e }); return;
      }
      if (inner.k !== 'id') fail(to, 'too many [ ] on the left');
      lo = minus(lo, origin(inner));
      sig = find(inner).sig;
      if (isK(lo)) { n = Number(lo.v); if (n + w > sig.w) fail(to, 'outside of ' + inner.n); out.push({ s: 'set', sig: sig, lo: n, w: w, e: e, late: late, line: to.line }); return; }
      mask = NOT(SHIFT('shl', WIDEN(K(w, -1), sig.w, false), lo));
      out.push({ s: 'set', sig: sig, lo: 0, w: sig.w, late: late, line: to.line, e: BIN('or', BIN('and', late ? { op: 'next', w: sig.w, sig: sig } : REF(sig), mask), SHIFT('shl', WIDEN(e, sig.w, false), lo)) });
    }
    function targetSize(to) { return to.k === 'cat' ? to.list.reduce(function (n, x) { return n + targetSize(x); }, 0) : size(to); }
    function statement(x, out) {
      var c, t, f, w, s, e;
      if (!x) return;
      switch (x.k) {
        case 'block': x.list.forEach(function (y) { statement(y, out); }); return;
        case 'if':
          c = bool(x.c, out); t = []; f = [];
          if (isK(c)) { statement(c.v ? x.t : x.f, out); return; }
          statement(x.t, t); statement(x.f, f); if (t.length || f.length) out.push({ s: 'if', c: c, t: t, f: f }); return;
        case 'case':
          w = size(x.e); s = isSigned(x.e);
          x.arms.forEach(function (a) { a.labels.forEach(function (l) { w = Math.max(w, size(l)); s = s && isSigned(l); }); });
          e = sized(x.e, w, s, out); c = { s: 'case', e: e, arms: [], other: [] };
          x.arms.forEach(function (a) {
            var body = []; statement(a.body, body);
            c.arms.push({ is: a.labels.map(function (l) {
              var v = sized(l, w, s, null); if (!isK(v)) fail(x, 'labels have to be constants');
              return { v: v.v, care: x.z && l.k === 'num' && l.care !== null ? l.care | (ones(w) & ~ones(l.w)) : ones(w) };
            }), do: body });
          });
          statement(x.other, c.other);
          if (isK(e)) { for (t = 0; t < c.arms.length; t++) if (c.arms[t].is.some(function (y) { return (e.v & y.care) === (y.v & y.care); })) { c.arms[t].do.forEach(function (y) { out.push(y); }); return; } c.other.forEach(function (y) { out.push(y); }); return; }
          out.push(c); return;
        case 'for':
          var old = names[x.v], v = constant(x.from), turns = 0;
          if (!old || old.t !== 'loop') fail(x, x.v + ' has to be an integer');
          for (;;) {
            names[x.v] = { t: 'const', v: BigInt.asUintN(32, v), w: 32, s: true };
            if (!constant(x.c)) break; if (turns++ > 5000) fail(x, 'an endless loop');
            statement(x.body, out); v = constant(x.step);
          }
          names[x.v] = old; return;
        case 'set': w = targetSize(x.to); e = SLICE(sized(x.e, Math.max(w, size(x.e)), isSigned(x.e), out), 0, w); store(x.to, e, x.late, out); return;
      }
      fail(x, 'can not do ' + x.k + ' here');
    }
    // ---- names first, then everything that uses them ----
    function define(n, entry, x) { if (names[n]) fail(x, n + ' is there twice'); names[n] = entry; }
    function param(p, v) { var w = p.range ? widthOf(p.range) : v.w; define(p.n, { t: 'const', v: BigInt.asUintN(w, v.v), w: w, s: p.range ? p.s : v.s }, p); }
    m.params.forEach(function (p) { param(p, given[p.n] || { v: value(p.e, null).v, w: size(p.e), s: isSigned(p.e) }); });
    Object.keys(given).forEach(function (n) { if (!m.params.some(function (p) { return p.n === n; })) fail(null, m.name + ' has no parameter ' + n); });
    m.ports.forEach(function (p) { var w = widthOf(p.range), g = signal(prefix + p.n, w, p.s, prefix === '' && p.dir === 'input' ? 'input' : 'wire'); define(p.n, { t: 'sig', sig: g, w: w, s: p.s, dir: p.dir, from: lowest(p.range) }); if (prefix === '') net[p.dir + 's'].push(g); });
    items.forEach(function (x) { if (x.k === 'function') define(x.n, { t: 'fn', ast: x }, x); if (x.k === 'integer') define(x.n, { t: 'loop' }, x); });
    items.forEach(function (x) {
      if (x.k === 'localparam') param(x, { v: value(x.e, null).v, w: size(x.e), s: isSigned(x.e) });
      if (x.k !== 'signal') return;
      var w = widthOf(x.range), g;
      if (x.depth) {
        var lo = int(x.depth.hi), hi = int(x.depth.lo); if (lo > hi) { g = lo; lo = hi; hi = g; } if (lo !== 0) fail(x, 'memories have to begin at 0');
        g = { id: net.mems.length, name: prefix + x.n, w: w, depth: hi + 1, init: null }; net.mems.push(g); net.names[g.name] = g; define(x.n, { t: 'mem', mem: g }, x); return;
      }
      g = signal(prefix + x.n, w, x.s, 'wire'); if (x.init) g.init = SLICE(sized(x.init, Math.max(w, size(x.init)), isSigned(x.init), null), 0, w).v;
      define(x.n, { t: 'sig', sig: g, w: w, s: x.s, from: lowest(x.range) }, x);
    });
    items.forEach(function (x) {
      var body = [];
      switch (x.k) {
        case 'assign': statement({ k: 'set', to: x.to, e: x.e, late: false, line: x.line }, body); net.procs.push({ clocked: false, body: body, name: m.file + ':' + x.line, part: prefix }); return;
        case 'always': statement(x.body, body); net.procs.push({ clocked: x.clock !== null, clock: x.clock && find({ n: x.clock }).sig, body: body, name: m.file + ':' + x.line, part: prefix }); return;
        case 'initial': (x.body.k === 'block' ? x.body.list : [x.body]).forEach(function (y) {
          if (y.k === 'load') { names[y.mem].mem.init = y.file; return; }
          if (y.k !== 'set' || y.to.k !== 'id') fail(x, 'only $readmemh and first values can stand in initial'); find(y.to).sig.init = BigInt.asUintN(find(y.to).w, constant(y.e));
        }); return;
        case 'part':
          var sub = byName[x.module], p = Object.create(null), ins = [];
          if (!sub) fail(x, 'unknown part ' + x.module);
          x.params.forEach(function (q) { p[q.n] = { v: value(q.e, null).v, w: size(q.e), s: isSigned(q.e) }; });
          var inner = place(sub, prefix + x.n + '.', p), seen = Object.create(null);
          x.ports.forEach(function (q) {
            var port = inner[q.n]; if (!port || !port.dir) fail(q, x.module + ' has no port ' + q.n); seen[q.n] = true; if (!q.e) return;
            var b = [], w = port.w;
            if (port.dir === 'input') { var v = SLICE(sized(q.e, Math.max(w, size(q.e)), isSigned(q.e), b), 0, w); b.push({ s: 'set', sig: port.sig, lo: 0, w: w, e: v, late: false }); } else {
              var k = targetSize(q.e); store(q.e, WIDEN(REF(port.sig), k, port.s), false, b);
            }
            net.procs.push({ clocked: false, body: b, name: m.file + ':' + q.line, part: prefix });
          });
          sub.ports.forEach(function (q) { if (q.dir === 'input' && !seen[q.n]) fail(x, 'input ' + q.n + ' of ' + x.n + ' is not connected'); });
          return;
      }
    });
    return names;
  }
  if (!byName[topName]) throw new Error('no module ' + topName);
  var given = Object.create(null); Object.keys(params || {}).forEach(function (n) { given[n] = { v: BigInt.asUintN(32, BigInt(params[n])), w: 32, s: true }; });
  place(byName[topName], '', given);
  return net;
}
module.exports = { build: build, K: K, REF: REF, CAT: CAT, SLICE: SLICE, NOT: NOT, BIN: BIN, MUX: MUX, BOOL: BOOL, SHIFT: SHIFT, SEXT: SEXTof, WIDEN: WIDEN, isK: isK, ones: ones };
