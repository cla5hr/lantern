'use strict';
// The file system against a model in JavaScript: random operations, restart, a full disk, and
// power cuts after any sector write.   node tests/os/fs.test.js [seed] [rounds]
var host = require('./kernel_host.js'), mount = require('./fs_format.js').mount;
var seed0 = +process.argv[2] || 1, rounds = +process.argv[3] || 3, checks = 0, bad = 0;
function fail(m) { bad++; if (bad < 20) console.log('FAIL ' + m); }
function check(ok, m) { checks++; if (!ok) fail(m); return ok; }
function rng(s) { return function (n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor((s >>> 8) / 16777216 * n); }; }
function data(seed, n) { var b = Buffer.alloc(n), x = (Math.imul(seed, 2654435761 | 0) | 1) >>> 0; for (var i = 0; i < n; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; b[i] = x >>> 24; } return b; }
function hash(b) { var h = 7; for (var i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 0x01000193) >>> 0; return ('0000000' + h.toString(16)).slice(-8); }

// The model: two trees; files are immutable Buffers inside {b}, so a snapshot is a shallow copy.
function Model() { this.t = { '/home': 0, '/tmp': 0 }; this.h = {}; } // path -> 0 (directory) or {b: Buffer}
Model.prototype = {
  dir: function (p) { return p.slice(0, p.lastIndexOf('/')); },
  parent: function (p) { // 0 or the error for the directory part
    var parts = p.split('/').slice(1, -1), at = '';
    for (var i = 0; i < parts.length; i++) { at += '/' + parts[i]; if (this.t[at] === undefined) return -1; if (this.t[at] !== 0) return -6; }
    return 0;
  },
  kids: function (p) { for (var k in this.t) if (k.indexOf(p + '/') === 0) return true; return false; },
  busy: function (f) { for (var k in this.h) if (this.h[k] && this.h[k].f === f) return true; return false; },
  open: function (p, mode, real) {
    var e = this.parent(p); if (e) return e;
    if (this.t[p] === 0) return -5;
    if (!this.t[p]) { if (mode === 1) return -1; if (real === -4) return -4; this.t[p] = { b: Buffer.alloc(0) }; }
    if (mode === 2) this.t[p].b = Buffer.alloc(0);
    return this.t[p];
  },
  write: function (f, pos, d, real) { // real: what the machine reported; it may have run out of space
    if (real === -4) return -4;
    if (real >= 0 && real < d.length) d = d.subarray(0, real);
    var n = Buffer.alloc(Math.max(f.b.length, d.length ? pos + d.length : 0)); f.b.copy(n); d.copy(n, pos); f.b = n; return d.length;
  },
  run: function (w, real) {
    var e, f, k = +w[1];
    switch (w[0]) {
      case 'W': case 'A': case 'P': f = this.open(w[1], { W: 2, A: 4, P: 3 }[w[0]], real); return typeof f === 'number' ? f : this.write(f, w[0] === 'W' ? 0 : w[0] === 'A' ? f.b.length : +w[4], data(+w[2], +w[3]), real);
      case 'M': e = this.parent(w[1]); if (e) return e; if (this.t[w[1]] !== undefined) return -3; if (real === -4) return -4; this.t[w[1]] = 0; return 0;
      case 'R': e = this.parent(w[1]); if (e) return e; f = this.t[w[1]]; if (f === undefined) return -1; if (f === 0 && this.kids(w[1])) return -7; if (f && this.busy(f)) return -12; delete this.t[w[1]]; return 0;
      case 'N':
        e = this.parent(w[1]) || this.parent(w[2]); if (e) return e;
        if (w[1].split('/')[1] !== w[2].split('/')[1]) return -12;
        f = this.t[w[1]]; if (f === undefined) return -1; if (w[1] === w[2]) return 0; if (w[2].indexOf(w[1] + '/') === 0) return -2;
        var o = this.t[w[2]]; if (o === 0) return -3; if (o !== undefined && f === 0) return -6; if (o && this.busy(o)) return -12; if (o === undefined && real === -4) return -4;
        if (f === 0) for (k in Object.assign({}, this.t)) if (k.indexOf(w[1] + '/') === 0) { this.t[w[2] + k.slice(w[1].length)] = this.t[k]; delete this.t[k]; }
        this.t[w[2]] = f; delete this.t[w[1]]; return 0;
      case 'O': if (this.h[k]) return -99; f = this.open(w[2], +w[3], real); if (typeof f === 'number') return f; this.h[k] = { f: f, ro: w[3] === '1' }; return 0;
      case 'w': if (!this.h[k]) return -99; if (this.h[k].ro) return -8; return this.write(this.h[k].f, +w[4], data(+w[2], +w[3]), real);
      case 'C': if (!this.h[k]) return -99; this.h[k] = null; return 0;
    }
    return 0;
  },
  snap: function () { var s = {}; for (var k in this.t) if (k.indexOf('/home') === 0) s[k] = this.t[k] ? this.t[k].b : 0; return s; }
};
function script(r, n, big) { // random operations over few names, so that they meet
  var names = ['a', 'b', 'c', 'long name', 'x.txt'], ops = [];
  function path() { var p = r(12) ? '/home' : '/tmp', d = r(4); while (d-- > 0 && r(3)) p += '/' + 'pqr'[r(3)]; return (p + '/' + (r(3) ? names[r(5)].replace(' ', '_') : 'pqr'[r(3)])); }
  function len() { var k = r(10); return k < 4 ? r(200) : k < 7 ? r(9000) : k < 9 ? r(60000) : r(big); }
  for (var i = 0; i < n; i++) {
    var k = r(100), s = r(1e6);
    if (k < 16) ops.push('W ' + path() + ' ' + s + ' ' + len()); else if (k < 28) ops.push('A ' + path() + ' ' + s + ' ' + len()); else if (k < 40) ops.push('P ' + path() + ' ' + s + ' ' + len() + ' ' + (r(5) ? r(70000) : r(big)));
    else if (k < 55) ops.push('M ' + path()); else if (k < 70) ops.push('R ' + path()); else if (k < 82) ops.push('N ' + path() + ' ' + path());
    else if (k < 87) ops.push('O ' + r(4) + ' ' + path() + ' ' + (1 + r(3))); else if (k < 94) ops.push('w ' + r(4) + ' ' + s + ' ' + len() + ' ' + r(70000)); else if (k < 99) ops.push('C ' + r(4)); else ops.push('S');
  }
  return ops;
}
// Runs a script; returns everything the disk did. Each write is one entry per sector.
function run(ops, store, name, noModel) {
  var log = [], op = -1, flushes = [], io = store.io;
  store.io = function (write, sector, mem, at, n) { if (write) for (var i = 0; i < n; i++) log.push([sector + i, Buffer.from(mem.subarray(at + i * 512, at + i * 512 + 512))]); return io.call(store, write, sector, mem, at, n); };
  store.onFlush = function () { flushes.push({ at: log.length, op: op }); };
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/fs_driver.tlw' }, { files: { 'share/ops': ops.join('\n') + '\n' }, user: store, limit: 100000 });
  var add = h.console; h.console = function (l) { var m = /^op (\d+)$/.exec(l); if (m) op = +m[1]; add.call(h, l); };
  h.until(function () { return h.power; }, 600000);
  store.io = io; store.onFlush = null;
  if (!check(h.power && !h.halted, name + ': the machine finishes')) { console.log(h.output.slice(-15).join('\n')); return null; }
  h.output.forEach(function (l) { if (/^hearth:/.test(l)) check(false, name + ': ' + l); });
  var result = {}, tree = {}, inDump = false;
  h.output.forEach(function (l) { var m; if (l === 'dump') inDump = true; else if ((m = /^= (\d+) (-?\d+)$/.exec(l))) result[m[1]] = +m[2]; else if ((m = /^dir (.*)$/.exec(l))) tree[m[1]] = 'dir'; else if ((m = /^file (.*) (-?\d+) (\w+) (\d+)$/.exec(l))) tree[m[1]] = m[2] + ' ' + m[3] + ' ' + m[4]; });
  var model = noModel || new Model(), states = [];
  ops.forEach(function (o, i) { var want = model.run(o.split(' '), result[i]); check(want === result[i], name + ': op ' + i + ' "' + o + '" gives ' + result[i] + ', the model says ' + want); states.push(model.snap()); });
  return { log: log, flushes: flushes, tree: tree, model: model, states: states, free: +/^free (\d+)/.exec(h.output.filter(function (l) { return /^free/.test(l); })[0])[1], result: result };
}
function compareTree(tree, model, name) {
  var want = {}; for (var k in model.t) if (k !== '/home' && k !== '/tmp') want[k] = model.t[k] ? model.t[k].b.length + ' ' + hash(model.t[k].b) + ' ' + model.t[k].b.length : 'dir';
  check(JSON.stringify(Object.keys(want).sort()) === JSON.stringify(Object.keys(tree).sort()), name + ': the same names');
  for (k in want) check(tree[k] === want[k], name + ': ' + k + ' is ' + tree[k] + ', should be ' + want[k]);
}
function same(disk, state) { // problem text or null
  for (var k in state) { if (state[k] === 0) { if (!disk.dirs[k]) return 'directory ' + k + ' is missing'; } else if (!disk.files[k]) return k + ' is missing'; else if (!disk.files[k].equals(state[k])) return k + ' differs (' + disk.files[k].length + ' bytes, should be ' + state[k].length + ')'; }
  for (k in disk.files) if (!state[k]) return k + ' should not be there'; for (k in disk.dirs) if (state[k] !== 0) return 'directory ' + k + ' should not be there';
  return null;
}
function cuts(got, sectors, r, many, name, real) {
  var img = Buffer.alloc(sectors * 512), at = 0, points = [], i, booted = 0;
  for (i = 0; i < many; i++) points.push(r(got.log.length + 1));
  got.flushes.forEach(function (f) { if (r(6) === 0) for (var d = 0; d < 5; d++) points.push(Math.max(0, f.at - r(4 << r(5)))); });
  points.sort(function (a, b) { return a - b; });
  points.forEach(function (p) {
    for (; at < p; at++) got.log[at][1].copy(img, got.log[at][0] * 512);
    var done = -1; for (i = 0; i < got.flushes.length && got.flushes[i].at <= p; i++) done = i;
    var next = got.flushes[done + 1], disk = mount(img, sectors / 8), empty = { '/home': 0 };
    // The first two flushes belong to formatting. A cut inside a commit may show the old or the new state.
    function state(f) { return f && f.op >= 0 ? got.states[f.op] : empty; }
    if (disk.fresh) { check(done < 1, name + ': cut at ' + p + ' lost the whole disk'); return; }
    if (!check(disk.problems.length === 0, name + ': cut at ' + p + ': ' + disk.problems.slice(0, 3).join(', '))) return;
    var a = same(disk, state(got.flushes[done])), b = next ? same(disk, state(next)) : a;
    check(a === null || b === null, name + ': cut at ' + p + ' (after op ' + (got.flushes[done] || {}).op + '): ' + a + ' / ' + b);
    if (booted < real && (disk.torn || disk.repeated || r(points.length) < 2) && r(3) === 0) { // now let the kernel mount it
      booted++; var s = new host.Store(sectors); s.io(true, 0, img, 0, sectors); var again = run([], s, name + ' after a cut at ' + p, new Model()), files = {};
      if (again) { for (var k in disk.files) files[k] = disk.files[k].length + ' ' + hash(disk.files[k]) + ' ' + disk.files[k].length; for (k in disk.dirs) if (k !== '/home') files[k] = 'dir'; check(JSON.stringify(Object.entries(files).sort()) === JSON.stringify(Object.entries(again.tree).sort()), name + ': the kernel sees the same after a cut at ' + p); }
    }
  });
  return points.length;
}
var total = 0, ops = 0;
for (var k = 0; k < rounds; k++) {
  var seed = seed0 + k, r = rng(seed * 7919), small = k % 3 === 2, sectors = small ? 2400 : 32768, store = new host.Store(sectors), name = 'seed ' + seed + (small ? ' (small disk)' : '');
  var list = script(r, 260, small ? 300000 : k % 3 === 1 ? 1000000 : 200000); ops += list.length;
  var got = run(list, store, name); if (!got) continue;
  compareTree(got.tree, got.model, name);
  var img = Buffer.alloc(sectors * 512); store.io(false, 0, img, 0, sectors);
  var disk = mount(img, sectors / 8); check(disk.problems.length === 0, name + ': the disk is in order: ' + disk.problems.slice(0, 5).join(', '));
  check(got.free === Math.max(disk.free - 16, 0) * 4, name + ': free space ' + got.free + ' KB, really ' + (disk.free - 16) * 4);
  // restart with the same disk: everything in /home is there, /tmp is empty; then go on with it
  var m = new Model(); for (var p in got.model.t) if (p.indexOf('/home/') === 0) m.t[p] = got.model.t[p];
  var more = script(r, 40, 100000), second = run(more, store, name + ' restarted', m); if (second) compareTree(second.tree, second.model, name + ' restarted');
  total += cuts(got, sectors, r, 70, name, 10);
}
console.log('file system: ' + (checks - bad) + ' of ' + checks + ' checks passed (' + ops + ' random operations, ' + total + ' power cuts)');
process.exitCode = bad ? 1 : 0;
