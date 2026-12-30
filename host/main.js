'use strict';
// Entry point of the built page.
var shell = require('./shell.js'), link = require('./link.js'), guest = require('./visit.js'), canvas = document.getElementById('screen'), note = document.getElementById('note');
function status(t) { note.textContent = t; note.style.display = t ? 'block' : 'none'; }
function store() { try { return window.localStorage; } catch (e) { return null; } } // what the built-in internet remembers (guest book, orders)
var infoText = document.getElementById('info').textContent, info = JSON.parse(infoText), hash = String(window.location.hash || ''), query = window.location.search + (/^#[pm]=/.test(hash) ? '' : hash);
var file = link.parse(hash), visit = null;             // a file in the address: then this is a visit (host/visit.js), and nothing of the user's own is touched
var Jit = null, ours = [], i;
for (i = 0; i < document.head.children.length; i++) ours.push(document.head.children[i]);
var heads = ours.length;
for (i = 0; i < document.body.children.length; i++) ours.push(document.body.children[i]);
// Moth has WebAssembly, too, but not the memory for a second machine and its translator.
if (query.indexOf('interp') < 0 && typeof WebAssembly === 'object' && !/ Moth\//.test(navigator.userAgent)) Jit = require('./jit.js').Jit;
// Without the translator this may be a page inside Moth, where memory is short: there the packed disk is not kept.
function data(id) { var e = document.getElementById(id), t = e.textContent.trim(); if (!Jit) e.textContent = ''; return shell.fromBase64(t); }
// The source of this page, for the machine's own internet (http://lantern.example/computer.html): only what came with
// the page, as it came, and without the relay's key.
function source() {
  var out = '<!DOCTYPE html>\n<html lang="en">\n<head>\n', e, k;
  if (!document.getElementById('system').textContent) return null;
  for (k = 0; k < ours.length; k++) {
    if (/^site-/.test(ours[k].id)) continue;           // what tools/site.js and tools/apk.js put in
    e = ours[k].cloneNode(true);
    if (e.id === 'screen') { while (e.attributes.length) e.removeAttribute(e.attributes[0].name); e.id = 'screen'; }
    if (e.id === 'note') { e.removeAttribute('style'); e.textContent = 'Starting…'; }
    if (e.id === 'info') e.textContent = JSON.stringify(Object.assign({}, info, { relay: undefined, outside: undefined }));
    if (k === heads) out += '</head>\n<body>\n';
    out += e.outerHTML + '\n';
  }
  return out + '</body>\n</html>\n';
}
if (file) visit = guest.begin(file);
var app = require('./app.js').create(window, visit);        // installed, or able to be
var k = data('kernel'), system = require('./inflate.js').inflate(data('system'), info.systemBytes);
// The other Lantern (host/wire.js). Not in a visit, and nothing happens before the user wants it. Browsers without WebRTC, and Moth: it says so.
// Voices need a browser with sound tracks; an older one joins without them.
var band = visit ? null : require('./band.js').create(window), Rtc = typeof RTCPeerConnection === 'function' ? RTCPeerConnection : null, voice = null;
if (band && Rtc && window.MediaStream && Rtc.prototype && Rtc.prototype.addTransceiver) voice = {
  media: navigator.mediaDevices || null, Sound: function () { return document.createElement('audio'); }, Stream: window.MediaStream, Context: window.AudioContext || window.webkitAudioContext || null, pressed: band.pressed,
  now: function () { return performance.now(); }, timer: function (f, ms) { return setTimeout(f, ms); }, stop: function (t) { clearTimeout(t); }, log: function (l) { console.log(l); }
};
var wire = visit ? null : require('./wire.js').create({ RTC: Rtc, voice: voice, screen: Rtc && { pressed: band.pressed, now: function () { return performance.now(); }, timer: function (f, ms) { return setTimeout(f, ms); }, stop: function (t) { clearTimeout(t); } }, base: link.base(window.location), now: function () { return performance.now(); }, timer: function (f, ms) { return setTimeout(f, ms); }, stop: function (t) { clearTimeout(t); }, log: function (l) { console.log(l); } });
if (band) { band.canvas = canvas; band.watch(wire); }
var bare = function () { try { window.history.replaceState(null, '', window.location.href.split('#')[0]); } catch (e) { } }; // an invitation is good for once: it doesn't stay in the address
// One's own Lantern has started: what was kept in a visit arrives in it. `saves`: it is the one whose disk is stored.
function arrive(api, saves) {
  function take(p) { if (!api.machine || !api.machine.on || api.away) return false; api.machine.give(new TextEncoder().encode(p.name), p.data, -2, -2, true); api.wake(); return true; }
  var p = guest.waiting();
  if (p && take(p) && saves) guest.forget();
  if (saves) guest.listen(take, function (t) { return api.machine && api.machine.on && !api.away ? wire.take(t) === 1 : false; });
}
window.addEventListener('hashchange', function () { // another address in the same tab
  var now = String(window.location.hash || '');
  if (visit ? now !== hash : now.slice(0, 3) === '#p=') window.location.reload();
  else if (!visit && now.slice(0, 3) === '#m=') { bare(); wire.invited(now); }
  else if (!visit && now.slice(0, 3) === '#a=') { bare(); wire.take(now.slice(1)); }        // the answer to our invitation, shared with the Android app
});
function net(system, own) { return require('./net.js').create({ relay: own && (info.relay || (app.native ? { line: app.line } : null)) || null, system: system, storage: own ? store() : null, page: source, log: function (l) { console.log(l); } }); }
function go() { window.lantern = shell.start({
  canvas: canvas, keys: document.getElementById('keys'), status: status, Jit: Jit, ram: /[?&]small(&|$)/.test(window.location.search) ? 67108864 : Jit ? 268435456 : 134217728, disk: 'lantern-home',
  kernel: { code: new Int32Array(k.buffer, 0, info.codeBytes >> 2), data: k.subarray(info.codeBytes), bss: info.bss, entry: info.entry },
  system: system, net: net(system, !visit), packed: function () { var t = document.getElementById('system').textContent.trim(); return t ? shell.fromBase64(t) : null; }, bare: function (s) { return net(s, false); }, storage: visit ? null : store(),
  outside: !visit && info.outside || null, visit: visit, app: app, link: { base: link.base(window.location), file: file, ask: visit ? visit.ask : null }, wire: wire, band: band, shop: { site: !visit && document.getElementById('site-store') && /^https?:$/.test(window.location.protocol) ? 'store/' : null, fetch: function (a, o) { return window.fetch(a, o); } },
  begun: visit ? null : arrive, log: function (l) { console.log(l); }
}); }
if (hash.slice(0, 3) === '#a=') bare();                // an answer, but nobody here has asked
if (visit || hash.slice(0, 3) !== '#m=') go();
else { // an invitation: for the Lantern in another tab, if there is one
  bare();
  guest.hand('meet', hash, function (got) { if (got) status('The invitation is in your own Lantern now, in the other tab. This one can be closed.'); else { wire.invited(hash); go(); } });
}
