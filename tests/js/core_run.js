'use strict';
// Runs JavaScript snippets in Flit and in Node and compares what they print. One Flit process runs many snippets,
// each in a new engine (bin/flit.tlw --parts).
var fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
var TMP = 'build/tmp-core/run-' + process.pid + '.txt', image = null;
exports.compile = function (file, extra) { return image = require('../../toolchain/compile.js').compile(file || 'bin/flit.tlw', { extra: extra }); };
// A file of snippets: "//# name" lines start a new one
exports.parts = function (text) {
  return text.replace(/\r\n/g, '\n').split(/^\/\/# /m).slice(1).map(function (p) { var i = p.indexOf('\n'); return { name: p.slice(0, i).trim(), src: p.slice(i + 1) }; });
};
// opts: {check, collect, interp, jit, limit}. Returns {name: output}, and .error if the engine itself broke
exports.flit = function (parts, opts) {
  opts = opts || {}; if (!image) exports.compile();
  fs.mkdirSync(path.join(ROOT, 'build/tmp-core'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, TMP), parts.map(function (p) { return '//# ' + p.name + '\n' + p.src.replace(/\n?$/, '\n'); }).join(''));
  var chunks = [], got = new Map(), names = (opts.collect ? ['--collect'] : []).concat(opts.jit ? ['--jit'] : []).concat(['--parts', TMP]);
  var r = require('../../host/usermode.js').run(image, { root: ROOT, args: names, check: opts.check, interp: opts.interp, limit: opts.limit || 50000, out: function (b) { chunks.push(Buffer.from(b)); }, log: function (b) { chunks.push(Buffer.from(b)); } });
  fs.unlinkSync(path.join(ROOT, TMP));
  Buffer.concat(chunks).toString('utf8').split(/^== /m).slice(1).forEach(function (p) { var i = p.indexOf('\n'); got.set(p.slice(0, i), p.slice(i + 1)); });
  if (r.error) got.error = r.error + r.trace.slice(0, 12).map(function (l) { return '\n    at ' + l; }).join('');
  got.ms = r.ms;
  return got;
};
exports.node = function (src, again) {
  var out = '', ctx = vm.createContext({ out_: function (s) { out += s + '\n'; } }, { microtaskMode: 'afterEvaluate' });
  // print belongs to the context: jobs run in the queue of the function's own realm
  vm.runInContext('(function (o) { delete globalThis.out_; var S = String, D = Object.defineProperty, P = Promise, R = P.resolve, T = P.prototype.then; function def(n, v) { D(globalThis, n, { value: v, writable: true, configurable: true, enumerable: false }); } def("print", function print() { var r = ""; for (var i = 0; i < arguments.length; i++) r += (i ? " " : "") + S(arguments[i]); o(r); }); def("console", { log: print }); def("queueMicrotask", function queueMicrotask(f) { T.call(R.call(P), function () { f(); }); }); })(out_)', ctx);
  try { vm.runInContext(src, ctx, { filename: 'test.js', timeout: 30000 }); }
  catch (e) {
    if ((again | 0) < 2 && /^Script execution timed out/.test(e && e.message)) return exports.node(src, (again | 0) + 1);     // the computer was asleep or very busy; these scripts take milliseconds
    out += 'Uncaught ' + (e && typeof e === 'object' ? (e.name ? String(e) : '#<Object>') : String(e)) + '\n';
  }
  return out;
};
// Compares; returns a list of {name, src, node, flit}
exports.compare = function (parts, opts) {
  var got = exports.flit(parts, opts), bad = [];
  parts.forEach(function (p) { var w = exports.node(p.src), g = got.get(p.name); if (g !== w) bad.push({ name: p.name, src: p.src, node: w, flit: g === undefined ? '(did not run)' : g }); });
  bad.error = got.error; bad.ms = got.ms;
  return bad;
};
exports.show = function (b, most) {
  var w = b.node.split('\n'), g = b.flit.split('\n'), out = '--- ' + b.name;
  for (var i = 0, n = 0; i < Math.max(w.length, g.length) && n < (most || 4); i++) if (w[i] !== g[i]) { out += '\n  node: ' + w[i] + '\n  flit: ' + g[i]; n++; }
  return out;
};
