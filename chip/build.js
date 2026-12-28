#!/usr/bin/env node
'use strict';
// Things that need tools from outside (Yosys, nextpnr, a C++ compiler). Nobody has to run this to use or test the chip.
//   node chip/build.js COMMAND --tools FOLDER       FOLDER holds yowasp-yosys and its friends; or set CHIP_TOOLS
//     cxx FILE.v... --top NAME       the same chip through Yosys' own simulator: build/chip/NAME.wasm, see cxx() and Other below
//     synth [--what core|board]      how large it is on an ECP5-85F: the processor alone, or everything for the board ULX3S
//     place [--what core|board] [--seed N] [--freq MHZ]     and how fast; takes many minutes. After synth
//     pack [--seed N]                board.bit for the board, after place with this seed
//     prove [NAME]                   proofs about small parts, see proofs.v
// Everything it makes goes to build/chip.
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'build/chip');

function Tools(dir) {
  this.dir = dir || process.env.CHIP_TOOLS || '';
  if (!this.dir) throw new Error('where are the tools? --tools FOLDER or CHIP_TOOLS');
  this.lib = path.join(this.dir, '../Lib/site-packages'); if (!fs.existsSync(this.lib)) this.lib = path.join(this.dir, '../lib/python3/site-packages');
  fs.mkdirSync(OUT, { recursive: true });
}
var T = Tools.prototype;
T.run = function (name, args, log, done) { // done given: in the background
  var exe = path.join(this.dir, name), o = { cwd: OUT, maxBuffer: 1 << 28, encoding: 'utf8', env: Object.assign({ ZIG_GLOBAL_CACHE_DIR: path.join(OUT, 'zig'), ZIG_LOCAL_CACHE_DIR: path.join(OUT, 'zig') }, process.env) };
  if (name === 'zig') exe = path.join(this.lib, 'ziglang/zig');
  if (process.platform === 'win32') exe += '.exe';
  var r = cp.spawnSync(exe, args, o), text = (r.stdout || '') + (r.stderr || '');
  if (log) fs.writeFileSync(path.join(OUT, log), text);
  if (r.status !== 0) throw new Error(name + ' failed:\n' + (r.error || '') + text.slice(-3000));
  return text;
};
T.yosys = function (script, log) { return this.run('yowasp-yosys', ['-q', '-p', script], log); };

// ---- the other simulator ----
var FRAME = function (top) { return `#include "${top}.cc"
#include <cxxrtl/capi/cxxrtl_capi.cc>
#define OUT(n) extern "C" __attribute__((export_name(#n)))
static cxxrtl_handle h;
static cxxrtl_object *clk, *stop;
static char name[256];
OUT(start) void start() { h = cxxrtl_create(cxxrtl_design_create()); clk = cxxrtl_get(h, "clk"); cxxrtl_step(h); }
OUT(where) char *where() { return name; }
OUT(find) cxxrtl_object *find() { return cxxrtl_get(h, name); }
OUT(stop_at) void stop_at(cxxrtl_object *o) { stop = o; }
OUT(run) int run(int n, int first) {
  int i;
  cxxrtl_step(h);
  for (i = 0; i < n; i++) {
    if (stop && i >= first && (*stop->curr & 1)) break;
    *clk->next = 1; cxxrtl_step(h);
    *clk->next = 0; cxxrtl_step(h);
  }
  return i;
}
`; };
T.cxx = function (files, top, params) {
  var src = files.map(function (f) { return path.resolve(f); }), wasm = path.join(OUT, top + '.wasm'), note = wasm + '.of';
  var sum = crypto.createHash('sha256').update(JSON.stringify(params || {}) + FRAME(top) + src.map(function (f) { return fs.readFileSync(f, 'utf8'); }).join('\0')).digest('hex');
  if (fs.existsSync(wasm) && fs.existsSync(note) && fs.readFileSync(note, 'utf8') === sum) return wasm;
  var inc = path.join(this.lib, 'yowasp_yosys/share/include/backends/cxxrtl/runtime'), set = Object.keys(params || {}).map(function (n) { return '-chparam ' + n + ' ' + params[n]; }).join(' ');
  src.forEach(function (f) { fs.readdirSync(path.dirname(f)).forEach(function (h) { if (/\.hex$/.test(h)) fs.copyFileSync(path.join(path.dirname(f), h), path.join(OUT, h)); }); });
  this.yosys(src.map(function (f) { return 'read_verilog ' + slash(path.relative(OUT, f)); }).join('; ') + `; hierarchy -check -top ${top} ${set}; write_cxxrtl ${top}.cc`, top + '-cxx.log');
  fs.writeFileSync(path.join(OUT, top + '-main.cc'), FRAME(top));
  this.run('zig', ['c++', '-target', 'wasm32-wasi', '-O2', '-mexec-model=reactor', '-fno-exceptions', '-DNDEBUG', '-I', inc, '-o', wasm, top + '-main.cc'], top + '-clang.log');
  fs.writeFileSync(note, sum); return wasm;
};
function slash(p) { return p.replace(/\\/g, '/'); }
// The result, with the same interface as in sim.js.
function Other(file, opts) {
  var WASI = require('node:wasi').WASI, w = new WASI({ version: 'preview1' }), i = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(file)), w.getImportObject());
  w.initialize(i); this.x = i.exports; this.x.start(); this.seen = Object.create(null); this.ticks = 0;
  if (opts && opts.stop) this.x.stop_at(this.find(opts.stop).at);
}
var O = Other.prototype;
O.find = function (n) {
  if (this.seen[n]) return this.seen[n];
  var at = this.x.where(), u = new Uint8Array(this.x.memory.buffer), s = n.replace(/\./g, ' '), i; for (i = 0; i < s.length; i++) u[at + i] = s.charCodeAt(i); u[at + i] = 0;
  var p = this.x.find(), v = new DataView(this.x.memory.buffer); if (!p) throw new Error('no signal ' + n);
  return this.seen[n] = { at: p, w: v.getUint32(p + 8, true), depth: v.getUint32(p + 16, true), curr: v.getUint32(p + 24, true), next: v.getUint32(p + 28, true) };
};
O.set = function (n, v) { var g = this.find(n), d = new DataView(this.x.memory.buffer); v = BigInt.asUintN(g.w, BigInt(v)); for (var k = 0; k * 32 < g.w; k++) d.setUint32(g.next + 4 * k, Number((v >> BigInt(32 * k)) & 0xFFFFFFFFn), true); };
O.get = function (n) { var g = this.find(n), d = new DataView(this.x.memory.buffer), v = 0n; if (g.w <= 32) return d.getUint32(g.curr, true); for (var k = Math.ceil(g.w / 32) - 1; k >= 0; k--) v = v << 32n | BigInt(d.getUint32(g.curr + 4 * k, true)); return v; };
O.memory = function (n) { var g = this.find(n); if (g.w > 32) return new BigUint64Array(this.x.memory.buffer, g.curr, g.depth); return new Uint32Array(this.x.memory.buffer, g.curr, g.depth); };
O.run = function (n, careful) { var k = this.x.run(n, careful ? 0 : 1); this.ticks += k; return k; };

// ---- for a real chip ----
var CORE = ['wick.v', 'alu.v', 'cache.v', 'block.v', 'float.v'], BOARD = CORE.concat(['system.v', 'screen.v', 'board/sdram.v', 'board/sdcard.v', 'board/dvi.v', 'board/input.v', 'board/ulx3s.v']);
T.hex = function () { fs.readdirSync(__dirname).forEach(function (f) { if (/\.hex$/.test(f)) fs.copyFileSync(path.join(__dirname, f), path.join(OUT, f)); }); };
function reading(files) { return files.map(function (f) { return 'read_verilog ' + slash(path.relative(OUT, path.join(__dirname, f))); }).join('; '); }
T.synth = function (what) {
  this.hex(); var text = this.yosys(reading(what === 'board' ? BOARD : CORE) + '; synth_ecp5 -top ' + (what === 'board' ? 'ulx3s' : 'wick') + ' -json ' + what + '.json; tee -o ' + what + '-size.txt stat', what + '-synth.log');
  var size = {}, line = /^ +(\d+) +(LUT4|TRELLIS_FF|CCU2C|DP16KD|MULT18X18D|TRELLIS_DPR16X4)$/, m; fs.readFileSync(path.join(OUT, what + '-size.txt'), 'utf8').split('\n').forEach(function (l) { if ((m = line.exec(l.replace(/\r/g, '')))) size[m[2]] = +m[1]; });
  return what + ': ' + size.LUT4 + ' tables of 4 inputs, ' + size.CCU2C + ' pairs of adder bits, ' + size.TRELLIS_FF + ' flip-flops, ' + (size.TRELLIS_DPR16X4 || 0) + ' small memories of 16 x 4 bits, ' + size.DP16KD + ' block RAMs of 18 Kbit, ' + size.MULT18X18D + ' multipliers' + (/Warning/.test(text) ? '\n' + text : '');
};
T.place = function (what, seed, freq) { // the seed is where the search for good places begins; another one, another result
  seed = seed || 1; var name = what + '-' + seed, args = ['--85k', '--package', 'CABGA381', '--speed', '6', '--json', what + '.json', '--seed', String(seed), '--timing-allow-fail', '--report', name + '.json'];
  if (freq) args.push('--freq', String(freq)); if (what === 'board') args.push('--textcfg', name + '.config', '--lpf', slash(path.relative(OUT, path.join(__dirname, 'board/ulx3s.lpf')))); else args.push('--out-of-context');
  this.run('yowasp-nextpnr-ecp5', args, name + '-place.log'); var j = JSON.parse(fs.readFileSync(path.join(OUT, name + '.json'), 'utf8')), u = j.utilization;
  return what + ', seed ' + seed + ': ' + Object.keys(j.fmax).map(function (c) { return c.replace(/^\$glbnet\$/, '') + ' ' + j.fmax[c].achieved.toFixed(1) + ' MHz'; }).join(', ') + '; ' + ['TRELLIS_COMB', 'TRELLIS_FF', 'DP16KD', 'MULT18X18D'].map(function (n) { return n + ' ' + u[n].used + ' of ' + u[n].available; }).join(', ');
};
T.pack = function (seed) { this.run('yowasp-ecppack', ['--compress', 'board-' + (seed || 1) + '.config', 'board.bit'], 'board-pack.log'); return 'build/chip/board.bit, ' + fs.statSync(path.join(OUT, 'board.bit')).size + ' bytes'; };

// ---- proofs ----
var PROOFS = { proof_alu: 0, proof_count: 0, proof_widen: 0, proof_tmds: 3, proof_fetch_bus: 1 };       // 0: no memory of earlier ticks; n: induction over n ticks and more
T.prove = function (name) {
  var n = PROOFS[name], how = n ? '-tempinduct -seq ' + n + ' -maxsteps 20' : '', t0 = Date.now();
  var log = this.run('yowasp-yosys', ['-p', reading(CORE.slice(1)) + '; read_verilog ' + slash(path.relative(OUT, path.join(__dirname, 'board/dvi.v'))) + '; read_verilog ' + slash(path.relative(OUT, path.join(__dirname, 'rules.v'))) + '; read_verilog -sv ' + slash(path.relative(OUT, path.join(__dirname, 'proofs.v'))) +
    '; hierarchy -check -top ' + name + '; proc; flatten; opt; memory_map; opt -full; sat -verify -show-inputs -prove ok 1 ' + how + ' ' + name], name + '.log');
  if (!/SUCCESS|no model found|Q\.E\.D\./.test(log)) throw new Error(name + ': no answer'); return name + ': proven in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s';
};

module.exports = { Tools: Tools, Other: Other, OUT: OUT };
if (require.main === module) {
  var args = process.argv.slice(2), cmd = args.shift(), o = { files: [] };
  while (args.length) { var a = args.shift(); if (/^--/.test(a)) o[a.slice(2)] = args.shift(); else o.files.push(a); }
  var tools = new Tools(o.tools);
  if (cmd === 'cxx') console.log(tools.cxx(o.files, o.top));
  else if (cmd === 'synth') console.log(tools.synth(o.what || 'core'));
  else if (cmd === 'place') console.log(tools.place(o.what || 'core', o.seed, o.freq));
  else if (cmd === 'pack') console.log(tools.pack(o.seed));
  else if (cmd === 'prove') (o.files.length ? o.files : Object.keys(PROOFS)).forEach(function (n) { console.log(tools.prove(n)); });
  else { console.log('cxx, synth, place, pack or prove; see the top of the file'); process.exit(2); }
}
