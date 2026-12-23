'use strict';
// Entry point of the built page.
var shell = require('./shell.js'), canvas = document.getElementById('screen'), note = document.getElementById('note');
function status(t) { note.textContent = t; note.style.display = t ? 'block' : 'none'; }
function store() { try { return window.localStorage; } catch (e) { return null; } } // what the built-in internet remembers (guest book, orders)
var infoText = document.getElementById('info').textContent, info = JSON.parse(infoText), query = window.location.search + window.location.hash;
var Jit = null, ours = [], i;
for (i = 0; i < document.head.children.length; i++) ours.push(document.head.children[i]);
var heads = ours.length;
for (i = 0; i < document.body.children.length; i++) ours.push(document.body.children[i]);
if (query.indexOf('interp') < 0 && typeof WebAssembly === 'object') Jit = require('./jit.js').Jit;
// Without the translator this may be a page inside Moth, where memory is short: there the packed disk is not kept.
function data(id) { var e = document.getElementById(id), t = e.textContent.trim(); if (!Jit) e.textContent = ''; return shell.fromBase64(t); }
// The source of this page, for the machine's own internet (http://lantern.example/computer.html): only what came with
// the page, as it came, and without the relay's key.
function source() {
  var out = '<!DOCTYPE html>\n<html lang="en">\n<head>\n', e, k;
  if (!document.getElementById('system').textContent) return null;
  for (k = 0; k < ours.length; k++) {
    e = ours[k].cloneNode(true);
    if (e.id === 'screen') { while (e.attributes.length) e.removeAttribute(e.attributes[0].name); e.id = 'screen'; }
    if (e.id === 'note') { e.removeAttribute('style'); e.textContent = 'Starting…'; }
    if (e.id === 'info') e.textContent = JSON.stringify(Object.assign({}, info, { relay: undefined, outside: undefined }));
    if (k === heads) out += '</head>\n<body>\n';
    out += e.outerHTML + '\n';
  }
  return out + '</body>\n</html>\n';
}
var k = data('kernel'), system = require('./inflate.js').inflate(data('system'), info.systemBytes);
window.lantern = shell.start({
  canvas: canvas, keys: document.getElementById('keys'), status: status, Jit: Jit, ram: Jit ? 268435456 : 134217728, disk: 'lantern-home',
  kernel: { code: new Int32Array(k.buffer, 0, info.codeBytes >> 2), data: k.subarray(info.codeBytes), bss: info.bss, entry: info.entry },
  system: system, net: require('./net.js').create({ relay: info.relay || null, system: system, storage: store(), page: source, log: function (l) { console.log(l); } }),
  outside: info.outside || null, log: function (l) { console.log(l); }
});
