'use strict';
// Random JavaScript programs. Every program ends, prints a lot, and means the same in every correct engine.
module.exports = function (seed) {
  var s = Math.imul(seed + 1, 0x9E3779B1) >>> 0, names = 0, depth = 0;
  function rnd(n) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n; }
  function pick(a) { return a[rnd(a.length)]; }
  var scopes = [[]], fnDepth = 0, loops = [], inGen = false, inFn = false;
  function vars(k) { var r = []; scopes.forEach(function (sc) { sc.forEach(function (v) { if (!k || v.k === k) r.push(v); }); }); return r; }
  function add(k, c) { var n = 'v' + names++; scopes[scopes.length - 1].push({ n: n, k: k, c: c }); return n; }
  function some(k) { var v = vars(k); return v.length ? pick(v).n : null; }
  var NUMS = ['0', '1', '2', '-1', '3', '7', '0.5', '-0', '1e9', '2147483647', '-2147483648', '4294967295', '1.5', 'NaN', 'Infinity', '31', '255', '1e21', '0.1'];
  function lit() { switch (rnd(9)) { case 0: return pick(['"a"', '"b"', '""', '"10"', '"x1"', '" 5 "', '"é"']); case 1: return pick(['true', 'false']); case 2: return 'null'; case 3: return 'undefined'; default: return pick(NUMS); } }
  function ex(d) {
    if (d <= 0) { var v = rnd(3) ? some('p') : null; return v || lit(); }
    switch (rnd(34)) {
      case 0: case 1: case 2: case 3: return '(' + ex(d - 1) + ' ' + pick(['+', '-', '*', '/', '%', '+', '-']) + ' ' + ex(d - 1) + ')';
      case 4: case 5: return '(' + ex(d - 1) + ' ' + pick(['&', '|', '^', '<<', '>>', '>>>']) + ' ' + ex(d - 1) + ')';
      case 6: case 7: case 8: return '(' + ex(d - 1) + ' ' + pick(['<', '>', '<=', '>=', '==', '!=', '===', '!==']) + ' ' + ex(d - 1) + ')';
      case 9: return '(' + ex(d - 1) + pick([' && ', ' || ']) + ex(d - 1) + ')';
      case 10: return '(' + ex(d - 1) + ' ?? ' + ex(d - 1) + ')';
      case 11: return '(' + ex(d - 1) + ' ? ' + ex(d - 1) + ' : ' + ex(d - 1) + ')';
      case 12: return pick(['-', '+', '~', '!', 'typeof ', 'void ']) + '(' + ex(d - 1) + ')';
      case 13: { var v = vars('p').filter(function (x) { return !x.c; }); if (!v.length) return ex(d - 1); v = pick(v).n; return pick(['(' + v + '++)', '(++' + v + ')', '(' + v + '--)', '(' + v + ' = cut(' + ex(d - 1) + '))', '(' + v + ' ' + pick(['+=', '-=', '*=', '|=', '&=', '^=', '>>=', '??=', '||=', '&&=']) + ' ' + num(d - 1) + ')']); }
      case 14: case 15: case 16: { var f = some('f'); return f ? f + '(' + args(d - 1) + ')' : ex(d - 1); }
      case 17: case 18: { var a = some('a'); return a ? pick([a + '[' + ex(d - 1) + ']', a + '.length', a + '[' + rnd(4) + ']', 'join(' + a + ')', a + '?.[' + num(d - 1) + ']']) : ex(d - 1); }
      case 19: case 20: { var o = some('o'); return o ? pick([o + '.' + pick('abc'), o + '[' + ex(d - 1) + ']', '(' + pick(['"a"', '"b"', '"z"', ex(0)]) + ' in ' + o + ')', o + '?.b', o + '.m(' + ex(d - 1) + ')', 'show(' + o + ')']) : ex(d - 1); }
      case 21: return '`' + pick(['', 't']) + '${' + ex(d - 1) + '}' + pick(['', '-']) + '${' + ex(d - 1) + '}`';
      case 22: return '(' + ex(d - 1) + ', ' + ex(d - 1) + ')';
      case 23: return 'join([' + args(d - 1) + '])';
      case 24: return '(() => ' + ex(d - 1) + ')()';
      case 25: { var n = 'q' + names++; scopes.push([{ n: n, k: 'p' }]); var b = ex(d - 1); scopes.pop(); return '((' + n + pick(['', ' = ' + ex(0)]) + ') => ' + b + ')(' + ex(d - 1) + ')'; }
      case 26: { var g = some('g'); return g ? 'join([...take(' + g + '(' + ex(d - 1) + '), ' + rnd(6) + ')])' : ex(d - 1); }
      case 27: { var c = some('c'); return c ? pick(['new ' + c + '(' + ex(d - 1) + ').get()', 'new ' + c + '(' + ex(d - 1) + ').x', c + '.make(' + ex(d - 1) + ').sum(' + ex(d - 1) + ')', 'show(new ' + c + '(' + ex(d - 1) + '))']) : ex(d - 1); }
      case 28: return inGen && fnDepth === inGen ? '(yield ' + ex(d - 1) + ')' : ex(d - 1);
      case 29: return '(' + pick(['1n', '5n', '-3n']) + ' ' + pick(['+', '*', '-', '%']) + ' ' + pick(['2n', '7n', '10n']) + ' < ' + num(d - 1) + ')';
      default: return ex(d - 1);
    }
  }
  function num(d) { return pick([String(rnd(8)), String(rnd(100) - 50), '(' + ex(d) + ' | 0)', '(' + ex(d) + ' & 7)']); }
  function args(d) { var r = []; for (var i = rnd(4); i > 0; i--) r.push('prim(' + ex(d) + ')'); var a = some('a'); if (a && rnd(5) === 0) r.push('...' + a); return r.join(', '); }
  function block(d, pre) { scopes.push([]); var r = '{\n' + (pre || '') + list(d) + '}'; scopes.pop(); return r; }
  function list(d) { var r = ''; for (var i = 1 + rnd(4); i > 0; i--) r += st(d) + '\n'; return r; }
  function assignTo(d) { var o = some('o'), a = some('a'), r = []; vars('p').forEach(function (v) { if (!v.c) r.push(v.n); }); if (o) r.push(o + '.' + pick('abc'), o + '[' + ex(0) + ']'); if (a) r.push(a + '[' + rnd(5) + ']', a + '[' + ex(0) + ' & 3]'); return r.length ? pick(r) : null; }
  function func(kind, d) {
    var ps = [], sc = [], pre = '', n = rnd(4), i;
    for (i = 0; i < n; i++) { var p = 'p' + names++; sc.push({ n: p, k: 'p' }); var t = rnd(9); ps.push(t === 0 ? p + ' = ' + ex(0) : t === 1 ? '[' + p + ' = ' + lit() + '] = [' + ex(0) + ']' : t === 2 ? '{ a: ' + p + ' = ' + lit() + ' } = { ' + pick(['a: ' + ex(0), 'b: 1', '']) + ' }' : p); }
    if (rnd(6) === 0) { var q = 'r' + names++; sc.push({ n: q, k: 'a' }); ps.push('...' + q); }
    scopes.push(sc); var keepL = loops, keepG = inGen, keepF = inFn; loops = []; fnDepth++; inFn = true; inGen = kind === '*' ? fnDepth : 0;
    var b = '{\nif (--fuel < 0) return "fuel";\n' + (rnd(5) === 0 && kind !== '=>' ? 'print("args", arguments.length);\n' : '') + list(d - 1) + 'return cut(' + ex(2) + ');\n}';
    scopes.pop(); loops = keepL; inGen = keepG; inFn = keepF; fnDepth--;
    return { ps: '(' + ps.join(', ') + ')', body: b };
  }
  function st(d) {
    var n, x, i, r;
    if (d <= 0) { x = assignTo(1); return rnd(2) && x ? x + ' = cut(' + ex(2) + ');' : 'print(' + ex(2) + ');'; }
    switch (rnd(30)) {
      case 0: case 1: case 2: x = 'cut(prim(' + ex(3) + '))'; r = pick(['let', 'const', 'let']); n = add('p', r === 'const'); return r + ' ' + n + ' = ' + x + ';';
      case 3: x = args(2); n = add('a', true); return 'const ' + n + ' = [' + x + '];';
      case 4: { x = 'a: prim(' + ex(2) + '), ' + pick(['', 'get b() { return this.a; }, ', 'b: ' + pick(NUMS) + ', ', '["c"]: 3, ']) + 'm(y) { return y === undefined ? this.a : cut(y); }' + pick(['', ', set c(v) { this.a = v; }', ', 1: "one"']); n = add('o', true); return 'const ' + n + ' = { ' + x + ' };'; }
      case 5: case 6: { r = func('', d); n = add('f', true); return pick(['const ' + n + ' = function ' + r.ps + ' ' + r.body + ';', 'const ' + n + ' = ' + r.ps + ' => ' + r.body.replace(/print\("args", arguments.length\);\n/g, '') + ';']); }
      case 7: { r = func('*', d); n = add('g', true); return 'function* ' + n + r.ps + ' ' + r.body; }
      case 8: { var c = some('c'); x = ex(1); var y = ex(1), z = ex(1); n = add('c', true); return 'class ' + n + (c && rnd(2) ? ' extends ' + c + ' {\n constructor(x) { super(cut(x)); this.y = 1; }\n get() { return cut(super.get() + 1); }' : ' {\n x; #p = prim(' + x + ');\n constructor(x) { this.x = prim(x); }\n get() { return cut(this.x + this.#p); }\n static make(v) { return new this(v); }') + '\n sum(k) { return cut(this.get() + prim(k)); }\n get w() { return ' + y + '; }\n static s = ' + z + ';\n}'; }
      case 9: case 10: return 'if (' + ex(3) + ') ' + block(d - 1) + (rnd(2) ? ' else ' + block(d - 1) : '');
      case 11: case 12: { n = 'i' + names++; scopes.push([{ n: n, k: 'p', c: true }]); loops.push(1); r = 'for (let ' + n + ' = 0; ' + n + ' < ' + (1 + rnd(5)) + '; ' + n + '++) ' + block(d - 1, 'if (--fuel < 0) break;\n'); loops.pop(); scopes.pop(); return r; }
      case 13: { var a = some('a') || '[1, 2, "x"]'; n = 'e' + names++; scopes.push([{ n: n, k: 'p' }]); loops.push(1); r = 'for (' + pick(['let', 'const', 'var']).replace('const', 'let') + ' ' + n + ' of ' + pick(['[...' + a + ']', '"xyz"', '[' + args(1) + ']']) + ') ' + block(d - 1, 'if (--fuel < 0) break;\n'); loops.pop(); scopes.pop(); return r; }
      case 14: { var o = some('o') || '({ a: 1, b: 2 })'; n = 'k' + names++; scopes.push([{ n: n, k: 'p' }]); loops.push(1); r = 'for (let ' + n + ' in ' + o + ') ' + block(d - 1, 'if (--fuel < 0) break;\n'); loops.pop(); scopes.pop(); return r; }
      case 15: { n = 'w' + names++; loops.push(1); r = '{ let ' + n + ' = ' + (1 + rnd(4)) + '; ' + pick([['while (' + n + '-- > 0) ', ''], ['do ', ' while (--' + n + ' > 0);']]).join('@') + ' }'; r = r.replace('@', function () { return block(d - 1, 'if (--fuel < 0) break;\n'); }); loops.pop(); return r; }
      case 16: { r = 'switch (' + pick([num(2), ex(2)]) + ') {\n'; loops.push(0); scopes.push([]); for (i = 0; i < 3 + rnd(4); i++) { scopes.push([]); r += (i === 2 && rnd(2) ? 'default' : 'case ' + pick([String(i), String(i), lit()])) + ': {\n' + list(d - 2) + '}\n' + (rnd(3) ? 'break;\n' : ''); scopes.pop(); } scopes.pop(); loops.pop(); return r + '}'; }
      case 17: case 18: case 19: { r = 'try ' + block(d - 1); i = rnd(3); if (i !== 1) { n = 'x' + names++; scopes.push([{ n: n, k: 'p', c: true }]); r += ' catch (' + n + ') ' + block(d - 1, 'print("caught", ' + n + ' = msg(' + n + '));\n'); scopes.pop(); } if (i !== 0) { r += ' finally ' + block(d - 1); } return r; }
      case 20: return pick(['if (' + ex(2) + ') throw cut(' + ex(2) + ');', 'if (' + ex(2) + ') throw new TypeError("t" + ' + num(1) + ');', 'if (' + ex(2) + ') null.x;', 'if (' + ex(1) + ') undefined.y();']);
      case 21: if (loops.length && loops[loops.length - 1]) return 'if (' + ex(2) + ') ' + pick(['break', 'continue']) + ';'; return 'print(' + ex(2) + ');';
      case 22: if (inFn) return 'if (' + ex(2) + ') return cut(' + ex(2) + ');'; return 'print(' + ex(2) + ');';
      case 23: { var A = some('a') || '[1, 2, 3]'; x = add('p'); var y2 = add('p'), z2 = add('a', true); return 'let [' + x + ' = ' + lit() + ', ' + y2 + ', ...' + z2 + '] = ' + A + ';'; }
      case 24: { var O = some('o') || '({ a: 1, b: 2 })'; x = add('p'); var y3 = add('p'), z3 = add('o', true); return 'let { a: ' + x + ' = ' + lit() + ', ["b"]: ' + y3 + ', ...' + z3 + ' } = ' + O + ';\n' + x + ' = prim(' + x + '); ' + y3 + ' = prim(' + y3 + '); ' + z3 + '.m ??= () => 0;'; }
      case 25: { x = assignTo(1); var y4 = assignTo(1); return x ? '[' + x + ', ' + y4 + '] = [prim(' + ex(2) + '), prim(' + ex(2) + ')];' : ';'; }
      case 26: { n = 'L' + names++; var i1 = 'i' + names++, i2 = 'i' + names++; return n + ': for (let ' + i1 + ' = 0; ' + i1 + ' < 3; ' + i1 + '++) { for (let ' + i2 + ' = 0; ' + i2 + ' < 3; ' + i2 + '++) { if (--fuel < 0) break ' + n + '; try { if (' + i2 + ' == ' + rnd(3) + ') ' + pick(['continue ', 'break ']) + n + '; print(' + i1 + ', ' + i2 + '); } finally { print("f", ' + ex(1) + '); } } }'; }
      case 27: { n = add('fs', true); return 'const ' + n + ' = []; for (let j = 0; j < 3; j++) { let k = prim(' + ex(1) + '); ' + n + '[j] = () => cut(j + "" + k++); } print(' + n + '[0](), ' + n + '[2](), ' + n + '[0]());'; }
      default: x = assignTo(1); return rnd(2) && x ? x + ' = cut(prim(' + ex(3) + '));' : 'print(' + ex(3) + ', ' + ex(1) + ');';
    }
  }
  var PRE = 'var fuel = 400;\n' +
    'function cut(v) { return typeof v === "string" && v.length > 40 ? "L" + v.length : v; }\n' +
    'function prim(v) { return typeof v === "object" && v !== null || typeof v === "function" ? "obj" : cut(v); }\n' +
    'function one(v) { return typeof v === "symbol" ? "sym" : v === 0 && 1 / v < 0 ? "-0" : typeof v === "string" ? "\'" + v + "\'" : typeof v === "object" && v !== null ? "{}" : typeof v === "function" ? "fn" : "" + v; }\n' +
    'function join(a) { var r = "["; for (var i = 0; i < a.length && i < 12; i++) r += (i in a ? one(a[i]) : "hole") + ","; return cut(r + a.length + "]"); }\n' +
    'function show(o) { var r = "{"; for (var k in o) r += k + ":" + one(o[k]) + ","; return cut(r + "}"); }\n' +
    'function* take(it, n) { if (n <= 0) return; for (const x of it) { yield prim(x); if (--n <= 0) return; } }\n' +
    'function msg(e) { return typeof e === "object" && e !== null ? e.name + ": " + e.message : e; }\n';
  var body = ''; for (var i = 0; i < 9; i++) body += st(3) + '\n';
  return PRE + 'try {\n' + body + '} catch (e) { print("end", msg(e)); }\nprint("done", fuel);\n';
};
