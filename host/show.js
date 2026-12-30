'use strict';
// Showing one's screen to others over the wire (host/wire.js), and letting one of them use mouse and keys. The picture goes in tiles (host/tiles.js): only what has changed, and
// only as much as the line carries without a queue, so that writing, voices and races don't have to wait behind it.
// What decides about the one who shows is here and in the signs of the page (host/band.js), outside of the machine: nothing leaves before a press here chose who sees it, nobody
// gets mouse and keys without a click on the band, and no packet and no program can do either. Packets (wire.js, kind SCREEN), then what:
//   from the one who shows: 1 BEGIN serial, width (2), height (2): from now on this size, all black.   2 PICTURE serial, number (2), tiles: which (2), kind, then for 0 ONE COLOUR how many
//   in a row and red, green, blue, else length (2) and bytes.   3 POINTER x (2), y (2), shape, + 128: the one who sits there moves it; 65535: there is none.   4 END.   5 GRANT 0 or 1: mouse and keys.   6 SHOWING: come and look
//   from the one who looks: 8 LOOK 0 or 1.   9 ACK number (2) of the last picture that is on the screen.   10 ASK for mouse and keys.   11 HAND kind, a (2), b (3), c (2): what mouse and keys do.   12 LETGO
var tiles = require('./tiles.js'), SIDE = tiles.SIDE;
var BEGIN = 1, PICTURE = 2, POINTER = 3, END = 4, GRANT = 5, SHOWING = 6, LOOK = 8, ACK = 9, ASK = 10, HAND = 11, LETGO = 12;
var IS = { OFFERED: 1, LOOKING: 2, PICTURE: 4, MINE: 8, ASKED: 16, CAN: 32, SEEN: 64, SHOWN: 128, HELPS: 256 };      // SightIs in lib/sys_types.tlw
var LEAST = 64, MOST = 8192, AREA = 9000000;           // how large a screen may be
var PART = 7000, SMALL = 1500, LARGE = 262144, QUEUE = 45, HELD = 400000;      // bytes of one packet, at most; of what is on its way, at least and at most; ms that a picture may wait in the line; what waits to be unpacked here
var OWN = 1500, FRESH = 5000, FULL = 9;                // ms that one's own hands keep the helper's away; how old a press may be; a tile that needn't get better

// cfg: {pressed(): ms since somebody here pressed something, now, timer, stop, log}. net: {many, able(i), there(i), send(i, bytes), waiting(i): bytes that the browser hasn't sent yet, broken(i), news(i), sign()}
function create(cfg, net) {
  var S = {}, m = null, due = null, dueAt = 0, free = 0, i;
  // ---- the one who shows ----
  var to = [], views = [], w = 0, h = 0, fb = 0, across = 0, count = 0, serial = 0, shot = null, ver = null, at = null, heat = null, dirt = null, dirty = false, cache = [], took = -9999, came = 0, begun = -9999;
  var helper = -1, asking = -1, asked = 0, freed = -1e9, noes = [], ownAt = -9999, keys = {}, buttons = 0, hx = -1, hy = -1, busy = 0, busyAt = 0, tile = new Int32Array(SIDE * SIDE);
  // ---- the one who looks ----
  var sights = [], work = null;
  function sight() { return { offered: false, looking: false, serial: -1, w: 0, h: 0, pic: null, queue: [], held: 0, at: 0, mine: false, asked: false, px: -1, py: -1, shape: 0, x0: 0, y0: 0, x1: 0, y1: 0, begins: 0, since: 0 }; }
  for (i = 0; i < net.many; i++) { to.push(false); views.push(null); noes.push(0); sights.push(sight()); }
  function news(i) { net.news(i); net.sign(); }
  function some(l) { for (var i = 0; i < l.length; i++) if (l[i]) return true; return false; }

  // ---- taking the picture ----
  S.machine = function (x) { m = x; m.watch = null; };
  function watch() { if (m) m.watch = some(views) ? changed : null; }
  function changed(x, y, cw, ch) { // the machine has put something on its screen
    var a, b, t = cfg.now(), k, x1, y1; came = t; if (!shot || m.fb !== fb || m.fbw !== w || m.fbh !== h) { soon(); return; }
    x1 = Math.min(x + cw, w) - 1 >> 5; y1 = Math.min(y + ch, h) - 1 >> 5; for (b = y >> 5; b <= y1; b++) for (k = b * across, a = x >> 5; a <= x1; a++) dirt[k + a] = 1;
    dirty = true; if (t - took >= 50) take(); soon();
  }
  function start() { // a new size, or the first one who looks
    var n, k; begun = cfg.now(); fb = m.fb; w = m.fbw; h = m.fbh; across = w + SIDE - 1 >> 5; count = across * (h + SIDE - 1 >> 5); serial = serial + 1 & 255;
    shot = new Int32Array(w * h); ver = new Int32Array(count); at = new Float64Array(count); heat = new Uint8Array(count); dirt = new Uint8Array(count); dirt.fill(1); dirty = true; cache = [];
    for (n = 0; n < net.many; n++) if (views[n]) { k = views[n]; k.have = new Int32Array(count); k.good = new Uint8Array(count); k.next = 0; k.px = -2; begin(n); }
    take(); ver.fill(1); at.fill(-9999); heat.fill(0);
  }
  function take() { // copies the tiles in which something is different
    var all = new Int32Array(m.cpu.buffer, fb - 65536, w * h), k, x, y, x0, y0, x1, y1, p, diff, t = cfg.now();
    for (k = 0; k < count; k++) {
      if (!dirt[k]) continue; dirt[k] = 0; x0 = k % across * SIDE; y0 = Math.floor(k / across) * SIDE; x1 = Math.min(x0 + SIDE, w); y1 = Math.min(y0 + SIDE, h); diff = false;
      for (y = y0; y < y1 && !diff; y++) for (p = y * w + x0, x = x0; x < x1; x++, p++) if (all[p] !== shot[p]) { diff = true; break; }
      if (!diff) continue;
      for (y--; y < y1; y++) shot.set(all.subarray(y * w + x0, y * w + x1), y * w + x0);
      ver[k]++; heat[k] = t - at[k] < 400 ? Math.min(heat[k] + 1, 20) : 0; at[k] = t;
    }
    dirty = false; took = t;
  }

  // ---- sending it ----
  function view() { return { have: new Int32Array(count), good: new Uint8Array(count), next: 0, win: 8192, rtt: 100, flight: 0, sent: [], num: 0, base: 0, least: 0, turn: 0, slow: -9999, px: -2, py: -2, shape: -1 }; }      // have: the version that is over there; good: how good
  function two(v) { return [v & 255, v >> 8 & 255]; }
  function begin(i) { net.send(i, [BEGIN, serial].concat(two(w), two(h))); }
  // One tile as bytes. want: from 1 (rough, for what moves) to 4, FULL (all of it). {good, kind, b}
  function code(k, want) {
    var e = cache[k], x0 = k % across * SIDE, y0 = Math.floor(k / across) * SIDE, tw = Math.min(SIDE, w - x0), th = Math.min(SIDE, h - y0), n = tw * th, y, px = tile.subarray(0, n), c, b = null, hot = heat[k] > 2, game = hot && e && e.kind === tiles.ROUGH;
    if (e && e.ver === ver[k] && (e.good >= want || e.good === FULL)) return e;
    for (y = 0; y < th; y++) px.set(shot.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + tw), y * tw);
    for (y = 0; y < n; y++) px[y] |= -16777216;
    c = tiles.colours(px, n, want === FULL ? 1 : hot ? 24 : 64); e = cache[k] = { ver: ver[k], good: FULL, kind: 0, b: null };
    if (c === 1) { e.b = [px[0] & 255, px[0] >> 8 & 255, px[0] >> 16 & 255]; return e; }
    if (want === FULL || !game && c <= (hot ? 24 : 64)) b = tiles.exact(px, tw, th, want === FULL ? 2600 : hot ? 400 : 800);
    e.kind = tiles.EXACT; if (!b) { e.kind = tiles.ROUGH; e.good = want === FULL ? FULL : want; b = tiles.rough(px, tw, th, want === FULL ? 3 : want - 1); }
    e.b = b; return e;
  }
  // The next packet for person i: what is new, first where little moves (letters before games); when nothing is new, what was rough gets better. Gives in how many ms there may be more, 0: something else will wake us.
  function picture(i, until) {
    var v = views[i], out = null, n = 0, pass, j, k, e, t = cfg.now(), want, speed = v.win / Math.max(5, v.rtt), fine = speed < 40 ? 1 : speed < 300 ? 2 : 3, part = Math.max(500, Math.min(PART, v.win >> 2)), last = -9, run = 0, wait = 0;
    if (net.waiting(i) > 32768) return 30; if (v.flight >= v.win) return 0;      // an answer wakes us
    for (pass = 0; pass < 3; pass++) {
      if (pass === 2 && (out || v.flight > v.win / 2)) { wait = 100; break; }
      for (j = 0; j < count; j++) {
        k = (v.next + j) % count;
        if (pass < 2) { if (v.have[k] === ver[k] || heat[k] > 2 !== (pass === 1)) continue; want = heat[k] > 2 ? Math.max(1, fine - 1) : fine; }
        else { if (v.good[k] === FULL) continue; if (t - at[k] < 600) { wait = 200; continue; } want = FULL; }
        e = code(k, want); if (!out) { out = new Uint8Array(PART + 3000); out[0] = PICTURE; out[1] = serial; v.num = v.num + 1 & 65535; out[2] = v.num & 255; out[3] = v.num >> 8; n = 4; }
        if (e.kind === 0 && last === k - 1 && out[run] < 255 && out[run + 1] === e.b[0] && out[run + 2] === e.b[1] && out[run + 3] === e.b[2]) { out[run]++; last = k; }
        else { out[n++] = k & 255; out[n++] = k >> 8; out[n++] = e.kind; if (e.kind === 0) { run = n; out[n++] = 1; last = k; } else { out[n++] = e.b.length & 255; out[n++] = e.b.length >> 8; last = -9; } out.set(e.b, n); n += e.b.length; }
        v.have[k] = ver[k]; v.good[k] = e.good;
        if (n > part || cfg.now() > until) { j++; break; }
      }
      if (out && (n > part || cfg.now() > until)) { v.next = (v.next + j) % count; break; }
    }
    if (!out) return wait;
    v.sent.push({ num: v.num, n: n, at: cfg.now() }); v.flight += n; net.send(i, out.subarray(0, n)); return 1;
  }
  function acked(i, num) { // how long it took says whether something waits in the line. Then less is sent at once, until nothing does
    var v = views[i], k = 0, t = cfg.now(), ms, n = 0; while (k < v.sent.length && v.sent[k].num !== num) k++;
    if (k === v.sent.length) return;                     // from an earlier look
    ms = t - v.sent[k].at; for (; k >= 0; k--) { n += v.sent[0].n; v.sent.shift(); }
    v.rtt = v.rtt * 0.8 + ms * 0.2; if (!v.least || ms < v.least) v.least = ms; if (!v.base || ms < v.base) v.base = ms; if (t - v.turn > 20000) { v.turn = t; v.base = v.least; v.least = ms; }      // the shortest of the last while: that is the way itself
    if (ms > v.base + QUEUE) { if (t - v.slow > ms) { v.slow = t; v.win = Math.max(SMALL, Math.floor(v.win * (ms > v.base + 4 * QUEUE ? 0.5 : 0.8))); } } else if (v.flight > v.win / 2) v.win = Math.min(LARGE, v.win + (v.slow < 0 ? n : Math.ceil(n * Math.min(1, 1500 / v.win))));
    v.flight -= n; soon();
  }
  function soon() { wake(0); }
  function wake(ms) { var t = cfg.now(), when = Math.max(t + ms, free); if (!m || !some(views) || due && dueAt <= when) return; if (due) cfg.stop(due); dueAt = when; due = cfg.timer(turn, when - t); }      // free: the machine shall have most of the time
  function turn() {
    var t = cfg.now(), i, v, more = 0, k, px, py; due = null; if (!m || !some(views)) return;
    if (!m.on || !m.fb) { wake(200); return; }
    if (!shot || m.fb !== fb || m.fbw !== w || m.fbh !== h) { if (t - begun < 250) { wake(100); return; } if (m.fbw < LEAST || m.fbh < LEAST || m.fbw > MOST || m.fbh > MOST || m.fbw * m.fbh > AREA) { S.stop(); return; } start(); }
    if (dirty) { if (t - took >= 50 && t - came > 30) take(); else more = 30; }      // usually the machine has just said that it is done with a picture; not in the middle of one
    px = m.px >= 0 && m.py >= 0 && m.px < w && m.py < h ? m.px : 65535; py = px === 65535 ? px : m.py; k = m.shape & 127 | (t - ownAt < OWN ? 128 : 0);
    for (i = 0; i < net.many; i++) {
      v = views[i]; if (!v) continue;
      if (v.px !== px || v.py !== py || v.shape !== k) { v.px = px; v.py = py; v.shape = k; net.send(i, [POINTER].concat(two(px), two(py), [k])); }
    }
    for (i = 0; i < net.many; i++) if (views[i]) { k = picture(i, t + 7); if (k && (!more || k < more)) more = k; }
    t = cfg.now() - t; free = cfg.now() + Math.min(20, t * 1.5); if (more) wake(more);
  }
  S.moved = function () { if (some(views)) wake(15); };  // the pointer

  // ---- who may ----
  function end(i) { if (!to[i]) return; if (helper === i) S.takeBack(); if (asking === i) asking = -1; to[i] = false; views[i] = null; if (net.there(i)) net.send(i, [END]); watch(); if (!some(views)) { shot = null; cache = []; } news(i); }
  S.show = function (who) { // bits of persons, -1: all who are there now. Gives how many; -1: nobody pressed anything here; -2: nobody whose Lantern can do this
    var i, n = 0; if (cfg.pressed() >= Math.min(FRESH, S.free())) return -1;
    if (m && m.fbw * m.fbh > AREA) return -2;
    for (i = 0; i < net.many; i++) if (who >> i & 1 && net.there(i) && net.able(i)) { n++; if (!to[i]) { to[i] = true; noes[i] = 0; net.send(i, [SHOWING]); news(i); } }
    return n || -2;
  };
  S.stop = function () { for (var i = 0; i < net.many; i++) end(i); };
  S.showing = function () { return some(to); };
  S.helped = function () { return helper >= 0; };
  S.free = function () { return helper >= 0 ? -1 : cfg.now() - freed - 20; };      // ms since nobody helps any more, a little less because two clocks differ: the very press that ended it is not a yes to anything
  S.state = function () { var l = [], s = [], i; for (i = 0; i < net.many; i++) { if (to[i]) l.push(i); if (views[i]) s.push(i); } return { to: l, seen: s, helper: helper, asks: asking, x: hx, y: hy, w: m ? m.width : 0, h: m ? m.height : 0 }; };
  // Only the band calls these two, after a real click on it.
  S.allow = function (i) { if (!views[i] || helper === i) return false; S.takeBack(); asking = -1; helper = i; ownAt = -9999; hx = hy = -1; net.send(i, [GRANT, 1]); news(i); return true; };
  S.refuse = function () { var i = asking; if (i < 0) return; asking = -1; noes[i]++; asked = cfg.now(); if (net.there(i)) net.send(i, [GRANT, 0]); news(i); };
  S.takeBack = function () { var i = helper; if (i < 0) return; letGo(); helper = -1; freed = cfg.now(); hx = hy = -1; if (net.there(i)) net.send(i, [GRANT, 0]); news(i); };
  S.own = function () { if (helper < 0) return; if (cfg.now() - ownAt > OWN) letGo(); ownAt = cfg.now(); };      // one's own hands on mouse or keys: the helper's do nothing for a moment
  function put(t, a, b, c) { if (m && m.on) { m.send(t, a, b, c); if (m.o.onWake) m.o.onWake(); } }
  function letGo() { var k; for (k in keys) put(2, +k, 0, 0); keys = {}; for (k = 0; k < 3; k++) if (buttons >> k & 1) put(5, hx, hy, k); buttons = 0; }
  function hand(i, b) { // one thing that mouse or keys did over there. Nothing else than these six gets into the machine
    var t = b[1], x, y, c, v = cfg.now(); if (b.length !== 9 || t < 1 || t > 6) { net.broken(i); return; }
    if (helper !== i || !m) return;                      // it was taken back while this was on its way
    if (v - busyAt >= 1000) { busyAt = v; busy = 0; } if (++busy > (t === 3 ? 300 : 500) && t !== 2 && t !== 5) return;      // a fast mouse must not cost a click
    x = b[2] | b[3] << 8; y = b[4] | b[5] << 8 | b[6] << 16; c = b[7] | b[8] << 8;
    if (v - ownAt < OWN) return;
    if (t < 3) {
      if (x < 1 || x > 400 || c > 31 || y > 0x10FFFF || y >= 0xD800 && y < 0xE000 || y > 0 && y < 32) { net.broken(i); return; }
      if (t === 1) { keys[x] = true; put(1, x, y, c); } else { if (!keys[x]) return; delete keys[x]; put(2, x, 0, c); } return;
    }
    if (t === 3 && x === 65535) { if (!buttons) { hx = hy = -1; put(3, -32768, -32768, 0); net.sign(); } return; }
    if (y > 65535) { net.broken(i); return; } if (x >= w || y >= h) return;      // perhaps the size has just changed
    hx = x; hy = y;
    if (t === 3) put(3, x, hy, buttons | (c & 31 << 8));
    else if (t === 6) put(6, x, hy, c << 16 >> 16);
    else { if ((c & 255) > 2 || c >> 8 > 31) { net.broken(i); return; } if (t === 4) { put(3, x, hy, 0); buttons |= 1 << (c & 255); put(4, x, hy, c); } else { if (!(buttons >> (c & 255) & 1)) return; buttons &= ~(1 << (c & 255)); put(5, x, hy, c); } }
    net.sign();
  }

  // ---- looking ----
  function spoil(s, x0, y0, x1, y1) { if (s.x1 <= s.x0) { s.x0 = x0; s.y0 = y0; s.x1 = x1; s.y1 = y1; } else { s.x0 = Math.min(s.x0, x0); s.y0 = Math.min(s.y0, y0); s.x1 = Math.max(s.x1, x1); s.y1 = Math.max(s.y1, y1); } }
  function shut(s) { s.looking = false; s.pic = null; s.queue = []; s.held = 0; s.w = s.h = 0; s.mine = s.asked = false; s.px = s.py = -1; }
  S.look = function (i, on) { var s = sights[i]; if (!s || on && (!s.offered || s.looking)) return false; if (on) { for (var k = 0; k < net.many; k++) if (k !== i) S.look(k, false); shut(s); s.looking = true; s.serial = -1; net.send(i, [LOOK, 1]); } else if (s.looking) { shut(s); if (net.there(i)) net.send(i, [LOOK, 0]); } news(i); return true; };      // one at a time
  S.ask = function (i, on) { var s = sights[i]; if (!s || !s.looking) return false; if (on) { if (!s.mine && !s.asked) { s.asked = true; net.send(i, [ASK]); } } else if (s.mine || s.asked) { s.mine = s.asked = false; net.send(i, [LETGO]); } news(i); return true; };
  S.hand = function (i, t, a, b, c) { var s = sights[i]; if (!s || !s.mine || net.waiting(i) > 100000) return false; if (!(t >= 1 && t <= 6) || t > 2 && t !== 3 && (a < 0 || b < 0)) return false; if (t === 3 && a < 0) a = b = 65535; else if (t === 6) c = Math.max(-2000, Math.min(2000, c)); else if (t < 3 && b < 32) b = 0; net.send(i, [HAND, t, a & 255, a >> 8 & 255, b & 255, b >> 8 & 255, b >> 16 & 255, c & 255, c >> 8 & 255]); return true; };
  function tick() { // unpacks what has come, a few ms at a time, whatever the other side sends
    var i, s, b, k, n, kind, len, c, r, x0, y0, tw, th, y, wide, all, until = cfg.now() + 8, more = false; work = null;
    for (i = 0; i < net.many; i++) {
      s = sights[i]; if (!s.queue.length) continue; wide = s.w + SIDE - 1 >> 5; all = wide * (s.h + SIDE - 1 >> 5);
      while (s.queue.length && cfg.now() < until) {
        b = s.queue[0]; k = s.at;
        if (k >= b.length) { net.send(i, [ACK, b[2], b[3]]); s.held -= b.length; s.queue.shift(); s.at = 4; continue; }
        if (k + 7 > b.length && !(b[k + 2] && k + 6 <= b.length)) { net.broken(i); return; }
        n = b[k] | b[k + 1] << 8; kind = b[k + 2]; len = kind ? b[k + 3] | b[k + 4] << 8 : b[k + 3]; k += kind ? 5 : 4;
        if (kind > 2 || !len || n >= all || (kind ? k + len > b.length : n + len > all)) { net.broken(i); return; }
        if (!kind) { c = b[k] | b[k + 1] << 8 | b[k + 2] << 16 | -16777216; s.at = k + 3; } else { s.at = k + len; r = b.subarray(k, k + len); len = 1; }
        for (; len > 0; len--, n++) {
          x0 = n % wide * SIDE; y0 = Math.floor(n / wide) * SIDE; tw = Math.min(SIDE, s.w - x0); th = Math.min(SIDE, s.h - y0);
          if (kind) { tiles.decode(kind, r, tw, th, tile); for (y = 0; y < th; y++) s.pic.set(tile.subarray(y * tw, y * tw + tw), (y0 + y) * s.w + x0); }
          else for (y = 0; y < th; y++) s.pic.fill(c, (y0 + y) * s.w + x0, (y0 + y) * s.w + x0 + tw);
          spoil(s, x0, y0, x0 + tw, y0 + th);
        }
      }
      if (s.queue.length) more = true; net.news(i);
    }
    if (more) work = cfg.timer(tick, 4);
  }
  // Copies what is new of person i's picture into `out` (32-bit points, tw x th): the part sx, sy, sw, sh of it, made as large. all: everything. Gives [flags, width, height, x and y of the pointer there, its shape, x, y, w, h of what was copied]
  S.sight = function (i, out, tw, th, sx, sy, sw, sh, all) {
    var s = sights[i], f, x0, y0, x1, y1, r = [0, 0, 0, -1, -1, 0, 0, 0, 0, 0]; if (!s) return r;
    f = (s.offered ? IS.OFFERED : 0) | (s.looking ? IS.LOOKING : 0) | (s.pic ? IS.PICTURE : 0) | (s.mine ? IS.MINE : 0) | (s.asked ? IS.ASKED : 0) | (net.there(i) && net.able(i) ? IS.CAN : 0) | (views[i] ? IS.SEEN : 0) | (to[i] ? IS.SHOWN : 0) | (helper === i ? IS.HELPS : 0);
    r[0] = f; r[1] = s.w; r[2] = s.h; r[3] = s.px; r[4] = s.py; r[5] = s.shape;
    if (!s.pic || !out || !(tw > 0 && th > 0 && sw > 0 && sh > 0 && sx >= 0 && sy >= 0) || sx + sw > s.w || sy + sh > s.h || out.length < tw * th) return r;
    x0 = all ? sx : Math.max(s.x0, sx); y0 = all ? sy : Math.max(s.y0, sy); x1 = all ? sx + sw : Math.min(s.x1, sx + sw); y1 = all ? sy + sh : Math.min(s.y1, sy + sh); s.x0 = s.x1 = 0;
    if (x1 <= x0 || y1 <= y0) return r;
    x0 = Math.max(0, Math.floor((x0 - sx) * tw / sw) - 1); y0 = Math.max(0, Math.floor((y0 - sy) * th / sh) - 1); x1 = Math.min(tw, Math.ceil((x1 - sx) * tw / sw) + 1); y1 = Math.min(th, Math.ceil((y1 - sy) * th / sh) + 1);
    scale(s.pic, s.w, sx, sy, sw, sh, out, tw, th, x0, y0, x1, y1); r[6] = x0; r[7] = y0; r[8] = x1 - x0; r[9] = y1 - y0; return r;
  };

  // ---- people ----
  S.up = function (i) { sights[i] = sight(); to[i] = false; views[i] = null; noes[i] = 0; };
  S.down = function (i) { // gone, or cut off in the middle of something
    if (helper === i) { letGo(); helper = -1; freed = cfg.now(); hx = hy = -1; } if (asking === i) asking = -1; to[i] = false; views[i] = null; sights[i] = sight(); watch(); if (!some(views)) { shot = null; cache = []; } news(i);
  };
  S.quiet = function () { S.stop(); for (var i = 0; i < net.many; i++) S.look(i, false); };
  S.got = function (i, b) {
    var t = b[0], s = sights[i], v = views[i], n = b.length, x, y, k, now = cfg.now();
    // from the one who shows
    if (t === SHOWING) { if (n !== 1) net.broken(i); else if (!s.offered) { s.offered = true; news(i); } return; }
    if (t === END) { if (n !== 1) { net.broken(i); return; } sights[i] = sight(); news(i); return; }
    if (t === GRANT) { if (n !== 2 || b[1] > 1) { net.broken(i); return; } if (s.looking) { s.asked = false; s.mine = b[1] === 1; news(i); } return; }
    if (t === BEGIN) {
      if (n !== 6) { net.broken(i); return; } x = b[2] | b[3] << 8; y = b[4] | b[5] << 8;
      if (now - s.since > 10000) { s.since = now; s.begins = 0; }
      if (x < LEAST || y < LEAST || x > MOST || y > MOST || x * y > AREA || ++s.begins > 60) { net.broken(i); return; }
      if (!s.looking) return; if (!s.pic || s.pic.length !== x * y) s.pic = new Int32Array(x * y); s.pic.fill(-16777216); if (s.queue.length) { k = s.queue[s.queue.length - 1]; net.send(i, [ACK, k[2], k[3]]); } s.serial = b[1]; s.w = x; s.h = y; s.queue = []; s.held = 0; s.at = 4; s.x0 = s.y0 = 0; s.x1 = x; s.y1 = y; news(i); return;
    }
    if (t === PICTURE) { if (n < 5) { net.broken(i); return; } if (!s.pic || b[1] !== s.serial) return; s.held += n; if (s.held > HELD) { net.broken(i); return; } if (!s.queue.length) s.at = 4; s.queue.push(new Uint8Array(b)); if (!work) work = cfg.timer(tick, 0); return; }
    if (t === POINTER) { if (n !== 6) { net.broken(i); return; } if (!s.pic) return; x = b[1] | b[2] << 8; y = b[3] | b[4] << 8; if (x >= s.w || y >= s.h) x = y = -1; s.px = x; s.py = y; s.shape = b[5]; net.news(i); return; }
    // from the one who looks. What comes too late, after the end, is only forgotten
    if (t === LOOK) {
      if (n !== 2 || b[1] > 1) { net.broken(i); return; } if (!to[i]) return;
      if (b[1] && !v) { views[i] = view(); if (shot) begin(i); watch(); dirty = true; soon(); news(i); }
      else if (!b[1] && v) { if (helper === i) S.takeBack(); if (asking === i) asking = -1; views[i] = null; watch(); if (!some(views)) { shot = null; cache = []; } news(i); }
      return;
    }
    if (t === ACK) { if (n !== 3) { net.broken(i); return; } if (v) { x = b[1] | b[2] << 8; if (v.sent.length) acked(i, x); } return; }
    if (t === ASK) { if (n !== 1) { net.broken(i); return; } if (!v || helper === i) return; if (asking >= 0 && asking !== i || helper >= 0 || noes[i] > 2 || noes[i] && now - asked < 5000) { net.send(i, [GRANT, 0]); return; } asking = i; news(i); return; }
    if (t === HAND) { hand(i, b); return; }
    if (t === LETGO) { if (n !== 1) { net.broken(i); return; } if (asking === i) { asking = -1; noes[i]++; asked = now; news(i); } if (helper === i) S.takeBack(); return; }      // asking and taking it back again and again is as good as a no
    net.broken(i);
  };
  return S;
}

// Part of a picture smaller (each point is the mixture of all that lie under it: letters stay readable), or as large as it is, or larger.
function scale(pic, pw, sx, sy, sw, sh, out, tw, th, x0, y0, x1, y1) {
  var x, y, u, v, n = x1 - x0, i, a, b, c, p, q, fy, ey, wy, r, g, l, f, sum;
  if (tw === sw && th === sh) { for (y = y0; y < y1; y++) { a = (sy + y) * pw + sx; out.set(pic.subarray(a + x0, a + x1), y * tw + x0); } return; }
  if (tw >= sw || th >= sh) { for (y = y0; y < y1; y++) { a = (sy + Math.floor(y * sh / th)) * pw + sx; for (x = x0, i = y * tw + x0; x < x1; x++) out[i++] = pic[a + Math.floor(x * sw / tw)]; } return; }
  var R = new Float32Array(n), G = new Float32Array(n), L = new Float32Array(n), from = new Int32Array(n), to = new Int32Array(n), first = new Float32Array(n), last = new Float32Array(n), kx = sw / tw, ky = sh / th, share = 1 / (kx * ky);
  for (x = 0; x < n; x++) { u = (x0 + x) * kx; v = Math.min(sw, u + kx); from[x] = Math.floor(u + 1e-6); to[x] = Math.max(from[x], Math.ceil(v - 1e-6) - 1); first[x] = from[x] + 1 - u; last[x] = v - to[x]; if (from[x] === to[x]) first[x] = v - u; }
  for (y = y0; y < y1; y++) {
    R.fill(0); G.fill(0); L.fill(0); fy = y * ky; ey = Math.min(sh, fy + ky);
    for (v = Math.floor(fy + 1e-6); v < ey - 1e-6; v++) {
      wy = Math.min(ey, v + 1) - Math.max(fy, v); a = (sy + v) * pw + sx;
      for (x = 0; x < n; x++) {
        p = from[x]; q = to[x]; c = pic[a + p]; f = first[x]; r = (c & 255) * f; g = (c >> 8 & 255) * f; l = (c >> 16 & 255) * f;
        for (p++; p < q; p++) { c = pic[a + p]; r += c & 255; g += c >> 8 & 255; l += c >> 16 & 255; }
        if (p === q) { c = pic[a + q]; f = last[x]; r += (c & 255) * f; g += (c >> 8 & 255) * f; l += (c >> 16 & 255) * f; }
        R[x] += r * wy; G[x] += g * wy; L[x] += l * wy;
      }
    }
    for (x = 0, i = y * tw + x0; x < n; x++) out[i++] = R[x] * share + 0.5 | (G[x] * share + 0.5 | 0) << 8 | (L[x] * share + 0.5 | 0) << 16 | -16777216;
  }
}
module.exports = { create: create, scale: scale, IS: IS, BEGIN: BEGIN, PICTURE: PICTURE, POINTER: POINTER, END: END, GRANT: GRANT, SHOWING: SHOWING, LOOK: LOOK, ACK: ACK, ASK: ASK, HAND: HAND, LETGO: LETGO };
