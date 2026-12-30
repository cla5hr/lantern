'use strict';
// Runs modules in Flit and in Node and compares every result. A case is { name, bytes, calls }; both sides run the same script (JUDGE).
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), image = null, count = 0;
function lit(v) { return typeof v === 'bigint' ? v + 'n' : Object.is(v, -0) ? '-0' : String(v); }
var JUDGE = `
var _dv = new DataView(new ArrayBuffer(8));
function _show(v) { if (Array.isArray(v)) return '[' + v.map(_show).join() + ']'; if (typeof v === 'number') return v !== v ? 'nan' : Object.is(v, -0) ? '-0' : String(v); return typeof v === 'bigint' ? v + 'n' : typeof v === 'function' ? 'function' : String(v); }
function _why(e) {
  if (!(e instanceof Error)) return 'thrown ' + String(e);
  if (e instanceof RangeError) return 'RangeError';
  var m = e.message, n = e instanceof WebAssembly.RuntimeError ? 'trap ' : e instanceof WebAssembly.CompileError ? 'compile ' : e instanceof WebAssembly.LinkError ? 'link ' : e.name;
  if (n !== 'trap ') return n;
  return n + (/unreachable/.test(m) ? 'unreachable' : /by zero/.test(m) ? 'zero' : /overflow|unrepresentable$/.test(m) && !/float/.test(m) ? 'overflow' : /float unrep|does not fit/.test(m) ? 'number' : /null function|signature|empty place|another type/.test(m) ? 'function' : /table|element/.test(m) ? 'table' : /memory|data/.test(m) ? 'memory' : m);
}
function _bytes(t) { var b = new Uint8Array(t.length / 2); for (var i = 0; i < b.length; i++) b[i] = parseInt(t.substr(i * 2, 2), 16); return b; }
function _sum(b) { var a = new Int32Array(b), h = 0; for (var i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619) + 1 | 0; return h + '/' + b.byteLength; }
function _run(hex, calls, bits) {
  var log = [], e = { i0: function (a, b) { log.push('i0', a, b); return a + (b === b ? b / 2 : 1); }, i1: function (a) { log.push('i1', a); return a * 3n; }, i2: function () { log.push('i2'); for (var i = 0; i < arguments.length; i++) log.push(arguments[i]); return arguments[1] + 0.5; }, i3: function (a) { log.push('i3', a); if (a === 77) throw 'seventy-seven'; } };
  var x; try { x = new WebAssembly.Instance(new WebAssembly.Module(_bytes(hex)), { e: e }).exports; } catch (z) { print('not started: ' + _why(z)); return; }
  calls.forEach(function (c) { var r; try { r = _show(x[c[0]].apply(null, c[1])); } catch (z) { r = _why(z); } if (log.length > 60) log.length = 60; print(c[0] + ' ' + r + (log.length ? ' log ' + log.map(_show).join() : '')); log.length = 0; });
  var g = Object.keys(x).filter(function (k) { return x[k] instanceof WebAssembly.Global; }).map(function (k) { return k + '=' + _show(x[k].value); }); if (g.length) print(g.join(' '));
  if (x.mem) print('mem ' + _sum(x.mem.buffer));
}
`;
exports.JUDGE = JUDGE;
exports.source = function (c) { return '_run("' + Buffer.from(c.bytes).toString('hex') + '", [' + c.calls.map(function (k) { return '["' + k[0] + '", [' + k[1].map(lit).join() + ']]'; }).join() + ']);'; };
// parts: [{name, src}] → Map name → output; opts: { flags, check, interp, limit }
exports.flit = function (parts, opts) {
  opts = opts || {}; if (!image) image = require('../../toolchain/compile.js').compile('bin/flit.tlw');
  fs.mkdirSync(path.join(ROOT, 'build/tmp-core'), { recursive: true });
  var tmp = 'build/tmp-core/wasm-' + process.pid + '-' + count++ + '.txt', chunks = [], got = new Map();
  fs.writeFileSync(path.join(ROOT, tmp), parts.map(function (p) { return '//# ' + p.name + '\n' + JUDGE.trim() + '\n' + p.src + '\n'; }).join(''));
  var r = require('../../host/usermode.js').run(image, { root: ROOT, args: (opts.flags || []).concat(['--parts', tmp]), check: opts.check, interp: opts.interp, limit: opts.limit || 50000, out: function (b) { chunks.push(Buffer.from(b)); }, log: function (b) { chunks.push(Buffer.from(b)); } });
  fs.unlinkSync(path.join(ROOT, tmp));
  Buffer.concat(chunks).toString('utf8').split(/^== /m).slice(1).forEach(function (p) { var i = p.indexOf('\n'); got.set(p.slice(0, i), p.slice(i + 1)); });
  if (r.error) got.error = r.error + r.trace.slice(0, 12).map(function (l) { return '\n    at ' + l; }).join('');
  got.ms = r.ms; return got;
};
exports.node = function (src) {
  var out = '', vm = require('vm'), ctx = vm.createContext({ print: function (x) { out += x + '\n'; }, WebAssembly: undefined });
  vm.runInContext('delete globalThis.WebAssembly', ctx); ctx = vm.createContext({ print: ctx.print });
  try { vm.runInContext(JUDGE + src, ctx, { timeout: 20000 }); } catch (e) { out += 'Uncaught ' + e + '\n'; }
  return out;
};
exports.compare = function (parts, opts) {
  var got = exports.flit(parts, opts), bad = [];
  parts.forEach(function (p) { if (p.want === undefined) p.want = exports.node(p.src); var g = got.get(p.name); if (g !== p.want) bad.push({ name: p.name, node: p.want, flit: g === undefined ? '(did not run)' : g }); });
  bad.error = got.error; bad.ms = got.ms; return bad;
};
exports.show = function (b) { var w = b.node.split('\n'), g = b.flit.split('\n'), out = '--- ' + b.name, n = 0; for (var i = 0; i < Math.max(w.length, g.length) && n < 3; i++) if (w[i] !== g[i]) { out += '\n  node: ' + String(w[i]).slice(0, 300) + '\n  flit: ' + String(g[i]).slice(0, 300); n++; } return out; };
