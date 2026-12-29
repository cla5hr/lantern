'use strict';
// For the tests here: the Python of this project without the system, compiled once and started as often as needed.
var fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.resolve(__dirname, '../..');
var B = require('../../tools/build.js'), U = require('../../host/usermode.js'), base = B.single('bin/python.tlw'), img = null;
function image() { return require('../../tools/cc.js').readImage(fs.readFileSync(base + '.bin'), JSON.parse(fs.readFileSync(base + '.json', 'utf8')).syms); }
var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-py-'));
process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); });
// → { out, err, code, fault: null or what went wrong with the interpreter itself, ms }. o: stdin, check, limit, events, ram, shot
function run(args, o) {
  o = o || {}; if (!img) img = image();
  var log = [], t = Date.now(), r = U.run(img, Object.assign({ path: function (p) { return dir + p; }, cwd: '/', limit: 60000, ram: 256 << 20, log: function (b) { log.push(Buffer.from(b)); } }, o, { args: args, stdin: o.stdin === undefined ? '' : o.stdin }));
  var w = r.last;                                 // what the window showed last, if o.shot names a file: the colour of a point, as rrggbb
  function point(x, y) { var p = w.px - 65536 + (y * w.w + x) * 4, u = r.cpu.U8; return [u[p], u[p + 1], u[p + 2]].map(function (c) { return (c + 256).toString(16).slice(1); }).join(''); }
  return { w: w && w.w, h: w && w.h, point: point, out: Buffer.from(r.out, 'latin1').toString('utf8'), err: Buffer.concat(log).toString('utf8'), code: r.code, fault: r.error ? r.error + '\n    ' + r.trace.slice(0, 10).join('\n    ') : null, ms: Date.now() - t };
}
// a program as text; it stands in a file of its own, for its name and lines are part of the messages
function text(name, src, o) { fs.writeFileSync(path.join(dir, name), src); return run(calm(name).concat([name], o && o.args || []), o); }
function calm(name) { return /^random/.test(name) ? ['-W', 'ignore'] : []; } // the order of warnings isn't worth a comparison
function names(s) { return s.replace(/\r/g, '').replace(/File "[^"\n]*[\\\/]([^\\\/"\n]+)"/g, 'File "$1"').replace(/^\S*[\\\/]([\w.]+\.py:\d+: \w+Warning)/gm, '$1'); }
// what came out of a program, as it is kept in the .out files
function whole(r) { return names(r.out) + (r.err ? '---- messages\n' + names(r.err) : '') + (r.code ? '---- code ' + r.code + '\n' : '') + (r.fault ? '---- FAULT ' + r.fault + '\n' : ''); }
// a file with many small programs, each behind a line "#--- number"
function parts(file) { var l = fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r/g, '').split(/^#--- .*\n/m); l.shift(); return l; }
function differ(want, got) { // the first line that isn't the same
  var a = want.split('\n'), b = got.split('\n'), i = 0; while (i < a.length && a[i] === b[i]) i++;
  return 'line ' + (i + 1) + '\n  wanted ' + (a[i] === undefined ? '(nothing)' : a[i].slice(0, 300)) + '\n  got    ' + (b[i] === undefined ? '(nothing)' : b[i].slice(0, 300));
}
module.exports = { calm: calm, ROOT: ROOT, dir: dir, run: run, text: text, whole: whole, names: names, parts: parts, differ: differ };
