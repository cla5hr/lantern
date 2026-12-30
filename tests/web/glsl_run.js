// Runs shaders the way Moth does, but in Node: tests/web/glsl_tool.tlw makes the modules, WebAssembly of Node runs them. For glsl.test.js and by hand:
//   node tests/web/glsl_run.js FILE      prints what a pixel shader gives for a few pixels
'use strict';
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), image = null, count = 0;
exports.build = function (list, opts) {          // list: [{stage: 'v' or 'p', text, modes}] → the lines of the tool
  opts = opts || {}; if (!image) image = require('../../toolchain/compile.js').compile('tests/web/glsl_tool.tlw');
  var dir = 'build/tmp-glsl', file = dir + '/s' + process.pid + '-' + count++ + '.txt', chunks = [];
  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), list.map(function (s) { return '%%% ' + s.stage + ' ' + (s.modes || []).join(' ') + '\n' + s.text + '\n'; }).join(''), 'latin1');
  var end; try { end = require('../../host/usermode.js').run(image, { root: ROOT, args: [file], check: opts.check, interp: opts.interp, limit: opts.limit || 50000, out: function (b) { chunks.push(Buffer.from(b)); }, log: function (b) { chunks.push(Buffer.from(b)); } }); }
  finally { fs.unlinkSync(path.join(ROOT, file)); }
  var text = Buffer.concat(chunks).toString();
  if (end.code !== 0) text += '\n' + (end.error || 'ended with ' + end.code) + ' ' + JSON.stringify(end.trace).slice(0, 600);
  return text.trim().split('\n').map(function (l) { try { return JSON.parse(l); } catch (e) { return { ok: false, log: l, broken: true }; } });
};
// A module made to run. set: {uniform: [numbers]}; textures: [{w, h, px: [Uint8Array, one for each level]}]
exports.load = function (r, set, textures) {
  var mem = new WebAssembly.Memory({ initial: 40 }), m = new WebAssembly.Module(Buffer.from(r.hex, 'hex')), f = new Float64Array(mem.buffer), w = new Int32Array(mem.buffer), at = 1 << 20;
  r.uniforms.forEach(function (u) { var v = (set || {})[u[0]]; if (v) for (var i = 0; i < u[2]; i++) { if (u[3] === 1 || u[3] >= 2 && u[3] <= 4 || u[3] >= 13 && u[3] <= 15) f[u[1] / 8 + i] = v[i]; else w[u[1] / 4 + i * 2] = v[i]; } });
  (textures || []).forEach(function (t, k) {
    var p = (128 + k * 80) / 4; w[p] = t.px.length; w[p + 1] = t.w; w[p + 2] = t.h;
    t.px.forEach(function (px, l) { w[p + 4 + l] = at; new Uint8Array(mem.buffer).set(px, at); at += px.length + 7 & -8; });
  });
  var inst = new WebAssembly.Instance(m, { m: { m: mem } });
  return { mem: mem, f: f, w: w, run: inst.exports.run };
};
// n pixels from x, y on. planes: for each number of the varyings [value at 0,0; more for each pixel to the right; more up]; W: the same for 1/w. → [[r, g, b, a] of 0 … 255 or null if discarded]
exports.pixels = function (r, o) {
  var c = exports.load(r, o.set, o.textures), T = 65536, S = 60000, n = o.n || 4, k;
  c.w.set([o.x || 0, o.y || 0, n, T, 70000, 90000], S / 4); c.w[T / 4] = o.front === false ? 0 : 1;
  c.f.set(o.W || [1, 0, 0], T / 8 + 1); c.f.set(o.Z || [0.5, 0, 0], T / 8 + 4);
  for (k = 0; k < (o.planes || []).length; k++) c.f.set(o.planes[k], T / 8 + 7 + k * 3);
  c.run(S, 1);
  var out = [], b = new Uint8Array(c.mem.buffer);
  for (k = 0; k < n; k++) out.push(r.discards && !c.w[90000 / 4 + k] ? null : Array.from(b.subarray(70000 + k * 4, 70004 + k * 4)));
  return out;
};
// vertices: [[numbers of all attributes, four for each slot], …] → [{pos, size, out}]
exports.vertices = function (r, o) {
  var c = exports.load(r, o.set, o.textures), slots = r.attributes.reduce(function (a, x) { return a + (x[3] >= 13 ? x[3] - 11 : 1); }, 0), nv = r.varyings.reduce(function (a, x) { return Math.max(a, x[1] + x[2]); }, 0);
  o.vertices.forEach(function (v, i) { c.f.set(v, 65536 / 8 + i * slots * 4); });
  c.run(65536, 131072, o.vertices.length);
  return o.vertices.map(function (v, i) { var p = 131072 / 8 + i * (5 + nv); return { pos: Array.from(c.f.subarray(p, p + 4)), size: c.f[p + 4], out: Array.from(c.f.subarray(p + 5, p + 5 + nv)) }; });
};
if (require.main === module) {
  var r = exports.build([{ stage: 'p', text: fs.readFileSync(process.argv[2], 'utf8'), modes: process.argv.slice(3) }])[0];
  if (!r.ok) console.log(r.log); else { console.log('nodes', r.nodes, 'bytes', r.hex.length / 2, JSON.stringify(r.uniforms), JSON.stringify(r.varyings)); console.log(JSON.stringify(exports.pixels(r, { x: 3, y: 5, planes: [[0.1, 0.05, 0.01], [0.2, 0.01, 0.05], [0.3, 0, 0], [0.4, 0, 0], [0.5, 0, 0], [0.6, 0, 0], [0.7, 0, 0], [0.8, 0, 0]] }))); }
}
