'use strict';
// A stand-in for a browser, just large enough for the page that tools/page.js builds: elements, storage that several tabs
// share, locks, channels, a clipboard. It writes down everything a page reaches for outside of itself.
//   var b = new Browser(pageText); var t = b.open('https://x.example/#p=…');
//   t.touched   what was reached for: 'localStorage', 'indexedDB', 'locks', 'WebSocket', 'clipboard', 'a', 'input', …
//   t.el('visit')   an element; t.fire(target, 'click', {…}); t.gone: the page asked to be loaded again, and with which address
var tabs = [];
function Element(tag, tab) { this.tagName = tag; this.tab = tab; this.style = { cssText: '' }; this.children = []; this.attributes = []; this.on = {}; this.textContent = ''; this.value = ''; this.id = ''; this.parent = null; }
var E = Element.prototype;
Object.defineProperty(E, 'firstChild', { get: function () { return this.children[0] || null; } });
Object.defineProperty(E, 'parentNode', { get: function () { return this.parent && this.parent.children.indexOf(this) >= 0 ? this.parent : null; } });
E.appendChild = function (c) { return this.insertBefore(c, null); };
E.insertBefore = function (c, at) { if (c.parentNode) c.parent.removeChild(c); var i = at ? this.children.indexOf(at) : this.children.length; this.children.splice(i, 0, c); c.parent = this; return c; };
E.removeChild = function (c) { this.children = this.children.filter(function (x) { return x !== c; }); return c; };
E.setAttribute = function (n, v) { this.attributes.push({ name: n, value: v }); };
E.removeAttribute = function () { };
E.addEventListener = function (n, f) { (this.on[n] = this.on[n] || []).push(f); };
E.removeEventListener = function (n, f) { this.on[n] = (this.on[n] || []).filter(function (g) { return g !== f; }); };
E.focus = E.blur = E.select = E.setSelectionRange = function () { };
E.click = function () { this.tab.touched.push('click on ' + this.tagName); };
E.getBoundingClientRect = function () { return { left: 0, top: this.tab.el('visit') ? 36 : this.tab.el('shown') ? 38 : 0, width: this.width, height: this.height }; };
E.getContext = function () { return { putImageData: function () { }, fillRect: function () { } }; };
E.find = function (id) { var i, r; if (this.id === id) return this; for (i = 0; i < this.children.length; i++) { r = this.children[i].find(id); if (r) return r; } return null; };

function Browser(html) {
  this.html = html; this.local = {}; this.disk = {}; this.held = {}; this.ears = []; this.commits = 0; this.without = {}; this.bases = {}; // more databases: name -> store -> key -> value; disk is the one of the user
  this.power = Infinity; this.full = null;      // how many more commits there will be before the power fails; full(name of the database, bytes): true = no room for these
}
Browser.prototype.open = function (href, session) { return new Tab(this, href, session || {}); };
function part(html, id) { var m = new RegExp('<script type="[a-z/]+" id="' + id + '">([^<]*)</script>').exec(html); return m[1]; }
function storage(o, touched, name) {
  return { getItem: function (k) { return k in o ? o[k] : null; }, setItem: function (k, v) { touched.push(name + ' ' + k); o[k] = String(v); }, removeItem: function (k) { delete o[k]; } };
}
function Tab(browser, href, session) {
  var self = this, u = new URL(href), win = this.win = { on: {} }, doc, body = new Element('body', this), head = new Element('head', this), root = new Element('html', this), code;
  tabs.push(this); this.browser = browser; this.touched = []; this.gone = null; this.session = session; this.closed = false; this.log = []; this.timers = [];
  var reach = function (n) { self.touched.push(n); };
  root.children = [head, body]; this.root = root; root.requestFullscreen = function () { reach('fullscreen'); };
  ['screen', 'keys', 'note'].forEach(function (id) { var e = new Element(id === 'screen' ? 'canvas' : id === 'keys' ? 'textarea' : 'div', self); e.id = id; body.appendChild(e); });
  ['info', 'kernel', 'system'].forEach(function (id) { var e = new Element('script', self); e.id = id; e.textContent = part(browser.html, id); body.appendChild(e); });
  doc = { body: body, head: head, documentElement: root, hidden: false, fullscreenElement: null, activeElement: null,
    getElementById: function (id) { return root.find(id); }, createElement: function (t) { if (t === 'audio' && browser.room) return browser.room.cfg().Sound(); if (t !== 'div' && t !== 'button') reach('element ' + t); return new Element(t, self); },
    addEventListener: E.addEventListener, on: {}, execCommand: function (c) { reach('command ' + c); return true; } };
  this.doc = doc;
  var loc = { search: u.search, hash: u.hash, protocol: u.protocol, host: u.host, hostname: u.hostname, pathname: u.pathname, href: href, reload: function () { if (!self.gone) self.gone = loc.href; } };
  this.loc = loc;
  Object.assign(win, { requestAnimationFrame: function (f) { timer(f, 16); }, location: loc, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, atob: atob, focus: function () { }, addEventListener: E.addEventListener, removeEventListener: E.removeEventListener,
    history: { replaceState: function (a, b, to) { loc.href = to; loc.hash = ''; } }, URL: { createObjectURL: function (b) { reach('download'); self.given = b; return 'blob:'; }, revokeObjectURL: function () { } },
    open: function () { reach('window.open'); return null; } });
  function lazy(o, n, get) { Object.defineProperty(o, n, { get: function () { reach(n); return get(); } }); }
  lazy(win, 'localStorage', function () { return storage(browser.local, self.touched, 'localStorage'); });
  Object.defineProperty(win, 'sessionStorage', { get: function () { if (browser.without.session) throw new Error('SecurityError'); return storage(self.session, self.touched, 'sessionStorage'); } });
  lazy(win, 'indexedDB', function () { return browser.without.disk ? undefined : { open: function (name) { return database(browser, name); } }; });
  var nav = { clipboard: { writeText: function (t) { reach('clipboard ' + t); return Promise.resolve(); } } };
  this.nav = nav; if (browser.agent) nav.userAgent = browser.agent; if (browser.persist) nav.storage = { persist: function () { reach('persist'); return Promise.resolve(true); } };
  if (browser.room) { win.MediaStream = browser.room.cfg().Stream; win.AudioContext = browser.room.cfg().Context; nav.mediaDevices = browser.room.cfg().media; }      // from fake_sound.js: this browser has sound tracks and a microphone
  if (browser.site) { var mark = new Element('meta', self); mark.id = 'site-store'; head.appendChild(mark); }      // the page as tools/site.js makes it, and what its address answers
  if (browser.fetch) win.fetch = function (a, o) { reach('fetch ' + a); return browser.fetch(a, o); };
  if (browser.sticks) nav.getGamepads = function () { return browser.sticks; };
  lazy(nav, 'locks', function () { return { request: function (n, o, f) { return new Promise(function (yes) { setTimeout(function () { if (browser.held[n]) { f(null); yes(); return; } browser.held[n] = self; Promise.resolve(f({})).then(yes); }, 0); }); } }; });
  function Channel(name) { this.name = name; this.onmessage = null; this.tab = self; browser.ears.push(this); }
  Channel.prototype.postMessage = function (d) { var me = this; d = JSON.parse(JSON.stringify(d)); browser.ears.slice().forEach(function (c) { if (c !== me && c.name === me.name) setTimeout(function () { if (browser.ears.indexOf(c) >= 0 && c.onmessage) c.onmessage({ data: d }); }, 0); }); };
  Channel.prototype.close = function () { var me = this; browser.ears = browser.ears.filter(function (c) { return c !== me; }); };
  function Socket(a) { reach('WebSocket ' + a); throw new Error('no network'); }
  function Picture(d, w, h) { this.data = d; this.width = w; this.height = h; if (d.length !== w * h * 4) throw new Error('IndexSizeError'); }
  function none(n) { return function () { reach(n); throw new Error('no network'); }; }
  code = /<script>([^]*?)<\/script>\s*<\/body>/.exec(browser.html)[1];
  // Timers of a tab end with it.
  function timer(f, ms) { var t = setTimeout(function () { if (self.closed) return; try { f(); } catch (e) { self.log.push('threw ' + (e && e.stack || e)); } }, ms); self.timers.push(t); if (self.timers.length > 500) self.timers.splice(0, 250); return t; }
  this.fire = function (target, name, more) { var e = Object.assign({ isTrusted: true, preventDefault: function () { }, stopPropagation: function () { }, target: target, button: 0, buttons: 0, clientX: 0, clientY: 0 }, more || {}); (target.on[name] || []).slice().forEach(function (f) { f(e); }); if (target !== win) (win.on[name] || []).slice().forEach(function (f) { f(e); }); return e; };
  var Rtc = browser.RTC && function (c) { reach('RTCPeerConnection'); return new browser.RTC(c); }; if (Rtc && browser.room) Rtc.prototype.addTransceiver = true;
  new Function('window', 'document', 'navigator', 'BroadcastChannel', 'WebSocket', 'fetch', 'XMLHttpRequest', 'Image', 'Worker', 'RTCPeerConnection', 'setTimeout', 'MessageChannel', 'ImageData', 'console', 'process', 'global', 'globalThis', 'require', code)(
    win, doc, nav, browser.without.channels ? undefined : Channel, Socket, none('fetch'), none('XMLHttpRequest'), none('Image'), none('Worker'), Rtc, timer, undefined, Picture, { log: function (l) { self.log.push(String(l)); } }, undefined, undefined, undefined, undefined);
}
Tab.prototype.el = function (id) { return this.root.find(id); };
Tab.prototype.button = function (re) { var v = this.el('visit'); return v ? v.children.filter(function (c) { return c.tagName === 'button' && c.style.display !== 'none' && re.test(c.textContent); })[0] || null : null; };
Tab.prototype.text = function () { return this.el('visit') ? this.el('visit').children[0].textContent : ''; };
Tab.prototype.close = function () { var self = this, h = this.browser.held, k; this.closed = true; this.timers.forEach(clearTimeout); if (this.win.lantern && this.win.lantern.machine) this.win.lantern.machine.on = false; this.browser.ears = this.browser.ears.filter(function (c) { return c.tab !== self; }); for (k in h) if (h[k] === this) delete h[k]; };
Tab.prototype.reloaded = function () { this.close(); return this.browser.open(this.gone || this.loc.href, this.session); };
function database(b, name) {
  var rq = {}, main = name === 'lantern-home';
  function of(store) { var d; if (main) return b.disk; d = b.bases[name] = b.bases[name] || {}; return d[store] = d[store] || {}; }
  function copy(v) { return v && v.slice && v.buffer ? v.slice() : JSON.parse(JSON.stringify(v)); }
  setTimeout(function () {
    rq.result = { createObjectStore: function () { }, close: function () { }, transaction: function (n, mode) {
      var tx = {}, todo = [], bytes = 0, over = false;
      if (mode === 'readwrite') setTimeout(function () {
        if (over || b.power <= 0) return; over = true;
        if (b.full && b.full(name, bytes)) { if (tx.onabort) tx.onabort({}); return; }
        b.power--; todo.forEach(function (f) { f(); }); b.commits++; if (tx.oncomplete) tx.oncomplete({});
      }, 0);
      tx.abort = function () { if (!over) { over = true; if (tx.onabort) setTimeout(tx.onabort, 0); } };
      tx.objectStore = function (store) {
        return { put: function (v, k) { v = copy(v); bytes += v.length || 0; todo.push(function () { of(store)[k] = v; }); }, clear: function () { todo.push(function () { var o = of(store), k; for (k in o) delete o[k]; }); },
          openCursor: function () { var c = {}, o = of(store), keys = Object.keys(o), i = 0; function step() { setTimeout(function () { c.result = i < keys.length ? { key: +keys[i], value: copy(o[keys[i]]), continue: function () { i++; step(); } } : null; c.onsuccess(); }, 0); } step(); return c; } };
      };
      return tx;
    } };
    if (rq.onupgradeneeded && !main) rq.onupgradeneeded();
    rq.onsuccess();
  }, 0);
  return rq;
}
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
async function until(test, ms) { var end = Date.now() + (ms || 20000); while (Date.now() < end) { if (test()) return true; await wait(20); } return !!test(); }
module.exports = { Browser: Browser, wait: wait, until: until };
