'use strict';
// Checked build of the reference engine: enables the /*@ ... @*/ hooks in cpu.js and
// keeps a shadow map of heap memory (one byte per 8: 0 fine, 1-7 first n bytes, 0xFF never
// allocated, 0xFE freed).
var fs = require('fs'), path = require('path'), Module = require('module');
function checkedCpu() {
  var file = path.join(__dirname, 'cpu.js'), src = fs.readFileSync(file, 'utf8').replace(/\/\*@/g, '').replace(/@\*\//g, '');
  var m = new Module(file + '#checked', module); m.filename = file; m.paths = module.paths; m._compile(src, file + '#checked');
  return m.exports.Cpu;
}
function Shadow(cpu, report) { this.map = new Uint8Array(cpu.ram >> 3); this.off = 0; this.report = report; this.sizes = new Map(); }
var S = Shadow.prototype;
S.pages = function (ea, n, v) { this.map.fill(v, ea >> 3, (ea + n) >> 3); };
S.test = function (ea, n, pc, what) {
  if (this.off) return;
  for (var g = ea >> 3, e = (ea + n - 1) >> 3; g <= e; g++) {
    var v = this.map[g]; if (v === 0) continue;
    if (v < 8 && g === e && ((ea + n - 1) & 7) < v) continue;
    this.report(what + ' of ' + n + ' byte(s) at 0x' + (ea + 65536).toString(16) + (v === 0xFE ? ', which was already freed' : ', outside any allocated block (heap overrun?)'), pc); return;
  }
};
S.rd = function (ea, n, pc) { this.test(ea, n, pc, 'read'); };
S.wr = function (ea, n, pc) { this.test(ea, n, pc, 'write'); };
S.hint = function (a, b, n, pc) {
  var ea = a - 65536;
  if (n === 1) { this.map.fill(0, ea >> 3, (ea + b) >> 3); if (b & 7) this.map[(ea + b) >> 3] = b & 7; this.sizes.set(ea, b); }
  else if (n === 2) { var s = this.sizes.get(ea); if (s === undefined) { this.report('free of 0x' + a.toString(16) + ', which is not an allocated block', pc); return; } this.map.fill(0xFE, ea >> 3, (ea + s + 7) >> 3); this.sizes.delete(ea); }
  else if (n === 3) this.off++; else if (n === 4) this.off--;
};
module.exports = { checkedCpu: checkedCpu, Shadow: Shadow };
