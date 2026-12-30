'use strict';
// Random Tallow programs checked against the same program written out as JavaScript with
// exact integer semantics. Usage: node tests/lang/fuzz.js [programs] [seed]. Parallel.
var N = +process.argv[2] || 200, seed = +process.argv[3] || 1;
if (N > 60 && !process.env.FUZZ_CHILD) {
  var W = +process.env.LANTERN_JOBS || Math.min(12, Math.max(2, require('os').cpus().length - 6)), per = Math.ceil(N / W), left = W, total = 0, failed = false;
  for (var q = 0; q < W; q++) require('child_process').execFile(process.execPath, [__filename, per, seed + q * per], { env: Object.assign({}, process.env, { FUZZ_CHILD: '1' }) }, function (err, out) {
    var m = /^ok (\d+)/m.exec(out); if (m) total += +m[1]; if (err) { failed = true; console.log((out || String(err)).slice(0, 700)); }
    if (--left === 0) { console.log('language fuzz: ' + total + ' of ' + W * per + ' random programs agree with the reference' + (failed ? ' (FAILURES above)' : '')); process.exit(failed ? 1 : 0); }
  });
  return;
}
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var s;
function rnd(n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var x = s ^ s >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 13; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
function gen() {
  var fns = [], uid = 0, vars, depthLoops;
  function lit(t) {
    if (t === 'f64') { var v = pick([0.5, 1, -2.25, 1e10, 3.75, -0.125, 7, 1e-3]); var x = v % 1 === 0 ? v + '.0' : String(v); return { t: '(' + x + ')', j: '(' + v + ')' }; }
    if (t === 'bool') return pick([{ t: 'true', j: 'true' }, { t: 'false', j: 'false' }]);
    var n = pick([0, 1, 2, 3, 7, 8, 31, 100, 255, 8191, 8192, 65536, 2147483647, rnd(100000)]);
    if (t === 'i32') { if (rnd(3) === 0) n = -n; return { t: '(' + n + ')', j: '(' + n + ')' }; }
    if (rnd(4) === 0) n = 4294967295 - n; return { t: '(' + n + ' as u32)', j: '(' + n + ')' };
  }
  function vr(t) { var c = vars.filter(function (v) { return v.type === t; }); return c.length ? pick(c) : null; }
  function wrap(t, j) { return t === 'i32' ? '((' + j + ') | 0)' : t === 'u32' ? '((' + j + ') >>> 0)' : '(' + j + ')'; }
  function ex(t, d) {
    var v, a, b, k, c;
    if (d <= 0 || rnd(6) === 0) { v = rnd(4) ? vr(t) : null; return v ? { t: v.t, j: v.j } : lit(t); }
    k = rnd(12);
    if (t === 'bool') {
      if (k < 7) { var ot = pick(['i32', 'u32', 'f64']), op = pick(['==', '!=', '<', '<=', '>', '>=']); a = ex(ot, d - 1); b = ex(ot, d - 1); return { t: '(' + a.t + ' ' + op + ' ' + b.t + ')', j: '(' + a.j + ' ' + op.replace(/^(==|!=)$/, '$1=') + ' ' + b.j + ')' }; }
      if (k < 10) { op = pick(['&&', '||']); a = ex('bool', d - 1); b = ex('bool', d - 1); return { t: '(' + a.t + ' ' + op + ' ' + b.t + ')', j: '(' + a.j + ' ' + op + ' ' + b.j + ')' }; }
      a = ex('bool', d - 1); return { t: '!' + a.t, j: '!' + a.j };
    }
    if (k === 0) { c = ex('bool', d - 1); a = ex(t, d - 1); b = ex(t, d - 1); return { t: '(' + c.t + ' ? ' + a.t + ' : ' + b.t + ')', j: '(' + c.j + ' ? ' + a.j + ' : ' + b.j + ')' }; }
    if (k === 1 && fns.length) { var f = pick(fns); if (f.ret === t && !depthLoops) { var as = f.params.map(function (p) { return ex(p, d - 2); }); return { t: f.name + '(' + as.map(function (x) { return x.t; }).join(', ') + ')', j: f.name + '(' + as.map(function (x) { return x.j; }).join(', ') + ')' }; } }
    if (k === 2 && rnd(2)) { var pl = place(t, d - 1); if (pl) return pl; }
    if (k === 2) { a = ex('i32', d - 1); if (t === 'i32') return { t: 'arr[' + a.t + ' & 15]', j: 'arr[' + a.j + ' & 15]' }; if (t === 'u32') return { t: '(bytes[' + a.t + ' & 15] as u32)', j: 'bytes[' + a.j + ' & 15]' }; return { t: 'st.f[' + a.t + ' & 3]', j: 'st.f[' + a.j + ' & 3]' }; }
    if (t === 'f64') {
      if (k === 3) { a = ex(pick(['i32', 'u32']), d - 1); return { t: '(' + a.t + ' as f64)', j: a.j }; }
      if (k === 4) { a = ex('f64', d - 1); var m = pick(['floor', 'ceil', 'trunc', 'abs']); return { t: m + '(' + a.t + ')', j: 'Math.' + m + '(' + a.j + ')' }; }
      op = pick(['+', '-', '*', '/']); a = ex(t, d - 1); b = ex(t, d - 1); return { t: '(' + a.t + ' ' + op + ' ' + b.t + ')', j: '(' + a.j + ' ' + op + ' ' + b.j + ')' };
    }
    if (k === 3) { var o = t === 'i32' ? 'u32' : 'i32'; a = ex(o, d - 1); return { t: '(' + a.t + ' as ' + t + ')', j: wrap(t, a.j) }; }
    if (k === 4) { a = ex(t, d - 1); return rnd(2) ? { t: '(-' + a.t + ')', j: wrap(t, '-' + a.j) } : { t: '(~' + a.t + ')', j: wrap(t, '~' + a.j) }; }
    if (k === 5 && t === 'i32') { a = ex(t, d - 1); b = ex(t, d - 1); m = pick(['min', 'max']); return { t: m + '(' + a.t + ', ' + b.t + ')', j: 'Math.' + m + '(' + a.j + ', ' + b.j + ')' }; }
    if (k === 5) { a = ex('i32', d - 1); return { t: '((' + a.t + ' as u8) as u32)', j: '(' + a.j + ' & 255)' }; }
    if (k === 6 && t === 'i32') { a = ex(t, d - 1); return rnd(2) ? { t: '((' + a.t + ' as i8) as i32)', j: '(' + a.j + ' << 24 >> 24)' } : { t: '((' + a.t + ' as i16) as i32)', j: '(' + a.j + ' << 16 >> 16)' }; }
    a = ex(t, d - 1); b = ex(t, d - 1); op = pick(['+', '-', '*', '&', '|', '^', '<<', '>>', '/', '%', '+', '-']);
    if (op === '*') return { t: '(' + a.t + ' * ' + b.t + ')', j: wrap(t, 'Math.imul(' + a.j + ', ' + b.j + ')') };
    if (op === '/' || op === '%') { if (rnd(2)) { var n = pick([1, 2, 4, 3, 7, 16, 100, 1024]); b = t === 'u32' ? { t: '(' + n + ' as u32)', j: String(n) } : { t: String(n), j: String(n) }; } else b = { t: '(' + b.t + ' | 1)', j: wrap(t, b.j + ' | 1') }; return { t: '(' + a.t + ' ' + op + ' ' + b.t + ')', j: wrap(t, a.j + ' ' + op + ' ' + b.j) }; }
    if (op === '<<' || op === '>>') return { t: '(' + a.t + ' ' + op + ' (' + b.t + ' & 31))', j: wrap(t, a.j + ' ' + (op === '>>' && t === 'u32' ? '>>>' : op) + ' (' + b.j + ' & 31)') };
    return { t: '(' + a.t + ' ' + op + ' ' + b.t + ')', j: wrap(t, a.j + ' ' + op + ' ' + b.j) };
  }
  // element fields of struct arrays (4, 8, 12 and 24 bytes), via array, slice, pointer or nesting
  function place(t, d) {
    var i = ex('i32', d), h = ex('i32', d), ix = '(' + i.t + ' & 7)', jx = '(' + i.j + ' & 7)', way = pick(['', 's', 'p']);
    if (t === 'i32') { var q = pick(['a1', 'a2', 'a3', 'nest']); if (q === 'nest') return { t: 'nest[' + i.t + ' & 3][' + h.t + ' & 1].v', j: 'nest[' + i.j + ' & 3][' + h.j + ' & 1].v' }; return { t: way + q + '[' + ix + '].v', j: q + '[' + jx + '].v' }; }
    if (t === 'u32') return { t: way + 'a2[' + ix + '].u', j: 'a2[' + jx + '].u' };
    if (t === 'f64') return { t: way + 'a4[' + ix + '].d', j: 'a4[' + jx + '].d' };
    return null;
  }
  function both(t, j) { return { t: t, j: j === undefined ? t : j }; }
  function cat(a) { return { t: a.map(function (x) { return x.t; }).join('\n'), j: a.map(function (x) { return x.j; }).join('\n') }; }
  function st(d) {
    var k = rnd(14), t, v, e, a, b, name, save = vars;
    if (k < 4) { t = pick(['i32', 'u32', 'f64', 'bool', 'i32']); e = ex(t, 3); name = 'v' + uid++; vars = vars.concat([{ type: t, t: name, j: name, mut: true }]); return both('var ' + name + ': ' + t + ' = ' + e.t + ';', 'let ' + name + ' = ' + e.j + ';'); }
    if (k < 8) { var c = vars.filter(function (x) { return x.mut; }); if (c.length) { v = pick(c); e = ex(v.type, 3); if ((v.type === 'i32' || v.type === 'u32') && rnd(3) === 0) { var op = pick(['+', '-', '^', '|', '&']); return both(v.t + ' ' + op + '= ' + e.t + ';', v.j + ' = ' + wrap(v.type, v.j + ' ' + op + ' ' + e.j) + ';'); } return both(v.t + ' = ' + e.t + ';', v.j + ' = ' + e.j + ';'); } }
    if (k === 8) { a = ex('i32', 2); e = ex('i32', 2); return rnd(2) ? both('arr[' + a.t + ' & 15] = ' + e.t + ';', 'arr[' + a.j + ' & 15] = ' + e.j + ';') : both('bytes[' + a.t + ' & 15] = ' + e.t + ';', 'bytes[' + a.j + ' & 15] = ' + e.j + ';'); }
    if (k === 9 && rnd(2)) { t = pick(['i32', 'u32', 'f64']); a = place(t, 1); e = ex(t, 2); return both(a.t + ' = ' + e.t + ';', a.j + ' = ' + e.j + ';'); }
    if (k === 9 && rnd(4) === 0) { var qq = pick(['a1', 'a2', 'a3', 'a4']); a = ex('i32', 1); b = ex('i32', 1); return both(qq + '[' + a.t + ' & 7] = ' + pick(['', 's', 'p']) + qq + '[' + b.t + ' & 7];', 'Object.assign(' + qq + '[' + a.j + ' & 7], ' + qq + '[' + b.j + ' & 7]);'); }
    if (k === 9) { a = ex('i32', 2); e = ex('f64', 2); return both('st.f[' + a.t + ' & 3] = ' + e.t + ';', 'st.f[' + a.j + ' & 3] = ' + e.j + ';'); }
    if (d <= 0) { e = ex('i32', 3); return both('acc = (acc ^ ' + e.t + ') * 16777619;', 'acc = Math.imul(acc ^ ' + e.j + ', 16777619);'); }
    if (k < 12) { e = ex('bool', 3); a = block(d - 1); vars = save; if (rnd(2)) { b = block(d - 1); vars = save; return both('if ' + e.t + ' {\n' + a.t + '\n} else {\n' + b.t + '\n}', 'if (' + e.j + ') {\n' + a.j + '\n} else {\n' + b.j + '\n}'); } return both('if ' + e.t + ' {\n' + a.t + '\n}', 'if (' + e.j + ') {\n' + a.j + '\n}'); }
    if (k === 12) {
      name = 'i' + uid++; var n = 1 + rnd(9); vars = vars.concat([{ type: 'i32', t: name, j: name, mut: false }]); depthLoops++; a = block(d - 1);
      e = rnd(3) ? null : ex('bool', 2); b = e ? both('if ' + e.t + ' { ' + 'break; }', 'if (' + e.j + ') break;') : both('', ''); depthLoops--; vars = save;
      return both('for ' + name + ' in 0..' + n + ' {\n' + a.t + '\n' + b.t + '\n}', 'for (let ' + name + ' = 0; ' + name + ' < ' + n + '; ' + name + '++) {\n' + a.j + '\n' + b.j + '\n}');
    }
    e = ex('i32', 2); var m = pick([3, 7]), arms = [], js = []; for (var i = 0; i <= m; i++) { a = block(d - 1); vars = save; if (rnd(4) === 0) continue; arms.push(i + ' => {\n' + a.t + '\n}'); js.push('case ' + i + ': {\n' + a.j + '\n} break;'); }
    a = block(d - 1); vars = save; return both('match ' + e.t + ' & ' + m + ' {\n' + arms.join('\n') + '\nelse => {\n' + a.t + '\n}\n}', 'switch (' + e.j + ' & ' + m + ') {\n' + js.join('\n') + '\ndefault: {\n' + a.j + '\n}\n}');
  }
  function block(d) { var n = 1 + rnd(4), o = []; for (var i = 0; i < n; i++) o.push(st(d)); return cat(o); }
  var T = [], J = [], globals = [{ type: 'i32', t: 'g0', j: 'g0', mut: true }, { type: 'u32', t: 'g1', j: 'g1', mut: true }, { type: 'f64', t: 'st.d', j: 'st.d', mut: true }, { type: 'i32', t: 'acc', j: 'acc', mut: false }];
  var nf = 1 + rnd(4);
  for (var i = 0; i < nf; i++) {
    var ps = [], np = rnd(3) === 0 ? 12 : rnd(6), ret = pick(['i32', 'u32', 'f64']); for (var k = 0; k < np; k++) ps.push(pick(['i32', 'u32', 'f64', 'i32']));
    vars = globals.concat(ps.map(function (t, k) { return { type: t, t: 'p' + k, j: 'p' + k, mut: true }; })); depthLoops = 0;
    var b = cat([st(1), st(1), st(2), st(1)]), r = ex(ret, 3), name = 'fn' + i;
    T.push('fn ' + name + '(' + ps.map(function (t, k) { return 'p' + k + ': ' + t; }).join(', ') + ') -> ' + ret + ' {\n' + b.t + '\nreturn ' + r.t + ';\n}');
    J.push('function ' + name + '(' + ps.map(function (t, k) { return 'p' + k; }).join(', ') + ') {\n' + b.j + '\nreturn ' + r.j + ';\n}');
    fns.push({ name: name, params: ps, ret: ret });
  }
  vars = globals.slice(); depthLoops = 0; var main = [];
  for (i = 0; i < 14; i++) main.push(st(3));
  main = cat(main);
  var dumpT = [], dumpJ = []; vars.forEach(function (v) { dumpT.push('println(' + v.t + ');'); dumpJ.push('out.push(String(' + v.j + '));'); });
  dumpT.push('for x in arr { println(x); } for x in bytes { println(x); } for x in st.f { println(x); } for x in a1 { println(x.v); } for &x in a2 { println(x.v, x.u); } for x in sa3 { println(x.v); } for i, x in a4 { println(i, x.d); } for i in 0..4 { for x in nest[i] { println(x.v); } }'); dumpJ.push('arr.forEach(x => out.push(String(x))); bytes.forEach(x => out.push(String(x))); st.f.forEach(x => out.push(String(x))); a1.forEach(x => out.push(String(x.v))); a2.forEach(x => out.push(x.v + "" + x.u)); a3.forEach(x => out.push(String(x.v))); a4.forEach((x, i) => out.push(i + String(Object.is(x.d, -0) ? 0 : x.d))); nest.forEach(r => r.forEach(x => out.push(String(x.v))));');
  return {
    t: 'import "lib/std.tlw";\nstruct S { d: f64, f: [4]f64 }\nstruct A1 { v: i32 } struct A2 { v: i32, u: u32 } struct A3 { b: u8, v: i32, w: i32 } struct A4 { d: f64, v: i32, d2: f64 }\nvar a1: [8]A1; var a2: [8]A2; var a3: [8]A3; var a4: [8]A4; var nest: [4][2]A1; var sa1: []A1; var sa2: []A2; var sa3: []A3; var sa4: []A4; var pa1: *A1; var pa2: *A2; var pa3: *A3; var pa4: *A4;\nvar g0: i32 = 5; var g1: u32 = 77; var acc: i32; var st: S; var arr: [16]i32; var bytes: [16]u8;\n' + T.join('\n') + '\nfn main(args: []str) -> i32 {\nsa1 = a1; sa2 = a2; sa3 = a3; sa4 = a4; pa1 = &a1[0]; pa2 = &a2[0]; pa3 = &a3[0]; pa4 = &a4[0];\n' + main.t + '\n' + dumpT.join('\n') + '\nreturn 0;\n}\n',
    j: 'let out = [], g0 = 5, g1 = 77, acc = 0; const st = { d: 0, f: new Float64Array(4) }, arr = new Int32Array(16), bytes = new Uint8Array(16), mk = (n, f) => Array.from({ length: n }, f), a1 = mk(8, () => ({ v: 0 })), a2 = mk(8, () => ({ v: 0, u: 0 })), a3 = mk(8, () => ({ v: 0 })), a4 = mk(8, () => ({ d: 0 })), nest = mk(4, () => mk(2, () => ({ v: 0 })));\n' + J.join('\n') + '\n' + main.j + '\n' + dumpJ.join('\n') + '\nreturn out;'
  };
}
var good = 0;
for (var n = 0; n < N; n++) {
  s = Math.imul(seed + n, 2654435761) >>> 0; var p = gen(), want, got, r = null;
  want = new Function(p.j)().map(function (x) { return x === '-0' ? '0' : x; }).join('\n');
  var modes = [[{}, {}], [{ noinline: true }, n % 4 === 0 ? { check: true } : {}]];
  if (n % 3 === 0) modes.push([{ look: true }, n % 2 === 0 ? { check: true } : {}]);
  for (var m = 0; m < modes.length; m++) {
    try { r = U.run(C.compile('z.tlw', Object.assign({ cache: true, extra: { 'z.tlw': p.t } }, modes[m][0])), Object.assign({ limit: 30000, ram: 32 << 20 }, modes[m][1])); got = r.out.trim(); if (r.error) got += '\n' + r.error + '\n' + r.trace.join('\n'); } catch (e) { got = e.stack; }
    if (got !== want) {
      var a = want.split('\n'), b = got.split('\n'), i = 0; while (a[i] === b[i]) i++;
      console.log('MISMATCH program ' + (seed + n) + ' mode ' + m + ' line ' + (i + 1) + ': want ' + a[i] + ', got ' + b.slice(i, i + 4).join(' / '));
      if (process.env.FUZZ_SAVE) { require('fs').writeFileSync('build/fuzz.tlw', p.t); require('fs').writeFileSync('build/fuzz.js', p.j); }
      console.log('ok ' + good); process.exit(1);
    }
  }
  good++;
}
console.log('ok ' + good);
