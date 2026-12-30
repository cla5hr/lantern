'use strict';
// Programs made for a debugger (tlw build --look): both compilers write the same bytes, the data for the debugger can be read and says
// what is true, and without --look nothing of it is there.
var L = require('./self_lib.js'), K = require('../../toolchain/look.js'), C = require('../../toolchain/compile.js'), HINT = 0x99, same = 0, sums = { rows: 0, vars: 0, types: 0 }, wrong = [];
function check(good, what) { if (!good && wrong.length < 20) wrong.push(what); if (!good) process.exitCode = 1; }
var files = L.sources('tests/lang/ok').concat(L.sources('share/tallow/examples'), L.sources('share/tallow/new'), ['tests/lang/self_twins/main.tlw', 'bin/tlw.tlw', 'bin/sh.tlw', 'apps/editor.tlw', 'apps/chess/main.tlw']);
files.forEach(function (f) {
  var t = L.theirs(f, { look: true }), m = L.mine(f, ['--look']), plain = L.theirs(f).data;
  if (t.data && m.data && t.data.equals(m.data)) same++; else { check(false, f + ': ' + (t.data && m.data ? L.differ(m.data, t.data, f, { look: true }) : (t.text || '') + (m.text || ''))); return; }
  check(plain.readInt32LE(28) === 0, f + ': something for a debugger in an ordinary program');
  var n = t.data.readInt32LE(28), code = 32, u = K.unpack(t.data.subarray(t.data.length - n));
  check(n > 0 && u.rest === 0, f + ': ' + u.rest + ' bytes too many');
  function word(at) { return t.data.readUInt32LE(code + at); }
  u.types.forEach(function (x) { sums.types++; check((x.to === undefined || x.to < u.types.length) && (x.fields || []).every(function (y) { return y.t < u.types.length && y.off + u.types[y.t].size <= x.size; }), f + ': type ' + x.name); });
  u.functions.forEach(function (x) {
    check(x.off + x.size <= t.data.readInt32LE(4) && x.ra < x.frame && x.ready <= x.size, f + ': place of ' + x.name);
    check(x.own === 0 || u.files[x.file].own === 1, f + ': ' + x.name + ' is not the user\'s');
    var hints = 0, at = 0;
    x.vars.forEach(function (v, i) { sums.vars++; check(v.up <= i && v.off + (v.ref ? 4 : u.types[v.t].size) <= x.frame, f + ': ' + x.name + ', ' + v.name); });
    x.rows.forEach(function (r) {
      sums.rows++;
      check(r.at >= at && r.at < x.size && r.file < u.files.length && r.line > 0 && r.vis <= x.vars.length, f + ': a row of ' + x.name); at = r.at;
      if (r.vis >= 0) { hints++; check(word(x.off + r.at) >>> 0 === ((8 << 18 | HINT) >>> 0) && r.line >= x.line && r.line <= x.end, f + ': no statement at ' + x.name + ' + ' + r.at); }
    });
    if (x.own && x.rows.length) check(hints > 0, f + ': nothing to stop at in ' + x.name);
  });
  u.globals.forEach(function (g) { check(u.files[g.file].own === 1 && g.off + u.types[g.t].size <= t.data.readInt32LE(8) + t.data.readInt32LE(12), f + ': global ' + g.name); });
});
// one small program, looked at closely
var src = 'import "lib/std.tlw";\nenum Mood { Glad = -2, Sad }\nstruct P { x: i32, m: Mood, next: *P }\nvar all: Vec<P>;\nfn add(p: P, k: u8) -> i32 {\n    var s = p.x;\n    for i in 0..k {\n        let t = i * 2;\n        s += t;\n    }\n    { let s = 1.5; println(s); }\n    return s;\n}\nfn main(args: []str) -> i32 { all.push(P { x: 4 }); return add(all.data[0], 3); }\n';
var img = C.compile('z.tlw', { look: true, extra: { 'z.tlw': src } }), u = K.unpack(Buffer.from(img.look)), f = u.functions.filter(function (x) { return x.name === 'add'; })[0];
function seen(line) { var r = f.rows.filter(function (r) { return r.vis >= 0 && r.line === line; })[0], out = [], v = r.vis; while (v) { v = f.vars[v - 1]; out.push(v.name + ': ' + u.types[v.t].name); v = v.up; } return out.reverse().join(', '); }
[[6, 'p: P, k: u8'], [8, 'p: P, k: u8, s: i32, i: i32'], [9, 'p: P, k: u8, s: i32, i: i32, t: i32'], [11, 'p: P, k: u8, s: i32'], [12, 'p: P, k: u8, s: i32']].forEach(function (x) { check(seen(x[0]) === x[1], 'line ' + x[0] + ' sees ' + seen(x[0])); });
check(u.types.some(function (t) { return t.k === 'e' && t.name === 'Mood' && JSON.stringify(t.vals) === '[["Glad",-2],["Sad",-1]]'; }), 'the enum');
check(u.globals.length === 1 && u.globals[0].name === 'all' && u.types[u.globals[0].t].name === 'Vec<P>', 'the global');
wrong.forEach(function (w) { console.log('WRONG ' + w); });
console.log('for debuggers: ' + same + ' of ' + files.length + ' programs the same bytes from both compilers; ' + sums.rows + ' rows, ' + sums.vars + ' variables, ' + sums.types + ' types' + (process.exitCode ? ', FAILURES' : ' in order'));
