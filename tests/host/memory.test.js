'use strict';
// A browser with little memory (host/shell.js): the machine gets less of it, but keeps the fast engine as long as 64 MB can be had for it. Only then comes
// the slow one. In a browser without WebAssembly, and in Moth, the slow one from the start.
var fs = require('fs'), os = require('os'), path = require('path'), H = require('./page_host.js'), P = require('../../tools/page.js'), C = require('../../toolchain/compile.js');
var good = 0, bad = 0, MB = 1048576, Real = WebAssembly.Memory;
function check(what, got, want) { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL ' + what + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); } }
async function main() {
  var k = C.compile('tests/host/joy.tlw', { entry: 'joy_start' }), r = C.relocate(k, 0x11000, 0x810000), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-memory-')), f = path.join(dir, 'page.html'), html;
  P.page({ kernel: { bin: Buffer.concat([Buffer.from(r.code.buffer, r.code.byteOffset, r.code.byteLength), Buffer.from(r.data)]), codeBytes: r.code.byteLength, bss: k.bss, entry: k.entry }, system: Buffer.alloc(512) }, f);
  html = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); fs.rmdirSync(dir);
  async function start(most, fail, agent) {             // most: as many MB may be one WebAssembly memory
    var b = new H.Browser(html), t, m; WebAssembly.Memory = function (o) { if (fail) throw fail; if (o.initial * 65536 > most * MB) throw new RangeError('could not allocate memory'); return new Real(o); };
    b.agent = agent; t = b.open('https://somebody.example.org/lantern/'); await H.until(function () { return t.win.lantern && t.win.lantern.machine; }, 8000);
    m = t.win.lantern.machine; WebAssembly.Memory = Real; t.close(); return [m.cpu.jit ? 'fast' : 'slow', m.cpu.ram / MB, t.log.filter(function (l) { return /^threw/.test(l); }).length];
  }
  check('enough', await start(1000), ['fast', 256, 0]);
  check('half', await start(200), ['fast', 128, 0]);
  check('a quarter', await start(70), ['fast', 64, 0]);
  check('less than that', await start(60), ['slow', 256, 0]);
  check('no WebAssembly allowed here', await start(1000, new EvalError('not allowed by the site')), ['slow', 256, 0]);
  check('Moth', await start(1000, null, 'Mozilla/5.0 (Lantern; Wick) Flit/1.0 Moth/1.0'), ['slow', 128, 0]);
  console.log('little memory: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
}
main().catch(function (e) { console.log(e.stack); process.exitCode = 1; });
