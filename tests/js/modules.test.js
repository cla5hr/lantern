'use strict';
// Modules: every case of tests/js/lib/modules.txt runs in Node and in Flit, and has to print the same. Files are written to
// build/js-modules/ first. Error texts are compared only where a case prints them. -v shows differences in full.
var fs = require('fs'), path = require('path'), cp = require('child_process'), url = require('url');
var ROOT = path.join(__dirname, '../..'), DIR = 'build/js-modules', U = require('../../host/usermode.js');
if (process.argv[2] === '-node') {                // one case in Node
  global.print = function () { console.log(Array.prototype.map.call(arguments, String).join(' ')); };
  import(url.pathToFileURL(path.resolve(process.argv[3])).href).catch(function (e) { console.log('error: ' + (e && e.name ? e.name + ': ' + e.message : e)); });
} else {
  fs.rmSync(path.join(ROOT, DIR), { recursive: true, force: true });
  var cases = fs.readFileSync(path.join(__dirname, 'lib/modules.txt'), 'utf8').replace(/\r\n/g, '\n').split(/^=== /m).slice(1).map(function (t, i) {
    var parts = t.split(/^--- /m), dir = DIR + '/' + (i + 1); fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
    fs.writeFileSync(path.join(ROOT, dir, 'package.json'), '{"type":"module"}');
    parts.slice(1).forEach(function (p) { var e = p.indexOf('\n'); fs.writeFileSync(path.join(ROOT, dir, p.slice(0, e)), p.slice(e + 1)); });
    return { name: parts[0].trim(), main: dir + '/main.js' };
  });
  var img = require('../../toolchain/compile.js').compile('tests/js/modules.tlw'), bad = 0, runs = 0, left = cases.length, verbose = process.argv.indexOf('-v') > 0;
  function flit(args, opt) {
    var b = [], r = U.run(img, Object.assign({ args: args, root: ROOT, limit: 60000, out: function (x) { b.push(Buffer.from(x)); }, log: function () { } }, opt));
    return Buffer.concat(b).toString('utf8').replace(/^=== .*\n/, '') + (r.error ? 'BROKE: ' + r.error + ' < ' + r.trace.slice(0, 5).join(' < ') + '\n' : '');
  }
  function next() {
    var c = cases.shift(); if (!c) { console.log('modules: ' + (runs - bad) + ' of ' + runs + ' runs as in Node (each case with files that come late, at once, and with memory checks)'); process.exit(bad ? 1 : 0); }
    cp.execFile(process.execPath, ['--no-warnings', __filename, '-node', path.join(ROOT, c.main)], function (err, out) {
      var want = out.replace(/\r/g, '');
      [[['/' + c.main]], [['-now', '/' + c.main]], [['/' + c.main], { check: true }]].forEach(function (a) {
        runs++; var got = flit(a[0], a[1]); if (got === want) return;
        bad++; console.log('FAIL ' + c.name + (a[1] ? ' --check' : a[0].length > 1 ? ' -now' : '')); var g = got.split('\n'), w = want.split('\n');
        for (var i = 0, n = 0; i < Math.max(g.length, w.length) && n < (verbose ? 100 : 6); i++) if (g[i] !== w[i]) { n++; console.log('  line ' + (i + 1) + ': ' + JSON.stringify(g[i]) + ' should be ' + JSON.stringify(w[i])); }
      });
      next();
    });
  }
  next();
}
