'use strict';
// The network card's far end. open(host, port, flags, news) gives a byte stream:
//   status()  1 connecting, 2 open, 3 the other side is done, 4 failed (what can be received is then the reason, as text)
//   waiting() bytes to receive, send(bytes) -> taken, recv(max) -> bytes, close(); news() is called when something changed.
// Host names of the built-in internet are answered right here, in memory, with real HTTP
// replies made from the system disk (/sys/web/HOST/PATH) and the programs in sites.js. Nothing
// leaves the page. Other names go through the relay if the page came from one (relay/relay.js), or through the Android app if it is around
// the page (host/app.js, A.line). self.outside says whether one of them is there. Any other page has no way out: browsers open no such lines.
// Runs in Node, in browsers and in Moth: old-fashioned JavaScript only.
var sites = require('./sites.js');

// ---- bytes and text ------------------------------------------------------------------------------
function toUtf8(s) {
  var out = [], i, c, d;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c < 0x80) { out.push(c); continue; }
    if (c >= 0xD800 && c < 0xDC00 && i + 1 < s.length) { d = s.charCodeAt(i + 1); if (d >= 0xDC00 && d < 0xE000) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; } }
    if (c < 0x800) out.push(0xC0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) out.push(0xE0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else out.push(0xF0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return new Uint8Array(out);
}
function fromUtf8(b) {
  var parts = [], s = [], i = 0, c, n;
  while (i < b.length) {
    c = b[i++]; n = c < 0x80 ? 0 : c < 0xE0 ? 1 : c < 0xF0 ? 2 : 3;
    if (n) { c &= 63 >> n; while (n-- > 0 && i < b.length) c = c << 6 | b[i++] & 63; }
    if (c > 0xFFFF) { c -= 0x10000; s.push(0xD800 + (c >> 10)); c = 0xDC00 + (c & 1023); }
    s.push(c);
    if (s.length > 4000) { parts.push(String.fromCharCode.apply(null, s)); s = []; }
  }
  parts.push(String.fromCharCode.apply(null, s));
  return parts.join('');
}
function latin1(b, from, to) { var s = [], i; for (i = from; i < to; i++) s.push(String.fromCharCode(b[i])); return s.join(''); }

// ---- files ---------------------------------------------------------------------------------------
// The system disk image as made by tools/build.js: 16-byte head, 32-byte entries, names, data. A frozen computer may bring its own, with anything in it: what makes no sense
// is left out, and all the names together have a limit.
function archive(disk) {
  var dv = new DataView(disk.buffer, disk.byteOffset, disk.length), n = disk.length < 16 ? 0 : Math.min(dv.getUint32(4, true), disk.length - 16 >>> 5), names = 16 + n * 32, paths = [], index = {}, list = [], all = 0, i, o, parent, name;
  for (i = 0; i < n && all < 4194304; i++) {
    o = 16 + i * 32; parent = dv.getInt32(o, true); if (parent >= i || dv.getUint32(o + 8, true) > 255) { paths[i] = ''; continue; }
    name = latin1(disk, names + dv.getUint32(o + 4, true), names + dv.getUint32(o + 4, true) + dv.getUint32(o + 8, true));
    paths[i] = (parent < 0 ? '' : paths[parent] + '/') + name; all += paths[i].length;
    if (paths[i].slice(0, 4) !== 'web/') continue;
    index['/' + paths[i].slice(4)] = dv.getUint32(o + 12, true) === 2 ? null : [dv.getUint32(o + 16, true), dv.getUint32(o + 20, true)];
    list.push('/' + paths[i].slice(4));
  }
  return {
    list: function () { return list; },
    isDir: function (p) { return index[p] === null; },
    read: function (p) { var e = index.hasOwnProperty(p) ? index[p] : null; return e ? disk.subarray(e[0], e[0] + e[1]) : null; }
  };
}

// ---- HTTP ----------------------------------------------------------------------------------------
var REASON = { 200: 'OK', 204: 'No Content', 206: 'Partial Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 410: 'Gone', 418: 'I Am a Kettle', 500: 'Internal Server Error', 503: 'Service Unavailable' };
var TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', txt: 'text/plain; charset=utf-8', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', bmp: 'image/bmp', ico: 'image/x-icon', xml: 'text/xml', wasm: 'application/wasm' };
function unescape_(s) { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; } }
function fields(s) { // a=1&b=2
  var out = {}, parts = s.split('&'), i, k;
  for (i = 0; i < parts.length; i++) { if (!parts[i]) continue; k = parts[i].indexOf('='); if (k < 0) k = parts[i].length; out[unescape_(parts[i].slice(0, k))] = unescape_(parts[i].slice(k + 1)); }
  return out;
}
function parseHead(text) {
  var lines = text.split('\r\n'), first = lines[0].split(' '), q = { method: first[0], target: first[1] || '/', headers: {}, cookies: {}, form: {}, body: '' }, i, k, c;
  for (i = 1; i < lines.length; i++) { k = lines[i].indexOf(':'); if (k > 0) q.headers[lines[i].slice(0, k).toLowerCase()] = lines[i].slice(k + 1).replace(/^\s+|\s+$/g, ''); }
  k = q.target.indexOf('?');
  q.query = k < 0 ? '' : q.target.slice(k + 1); q.path = k < 0 ? q.target : q.target.slice(0, k);
  try { q.path = decodeURIComponent(q.path); } catch (e) { }
  q.args = fields(q.query);
  c = (q.headers.cookie || '').split(';');
  for (i = 0; i < c.length; i++) { k = c[i].indexOf('='); if (k > 0) q.cookies[c[i].slice(0, k).replace(/^\s+/, '')] = c[i].slice(k + 1); }
  return q;
}
function hash(b) { var h = 5381, i; for (i = 0; i < b.length; i++) h = (h * 33 ^ b[i]) >>> 0; return h.toString(16) + '-' + b.length.toString(16); }
function joined(list, n) { var out = new Uint8Array(n), at = 0, i; for (i = 0; i < list.length; i++) { out.set(list[i], at); at += list[i].length; } return out; }

// answer: {status, type, body (text or bytes), headers: [[name, value], …], chunked, raw (bytes instead of all this), close}
function reply(q, a) {
  if (a.raw) return a.raw;
  var body = typeof a.body === 'string' ? toUtf8(a.body) : a.body || new Uint8Array(0), status = a.status || 200, h = 'HTTP/1.1 ' + status + ' ' + (REASON[status] || 'Hm') + '\r\nDate: ' + new Date().toUTCString() + '\r\nServer: Tallowcandle/1.0\r\n', i, parts, n, at, k, size, tag;
  if (a.tag) { tag = '"' + hash(body) + '"'; h += 'ETag: ' + tag + '\r\n'; if (q.headers['if-none-match'] === tag) { status = 304; body = new Uint8Array(0); h = h.replace(/^HTTP\/1.1 .*/, 'HTTP/1.1 304 Not Modified'); } }
  if (status !== 304 && status !== 204) h += 'Content-Type: ' + (a.type || TYPE.html) + '\r\n';
  for (i = 0; a.headers && i < a.headers.length; i++) h += a.headers[i][0] + ': ' + a.headers[i][1] + '\r\n';
  if (a.close) h += 'Connection: close\r\n';
  if (!a.chunked) { if (!a.close || !a.noLength) h += 'Content-Length: ' + body.length + '\r\n'; h = toUtf8(h + '\r\n'); return q.method === 'HEAD' ? h : joined([h, body], h.length + body.length); }
  parts = [toUtf8(h + 'Transfer-Encoding: chunked\r\n\r\n')]; n = parts[0].length;
  for (at = 0, k = 7; at < body.length; at += size, k = k * 2 + 3) { size = Math.min(k, body.length - at); parts.push(toUtf8(size.toString(16) + '\r\n'), body.subarray(at, at + size), toUtf8('\r\n')); }
  parts.push(toUtf8('0\r\n\r\n'));
  for (i = 1; i < parts.length; i++) n += parts[i].length;
  return joined(parts, n);
}
function escape_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

// ---- the built-in internet -------------------------------------------------------------------------
function create(cfg) {
  cfg = cfg || {};
  var files = cfg.files || null, state = {}, self = {};
  if (!files) files = cfg.system && cfg.system.length ? archive(cfg.system) : { list: function () { return []; }, isDir: function () { return false; }, read: function () { return null; } };
  function text(path) { var b = files.read(path); return b ? fromUtf8(b) : null; }
  // What sites remember between requests; kept by the browser outside if it can.
  function recall(name, first) {
    if (state.hasOwnProperty(name)) return state[name];
    var v = null;
    try { if (cfg.storage) v = JSON.parse(cfg.storage.getItem('lantern-net-' + name)); } catch (e) { v = null; }
    return state[name] = v === null || v === undefined ? first : v;
  }
  function keep(name, v) { state[name] = v; try { if (cfg.storage) cfg.storage.setItem('lantern-net-' + name, JSON.stringify(v)); } catch (e) { } }

  // HOOK for the finale: the HTML of this very computer, served as http://lantern.example/computer.html.
  // host/main.js may set cfg.page = function () { return html; }. null: "not in this copy".
  self.computerPage = function () { return cfg.page ? cfg.page() : null; };

  var tools = {
    outside: !!cfg.relay, files: files, text: text, recall: recall, keep: keep, escape: escape_, fields: fields, toUtf8: toUtf8, computerPage: function () { return self.computerPage(); },
    now: cfg.now || function () { return new Date(); }, random: function () { return Math.random(); },
    // Fills {{name}} in a text and <!--#include file--> from the same host.
    fill: function (host, t, vals) {
      var room = 4194304; t = t.replace(/<!--#include ([\w.\/-]+)-->/g, function (m, f) { var x = room > 0 ? text('/' + host + '/' + f) : null; room -= x === null ? 0 : x.length; return x === null ? '' : x; });
      return t.replace(/\{\{(\w+)\}\}/g, function (m, k) { return vals && vals.hasOwnProperty(k) ? vals[k] : m; });
    }
  };
  function knows(host) { return files.isDir('/' + host) || sites.programs.hasOwnProperty(host); }
  function serve(q) {
    var host = q.host, a = null, p = q.path, b, ext, k;
    if (host.slice(0, 4) === 'www.' && !knows(host)) return { status: 301, headers: [['Location', 'http://' + host.slice(4) + q.target]], body: 'Moved.' };
    if (sites.programs.hasOwnProperty(host)) a = sites.programs[host](q, tools);
    if (a) return a;
    if (q.method !== 'GET' && q.method !== 'HEAD') return { status: 405, body: '<h1>This page only knows how to be read.</h1>' };
    if (p.indexOf('/.') < 0 && p.indexOf('/_') < 0) {
      if (files.isDir('/' + host + p) && p.slice(-1) !== '/') return { status: 301, headers: [['Location', q.target.replace(/(\?|$)/, '/$1')]], body: 'Moved.' };
      if (p.slice(-1) === '/') p += 'index.html';
      p = '/' + host + p; b = files.read(p);
      if (!b && files.read(p + '.html')) { p += '.html'; b = files.read(p); }
      if (b) {
        k = p.lastIndexOf('.'); ext = p.slice(k + 1);
        if (ext === 'html') { b = tools.fill(host, fromUtf8(b), sites.values(q, tools)); return { body: b }; }
        return { body: b, type: TYPE[ext] || 'application/octet-stream', tag: true, headers: [['Cache-Control', 'max-age=300']] };
      }
    }
    b = text('/' + host + '/_404.html');
    return { status: 404, body: b ? tools.fill(host, b, sites.values(q, tools)) : '<!DOCTYPE html><title>Not here</title><body style="font-family:sans-serif;margin:60px;color:#333"><h1>There is nothing at this address.</h1><p>The server <b>' + escape_(host) + '</b> looked in all its drawers for <code>' + escape_(q.path) + '</code>.<p><a href="/">Back to the front door</a>' };
  }
  self.answer = function (q) { // also handy for tests
    try { return reply(q, serve(q)); } catch (e) { if (cfg.log) cfg.log('server ' + q.host + ': ' + (e && e.stack || e)); return reply(q, { status: 500, body: '<h1>The server tripped over its own cable.</h1><pre>' + escape_(e && e.message) + '</pre>' }); }
  };

  // A connection to one of our own servers. Replies are ready as soon as the request is complete.
  function Local(host, news) { this.host = host; this.news = news; this.inp = []; this.inLen = 0; this.head = null; this.need = 0; this.out = []; this.outLen = 0; this.done = false; this.on = true; news(); }
  Local.prototype.status = function () { return !this.on ? 0 : this.done ? 3 : 2; };
  Local.prototype.waiting = function () { return this.outLen; };
  Local.prototype.send = function (b) {
    if (!this.on || this.done) return 0;
    this.inp.push(b); this.inLen += b.length;
    if (this.inLen > 16777216) { this.done = true; this.news(); return b.length; }
    while (this.step()) { }
    return b.length;
  };
  Local.prototype.step = function () {
    var all, i, q = this.head, r;
    if (this.outLen > 1048576) return false;                // whoever asks for much has to take it before there is more
    if (!q) {
      if (this.inp.length > 1) this.inp = [joined(this.inp, this.inLen)];
      if (!this.inLen) return false;
      all = this.inp[0];
      for (i = 0; i + 3 < all.length; i++) if (all[i] === 13 && all[i + 1] === 10 && all[i + 2] === 13 && all[i + 3] === 10) break;
      if (i + 3 >= all.length) return false;
      q = this.head = parseHead(fromUtf8(all.subarray(0, i))); q.host = this.host;
      this.need = Math.max(0, parseInt(q.headers['content-length'] || '0', 10) || 0);
      this.inp = [all.subarray(i + 4)]; this.inLen = all.length - i - 4;
    }
    if (this.inLen < this.need) return false;
    all = this.inp.length === 1 ? this.inp[0] : joined(this.inp, this.inLen);
    q.bytes = all.subarray(0, this.need); q.body = fromUtf8(q.bytes);
    if ((q.headers['content-type'] || '').indexOf('application/x-www-form-urlencoded') === 0) q.form = fields(q.body);
    this.inp = [all.subarray(this.need)]; this.inLen = all.length - this.need; this.head = null;
    r = self.answer(q);
    this.out.push(r); this.outLen += r.length;
    if ((q.headers.connection || '').toLowerCase() === 'close' || /\r\nConnection: close\r\n/.test(latin1(r, 0, Math.min(r.length, 600)))) { this.done = true; this.inLen = 0; this.inp = []; }
    this.news();
    return this.inLen > 0 && !this.done;
  };
  function take(c, max) { // from the front of c.out
    if (!c.outLen || max <= 0) return new Uint8Array(0);
    var b = c.out[0], r = b;
    if (b.length > max) { r = b.subarray(0, max); c.out[0] = b.subarray(max); } else c.out.shift();
    c.outLen -= r.length;
    return r;
  }
  Local.prototype.recv = function (max) { var b = take(this, max); if (b.length && !this.done) while (this.step()) { } return b; };
  Local.prototype.close = function () { this.on = false; this.out = []; this.outLen = 0; };

  function Failed(why, news) { this.out = [toUtf8(why)]; this.outLen = this.out[0].length; news(); }
  Failed.prototype = { status: function () { return 4; }, waiting: function () { return this.outLen; }, send: function () { return 0; }, recv: function (max) { return take(this, max); }, close: function () { } };

  // A connection through the relay: one WebSocket (or through the app: what looks like one). First a line saying where to, then "ok" or
  // "no REASON", then bytes in both directions. Once these flow a failure only ends them: its text would be taken for some of them.
  function Relayed(host, port, flags, news) {
    var me = this, ws;
    this.state = 1; this.out = []; this.outLen = 0; this.news = news; this.gone = false;
    function over() { if (me.gone || me.state > 2) return; me.state = 3; news(); }
    function fail(why) { if (me.state === 2) return over(); if (me.gone || me.state > 2) return; me.state = 4; me.out = [toUtf8(why)]; me.outLen = me.out[0].length; news(); }
    try { ws = this.ws = cfg.relay.line ? cfg.relay.line(host, port, (flags & 1) === 1) : new WebSocket(cfg.relay.url || 'ws://' + window.location.host + '/line', ['lantern', cfg.relay.token]); } catch (e) { fail('The relay cannot be reached.'); return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = function () { ws.send(JSON.stringify({ host: host, port: port, tls: (flags & 1) === 1 })); };
    ws.onmessage = function (e) {
      if (me.gone) return;
      if (typeof e.data === 'string') { if (e.data === 'ok') { me.state = 2; news(); } else fail(e.data.replace(/^no /, '')); return; }
      me.out.push(new Uint8Array(e.data)); me.outLen += e.data.byteLength; news();
    };
    ws.onerror = function () { fail('The relay cannot be reached. Is it still running?'); };
    ws.onclose = function () { if (me.state === 1) fail('The relay hung up.'); else over(); };
  }
  Relayed.prototype.status = function () { return this.state; };
  Relayed.prototype.waiting = function () { return this.outLen; };
  Relayed.prototype.send = function (b) {
    if (this.state !== 2 || this.ws.bufferedAmount > 1048576) return 0;
    if (b.length > 1048576) b = b.subarray(0, 1048576);    // more at once is refused at the other end
    try { this.ws.send(b); } catch (e) { return 0; }
    return b.length;
  };
  Relayed.prototype.recv = function (max) {
    var r = take(this, max);
    this.eaten = (this.eaten || 0) + r.length;
    if (this.eaten > 262144 && this.state === 2) { try { this.ws.send('+' + this.eaten); } catch (e) { } this.eaten = 0; } // the relay may send that much more
    return r;
  };
  Relayed.prototype.close = function () { this.gone = true; this.state = 0; this.out = []; this.outLen = 0; try { this.ws.close(); } catch (e) { } };

  self.open = function (host, port, flags, news) {
    news = news || function () { }; host = String(host).toLowerCase().replace(/\.$/, '');
    if (knows(host) || (host.slice(0, 4) === 'www.' && knows(host.slice(4)))) return port === 80 || port === 443 ? new Local(host, news) : new Failed('Nobody listens on port ' + port + ' of ' + host + '.', news);
    if (/(^|\.)example$/.test(host)) return new Failed('No computer on the built-in internet is called ' + host + '.', news);
    if (cfg.relay) return new Relayed(host, port, flags, news);
    return new Failed('Lantern has only its built-in internet here. A browser does not let a web page open lines to other computers. The Android app of Lantern can reach real sites, and on a computer its helper can (node relay/relay.js). On an iPhone or iPad there is no way.', news);
  };
  self.knows = knows; self.outside = !!cfg.relay;
  return self;
}
module.exports = { create: create, archive: archive, toUtf8: toUtf8, fromUtf8: fromUtf8 };
