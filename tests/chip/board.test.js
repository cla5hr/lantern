'use strict';
// The parts around the computer that a real board needs (chip/board/*.v), in simulation, against pretended things at the other end of the wires: a memory chip
// that insists on its rules (chip/desk.v), SD cards, a screen, a serial line. Whether the real things behave like these, only a board can tell.
var fs = require('fs'), path = require('path'), sim = require('../../chip/sim.js'), dir = path.join(__dirname, '../../chip'), pass = 0, fail = 0, s = 5;
function rnd(n) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; var x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) % n; }
function check(name, ok, more) { if (ok) pass++; else { fail++; console.log('FAIL ' + name + (more === undefined ? '' : ': ' + more)); } }
function text(f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
function load(files, top, o) { return sim.load(files.map(function (f) { return typeof f === 'string' ? { name: f, text: text(f) } : f; }), Object.assign({ top: top, read: function (n) { return text(n); } }, o)); }

// ---- the memory ----
var MEM = { name: 'mem.v', text: `module mem #(parameter MHZ = 40) (input wire clk, input wire reset, input wire req, input wire write, input wire [31:2] addr, input wire [5:0] more, input wire [31:0] wdata, input wire [3:0] wstrb,
  output wire ack, output wire [31:0] rdata, output wire [31:0] rudeness);
  wire [2:0] cmd; wire [1:0] bank; wire [12:0] a; wire [31:0] q, d; wire [3:0] mask; wire drive;
  wick_sdram #(.MHZ(MHZ)) m (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata), .cmd(cmd), .bank(bank), .a(a), .q(q), .mask(mask), .drive(drive), .d(d));
  pretended_memory #(.MHZ(MHZ)) p (.clk(clk), .reset(reset), .cmd(cmd), .bank(bank), .a(a), .q(q), .mask(mask), .drive(drive), .d(d), .rudeness(rudeness));
endmodule` };
function memory(change, rounds, mhz) { // random transfers; returns [words that were wrong, broken rules, ticks per word]
  var c = load([{ name: 'sdram.v', text: change(text('board/sdram.v')) }, 'desk.v', MEM], 'mem', { params: { MHZ: mhz || 40 } }), ram = c.memory('p.ram'), want = new Uint32Array(ram.length), wrong = 0, words = 0, i, n, at, w, t;
  for (i = 0; i < ram.length; i += 1 + (i & 0xFFF ? 0 : 0)) { want[i] = ram[i] = Math.imul(i, 0x9E3779B1); if (i > 40000 && i < ram.length - 40000) i = ram.length - 40000; }
  c.set('reset', 1); c.run(3); c.set('reset', 0);
  for (var r = 0; r < rounds; r++) {
    at = rnd(2) ? rnd(40000) : ram.length - 1 - rnd(30000); w = rnd(2); n = rnd(3) ? 1 + rnd(8) : 1 + rnd(64); n = Math.min(n, 64 - (at & 63)); c.set('req', 1); c.set('write', w);
    for (i = 0, t = 0; i < n && t < 30000; t++) {
      var v = rnd(65536) * 65536 + rnd(65536), strb = rnd(3) ? 15 : rnd(16); c.set('addr', at + i); c.set('more', n - 1 - i); c.set('wdata', v); c.set('wstrb', strb); c.run(0);
      if (c.get('ack')) { if (w) { for (var k = 0; k < 4; k++) if (strb >> k & 1) want[at + i] = (want[at + i] & ~(255 << 8 * k) | v & 255 << 8 * k) >>> 0; } else if (c.get('rdata') !== want[at + i]) wrong++; i++; words++; }
      c.run(1);
    }
    if (i < n) return [1e9, c.get('rudeness'), 0]; c.set('req', 0); if (rnd(4) === 0) c.run(rnd(500));
  }
  c.run(20); for (i = 0; i < 40000; i++) if (ram[i] !== want[i]) wrong++;
  return [wrong, c.get('rudeness'), c.ticks / words];
}
[40, 25].forEach(function (mhz) { var m = memory(function (t) { return t; }, 4000, mhz); check('memory at ' + mhz + ' MHz', m[0] === 0 && m[1] === 0, m[0] + ' wrong words, ' + m[1] + ' broken rules'); });
[['if (due) begin', 'if (1\'b0) begin'], ['pause <= 3\'d4;', 'pause <= 3\'d1;'], ['if (left == 6\'d0) begin step <= WAIT; pause <= 3\'d1; end', 'if (left == 6\'d0) begin step <= WAIT; end'], ['step <= writes ? IDLE : CLOSE;', 'step <= writes && MHZ == 0 ? IDLE : IDLE;']].forEach(function (c, i) {
  if (text('board/sdram.v').indexOf(c[0]) < 0) { check('change ' + i, false, 'not found'); return; }
  var m = memory(function (t) { return t.replace(c[0], c[1]); }, 1500); check('a mistake in the controller is noticed (' + (i + 1) + ')', m[0] > 0 || m[1] > 0);
});

// ---- the card: a pretended one, bit by bit ----
function Card(kind) { // kind: 'large', 'small' (counts in bytes), 'old' (doesn't know command 8), 'dead'
  this.kind = kind; this.data = new Map(); this.bits = 0; this.inn = 0; this.out = []; this.byte = 255; this.pos = 0; this.cmd = []; this.app = false; this.awake = 0; this.idle = true; this.give = null; this.clocks = 0; this.bad = ''; this.crc = 0;
}
Card.prototype.sector = function (a) { var n = this.kind === 'large' ? a : a / 512; if (n % 1) { this.bad = 'address ' + a; n |= 0; } if (!this.data.has(n)) { var b = Buffer.alloc(512); for (var i = 0; i < 512; i++) b[i] = n * 7 + i * (3 + (i >> 8)); this.data.set(n, b); } return this.data.get(n); };
Card.prototype.command = function (c) {
  var n = c[0] & 63, a = c.readUInt32BE(1), r1 = this.idle ? 1 : 0, o = [255];
  if (n === 0) { if (c[5] !== 0x95) this.bad = 'checksum of command 0'; this.idle = true; o.push(1); }
  else if (n === 8) { if (this.kind === 'old') o.push(5); else { if (c[5] !== 0x87) this.bad = 'checksum of command 8'; o.push(1, 0, 0, 1, a & 255); } }
  else if (n === 55) { this.app = true; o.push(r1); }
  else if (n === 41) { if (!this.app) this.bad = 'command 41 without 55'; this.app = false; if (++this.awake > 3) this.idle = false; o.push(this.idle ? 1 : 0); }
  else if (n === 58) o.push(r1, this.kind === 'large' ? 0xC0 : 0x80, 0xFF, 0x80, 0);
  else if (n === 16) { if (a !== 512) this.bad = 'size ' + a; o.push(r1); }
  else if (n === 17) { o.push(0); for (var i = rnd(20); i--;) o.push(255); o.push(0xFE); o = o.concat(Array.from(this.sector(a)), [1, 2]); }
  else if (n === 24) { o.push(0); this.give = { to: a, data: null }; }
  else { this.bad = 'command ' + n; o.push(4); }
  this.out = this.out.concat(o);
};
Card.prototype.tick = function (sclk, mosi, cs) { // returns what the card puts on its wire
  if (this.kind === 'dead') return 1;
  if (sclk && !this.was) { this.clocks++; if (!cs) { this.inn = this.inn << 1 & 255 | mosi; } }
  if (!sclk && this.was && !cs) {
    if (++this.bits === 8) {
      this.bits = 0; var b = this.inn, g = this.give; this.byte = this.out.length ? this.out.shift() : 255;
      if (g && g.data) { g.data.push(b); if (g.data.length === 514) { this.sector(g.to).set(g.data.slice(0, 512)); this.give = null; this.out = [0xE5]; for (var i = 1 + rnd(30); i--;) this.out.push(0); this.byte = this.out.shift(); } }
      else if (g && b === 0xFE) g.data = [];
      else if (!g) { if (this.cmd.length || (b & 0xC0) === 0x40) this.cmd.push(b); if (this.cmd.length === 6) { this.command(Buffer.from(this.cmd)); this.cmd = []; this.byte = this.out.shift(); } }
    }
  }
  if (cs) { this.bits = 0; this.cmd = []; this.out = []; this.byte = 255; }
  this.was = sclk; return cs ? 1 : this.byte >> 7 - this.bits & 1;
};
function reader(card) {
  var c = load(['board/sdcard.v'], 'wick_sdcard'), box = new Uint32Array(128);
  c.set('miso', 1); c.set('reset', 1); c.run(5); c.set('reset', 0);
  function transfer(write, sector) {
    var got = [], t; c.set('go', 1); c.set('write', write); c.set('sector', sector);
    for (t = 0; t < 3e6; t++) {
      c.set('miso', card.tick(c.get('sclk'), c.get('mosi'), c.get('cs_n'))); c.set('wdata', box[c.get('out_at')] | 0); c.run(1);
      if (c.get('in')) got.push(c.get('rdata')); if (c.get('done')) { c.set('go', 0); return { error: c.get('error'), words: Uint32Array.from(got), ticks: t }; }
    }
    return { error: 2, words: got };
  }
  return { transfer: transfer, box: box, chip: c };
}
['large', 'small', 'old'].forEach(function (kind) {
  var card = new Card(kind), r = reader(card), ok = true, t = 0, i, j, a, x;
  for (i = 0; i < 12; i++) {
    a = rnd(5) + (kind === 'large' ? 5000000 : 100);
    if (rnd(2)) { for (j = 0; j < 128; j++) r.box[j] = rnd(65536) * 65536 + rnd(65536); x = r.transfer(1, a); ok = ok && !x.error && Buffer.compare(card.sector(kind === 'large' ? a : a * 512), Buffer.from(r.box.buffer)) === 0; }
    else { x = r.transfer(0, a); ok = ok && !x.error && x.words.length === 128 && Buffer.compare(card.sector(kind === 'large' ? a : a * 512), Buffer.from(x.words.buffer)) === 0; t = x.ticks; }
  }
  check('card: ' + kind, ok && !card.bad, card.bad || JSON.stringify(x).slice(0, 200)); if (kind === 'large') check('a sector is read in 0.6 ms', t < 40 * 600, t);
});
(function () { var card = new Card('dead'), r = reader(card), x = r.transfer(0, 5); check('no card: it waits', x.error === 2 && !r.chip.get('works')); card.kind = 'large'; x = r.transfer(0, 5); check('the card is put in later', !x.error && x.words.length === 128); card.kind = 'dead'; x = r.transfer(0, 5); check('the card is taken out: an error', x.error === 1); })();

// ---- the picture: what the encoder sends, taken apart again by the rules of a screen ----
(function () {
  var c = load(['board/dvi.v'], 'wick_tmds'), wrong = 0, sum = 0, far = 0, special = { 0x354: 0, 0xAB: 1, 0x154: 2, 0x2AB: 3 }, sent = [], changes = 0, n = 0;
  for (var i = 0; i < 60000; i++) {
    var go = i % 900 > 160 ? 1 : 0, v = i < 9000 ? i & 255 : rnd(4) ? rnd(256) : 16, sign = rnd(4); c.set('go', go); c.set('c', v); c.set('sign', sign); c.run(1); sent.push([go, v, sign]);
    if (i < 1) continue; var w = c.get('word'), o = sent[i - 1], d = w & 255, got, k;
    if (!o[0]) { if (special[w] !== o[2]) wrong++; sum = 0; continue; }
    if (w & 512) d ^= 255; got = d & 1; for (k = 1; k < 8; k++) got |= ((d >> k ^ d >> k - 1) & 1 ^ (w & 256 ? 0 : 1)) << k; if (got !== o[1]) wrong++;
    for (k = 0; k < 10; k++) { sum += w >> k & 1 ? 1 : -1; if (k && (w >> k ^ w >> k - 1) & 1) changes++; } far = Math.max(far, Math.abs(sum)); n++;
  }
  check('colours arrive', wrong === 0, wrong + ' wrong'); check('as many ones as zeros', far <= 12, far); check('few changes', changes / n < 5.2, changes / n);
})();
(function () { // lines and pictures: 800 x 525 points, and the signals at their places
  var c = load([{ name: 'screen.v', text: text('screen.v').replace('posedge pclk', 'posedge clk') }], 'wick_screen'), v = 0, h = [], vs = 0, wants = 0, last = 0, was = 1, i, t0 = -1; c.set('go', 1); c.set('lit', 1); c.set('pointer', 8);
  for (i = 0; i < 1024; i++) { c.set('line_write', 1); c.set('line_at', i); c.set('line_data', (i << 1 | 1) * 65536 + (i << 1)); c.run(1); } c.set('line_write', 0);
  for (i = 0; i < 840000; i++) { c.run(1); if (!c.get('hsync')) { if (was) h.push(i); was = 0; } else was = 1; if (!c.get('vsync')) { vs++; if (t0 < 0) t0 = i; } if (c.get('visible')) { v++; } if (c.get('line_want') !== last) { last = c.get('line_want'); wants++; } }
  check('visible points', v === 614400, v); check('lines', h.length === 1050 && h.every(function (x, k) { return !k || x - h[k - 1] === 800; }), h.length); check('pictures', vs === 3200, vs); check('every line is asked for', wants === 960, wants);
})();

// ---- the serial line and the buttons ----
(function () {
  var c = load(['board/input.v'], 'wick_serial'), T = 347, said = 'Hello, Lantern!\n', sent = 0, bits = [], events = [], got = '', at = -1, was = 1, n, byte = 0, i;
  function put(b) { bits.push(0); for (var k = 0; k < 8; k++) bits.push(b >> k & 1); bits.push(1); }
  function event(t, a, b, x, spoil) { var p = Buffer.alloc(13), sum = 0; p[0] = t; p.writeInt32LE(a, 1); p.writeInt32LE(b, 5); p.writeInt32LE(x, 9); put(0xE7); p.forEach(function (v) { sum ^= v; put(v); }); put(sum ^ spoil); }
  event(3, 300, 200, 1, 0); event(1, 97, 97, 0, 0); event(4, 5, 6, 7, 1); put(0x55); event(6, -120, 3, 0x12345678, 0);
  c.set('wire_in', 1); c.set('reset', 1); c.run(3); c.set('reset', 0); c.run(50);
  for (i = 0; i < bits.length * T * 1.01 + 5000; i++) {
    c.set('wire_in', i / (T * 1.01) < bits.length ? bits[Math.floor(i / (T * 1.01))] : 1);                 // the PC's clock is a little slow
    c.set('text_new', sent < said.length ? 1 : 0); c.set('text', said.charCodeAt(sent++) || 0); c.run(1);
    if (c.get('event_new')) events.push([c.get('event_type'), c.get('event_a') | 0, c.get('event_b') | 0, c.get('event_c') | 0].join());
    var w = c.get('wire_out'); if (at < 0) { if (was && !w) { at = Math.floor(T / 2); n = 0; } } else if (at-- === 0) { if (n > 0 && n < 9) byte |= w << n - 1; if (n++ === 9) { got += String.fromCharCode(byte); byte = 0; at = -1; } else at = T - 1; } was = w;
  }
  check('events come in', events.join(' ') === '3,300,200,1 1,97,97,0 6,-120,3,305419896', events.join(' ')); check('text goes out', got === said, JSON.stringify(got));
})();
(function () {
  var c = load(['board/input.v'], 'wick_buttons', { params: { MHZ: 1 } }), e = [], i; c.set('reset', 1); c.run(2); c.set('reset', 0);
  function hold(b, ms) { c.set('button', b); for (i = 0; i < ms * 1000; i++) { c.run(1); if (c.get('event_new')) e.push([c.get('event_type'), c.get('event_a'), c.get('event_b'), c.get('event_c')]); } }
  hold(2, 100); hold(0, 50); hold(16, 50); hold(0, 50); hold(32, 50); hold(0, 50); hold(1, 3000); var x = e.filter(function (v) { return v[0] !== 3; }).map(function (v) { return v.join(); });
  check('buttons', x.length === 4 && x[0] === '4,' + e[11][1] + ',240,0' && /^5,/.test(x[1]) && /^4,.*,2$/.test(x[2]), JSON.stringify(x)); check('the pointer stops at the edge', e[0][1] > 320 && e[e.length - 1][1] === 0, JSON.stringify([e[0], e[e.length - 1]]));
})();
console.log('parts for a real board, in simulation only: ' + pass + ' of ' + (pass + fail) + ' checks hold'); process.exitCode = fail ? 1 : 0;
