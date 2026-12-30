'use strict';
// Convenience wrapper: source file -> linked image.
var fs = require('fs'), path = require('path');
var Program = require('./lower.js').Program, backend = require('./backend.js');
var ROOT = path.join(__dirname, '..');
var cache = new Map();   // with opts.cache: file contents, for test runs that compile hundreds of programs
// opts: {entry, extra: {path: text}, noinline, look, dump, log}
function compile(file, opts) {
  opts = opts || {};
  var rel = path.isAbsolute(file) ? path.relative(ROOT, file).replace(/\\/g, '/') : file.replace(/\\/g, '/');
  if (rel.indexOf('..') === 0) { // outside the project: treat its directory as an extra root
    var outside = path.dirname(path.resolve(file)); rel = path.basename(file);
  }
  var prog = new Program({
    read: function (p, binary) {
      if (opts.extra && opts.extra[p] !== undefined) return opts.extra[p];
      if (opts.cache && cache.has(p)) return cache.get(p);
      var got = find(p, binary); if (opts.cache) cache.set(p, got); return got;
    }
  });
  function find(p, binary) {
      var tries = [path.join(ROOT, p)]; if (outside) tries.unshift(path.join(outside, p));
      for (var i = 0; i < tries.length; i++) if (fs.existsSync(tries[i]) && fs.statSync(tries[i]).isFile()) return binary ? fs.readFileSync(tries[i]) : fs.readFileSync(tries[i], 'utf8').replace(/\r\n/g, '\n');
      return null;
  }
  var entry = opts.entry || 'rt_start'; prog.look = !!opts.look;
  try { prog.compile(rel, entry); }
  catch (e) { if (!(e instanceof RangeError)) throw e; e = new Error('error: ' + rel + ' is nested too deeply'); e.name = 'CompileError'; throw e; }
  var img = backend.build(prog, entry, opts);
  img.files = prog.files;
  return img;
}
module.exports = { compile: compile, toFile: backend.toFile, relocate: backend.relocate, ROOT: ROOT };
