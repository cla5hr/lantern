'use strict';
// Our simulator for Verilog (chip/sim.js): 100 random expressions of all kinds and sizes, whose results were written down by the simulator of Yosys
// (chip/compare.js keep), small designs with what has to come out, and mistakes that must be found. And the files that fill the chip's memories are up to date.
var fs = require('fs'), path = require('path'), sim = require('../../chip/sim.js'), C = require('../../chip/compare.js'), pass = 0, fail = 0;
function check(name, ok, more) { if (ok) pass++; else { fail++; console.log('FAIL ' + name + (more === undefined ? '' : ': ' + more)); } }
function read(f) { return fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r/g, ''); }
function load(text, top, o) { return sim.load([{ name: 'test.v', text: text }], Object.assign({ top: top }, o)); }
var c = load(read('words.v'), 'words'), want = read('words.txt').trim().split('\n').map(function (l) { return l.split(' '); }), got = {}, ins = C.inputs(read('words.v')); C.seed(78);
for (var t = 0; t < 400; t++) { ins.forEach(function (g) { var v = BigInt.asUintN(g[1], C.wide()); c.set(g[0], g[1] > 32 ? v : Number(v)); }); c.run(1); want.forEach(function (w) { got[w[0]] = C.hash(got[w[0]], c.get(w[0])); }); }
want.forEach(function (w) { check('expression ' + w[0], String(got[w[0]]) === w[1], read('words.v').split('\n')[2 + +w[0].slice(1)]); });

c = load('module a(input wire clk, input wire up, output reg [3:0] n, output reg [3:0] m); initial begin n = 4\'d5; m = 4\'d1; end always @(posedge clk) begin n <= m; m <= up ? n + 4\'d1 : n; end endmodule', 'a');
c.set('up', 0); c.run(1); check('registers change together', c.get('n') === 1 && c.get('m') === 5); c.set('up', 1); c.run(1); check('and again', c.get('n') === 5 && c.get('m') === 2);
c = load('module a(input wire clk, input wire [1:0] w, input wire [1:0] r, input wire on, input wire [7:0] d, output wire [7:0] now, output reg [7:0] later); reg [7:0] m [0:3]; assign now = m[r]; always @(posedge clk) begin later <= m[r]; if (on) m[w] <= d; end endmodule', 'a');
c.set('on', 1); c.set('w', 2); c.set('r', 2); c.set('d', 77); c.run(1); check('a memory gives the old word in the tick of writing', c.get('later') === 0 && c.get('now') === 77); c.run(1); check('and the new one then', c.get('later') === 77);
c = load('module b #(parameter N = 3) (input wire [7:0] x, output reg [7:0] y); integer i; always @* begin y = 8\'d0; for (i = 0; i < N; i = i + 1) y = y + (x >> i); end endmodule module a(input wire clk, input wire [7:0] x, output wire [7:0] y, output wire [7:0] z); b #(.N(1)) p (.x(x), .y(y)); b q (.x(y), .y(z)); endmodule', 'a');
c.set('x', 100); c.run(0); check('parts, parameters and loops', c.get('y') === 100 && c.get('z') === 175, c.get('z'));
c = load('module a(input wire clk, output reg [9:0] n, output wire stop); initial n = 10\'d0; always @(posedge clk) n <= n + 10\'d1; assign stop = n[3:0] == 4\'d9; endmodule', 'a', { stop: 'stop' });
check('it stops where it is told to', c.run(1000) === 9 && c.run(1000) === 16 && c.run(3) === 3, c.get('n'));
[['a ring', 'module a(input wire clk, output wire x); wire y; assign x = !y; assign y = !x; endmodule'], ['an unknown name', 'module a(input wire clk, output wire x); assign x = zz; endmodule'], ['two drivers', 'module a(input wire clk, output wire x); assign x = 1\'b0; assign x = clk; endmodule'],
  ['a latch', 'module a(input wire clk, input wire b, output reg x); always @* if (b) x = 1\'b1; endmodule'], ['bad grammar', 'module a(input wire clk; endmodule'], ['two clocks', 'module a(input wire clk, input wire k, output reg x, output reg y); always @(posedge clk) x <= 1\'b1; always @(posedge k) y <= 1\'b0; endmodule']
].forEach(function (m) { var e = null; try { load(m[1], 'a'); } catch (x) { e = x; } check('it refuses ' + m[0], e !== null && !/undefined|not a function/.test(e.message), e && e.message); });
var parts = require('../../chip/parts.js').all; Object.keys(parts).forEach(function (f) { check('chip/' + f + ' is up to date (node chip/parts.js)', read('../../chip/' + f) === parts[f]()); });
console.log('the simulator for the chip: ' + pass + ' of ' + (pass + fail) + ' checks hold'); process.exitCode = fail ? 1 : 0;
