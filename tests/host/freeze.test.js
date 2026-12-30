'use strict';
// Computers that are frozen in the middle of things and go on in another machine (host/freeze.js): with the other engine, on another
// screen, by way of a file and without. Then the file itself: whole, cut, changed, from another version, and made by somebody who means harm.   [-v]
var F = require('../../host/freeze.js'), K = require('../os/kernel_host.js'), W = require('../../host/wire.js'), H = require('../../host/headless.js'), D = require('../../host/machine.js'), fs = require('fs'), path = require('path');
var verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0, seed = 20261230;
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 600))); }
function rnd(n) { seed = Math.imul(seed, 1103515245) + 12345 | 0; return (seed >>> 8) % n; }
function whole(l) { return new Uint8Array(Buffer.concat(l)); }
function pack(s, how) { return new Promise(function (r) { F.pack(s, how, r); }); }
function unpack(b, how) { return new Promise(function (r) { F.unpack(b, how, r); }); }
var P = { 'apps/desktop.lx': 'tests/host/freeze.tlw' }, img = K.image(P), lines = [], echo = { open: function (host, port, flags, news) { var q = [], open = true; setTimeout(news, 0); return { status: function () { return open ? 2 : 0; }, send: function (b) { q.push(b); news(); return b.length; }, waiting: function () { return q.length ? q[0].length : 0; }, recv: function () { return q.length ? q.shift() : new Uint8Array(0); }, close: function () { open = false; } }; } };
function log(l) { if (/^[=~]/.test(l) || /crash|HALT|unknown|error/.test(l)) lines.push(l); if (verbose) console.log('     ' + l); }
function boot(o) { return new H.Headless(img, Object.assign({ log: log, net: echo, user: new K.Store(4096), ram: 67108864, limit: 100000 }, o)); }
function wire() { return W.create({ RTC: function () { }, base: 'https://x/', now: function () { return 0; }, timer: function () { }, stop: function () { } }); }
function sorted(o) { return Object.keys(o).sort().map(function (k) { return k + ' ' + (k === 'names' ? '' : JSON.stringify(o[k])); }).join(); }
function works(l) { return l.filter(function (x) { return x[0] === '='; }); }

(async function () {
  // ---- in the middle of work, again and again ----
  var h = boot({}), want, n, s, b, i, r, times = [], quiet = 0, was;
  h.until(function () { return lines.some(function (l) { return /files gave/.test(l); }); }, 60000); want = works(lines); check('without a freeze', want.length === 6 && !lines.some(function (l) { return /crash|HALT/.test(l); }), lines);
  for (var way = 0; way < 3; way++) {      // 0: straight into the next machine, 1: by way of a file, 2: the same without the browser's packer
    lines = []; h = boot({ interp: way === 1 });
    for (n = 0; n < (way ? 7 : 25) && h.m.on; n++) {
      h.wait(20 + rnd(way ? 260 : 110)); if (!h.m.on || lines.some(function (l) { return /files gave/.test(l); })) break;
      was = process.hrtime.bigint(); s = h.m.freeze(); times.push(Number(process.hrtime.bigint() - was) / 1e6); if (!s) { check('a quiet moment is found', false); break; } if (h.m.cpu.waiting) quiet++;
      if (way) { b = whole(await pack(s, { own: way === 2 })); r = await unpack(b, { own: way === 2, system: way === 1 ? img.system : null }); if (way === 2) { r = await unpack(whole(await pack(s, { own: true, system: null })), { own: true, system: img.system }); } if (r.why) { check('it comes out of the file', false, r); break; } check('exactly as it went in', sorted(r.state) === sorted(s.state) && Buffer.compare(r.memory, s.memory) === 0 && Buffer.compare(r.disk, s.disk) === 0 && r.pages.join() === s.pages.join() && r.chunks.join() === s.chunks.join() && !r.foreign); s = r; }
      h.m.on = false; h = boot({ thaw: s, interp: n % 2 === (way === 1 ? 1 : 0), width: 500 + rnd(900), height: 400 + rnd(500) });
    }
    h.until(function () { return lines.some(function (l) { return /files gave/.test(l); }); }, 60000);
    check('frozen ' + n + ' times, way ' + way + ', and all is right', JSON.stringify(works(lines)) === JSON.stringify(want) && n > 4 && !lines.some(function (l) { return /crash|HALT/.test(l); }), lines);
  }

  // ---- what is cut off ----
  function saw(x) { return lines.indexOf(x) >= 0; }
  lines = []; var w1 = wire(), w2 = wire(); h = boot({ wire: w1 }); h.until(function () { return saw('= files gave 0'); }, 60000); h.wait(700); check('the devices are in use', saw('~ heard 5') && w1.name(0) === 'test', lines);
  h.m.send(1, 97, 97, 0); h.m.send(1, 1077, 1077, 0); h.m.send(3, 400, 300, 0); h.m.send(4, 400, 300, 0); h.m.send(12, 257, 1, 0); h.wait(300); s = h.m.freeze(); check('it knows what is held down', s.state.keys.slice().sort().join() === '-1,-11,1077,97' && s.state.lines === 1 && s.state.streams[0].join() === '22050,1,90,30' && s.state.names[0] === 'test', s.state);
  n = lines.length; h.wait(200); check('the first one goes on undisturbed', lines.slice(n).length === 0 && w1.name(0) === 'test', lines.slice(n)); h.m.on = false; lines = [];
  b = whole(await pack(s, {})); r = await unpack(b, { system: img.system }); h = boot({ thaw: r, wire: w2, width: 480, height: 640, interp: true }); h.wait(600);
  check('keys and buttons are up', saw('~ up 97') && saw('~ up 1077') && saw('~ button up 0'), lines); check('the line is cut, and says so', saw('~ line 4') && saw('~ then -10'), lines); check('the friend may be somebody else', saw('~ wire -1') && w2.name(0) === 'test', lines); check('games stand still', saw('~ blur') && saw('~ focus') && lines.indexOf('~ blur') < lines.indexOf('~ focus'), lines); check('the window fits the new screen', saw('~ width 480'), lines);
  h.until(function () { return !h.m.on; }, 20000); check('the sound goes on in its own pace', !lines.some(function (l) { return /= sound/.test(l); }) && h.samples.tape.length > 10 && h.samples.tape.every(function (t) { return t.rate === 22050 && t.kind === 1 && t.vol === 90 && t.pan === 30; }), lines); check('and it ends as it should', saw('= heard 5') && saw('~ size 480') && !h.halted, lines);
  h = boot({ thaw: r }); lines = []; h.wait(500); check('without a wire', h.m.wires[0] === 'test' && saw('~ wire -1') && !h.halted, lines); h.m.on = false;

  // ---- the file ----
  var plain = await pack(s, { sum: F.crc32(s.system) | 0 }), full = whole(await pack(s, { system: require('zlib').deflateRawSync(s.system) })), l = F.look(b), other = Buffer.from(img.system), big = r;
  check('what it says about itself', !l.why && l.ram === 67108864 && l.width === 1024 && l.height === 700 && l.size === b.length && !l.system && l.when === s.when && l.made === 1700000000, l); check('with its own system disk', F.look(full).system && full.length > b.length, full.length);
  r = await new Promise(function (y) { F.shown(b, l, y); }); check('its picture', r && r.w === 320 && r.h === 218 && r.rgb.some(function (v) { return v > 100; }), r && [r.w, r.h]);
  other[600] ^= 1; r = await unpack(b, { system: other }); check('another version, and it brings nothing: said, not crashed', r.why === F.WHY.SYSTEM, r.why);
  r = await unpack(full, { system: other }); check('another version, and it brings its own', !r.why && r.foreign && Buffer.compare(r.system, s.system) === 0, r.why); lines = []; h = boot({ thaw: r }); h.wait(400); check('it runs from its own', !h.halted && saw('~ blur'), lines); h.m.on = false;
  check('something else', F.look(Buffer.from('PK\x03\x04 a zip file, and nothing of ours at all')).why === F.WHY.NONE && F.look(new Uint8Array(0)).why === F.WHY.NONE);
  r = b.slice(); r[8]++; check('a newer format', F.look(r).why === F.WHY.NEWER); r = b.slice(); r[10]++; check('newer devices', F.look(r).why === F.WHY.NEWER);
  for (i = 0; i < 400; i++) { n = i < F.HEAD + 20 ? i : rnd(b.length); r = F.look(b.subarray(0, n)); if (r.why !== (n < 8 ? F.WHY.NONE : F.WHY.CUT)) break; } check('cut anywhere', i === 400, [i, n, r]);
  r = whole([b, Buffer.from('x')]); check('something behind it', F.look(r).why === F.WHY.DAMAGED);
  for (i = 0, n = 0; i < 60; i++) { r = b.slice(); r[8 + rnd(i < 30 ? F.HEAD - 8 : r.length - 8)] ^= 1 << rnd(8); r = await unpack(r, { system: s.system, own: i % 2 === 1 }); if (!r.why) n++; } check('one bit changed anywhere', n === 0, n);

  // ---- a file by somebody who means harm: all sums are right, the rest isn't ----
  function forge(parts, head) { // parts packed anew, sums made anew
    var v = new DataView(head.buffer, head.byteOffset), k; for (k = 0; k < parts.length; k++) { v.setInt32(52 + k * 12, parts[k].length, true); v.setUint32(56 + k * 12, F.crc32(parts[k]), true); }
    v.setUint32(12, F.crc32(head.subarray(16)), true); return whole([head].concat(parts));
  }
  var zlib = require('zlib'), raw = plain.slice(1).map(function (p) { return p.length ? new Uint8Array(zlib.inflateRawSync(p)) : p; }), taken = 0, ran = 0, thrown = null, whys = {};
  async function tried(f, run) {
    try {
      var r = await unpack(f, { system: s.system, own: rnd(2) === 1 }), g; whys[r.why] = (whys[r.why] || 0) + 1; if (r.why) return; taken++; if (!run) return;
      g = boot({ thaw: r, interp: rnd(3) === 0, width: 320 + rnd(1000), height: 320 + rnd(700), limit: 20000, log: function () { } }); for (var t = 0; t < 6 && g.m.on; t++) { g.m.run(4); g.skip += 5; if (g.m.fb) F.picture(g.m, 100, 100); } g.m.settle(20); ran++; g.m.on = false;
    } catch (e) { thrown = thrown || e.stack; }
  }
  for (i = 0; i < 500; i++) { var hd = new Uint8Array(plain[0]), v = new DataView(hd.buffer); n = 16 + 4 * rnd((F.HEAD - 16) / 4); v.setInt32(n, [0, -1, 1, 2147483647, -2147483648, 4096, 65536, 268435456, 268435457, v.getInt32(n, true) + 1, v.getInt32(n, true) * 2, rnd(1 << 24)][rnd(12)], true); v.setUint32(12, F.crc32(hd.subarray(16)), true); r = whole([hd].concat(plain.slice(1))); try { if (!F.look(r).why) await tried(r, i % 10 === 0); } catch (e) { thrown = thrown || e.stack; } }
  check('500 heads with wrong numbers', !thrown, thrown);
  for (i = 0; i < 160; i++) { // the processor state, the lists of pages and chunks
    var ps = plain.slice(1), k = [1, 1, 1, 2, 4][rnd(5)], c = raw[k].slice(), q; hd = new Uint8Array(plain[0]);
    for (q = 1 + rnd(4); q > 0; q--) c[rnd(c.length)] = rnd(3) ? rnd(256) : 255; if (rnd(8) === 0) c = c.slice(0, rnd(c.length)); new DataView(hd.buffer).setInt32(48 + k * 12, c.length, true); ps[k] = new Uint8Array(zlib.deflateRawSync(c)); await tried(forge(ps, hd), true);
  }
  check('160 with wrong states and lists', !thrown, thrown);
  for (i = 0; i < 40; i++) { // memory: the kernel itself has gone wild
    ps = plain.slice(1); c = raw[3].slice(); hd = new Uint8Array(plain[0]); for (q = 1 << rnd(12); q > 0; q--) c[(rnd(2) ? rnd(256) * 4096 + rnd(4096) : rnd(c.length)) % c.length] = rnd(256); ps[3] = new Uint8Array(zlib.deflateRawSync(c, { level: 1 })); await tried(forge(ps, hd), true);
  }
  check('40 with memory full of nonsense', !thrown, thrown);
  c = new Uint8Array(zlib.deflateRawSync(Buffer.alloc(200000000), { level: 1 })); ps = plain.slice(1); ps[0] = c; hd = new Uint8Array(plain[0]); was = Date.now(); await tried(forge(ps, hd), false); ps = plain.slice(1); ps[1] = c; await tried(forge(ps, hd), false); check('a small file that wants to become a large one', !thrown && Date.now() - was < 4000, [Date.now() - was, thrown]);
  check('some of them were taken and ran', taken > 60 && ran > 60, [taken, ran, whys]);

  // the plain packer, against another reader
  for (i = 0, n = 0; i < 40; i++) { c = Buffer.alloc(rnd(i < 20 ? 40 : 300000)); for (q = 0; q < c.length; q++) c[q] = i % 4 === 0 ? rnd(256) : i % 4 === 1 ? 7 : i % 4 === 2 ? rnd(3) : q > 300 && rnd(50) ? c[q - 1 - rnd(300)] : rnd(256); r = await new Promise(function (y) { F.squeeze(c, y); }); if (Buffer.compare(zlib.inflateRawSync(r), c)) n++; } check('the packer for old browsers', n === 0, n);

  times.sort(function (a, b) { return a - b; });
  console.log('freeze: ' + good + ' of ' + (good + bad) + ' checks passed; ' + times.length + ' freezes, ' + quiet + ' of them at rest, ' + times[times.length >> 1].toFixed(0) + ' ms each; ' + taken + ' forged files taken, ' + ran + ' of them ran');
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exit(1); });
