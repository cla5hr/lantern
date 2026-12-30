'use strict';
// Which addresses the relay may connect to: only ordinary public ones. Works on numbers, never
// on the text of an address, so that no odd spelling gets past it.
// The Android app has the same rules once more, in its own language (phone/app.smali, class Addresses; the table comes from here):
// whatever changes here changes there. tests/web/address_list.js is held against both.

// "1.2.3.4" → [1, 2, 3, 4], strictly four decimal numbers; null otherwise.
function parse4(s) {
  var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s), i;
  if (!m) return null;
  var out = [+m[1], +m[2], +m[3], +m[4]];
  for (i = 0; i < 4; i++) if (out[i] > 255 || String(out[i]) !== m[i + 1]) return null;
  return out;
}
// Any textual IPv6 address → eight 16-bit numbers; null if malformed or with a zone ("%eth0").
function parse6(s) {
  if (typeof s !== 'string' || s.length > 45 || !/^[0-9a-fA-F:.]+$/.test(s)) return null;
  var tail = null, k = s.lastIndexOf(':');
  if (s.indexOf('.') >= 0) { // the last 32 bits written as IPv4
    if (k < 0) return null;
    tail = parse4(s.slice(k + 1)); if (!tail) return null;
    s = s.slice(0, k + 1) + (tail[0] * 256 + tail[1]).toString(16) + ':' + (tail[2] * 256 + tail[3]).toString(16);
  }
  var halves = s.split('::'); if (halves.length > 2) return null;
  function group(t) { return t === '' ? [] : t.split(':'); }
  var a = group(halves[0]), b = halves.length === 2 ? group(halves[1]) : [], n = a.length + b.length, out = [], i;
  if (halves.length === 1 ? n !== 8 : n > 7) return null;
  for (i = 0; i < a.length; i++) out.push(a[i]);
  if (halves.length === 2) for (i = n; i < 8; i++) out.push('0');
  for (i = 0; i < b.length; i++) out.push(b[i]);
  for (i = 0; i < 8; i++) { if (!/^[0-9a-fA-F]{1,4}$/.test(out[i])) return null; out[i] = parseInt(out[i], 16); }
  return out;
}
// Blocks that are not public unicast (IANA special-purpose registry).
var BLOCKS4 = [
  [0, 0, 0, 0, 8, 'this network'], [10, 0, 0, 0, 8, 'private'], [100, 64, 0, 0, 10, 'shared by carriers'], [127, 0, 0, 0, 8, 'loopback'], [169, 254, 0, 0, 16, 'link-local'],
  [172, 16, 0, 0, 12, 'private'], [192, 0, 0, 0, 24, 'reserved'], [192, 0, 2, 0, 24, 'documentation'], [192, 31, 196, 0, 24, 'reserved'], [192, 52, 193, 0, 24, 'reserved'], [192, 88, 99, 0, 24, 'reserved'],
  [192, 168, 0, 0, 16, 'private'], [192, 175, 48, 0, 24, 'reserved'], [198, 18, 0, 0, 15, 'benchmarks'], [198, 51, 100, 0, 24, 'documentation'], [203, 0, 113, 0, 24, 'documentation'], [224, 0, 0, 0, 4, 'multicast'], [240, 0, 0, 0, 4, 'reserved']
];
var INNER = ['private', 'shared by carriers', 'loopback', 'link-local'];
function value4(a) { return a[0] * 16777216 + a[1] * 65536 + a[2] * 256 + a[3]; }
function refuse4(a) {
  var v = value4(a), i, b, size;
  for (i = 0; i < BLOCKS4.length; i++) { b = BLOCKS4[i]; size = Math.pow(2, 32 - b[4]); if (Math.floor(v / size) === Math.floor(value4(b) / size)) return b[5]; }
  return null;
}
function refuse6(a) { // only 2000::/3 is public at all; some of it is set aside
  var zero = a[0] === 0 && a[1] === 0 && a[2] === 0 && a[3] === 0 && a[4] === 0;
  if (zero && a[5] === 0xFFFF) return 'mapped IPv4';
  if (zero && a[5] === 0 && a[6] === 0 && a[7] <= 1) return a[7] ? 'loopback' : 'unspecified';
  if ((a[0] & 0xFF00) === 0xFF00) return 'multicast';
  if ((a[0] & 0xFFC0) === 0xFE80) return 'link-local';
  if ((a[0] & 0xFE00) === 0xFC00) return 'private';
  if (a[0] === 0x64 && a[1] === 0xFF9B) return 'translated IPv4';
  if ((a[0] & 0xE000) !== 0x2000) return 'reserved';
  if (a[0] === 0x2001 && a[1] < 0x200) return 'reserved';               // Teredo, ORCHID, benchmarks …
  if (a[0] === 0x2001 && a[1] === 0xDB8) return 'documentation';
  if (a[0] === 0x2002) return 'tunnelled IPv4';
  if (a[0] === 0x2620 && a[1] === 0x4F && a[2] === 0x8000) return 'reserved';
  if (a[0] === 0x3FFF && a[1] < 0x1000) return 'documentation';
  // Networks without IPv4 of their own, mobile ones above all, have a machine that translates: PREFIX::10.0.0.1, with a prefix that only they know,
  // is their inner 10.0.0.1. Nobody else ends an address with a private IPv4 one.
  if (a[4] === 0 && a[5] === 0 && INNER.indexOf(refuse4([a[6] >> 8, a[6] & 255, a[7] >> 8, a[7] & 255])) >= 0) return 'translated IPv4';
  return null;
}
// null: fine to connect to; else the reason why not.
function refuse(address) {
  var a = parse4(address), b;
  if (a) return refuse4(a);
  b = parse6(address);
  return b ? refuse6(b) : 'not an address';
}
// The computer itself and its neighbours can have public addresses too, with IPv6 in nearly every home. The router keeps strangers
// away from them, but the relay stands inside. nets: what os.networkInterfaces() gives. IPv6: 56 bits are what one home gets.
function own(address, nets) {
  var a = parse4(address), b = a ? null : parse6(address), names = Object.keys(nets), i, k, n, c, size;
  for (i = 0; i < names.length; i++) for (k = 0; k < nets[names[i]].length; k++) {
    n = nets[names[i]][k];
    if (a && (c = parse4(n.address))) { size = +String(n.cidr).split('/')[1]; size = Math.pow(2, 32 - (size >= 8 ? size : 32)); if (Math.floor(value4(a) / size) === Math.floor(value4(c) / size)) return 'home network'; }
    if (b && (c = parse6(String(n.address).split('%')[0]))) if (b[0] === c[0] && b[1] === c[1] && b[2] === c[2] && b[3] >> 8 === c[3] >> 8) return 'home network';
  }
  return null;
}
module.exports = { parse4: parse4, parse6: parse6, refuse: refuse, own: own, BLOCKS4: BLOCKS4 };
