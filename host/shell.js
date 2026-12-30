'use strict';
// The page around the machine: canvas, input, sound, persistence. Conservative JavaScript:
// it has to run in Moth too.
var Machine = require('./machine.js').Machine, Store = require('./machine.js').Store, thaw = require('./machine.js').thaw, freeze = require('./freeze.js'), Cpu = require('./cpu.js').Cpu, Samples = require('./samples.js').Samples;
var CURSORS = ['default', 'text', 'pointer', 'move', 'nwse-resize', 'wait', 'ew-resize', 'ns-resize', 'none', 'nesw-resize'];
var CODES = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, Delete: 127, ArrowLeft: 256, ArrowRight: 257, ArrowUp: 258, ArrowDown: 259, Home: 260, End: 261, PageUp: 262, PageDown: 263, Insert: 264, Shift: 265, Control: 266, Alt: 267, Meta: 268, PrintScreen: 269, ContextMenu: 270 };
for (var fk = 1; fk <= 12; fk++) CODES['F' + fk] = 270 + fk;
var SHIFTED = { '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/', '~': '`' };

// The key code of a character. 256 to 282 are keys that write nothing (arrows, F1 …), so the letters with these numbers
// (ą ć č đ ē …) have the code 0: they are known by their character only.
function codeOf(c) { var n = c.toLowerCase().codePointAt(0); return n > 255 && n < 283 ? 0 : n; }
// With Ctrl or Cmd held the place of the key counts where a keyboard writes another alphabet: Ctrl+С (Cyrillic) is Ctrl+C.
function latin(e) { var c = /^Key([A-Z])$/.exec(e.code || ''); return c && !e.altKey && e.key.length === 1 && e.key.charCodeAt(0) > 127 ? c[1].toLowerCase() : e.key; }
function fromBase64(s) {
  var t = window.atob(s), n = t.length, out = new Uint8Array(n), i;
  for (i = 0; i < n; i++) out[i] = t.charCodeAt(i);
  return out;
}
function toBytes(s) { return new TextEncoder().encode(s); }

// Two tabs with this page would share one stored disk and spoil it, so only the first one may save.
// ready(true) for the first, which keeps the claim as long as it lives. Browsers that refuse the lock (some do
// for a page opened from a file) are asked by way of a channel between the tabs. Where there is neither (Moth),
// there is nothing to ask.
function claim(name, ready) {
  var L = typeof navigator !== 'undefined' && navigator.locks, tries = 0, told = false;
  function tell(first) { if (!told) { told = true; ready(first); } }
  function ask() { // a page that is just being reloaded may hold on for a moment
    L.request(name, { ifAvailable: true }, function (lock) {
      if (!lock) { if (++tries < 4) setTimeout(ask, 200); else tell(false); return; }
      tell(true);
      return new Promise(function () { });
    }).catch(call);
  }
  function call() {
    var ch, me = Math.random(), sure = false, free = true;
    if (told) return;
    if (typeof BroadcastChannel === 'undefined') { tell(true); return; }
    try { ch = new BroadcastChannel(name); } catch (e) { tell(true); return; }
    ch.onmessage = function (e) { // two that start at the same moment: the smaller number wins
      var d = e.data || {};
      if (d.ask !== undefined && (sure || d.ask > me)) ch.postMessage({ here: d.ask });
      else if (d.ask < me || d.here === me) free = false;
    };
    ch.postMessage({ ask: me });
    setTimeout(function () { sure = free; if (!free) ch.close(); tell(free); }, 300);
  }
  if (L && L.request) { try { ask(); } catch (e) { call(); } } else call();
}

// Keeps the user disk in IndexedDB, one record per 64 KiB chunk. All chunks of a commit are
// written in one transaction, so the stored disk is always one the kernel had flushed. A commit that fails
// (no room) goes together with the next one: without it the stored disk would be a mixture.
function openStore(name, sectors, ready) {
  var store = new Store(sectors), rq;
  store.persistent = false;
  try { rq = window.indexedDB.open(name, 1); } catch (e) { ready(store); return; }
  var done = false;
  function finish() { if (!done) { done = true; ready(store); } }
  rq.onupgradeneeded = function () { rq.result.createObjectStore('chunks'); };
  rq.onerror = finish; rq.onblocked = finish;
  rq.onsuccess = function () {
    var db = rq.result, all = db.transaction('chunks').objectStore('chunks').openCursor(), pending = null, busy = false, held = false;
    function save() {
      if (held) return;
      var set = pending, tx, os, k; pending = null; busy = true;
      function failed() {
        var n; busy = false;
        if (pending) { for (n in set) if (!(n in pending)) pending[n] = set[n]; } else pending = set;
        setTimeout(function () { if (pending && !busy) save(); }, 3000);
        if (store.persistent) { store.persistent = false; if (store.onTrouble) store.onTrouble(); }
      }
      try {
        tx = db.transaction('chunks', 'readwrite'); os = tx.objectStore('chunks');
        for (k in set) os.put(set[k], +k);
      } catch (e) { if (tx) { try { tx.abort(); } catch (e2) { } } failed(); return; }
      tx.oncomplete = function () { busy = false; if (!store.persistent) { store.persistent = true; if (store.onTrouble) store.onTrouble(); } if (pending) save(); };
      tx.onabort = failed;
    }
    // Another disk in the place of this one, all of it in one step or not at all (host/carry.js).
    store.replace = function (chunks, done) {
      var was = pending, tx, os, k; held = true; pending = null;
      function end(ok) { var n; if (!held) return; held = false; if (ok) { store.chunks = chunks; store.dirty = {}; } else if (was) { pending = pending || {}; for (n in was) if (!(n in pending)) pending[n] = was[n]; } if (pending && !busy) save(); done(ok); }
      try {
        tx = db.transaction('chunks', 'readwrite'); tx.oncomplete = function () { end(true); }; tx.onabort = function () { end(false); };
        os = tx.objectStore('chunks'); os.clear(); for (k = 0; k < chunks.length; k++) if (chunks[k]) os.put(chunks[k], k);
      } catch (e) { if (tx) { try { tx.abort(); } catch (e2) { } } end(false); }
    };
    all.onerror = finish;
    all.onsuccess = function () {
      var c = all.result;
      if (c) { store.chunks[c.key] = c.value; c.continue(); return; }
      store.persistent = true;
      store.onFlush = function (dirty, chunks) {
        var k; if (!pending) pending = {};
        for (k in dirty) pending[k] = chunks[k].slice();
        if (!busy) save();
      };
      finish();
    };
  };
}

function Sound() { this.ctx = null; this.v = []; this.samples = new Samples(function () { return performance.now(); }); }
Sound.prototype.unlock = function () {
  this.samples.unlock(window.AudioContext || window.webkitAudioContext);
  if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
  var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { this.ctx = new A(); } catch (e) { return; }
  this.master = this.ctx.createGain(); this.master.gain.value = 0.25; this.master.connect(this.ctx.destination);
};
Sound.prototype.set = function (i, wave, vol, hz16) {
  if (!this.ctx) return;
  var c = this.ctx, v = this.v[i], t = c.currentTime, hz = Math.max(1, Math.min(hz16 / 16, 20000)), n, d, b;
  if (!v || v.wave !== wave) {
    if (v) { v.gain.gain.setTargetAtTime(0, t, 0.005); v.src.stop(t + 0.05); }
    v = { wave: wave, gain: c.createGain() }; v.gain.gain.value = 0; v.gain.connect(this.master);
    if (wave === 3) {
      if (!this.noise) { n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); d = n.getChannelData(0); for (b = 0; b < d.length; b++) d[b] = Math.random() * 2 - 1; }
      v.src = c.createBufferSource(); v.src.buffer = this.noise; v.src.loop = true;
    } else { v.src = c.createOscillator(); v.src.type = ['square', 'triangle', 'sawtooth', '', 'sine'][wave] || 'square'; }
    v.src.connect(v.gain); v.src.start(); this.v[i] = v;
  }
  if (wave === 3) v.src.playbackRate.value = Math.max(0.05, Math.min(hz / 2000, 4)); else v.src.frequency.setValueAtTime(hz, t);
  v.gain.gain.setTargetAtTime(vol / 255 * (wave === 1 || wave === 4 ? 1 : 0.5), t, 0.004);
};

// cfg: {visit: from host/visit.js, or nothing; app: from host/app.js, or nothing; link: {base, file, ask} for the machine, begun(api, saves) once it runs; outside: [{url, name}] of pages to show in a window, or nothing; canvas, status(text), kernel, system, packed(): the same as it came with the page, or null, bare(system): the network of a visit, Jit or null, ram, net, disk (name of the IndexedDB), log}
function start(cfg) {
  var canvas = cfg.canvas, ctx = canvas.getContext('2d', { alpha: false }), sound = new Sound(), machine = null, image = null, queued = false, wakeAt = null, channel = null;
  var touched = false, shape = 0, unsaved = false, unit = 0, lastWidth = 0; // touched: fingers were used last, not a mouse; shape: of the pointer (Cursor); unit: how large one of our pixels is on the page
  function now() { return performance.now(); }
  try { touched = window.matchMedia('(pointer: coarse)').matches; } catch (e) { } // a phone or tablet: straight away, not only after the first touch
  // One of our pixels is always a whole number of the display's pixels, so letters stay sharp at any scaling or zoom.
  // On a phone, whose pixels nobody can see, the desktop is made as large as 480 of ours leave room for, and the on-screen keyboard makes the screen lower.
  function fit() {
    var d = window.devicePixelRatio || 1, vw = window.innerWidth, top = cfg.visit ? cfg.visit.height() : cfg.band ? cfg.band.height() : 0, vh = window.innerHeight - top, view = window.visualViewport, k = Math.max(1, Math.round(d)), u, w, h;
    if (vw === lastWidth && touched && unit) u = unit;
    else { while (k > 1 && Math.min(vw, vh) * d / k < 480) k--; u = k / d; if (touched && d >= 2 && Math.min(vw, vh) < 480) u = Math.min(vw, vh) / 480; else if (vw / u < 480 && vw > 0) u = vw / 480; } // a very narrow window: smaller, for otherwise its right side would be missing
    unit = u; lastWidth = vw;
    if (touched && view && view.height > 0) vh = Math.min(vh, view.height - top);
    w = Math.max(480, Math.floor(vw / u + 0.01)); h = Math.max(320, Math.floor(vh / u + 0.01));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } // setting it wipes the picture, even to the same size
    canvas.style.width = w * u + 'px'; canvas.style.height = h * u + 'px'; canvas.style.imageRendering = u * d > 1 && Math.abs(u * d - Math.round(u * d)) < 0.01 ? 'pixelated' : 'auto';
    return [w, h];
  }
  // What a machine may reach outside of itself. In a visit (host/visit.js, host/carry.js) that is next to nothing.
  function rights(system) {
    var v = cfg.visit;
    return { net: v && cfg.bare ? cfg.bare(system) : cfg.net, outside: cfg.outside && !v ? cfg.outside.map(function (o) { return o.name; }) : null, onFile: files && !v ? offer : null, onAsk: files && !v ? choose : null, link: v && v !== linked ? { base: cfg.link && cfg.link.base, file: v.file || null, ask: v.file ? v.ask : null } : cfg.link, store: v ? null : shop, wire: v ? null : cfg.wire || null };
  }
  // shot: a frozen machine that goes on (host/freeze.js); then false = there is no memory for it.
  function begin(store, shot) {
    var s = fit(), me, seen = !!shot, more = rights(shot ? shot.system : cfg.system), k;
    onHole(null); setPads([]); off = null;
    if (!store) store = new Store(131072);
    if (!store.replace) store.replace = function (chunks, done) { store.chunks = chunks; store.dirty = {}; done(true); };
    store.onTrouble = function () { cfg.status(store.persistent ? '' : 'Changes can no longer be saved in this browser.'); look(); };
    var opts = {
      Cpu: Cpu, Jit: cfg.Jit, ram: cfg.ram, kernel: cfg.kernel, system: cfg.system, user: store, width: s[0], height: s[1], now: now,
      onFrameBuffer: function (addr, w, h) { try { image = new ImageData(new Uint8ClampedArray((this.cpu || machine.cpu).buffer, addr - 65536, w * h * 4), w, h); } catch (e) { image = null; } },
      onPresent: function (x, y, w, h) { if (!seen && image && !plain()) { seen = true; cfg.status(''); } if (image) ctx.putImageData(image, 0, 0, x, y, w, h); },
      onCursor: function (n) { shape = n; canvas.style.cursor = CURSORS[n & 255] || 'default'; },
      onSound: function (v, w, a, f) { sound.set(v, w, a, f); }, samples: sound.samples,
      onConsole: function (l) { if (cfg.log) cfg.log(l); },
      onClip: function (b) { copyOut(new TextDecoder().decode(b)); },
      onPower: function (mode) { if (cfg.wire && !cfg.visit) { cfg.wire.quiet(); if (mode !== 1) cfg.wire.hangUp(); } if (mode === 1) { cfg.status('Starting…'); setTimeout(function () { if (machine !== me) return; machine = null; image = null; begin(api.store); }, 50); } else if (mode === 2) cfg.status('The system stopped because of an internal error. Reload the page to start again.'); else { ctx.fillStyle = '#0d0b14'; ctx.fillRect(0, 0, canvas.width, canvas.height); cfg.status('Lantern is off. Press any key to switch it on.'); off = function () { off = null; cfg.status('Starting…'); begin(api.store); }; } },
      onHalt: function (t) { if (cfg.wire && !cfg.visit) cfg.wire.quiet(); cfg.status('The machine stopped (cause ' + t.cause + ', address 0x' + (t.epc >>> 0).toString(16) + '). Reload the page to start again.'); if (turn && turn.can()) { stopped = true; require('./carry.js').word('The machine stopped. The last minutes are still there.', ['Turn it back', function () { turn.open(false); }], 0); } if (cfg.log) cfg.log('HALT ' + JSON.stringify(t)); },
      onWake: wake, onHole: onHole, onPad: setPads, onScreen: screen, carry: carry ? carry.can : null, onCarry: carry ? carry.act : null
    };
    for (k in more) opts[k] = more[k];
    machine = null; image = null; api.store = store;
    if (shot) { try { machine = thaw(opts, shot); } catch (e) { if (cfg.log) cfg.log('' + e); return false; } api.store = machine.o.user; cfg.status(''); }
    while (!machine) { // too little memory for the translator: with less of it, down to 64 MB, for that is still many times faster than without. Then without it, and with less and less again
      try { machine = new Machine(opts); }
      catch (e) {
        if (cfg.Jit && e instanceof RangeError && opts.ram > 67108864) { opts.ram /= 2; if (cfg.log) cfg.log('not enough memory (' + e.message + '), trying ' + (opts.ram >> 20) + ' MB'); }
        else if (cfg.Jit) { opts.ram = cfg.ram; cfg.Jit = null; opts.Jit = null; if (cfg.log) cfg.log('WebAssembly is not available: ' + e.message); }
        else if (opts.ram > 33554432) { opts.ram /= 2; if (cfg.log) cfg.log('not enough memory (' + e.message + '), trying ' + (opts.ram >> 20) + ' MB'); }
        else throw e;
      }
    }
    if (cfg.log) cfg.log('engine: ' + (machine.cpu.jit ? 'translator' : 'interpreter') + ', ' + (machine.cpu.ram >> 20) + ' MB');
    api.machine = me = machine; unsaved = false; look(); if (carry) { carry.wire(); turn.close(); turn.follow(machine); }
    wake();
    return true;
  }
  // A page of the browser outside in one of our windows (one of cfg.outside, from the helper in relay/). It lies on the canvas and
  // is cut to the parts that no window of ours covers, so there the pointer goes to it by itself, and elsewhere to us.
  // (The other way round, a hole cut into the canvas above it, looks the same, but browsers then keep the clicks from it.)
  var hole = null;
  function onHole(h) {
    var r, k, f, p, i;
    if (hole && (!h || h.page !== hole.page)) { document.body.removeChild(hole.frame); hole = null; home(); }
    if (!h || !cfg.outside || !cfg.outside[h.page]) return;
    if (!hole) {
      f = document.createElement('iframe');
      f.title = cfg.outside[h.page].name; f.allow = 'autoplay; fullscreen; gamepad; cross-origin-isolated';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-downloads'); // it can't lead the page around it away
      f.style.cssText = 'position: fixed; border: 0; background: #000';
      hole = { frame: f, page: h.page, has: false, ready: false, back: 0, kept: false }; // kept: the user took the keyboard back with Ctrl+Alt+L
      f.src = cfg.outside[h.page].url;
      f.addEventListener('load', function () { if (!hole) return; hole.ready = true; there(); });
      document.body.appendChild(f);
    }
    r = canvas.getBoundingClientRect(); k = r.width / canvas.width; f = hole.frame.style;
    f.left = r.left + h.x * k + 'px'; f.top = r.top + h.y * k + 'px'; f.width = h.w * k + 'px'; f.height = h.h * k + 'px';
    i = f.visibility === 'hidden' && h.parts.length > 0; f.visibility = h.parts.length ? 'visible' : 'hidden';
    if (i && h.has) there();
    for (p = '', i = 0; i < h.parts.length; i++) p += 'M' + (h.parts[i][0] - h.x) * k + ' ' + (h.parts[i][1] - h.y) * k + 'h' + h.parts[i][2] * k + 'v' + h.parts[i][3] * k + 'h' + -h.parts[i][2] * k + 'z';
    f.clipPath = h.parts.length > 1 || h.parts.length && (h.parts[0][2] !== h.w || h.parts[0][3] !== h.h) ? 'path("' + p + '")' : '';
    if (h.has !== hole.has) { hole.has = h.has; hole.kept = false; if (h.has && h.parts.length) there(); else home(); }
  }
  // The keyboard goes over there a moment later, if it is still wanted: when a menu closes and a new window opens, that page
  // is in front for some milliseconds only, and what it does with the keyboard reaches us late.
  function there() {
    setTimeout(function () {
      if (!hole || !hole.has || hole.kept || hole.frame.style.visibility === 'hidden') return;
      hole.frame.focus(); if (hole.ready) hole.frame.contentWindow.postMessage('lantern: yours', new URL(cfg.outside[hole.page].url).origin);
    }, 120);
  }
  function home() { if (hole) { hole.back = now(); if (document.activeElement === hole.frame) hole.frame.blur(); } if (cfg.keys && !touched) cfg.keys.focus({ preventScroll: true }); } // the keyboard comes back to us
  if (cfg.outside) {
    window.addEventListener('blur', function () { setTimeout(function () { if (!hole || document.activeElement !== hole.frame) return; if (now() - hole.back > 250) hole.kept = false; if (!hole.has) { if (now() - hole.back < 250) home(); else send(11, 0, 0, 0); } }, 0); }); // a click over there: only the browser saw it
    window.addEventListener('message', function (e) { if (hole && e.source === hole.frame.contentWindow && e.data === 'lantern: back') { hole.kept = true; window.focus(); home(); } });
    // while a button is held on our side, a window that is dragged across the page must not lose the pointer to it
    canvas.addEventListener('mousedown', function () { if (hole) hole.frame.style.pointerEvents = 'none'; });
    window.addEventListener('mouseup', function () { if (hole) hole.frame.style.pointerEvents = ''; });
  }
  var off = null;
  function plain() { // the screen has only one colour yet: "Starting…" stays on it
    var p = new Uint32Array(image.data.buffer, image.data.byteOffset, image.width * image.height), i;
    for (i = 97; i < p.length; i += 97) if (p[i] !== p[0]) return false;
    return true;
  }
  // Text for the clipboard around us. Where a page may not write to it (an address without https, older browsers, a refusal),
  // the old way still works while a key or a click is fresh: a field with the text, and the command "copy".
  function copyOut(t) {
    if (cfg.visit && now() - used > 3000) return;      // in a visit only right after a click or a key
    function field() {
      var f, was = document.activeElement;
      if (!document.execCommand) return;
      f = document.createElement('textarea'); f.value = t; f.readOnly = true;
      f.style.position = 'fixed'; f.style.left = f.style.top = '0'; f.style.width = f.style.height = '1px'; f.style.opacity = '0';
      document.body.appendChild(f);
      try { f.focus({ preventScroll: true }); f.select(); document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(f);
      if (was && was.focus) was.focus({ preventScroll: true });
    }
    try { navigator.clipboard.writeText(t).catch(field); } catch (e) { field(); }
  }
  // Slices of the machine run as separate tasks, so the page stays responsive.
  function tick() {
    queued = false;
    if (!machine || paused) return;
    var t = now(), r = machine.run(10);
    if (r === null) return;
    if (turn) turn.ran(r, now() - t);
    if (r === 0) wake(); else if (r > 0) later(r);
  }
  function later(ms) { if (wakeAt) clearTimeout(wakeAt); wakeAt = setTimeout(function () { wakeAt = null; wake(); }, ms); }
  function wake() { if (queued) return; queued = true; if (channel) channel.port2.postMessage(0); else setTimeout(tick, 0); }
  if (typeof MessageChannel !== 'undefined') { channel = new MessageChannel(); channel.port1.onmessage = tick; }
  function send(t, a, b, c) { if (machine) { machine.send(t, a, b, c); if (turn && (t === 1 || t === 4)) turn.touch(); wake(); } }

  // ---- files from and for the computer around us ----
  var files = typeof FileReader !== 'undefined' && typeof Blob !== 'undefined' && window.URL && window.URL.createObjectURL;
  // list: [path, File, or null for a folder]. They are read one after the other and handed over; when the machine
  // has not taken much of what came before, the next ones wait.
  function bring(list, x, y, only) { // only: nothing but a frozen computer is wanted
    var m = machine; if (!m || !list.length) return;
    list = list.slice(0, 5000); m.coming += list.length;
    function frozen(b) { return carry && b.length >= 16 && freeze.is(b); }      // a whole computer (host/carry.js)
    function next() {
      var it, r, n = 0, i;
      if (!list.length || machine !== m) return;
      for (i = 0; i < m.hatch.length; i++) n += m.hatch[i].data ? m.hatch[i].data.length : 0;
      if (n > 40000000) { setTimeout(next, 100); return; }
      it = list.shift();
      function done(data) { m.coming--; m.give(toBytes(it[0]), data, x, y); wake(); next(); }
      if (!it[1]) { done(new Uint8Array(0)); return; }
      function read(from, f) { r = new FileReader(); r.onload = function () { f(new Uint8Array(r.result)); }; r.onerror = function () { done(null); }; r.readAsArrayBuffer(from); }
      function all() { read(it[1], function (b) { if (!frozen(b)) { if (only) { m.coming--; carry.no(); } else done(b); return; } m.coming--; next(); carry.open(b, b.length > 67108864 || cfg.visit ? null : function () { m.coming++; done(b); }); }); }
      if (it[1].size <= 67108864) all(); else read(it[1].slice(0, 16), function (b) { if (frozen(b) && it[1].size < 500000000) all(); else if (only) { m.coming--; carry.no(); } else done(null); });
    }
    next();
  }
  function unfold(data, ready) { // what was dropped, with everything in folders
    var out = [], open = 1, items = data.items || [], i, e;
    function close() { if (--open === 0) ready(out); }
    function visit(e, path) {
      open++;
      if (e.isFile) { e.file(function (f) { out.push([path + f.name, f]); close(); }, close); return; }
      out.push([path + e.name + '/', null]);
      var r = e.createReader();
      (function more() { r.readEntries(function (l) { var k; if (!l.length || out.length > 5000) { close(); return; } for (k = 0; k < l.length; k++) visit(l[k], path + e.name + '/'); more(); }, close); })();
    }
    for (i = 0; i < items.length; i++) {
      if (items[i].kind !== 'file') continue;
      e = items[i].webkitGetAsEntry ? items[i].webkitGetAsEntry() : null;
      if (e) visit(e, ''); else { e = items[i].getAsFile(); if (e) out.push([e.name, e]); }
    }
    if (!items.length && data.files) for (i = 0; i < data.files.length; i++) out.push([data.files[i].name, data.files[i]]);
    close();
  }
  function choose(kind, only) { // 1 files, 2 a folder, 3 one file
    var f = document.createElement('input'), m = machine, open = 1; m.coming++; // while the question is open something may still come
    f.type = 'file'; f.multiple = kind === 1 || kind === 2 && inside; if (kind === 2 && !inside) f.webkitdirectory = true; f.style.display = 'none';
    function gone() { m.coming -= open; open = 0; if (f.parentNode) f.parentNode.removeChild(f); }
    f.onchange = function () { var l = [], i; for (i = 0; i < f.files.length; i++) l.push([f.files[i].webkitRelativePath || f.files[i].name, f.files[i]]); bring(l, -1, -1, only === true); gone(); };
    f.oncancel = gone;
    window.addEventListener('focus', function back() { window.removeEventListener('focus', back); setTimeout(function () { if (!f.files || !f.files.length) gone(); }, 3000); }); // where nobody tells of a cancel
    document.body.appendChild(f); f.click();
  }
  function offer(name, parts) {
    if (cfg.app && cfg.app.save(name, parts)) return;
    var a = document.createElement('a'), u = window.URL.createObjectURL(new Blob(parts, { type: 'application/octet-stream' }));
    a.href = u; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { window.URL.revokeObjectURL(u); }, 60000);
  }
  window.addEventListener('dragover', function (e) { var p = pos(e); e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; if (!dragAt || dragAt[0] !== p[0] || dragAt[1] !== p[1]) { dragAt = p; send(3, p[0], p[1], 0); } });
  window.addEventListener('drop', function (e) { var p = pos(e); e.preventDefault(); dragAt = null; if (files && e.dataTransfer) unfold(e.dataTransfer, function (l) { bring(l, p[0], p[1]); }); });
  var dragAt = null;

  // ---- the page itself ----
  var stopped = false, turn = cfg.visit ? null : require('./rewind.js').create({      // the last minutes, to go back to
    now: now, room: room(), every: touched0() ? 4000 : 2000, later: function (f, ms) { return setTimeout(f, ms); }, stop: function (t) { clearTimeout(t); }, storage: cfg.storage, machine: function () { return machine; }, free: function () { return !!machine && !paused && !carry.shows(); },
    pause: function (on) { paused = on; if (!on) { if (stopped && machine.on) { stopped = false; cfg.status(''); } wake(); } }, still: still, letGo: letGo, focus: function () { if (cfg.keys && !touched) cfg.keys.focus({ preventScroll: true }); }
  });
  // How much of the browser's memory the last minutes may take: on phones and small machines little, or nothing at all.
  function touched0() { return !!(navigator.maxTouchPoints > 1 && Math.min(window.innerWidth, window.innerHeight) < 600); }
  function room() { var g = navigator.deviceMemory || (touched0() ? 3 : 8); return cfg.Jit && g > 2 ? (g <= 4 ? 48 : touched0() ? 64 : 128) * 1048576 : 0; }
  function still(on) { send(10, on || document.hidden ? 1 : 0, 0, 0); }
  var linked = cfg.visit, paused = false, api, carry = linked ? null : require('./carry.js').create({      // the whole computer, frozen and thawed
    system: cfg.system, packed: cfg.packed || function () { return null; }, disk: cfg.disk, storage: cfg.storage, wire: cfg.wire, offer: offer, choose: function () { if (files) choose(3, true); }, fit: resized, touched: function () { return touched; },
    machine: function () { return machine; }, store: function () { return api.store; }, mine: function () { return first; }, keeps: function () { return first && api.store.persistent === true; }, begin: begin, stop: function () { machine = null; image = null; api.machine = null; }, pause: function (on) { paused = on; if (!on) wake(); },
    guest: function (v) { cfg.visit = v; api.away = !!v; }, letGo: letGo, turn: turn, still: still, focus: function () { if (cfg.keys && !touched) cfg.keys.focus({ preventScroll: true }); },
    promote: function (store) { var r = rights(cfg.system), k; for (k in r) if (k !== 'wire') machine.o[k] = r[k]; machine.o.user = store; api.store = store; machine.outside(r.outside); machine.join(r.wire); carry.wire(); turn.follow(machine); look(); resized(); wake(); }
  });
  // The way to the Store's shelf, and the machine of its own in which a package can be tried; that one wants a real click or key a moment ago.
  var shop = linked || !cfg.shop ? null : require('./store.js').create({ site: cfg.shop.site, fetch: cfg.shop.fetch, open: !cfg.shop.site && cfg.net && cfg.net.outside ? cfg.net.open : null, later: function (f, ms) { return setTimeout(f, ms); }, stop: function (t) { clearTimeout(t); },
    test: cfg.Jit ? function (file, then) { return now() - used < 5000 && carry.test(file, then); } : null });
  if (cfg.wire) window.addEventListener('pagehide', function () { cfg.wire.hangUp(); }); // the friend is told at once
  // Full screen, asked for by a program, can also have the keys that the browser keeps otherwise.
  var root = document.documentElement, inside = !!(cfg.app && cfg.app.native);      // inside: the Android app around us, always in the whole screen
  if (cfg.app) { cfg.app.changed = look; cfg.app.back = function () { if (off) { off(); return; } if (cfg.band && cfg.band.escape()) return; send(1, 27, 0, 0); send(2, 27, 0, 0); }; if (inside) sound.unlock(); } // its back button is Escape, and it lets sound begin without a tap
  function look() { if (machine) machine.look = (cfg.app && !cfg.visit ? cfg.app.bits() : 0) | (cfg.net && cfg.net.outside ? 1024 : 0) | (document.fullscreenElement ? 1 : 0) | (touched ? 2 : 0) | (root.requestFullscreen && !cfg.visit && !inside ? 4 : 0) | (first ? 0 : 8) | (api.store.persistent ? 0 : 16); }
  function screen(what) { // 0 leave full screen, 1 enter it, 2 show the on-screen keyboard, 3 hide it, 4 something is not saved, 5 all is saved, 6 offer to install Lantern as an app
    var r = null;
    if (cfg.visit && what !== 2 && what !== 3) return; // a visit asks for nothing but the keyboard
    if (what === 1 && root.requestFullscreen) r = root.requestFullscreen();
    else if (what === 0 && document.fullscreenElement) r = document.exitFullscreen();
    else if (what === 2 && cfg.keys) { cfg.keys.blur(); cfg.keys.focus({ preventScroll: true }); }
    else if (what === 3 && cfg.keys) cfg.keys.blur();
    else if (what === 4 || what === 5) unsaved = what === 4;
    else if (what === 6 && cfg.app) cfg.app.install();
    if (r && r.catch) r.catch(function () { });
  }
  document.addEventListener('fullscreenchange', function () {
    var k = navigator.keyboard;
    if (document.fullscreenElement && k && k.lock) k.lock().catch(function () { }); else if (k && k.unlock) k.unlock();
    look();
  });
  window.addEventListener('beforeunload', function (e) { if ((unsaved || hole || cfg.visit && !linked || cfg.wire && cfg.wire.state() > 1 && cfg.wire.state() < 8) && machine && machine.on) { e.preventDefault(); e.returnValue = ''; } });

  function mods(e) { return (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0) | (e.repeat ? 16 : 0); }
  function pos(e) { var r = canvas.getBoundingClientRect(); return [Math.max(0, Math.min(canvas.width - 1, Math.floor((e.clientX - r.left) * canvas.width / r.width))), Math.max(0, Math.min(canvas.height - 1, Math.floor((e.clientY - r.top) * canvas.height / r.height)))]; }
  function held(e) { return (e.buttons & 1) | (e.buttons & 4 ? 2 : 0) | (e.buttons & 2 ? 4 : 0) | mods(e) << 8; }
  window.addEventListener('mousemove', function (e) { var p = pos(e); send(3, p[0], p[1], held(e)); });
  // The mouse has left the page: far outside, so that nothing stays lit. While a button is held it still belongs to us.
  function gone(e) { if (!e.buttons) send(3, -32768, -32768, held(e)); }
  window.addEventListener('mouseout', function (e) { if (!e.relatedTarget) gone(e); });
  canvas.addEventListener('mousedown', function (e) { var p = pos(e); sound.unlock(); if (touched) { touched = false; look(); } if (off) { off(); return; } send(4, p[0], p[1], e.button | mods(e) << 8); e.preventDefault(); });
  window.addEventListener('mouseup', function (e) { var p = pos(e); send(5, p[0], p[1], e.button | mods(e) << 8); if (e.clientX < 0 || e.clientY < 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) gone(e); if (e.button === 0 && machine) { machine.run(10); machine.run(10); } });      // what the click does to the clipboard has to happen while the browser still knows of the click
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) { var p = pos(e), d = e.deltaY || 0; if (e.deltaMode === 1) d *= 30; else if (e.deltaMode === 2) d *= 400; send(6, p[0], p[1], Math.round(d)); e.preventDefault(); }, { passive: false });
  var down = {}; // keys held: let go of them when the page loses the keyboard, nobody tells us later
  function letGo() { for (var c in down) send(2, +c, 0, 0); down = {}; }
  window.addEventListener('blur', letGo);
  // Another tab is in front: games pause and fall silent as if their window had lost the keyboard.
  document.addEventListener('visibilitychange', function () { sound.samples.sleep(document.hidden); send(10, document.hidden ? 1 : 0, 0, 0); });
  // Buttons for fingers that a program has drawn (win_pad): a finger on one holds down its key. Several at a time, and a finger may
  // slide from one to the next. ctrl, alt and the like stay for the next key.
  var pads = [], on = {}, armed = 0, MODS = { 265: 1, 266: 2, 267: 4, 268: 8 };
  function padAt(t) {
    var r = canvas.getBoundingClientRect(), x = (t.clientX - r.left) * canvas.width / r.width, y = (t.clientY - r.top) * canvas.height / r.height, best = null, far = 12;
    pads.forEach(function (b) { var d = Math.max(b.x - x, x - b.x - b.w, b.y - y, y - b.y - b.h, 0); if (d < far) { far = d; best = b; } });
    return best;
  }
  function disarm() { for (var k in MODS) if (armed & MODS[k]) send(2, +k, 0, 0); armed = 0; }
  function padDown(b) {
    var h = { b: b, wait: null, m: armed };
    if (MODS[b.key]) { if (armed & MODS[b.key]) { armed &= ~MODS[b.key]; send(2, b.key, 0, 0); } else { armed |= MODS[b.key]; send(1, b.key, 0, 0); } return h; }
    send(1, b.key, armed & 6 ? 0 : b.ch, armed);
    (function again(ms) { h.wait = setTimeout(function () { send(1, b.key, h.m & 6 ? 0 : b.ch, h.m | 16); again(70); }, ms); })(450);
    return h;
  }
  function padUp(h) { if (h.wait) clearTimeout(h.wait); if (!h.b || MODS[h.b.key]) return; send(2, h.b.key, 0, 0); if (h.m) disarm(); }
  function setPads(l) { pads = l; if (!l.length) { for (var i in on) { padUp(on[i]); on[i] = { b: null }; } disarm(); } }
  // The fingers of e that are not on such a button, and whether any of the others did something.
  function free(e) {
    var ch = e.changedTouches, i, t, b, mine = 0, out = [];
    for (i = 0; ch && i < ch.length; i++) {
      t = ch[i];
      if (e.type === 'touchstart' && (b = padAt(t))) { on[t.identifier] = padDown(b); mine++; }
      else if (on[t.identifier]) {
        mine++;
        if (e.type === 'touchmove') { b = padAt(t); if (b !== on[t.identifier].b && !(b && MODS[b.key])) { padUp(on[t.identifier]); on[t.identifier] = b ? padDown(b) : { b: null }; } }
        else { padUp(on[t.identifier]); delete on[t.identifier]; }
      }
    }
    for (i = 0; i < e.touches.length; i++) if (!on[e.touches[i].identifier]) out.push(e.touches[i]);
    out.only = mine > 0 && mine === ch.length;
    return out;
  }
  // Otherwise a finger is a mouse: a tap clicks, holding it still is the right button, moving drags, two fingers scroll. Where the
  // program says that the place can be scrolled (Cursor.Pan), one finger moving up or down does that, too, and it goes on for a moment.
  var finger = null, tapped = [0, 0, 0], glide = null;
  function middle(l) { var p = pos(l[0]), q = l.length > 1 ? pos(l[1]) : p; return [(p[0] + q[0]) >> 1, (p[1] + q[1]) >> 1]; }
  function press(f, b) { f.button = b; send(4, f.x, f.y, b); }
  function rest() { if (glide) { clearInterval(glide); glide = null; } }
  function slide(f) { // the finger has gone: slower and slower
    var v = f.speed, last = now(), part = 0;
    if (Date.now() - f.time > 80 || Math.abs(v) < 0.15) return;
    v = Math.max(-4, Math.min(4, v));
    glide = setInterval(function () { var t = now(), d = t - last, n; last = t; part += v * d; n = Math.trunc(part); part -= n; if (n) send(6, f.x, f.y, n); v *= Math.pow(0.996, d); if (Math.abs(v) < 0.03) { rest(); send(3, -32768, -32768, 0); } }, 16);
  }
  function onTouch(e) {
    var p, d, f = finger, l, n;
    e.preventDefault(); rest();
    if (!touched) { touched = true; look(); }
    if (e.type === 'touchstart') { sound.unlock(); if (off) { off(); return; } }
    l = free(e); n = l.length; if (l.only) return;
    if (e.type === 'touchstart') {
      p = middle(l);
      if (n === 1) {
        if (Date.now() - tapped[2] < 450 && Math.abs(p[0] - tapped[0]) + Math.abs(p[1] - tapped[1]) < 40) p = [tapped[0], tapped[1]]; // a second tap means the same place
        f = finger = { x: p[0], y: p[1], button: -1, two: false, hold: null, pan: false, speed: 0, time: Date.now() };
        send(3, p[0], p[1], 0);
        f.hold = setTimeout(function () { f.hold = null; if (finger === f && f.button < 0 && !f.two && !f.pan) press(f, 2); }, 550);
      } else if (f && n === 2 && f.button < 0) { f.two = true; f.x = p[0]; f.y = p[1]; if (f.hold) clearTimeout(f.hold); }
      return;
    }
    if (!f) return;
    if (e.type === 'touchmove') {
      p = middle(l);
      if (f.two) { if (n > 1 && p[1] !== f.y) { send(6, p[0], p[1], f.y - p[1]); f.y = p[1]; } return; }
      if (!f.pan && f.button < 0) {
        if (Math.abs(p[0] - f.x) + Math.abs(p[1] - f.y) < 9) return;
        if (f.hold) clearTimeout(f.hold);
        tick(); // what is under the finger? The machine may not have had the time yet
        if (shape >> 8 & 1 && Math.abs(p[1] - f.y) > Math.abs(p[0] - f.x)) { f.pan = true; f.at = f.y; } else press(f, 0);
      }
      if (f.pan) {
        d = f.at - p[1]; if (!d) return;
        n = Math.max(1, Date.now() - f.time); f.speed = f.speed * 0.6 + d / n * 0.4; f.time = Date.now(); f.at = p[1];
        send(6, f.x, f.y, d); return;
      }
      f.x = p[0]; f.y = p[1]; send(3, p[0], p[1], f.button ? 4 : 1);
      return;
    }
    if (n) return; // other fingers are still there
    finger = null;
    if (f.hold) clearTimeout(f.hold);
    if (f.pan) { if (e.type === 'touchend') slide(f); return; }
    if (f.two) return;
    if (f.button < 0) { tapped = [f.x, f.y, Date.now()]; press(f, 0); }
    send(5, f.x, f.y, f.button);
    // Browsers allow sound, and the keyboard, only right here, so the machine works first. The keyboard comes up where the pointer has the shape for text.
    if (e.type === 'touchend') { sound.unlock(); tick(); tick(); if (cfg.keys) { if ((shape & 255) === 1) cfg.keys.focus({ preventScroll: true }); else cfg.keys.blur(); } }
    send(3, -32768, -32768, 0); // no mouse stays behind
  }
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (n) { canvas.addEventListener(n, onTouch, { passive: false }); });
  function key(e, t) {
    var k = e.key, code = CODES[k], ch = 0, m = mods(e);
    if (k === undefined || e.isComposing) return;
    if (code === undefined) {
      var n = Array.from(k); if (n.length !== 1) return;
      ch = n[0].codePointAt(0); code = codeOf(SHIFTED[k] || k);
      if ((m & 10) && ch > 127) code = codeOf(latin(e));
      if ((m & 14) === 4 && ch < 128 && !/[a-z0-9 ]/i.test(k) && /^(Key|Digit)/.test(e.code || '')) m &= ~4; // @ [ { and others, written with Option on a Mac
      if ((m & 10) || ((m & 4) && ch < 128)) ch = 0;
      if ((m & 6) === 6 && ch === 0 && k.length === 1 && !/[a-z0-9]/i.test(k)) { ch = k.codePointAt(0); m &= ~6; } // AltGr
    }
    if (t === 1) { sound.unlock(); if (off) { off(); e.preventDefault(); return; } }
    if (k === 'F12') return;                                  // the browser's own
    if (k === 'F11' && root.requestFullscreen && !cfg.visit) { if (t === 1 && !e.repeat) screen(document.fullscreenElement ? 0 : 1); e.preventDefault(); return; }
    if (code === 269) { if (t === 2) { send(1, code, 0, m); send(2, code, 0, m); } return; } // some systems tell only that it was let go
    if (t === 1) down[code] = true; else delete down[code];
    send(t, code, t === 1 ? ch : 0, m);
    if (t === 1 && (m & 10) && /^[cCxX]$/.test(latin(e))) tick();    // copies while the browser still knows that a key was pressed
    if ((m & 10) && /^[vV]$/.test(latin(e))) return;                 // let the browser fire "paste"
    if ((m & 10) && /^[rR]$/.test(latin(e)) || k === 'F11') return;  // reloading stays possible; F5 is the machine's
    e.preventDefault();
  }
  // Text that arrives without key events (input methods, on-screen keyboards) lands in a
  // hidden text field that always has the focus.
  if (cfg.keys) {
    var focus = function () { if (!touched) cfg.keys.focus({ preventScroll: true }); };
    // On-screen keyboards change words while they are written, and tell of a backspace only when there is something
    // to delete. So the field keeps two spaces and what was typed last; each change goes on as backspaces and letters.
    var had = '', stroke = function (n) { var k = n === 10 ? 13 : codeOf(String.fromCodePoint(n)); send(1, k, n === 10 || n === 8 || armed & 6 ? 0 : n, armed); send(2, k, 0, 0); if (armed) disarm(); };
    cfg.keys.addEventListener('focus', function () { if (touched) { cfg.keys.value = had = '  '; cfg.keys.setSelectionRange(2, 2); } });
    cfg.keys.addEventListener('input', function (e) {
      if (touched) {
        var now = Array.from(cfg.keys.value), old = Array.from(had), i = 0, j;
        while (i < now.length && i < old.length && now[i] === old[i]) i++;
        for (j = i; j < old.length; j++) stroke(8);
        for (j = i; j < now.length; j++) stroke(now[j].codePointAt(0));
        had = cfg.keys.value;
        if (!e.isComposing && (had.length < 2 || had.length > 60)) { cfg.keys.value = had = '  '; cfg.keys.setSelectionRange(2, 2); }
        return;
      }
      if (e.isComposing) return;
      Array.from(cfg.keys.value).forEach(function (c) { var n = c.codePointAt(0), k = n === 10 ? 13 : codeOf(c); send(1, k, n === 10 ? 0 : n, 0); send(2, k, 0, 0); });
      cfg.keys.value = '';
    });
    cfg.keys.addEventListener('compositionend', function () { cfg.keys.dispatchEvent(new Event('input')); });
    canvas.addEventListener('mousedown', function () { setTimeout(focus, 0); });
    window.addEventListener('focus', function () { if (hole && hole.has && !hole.kept) there(); else focus(); }); focus();
  }
  var holdV = null;
  window.addEventListener('keydown', function (e) {
    var ins = e.key === 'Insert' && e.shiftKey && !e.ctrlKey;
    if (((e.ctrlKey || e.metaKey) && /^[vV]$/.test(latin(e))) || ins) { holdV = [ins ? 264 : 118, mods(e)]; setTimeout(function () { if (holdV) { send(1, holdV[0], 0, holdV[1]); holdV = null; } }, 60); return; }
    key(e, 1);
  });
  window.addEventListener('keyup', function (e) { key(e, 2); });
  window.addEventListener('paste', function (e) { // the text first, then the key press that asks for it
    var t = e.clipboardData ? e.clipboardData.getData('text') : '';
    if (machine && t) { machine.setClip(toBytes(t.replace(/\r\n/g, '\n'))); }
    if (holdV) { send(1, holdV[0], 0, holdV[1]); holdV = null; }
    e.preventDefault();
  });
  // Game controllers: the browser wants to be asked how they stand. The machine is told when something changes, and as long as
  // something is held or leans (os/joy.tlw makes keys and a pointer of it).
  var sticks = {}, told = null, watching = false, due = false;
  function nextSticks() { if (!due) { due = true; window.requestAnimationFrame(function () { due = false; watchSticks(); }); } } // once for a picture, however often it is called
  function lean(v) { var a = Math.abs(v || 0); return a < 0.16 ? 0 : Math.round(Math.min(1, (a - 0.16) / 0.8) * 127) * (v < 0 ? -1 : 1); } // no stick rests exactly in the middle
  function watchSticks() {
    var list = navigator.getGamepads(), any = false, i, j, g, b, c, a, v, s, use, here = !document.hidden && (!document.hasFocus || document.hasFocus()) && !(hole && document.activeElement === hole.frame);
    if (told !== machine) { told = machine; sticks = {}; } // it has started again and knows nothing
    for (i = 0; machine && i < 4; i++) {
      g = list[i]; s = sticks[i];
      if (!g || !g.connected) { if (s) { send(12, i, 0, 0); delete sticks[i]; } continue; }
      any = true; b = 0; c = 0; use = s ? s[3] : 15;
      if (!s && g.mapping !== 'standard') for (j = 0; j < 4; j++) if (Math.abs(g.axes[j]) > 0.9) use &= ~(1 << j); // of a make that the browser doesn't know: a pedal or a trigger that rests at one end is no stick
      a = i | 256 | (/054c|playstation|dualshock|dualsense/i.test(g.id) ? 16 : /057e|nintendo|joy-con/i.test(g.id) ? 32 : 0);
      if (here) {
        for (j = 0; j < 17 && j < g.buttons.length; j++) { v = g.buttons[j]; if (v.pressed || v.value > 0.5) b |= 1 << j; if (j === 6 || j === 7) b |= Math.round(Math.min(1, v.value || 0) * 127) << (j === 6 ? 17 : 24); }
        for (j = 0; j < 4; j++) if (use >> j & 1) c |= (lean(g.axes[j]) & 255) << j * 8;
      }
      if (!s || s[0] !== a || s[1] !== b || s[2] !== c || b || c) { if (b && !(s && s[1])) sound.unlock(); send(12, a, b, c); sticks[i] = [a, b, c, use]; }
    }
    watching = any || !machine; if (watching) nextSticks();
  }
  if (navigator.getGamepads) {
    window.addEventListener('gamepadconnected', function () { if (!watching) { watching = true; nextSticks(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden && watching) watchSticks(); }); // no pictures are drawn in the background, so let go now
  }
  var sizing = null;
  function resized() { if (sizing) clearTimeout(sizing); sizing = setTimeout(function () { if (!machine) return; var s = fit(); if (s[0] === machine.width && s[1] === machine.height) return; machine.resize(s[0], s[1]); wake(); }, 80); }
  window.addEventListener('resize', resized); if (cfg.band) cfg.band.changed = resized;      // its strip along the upper edge comes and goes
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resized);
  function watchScale() { // moving to a display with another scaling may come without a "resize"
    var q; try { q = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)'); } catch (e) { return; }
    if (q && q.addEventListener) q.addEventListener('change', function () { resized(); watchScale(); }, { once: true });
  }
  if (cfg.Jit && window.matchMedia) watchScale();
  api = { machine: null, store: null, wake: wake, away: false, carry: carry, turn: turn };      // away: one's own Lantern rests, another one is visited
  var first = true, used = -10000;
  ['mousedown', 'mouseup', 'keydown', 'touchend'].forEach(function (n) { window.addEventListener(n, function (e) { if (e.isTrusted !== false) used = now(); }, true); });
  if (cfg.visit) { // an empty disk in memory; what is stored in the browser is not even opened
    begin(new Store(131072));
    return api;
  }
  claim(cfg.disk, function (mine) {
    first = mine;
    openStore(cfg.disk, 131072, function (store) { if (!mine) { store.persistent = false; store.onFlush = null; } begin(store); if (mine) carry.load(); if (cfg.begun) cfg.begun(api, mine && store.persistent); });
  });
  return api;
}
module.exports = { start: start, fromBase64: fromBase64, claim: claim, openStore: openStore };
