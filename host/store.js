'use strict';
// The Store's way to its shelf (spec/os.md, section 10). The program Store in the machine can ask for two things only: the list, and a package that it names. Where
// these lie is decided here: on the web site beside the page (tools/site.js), asked for with the browser's own fetch, from the same address and
// nowhere else; in the Android app and with the helper at HOME (host/link.js), over the lines that exist there (host/net.js). As a plain file there is no way.
// Nothing is asked for before the user opens the Store. What comes back is only counted here; the machine checks it (lib/pack.tlw).
//   var s = create({site: 'store/' or null, fetch, open: net.open or null, later(f, ms), stop(t), test(file, then): tries a package in a machine of its own, or null})
//   s.can() StoreIs; s.ask(1) the list, s.ask(2, 'ants-3') a package, s.ask(0) never mind; s.state(), s.have(), s.all(), s.part(at, n)
// Runs in Moth, too: old-fashioned JavaScript only.
var HOME = require('./link.js').HOME, MOST = [0, 4000000, 1500000];       // bytes of a list and of a package: LIST_MOST and PACK_MOST in lib/pack.tlw
var IS = { WAY: 1, TEST: 2, BUSY: 4, HERE: 8, FAILED: 16 }, WHY = { NONE: 0, NET: 1, GONE: 2, LARGE: 3, ODD: 4, CUT: 5, SLOW: 6 }, TRIED = { NONE: 0, BUSY: 1, BACK: 2, KEEP: 3, NO: 4 };   // StoreIs, StoreWhy, TriedIs in lib/sys_types.tlw
var NAME = /^[a-z][a-z0-9-]{1,19}-[1-9][0-9]{0,3}$/;

function create(o) {
  var S = {}, run = null, parts = [], have = 0, all = 0, state = 0, why = 0, tried = TRIED.NONE;
  function text(b, a, z) { var s = '', i; for (i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; }
  function end(r, is, reason) { if (run !== r) return; run = null; state = is; why = reason || 0; if (r.timer) o.stop(r.timer); if (is !== IS.HERE) { parts = []; have = 0; } r.close(); }
  function news(r) { if (r.timer) o.stop(r.timer); r.timer = o.later(function () { r.timer = null; end(r, IS.FAILED, WHY.SLOW); }, 30000); }      // as long as something comes it may take its time
  function take(r, b) { if (run !== r || !b.length) return; if (have + b.length > r.most) { end(r, IS.FAILED, WHY.LARGE); return; } parts.push(b); have += b.length; news(r); }

  // The browser's own way. No cookies, no other address: a page that wants to send us elsewhere counts as a failure.
  function near(r, name) {
    var stop = typeof AbortController === 'function' ? new AbortController() : null;
    r.close = function () { if (stop && !r.over) { try { stop.abort(); } catch (e) { } } };
    function failed() { r.over = true; end(r, IS.FAILED, WHY.NET); }
    function done() { r.over = true; end(r, all && have < all ? IS.FAILED : IS.HERE, WHY.CUT); }
    var how = { method: 'GET', mode: 'same-origin', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-cache' }; if (stop) how.signal = stop.signal;
    o.fetch(o.site + name, how).then(function (a) {
      var read, n; if (run !== r) return;
      if (!a.ok) { r.over = !a.body; end(r, IS.FAILED, a.status === 404 || a.status === 410 ? WHY.GONE : WHY.NET); return; }
      n = a.headers.get('content-encoding') ? 0 : +a.headers.get('content-length') || 0; if (n > r.most) { end(r, IS.FAILED, WHY.LARGE); return; } all = n;      // packed on the way, the length is another one
      if (!a.body || !a.body.getReader) return a.arrayBuffer().then(function (b) { take(r, new Uint8Array(b)); done(); });
      read = a.body.getReader();
      return (function more() { return read.read().then(function (x) { if (run !== r) return; if (x.done) { done(); return; } take(r, x.value); return more(); }); })();
    }).then(null, failed);
  }
  // A line, and on it the least of HTTP that this needs. No redirections: what isn't where it should be isn't there.
  function far(r, name) {
    var at = /^https:\/\/([^\/]+)(\/.*)$/.exec(HOME), c = null, sent = false, head = '', body = false, left = -1, chunk = 0, line = '', busy = false;      // left: bytes that still come, -1 = until the end; chunk: 0 none, 1 its length, 2 its bytes, 3 the line after them, 4 the last lines
    r.close = function () { if (c) c.close(); };
    function lines(b, i) { while (i < b.length && b[i] !== 10) { if (b[i] !== 13) line += String.fromCharCode(b[i]); i++; } return i < b.length ? i + 1 : -1; }
    function bytes(b) { // what follows the head
      var i = 0, k;
      while (run === r && i < b.length) {
        if (!chunk || chunk === 2) { k = left < 0 ? b.length - i : Math.min(left, b.length - i); take(r, b.slice(i, i + k)); i += k; if (left >= 0) { left -= k; if (!left) { if (!chunk) { end(r, IS.HERE); return; } chunk = 3; } } continue; }
        i = lines(b, i); if (line.length > 200) { end(r, IS.FAILED, WHY.ODD); return; } if (i < 0) return; k = line; line = '';
        if (chunk === 3) chunk = 1; else if (chunk === 4) { if (!k) { end(r, IS.HERE); return; } }
        else { k = /^([0-9a-fA-F]{1,7})\s*(;.*)?$/.exec(k); if (!k) { end(r, IS.FAILED, WHY.ODD); return; } left = parseInt(k[1], 16); chunk = left ? 2 : 4; }
      }
    }
    function start(b) { // the head of the answer
      var i, m, n, h; head += text(b, 0, b.length); i = head.indexOf('\r\n\r\n'); if (i < 0) { if (head.length > 16384) end(r, IS.FAILED, WHY.ODD); return; }
      h = head.slice(0, i + 2); m = /^HTTP\/1\.[01] (\d\d\d)/.exec(h); if (!m) { end(r, IS.FAILED, WHY.ODD); return; }
      if (m[1] !== '200') { end(r, IS.FAILED, m[1] === '404' || m[1] === '410' ? WHY.GONE : WHY.NET); return; } if (/\r\ncontent-encoding: *(?!identity)[^\r ]/i.test(h)) { end(r, IS.FAILED, WHY.ODD); return; }
      m = /\r\ncontent-length: *(\d{1,9}) *\r/i.exec(h); n = m ? +m[1] : -1; body = true; if (/\r\ntransfer-encoding: *chunked/i.test(h)) chunk = 1; else { left = n; if (n > r.most) { end(r, IS.FAILED, WHY.LARGE); return; } all = Math.max(n, 0); if (!n) { end(r, IS.HERE); return; } }
      m = head.length - i - 4; head = ''; if (m) bytes(b.slice(b.length - m));
    }
    function step() {
      var s, b; if (run !== r || !c || busy) return; busy = true; s = c.status();
      if (s === 4) { end(r, IS.FAILED, WHY.NET); return; }
      if (s === 2 && !sent) { sent = true; news(r); s = 'GET ' + at[2] + 'store/' + name + ' HTTP/1.1\r\nHost: ' + at[1] + '\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n'; b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); c.send(b); }
      while (run === r) { b = c.recv(65536); if (!b.length) break; if (body) bytes(b); else start(b); }
      if (run === r && c.status() === 3 && !c.waiting()) end(r, body && !chunk && left < 0 ? IS.HERE : IS.FAILED, WHY.CUT);
      busy = false;
    }
    c = o.open(at[1], 443, 1, function () { o.later(step, 0); }); step();
  }

  S.can = function () { return (o.site || o.open ? IS.WAY : 0) | (o.test ? IS.TEST : 0); };
  S.state = function () { return S.can() | (run ? IS.BUSY : state) | (state === IS.FAILED && !run ? why << 8 : 0) | tried << 16; };
  S.have = function () { return have; }; S.all = function () { return all; };
  S.part = function (at, n) { var out = new Uint8Array(Math.max(0, Math.min(n, have - at))), i, from = 0, a, z; for (i = 0; i < parts.length; i++) { a = Math.max(at, from); z = Math.min(at + out.length, from + parts[i].length); if (a < z) out.set(parts[i].subarray(a - from, z - from), a - at); from += parts[i].length; } return out; };
  S.ask = function (what, name) { // false: there is no way, or nothing can be called that
    var r = run; if (r) end(r, 0); state = why = have = all = 0; parts = [];
    if (what === 0) return true; if (!(S.can() & IS.WAY) || what !== 1 && (what !== 2 || !NAME.test(name))) return false;
    r = run = { most: MOST[what], timer: null, over: false, close: function () { } }; news(r);
    try { (o.site ? near : far)(r, what === 1 ? 'list' : name + '.pack'); } catch (e) { end(r, IS.FAILED, WHY.NET); }
    return true;
  };
  // A package in a machine of its own, a visit; how it ended stays to be read for the one who asked, who sleeps meanwhile
  S.test = function (name, data) {
    if (!o.test || tried === TRIED.BUSY) return false; tried = TRIED.BUSY;
    if (o.test({ name: name, data: data }, function (how) { tried = how === 'keep' ? TRIED.KEEP : how === 'back' ? TRIED.BACK : TRIED.NO; })) return true;
    tried = TRIED.NO; return false;
  };
  return S;
}
module.exports = { create: create, IS: IS, WHY: WHY, TRIED: TRIED };
