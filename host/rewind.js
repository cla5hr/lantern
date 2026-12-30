'use strict';
// Turned back: the last minutes of the whole machine, moment by moment. A moment holds what freeze.js would freeze, but shares with its neighbours every page of
// memory and every piece of the disk that is the same, so it costs what has changed since the one before: nothing at rest, some megabytes in a game.
//   engine   takes moments (ran, after each turn of the machine), turns the machine back to one of them (turn), and forward again (undo)
//   create   the engine with its face: Ctrl+Alt+Z, the strip of pictures, the way back from having gone back
// What has changed is found by a sum of each page, made by a few instructions of WebAssembly; without that (the interpreter) there is no turning back.
// Pages are never changed once they are kept: the machine has its own memory, and its disk copies a piece before it writes into one that is kept (Store.io in machine.js).
// Runs in Moth, too, where it does nothing: old-fashioned JavaScript only.
var F = require('./freeze.js'), isa = require('./isa.js'), PAGE = 4096, CODE_END = isa.CODE_END || 0x810000, MOST = 24;

// ---- a sum of 4096 bytes: h(address) -> 53 bits as a number ---------------------------------------------------------------
// Four lanes of 64 bits, each: 8 bytes * an odd number into it, turned by 31 bits, times another odd number; so a single bit reaches all the others
// before the next 8 bytes come. (With one multiplication only, two changed bits could undo each other.) Then the four into one the same way.
function summer(memory) {
  var K = [0xB5, 0xE7, 0x9A, 0xD3, 0x8D, 0xF1, 0xA6, 0xC9, 0xDB, 0x00], L = [0x9D, 0xC3, 0xF6, 0xAB, 0xE1, 0x97, 0xD9, 0xB4, 0xCE, 0x00], b = [2, 1, 0x7F, 4, 0x7E], i, body;      // two odd numbers of 63 bits
  function put() { for (var i = 0; i < arguments.length; i++) { if (arguments[i].length) b.push.apply(b, arguments[i]); else b.push(arguments[i]); } }
  put(0x20, 0, 0x41, 0x80, 0x20, 0x6A, 0x21, 1);                            // the end: address + 4096
  for (i = 2; i < 6; i++) put(0x42, i & 1 ? K : L, 0x42, i, 0x7E, 0x21, i);
  put(0x03, 0x40);
  for (i = 2; i < 6; i++) put(0x20, i, 0x20, 0, 0x29, 3, (i - 2) * 8, 0x42, K, 0x7E, 0x85, 0x42, 31, 0x89, 0x42, L, 0x7E, 0x21, i);
  put(0x20, 0, 0x41, 32, 0x6A, 0x22, 0, 0x20, 1, 0x49, 0x0D, 0, 0x0B, 0x20, 2);
  for (i = 3; i < 6; i++) put(0x20, i, 0x42, K, 0x7E, 0x85, 0x42, 29, 0x89, 0x42, L, 0x7E);
  put(0x22, 2, 0x20, 2, 0x42, 32, 0x88, 0x85, 0x42, K, 0x7E, 0x42, 11, 0x88, 0xBA, 0x0B);
  body = [1, b.length & 127 | 128, b.length >> 7].concat(b);
  b = [0, 0x61, 0x73, 0x6D, 1, 0, 0, 0, 1, 6, 1, 0x60, 1, 0x7F, 1, 0x7C, 2, 8, 1, 1, 0x65, 1, 0x6D, 2, 0, 1, 3, 2, 1, 0, 7, 5, 1, 1, 0x68, 0, 0, 10, body.length & 127 | 128, body.length >> 7].concat(body);
  return new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array(b)), { e: { m: memory } }).exports.h;
}

// A small picture of the screen in no time: {w, h, px: as the screen has them}.
function glance(m) {
  var k = Math.max(m.width / 320, m.height / 200, 1), w = Math.floor(m.width / k), h = Math.floor(m.height / k), M = m.cpu.M32, a = (m.fb - isa.BASE) >> 2, d = Math.floor(k / 2), out = new Uint32Array(w * h), i = 0, x, y, r, W = m.width, at = new Int32Array(w);
  d += d * W; for (x = 0; x < w; x++) at[x] = Math.floor(x * k);
  for (y = 0; y < h; y++) for (x = 0, r = a + Math.floor(y * k) * W; x < w; x++) out[i++] = ((M[r + at[x]] & 0xFEFEFE) >> 1) + ((M[r + at[x] + d] & 0xFEFEFE) >> 1) | 0xFF000000;
  return { w: w, h: h, px: out };
}

// ---- the engine -----------------------------------------------------------------------------------------------------------------
// o: {now(): ms, room: bytes that may be kept, every: ms between two moments at least, later(f, ms), timer(id): stop one}
function engine(o) {
  var R = { on: true, cost: 0 }, list = [], fore = null, m = null, h = null, sum = null, blank = new Uint8Array(PAGE), zero = 0, last = 0, work = 0, touched = 0, wait = null, spare = [];      // fore: {list, at, bytes, before}, what there was before it was turned back, and before: the same of the time before that; sum: of each page as it was in the newest moment, -1: unknown
  function rest(a, b) { var n = 0, p, d; for (p = 0; p < a.pages.length; p++) if (a.pages[p] && a.pages[p] !== blank && !(b && b.pages[p] === a.pages[p])) n += PAGE; for (d = 0; d < a.disk.length; d++) if (a.disk[d] && !(b && b.disk[d] === a.disk[d])) n += 65536; return n + a.picture.px.length * 4 + a.pages.length * 4; }      // the bytes that b doesn't have
  function bytes(l) { var n = 0, i; for (i = 0; i < l.length; i++) n += l[i].bytes; return n; }
  // Forgets moment i. The pages that only it had are used again: new ones cost the browser more than all the rest of a moment. (A page is the same one only in moments that follow each other.)
  function drop(i) {
    var x = list[i], a = list[i - 1], b = list[i + 1], p, q; list.splice(i, 1); if (b) b.bytes = rest(b, a);
    if (!fore) for (p = 0; p < x.pages.length && spare.length < 4096; p++) { q = x.pages[p]; if (q && q !== blank && !(a && a.pages[p] === q) && !(b && b.pages[p] === q)) spare.push(q); }
  }
  function copy(U, p) { var q = spare.pop(); if (!q) return U.slice(p * PAGE, (p + 1) * PAGE); q.set(U.subarray(p * PAGE, (p + 1) * PAGE)); return q; }
  R.bytes = function () { var n = bytes(list), f; for (f = fore; f; f = f.before) n += f.bytes; return n; };
  function young(f, at) { return f && at - f.at <= 600000 ? f : null; }
  R.list = function () { return list; };
  R.can = function () { return list.length > 0; };
  R.fore = function () { return fore !== null; };
  R.since = function () { return fore ? o.now() - fore.at : 0; };      // how long ago it was turned back
  R.seconds = function () { return list.length ? Math.max(0, Math.round((o.now() - list[0].at) / 1000)) : 0; };
  R.reset = function (machine) { list = []; fore = null; spare = []; m = null; h = null; sum = null; last = o.now(); work = touched = 0; if (wait !== null) { o.stop(wait); wait = null; } if (machine) R.follow(machine); };
  R.follow = function (machine) {
    R.reset(); if (!machine.cpu.jit || !(o.room > 0)) return;
    try { h = summer(machine.cpu.memory); } catch (e) { return; }
    m = machine; sum = new Float64Array(m.cpu.ram / PAGE).fill(-1); zero = null;
  };
  // The machine as it is now; null if this isn't the time for it, or there is too much of it.
  function take() {
    var t0 = o.now(), c, U, free, p, n, old = list[list.length - 1] || null, x, s, now, a, b;
    if (!m || !m.on || !m.fb || !m.settle(4)) return null;
    c = m.cpu; U = c.U8; free = F.unused(m); for (n = free.length; n > 0 && free[n - 1]; n--) ; for (p = 0, x = 0; p < n; p++) if (!free[p]) x++;
    if (x * PAGE > o.room * 0.75) { list = []; fore = null; sum.fill(-1); return null; }
    a = (m.fb - isa.BASE) / PAGE | 0; b = Math.ceil((m.fb - isa.BASE + m.width * m.height * 4) / PAGE);      // the picture itself is painted anew
    if (zero === null) { for (p = 0; p < n && !(free[p] === 1 && F.empty(c.M32, p)); p++) ; if (p < n) zero = h(p * PAGE); }
    now = { at: t0, when: Date.now(), pages: new Array(n), disk: m.o.user.keep(), state: null, picture: null, bytes: 0 };
    for (p = 0; p < n; p++) {
      if (free[p] || p > a && p < b - 1) { sum[p] = -1; now.pages[p] = null; continue; }
      s = h(p * PAGE);
      if (s === sum[p] && old && p < old.pages.length && old.pages[p]) { now.pages[p] = old.pages[p]; continue; }
      sum[p] = s; now.pages[p] = s === zero ? blank : copy(U, p);
    }
    for (; p < sum.length; p++) sum[p] = -1;
    now.state = F.state(m); now.picture = glance(m); now.bytes = rest(now, old);
    if (old) R.cost = (R.cost * 2 + o.now() - t0) / 3;      // the first one copies everything and says nothing about the next
    return now;
  }
  function keep() {
    var x = take(), i, age, f; last = o.now(); work = touched = 0; if (!x) return false;
    list.push(x);
    // Older ones stand further apart: a second or two between the last ones, a minute between those from half an hour ago.
    for (i = 1; i < list.length - 2; i++) { age = x.at - list[i].at; if (list[i + 1].at - list[i - 1].at < Math.max(o.every * 1.5, age / 5)) { drop(i); break; } }
    if (list.length > MOST) drop(1);
    fore = young(fore, x.at); for (f = fore; f; f = f.before) f.before = young(f.before, x.at);
    if (fore && R.bytes() > o.room) fore.before = null;
    if (fore && fore.list.length > 1 && R.bytes() > o.room) { fore.list = fore.list.slice(-1); fore.bytes = rest(fore.list[0], list[0]); }
    while (list.length > 2 && R.bytes() > o.room) drop(0);
    if (R.bytes() > o.room) fore = null; if (R.bytes() > o.room) { list = []; sum.fill(-1); }
    return true;
  }
  R.touch = function () { touched = o.now(); };      // a key, a click: something will have changed
  // After each turn of the machine: r is what Machine.run said, ms how long it took. Moments are taken when it has done something and just come to rest.
  R.ran = function (r, ms) {
    var t = o.now(), gap = Math.max(o.every, Math.min(R.cost * 100, 6000)), due; if (!m || !R.on) return;
    work += ms; if (!touched && (work < 30 || work < (t - last) * 0.02)) return;
    due = Math.max(last + gap, touched ? Math.min(touched + 300, last + gap * 2) : 0);
    if (t >= due && (r !== 0 || t >= due + gap)) keep();
    else if (r !== 0 && wait === null) wait = o.later(function () { wait = null; if (m && m.on && m.cpu.waiting) R.ran(-1, 0); }, Math.max(0, due - t) + 5);
  };
  R.now = function () { return m && R.on ? keep() : false; };
  // Puts x into the machine. now: what is in it, so that only what differs has to be moved.
  function into(x, now) {
    var c = m.cpu, U = c.U8, n = x.pages.length, p, q, w = m.width, ht = m.height;
    for (p = 0; p < n; p++) {
      q = x.pages[p]; if (!q) { sum[p] = -1; continue; } if (now && p < now.pages.length && now.pages[p] === q) continue;
      U.set(q, p * PAGE); sum[p] = h(p * PAGE); if (isa.BASE + p * PAGE < CODE_END) c.jit.invalidate(isa.BASE + p * PAGE, PAGE);
    }
    for (; p < sum.length; p++) sum[p] = -1;
    m.o.user.back(x.disk); F.back(m, x.state); m.moved(2, w, ht); last = o.now(); work = touched = 0;
  }
  // Back to moment i of the list. What is now can be had again with undo().
  R.turn = function (i) {
    var x = list[i], now, was; if (!m || !x) return false;
    now = m.on ? take() : null; was = list.slice(); if (now) was.push(now);
    into(x, now); list = list.slice(0, i + 1); fore = now ? { list: was, at: o.now(), bytes: 0, before: young(fore, o.now()) } : null;
    if (fore) fore.bytes = bytes(was) - bytes(list);
    return true;
  };
  R.undo = function () {
    var f = fore; if (!m || !f) return false; fore = young(f.before, o.now());
    into(f.list[f.list.length - 1], null); list = f.list; list[0].bytes = rest(list[0], null); return true;
  };
  return R;
}

// ---- its face ----------------------------------------------------------------------------------------------------------------------
function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
function span(ms) { var s = Math.max(1, Math.round(ms / 1000)); return s < 100 ? plural(s, 'second') : s < 6000 ? plural(Math.round(s / 60), 'minute') : plural(Math.round(s / 3600), 'hour'); }
// o: as for the engine, and {machine(), free(): nothing else is going on, pause(on), still(on): games wait, letGo(): keys up, focus(), storage}
function create(o) {
  var C = require('./carry.js'), R = engine(o), shut = null, mac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform || ''), flag = 'lantern-moments';
  try { if (o.storage && o.storage.getItem(flag) === 'off') R.on = false; } catch (e) { }
  R.set = function (on) { R.on = on; try { if (on) o.storage.removeItem(flag); else o.storage.setItem(flag, 'off'); } catch (e) { } if (!on) R.reset(); R.follow(o.machine()); };
  R.bits = function () { var m = o.machine(); return !m || !m.cpu.jit || !(o.room > 0) ? 0 : C.CAN.BACK | (R.on ? C.CAN.ON : 0) | (R.fore() ? C.CAN.UNDO : 0); };
  function said(ms) { C.word('Turned back by ' + span(ms) + '. What was sent to others or saved outside stays as it is.', R.fore() ? ['Undo', R.forward] : null, 20000); }
  R.forward = function () { if (!o.free() || shut) return; o.letGo(); if (R.undo()) C.word('This is where you were before you turned it back.' + (R.fore() ? ' You had turned it back once before that.' : ''), R.fore() ? ['Undo that, too', R.forward] : null, 20000); o.pause(false); };
  // hold: the keys are down. As long as they are it runs backwards, and where they are let go it goes on; only tapped, the strip stays.
  R.open = function (hold) {
    var L, at, end, all, box, big, ctx, head, clock, row, cells = [], born = Date.now(), t = null, now, m = o.machine(), i, had = false;
    if (shut || !o.free() || !m) return;
    if (!R.bits()) { C.word('This browser can’t keep the last minutes.'); return; } if (!R.on) { C.word('The last minutes are not kept. “Carry on” in the launcher switches that on.'); return; }
    o.letGo(); had = R.now(); o.still(true); for (i = 0; i < 5 && m.on; i++) m.run(4); L = R.list(); end = L.length - (had ? 1 : 0);      // end: where "now" stands
    if (end < 1) { o.still(false); C.word('There is nothing to turn back to yet. The last minutes are kept from now on.'); return; }
    o.pause(true); at = end; now = Date.now();
    all = C.el('div', 'position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 18; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; background: #0d0b14; color: #fff3dc; font: 15px/1.4 system-ui, sans-serif; user-select: none; -webkit-user-select: none'); all.id = 'rewind'; all.setAttribute('role', 'dialog'); all.setAttribute('aria-label', 'Turn this computer back');
    big = document.createElement('canvas'); big.style.cssText = 'flex: 0 1 auto; min-height: 60px; max-width: 100%; width: 860px; object-fit: contain; border-radius: 8px'; all.appendChild(big);
    box = C.el('div', 'flex: none; box-sizing: border-box; width: 100%; max-width: 860px; padding-top: 10px'); all.appendChild(box);
    head = C.el('div', 'display: flex; align-items: baseline; justify-content: space-between'); clock = C.el('div', 'color: #cfc7e6'); head.appendChild(C.el('div', 'font-size: 19px; font-weight: 700')); head.appendChild(clock); box.appendChild(head);
    row = C.el('div', 'display: flex; height: 52px; margin: 8px 0; border-radius: 8px; overflow: hidden; background: #1f1936; cursor: pointer; touch-action: none'); row.id = 'moments'; box.appendChild(row);
    for (i = 0; i < end; i++) { cells.push(draw(document.createElement('canvas'), L[i].picture)); cells[i].style.cssText = 'flex: 1 1 0; min-width: 0; height: 52px; object-fit: cover; box-sizing: border-box; border: 2px solid #1f1936; opacity: 0.6'; row.appendChild(cells[i]); }
    cells.push(C.el('div', 'flex: 1 1 0; min-width: 40px; height: 52px; line-height: 48px; text-align: center; font-weight: 600; box-sizing: border-box; border: 2px solid #1f1936; opacity: 0.6', 'Now')); row.appendChild(cells[end]);
    box.appendChild(C.el('div', 'color: #cfc7e6; font-size: 13px', 'Windows and files will be as they were then. What was sent to others or saved outside stays as it is.'));
    i = C.el('div', 'display: flex; flex-wrap: wrap'); i.appendChild(C.press('Go on from here', true, function () { close(true); })); i.appendChild(C.press('Leave it as it is', false, function () { close(false); })); box.appendChild(i);
    function draw(c, p) { var x, d; c.width = p.w; c.height = p.h; d = new ImageData(new Uint8ClampedArray(p.px.buffer), p.w, p.h); x = c.getContext('2d'); if (x) x.putImageData(d, 0, 0); return c; }
    function pick(n) {
      cells[at].style.opacity = '0.6'; cells[at].style.borderColor = '#1f1936'; at = Math.max(0, Math.min(end, n)); cells[at].style.opacity = '1'; cells[at].style.borderColor = '#f6c177';
      var x = L[Math.min(at, L.length - 1)], d = new Date(x.when); draw(big, x.picture); head.children[0].textContent = at === end ? 'Now' : span(now - x.when) + ' ago';
      clock.textContent = at === end ? 'Choose a moment' : ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
    }
    function close(go) {
      var ms; if (!shut) return; shut = null; clearInterval(t); ['keydown', 'keyup', 'paste'].forEach(function (n) { window.removeEventListener(n, keys, true); }); window.removeEventListener('blur', gone); document.body.removeChild(all);
      if (go && at < end) { ms = now - L[at].when; if (R.turn(at)) said(ms); } o.pause(false); if (m.on) o.still(false); o.focus();
    }
    function gone() { hold = false; clearInterval(t); t = null; }      // the keys go up elsewhere: it stays where it is
    function keys(e) {
      var k = e.key;
      if (e.type === 'keyup') { if (hold) { hold = false; clearInterval(t); t = null; if (Date.now() - born > 450) close(true); } }
      else if (e.type === 'keydown') {
        if (k === 'Escape') close(false); else if (k === 'Enter') close(true); else if (k === 'ArrowLeft' || (!hold && ours(e))) pick(at - 1); else if (k === 'ArrowRight') pick(at + 1); else if (k === 'Home') pick(0); else if (k === 'End') pick(end);
        e.preventDefault();
      }
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }
    function slide(e) { var r = row.getBoundingClientRect(), x = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX; if (e.preventDefault) e.preventDefault(); if (r.width > 0) pick(Math.floor((x - r.left) / r.width * (end + 1))); }
    row.addEventListener('mousedown', slide); row.addEventListener('mousemove', function (e) { if (e.buttons & 1) slide(e); }); row.addEventListener('touchstart', slide); row.addEventListener('touchmove', slide);
    ['keydown', 'keyup', 'paste'].forEach(function (n) { window.addEventListener(n, keys, true); }); window.addEventListener('blur', gone);
    shut = close; document.body.appendChild(all); pick(end - 1); if (hold) t = setInterval(function () { if (Date.now() - born > 450) pick(at - 1); }, 220);
  };
  R.close = function () { if (shut) shut(false); };
  function ours(e) { return e.ctrlKey && e.altKey && !e.metaKey && !(e.getModifierState && e.getModifierState('AltGraph')) && (e.key === 'z' || e.key === 'Z' || mac && e.code === 'KeyZ'); }
  if (o.room > 0) window.addEventListener('keydown', function (e) { if (shut || !ours(e) || e.repeat || !o.free()) return; e.preventDefault(); e.stopImmediatePropagation(); R.open(true); }, true);
  return R;
}
module.exports = { engine: engine, create: create, summer: summer, span: span };
