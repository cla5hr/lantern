'use strict';
// Lantern as an installed app. Three ways lead there, and docs/phone.md tells about all of them:
//   * the web site, installed by the browser (tools/site.js): Chrome and Edge offer it, and hold the offer until somebody asks for it here;
//   * the same on an iPhone or iPad, where only the user can do it, with "Share" and "Add to Home Screen";
//   * the Android app (tools/apk.js), which shows this page from inside itself, at an address that nobody else can have. A browser saves
//     files, there the app has to: they go to it in pieces, through a channel that it opens for this page only. Over the same channel it
//     carries lines to web servers, which no browser opens for a page.
// In a page that is none of it, nothing happens here. Runs in Moth, too: old-fashioned JavaScript only.
//   var a = create(window, visit);  a.bits()  IS below;  a.install()  shows the browser's question;  a.save(name, parts)  true: the app takes it
//   a.line(host, port, tls)  a line to a web server, for host/net.js: it looks like the WebSocket to the helper in relay/. Only in the Android app
//   a.changed, a.back: called when bits() may have changed, and when the back button of the phone was pressed
var IS = { CAN: 32, APP: 64, HAND: 128, OUTSIDE: 1024 };              // HostIs in lib/sys_types.tlw
var HOST = 'lantern.localhost', PIECE = 393216;        // the address inside the Android app (phone/app.smali), bytes that go to it at once
// Bytes go over the channel as text, for older Androids know nothing else: each byte is the letter with its number.
function toText(b) { var s = '', i; for (i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; }
function toBytes(s, at) { var n = s.length - at, b = new Uint8Array(n), i; for (i = 0; i < n; i++) b[i] = s.charCodeAt(at + i); return b; }

var ALL = toText((function (b, i) { for (i = 0; i < 256; i++) b[i] = i; return b; })(new Uint8Array(256), 0));

function create(win, visit) {
  var A = { native: false, changed: null, back: null }, offer = null, here = false, hand = false, port = null, files = [], nav = {}, agent = '', lines = {}, count = 0, letters = null, early = [];
  try { nav = win.navigator || navigator; agent = String(nav.userAgent || ''); } catch (e) { }
  A.native = win.location.protocol === 'https:' && win.location.hostname === HOST;
  function mode(m) { try { return win.matchMedia('(display-mode: ' + m + ')').matches; } catch (e) { return false; } }
  here = A.native || nav.standalone === true || /[?&]app(&|$)/.test(String(win.location.search || '')) || mode('standalone') || mode('minimal-ui');
  try { hand = !here && nav.standalone === false && nav.maxTouchPoints > 0 && !!win.document.getElementById('site-manifest'); } catch (e) { } // only Safari's engine on a phone or tablet has "standalone"
  function news() { if (A.changed) A.changed(); }
  if (!here) {
    win.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; news(); });
    win.addEventListener('appinstalled', function () { offer = null; news(); });
  } else if (!A.native && !visit && nav.storage && nav.storage.persist) { try { nav.storage.persist().catch(function () { }); } catch (e) { } } // phones that run short of room throw away what is not marked
  A.bits = function () { return (offer ? IS.CAN : 0) | (here ? IS.APP : 0) | (hand ? IS.HAND : 0); };
  A.install = function () { // the browser wants a click or a key for this, a moment ago at most; the offer is good for once
    var o = offer; if (!o) return;
    offer = null; news();
    try { var p = o.prompt(); if (p && p.catch) p.catch(function () { offer = o; news(); }); } catch (e) { offer = o; news(); }
  };

  // The Android app. Both sides send short texts. We: "save:NAME", then after "go" pieces, "data:BASE64", each after a "more",
  // then "end", and "done" comes back; "no" ends it at any time, and so does our "stop", when the browser can't read the file any further. The app: "back" when that button was pressed.
  function step(what) {
    var f = files[0], r;
    if (!f || !port) return;
    if (what === 'begin') { f.begun = true; port.postMessage('save:' + f.name); return; }
    if (what === 'no' || what === 'done') { files.shift(); if (files.length) step('begin'); return; }
    if (f.at >= f.blob.size) { port.postMessage('end'); return; }
    r = new FileReader();
    r.onload = function () { var t = String(r.result); f.at += PIECE; if (files[0] === f && port) port.postMessage('data:' + t.slice(t.indexOf(',') + 1)); };
    r.onerror = function () { if (files[0] === f && port) port.postMessage('stop'); };
    r.readAsDataURL(f.blob.slice(f.at, f.at + PIECE));
  }
  A.save = function (name, parts) {
    if (!A.native) return false;
    files.push({ name: name, blob: new Blob(parts), at: 0, begun: false });
    if (files.length === 1) step('begin');
    return true;
  };
  // Lines to web servers. What the texts mean stands in phone/app.smali above "Net". Before the first line all 256 letters go there and back once:
  // if a web view changed only one of them, every page would arrive damaged, and it is better to say so.
  function ask() { // for the letters, once there is a channel and somebody wants a line
    if (!port || letters !== null || !early.length) return;
    letters = false; port.postMessage('#--?' + ALL);
  }
  function heard(t) {
    var key = t.slice(1, 3), what = t.charAt(3), l = lines[key], i, n;
    if (what === '?') {
      letters = t.slice(4) === ALL;
      for (i = 0; i < early.length; i++) if (letters) port.postMessage(early[i]); else heard(early[i].slice(0, 3) + 'nThe web view of this phone changes bytes on their way, so real web sites can\'t be shown. A newer “Android System WebView” from the Play Store may help.');
      if (letters) early = null; else { early = []; letters = null; }
      return;
    }
    if (!l) return;                                      // closed by us a moment ago
    if (what === 'd') { n = toBytes(t, 4); l.onmessage({ data: n.buffer }); }
    else if (what === '+') l.bufferedAmount -= +t.slice(4);
    else if (what === 'k') l.onmessage({ data: 'ok' });
    else { delete lines[key]; if (what === 'n') l.onmessage({ data: 'no ' + t.slice(4) }); else l.onclose(); }
  }
  A.line = function (host, number, tls) {
    var l = { bufferedAmount: 0, onmessage: null, onclose: null }, key, first;
    do { key = String.fromCharCode(48 + count % 64, 48 + (count >> 6) % 64); count++; } while (lines[key]);        // a word for an older line never meets a new one with its letters
    lines[key] = l;
    l.send = function (d) { // bytes, or "+N": so many are used up
      var i, b;
      if (lines[key] !== l) return;
      if (typeof d === 'string') { port.postMessage('#' + key + d); return; }
      for (i = 0; i < d.length; i += 65536) { b = d.subarray(i, i + 65536); l.bufferedAmount += b.length; port.postMessage('#' + key + 'd' + toText(b)); }
    };
    l.close = function () {
      if (lines[key] !== l) return;
      delete lines[key];
      if (early) early = early.filter(function (t) { return t !== first; }); else port.postMessage('#' + key + 'c');
    };
    first = '#' + key + 'o' + (tls ? 's' : 'p') + number + ' ' + host;
    if (early) { early.push(first); ask(); } else port.postMessage(first);
    return l;
  };
  if (A.native) win.addEventListener('message', function (e) {
    if (e.data !== 'lantern' || !e.ports || !e.ports[0]) return;
    port = e.ports[0];
    port.onmessage = function (m) {
      if (typeof m.data === 'string' && m.data.charAt(0) === '#') heard(m.data);
      else if (m.data === 'back') { if (A.back) A.back(); }
      else if (files.length && files[0].begun && /^(go|more|done|no)$/.test(m.data)) step(m.data);
    };
    if (files.length) { files[0].at = 0; step('begin'); }
    ask();
  });
  return A;
}
module.exports = { create: create, IS: IS, HOST: HOST, PIECE: PIECE };
