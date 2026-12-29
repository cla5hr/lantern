'use strict';
// Lantern as an installed app. Three ways lead there, and docs/phone.md tells about all of them:
//   * the web site, installed by the browser (tools/site.js): Chrome and Edge offer it, and hold the offer until somebody asks for it here;
//   * the same on an iPhone or iPad, where only the user can do it, with "Share" and "Add to Home Screen";
//   * the Android app (tools/apk.js), which shows this page from inside itself, at an address that nobody else can have. A browser saves
//     files, there the app has to: they go to it in pieces, through a channel that it opens for this page only.
// In a page that is none of it, nothing happens here. Runs in Moth, too: old-fashioned JavaScript only.
//   var a = create(window, visit);  a.bits()  IS below;  a.install()  shows the browser's question;  a.save(name, parts)  true: the app takes it
//   a.changed, a.back: called when bits() may have changed, and when the back button of the phone was pressed
var IS = { CAN: 32, APP: 64, HAND: 128 };              // HostIs in lib/sys_types.tlw
var HOST = 'lantern.localhost', PIECE = 393216;        // the address inside the Android app (phone/app.smali), bytes that go to it at once

function create(win, visit) {
  var A = { native: false, changed: null, back: null }, offer = null, here = false, hand = false, port = null, files = [], nav = {}, agent = '';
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
  if (A.native) win.addEventListener('message', function (e) {
    if (e.data !== 'lantern' || !e.ports || !e.ports[0]) return;
    port = e.ports[0];
    port.onmessage = function (m) {
      if (m.data === 'back') { if (A.back) A.back(); }
      else if (files.length && files[0].begun && /^(go|more|done|no)$/.test(m.data)) step(m.data);
    };
    if (files.length) { files[0].at = 0; step('begin'); }
  });
  return A;
}
module.exports = { create: create, IS: IS, HOST: HOST, PIECE: PIECE };
