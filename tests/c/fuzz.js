'use strict';
// Random C programs from gen.js: does the compiler give what the rules of C say? node tests/c/fuzz.js [programs] [seed]. Parallel.
var N = +process.argv[2] || 200, seed = +process.argv[3] || 1;
if (N > 20 && !process.env.FUZZ_CHILD) {
  var W = +process.env.LANTERN_JOBS || Math.min(12, Math.max(2, require('os').cpus().length - 6)), per = Math.ceil(N / W), left = W, total = 0, failed = false;
  for (var q = 0; q < W; q++) require('child_process').execFile(process.execPath, [__filename, per, seed + q * per], { env: Object.assign({}, process.env, { FUZZ_CHILD: '1' }), maxBuffer: 1 << 24 }, function (err, out) {
    var m = /^ok (\d+)/m.exec(out); if (m) total += +m[1]; if (err || !m) { failed = true; console.log((out || String(err)).slice(0, 1500)); }
    if (--left === 0) { console.log('C fuzz: ' + total + ' of ' + W * per + ' random programs agree with the reference' + (failed ? ' (FAILURES above)' : '')); process.exitCode = failed ? 1 : 0; }
  });
} else {
  var cc = require('../../tools/cc.js'), gen = require('./gen.js'), fs = require('fs'), path = require('path'), good = 0, bad = 0, dir = path.join(__dirname, '../../build/tmp-cfuzz');
  fs.mkdirSync(dir, { recursive: true });
  for (var i = 0; i < N; i++) {
    var p = gen.program(seed + i), file = path.join(dir, 'p' + (seed + i) + '.c'), why = '';
    fs.writeFileSync(file, p.c);
    var b = cc.build(['-w', file.replace(/\\/g, '/')], { ram: 64 << 20 });
    if (!b.img) why = b.log; else { var r = cc.run(b.img, { ram: 32 << 20, interp: i % 4 === 0, limit: 20000 }); if (r.error) why = r.error + ' at ' + r.trace.slice(0, 3).join(', '); else if (r.out !== p.out) why = r.out.split('\n').join(' ') + 'instead of ' + p.out.split('\n').join(' '); }
    if (why) { bad++; if (bad < 6) console.log('seed ' + (seed + i) + ' (' + path.relative(process.cwd(), file) + '): ' + why); } else { good++; fs.unlinkSync(file); }
  }
  console.log((bad ? 'bad ' + bad + ', ' : '') + 'ok ' + good); process.exitCode = bad ? 1 : 0;
}
