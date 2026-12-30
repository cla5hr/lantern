// Shaders (moth/glsl_read.tlw, moth/glsl_code.tlw): what is accepted and refused, what a pixel shader gives, random programs against the same in JavaScript, damaged ones.
// node tests/web/glsl.test.js [how many random programs] [from which seed]
'use strict';
var G = require('./glsl_run.js'), R = require('./glsl_rand.js'), H = R.H, bad = 0, checks = 0, fails = 0;
function check(name, ok, more) { checks++; if (!ok) { fails++; console.log('FAILED ' + name + (more ? '\n  ' + more : '')); } }
var P = 'precision mediump float;\n';

// ---- mistakes: text, stage, what the message says ------------------------------------------------------------------------------------------
var WRONG = [
  ['void main() { int a = 1.0; }', "0:1: '=' : can't convert from 'float' to 'int'"], ['void main() { float a = 1.0; }', 'no precision was given for float'], [P + 'void main() { gl_FragColor = foo; }', "0:2: 'foo' : undeclared identifier"],
  [P + 'void main() { gl_FragColor = vec4(1.0) }', "0:2: '}' : syntax error, ';' expected"], ['void f() {}\nvoid f() {}\nvoid main() {}', "0:2: 'f' : this function has a body already"], ['void a(); void b() { a(); } void a() { b(); } void main() { a(); }', 'calls itself'],
  ['void main() { for (int i = 0; i < 9; i++) { i = 2; } }', "'i' : the counter of a loop can't be changed inside it"], ['void main() { while (true) {} }', 'not allowed in WebGL'], ['void main() { for (int i = 0; i < 9; ) {} }', 'must change after each round'], ['int n; void main() { for (int i = 0; i < n; i++) {} }', 'compare the counter with a constant'],
  ['#if 1 +\nvoid main() {}\n#endif', 'the condition ends too early'], ['#if 1\nvoid main() {}', '#endif is missing'], ['#else\nvoid main() {}', 'there is no #if before it'], ['#error too bad', "'#error' : too bad"], ['#version 300 es\nvoid main() {}', '#version'], ['#extension GL_none : require\nvoid main() {}', "'GL_none' : unknown extension"], ['#foo\nvoid main() {}', 'unknown directive'],
  ['void main() { 1 = 2; }', "can't be written to"], ['/* x', 'comment without end'], ['uniform int u; void main() { u = 1; }', "'u' : can't modify a uniform"], [P + 'varying float v; void main() { v = 1.0; }', "can't modify this"], ['const int c = 1; void main() { c++; }', "'c' : can't modify a const"], [P + 'uniform float u; void main() { const float c = u; }', 'the value must be constant'],
  [P + 'void main() { vec2 a; a.z = 1.0; }', "'z' : no such component"], [P + 'void main() { vec2 a; a.xx = vec2(1.0); }', 'a component named twice'], [P + 'void main() { vec3 a = vec3(1.0, 2.0); }', 'not enough data'], [P + 'void main() { vec2 a = vec2(1.0, 2.0, 3.0); }', 'too many arguments'], [P + 'void main() { mat2 a = mat2(1.0) * vec3(1.0); }', "no operation '*' takes 'mat2' and 'vec3'"],
  ['void main() { int a[2]; a[2] = 1; }', 'index out of range'], ['void main() { int a[0]; }', 'must be more than 0'], ['uniform int n; void main() { int a[n]; }', 'must be a constant int'], ['void main() { int a[2]; int b[2]; a = b; }', "arrays can't be assigned"], ['void main() { int a; int a; }', "'a' : redefinition"], ['void main() { sampler2D s; }', 'samplers must be uniform'],
  ['attribute float a; void main() {}', 'only in a vertex shader'], ['void main() { int a = 5 % 2; }', "'%' : reserved operator"], ['void main() { int a = 5 & 2; }', "'&' : reserved operator"], ['int gl_x; void main() {}', 'belong to the language'], ['int a__b; void main() {}', 'belong to the language'], ['int class; void main() {}', "'class' : reserved word"], ['int main() { return 1; }', 'must be void main()'], ['void f() {}', 'there is no function main'],
  [P + 'float f(float x) { return x; } void main() { f(1); }', "'f' : no function of this name takes (int)"], [P + 'void main() { float a = sin(1); }', "'sin' : no function of this name takes (int)"], ['void main() { foo(); }', "'foo' : no such function ()"], ['void f(); void main() { f(); }', 'it has no body'], ['int f() { return; } void main() {}', 'must return a value'], ['void main() { break; }', 'only inside of a loop'], ['void main() { if (1) {} }', 'a bool expected'],
  ['struct S { int a; int a; }; void main() {}', 'two fields of this name'], ['struct S { int a; }; void main() { S s = S(1.0); }', "don't fit the fields"], ['struct S { int a; }; void main() { S s; s.b = 1; }', 'no such field'], ['#define F(x) x\nvoid main() { int a = F(1, 2); }', 'another number of arguments'], ['void main() { int a = 08x; }', 'bad number'], ['void main() { \u00e4 }', 'a character that has no meaning here'], [P + 'void main() { float x = dFdx(1.0); }', 'needs #extension GL_OES_standard_derivatives'],
  [P + 'void main() { gl_FragColor = vec4(1.0); gl_FragData[0] = vec4(1.0); }', "can't be used together"], ['void main() {', 'end of the text'], ['', 'there is no function main'], ['void main() { discard; }', 'only in a fragment shader', 'v'], ['invariant foo; void main() {}', 'undeclared identifier'], ['void main() { int x = true ? 1 : 2.0; }', "'?:'"], ['uniform sampler2D s[2]; uniform int i; ' + P + 'void main() { gl_FragColor = texture2D(s[i], vec2(0.0)); }', 'a sampler must be chosen by a constant index']
];
var list = G.build(WRONG.map(function (w) { return { stage: w[2] || 'p', text: w[0] }; }));
WRONG.forEach(function (w, i) { var r = list[i] || {}; check('mistake: ' + w[0], r.ok === false && (r.log || '').indexOf(w[1]) >= 0, r.ok ? 'accepted' : r.log); });

// ---- pixels ---------------------------------------------------------------------------------------------------------------------------------------
var tex = { w: 4, h: 4, px: [new Uint8Array(64), new Uint8Array(16), new Uint8Array(4)] }, rnd = R.rng(5);
tex.px.forEach(function (p) { for (var i = 0; i < p.length; i++) p[i] = rnd(256); });
function texel(t, l, x, y, c) { var w = Math.max(1, t.w >> l), h = Math.max(1, t.h >> l); return t.px[l][(y * w + x) * 4 + c]; }
function wrap(i, n, m) { if (m === 1) return Math.min(Math.max(i, 0), n - 1); var k = ((i % n) + n) % n; if (m === 0) return k; return (Math.floor(i / n) & 1) ? n - 1 - k : k; }
function near(t, l, u, v, m) { var w = Math.max(1, t.w >> l), h = Math.max(1, t.h >> l), r = []; for (var c = 0; c < 4; c++) r.push(texel(t, l, wrap(Math.floor(u * w), w, m & 3), wrap(Math.floor(v * h), h, m >> 2 & 3), c)); return r; }
function soft(t, l, u, v, m) { var w = Math.max(1, t.w >> l), h = Math.max(1, t.h >> l), x = u * w - 0.5, y = v * h - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, r = []; for (var c = 0; c < 4; c++) { var s = 0; [[0, 0, (1 - f) * (1 - g)], [1, 0, f * (1 - g)], [0, 1, (1 - f) * g], [1, 1, f * g]].forEach(function (q) { s += q[2] * texel(t, l, wrap(i + q[0], w, m & 3), wrap(j + q[1], h, m >> 2 & 3), c); }); r.push(s); } return r; }
function close(a, b, by) { return a.length === b.length && a.every(function (p, i) { return p === b[i] || p && b[i] && p.every(function (x, k) { return Math.abs(x - b[i][k]) <= by; }); }); }
var LOOK = [], u0 = -1.13, du = 0.171, v0 = 0.37, dv = 0.093;                     // coordinates change by du for each pixel to the right, by dv for each one up
[0, 1, 2].forEach(function (s) { [0, 1, 2].forEach(function (t) { [0, 48].forEach(function (f) { LOOK.push(s | t << 2 | f); }); }); });
list = G.build(LOOK.map(function (m) { return { stage: 'p', modes: [m], text: P + 'varying vec2 v; uniform sampler2D t; void main() { gl_FragColor = texture2D(t, v); }' }; }));
LOOK.forEach(function (m, i) {
  var got = G.pixels(list[i], { n: 24, x: 0, y: 2, textures: [tex], planes: [[u0, du, 0], [v0, 0.05, dv]] }), want = [];
  for (var x = 0; x < 24; x++) want.push((m & 48 ? soft : near)(tex, 0, u0 + du * x, v0 + 0.05 * x + dv * 2, m).map(Math.round));
  check('texture, mode ' + m, close(got, want, m & 48 ? 2 : 0), JSON.stringify(got) + '\n  ' + JSON.stringify(want));
});
// smaller pictures: the level follows from the steps
[[0.1, 0], [0.25, 0], [0.5, 1], [0.6, 1.26], [1, 2], [3, 2]].forEach(function (q) {
  var ms = [64, 112, 128, 176], l = G.build(ms.map(function (m) { return { stage: 'p', modes: [m | 1 | 4], text: P + 'varying vec2 v; uniform sampler2D t; void main() { gl_FragColor = texture2D(t, v); }' }; }));
  ms.forEach(function (m, i) {
    var got = G.pixels(l[i], { n: 1, textures: [tex], planes: [[0.3, q[0], 0], [0.6, 0, q[0]]] })[0], how = m & 32 ? soft : near, lod = Math.max(0, Math.min(2, Math.log2(q[0] * 4))), a = Math.floor(lod), f = lod - a;
    var want = (m >> 6 === 1 ? how(tex, Math.round(lod), 0.3, 0.6, 5) : how(tex, a, 0.3, 0.6, 5).map(function (z, c) { return f ? z * (1 - f) + how(tex, a + 1, 0.3, 0.6, 5)[c] * f : z; })).map(Math.round);
    if (lod > 0) check('mipmaps, mode ' + m + ', step ' + q[0], close([got], [want], 2), JSON.stringify(got) + ' ' + JSON.stringify(want));
  });
});
var cube = { w: 2, h: 2, px: [new Uint8Array(384)] }; for (var i = 0; i < 24; i++) cube.px[0].set([i * 10, 255 - i * 10, 7, 255], (i >> 2) * 64 + (i & 3) * 4);          // each side begins at a multiple of 64
var DIR = [[1, 0.5, 0.25], [-1, 0.5, 0.25], [0.5, 1, 0.25], [0.5, -1, 0.25], [0.5, 0.25, 1], [0.5, 0.25, -1], [2, -1, -1]], FACE = [[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 1, 0], [4, 1, 0], [5, 0, 0], [0, 1, 1]];      // face, column, row: worked out by hand from the table of the standard
var c = G.build([{ stage: 'p', modes: [5], text: P + 'varying vec3 v; uniform samplerCube t; void main() { gl_FragColor = textureCube(t, v); }' }, { stage: 'p', modes: [-1], text: P + 'uniform sampler2D t; void main() { gl_FragColor = texture2D(t, vec2(0.5)); }' },
  { stage: 'p', text: P + 'varying float v; void main() { if (v > 0.35 && v < 0.55) discard; gl_FragColor = vec4(v, gl_FragCoord.xy / 10.0, gl_FragCoord.z); }' },
  { stage: 'p', text: '#extension GL_OES_standard_derivatives : enable\n' + P + 'varying vec2 v; void main() { float a = v.x * v.x; a += v.y; gl_FragColor = vec4(dFdx(a), dFdy(a), fwidth(a) * 0.5, dFdx(v.y) + 0.5); }' },
  { stage: 'p', text: P + 'varying vec2 v; void main() { gl_FragColor = gl_FrontFacing ? vec4(v, 0.0, 1.0) : vec4(0.0, 0.0, 1.0, 2.0); }' }, { stage: 'p', text: P + 'void main() { gl_FragData[0] = vec4(0.2, -1.0, 3.0, 0.5); }' }, { stage: 'p', text: 'void main() {}' },
  { stage: 'p', modes: [0, 0], text: P + 'uniform sampler2D t[2]; void main() { vec4 s = vec4(0.0); for (int i = 0; i < 2; i++) s += texture2D(t[i], vec2(0.1)); gl_FragColor = s; }' }]);
DIR.forEach(function (d, i) { var f = FACE[i], k = (f[0] * 4 + f[2] * 2 + f[1]) * 10; check('cube ' + d, close(G.pixels(c[0], { n: 1, textures: [cube], planes: d.map(function (x) { return [x, 0, 0]; }) }), [[k, 255 - k, 7, 255]], 0), JSON.stringify(G.pixels(c[0], { n: 1, textures: [cube], planes: d.map(function (x) { return [x, 0, 0]; }) })) + ' ' + k); });
check('no complete texture: black', close(G.pixels(c[1], { n: 1, textures: [tex] }), [[0, 0, 0, 255]], 0));
check('discard, gl_FragCoord', close(G.pixels(c[2], { n: 4, x: 2, y: 3, Z: [0.2, 0, 0], planes: [[0.1, 0.1, 0]] }), [[77, 64, 89, 51], null, null, [153, 140, 89, 51]], 1), JSON.stringify(G.pixels(c[2], { n: 4, x: 2, y: 3, Z: [0.2, 0, 0], planes: [[0.1, 0.1, 0]] })));
check('derivatives', close(G.pixels(c[3], { n: 2, planes: [[0.5, 0.1, 0], [0.2, 0, 0.3]] }), [[28, 77, 52, 128], [33, 77, 55, 128]], 1), JSON.stringify(G.pixels(c[3], { n: 2, planes: [[0.5, 0.1, 0], [0.2, 0, 0.3]] })));
check('perspective', close(G.pixels(c[4], { n: 3, W: [1, 0.5, 0], planes: [[0.5, 0.25, 0], [0.2, 0.7, 0]] }), [[128, 51, 0, 255], [128, 153, 0, 255], [128, 204, 0, 255]], 0)); check('back side', close(G.pixels(c[4], { n: 1, front: false }), [[0, 0, 255, 255]], 0));
check('colours are cut to 0 … 1', close(G.pixels(c[5], { n: 1 }), [[51, 0, 255, 128]], 0)); check('nothing written', close(G.pixels(c[6], { n: 1 }), [[0, 0, 0, 0]], 0));
check('an array of textures', close(G.pixels(c[7], { n: 1, textures: [cube, cube] }), [[0, 255, 14, 255]], 0));

// ---- random programs --------------------------------------------------------------------------------------------------------------------------------------
var many = +process.argv[2] || 1200, from = +process.argv[3] || 0, good = 0, skipped = 0, texts = [];
for (var start = from; start < from + many; start += 200) {
  var ps = []; for (i = start; i < Math.min(start + 200, from + many); i++) ps.push(R.make(i, [15, 40, 90, 200][i & 3]));
  list = G.build(ps.map(function (p) { return { stage: 'v', text: p.text }; }));
  ps.forEach(function (p, k) {
    var r = list[k], x, inputs = [], V = [], rnd = R.rng(start + k + 99); texts.push(p.text);
    if (!r || !r.ok) { check('random ' + (start + k), false, r ? r.log : 'nothing came back'); return; }
    x = function () { return (rnd(2001) - 1000) / 250; };
    var set = { u0: [x(), x(), x(), x()], u1: Array.from({ length: 9 }, x), u2: [rnd(7)], u3: Array.from({ length: 9 }, x) };
    for (var q = 0; q < 3; q++) { var v = { a0: [x(), x(), x(), x()], a1: [x(), x(), x()], a2: [x(), x()], a3: [x()] }; inputs.push(v); V.push([].concat(v.a0, v.a1, 1, v.a2, 0, 1, v.a3, 0, 0, 1)); }
    var o = G.vertices(r, { set: set, vertices: V }), f = new Function('H', 'I', p.js);
    inputs.forEach(function (v, q) {
      H.bad = false; var w = f(H, Object.assign({}, set, v)), g = o[q];
      if (H.bad) { skipped++; return; }
      var got = [g.out.slice(0, 4), g.out.slice(4, 7), g.out.slice(7, 8), g.out.slice(8, 12), g.pos], ok = w.every(function (a, i) { return a.every(function (z, j) { return Math.abs(z - got[i][j]) <= 1e-6 * Math.max(1, Math.abs(z)); }); });
      if (ok) good++; else { fails++; if (bad++ < 3) console.log('FAILED random ' + (start + k) + '\n  want ' + JSON.stringify(w) + '\n  got  ' + JSON.stringify(got) + (p.text.length < 1500 ? '\n' + p.text : '')); }
    });
  });
}

// ---- the same modules in Flit, whose translation is its own: every bit must be the one Node gives ----------------------------------------------------------------------
var W = require('../js/wasm_run.js'), alike = 0;
var RUN = 'function go(hex, slots, set, n) { var b = new Uint8Array(hex.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(hex.substr(i * 2, 2), 16); var mem = new WebAssembly.Memory({ initial: 40 }), f = new Float64Array(mem.buffer), w = new Int32Array(mem.buffer), x = new WebAssembly.Instance(new WebAssembly.Module(b), { m: { m: mem } }), s = 12345; function rnd() { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((s >>> 8) % 2001 - 1000) / 250; }' +
  ' set.forEach(function (u) { for (var i = 0; i < u[1]; i++) if (u[2]) w[u[0] / 4 + i * 2] = 3; else f[u[0] / 8 + i] = rnd(); }); for (i = 0; i < slots * 4 * 6; i++) f[8192 + i] = rnd(); x.exports.run(65536, 131072, 6); var h = 0; for (i = 0; i < 6 * n * 2; i++) h = Math.imul(h ^ w[32768 + i], 16777619) + 1 | 0; return h; }\n';
for (start = from; start < from + Math.min(many, +process.argv[4] || 400); start += 100) {
  var ps2 = []; for (i = start; i < start + 100; i++) ps2.push({ stage: 'v', text: R.make(i + 50000, [15, 40, 90, 200][i & 3]).text });
  var src = RUN + G.build(ps2).map(function (r) { return 'print(go("' + r.hex + '", ' + r.attributes.reduce(function (a, x) { return a + (x[3] >= 13 ? x[3] - 11 : 1); }, 0) + ', ' + JSON.stringify(r.uniforms.map(function (u) { return [u[1], u[2], u[3] === 5]; })) + ', ' + (5 + r.varyings.reduce(function (a, x) { return Math.max(a, x[1] + x[2]); }, 0)) + '));'; }).join('\n');
  var x = W.node(src).trim().split('\n'), z = W.flit([{ name: 'p', src: src }], { limit: 100000 }), y = (z.get('p') || String(z.error)).trim().split('\n');
  x.forEach(function (l, k) { if (l === y[k]) alike++; else check('in Flit, random ' + (start + k + 50000), false, l + ' ' + y[k]); });
}
// ---- damaged ones: refused or not, a module that comes out must be a good one -------------------------------------------------------------------------------------
var WORDS = ['(', ')', '{', '}', ';', '[', ']', '.', ',', 'vec3', 'float', 'for', 'if', 'else', 'return', '1.0', '7', '*', '=', '+', 'main', 'const', 'uniform', '#if', '#define A(x) x\n', 'A(', '?', ':', '&&', '-', 'mat4', 'struct', 'discard', '/*', '\\\n', 'texture2D', 'sampler2D', 'in', 'out', '#', 'x0', 'r0', '99999999999', '1e999'], fine = 0, refused = 0, broken = [];
for (i = 0; i < Math.min(many, 1200); i++) { rnd = R.rng(i + from + 7); var t = texts[rnd(texts.length)].split(/(\s+|\b)/), n = 1 + rnd(4); if (t.length > 1500) t = texts[i % 4 * 0].split(/(\s+|\b)/); while (n--) { var k = rnd(t.length); if (rnd(3) === 0) t.splice(k, 1); else if (rnd(2)) t.splice(k, 0, ' ' + WORDS[rnd(WORDS.length)] + ' '); else t[k] = t[rnd(t.length)]; } broken.push(t.join('')); }
for (start = 0; start < broken.length; start += 300) {
  list = G.build(broken.slice(start, start + 300).map(function (t) { return { stage: 'v', text: t }; }));
  broken.slice(start, start + 300).forEach(function (t, k) {
    var r = list[k]; if (!r || r.broken) { check('damaged ' + (start + k), false, (r ? r.log.slice(-600) : 'nothing came back') + '\n' + t); return; }
    if (!r.ok) { refused++; if (!/^ERROR: 0:\d+: /.test(r.log)) check('message of ' + (start + k), false, r.log); return; }
    try { new WebAssembly.Module(Buffer.from(r.hex, 'hex')); fine++; } catch (e) { check('damaged ' + (start + k), false, e.message + '\n' + t); }
  });
}
console.log(fails ? fails + ' FAILED' : 'glsl: ' + checks + ' checks, ' + good + ' results of ' + many + ' random programs alike (' + skipped + ' undefined), ' + alike + ' modules alike in Flit, ' + broken.length + ' damaged ones: ' + refused + ' refused, ' + fine + ' still good');
process.exitCode = fails ? 1 : 0;
