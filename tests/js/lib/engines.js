'use strict';
// Runs test scripts under Node and under Flit and compares what they print.
// A check list (tests/js/lib/*.txt) has one check per line: an expression whose value is shown, `: ` in front of the body
// of a function, `~ ` in front of the body of an async function. Indented lines continue the line before. // is a comment.
// `? ` in front of all that: only the kind of an error has to agree, not its wording.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../../..');
const SHOW = fs.readFileSync(path.join(__dirname, 'show.js'), 'utf8').replace(/\r\n/g, '\n');
function parse(file) {
  const out = [];
  fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n').forEach((l, i) => {
    if (/^\s*(\/\/.*)?$/.test(l)) return;
    if (/^\s/.test(l) && out.length) out[out.length - 1].text += '\n' + l; else out.push({ kind: l.startsWith('? '), text: l.replace(/^\? /, ''), at: path.basename(file) + ':' + (i + 1) });
  });
  return out;
}
// One script for a list of checks. A check that isn't valid syntax in Node is a mistake in the list.
function script(checks) {
  let s = '', later = false;
  checks.forEach((c, i) => {
    const t = c.text, async_ = t.startsWith('~ '), body = async_ || t.startsWith(': ');
    const f = (async_ ? 'async ' : '') + 'function () {' + (body ? t.slice(2) + '\n' : ' return (' + t + '\n); ') + '}';
    try { new vm.Script('(' + f + ')'); } catch (e) { throw new Error(c.at + ': ' + e.message + ' in ' + t); }
    if (async_) later = true;
    s += (async_ ? 'checkAsync(' : 'check(') + i + ', ' + f + ');\n';
  });
  return SHOW + s + (later ? 'runLater();\n' : '');
}
process.on('unhandledRejection', () => {});      // some checks make them on purpose
async function node(text) {                      // → what the script prints
  const lines = [];
  globalThis.print = (...a) => { lines.push(a.map(String).join(' ')); };
  vm.runInThisContext(text);
  let quiet = 0, seen = -1;
  while (quiet < 3) { await new Promise(r => setImmediate(r)); if (lines.length === seen) quiet++; else { quiet = 0; seen = lines.length; } }
  return lines;
}
let image = null, overlay = null;
function useOverlay(files) { overlay = files; image = null; }
function flitImage() {
  if (!image) image = require(ROOT + '/toolchain/compile.js').compile('bin/flit.tlw', overlay ? { extra: overlay } : {});
  return image;
}
// scripts → for each its printed lines; opts: collect (collector all the time), check (memory checks), limit in ms
function flit(scripts, opts) {
  opts = opts || {};
  const U = require(ROOT + '/host/usermode.js'), dir = path.join(ROOT, 'build/tmp-builtins/run' + process.pid), names = [];
  fs.mkdirSync(dir, { recursive: true });
  scripts.forEach((s, i) => { const f = path.join(dir, i + '.js'); fs.writeFileSync(f, s); names.push(path.relative(ROOT, f).replace(/\\/g, '/')); });
  const parts = [], r = U.run(flitImage(), { args: (opts.collect ? ['--collect'] : []).concat('--each', names), root: ROOT, check: !!opts.check, limit: opts.limit || 55000, out: b => { parts.push(Buffer.from(b)); } });
  fs.rmSync(dir, { recursive: true, force: true });
  const text = Buffer.concat(parts).toString('utf8'), res = names.map(() => []);
  let at = -1;
  text.split('\n').forEach(l => { const m = /^== .*\/(\d+)\.js$/.exec(l); if (m) at = +m[1]; else if (at >= 0) res[at].push(l); });
  res.forEach(x => { if (x.length && x[x.length - 1] === '') x.pop(); });
  return { out: res, error: r.error ? String(r.error) + (r.trace || []).slice(0, 12).map(l => '\n    at ' + l).join('') : '', ms: r.ms };
}
// → [{at, text, node, flit}] for the checks that differ
function compare(checks, want, got) {
  const read = lines => { const m = new Map(); lines.forEach(l => { const i = l.indexOf('\t'); if (i > 0) m.set(+l.slice(0, i), l.slice(i + 1).replace(/\u202f/g, ' ')); }); return m; };
  const w = read(want), g = read(got), bad = [];
  checks.forEach((c, i) => {
    let a = w.get(i), b = g.get(i);
    if (c.kind && a && b) { a = a.replace(/^(throws \w+): .*/, '$1'); b = b.replace(/^(throws \w+): .*/, '$1'); }
    if (a === undefined || a !== b) bad.push({ at: c.at, text: c.text, node: a, flit: b });
  });
  return bad;
}
module.exports = { compare, ROOT, parse, script, node, flit, flitImage, useOverlay };
