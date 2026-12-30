'use strict';
// Carry on elsewhere: what the page does with a frozen computer (host/freeze.js). It saves one as a file; it opens such a file and lets the
// computer in it go on here, as a visit: one's own Lantern is frozen meanwhile and lies in the memory of the page, its disk is not touched, and what comes from
// the file has no way to it nor to anything else outside (the same rules as in host/visit.js). Only when the user says so in plain words, on a card that is
// shown by the page and not by either computer, does it take the place of one's own, and then the disk of that one is put on a shelf, from which it can be taken down again.
// Runs in Moth, too: old-fashioned JavaScript only.
var F = require('./freeze.js'), look = require('./visit.js'), MONTHS = 'January February March April May June July August September October November December'.split(' ');
var CAN = { FREEZE: 1, OPEN: 2, BACK: 4, ON: 8, UNDO: 16, ASIDE: 32, GUEST: 64, BUSY: 128, KEEPS: 256 }, DO = { SAVE: 1, SEND: 2, OPEN: 3, ASIDE: 4, MOMENTS: 5, ON: 6, OFF: 7, UNDO: 8, FORGET: 9 };      // CarryIs and CarryDo in lib/sys_types.tlw

function two(n) { return (n < 10 ? '0' : '') + n; }
function moment(when) { var d = new Date(when * 1000), now = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '') + ', ' + two(d.getHours()) + ':' + two(d.getMinutes()); }
function fileName(when) { var d = new Date(when * 1000); return 'Lantern ' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + '.' + two(d.getMinutes()) + '.lantern'; }
function size(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
function why(w) {
  return w === F.WHY.CUT ? 'The file did not arrive whole. Copy it again, all of it.' : w === F.WHY.NEWER ? 'It was frozen by a newer Lantern than this one. Load this page again to get the newest, then open the file once more.'
    : w === F.WHY.SYSTEM ? 'It was frozen by another version of Lantern, and the file does not bring along what it would need to run here. Open it with the version it comes from.' : w === F.WHY.ROOM ? 'There is not enough memory for it. Close other tabs and programs, and try again.' : 'The file is damaged.';
}

// ---- cards: a question or a word from the page itself, above whichever computer is running --------------------------------------
var STRONG = 'background: #f6c177; color: #241c3c; border: 1px solid #f6c177', PLAIN = 'background: transparent; color: #fff3dc; border: 1px solid #6b5f91';
function el(tag, css, text) { var e = document.createElement(tag); e.style.cssText = css; if (text !== undefined) e.textContent = text; return e; }
function press(label, strong, f) { var b = el('button', 'min-height: 40px; margin: 8px 8px 0 0; padding: 0 16px; border-radius: 9px; cursor: pointer; font: 600 15px system-ui, sans-serif; ' + (strong ? STRONG : PLAIN), label); b.type = 'button'; b.addEventListener('click', function (e) { if (!e || e.isTrusted !== false) f(); }); return b; }
// o: {title, picture: {w, h, rgb}, text: [paragraphs], going: true for a bar that shows how far it is, buttons: [[label, strong, what it does]], the last one also for Escape, calm: true if somebody else makes it come up: then what is just being typed doesn't press a button}
function card(o, shut) {
  var C = {}, all = el('div', 'position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 20; display: flex; align-items: center; justify-content: center; background: rgba(13, 11, 20, 0.72)'), box = el('div', 'box-sizing: border-box; width: 92%; max-width: 480px; max-height: 94%; overflow: auto; padding: 18px 20px 20px; border-radius: 14px; background: #1f1936; color: #fff3dc; font: 15px/1.45 system-ui, sans-serif; border: 1px solid #463b6e; box-shadow: 0 12px 50px rgba(0, 0, 0, 0.5)');
  var born = Date.now(), pic, line, i, last = null, first = null, open = true, bar = null;
  all.id = 'carry'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', o.title);
  if (o.picture) { pic = shown(o.picture); pic.style.cssText = 'display: block; margin: 0 auto 12px; max-width: 100%; max-height: 34vh; border-radius: 8px; border: 1px solid #463b6e'; box.appendChild(pic); }
  box.appendChild(el('div', 'font-size: 19px; font-weight: 700; margin-bottom: 6px', o.title));
  for (i = 0; i < (o.text || []).length; i++) if (o.text[i]) box.appendChild(el('div', 'margin: 0 0 8px; color: ' + (i ? '#cfc7e6' : '#fff3dc'), o.text[i]));
  if (o.going) { line = el('div', 'height: 8px; border-radius: 4px; background: #3a3060; overflow: hidden; margin: 10px 0 4px'); bar = el('div', 'height: 8px; width: 2%; border-radius: 4px; background: #f6c177'); line.appendChild(bar); box.appendChild(line); }
  line = el('div', 'display: flex; flex-wrap: wrap; margin-top: 6px'); C.buttons = [];
  function add(b) { var e = press(b[0], b[1], function () { if (open && Date.now() - born > 350) { C.close(); if (b[2]) b[2](); } }); line.appendChild(e); C.buttons.push(e); if (b[1] && !first) first = e; last = b; }      // a click that was meant for something else doesn't count
  for (i = 0; i < (o.buttons || []).length; i++) add(o.buttons[i]);
  box.appendChild(line); all.appendChild(box); document.body.appendChild(all);
  function keys(e) { // nothing that is typed now is for the computer behind the card
    if (e.type === 'keydown' && e.key === 'Escape' && last && Date.now() - born > 350) { e.preventDefault(); C.close(); if (last[2]) last[2](); }
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }
  ['keydown', 'keyup', 'paste'].forEach(function (n) { window.addEventListener(n, keys, true); });
  C.close = function () { if (!open) return; open = false; ['keydown', 'keyup', 'paste'].forEach(function (n) { window.removeEventListener(n, keys, true); }); document.body.removeChild(all); if (shut) shut(C); };
  C.far = function (part) { if (bar) bar.style.width = Math.max(2, Math.round(part * 100)) + '%'; };
  if (o.calm) { box.tabIndex = -1; box.style.outline = 'none'; box.focus(); }
  else if (first || C.buttons.length) (o.careful ? C.buttons[C.buttons.length - 1] : first || C.buttons[0]).focus();
  return C;
}
function shown(p) { // a canvas with a small picture
  var c = document.createElement('canvas'), d, i, k, x; c.width = p.w; c.height = p.h; d = new Uint8ClampedArray(p.w * p.h * 4);
  for (i = k = 0; i < d.length; i += 4) { d[i] = p.rgb[k++]; d[i + 1] = p.rgb[k++]; d[i + 2] = p.rgb[k++]; d[i + 3] = 255; }
  x = c.getContext('2d'); if (x) x.putImageData(new ImageData(d, p.w, p.h), 0, 0); return c;
}
// A word that goes away by itself (ms 0: when it is told to). button: [label, what it does], or nothing
var said = null;
function word(text, button, ms) {
  var b = el('div', 'position: fixed; left: 50%; bottom: 64px; transform: translateX(-50%); z-index: 15; box-sizing: border-box; max-width: 94%; display: flex; align-items: center; padding: 10px 14px; border-radius: 12px; background: #1f1936; color: #fff3dc; font: 15px/1.4 system-ui, sans-serif; border: 1px solid #463b6e; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45)'), t = null;
  var line = el('div', 'flex: 1 1 auto', text); if (said) said(); b.id = 'word'; b.setAttribute('role', 'status'); b.appendChild(line);
  function gone() { if (said !== gone) return; said = null; clearTimeout(t); if (b.parentNode || b.parent) document.body.removeChild(b); }
  if (button) { var p = press(button[0], true, function () { gone(); button[1](); }); p.style.margin = '0 0 0 14px'; p.style.flex = 'none'; b.appendChild(p); }
  document.body.appendChild(b); said = gone; if (ms !== 0) t = setTimeout(gone, ms || 9000);
  gone.say = function (text) { line.textContent = text; }; return gone;
}

// ---- the shelf: disks that were put aside, each whole, the newest first ----------------------------------------------------------
// A database of its own beside that of one's disk. A disk goes there in one step together with the list, so the list never names something that is not there whole.
var PIECE = 16000, MOST = 400000000;                    // of a computer that is sent
var SLOTS = ['a', 'b', 'c'], KEEP = 2;                 // one place more than are kept: when two disks change places, there is a moment with both on the shelf
function shelf(name, storage) {
  var S = { list: [] }, mem = {}, flag = name + '-there';
  function marked(v) { try { if (v === undefined) return storage.getItem(flag); if (v) storage.setItem(flag, v); else storage.removeItem(flag); } catch (e) { } return null; }
  function base(then) { var rq; try { rq = window.indexedDB.open(name, 1); } catch (e) { then(null); return; } if (!rq) { then(null); return; } rq.onupgradeneeded = function () { SLOTS.concat(['list']).forEach(function (n) { rq.result.createObjectStore(n); }); }; rq.onerror = rq.onblocked = function () { then(null); }; rq.onsuccess = function () { then(rq.result); }; }
  function good(l) { return Array.isArray(l) ? l.filter(function (x) { return x && SLOTS.indexOf(x.slot) >= 0 && typeof x.when === 'number'; }).slice(0, SLOTS.length) : []; }
  function change(l, chunks, then) { // the new list, and the chunks for its first one if there are any
    base(function (db) {
      var tx, os, i, done = false; function end(ok) { if (done) return; done = true; if (db) db.close(); if (ok) { S.list = l; marked(l.length ? 'yes' : ''); } then(ok); }
      if (!db) { if (chunks) mem[l[0].slot] = chunks.map(function (c) { return c.slice(); }); end(true); return; }      // a browser that keeps nothing: as long as the page is there
      try {
        tx = db.transaction(SLOTS.concat(['list']), 'readwrite'); tx.oncomplete = function () { end(true); }; tx.onabort = tx.onerror = function () { end(false); };
        SLOTS.forEach(function (s) { if (chunks && s === l[0].slot || !l.some(function (x) { return x.slot === s; })) tx.objectStore(s).clear(); });
        if (chunks) { os = tx.objectStore(l[0].slot); for (i = 0; i < chunks.length; i++) if (chunks[i]) os.put(chunks[i], i); }
        tx.objectStore('list').put(l, 0);
      } catch (e) { if (tx) { try { tx.abort(); } catch (e2) { } } end(false); }
    });
  }
  S.put = function (chunks, when, then, but) { // but: a place that has to stay as it is
    var free = SLOTS.filter(function (s) { return !S.list.some(function (x) { return x.slot === s; }); })[0] || S.list.filter(function (x) { return x.slot !== but; }).pop().slot; change([{ slot: free, when: when }].concat(S.list.filter(function (x) { return x.slot !== free; })), chunks, then);
  };
  S.drop = function (slot, then) { change(S.list.filter(function (x) { return x.slot !== slot; }), null, then); };
  S.trim = function (then) { if (S.list.length > KEEP) change(S.list.slice(0, KEEP), null, then); else then(true); };
  S.clear = function (then) { if (S.list.length) change([], null, then); else then(true); };
  S.get = function (slot, then) { // the chunks, or null
    base(function (db) {
      var out = [], rq; if (!db) { then(mem[slot] ? mem[slot].map(function (c) { return c.slice(); }) : null); return; }
      try { rq = db.transaction([slot]).objectStore(slot).openCursor(); } catch (e) { db.close(); then(null); return; }
      rq.onerror = function () { db.close(); then(null); };
      rq.onsuccess = function () { var c = rq.result; if (c) { if (c.value && c.value.length === F.CHUNK && c.key >= 0 && c.key < 1024) out[c.key] = c.value; c.continue(); return; } db.close(); then(out); };
    });
  };
  S.load = function (then) { // what is there; the database is not even made as long as nothing is
    if (!marked()) { then(); return; }
    base(function (db) { var rq; if (!db) { then(); return; } try { rq = db.transaction(['list']).objectStore('list').openCursor(); } catch (e) { db.close(); then(); return; } rq.onerror = function () { db.close(); then(); }; rq.onsuccess = function () { S.list = good(rq.result && rq.result.value); db.close(); then(); }; });
  };
  return S;
}

// ---- for the page (host/shell.js) ------------------------------------------------------------------------------------------------
// o: {machine(), store(), mine(): is this tab the one that saves, keeps(): and does the browser let it, begin(store, shot): starts, false = no memory for it, pause(on), guest(strip or null), promote(store, shot): the running machine gets the
// rights of one's own, offer(name, parts), choose(), turn: the last minutes (host/rewind.js) or null, letGo(): keys up, still(on): games wait, fit(), focus(), system, packed(), disk: name, storage, log}
function create(o) {
  var C = {}, own = null, shot = null, busy = false, done = -1, now = null, sum = null, put = shelf(o.disk + '-aside', o.storage), strip = null;      // own: {store, shot} of one's own Lantern while another one is here; shot: what that one came from
  function sumOf() { if (sum === null) sum = F.crc32(o.system) | 0; return sum; }
  function ask(c) { if (now) now.close(); o.letGo(); o.still(true); now = card(c, function (c) { if (now === c) { now = null; o.still(false); o.focus(); } }); return now; }
  function tell(title, text) { ask({ title: title, text: [text], buttons: [['OK', true]] }); }
  function free() { busy = false; done = -1; }
  C.guest = function () { return own !== null; };
  C.can = function (i) { // for the ports of the machine
    if (i === 1) return own ? -1 : done; if (i === 3) return o.turn ? o.turn.seconds() : 0;
    return own ? CAN.GUEST : CAN.FREEZE | CAN.OPEN | (put.list.length ? CAN.ASIDE : 0) | (busy ? CAN.BUSY : 0) | (o.keeps() ? CAN.KEEPS : 0) | (o.turn ? o.turn.bits() : 0);
  };
  C.act = function (v) { // what the machine would like; the one of a visit may not ask for anything
    var what = v & 255; if (own || busy) return;
    if (what === DO.SAVE) save(); else if (what === DO.OPEN) o.choose(); else if (what === DO.ASIDE) aside(); else if (what === DO.SEND) send(v >> 8 & 7); else if (what === DO.FORGET) { if (o.turn) o.turn.reset(o.machine()); forget(); }
    else if (o.turn && what === DO.MOMENTS) setTimeout(function () { o.turn.open(false); }, 250); else if (o.turn && (what === DO.ON || what === DO.OFF)) o.turn.set(what === DO.ON); else if (o.turn && what === DO.UNDO) setTimeout(forward, 250);
  };
  // All that is still on its way to the disk goes there, then the picture is taken. null: it doesn't come to rest.
  function freeze(light) { var m = o.machine(), i; if (!m || !m.on) return null; o.letGo(); m.send(13, 3, 0, 0); for (i = 0; i < 40 && m.on && (m.input.length || i < 3); i++) m.run(5); return m.on ? m.freeze(light) : null; }
  function leave(m) { var i; if (!m) return; m.on = false; for (i = 0; i < 4; i++) { m.voice = i; m.snd[i][1] = 0; m.sound(); } for (i = 0; i < 16; i++) if (m.conns[i]) m.conns[i].close(); if (m.o.wire) { m.o.wire.closeAll(); m.o.wire.onNews = null; } }

  // ---- into a file ----
  function save() {
    busy = true; done = 0;
    setTimeout(function () { // the window in which it was asked for is gone by then
      var s = freeze(), c, name, off = false; if (!s) { free(); tell('It does not work at the moment', 'The computer is too busy to be frozen. Try again when it is quieter.'); return; }
      c = ask({ title: 'Freezing…', text: ['Everything as it is now, with all open windows, goes into one file.'], going: true, buttons: [['Stop', false, function () { off = true; free(); }]] });
      F.pack(s, { system: s.system === o.system ? o.packed : true, sum: s.system === o.system ? sumOf() : undefined, tell: function (p) { if (!off) { done = Math.round(p * 100); c.far(p); } } }, function (parts) {
        var n = 0, i, f = null, b; if (off) return; free(); c.close();
        if (!parts) { tell('It did not work', 'The browser could not pack it. Nothing has changed.'); return; }
        for (i = 0; i < parts.length; i++) n += parts[i].length; name = fileName(s.when);
        b = [['Save the file', true, function () { o.offer(name, parts); if (!own) word('What you do here from now on is not in the file any more.'); }]];
        try { f = new File(parts, name, { type: 'application/octet-stream' }); if (o.touched() && navigator.canShare && navigator.canShare({ files: [f] })) b.unshift(['Send it…', true, function () { navigator.share({ files: [f] }).then(null, function () { }); }]); } catch (e) { }
        ask({ title: 'Your computer is frozen', picture: s.picture, text: [name + ', ' + size(n), 'Take the file to the other device and drop it on the Lantern there, or press “Open a frozen computer” in “Carry on”. It goes on exactly here. Everything is in it, your files, too: give it only to people who may see them.'], buttons: b.concat([['Not now', false]]) });
      });
    }, 300);
  }
  C.save = save;
  C.no = function () { if (!busy) tell('That is something else', 'This file is no frozen computer. They end with “.lantern”, and “Freeze it into a file” in “Carry on” makes them.'); };

  // ---- out of a file ----
  // b: the bytes, which begin like one; keep(): puts it among the files instead, or null
  C.open = function (b, keep, from) {
    var h = F.look(b), was = own, text;
    if (busy) return; busy = true;
    function away() { if (!was) free(); else busy = false; }
    if (h.why) { away(); ask({ title: 'This computer can’t go on here', text: [why(h.why), 'Nothing here has changed.'], buttons: (keep ? [['Put the file into Downloads', false, keep]] : []).concat([['OK', true]]) }); return; }
    F.shown(b, h, function (p) {
      text = 'It goes on where it stood, with everything that was open. That is a visit: your own Lantern rests meanwhile, and nothing in it changes.';
      if (own) text = 'It goes on where it stood. The one you are visiting now is gone then; your own Lantern rests, and nothing in it changes.';
      ask({ title: from || 'A whole computer', calm: !!from, picture: p, text: ['Frozen on ' + moment(h.when) + '. ' + size(h.size) + ', screen ' + h.width + ' × ' + h.height + '.', text, h.sum !== sumOf() ? 'It comes from another version of Lantern and brings that along.' : ''], buttons: [['Go on with it', true, function () { go(b); }]].concat(keep ? [['Put the file into Downloads', false, function () { away(); keep(); }]] : [], [['Cancel', false, away]]) });
    });
  };
  function go(b) {
    var c = ask({ title: 'One moment…', going: true });
    F.unpack(b, { system: o.system, sum: sumOf(), tell: c.far }, function (s) {
      var mine; c.close();
      if (s.why) { busy = false; tell('This computer can’t go on here', why(s.why) + ' Nothing here has changed.'); return; }
      if (!own) { mine = { store: o.store(), shot: freeze(true) }; if (!mine.shot && o.machine() && o.machine().on) { busy = false; tell('It does not work at the moment', 'Your own Lantern is too busy to be put to rest. Try again when it is quieter.'); return; } own = mine; }
      c = ask({ title: 'One moment…' }); swap(null, s, function (ok) {
        c.close(); busy = false;
        if (ok) { shot = s; show(); return; }
        home(function () { tell('This computer can’t go on here', why(F.WHY.ROOM)); });
      });
    });
  }
  // Another machine in the place of the running one. The memory of the old one has to be given back first, and browsers take a moment for that.
  function swap(store, s, then) {
    var tries = 0; if (out) { W.send(line(out.who), msg(6)); done1(''); } if (come) { W.send(line(come.who), msg(6)); done2(''); } leave(o.machine()); o.stop(); if (s && !store) { if (strip && strip.file) { strip.end(); strip = null; } o.guest(strip = strip || begin()); }
    (function again() { setTimeout(function () { if (o.begin(store, s)) then(true); else if (++tries < 3) again(); else then(false); }, tries ? 500 : 60); })();
  }
  function home(then) { // back to one's own, exactly where it stood
    var mine = own; own = null; shot = null; if (strip) { strip.end(); strip = null; } o.guest(null); free();
    swap(mine.store, mine.shot, function (ok) { if (!ok) swap(mine.store, null, function () { if (then) then(); }); else if (then) then(); });
  }

  // ---- a package that is tried in a machine of its own (host/store.js) ----
  // One's own is put to rest as for a frozen one, and a new one starts from nothing: an empty disk, the rights of a visit, and the package as the file of its visit. then('back', 'keep' or 'no') comes when one's own is there again.
  C.test = function (file, then) {
    var c; if (busy || own || now) return false; busy = true;
    setTimeout(function () {
      var mine = { store: o.store(), shot: freeze(true) }; if (!mine.shot) { free(); then('no'); return; }
      c = ask({ title: 'One moment…' }); own = mine; o.guest(strip = trial(file, then));
      swap(null, null, function (ok) { c.close(); busy = false; if (ok) o.fit(); else home(function () { then('no'); }); });
    }, 60);
    return true;
  };
  function trial(file, then) { // its strip
    var bar = document.createElement('div'), words = document.createElement('div'), S = { file: { state: 1, name: file.name, data: file.data } }, b, noes = 0, name = '“' + file.name.replace(/\.pack$/, '') + '”', over = false;
    look.style(bar, look.BAR); look.style(words, look.WORDS); bar.id = 'visit'; bar.setAttribute('role', 'status'); bar.appendChild(words);
    function add(strong, f) { var e = look.button('', strong); e.addEventListener('click', look.real(f)); bar.appendChild(e); return e; }
    function end(how) { if (busy || !own) return; busy = true; over = true; home(function () { then(how); }); }
    function keep() { if (busy || now || !own) return; ask({ title: 'Keep ' + name + '?', careful: true, text: ['It goes into your own Lantern. There it can do what every program can: read and change all your files. So keep it if you know whom it comes from, or have read its text.', 'What you did with it here is gone.'], buttons: [['Keep it', true, function () { end('keep'); }], ['Not now', false, function () { noes++; }]] }); }
    b = [add(true, keep), add(false, function () { end('back'); })];
    S.fit = function () { var small = window.innerWidth < 900, l = 'You are trying ' + name + ' in an empty Lantern of its own. Your own one rests, and nothing here can reach it.'; words.textContent = small ? 'Trying ' + name : l; bar.title = l; b[0].textContent = small ? 'Keep' : 'Keep it…'; b[1].textContent = small ? 'Back' : 'Back to my own'; };
    S.height = function () { return bar.offsetHeight || 36; }; S.ask = function (what) { if (what === 1 && noes < 2) keep(); };
    S.end = function () { window.removeEventListener('resize', S.fit); if (bar.parentNode || bar.parent) document.body.removeChild(bar); if (!over) { over = true; then('back'); } };      // also when a frozen computer comes in its place
    window.addEventListener('resize', S.fit); document.body.insertBefore(bar, document.body.firstChild); S.fit(); return S;
  }

  // ---- the strip above the screen ----
  function begin() {
    var bar = document.createElement('div'), words = document.createElement('div'), S = {}, b;
    look.style(bar, look.BAR); look.style(words, look.WORDS); bar.id = 'visit'; bar.setAttribute('role', 'status'); bar.appendChild(words);
    function add(label, strong, f) { var e = look.button(label, strong); e.addEventListener('click', look.real(f)); bar.appendChild(e); return e; }
    b = [add('', true, mine), add('', false, save), add('', false, back)];
    S.fit = function () { var small = window.innerWidth < 900, t = shot ? moment(shot.when) : '', l; l = 'You are visiting a computer that was frozen on ' + t + '. Your own Lantern rests, and nothing in it changes.'; words.textContent = small ? 'A visit, ' + t : l; bar.title = l; b[0].textContent = small ? 'Mine…' : 'Make it mine…'; b[1].textContent = small ? 'File' : 'Save as a file'; b[2].textContent = small ? 'Back' : 'Back to my own'; };
    S.height = function () { return bar.offsetHeight || 36; }; S.ask = null; S.end = function () { window.removeEventListener('resize', S.fit); if (bar.parentNode || bar.parent) document.body.removeChild(bar); };
    window.addEventListener('resize', S.fit); document.body.insertBefore(bar, document.body.firstChild); S.fit(); return S;
  }
  function show() { if (strip) strip.fit(); o.fit(); }
  function back() { if (busy || !own) return; ask({ title: 'Back to your own Lantern?', text: ['It goes on where you left it. What you did in this one is gone then, unless you save it as a file first.'], buttons: [['Go back', true, function () { busy = true; home(); }], ['Save as a file', false, save], ['Stay', false]] }); }
  // One's own from now on. The disk of the old one goes on the shelf, whole; only then the new one is written in its place, all in one step.
  function mine() {
    if (busy || !own) return;
    if (!o.mine()) { tell('That is not possible in this tab', 'Lantern is open in another tab, too, and only that one saves. Close it, load this page again and open the file once more.'); return; }
    ask({ title: 'Make this computer yours?', careful: true, text: ['Its files take the place of those in your own Lantern here' + (o.keeps() ? ', and from now on it is saved in this browser.' : '. This browser keeps nothing, so it is gone when the tab is closed.'), 'Your own is put aside, not erased: “Carry on” in the launcher can bring it back.' + (put.list.length >= KEEP ? ' The one that was put aside on ' + moment(put.list[put.list.length - 1].when) + ' is forgotten then.' : ''),
      'Do this with a computer of your own, or of somebody you trust: its programs can then reach what Lantern can reach.'], buttons: [['Make it mine', true, take], ['Cancel', false]] });
  }
  function take() {
    var c = ask({ title: 'One moment…' }), m = o.machine(), i, mystore = own.store, st = o.store(); busy = true;
    if (m && m.on) { m.send(13, 3, 0, 0); for (i = 0; i < 40 && m.on && (m.input.length || i < 3); i++) m.run(5); } o.pause(true);
    function no() { c.close(); busy = false; o.pause(false); tell('It did not work', 'This browser has no room for both. Nothing was changed: your own Lantern is as it was. You can save this one as a file.'); }
    put.put(mystore.chunks, Math.floor(Date.now() / 1000), function (ok) {
      if (!ok) { no(); return; }
      mystore.replace(st.chunks, function (ok) {
        if (!ok) { put.drop(put.list[0].slot, no); return; }
        put.trim(function () { c.close(); own = null; shot = null; if (strip) { strip.end(); strip = null; } o.guest(null); o.promote(mystore); free(); o.pause(false); word('This computer is yours now. The one from before is put aside.'); });
      });
    });
  }

  // ---- the ones that were put aside ----
  function aside() {
    if (!o.mine() || !put.list.length) return;
    ask({ title: 'Bring back the one from before?', careful: true, text: ['Its files take the place of those that are here now, and Lantern starts again. What is here now is put aside in its place, so you can change your mind.', 'What is open and not saved is lost: save it first.'], buttons: put.list.map(function (x) { return ['From before ' + moment(x.when), true, function () { bring(x); }]; }).concat([['Cancel', false]]) });
  }
  function forward() {                                      // what was done since it was turned back is gone then: after a minute that may be work
    var n = Math.round(o.turn.since() / 60000); if (n < 1) { o.turn.forward(); return; }
    ask({ title: 'Undo turning it back?', careful: true, text: ['You turned this computer back ' + n + (n > 1 ? ' minutes' : ' minute') + ' ago. What was done here since then is gone after this, and nothing brings it back.'], buttons: [['Undo it', true, o.turn.forward], ['Cancel', false]] });
  }
  function forget() {                                       // Settings wish for it when everything is erased; but any program can, so it is asked for here
    if (!put.list.length) return;
    ask({ title: put.list.length > 1 ? 'Erase the computers that were put aside, too?' : 'Erase the computer that was put aside, too?', careful: true, text: [put.list.map(function (x) { return 'From before ' + moment(x.when); }).join('. ') + '.', 'If you keep it, “Carry on” can bring it back. Once it is erased, nothing can.'], buttons: [['Erase', true, function () { put.clear(function () { }); }], ['Keep', false]] });
  }
  function bring(x) {
    var c = ask({ title: 'One moment…' }), st = o.store(), m = o.machine(), i; busy = true;
    if (m && m.on) { m.send(13, 3, 0, 0); for (i = 0; i < 40 && m.on && (m.input.length || i < 3); i++) m.run(5); } o.pause(true);
    function no() { c.close(); free(); o.pause(false); tell('It did not work', 'This browser has no room for both, or the copy can’t be read. Nothing was changed.'); }
    put.get(x.slot, function (old) {
      if (!old || !old.length) { no(); return; }
      put.put(st.chunks, Math.floor(Date.now() / 1000), function (ok) {
        if (!ok) { no(); return; }
        st.replace(old, function (ok) {
          if (!ok) { put.drop(put.list[0].slot, no); return; }
          put.drop(x.slot, function () { leave(m); o.stop(); c.close(); free(); o.pause(false); setTimeout(function () { o.begin(st, null); word('This is the one from before.'); }, 60); });
        });
      }, x.slot);
    });
  }
  // ---- from Lantern to Lantern, over the wire that Tin Can has made (host/wire.js), in a channel of the page's own ----
  // OFFER size without a system, size of the system, its check sum, time / TAKE 1: we have that system / NO 1: not now / SIZE of all / PIECE bytes / END check sum / STOP / HAVE
  var out = null, come = null, no = {}, undone = {}, W = o.wire;      // out: {who, shot, all, at, crc, bar}, come: {who, most, all, at, bar, sys}; no: who was told no, and when; undone: how often who took an offer back
  function line(who) { return who * 8 + 7; }
  function msg(kind) { var b = [kind], i, v; for (i = 1; i < arguments.length; i++) { v = arguments[i]; b.push(v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24); } return new Uint8Array(b); }
  function num(b, i) { return i * 4 + 5 > b.length ? 0 : (b[i * 4 + 1] | b[i * 4 + 2] << 8 | b[i * 4 + 3] << 16 | b[i * 4 + 4] << 24) >>> 0; }
  function people() { var n = 0, i; if (W) for (i = 0; i < 5; i++) if (W.who(i)[0] === 7) n++; return n; }
  function called(who) { return people() > 1 ? 'Friend ' + (who + 1) : 'Your friend'; }
  C.reaches = function (who) { return !!W && !own && W.peer(line(who)) === 1; };
  function part(b, at) { var p = new Uint8Array(Math.min(PIECE, b.length - at) + 1); p[0] = 4; p.set(b.subarray(at, at + PIECE), 1); return p; }
  function done1(text) { if (!out) return; out.bar(); out = null; if (text) word(text); }
  function done2(text) { if (!come) return; come.bar(); come = null; if (text) word(text); }
  function send(who) {
    var off = false, c;
    if (out || come) { tell('One after the other', 'Another computer is still on its way.'); return; }
    if (!C.reaches(who)) { tell('It can’t be sent there', people() ? 'The Lantern over there is older than this one. Load the page again on the other side.' : 'Nobody is joined with you at the moment. Begin with Tin Can, on both devices.'); return; }
    busy = true; c = ask({ title: 'Freezing…', going: true, buttons: [['Stop', false, function () { off = true; free(); }]] });
    setTimeout(function () {
      var s = off ? null : freeze(); if (off) return; if (!s) { free(); tell('It does not work at the moment', 'The computer is too busy to be frozen. Try again when it is quieter.'); return; }
      F.pack(s, { sum: sumOf(), tell: function (p) { if (!off) c.far(p); } }, function (parts) {
        var n = 0, i, sys; if (off) return; free(); if (!parts) { tell('It did not work', 'The browser could not pack it.'); return; }
        for (i = 0; i < parts.length; i++) n += parts[i].length; sys = o.packed();
        ask({ title: 'Send this computer?', picture: s.picture, text: [called(who) + ' gets it as it is now, ' + size(n) + ': the open windows and all your files. Whoever has it can read everything in it.', 'You keep yours: this is a copy.'], buttons: [['Send it', true, function () {
          if (!C.reaches(who) || W.send(line(who), msg(0, n, sys ? sys.length : 0, sumOf(), s.when)) <= 0) { tell('It can’t be sent', 'The connection was lost.'); return; }
          out = { who: who, shot: s, sys: sys, parts: parts, all: null, at: 0, bar: word('Waiting for a yes…', ['Stop', function () { if (out) { W.send(line(who), msg(6)); done1(''); } }], 0) };
        }], ['Cancel', false]] });
      });
    }, 300);
  }
  function begin2(parts) { // the pieces begin
    var i, n = 0, all; if (!parts) { W.send(line(out.who), msg(6)); done1('It did not work.'); return; }
    for (i = 0; i < parts.length; i++) n += parts[i].length; all = new Uint8Array(n); for (i = n = 0; i < parts.length; i++) { all.set(parts[i], n); n += parts[i].length; }
    out.all = all; out.shot = out.parts = null; W.send(line(out.who), msg(3, n)); pump();
  }
  function pump() {
    var r; if (!out || !out.all) return;
    while (out.at < out.all.length) { r = W.send(line(out.who), part(out.all, out.at)); if (r === 0) break; if (r < 0) { done1('The connection was lost. The computer did not arrive.'); return; } out.at += PIECE; }
    if (out.at >= out.all.length && !out.end) { if (W.send(line(out.who), msg(5, F.crc32(out.all))) > 0) out.end = true; }
    out.bar.say('On its way… ' + Math.min(100, Math.round(out.at / out.all.length * 100)) + ' %');
  }
  function got(who, b) { // b comes from another person's browser: any bytes at all
    var k = b[0], n, x;
    if (k === 0 && b.length === 17) {
      n = num(b, 0); if (busy || now || out || come || own || no[who] && Date.now() - no[who] < 60000 || n < F.HEAD || n + num(b, 1) > MOST) { W.send(line(who), msg(2)); return; }
      x = num(b, 2) === sumOf() >>> 0;
      n += x ? 0 : num(b, 1);
      ask({ title: called(who) + ' would like to send you a computer', calm: true, text: ['Frozen on ' + moment(num(b, 3)) + ', ' + size(n) + '. It is shown to you first; your own Lantern stays as it is.'], buttons: [['Take it', true, function () {
        if (W.send(line(who), msg(1, x ? 1 : 0)) <= 0) { tell('It can’t be sent', 'The connection was lost.'); return; }
        come = { who: who, most: n + 4096, all: null, at: 0, bar: word('Waiting for it…', ['Stop', function () { if (come) { W.send(line(who), msg(6)); done2(''); } }], 0) };
      }], ['No', false, function () { no[who] = Date.now(); W.send(line(who), msg(2)); }]] }).who = who;
    }
    else if (out && out.who === who && !out.all && !out.taken && k === 1 && b.length === 5) { out.taken = true; if (num(b, 0) === 1 || !out.sys) begin2(out.parts); else F.pack(out.shot, { system: out.sys, sum: sumOf() }, function (p) { if (out && !out.all) begin2(p); }); }
    else if (out && out.who === who && k === 2) done1('The answer was no.');
    else if (out && out.who === who && k === 7) done1('It is over there now. What you do here from now on stays here.');
    else if (k === 6) { if (out && out.who === who) done1('It was stopped over there.'); else if (come && come.who === who) done2('It was stopped over there.'); else if (now && now.who === who) { now.close(); undone[who] = (undone[who] || 0) + 1; if (undone[who] > 2) { undone[who] = 0; no[who] = Date.now(); } } }      // offering and taking it back again and again is as good as a no
    else if (come && come.who === who && k === 3 && b.length === 5 && !come.all) { n = num(b, 0); try { if (n < F.HEAD || n > come.most) throw 0; come.all = new Uint8Array(n); } catch (e) { W.send(line(who), msg(6)); done2('It did not arrive.'); } }
    else if (come && come.who === who && k === 4 && come.all) { if (b.length < 2 || come.at + b.length - 1 > come.all.length) { W.send(line(who), msg(6)); done2('It did not arrive.'); return; } come.all.set(b.subarray(1), come.at); come.at += b.length - 1; come.bar.say('It is coming… ' + Math.round(come.at / come.all.length * 100) + ' %'); }
    else if (come && come.who === who && k === 5 && come.all) { x = come.all; if (busy) { W.send(line(who), msg(6)); done2('It did not arrive.'); return; } if (come.at !== x.length || num(b, 0) !== F.crc32(x) >>> 0) { W.send(line(who), msg(6)); done2('It did not arrive whole.'); return; } W.send(line(who), msg(7)); done2(''); C.open(x, null, 'The computer from ' + (people() > 1 ? 'friend ' + (who + 1) : 'your friend')); }
  }
  C.wire = function () { // the machine has just been made
    if (!W) return;
    W.own(own ? null : function (c) {
      var who = (c - 7) / 8, b; if (c >= 0) while ((b = W.recv(c))) got(who, b);
      if (out && !C.reaches(out.who)) done1('The connection was lost. The computer did not arrive.'); if (come && !C.reaches(come.who)) done2('The connection was lost.');
      pump();
    });
  };
  C.load = function () { put.load(function () { }); };
  C.shows = function () { return busy || now !== null; };
  C.shelf = put; C.ask = ask; C.freeze = freeze;
  return C;
}
module.exports = { create: create, el: el, press: press, card: card, word: word, shelf: shelf, moment: moment, fileName: fileName, size: size, shown: shown, CAN: CAN, DO: DO };
