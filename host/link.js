'use strict';
// A file inside a link: what stands after "#p=" in the address of the page. Made on the machine by lib/link.tlw, read here.
//   #p=1 and then, in base64url: check sum of all that follows (4 bytes, crc32), length of the packed part (3), length unpacked
//   (3), the packed part (raw deflate): one byte with the length of the name, the name in UTF-8, the bytes of the file.
// Numbers begin with their lowest byte. A link comes from anybody: everything is checked, and nothing here runs any of it.
// Runs in browsers, in Node and in Moth: old-fashioned JavaScript only.
var inflate = require('./inflate.js').inflate;
var HOME = 'https://cla5hr.github.io/lantern/';      // where everybody finds this page: links made in a copy opened as a file, or through the helper, lead there
var MOST = 262144, PACKED = 48000;                   // bytes of a file, unpacked and packed; the same numbers are in lib/link.tlw
var STATE = { GOOD: 1, CUT: 2, DAMAGED: 3, NEWER: 4, LARGE: 5 };
var DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', values = null, crcs = null;

function crc32(b, from) {
  var i, k, c;
  if (!crcs) { crcs = []; for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; crcs.push(c >>> 0); } }
  c = 0xFFFFFFFF; for (i = from || 0; i < b.length; i++) c = crcs[(c ^ b[i]) & 255] ^ c >>> 8;
  return (c ^ 0xFFFFFFFF) >>> 0;
}
// Bytes of base64url text, up to the first character that doesn't belong to it.
function decode(t) {
  var out, n = 0, i, v, acc = 0, have = 0;
  if (!values) { values = {}; for (i = 0; i < 64; i++) values[DIGITS.charAt(i)] = i; values['+'] = 62; values['/'] = 63; }
  out = new Uint8Array(Math.floor(t.length * 3 / 4));
  for (i = 0; i < t.length; i++) {
    v = values[t.charAt(i)]; if (v === undefined) break;
    acc = (acc << 6 | v) & 0xFFFF; have += 6;
    if (have >= 8) { have -= 8; out[n++] = acc >> have & 255; }
  }
  return out.subarray(0, n);
}
function encode(b) {
  var s = '', acc = 0, have = 0, i;
  for (i = 0; i < b.length; i++) { acc = (acc << 8 | b[i]) & 0xFFFF; have += 8; while (have >= 6) { have -= 6; s += DIGITS.charAt(acc >> have & 63); } }
  return have ? s + DIGITS.charAt(acc << 6 - have & 63) : s;
}
// Mail and chat programs break long lines: blanks and line ends in the text say nothing.
function tidy(t) { return t.replace(/%0[adAD]|%09|%20|\s/g, ''); }
// A name from outside that can do no harm: one name without a path, without characters that can't be seen or turn the
// direction of writing around (they make "gpj.exe" look like "exe.jpg"), not hidden, at most 55 bytes in UTF-8 with its ending.
function cleanName(s) {
  var dot, tail, out = '', i, c;
  s = new TextDecoder().decode(new TextEncoder().encode(String(s))); // halves of characters become \ufffd, and go with the rest:
  s = s.replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]|[\udb40-\udbff][\udc00-\udfff]/g, '').replace(/\s+/g, ' ').replace(/[\/\\:*?"<>|]/g, '_').replace(/^[\s.]+|\s+$/g, '');
  dot = s.lastIndexOf('.'); tail = dot > 0 && /^\.[\x21-\x7e]{1,11}$/.test(s.slice(dot)) ? s.slice(dot) : '';
  if (tail) s = s.slice(0, dot);
  for (i = 0; i < s.length; i++) { // whole characters only
    c = s.charAt(i); if (c >= '\ud800' && c < '\udc00') c += s.charAt(++i);
    if (size(out + c) + tail.length > 54) break;
    out += c;
  }
  out = (out.replace(/\s+$/, '') || 'file') + tail;
  return /\.lx$/i.test(out) ? out + '_' : out;          // a program without its text: nobody could read what it does, so it is no program here
}
function size(s) { return new TextEncoder().encode(s).length; }

// hash: window.location.hash. null: there is no file in it, else {state, name, data, text, have, want}; name and data only when
// all is well (state 1), have and want: how many letters of the link arrived, and how many there should be.
function parse(hash) {
  var t, b, packed, whole, all, n, out;
  if (typeof hash !== 'string' || hash.slice(0, 3) !== '#p=') return null;
  out = { state: STATE.CUT, name: '', data: new Uint8Array(0), text: '', have: 0, want: 0 };
  t = tidy(hash.slice(3, 200000)); if (!t) return out;
  if (t.charAt(0) !== '1') { out.state = /[2-9a-zA-Z]/.test(t.charAt(0)) ? STATE.NEWER : STATE.DAMAGED; return out; }
  b = decode(t.slice(1)); out.have = b.length; if (b.length < 10) return out;
  packed = b[4] | b[5] << 8 | b[6] << 16; whole = b[7] | b[8] << 8 | b[9] << 16; out.want = packed + 10;
  if (packed > PACKED || whole > MOST + 256) { out.state = STATE.LARGE; return out; }
  if (b.length < packed + 10) return out;
  b = b.subarray(0, packed + 10); out.state = STATE.DAMAGED;
  if (crc32(b, 4) !== (b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) >>> 0) return out;
  try { all = inflate(b.subarray(10), whole); } catch (e) { return out; }
  n = all.length ? all[0] : 0; if (!n || n + 1 > all.length) return out;
  out.name = cleanName(new TextDecoder().decode(all.subarray(1, n + 1))); out.data = all.slice(n + 1);
  out.text = '#p=1' + encode(b); out.state = STATE.GOOD;
  return out;
}
// The address to put in front of "#p=": that of this page if others can open it too.
function base(where) {
  var host = String(where.hostname || '').toLowerCase();
  if (!/^https?:$/.test(where.protocol) || !host || /^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[?::1\]?)$/.test(host) || /\.(localhost|example)$/.test(host)) return HOME;
  return where.protocol + '//' + where.host + where.pathname;
}
module.exports = { parse: parse, base: base, cleanName: cleanName, crc32: crc32, decode: decode, encode: encode, tidy: tidy, HOME: HOME, MOST: MOST, PACKED: PACKED, STATE: STATE };
