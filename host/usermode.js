'use strict';
// Runs one program without the operating system: system calls are carried out by the host.
// Node only; a development tool (tools/tlw.js run) and the basis of the headless tests.
var fs = require('fs'), path = require('path'), isa = require('./isa.js');
var CODE = 0x11000, DATA = 0x810000, STACK = 1 << 20;
var KEYS = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, Delete: 127, ArrowLeft: 256, ArrowRight: 257, ArrowUp: 258, ArrowDown: 259, Home: 260, End: 261, PageUp: 262, PageDown: 263, Insert: 264, Shift: 265, Control: 266, Alt: 267, Meta: 268, PrintScreen: 269, ContextMenu: 270 };
for (var i = 1; i <= 12; i++) KEYS['F' + i] = 270 + i;

// opts: {args, root (the host's folder for /) or path (a function: path here -> path there) and cwd, interp, check, events, shot, stdin, out(bytes), log(bytes), net, frames, limit}
function run(img, opts) {
  opts = opts || {};
  var relocate = require('../toolchain/backend.js').relocate, Symbols = require('./trace.js').Symbols, Cpu, cpu, shadow = null;
  if (opts.check) { var C = require('./check.js'); Cpu = C.checkedCpu(); } else Cpu = require('./cpu.js').Cpu;
  cpu = new Cpu({ ram: opts.ram || 256 << 20, jit: opts.interp || opts.check ? null : require('./jit.js').Jit });
  cpu.reset(0);
  var M = cpu.M32, U8 = cpu.U8, B = isa.BASE, r = relocate(img, CODE, DATA), trace = new Symbols(img, CODE);
  M.set(r.code, (CODE - B) >> 2); U8.set(r.data, DATA - B);
  var heapAt = (DATA + r.data.length + img.bss + 4095) & -4096, freed = new Map(), sizes = new Map();
  var codeAt = (CODE + r.code.length * 4 + 4095) & -4096, codeKept = new Map(), codeGone = []; // memory for code made at run time; what was given back
  var tp = heapAt; heapAt += 4096; var stackLow = heapAt; heapAt += opts.stack || STACK;
  M[(tp - B) >> 2] = stackLow + 4096; M[(tp + 4 - B) >> 2] = stackLow + (opts.stack || STACK);
  if (opts.check) { cpu.shadow = shadow = new C.Shadow(cpu, function (msg, pc) { fail('memory check: ' + msg, pc); }); }
  var result = { code: null, error: null, trace: null, out: '' }, t0 = process.hrtime.bigint(), root = path.resolve(opts.root || '.');
  function us() { return Number((process.hrtime.bigint() - t0) / 1000n); }
  function fail(msg, pc) { if (result.code !== null) return; result.code = 101; result.error = msg; result.trace = trace.unwind(cpu, pc); cpu.stop = true; }
  function bytes(p, n) { return n > 0 ? U8.subarray(p - B, p - B + n) : new Uint8Array(0); }
  function text(p, n) { return Buffer.from(bytes(p, n)).toString('utf8'); }
  function copy(part, p) { if (part.length) U8.set(part, p - B); } // a null pointer is fine when there is nothing to copy
  function put(p, s) { var b = Buffer.from(s); U8.set(b, p - B); return b.length; }
  function join(n) { // nothing left: puts free pieces that lie side by side together and cuts one of n bytes off, as the kernel can
    var l = [], r = [], i, best = -1; freed.forEach(function (a, size) { a.forEach(function (p) { l.push([p, size]); }); }); l.sort(function (a, b) { return a[0] - b[0]; });
    l.forEach(function (x) { var q = r[r.length - 1]; if (q && q[0] + q[1] === x[0]) q[1] += x[1]; else r.push(x); });
    if (r.length && r[r.length - 1][0] + r[r.length - 1][1] === heapAt) { i = heapAt; heapAt = r.pop()[0]; U8.fill(0, heapAt - B, i - B); }
    for (i = 0; i < r.length; i++) if (r[i][1] >= n && (best < 0 || r[i][1] < r[best][1])) best = i;
    if (heapAt + n > B + cpu.ram - 8192 && best >= 0 && r[best][1] > n) { r.push([r[best][0] + n, r[best][1] - n]); r[best][1] = n; }
    freed.clear(); r.forEach(function (x) { if (!freed.has(x[1])) freed.set(x[1], []); freed.get(x[1]).push(x[0]); });
    return heapAt + n <= B + cpu.ram - 8192 || best >= 0;
  }
  function get(n) {
    if (n <= 0 || n > cpu.ram) return 0;
    n = (n + 4095) & -4096; var f = freed.get(n), p;
    if (f && f.length) { p = f.pop(); U8.fill(0, p - B, p - B + n); } else { if (heapAt + n > B + cpu.ram - 8192 && !join(n)) return 0; f = freed.get(n); if (f && f.length) { p = f.pop(); U8.fill(0, p - B, p - B + n); } else { p = heapAt; heapAt += n; } }
    sizes.set(p, n); if (shadow) shadow.pages(p - B, n, 0xFF); return p;
  }
  function put(a) { var n = sizes.get(a); sizes.delete(a); if (!freed.has(n)) freed.set(n, []); freed.get(n).push(a); if (shadow) shadow.pages(a - B, n, 0xFE); }
  function file(p) { p = path.posix.resolve(cwd, p); return opts.path ? opts.path(p) : path.resolve(root, '.' + p); }
  function err(e) { return { ENOENT: -1, EEXIST: -3, EISDIR: -5, ENOTDIR: -6, ENOTEMPTY: -7, EPERM: -12, EACCES: -12 }[e.code] || -2; }
  // arguments
  var args = opts.args || [], ap = get(args.length * 8 + 8), ax = [];
  args.forEach(function (a, i) { var b = Buffer.from(a), q = get(b.length + 8); U8.set(b, q - B); M[(ap - B >> 2) + i * 2] = q; M[(ap - B >> 2) + i * 2 + 1] = b.length; });
  if (shadow) shadow.map.fill(0);
  var cwd = opts.cwd || '/', handles = [null, null, null], wins = [], stdin = opts.stdin ? Buffer.from(opts.stdin) : Buffer.alloc(0), events = (opts.events || []).slice(), queue = [], timers = 0, frames = opts.frames === undefined ? 60 : opts.frames, clip = Buffer.alloc(0), shots = 0, simTime = 0, conns = [];
  function writeOut(b, log) { b = Buffer.from(b); if (log) { if (opts.log) opts.log(b); else process.stderr.write(b); } else if (opts.out) opts.out(b); else { result.out += b.toString('latin1'); if (opts.echo) process.stdout.write(b); } }
  function shot(name) { var w = wins.filter(Boolean).pop(); if (!w) return; fs.writeFileSync(name, require('./png.js').png(U8.subarray(w.px - B, w.px - B + w.w * w.h * 4), w.w, w.h)); shots++; }
  function nextEvent(out, wait) {
    while (!queue.length && events.length) {
      var e = events.shift(), win = wins.findIndex(Boolean), mods = e.mods | 0;
      if (e.shot) { queue.push('shot:' + e.shot); continue; }
      if (e.text !== undefined) { Array.from(e.text).forEach(function (c) { var cp = c.codePointAt(0); cp = cp === 10 ? 13 : cp; queue.push([1, win, 0, 0, cp > 64 && cp < 91 ? cp + 32 : cp, cp === 13 ? 0 : cp, mods, 0], [2, win, 0, 0, cp, 0, mods, 0]); }); }
      else if (e.key) { var k = KEYS[e.key] || e.key.charCodeAt(0); queue.push([1, win, 0, 0, k, k >= 32 && k < 127 && !(mods & 6) ? k : 0, mods, 0], [2, win, 0, 0, k, 0, mods, 0]); }
      else if (e.click) { queue.push([3, win, e.click[0], e.click[1], 0, 0, mods, 0], [4, win, e.click[0], e.click[1], 0, 0, mods, e.button | 0], [5, win, e.click[0], e.click[1], 0, 0, mods, e.button | 0]); if (e.double) queue.push([4, win, e.click[0], e.click[1], 0, 0, mods, 0], [5, win, e.click[0], e.click[1], 0, 0, mods, 0]); }
      else if (e.drag) { queue.push([4, win, e.drag[0], e.drag[1], 0, 0, mods, 0], [3, win, e.drag[2], e.drag[3], 0, 0, mods, 1], [5, win, e.drag[2], e.drag[3], 0, 0, mods, 0]); }
      else if (e.move) queue.push([3, win, e.move[0], e.move[1], 0, 0, mods, e.button | 0]);
      else if (e.wheel) queue.push([6, win, e.at ? e.at[0] : 10, e.at ? e.at[1] : 10, 0, 0, mods, e.wheel]);
      else if (e.close) queue.push([7, win, 0, 0, 0, 0, 0, 0]);
      else if (e.resize) queue.push(['resize', win, e.resize[0], e.resize[1]]);
      else if (e.frames) { for (var q = 0; q < e.frames; q++) queue.push([11, win, 0, 0, 0, 0, 0, 0]); }
      else if (e.raw) queue.push(e.raw);
    }
    if (queue.length) {
      var ev = queue.shift();
      if (typeof ev === 'string') { shot(ev.slice(5)); return nextEvent(out, wait); }
      if (ev[0] === 'resize') { var w = wins[ev[1]]; w.w = ev[2]; w.h = ev[3]; if (w.old) put(w.old); w.old = w.px; w.px = get(w.w * w.h * 4);      /* the program may still paint into the one before */ if (shadow) shadow.pages(w.px - B, (w.w * w.h * 4 + 7) & -8, 0); ev = [8, ev[1], ev[2], ev[3], 0, 0, 0, 0]; }
      if (ev[0] === 11) simTime += timers;
      for (var i = 0; i < 8; i++) M[(out - B >> 2) + i] = ev[i];
      return 1;
    }
    if (timers && frames-- > 0) { simTime += timers; queue.push([11, wins.findIndex(Boolean), 0, 0, 0, 0, 0, 0]); return nextEvent(out, wait); }
    if (wait === 0) return idle++ > 100000 ? finish(0) : 0;
    return finish(0); // nothing will ever happen: end of the script
  }
  var idle = 0, pcm = opts.samples || new (require('./samples.js').Samples)(function () { return us() / 1000 + simTime; }), pcmOwned = pcm.s.map(function () { return false; });
  function finish(code) { if (result.code === null) result.code = code; cpu.stop = true; return 0; }
  cpu.onSys = function (n) {
    var a = M[1], b = M[2], c = M[3], d = M[4], e = M[5], v = 0, h, p, st;
    try {
      switch (n) {
        case 1: finish(a); return;
        // the computer around us, the desktop: nothing there
        case 14: M[c - B >> 2] = 0; M[(c - B >> 2) + 1] = 0; M[(c - B >> 2) + 2] = 0; break;
        case 15: case 16: case 19: case 65: case 66: case 68: case 69: case 72: case 57: break;
        case 29: case 39: case 56: case 58: case 73: case 74: v = -1; break;
        case 75: v = 0; break;
        case 17: case 18: case 67: case 78: v = -12; break;
        case 80: for (p = 0; p < 5; p++) M[(a - B >> 2) + p] = 0; break;
        case 81: v = a ? 0 : -6; break;
        case 82: break;
        case 83: case 84: case 85: case 86: case 87: v = -12; break;
        case 76: M[a - B >> 2] = 0; M[(a - B >> 2) + 1] = 0; M[(a - B >> 2) + 2] = 0; break;
        case 77: p = Buffer.from(a === 2 ? require('./link.js').HOME : '').subarray(b, b + d); copy(p, c); v = p.length; break;
        case 2: h = handles[a]; if (a === 1 || a === 2) { writeOut(bytes(b, c), a === 2); v = c; } else if (!h) v = -2; else { fs.writeSync(h.fd, bytes(b, c), 0, c, h.pos); h.pos += c; v = c; } break;
        case 3: h = handles[a]; if (a === 0) { p = stdin.subarray(0, c); copy(p, b); stdin = stdin.subarray(p.length); v = p.length; } else if (!h) v = -2; else { v = fs.readSync(h.fd, U8, b - B, c, h.pos); h.pos += v; } break;
        case 4: v = get(a); break;
        case 5: if (!sizes.has(a)) { fail('mem_put of an address that is not a block', cpu.pc - 4); return; } put(a); break;
        case 6: v = Math.floor(us() / 1000) + simTime; break;
        case 7: v = us() | 0; break;
        case 8: M[a - B >> 2] = Date.now() / 1000; M[(a - B >> 2) + 1] = -new Date().getTimezoneOffset(); break;
        case 9: simTime += a; break;
        case 10: break;
        case 11: v = (Math.random() * 4294967296) | 0; break;
        case 12: fail('panic: ' + text(a, b), cpu.pc - 4); return;
        case 13: writeOut(bytes(a, b), true); break;
        case 20: p = file(text(a, b)); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) { v = -5; break; }
          h = { fd: fs.openSync(p, { 1: 'r', 2: 'w+', 3: fs.existsSync(p) ? 'r+' : 'w+', 4: 'a+' }[c]), pos: 0, path: p }; if (c === 4) h.pos = fs.fstatSync(h.fd).size; handles.push(h); v = handles.length - 1; break;
        case 21: h = handles[a]; if (h) { fs.closeSync(h.fd); handles[a] = null; } else v = -2; break;
        case 22: h = handles[a]; if (!h) { v = -2; break; } h.pos = c === 0 ? b : c === 1 ? h.pos + b : fs.fstatSync(h.fd).size + b; v = h.pos; break;
        case 23: st = fs.statSync(file(text(a, b))); p = c - B >> 2; M[p] = st.isDirectory() ? 2 : 1; M[p + 1] = st.size; M[p + 2] = st.mtimeMs / 1000; M[p + 3] = 0; break;
        case 24: fs.mkdirSync(file(text(a, b))); break;
        case 25: p = file(text(a, b)); if (fs.statSync(p).isDirectory()) fs.rmdirSync(p); else fs.unlinkSync(p); break;
        case 26: fs.renameSync(file(text(a, b)), file(text(c, d))); break;
        case 27: p = Buffer.concat(fs.readdirSync(file(text(a, b)), { withFileTypes: true }).map(function (x) { return Buffer.concat([Buffer.from([x.isDirectory() ? 2 : 1]), Buffer.from(x.name), Buffer.from([0])]); })); copy(p.subarray(0, d), c); v = p.length; break;
        case 28: break;
        case 30: case 31: case 32: v = -12; break;
        case 33: v = -12; break;
        case 34: v = 0; break; case 35: v = 1; break; case 36: v = a === 0 ? (stdin.length || -10) : -2; break;
        case 37: p = file(text(a, b)); if (!fs.existsSync(p)) v = -1; else if (!fs.statSync(p).isDirectory()) v = -6; else cwd = path.posix.resolve(cwd, text(a, b)); break;
        case 38: p = Buffer.from(cwd).subarray(0, b); copy(p, a); v = p.length; break;
        case 90: v = pcmOwned.indexOf(false); if (v >= 0) { pcmOwned[v] = true; pcm.open(v, a, b); } break;
        case 91: v = pcm.write(a, bytes(b, c)); break;
        case 92: pcm.level(a, b, c); break;
        case 93: v = pcm.left(a); break;
        case 94: pcm.drop(a); if (b) pcmOwned[a] = false; break;
        case 40: h = { w: a, h: b, title: text(c, d), px: get(a * b * 4) }; if (shadow) shadow.pages(h.px - B, (a * b * 4 + 7) & -8, 0); wins.push(h); v = wins.length - 1; queue.push([9, v, 0, 0, 0, 0, 0, 0], [13, v, 0, 0, 0, 0, 0, 0]); break;
        case 41: wins[a] = null; if (opts.shot && !shots) shots = 0; break;
        case 42: h = wins[a]; p = b - B >> 2; M[p] = h.px; M[p + 1] = h.w; M[p + 2] = h.h; M[p + 3] = h.w; break;
        case 43: if (opts.shot && wins[a]) { result.last = wins[a]; } break;
        case 44: wins[a].title = text(b, c); break;
        case 45: v = nextEvent(a, b); if (result.code !== null) return; break;
        case 46: break;
        case 47: queue.push(['resize', a, b, c]); break;
        case 48: M[a - B >> 2] = 1024; M[(a - B >> 2) + 1] = 740; break;
        case 49: timers = b; break;
        case 50: clip = Buffer.from(bytes(a, b)); break;
        case 51: copy(clip.subarray(0, b), a); v = clip.length; break;
        case 52: case 53: case 54: case 55: break;
        case 59: if (a === 0) { c = (b + 4095) & -4096; p = codeGone.findIndex(function (x) { return x[1] === c; }); if (p >= 0) { v = codeGone.splice(p, 1)[0][0]; codeKept.set(v, c); } else if (c <= 0 || codeAt + c > DATA) v = 0; else { v = codeAt; codeAt += c; codeKept.set(v, c); } }
          else if (a === 1 && codeKept.has(b)) { c = codeKept.get(b); codeKept.delete(b); codeGone.push([b, c]); U8.fill(0, b - B, b - B + c); if (cpu.jit) cpu.jit.invalidate(b, c); } else if (a === 2 && cpu.jit) cpu.jit.invalidate(b, c); break;
        case 60: if (!opts.net) { v = -1; break; } h = opts.net.open(text(a, b), c, d); conns.push(h); v = conns.length - 1; break;
        case 61: v = conns[a].send(Uint8Array.from(bytes(b, c))); break;
        case 62: p = conns[a].recv(c); if (typeof p === 'number') v = p; else { copy(p, b); v = p.length; } break;
        case 63: v = conns[a].status(); break;
        case 64: conns[a].close(); break;
        case 70: case 95: case 96: case 97: case 106: break;
        case 71: finish(0); return;
        default: fail('unknown system call ' + n, cpu.pc - 4); return;
      }
    } catch (x) { if (!x.code || x.code.indexOf('ERR_') === 0) throw x; v = err(x); }
    M[1] = v;
  };
  cpu.onTrap = function (cause, epc, info, info2) {
    var m = isa.CAUSE_NAME[cause] || 'trap ' + cause;
    if (cause === 4) m = !info && !info2 && cpu.M32[(epc - B) >> 2] >>> 18 ? 'used a null pointer' : 'index ' + info + ' out of bounds, length ' + info2;
    else if (cause === 2 && info) m += ' at ' + isa.hex(info) + (info >>> 0 < 65536 ? ' (null pointer?)' : '');
    else if (cause === 2) m += ' (null pointer?)';
    else if (cause === 5) m = info === 2 ? 'stack overflow' : 'break ' + info;
    if (cause === 2 && cpu.jit) { var self = trace.find(epc); M[31] = M[31]; }
    fail(m, epc); return true;
  };
  M[1] = ap; M[2] = args.length; M[29] = tp; M[30] = stackLow + (opts.stack || STACK) - 64; M[31] = 0;
  cpu.pc = CODE + img.entry;
  var deadline = opts.limit ? Date.now() + opts.limit * (+process.env.LANTERN_PATIENCE || 1) : 0;
  while (result.code === null) {
    var s = cpu.run(5000000);
    if (s === 'halt') { fail(cpu.halted.message || 'halted', cpu.halted.epc); break; }
    if (deadline && Date.now() > deadline) { fail('time limit reached', cpu.pc); break; }
  }
  if (opts.shot) { var w = result.last || wins.filter(Boolean).pop(); if (w) fs.writeFileSync(opts.shot, require('./png.js').png(U8.subarray(w.px - B, w.px - B + w.w * w.h * 4), w.w, w.h)); }
  result.ms = us() / 1000; result.cpu = cpu; result.files = handles;
  handles.forEach(function (h) { if (h) try { fs.closeSync(h.fd); } catch (e) { } });
  return result;
}
module.exports = { run: run, KEYS: KEYS };
