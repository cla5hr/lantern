'use strict';
// The wire: Lanterns joined directly, browser to browser, by WebRTC data channels. No server of ours is involved: the
// two short texts that browsers need to find each other are carried by the two people, as a link and as a code.
//   A  invite()              -> a link "…#m=1…", sent to a friend by mail or chat
//   B  take(link), accept()  -> a code "a=1…", sent back the same way
//   A  take(code)            -> connected
// What a browser says about itself for this (SDP) is some twenty lines long. All that matters in it is a name and a password for finding the
// way (ICE), the fingerprint of its key, and some addresses: about 80 bytes. The rest is written again on the other side.
//
// Who invites can do it again: up to PEOPLE others, all joined through the one in the middle (see create).
// Over the one channel go several, each with a name, for programs that don't know of each other (chat, files, a game).
// Every message arrives whole and in order. A sender may have WINDOW bytes on their way that the program over there has
// not read yet: a slow reader slows down the sender, and nobody can fill the other's memory.
// The other side is a stranger's browser. Whatever breaks the rules below ends the connection.
//
// The same connection can carry voices (host/voice.js) and the picture of a screen (host/show.js). HELLO says whether a Lantern can: one before 1.4 says nothing, and is never sent any of it.
var link = require('./link.js'), voice = require('./voice.js'), show = require('./show.js');
var VOICES = 40, SCREENS = 41;                                        // news that is no channel: something about voices, and SCREENS + a person: about their screen or ours (see onNews)
var IS = { ABSENT: 0, IDLE: 1, MAKING: 2, INVITED: 3, ANSWERING: 4, ANSWERED: 5, CONNECTING: 6, CONNECTED: 7, ENDED: 8 };
var WHY = { HUNG_UP: 1, LEFT: 2, LOST: 3, NO_WAY: 4, BROWSER: 5, RULES: 6, VERSION: 7 };
var TOOK = { INVITATION: 1, ANSWER: 2, NOTHING: -1, DAMAGED: -2, NEWER: -3, OWN: -4, OTHER: -5, NOT_NOW: -6 };
var PEOPLE = 5, CHANNELS = 8, MESSAGE = 16384, WINDOW = 131072, EXTRA = 8, FRAMES = 4000, VERSION = 2, OWN = 'carry';      // EXTRA: what a message counts for besides its bytes; FRAMES: a second at most
var HELLO = 0, OPEN = 1, CLOSE = 2, DATA = 3, CREDIT = 4, PING = 5, PONG = 6, BYE = 7, GROUP = 8, VIA = 9, ABLE = 10, VOICE = 11, SCREEN = 12, CAN = { TALK: 1, SHOW: 2 };
// What the browser asks how its address looks from outside. Only after the user chose "over the internet".
var ASK = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
var ICE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// ---- codes --------------------------------------------------------------------------------------------------------------
// Bytes: sum of the rest (3), flags (1 it is an answer, 2 over the internet, 4 the answer waits for the key exchange to be begun,
// from 16 the number of addresses), for an answer which invitation it belongs to (2), lengths of name and password, both in 6 bits
// a letter, the fingerprint (32), then the addresses: kind (0 IPv4, 1 IPv6, 2 a name of random digits; + 4 seen from outside), address, port.
function sixes(s) { var out = [], acc = 0, have = 0, i, v; for (i = 0; i < s.length; i++) { v = ICE.indexOf(s.charAt(i)); if (v < 0) return null; acc = (acc << 6 | v) & 0xFFFF; have += 6; if (have >= 8) { have -= 8; out.push(acc >> have & 255); } } if (have) out.push(acc << 8 - have & 255); return out; }
function letters(b, at, n) { var s = '', acc = 0, have = 0; while (n > 0) { if (have < 6) { acc = (acc << 8 | b[at++]) & 0xFFFF; have += 8; } have -= 6; s += ICE.charAt(acc >> have & 63); n--; } return s; }
function hex(n) { return (n < 16 ? '0' : '') + n.toString(16); }
function ip4(s) { var p = s.split('.'), i; if (p.length !== 4) return null; for (i = 0; i < 4; i++) { if (!/^\d{1,3}$/.test(p[i]) || +p[i] > 255) return null; p[i] = +p[i]; } return p; }
function ip6(s) {
  var half = s.split('::'), out = [], tail = [], i;
  function words(t, to) { var w = t ? t.split(':') : [], i; for (i = 0; i < w.length; i++) { if (!/^[0-9a-f]{1,4}$/i.test(w[i])) return false; to.push(parseInt(w[i], 16)); } return true; }
  if (half.length > 2 || !words(half[0], out) || !words(half[1], tail)) return null;
  if (half.length === 1 ? out.length !== 8 : out.length + tail.length > 7) return null;
  while (out.length + tail.length < 8) out.push(0);
  out = out.concat(tail); tail = []; for (i = 0; i < 8; i++) tail.push(out[i] >> 8, out[i] & 255); return tail;
}
function address(s) { // [kind, bytes] or null
  var m = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i.exec(s), b, t, i;
  if (m) { t = m.slice(1).join(''); b = []; for (i = 0; i < 32; i += 2) b.push(parseInt(t.substr(i, 2), 16)); return [2, b]; }
  b = ip4(s); if (b) return [0, b];
  b = ip6(s); return b ? [1, b] : null;
}
// sdp: what the browser wrote, with its addresses. o: {answer: number of the invitation it answers, or nothing; wide}. Gives {bytes, seen: is there an address
// from outside, ways: how many addresses}, or null if this browser says something that has no place in a code.
function pack(sdp, o) {
  var name = /^a=ice-ufrag:(\S+)/m.exec(sdp), pass = /^a=ice-pwd:(\S+)/m.exec(sdp), print = /^a=fingerprint:sha-256 ([0-9A-F:]+)/im.exec(sdp), role = /^a=setup:(\w+)/m.exec(sdp), answer = o.answer !== undefined, out, a, b, ways = [], had = {}, near = 0, far = 0, i, re = /^a=candidate:(\S+) (\d+) (\w+) (\d+) (\S+) (\d+) typ (\w+)/gm, m, k;
  if (!name || !pass || !print || !role) return null;
  a = sixes(name[1]); b = sixes(pass[1]); print = print[1].split(':');
  if (!a || !b || name[1].length < 4 || name[1].length > 64 || pass[1].length < 22 || pass[1].length > 64 || print.length !== 32) return null;
  while ((m = re.exec(sdp))) {
    if (m[2] !== '1' || m[3].toLowerCase() !== 'udp' || (m[7] !== 'host' && m[7] !== 'srflx') || +m[6] < 1 || +m[6] > 65535) continue;
    k = address(m[5]); if (!k || had[m[5] + ' ' + m[6]]) continue; had[m[5] + ' ' + m[6]] = true;
    if (m[7] === 'host' ? near++ >= 4 : far++ >= 3) continue;
    ways.push([k[0] | (m[7] === 'host' ? 0 : 4)].concat(k[1], [+m[6] >> 8, +m[6] & 255]));
  }
  out = [(answer ? 1 : 0) | (o.wide ? 2 : 0) | (role[1] === 'passive' ? 4 : 0) | ways.length << 4];
  if (answer) out.push(o.answer >> 8 & 255, o.answer & 255);
  out.push(name[1].length, pass[1].length); out = out.concat(a, b);
  for (i = 0; i < 32; i++) out.push(parseInt(print[i], 16) & 255);
  for (i = 0; i < ways.length; i++) out = out.concat(ways[i]);
  i = link.crc32(out); return { bytes: [i >> 16 & 255, i >> 8 & 255, i & 255].concat(out), seen: far > 0, ways: ways.length };
}
function numberOf(b) { return b[1] << 8 | b[2]; }      // which invitation: a part of its sum
// The other way: {answer, wide, passive, of, name, pass, print, ways: [{host, port, far}], bytes}, or null.
function unpack(b) {
  var o = {}, at = 3, n, p, i, k, f, t, w;
  if (b.length < 45) return null;
  i = link.crc32(b, 3); if ((i >> 16 & 255) !== b[0] || (i >> 8 & 255) !== b[1] || (i & 255) !== b[2]) return null;
  f = b[at++]; o.answer = (f & 1) !== 0; o.wide = (f & 2) !== 0; o.passive = (f & 4) !== 0; o.of = 0;
  if (o.answer) { o.of = b[at] << 8 | b[at + 1]; at += 2; }
  n = b[at++]; p = b[at++]; if (n < 4 || n > 64 || p < 22 || p > 64 || at + Math.ceil(n * 6 / 8) + Math.ceil(p * 6 / 8) + 32 > b.length) return null;
  o.name = letters(b, at, n); at += Math.ceil(n * 6 / 8); o.pass = letters(b, at, p); at += Math.ceil(p * 6 / 8);
  t = []; for (i = 0; i < 32; i++) t.push(hex(b[at++]).toUpperCase()); o.print = t.join(':'); o.ways = [];
  for (i = f >> 4; i > 0; i--) {
    k = b[at++]; n = (k & 3) === 0 ? 4 : 16; if (k > 6 || (k & 3) === 3 || at + n + 2 > b.length) return null;
    w = b.slice(at, at + n); at += n; t = '';
    if ((k & 3) === 0) t = w.join('.');
    else for (p = 0; p < 16; p++) t += ((k & 3) === 1 ? p && p % 2 === 0 ? ':' : '' : p === 4 || p === 6 || p === 8 || p === 10 ? '-' : '') + hex(w[p]);
    o.ways.push({ host: t + ((k & 3) === 2 ? '.local' : ''), port: b[at] << 8 | b[at + 1], far: k > 3 }); at += 2;
    if (!o.ways[o.ways.length - 1].port) return null;
  }
  if (at !== b.length) return null;
  o.bytes = b; return o;
}
function candidate(w, i, moved) { return 'candidate:' + (i + 1 + (moved ? 100 : 0)) + ' 1 udp ' + ((w.far ? 100 : 126) * 16777216 + (65535 - i) * 256 + 255 - (moved ? 65536 : 0)) + ' ' + w.host + ' ' + (moved ? w.port + moved & 65535 || 9 : w.port) + ' typ ' + (w.far ? 'srflx raddr 0.0.0.0 rport 0' : 'host'); }
// s: with a line for sound, too: {mid, format (number of Opus), stream (its number)}. Then it is the same text again with one part more.
function describe(o, mid, s) { // the page the other browser would have written
  var l = ['v=0', 'o=- ' + (link.crc32(o.bytes) + 1) + ' ' + (s ? 3 : 2) + ' IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE ' + mid + (s ? ' ' + s.mid : ''), 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'], i;
  for (i = 0; i < o.ways.length; i++) l.push('a=' + candidate(o.ways[i], i, 0));
  var way = ['a=ice-ufrag:' + o.name, 'a=ice-pwd:' + o.pass, 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + o.print, 'a=setup:' + (!o.answer ? 'actpass' : o.passive ? 'passive' : 'active')];
  l = l.concat(way, ['a=mid:' + mid, 'a=sctp-port:5000', 'a=max-message-size:262144']);
  if (s) l = l.concat(['m=audio 9 UDP/TLS/RTP/SAVPF ' + s.format, 'c=IN IP4 0.0.0.0', 'a=rtcp:9 IN IP4 0.0.0.0'], way, ['a=mid:' + s.mid, 'a=sendrecv', 'a=msid:- voice', 'a=rtcp-mux', 'a=rtpmap:' + s.format + ' opus/48000/2', 'a=fmtp:' + s.format + ' minptime=10;useinbandfec=1;usedtx=1;maxaveragebitrate=32000'], s.stream ? ['a=ssrc:' + s.stream + ' cname:lantern'] : []);
  l.push(''); return l.join('\r\n');
}
// What matters of the part for sound in a browser's text: {mid, format, stream}, or null if it can't be used. Everything else of it (codecs, extensions) the other side needs not know.
function soundOf(sdp) {
  var at = sdp.search(/^m=audio /m), t = at < 0 ? '' : sdp.slice(at), o = {}, m;
  if (!t || /^m=audio 0 /.test(t)) return null;
  m = /^a=rtpmap:(\d+) opus\/48000/im.exec(t); if (!m || +m[1] < 35 || +m[1] > 127) return null; o.format = +m[1];
  m = /^a=mid:([\w-]+)/m.exec(t); if (!m) return null; o.mid = m[1];
  m = /^a=ssrc:(\d+) /m.exec(t); o.stream = m ? +m[1] >>> 0 : 0; return o;
}
// Finds a link or a code in what somebody pasted, with whatever stands around it.
function find(text) {
  var m = /(?:^|[^A-Za-z0-9])([am])=([0-9A-Za-z])([A-Za-z0-9_-]{10,})/.exec(link.tidy(String(text).slice(0, 20000))), b, o;
  if (!m) return { took: TOOK.NOTHING };
  if (m[2] !== '1') return { took: TOOK.NEWER };
  b = Array.prototype.slice.call(link.decode(m[3].slice(0, 700))); o = unpack(b);      // the longest there can be has 421 bytes
  if (!o) { while (b.length > 45 && !o) { b.pop(); o = unpack(b); } }       // letters of a chat program right behind it
  if (!o || o.answer !== (m[1] === 'a')) return { took: TOOK.DAMAGED };
  o.took = o.answer ? TOOK.ANSWER : TOOK.INVITATION; o.text = m[1] + '=1' + link.encode(o.bytes); return o;
}

// ---- the channels to one person ------------------------------------------------------------------------------------------
// o: {send(bytes), broken(): the rules were broken, news(channel)}. start() when the other one is there, stop() when not any more.
function talk(o) {
  var T = {}, on = false, chans = [], over = [], i;      // ours, and what the other side has open: {name, epoch}
  for (i = 0; i < CHANNELS; i++) { chans.push({ name: '', epoch: 0, queue: [], old: 0, past: 0, held: 0, read: 0, told: 0, sent: 0, taken: 0, to: -1 }); over.push(null); }
  function empty(c) { c.queue = []; c.old = c.past = c.held = c.read = c.told = c.sent = c.taken = 0; c.to = -1; }      // old: how many in the queue, and past: how many bytes, are from before the other side opened it anew
  function say(i) { var c = chans[i], b = [OPEN, i, c.epoch], k; for (k = 0; k < c.name.length; k++) b.push(c.name.charCodeAt(k)); o.send(b); }
  function pair(i) { // finds out whether our channel i and one of theirs have the same name
    var c = chans[i], k, was = c.to, t = -1;
    if (c.name) for (k = 0; k < CHANNELS; k++) if (over[k] && over[k].name === c.name) t = k;
    if (t !== was) { c.to = t; o.news(i); }
  }
  // The other side opened its end anew: both count from nothing again. What waits here unread stays, but not without end.
  function renew(i) { var c = chans[i]; c.past += c.held; c.old = c.queue.length; if (c.past > WINDOW) { c.queue = []; c.old = c.past = 0; } c.held = c.read = c.told = c.sent = c.taken = 0; pair(i); }
  function credit(i) { var c = chans[i]; if (c.to < 0 || !over[c.to] || c.read === c.told) return; c.told = c.read; o.send([CREDIT, c.to, over[c.to].epoch, c.read & 255, c.read >> 8 & 255, c.read >> 16 & 255, c.read >>> 24]); }
  T.start = function () { var i; on = true; for (i = 0; i < CHANNELS; i++) { over[i] = null; empty(chans[i]); if (chans[i].name) say(i); } };
  T.stop = function () { var i; on = false; for (i = 0; i < CHANNELS; i++) { over[i] = null; if (chans[i].to >= 0) { chans[i].to = -1; o.news(i); } } };
  T.got = function (b) { // OPEN, CLOSE, DATA or CREDIT
    var t = b[0], s = '', i = b[1], c;
    if (!on) return;
    if (b.length < 3 || b.length > MESSAGE + 3 || t < OPEN || t > CREDIT || i >= CHANNELS) { o.broken(); return; }
    if (t === OPEN) {
      for (c = 3; c < b.length; c++) s += String.fromCharCode(b[c]);
      if (!/^[a-z0-9-]{1,16}$/.test(s) || over[i]) { o.broken(); return; }
      for (c = 0; c < CHANNELS; c++) if (over[c] && over[c].name === s) { o.broken(); return; }
      over[i] = { name: s, epoch: b[2] };
      for (c = 0; c < CHANNELS; c++) if (chans[c].name === s) renew(c);
      return;
    }
    if (t === CLOSE) { if (!over[i] || over[i].epoch !== b[2] || b.length !== 3) { o.broken(); return; } over[i] = null; for (c = 0; c < CHANNELS; c++) if (chans[c].to === i) pair(c); return; }
    // data and credit name our channel. An older epoch: it was closed here while this was on its way.
    c = chans[i]; if (!c.name || c.epoch !== b[2]) return;
    if (t === DATA) {
      c.held += b.length - 3 + EXTRA; if (c.held > WINDOW || c.to < 0) { o.broken(); return; }
      c.queue.push(b.slice(3)); if (c.queue.length === 1) o.news(i);
    } else {
      if (b.length !== 7) { o.broken(); return; }
      s = (b[3] | b[4] << 8 | b[5] << 16 | b[6] << 24) >>> 0;   // how much of ours the program there has read, in all
      t = s - c.taken >>> 0; if (t > c.sent - c.taken >>> 0) { o.broken(); return; }
      c.taken = s; o.news(i);
    }
  };
  T.open = function (name, where) { // the number of the channel; -1: it is open already, -2: no such name, -3: too many
    var i, c, k = -3; if (!/^[a-z0-9-]{1,16}$/.test(name)) return -2;
    for (i = CHANNELS - 1; i >= 0; i--) { if (chans[i].name === name) return -1; if (!chans[i].name && (where === undefined || where === i)) k = i; }
    if (k < 0) return k;
    c = chans[k]; c.name = name; c.epoch = c.epoch + 1 & 255; empty(c);
    if (on) { say(k); pair(k); }
    return k;
  };
  T.close = function (i) { var c = chans[i]; if (!c || !c.name) return; if (on) o.send([CLOSE, i, c.epoch]); c.name = ''; empty(c); };
  T.name = function (i) { return chans[i] ? chans[i].name : ''; };
  T.peer = function (i) { return chans[i] && chans[i].to >= 0 ? 1 : 0; };
  T.send = function (i, b) { // bytes sent; 0: later, too much is on its way; -1: nobody there has this channel open
    var c = chans[i], f; if (!c || c.to < 0 || !on) return -1;
    if (b.length > MESSAGE) return -2;
    if ((c.sent - c.taken >>> 0) + b.length + EXTRA > WINDOW) return 0;
    c.sent = c.sent + b.length + EXTRA >>> 0; f = new Uint8Array(b.length + 3); f[0] = DATA; f[1] = c.to; f[2] = over[c.to].epoch; f.set(b, 3); o.send(f);
    return b.length + 1;                               // an empty message is a message
  };
  T.next = function (i) { return chans[i] && chans[i].queue.length ? chans[i].queue[0].length : -1; };
  T.recv = function (i) {
    var c = chans[i], b; if (!c || !c.queue.length) return null;
    b = c.queue.shift(); if (c.old) { c.old--; c.past -= b.length + EXTRA; return b; }
    c.held -= b.length + EXTRA; c.read = c.read + b.length + EXTRA >>> 0;
    if (!c.queue.length || (c.read - c.told >>> 0) > WINDOW / 4) credit(i);
    return b;
  };
  return T;
}

// ---- one connection, from browser to browser -----------------------------------------------------------------------------
// cfg: as for create. o: {news(): its state changed, up(): it stands, down(): it stood and ended, got(bytes): GROUP, VIA, or one of the channels, rate(): frames a second}
function connection(cfg, o) {
  var L = {}, state = IS.IDLE, why = 0, given = '', mine = null, theirs = null, wide = false, seen = false, fresh = 0, weak = false;
  var able = 0, sound = null;                            // able: what the Lantern over there can do besides (CAN); sound: the line for it, {tr, mine, done}
  var pc = null, dc = null, turn = 0, timers = [], rtt = 0, asked = 0, heard = 0, second = 0, frames = 0, hello = false, tries = 0;
  function log(t) { if (cfg.log) cfg.log('wire: ' + t); }
  function be(s) { state = s; o.news(); }
  function after(ms, f) { var me = turn, t = cfg.timer(function () { if (me === turn) f(); }, ms); timers.push(t); if (timers.length > 60) timers.splice(0, 30); return t; }
  function drop() { // forgets the connection, whatever state it is in
    var p = pc, d = dc, was = hello, i; turn++; for (i = 0; i < timers.length; i++) cfg.stop(timers[i]); timers = []; pc = dc = null; hello = false; weak = false; given = ''; mine = null; theirs = null; rtt = 0; asked = 0; able = 0; sound = null;
    if (d) { d.onopen = d.onmessage = d.onclose = d.onerror = null; try { d.close(); } catch (e) { } }
    if (p) { p.onicecandidate = p.onicegatheringstatechange = p.oniceconnectionstatechange = p.onconnectionstatechange = null; cfg.timer(function () { try { p.close(); } catch (e) { } }, 1000); }      // a last word needs a moment to get out
    if (was) { state = IS.ENDED; o.down(); }
  }
  function end(reason) { if (state === IS.ENDED && !pc) return; log('ended, ' + reason); why = reason; drop(); be(IS.ENDED); }
  function send(b) { if (dc && dc.readyState === 'open') { try { dc.send(new Uint8Array(b).buffer); if (dc.bufferedAmount > 4194304) end(WHY.LOST); } catch (e) { end(WHY.LOST); } } }

  // ---- finding each other ----
  function gather(then) { // waits until the browser has told all its addresses, but not for ever
    var me = turn, done = false, t0 = cfg.now();
    function ready() { if (!done && me === turn) { done = true; then(); } }
    pc.onicecandidate = function (e) { if (!e.candidate) ready(); };
    pc.onicegatheringstatechange = function () { if (me === turn && pc.iceGatheringState === 'complete') ready(); };
    if (pc.iceGatheringState === 'complete') ready();
    (function look() { after(500, function () { var sdp = pc.localDescription ? pc.localDescription.sdp : '', t = cfg.now() - t0; if (done) return; if (t > 8000 || (t > (wide ? 4000 : 2000) && /^a=candidate:.* typ (host|srflx)/m.test(sdp))) ready(); else look(); }); })();
  }
  function begin(far) {
    var me;
    drop(); why = 0; wide = far; seen = false; me = turn;
    try { pc = new cfg.RTC({ iceServers: far ? [{ urls: ASK }] : [] }); dc = pc.createDataChannel('lantern', { negotiated: true, id: 0, ordered: true }); } catch (e) { log('' + e); end(WHY.BROWSER); return null; }
    dc.binaryType = 'arraybuffer';
    dc.onopen = function () { if (me === turn) opened(); };
    dc.onmessage = function (e) { if (me === turn) got(e.data); };
    dc.onclose = dc.onerror = function () { if (me === turn && (state === IS.CONNECTED || state === IS.CONNECTING)) end(WHY.LOST); };
    pc.oniceconnectionstatechange = pc.onconnectionstatechange = function () { if (me === turn) moved(); };
    return function (e) { if (me === turn) { log('' + (e && e.message || e)); end(WHY.BROWSER); } };
  }
  L.invite = function (far) {
    var bad = begin(far), me = turn; if (!bad) return;
    be(IS.MAKING);
    pc.createOffer().then(function (d) { return me === turn && pc.setLocalDescription(d); }).then(function () {
      if (me === turn) gather(function () {
        mine = pack(pc.localDescription.sdp, { wide: far }); if (!mine || !mine.ways) { bad('no address'); return; }
        seen = mine.seen; given = cfg.base + '#m=1' + link.encode(mine.bytes); be(IS.INVITED);
      });
    }).then(null, bad);
  };
  L.accept = function (o) { tries = 0; answer(o); };
  function answer(o) {
    var again = tries++ > 0, bad = begin(o.wide), me = turn; if (!bad) return;
    if (again) fresh++; else fresh = 0;
    theirs = o; be(IS.ANSWERING);
    pc.setRemoteDescription({ type: 'offer', sdp: describe(o, '0') }).then(function () { return me === turn && pc.createAnswer(); }).then(function (d) { return me === turn && pc.setLocalDescription(d); }).then(function () {
      if (me === turn) gather(function () {
        mine = pack(pc.localDescription.sdp, { answer: numberOf(o.bytes), wide: o.wide }); if (!mine || !mine.ways) { bad('no address'); return; }
        seen = mine.seen; given = 'a=1' + link.encode(mine.bytes); if (state === IS.ANSWERING) be(IS.ANSWERED);
        alive(0);
      });
    }).then(null, bad);
  }
  // This browser is looking for the other one already, but that one waits for its owner to paste the code. Browsers give up after
  // some seconds without an answer: so they are told the addresses again and again, and one next to them, which gives them
  // something new to try. If this one gave up all the same, it starts over, and there is a fresh code to send.
  function alive(n) {
    after(4000, function () {
      var i, w = theirs.ways, dead = pc.iceConnectionState === 'failed' || pc.connectionState === 'failed';
      if (state !== IS.ANSWERED) return;
      if (n > 220) { end(WHY.NO_WAY); return; }       // a quarter of an hour
      weak = dead && weak;
      if (dead) { if (weak) { answer(theirs); return; } weak = true; }
      function add(c) { try { var p = pc.addIceCandidate({ candidate: c, sdpMid: '0', sdpMLineIndex: 0 }); if (p && p.then) p.then(null, function () { }); } catch (e) { } }
      for (i = 0; i < w.length; i++) add(candidate(w[i], i, 0));
      if (w.length) add(candidate(w[0], 0, 1 + n % 200));
      alive(n + 1);
    });
  }
  function answered(o) { // the friend's code: now both know each other
    var me = turn, mid = (/^a=mid:(\S+)/m.exec(pc.localDescription.sdp) || [0, '0'])[1];
    theirs = o; be(IS.CONNECTING);
    pc.setRemoteDescription({ type: 'answer', sdp: describe(o, mid) }).then(null, function (e) { if (me === turn) { log('' + (e && e.message || e)); end(WHY.BROWSER); } });
    after(40000, function () { if (state !== IS.CONNECTED) end(WHY.NO_WAY); });
  }
  function moved() {
    var s = pc.iceConnectionState, c = pc.connectionState, up = s === 'connected' || s === 'completed';
    if (state === IS.CONNECTING && (s === 'failed' || c === 'failed')) { end(WHY.NO_WAY); return; }
    if (state === IS.ANSWERED && up) { be(IS.CONNECTING); after(20000, function () { if (state !== IS.CONNECTED) end(WHY.NO_WAY); }); }
    if (state !== IS.CONNECTED) return;
    if (s === 'failed' || c === 'failed') { end(WHY.LOST); return; }
    if (s === 'disconnected' && !weak) { weak = true; o.news(); after(20000, function () { if (weak) end(WHY.LOST); }); }
    if (up && weak) { weak = false; o.news(); }
  }
  function opened() { hello = false; send([HELLO, 76, 87, VERSION, cfg.can || 0]); after(10000, function () { if (!hello) end(WHY.LOST); }); }
  function connected() { hello = true; heard = cfg.now(); second = heard; frames = 0; given = ''; state = IS.CONNECTED; o.up(); if (!hello) return; o.news(); beat(); }
  function beat() { if (cfg.now() - heard > 90000) { end(WHY.LOST); return; } asked = Math.floor(cfg.now()) >>> 0; send(ping(asked)); after(2000, beat); if (o.beat) o.beat(); }
  function got(d) {
    var b, t, now = cfg.now();
    if (now - second >= 1000) { second = now; frames = 0; }
    if (typeof d === 'string' || !d || d.byteLength === undefined || d.byteLength < 1 || d.byteLength > MESSAGE + 5 || ++frames > o.rate()) { end(WHY.RULES); return; }
    b = new Uint8Array(d); t = b[0]; heard = now;
    if (t === HELLO) {
      if (hello || b.length < 4 || b[1] !== 76 || b[2] !== 87) { end(WHY.RULES); return; }
      if (b[3] !== VERSION) { end(WHY.VERSION); return; }
      able = b.length > 4 ? b[4] & (cfg.can || 0) : 0; connected(); return;
    }
    if (t === BYE) { end(WHY.LEFT); return; }
    if (!hello) { end(WHY.RULES); return; }
    if (t === PING || t === PONG) {
      if (b.length !== 5) { end(WHY.RULES); return; }
      if (t === PING) send([PONG, b[1], b[2], b[3], b[4]]);
      else if (asked && stamp(b, 1) === asked) { rtt = smooth(rtt, now - asked); asked = 0; }
      return;
    }
    o.got(b);
  }
  // ---- sound on the connection that stands ----
  // Always offered by the one who invited, so that two offers never meet. Over the wire go five bytes; the text that browsers want is made of what both know already.
  function soundless(e) { log('sound: ' + (e && e.message || e)); sound = { tr: null, done: true }; send([VOICE, voice.NO]); o.sound(null); }
  function five(kind, s) { return [VOICE, kind, s.format, s.stream & 255, s.stream >> 8 & 255, s.stream >> 16 & 255, s.stream >>> 24]; }
  L.sing = function () {
    var me = turn, mid0; if (sound || !pc || state !== IS.CONNECTED) return;
    sound = { tr: null, mine: null, done: false };
    function bad(e) { if (me === turn) soundless(e); }
    try { sound.tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); } catch (e) { bad(e); return; }
    pc.createOffer().then(function (d) { return me === turn && pc.setLocalDescription(d); }).then(function () {
      if (me !== turn) return; sound.mine = soundOf(pc.localDescription.sdp); if (!sound.mine) throw new Error('no Opus'); send(five(voice.OFFER, sound.mine));
    }).then(null, bad);
    after(20000, function () { if (!sound.done) bad('no answer'); });
  };
  function sung(b) { // OFFER, ANSWER, NO
    var me = turn, s = { mid: '1', format: b[2], stream: b.length === 7 ? stamp(b, 3) : 0 }, mid0;
    function bad(e) { if (me === turn) soundless(e); }
    if (b[1] === voice.NO) { if (b.length !== 2) { end(WHY.RULES); return; } if (sound && sound.done && !sound.tr) return; sound = { tr: null, done: true }; o.sound(null); return; }
    if (b.length !== 7 || s.format < 35 || s.format > 127 || !theirs) { end(WHY.RULES); return; }
    if (b[1] === voice.OFFER) {
      if (sound || theirs.answer) { end(WHY.RULES); return; }
      sound = { tr: null, mine: null, done: false };
      pc.setRemoteDescription({ type: 'offer', sdp: describe(theirs, '0', s) }).then(function () {
        var l, i; if (me !== turn) return; l = pc.getTransceivers(); for (i = 0; i < l.length; i++) if (l[i].receiver && l[i].receiver.track && l[i].receiver.track.kind === 'audio') sound.tr = l[i];
        if (!sound.tr) throw new Error('no track'); sound.tr.direction = 'sendrecv'; return pc.createAnswer();
      }).then(function (d) { return me === turn && pc.setLocalDescription(d); }).then(function () {
        if (me !== turn) return; sound.mine = soundOf(pc.localDescription.sdp); if (!sound.mine || sound.mine.format !== s.format) throw new Error('no Opus');
        sound.done = true; send(five(voice.ANSWER, sound.mine)); o.sound(sound.tr);
      }).then(null, bad);
      return;
    }
    if (sound && sound.done && !sound.tr) return;       // it took too long, and was given up here
    if (!sound || sound.done || !sound.mine || !theirs.answer || s.format !== sound.mine.format) { end(WHY.RULES); return; }
    mid0 = (/^a=mid:(\S+)/m.exec(pc.localDescription.sdp) || [0, '0'])[1]; s.mid = sound.mine.mid; sound.done = true;
    pc.setRemoteDescription({ type: 'answer', sdp: describe(theirs, mid0, s) }).then(function () { if (me === turn) o.sound(sound.tr); }, bad);
  }
  L.sung = sung;
  L.can = function (what) { return state === IS.CONNECTED && (able & what) !== 0; };
  L.state = function () { return state; };
  L.why = function () { return why; };
  L.flags = function () { return (wide ? 1 : 0) | (seen ? 2 : 0) | (weak && state === IS.CONNECTED ? 4 : 0) | (fresh & 255) << 8; };
  L.rtt = function () { return rtt; };
  L.text = function () { return given; };
  L.mine = function () { return mine; };
  L.theirs = function () { return theirs; };
  L.answered = answered;
  L.send = send;
  L.end = end;
  L.waiting = function () { return dc ? dc.bufferedAmount : 0; };
  L.full = function () { return !!dc && dc.bufferedAmount > 3145728; };
  L.hangUp = function () { var was = state; if (state === IS.IDLE) return; if (state === IS.CONNECTED) send([BYE]); why = WHY.HUNG_UP; drop(); be(was === IS.CONNECTED ? IS.ENDED : IS.IDLE); };
  return L;
}
function ping(t) { return [PING, t & 255, t >> 8 & 255, t >> 16 & 255, t >>> 24]; }
function stamp(b, at) { return (b[at] | b[at + 1] << 8 | b[at + 2] << 16 | b[at + 3] << 24) >>> 0; }
function smooth(old, ms) { ms = Math.max(1, Math.min(9999, ms)); return old ? Math.round(old * 0.6 + ms * 0.4) : Math.round(ms); }

// ---- everybody -----------------------------------------------------------------------------------------------------------
// Up to PEOPLE others. Who invites is in the middle and has a connection with each of the others; these have only the one with the middle, which passes on what
// they send each other (GROUP says who is there, VIA wraps a frame). For the programs all are the same: person 0 to PEOPLE - 1, each with channels of its own;
// for a guest, person 0 is the one in the middle. A channel's number is person * CHANNELS + its number there.
// cfg: {RTC: RTCPeerConnection or null, base: the address for links, now(), timer(f, ms), stop(timer), log}. can: what this Lantern can besides (CAN), voice, screen: for host/voice.js and host/show.js. The machine sets `onNews(channel, -1
// for the state of the connection, VOICES, or SCREENS + a person)`, the page `onSign()`: what its signs say may have changed.
function create(cfg) {
  var W = { onNews: null, onSign: null }, own = null, V = null, S = null, names = [], waiting = null, spoiled = 0, people = [], cur = 0, guest = false, mine = 0, last = 0, rest = cfg.RTC ? IS.IDLE : IS.ABSENT, why = 0;      // cur: whose connection was begun last; mine: a guest's own number; rest: the state when nobody is there
  if (cfg.can === undefined) cfg.can = (cfg.voice ? CAN.TALK : 0) | (cfg.screen ? CAN.SHOW : 0);
  // The page has a channel of its own to each person (host/carry.js), the last one. Programs can neither open nor see it.
  function news(c) { if (own && (c < 0 || c < VOICES && c % CHANNELS === CHANNELS - 1)) { own(c < 0 ? -1 : c); if (c >= 0) return; } if (W.onNews) W.onNews(c); if (c >= VOICES && W.onSign) W.onSign(); }
  function making(p) { var s = p.line.state(); return s > IS.IDLE && s < IS.CONNECTED; }
  function busy() { return making(people[cur]); }
  function there(p) { return p.line.state() === IS.CONNECTED || p.via; }
  function anybody() { for (var i = 0; i < PEOPLE; i++) if (there(people[i])) return true; return false; }
  function place() { for (var i = 0; i < PEOPLE; i++) if (!there(people[i]) && !making(people[i])) return i; return -1; }
  function by(number) { for (var i = 0; i < PEOPLE; i++) if (people[i].number === number && (guest ? i > 0 : people[i].line.state() === IS.CONNECTED)) return people[i]; return null; }
  function person(i) {
    var p = { number: 0, via: false, why: 0, rtt: 0, asked: 0, serial: 0, can: 0, apart: {} };      // number: in the group, 0 nobody; via: passed on by the one in the middle; can: what a guest's Lantern can, as the one in the middle says (CAN); apart: numbers of guests that this one doesn't hear any more, or the other way round
    p.line = connection(cfg, {
      news: function () { var s = p.line.state(); if (s === IS.ENDED || s === IS.IDLE) { why = p.line.why(); rest = s; } news(-1); }, rate: function () { return guest ? FRAMES * PEOPLE : FRAMES; },
      up: function () { rest = IS.IDLE; why = 0; p.apart = {}; p.talk.start(); if (!guest) { do { last = last % 255 + 1; } while (by(last) && by(last) !== p); p.number = last; for (var k = 0; k < PEOPLE; k++) delete people[k].apart[last]; tell(); } if (V) V.up(i); if (S) S.up(i); },
      down: function () { var k; p.number = 0; p.talk.stop(); if (guest) for (k = 1; k < PEOPLE; k++) gone(people[k], p.line.why()); else tell(); if (V) V.down(i); if (S) S.down(i); },
      beat: function () { var k, q; if (guest) for (k = 1; k < PEOPLE; k++) { q = people[k]; if (q.via) { q.asked = Math.floor(cfg.now()) >>> 0; pass(q, ping(q.asked)); } } },
      got: function (b) { if (b[0] === VIA) { if (guest) passed(b); else passOn(p, b); } else if (b[0] === GROUP && guest) group(b); else if (b[0] === ABLE && guest) abilities(b);
        else if (b[0] === VOICE && V && b.length > 1 && p.line.can(CAN.TALK)) { if (b[1] <= voice.NO) p.line.sung(b); else V.got(i, b.subarray(1)); } else if (b[0] === SCREEN && S && b.length > 1 && p.line.can(CAN.SHOW)) S.got(i, b.subarray(1)); else p.talk.got(b); },
      sound: function (tr) { if (V) V.track(i, tr); }
    });
    p.talk = talk({ send: function (b) { if (p.via) pass(p, b); else p.line.send(b); }, news: function (c) { news(i * CHANNELS + c); }, broken: function () { if (p.via) { pass(p, [BYE]); gone(p, WHY.RULES, true); } else p.line.end(WHY.RULES); } });
    return p;
  }
  for (var i = 0; i < PEOPLE; i++) people.push(person(i));

  // In the middle: tells each of the others who is there, and passes on.
  function tell() {
    var i, k, l; if (guest) return;
    for (i = 0; i < PEOPLE; i++) if (people[i].number) { l = [GROUP, people[i].number]; for (k = 0; k < PEOPLE; k++) if (k !== i && people[k].number) l.push(people[k].number); people[i].line.send(l); }
    for (i = 0; i < PEOPLE; i++) if (people[i].number && people[i].line.can(255)) { l = [ABLE]; for (k = 0; k < PEOPLE; k++) if (k !== i && people[k].number) l.push(people[k].number, (people[k].line.can(CAN.TALK) ? CAN.TALK : 0) | (people[k].line.can(CAN.SHOW) ? CAN.SHOW : 0)); if (l.length > 1) people[i].line.send(l); }
  }
  function passOn(p, b) {
    var q = by(b[1]), f; if (b.length < 3 || (b[2] < OPEN || b[2] > BYE) && !(b[2] === SCREEN && p.line.can(CAN.SHOW))) { p.line.end(WHY.RULES); return; }
    if (!q || q === p || b[2] === SCREEN && !q.line.can(CAN.SHOW)) return;      // it has just left, or is too old
    if (q.line.full()) { p.line.end(WHY.RULES); return; }      // honest programs wait until the other one has read
    if (b[2] === BYE) { p.apart[q.number] = q.apart[p.number] = true; if (V) V.apart(); }
    f = new Uint8Array(b); f[1] = p.number; q.line.send(f);
  }
  // A guest: who else is there, and what they say.
  function gone(p, reason, quiet) { if (!p.via && !p.number) return; if (p.via) { p.via = false; p.why = reason; p.rtt = p.asked = 0; p.talk.stop(); if (S) S.down(people.indexOf(p)); news(-1); } if (!quiet) p.number = 0; }      // quiet: still in the group, but nothing more is heard from there
  function group(b) {
    var l = Array.prototype.slice.call(b, 2), i, k, p;
    if (b.length < 2 || !b[1] || l.length >= PEOPLE) { people[0].line.end(WHY.RULES); return; }
    for (i = 0; i < l.length; i++) if (!l[i] || l[i] === b[1] || l.indexOf(l[i]) !== i) { people[0].line.end(WHY.RULES); return; }
    mine = b[1];
    for (i = 1; i < PEOPLE; i++) if (people[i].number && l.indexOf(people[i].number) < 0) gone(people[i], WHY.LEFT);
    for (i = 0; i < l.length; i++) {
      if (by(l[i])) continue;
      for (k = 1; people[k].number; k++);
      p = people[k]; p.number = l[i]; p.via = true; p.why = 0; p.rtt = p.asked = 0; p.can = 0; p.serial++; p.talk.start(); if (V) V.up(k); if (S) S.up(k);
    }
    news(-1);
  }
  function abilities(b) { // what the Lanterns of the other guests can: number and bits of each
    var i, p; if (b.length % 2 === 0 || b.length > PEOPLE * 2) { people[0].line.end(WHY.RULES); return; }
    for (i = 1; i < b.length; i += 2) { p = by(b[i]); if (p) p.can = b[i + 1] & (cfg.can || 0); } news(-1);
  }
  function can(i, what) { var p = people[i]; return there(p) && (guest && i > 0 ? (p.can & what) !== 0 && people[0].line.can(what) : p.line.can(what)); }
  // Voices (host/voice.js): only where the page gives what they need, and never in a visit.
  if (cfg.voice) V = voice.create(cfg.voice, {
    many: PEOPLE, guest: function () { return guest; }, able: function (i) { return can(i, CAN.TALK); }, there: function (i) { return there(people[i]); }, number: function (i) { return people[i].number; },
    by: function (n) { var p = by(n); return p ? people.indexOf(p) : -1; }, apart: function (i, k) { return !!people[i].apart[people[k].number]; },
    send: function (i, b) { people[i].line.send([VOICE].concat(b)); }, broken: function (i) { people[i].line.end(WHY.RULES); }, open: function (i) { people[i].line.sing(); }, helped: function () { return !!S && S.helped(); }, free: function () { return S ? S.free() : 1e9; }, news: function () { news(VOICES); }
  });
  W.voice = V;
  // Screens (host/show.js).
  if (cfg.screen) S = show.create(cfg.screen, {
    many: PEOPLE, able: function (i) { return can(i, CAN.SHOW); }, there: function (i) { return there(people[i]); }, waiting: function (i) { return people[guest ? 0 : i].line.waiting(); }, broken: function (i) { if (people[i].via) { pass(people[i], [BYE]); gone(people[i], WHY.RULES, true); } else people[i].line.end(WHY.RULES); },
    send: function (i, b) { var f = new Uint8Array(b.length + 1); f[0] = SCREEN; f.set(b, 1); if (people[i].via) pass(people[i], f); else people[i].line.send(f); }, news: function (i) { if (W.onNews) W.onNews(SCREENS + i); }, sign: function () { if (W.onSign) W.onSign(); }
  });
  W.show = S;
  W.helped = function () { return !!S && S.helped(); };    // somebody else has mouse and keys: then the machine gets at nothing outside of it (host/machine.js)
  W.through = function (i) { return guest && i > 0; };     // what goes to that person passes through the one in the middle
  // What the page writes beside its own signs, outside of the machine: the names that the program for all this knows.
  function named(i) { return people[i] && names[i] && there(people[i]) && names[i].serial === people[i].serial ? names[i].name : ''; }
  W.nameOf = function (i) { var n = named(i), k; if (!n) return 'Friend ' + (i + 1); for (k = 0; k < PEOPLE; k++) if (k !== i && named(k).toLowerCase() === n.toLowerCase()) return n + ' (' + (i + 1) + ')'; return n; };      // everybody chooses the own name: two may have the same
  W.call = function (i, name) { var s = '', c, k; name = Array.from(String(name).slice(0, 80)); for (k = 0; k < name.length; k++) { c = name[k].codePointAt(0); if (!(c < 32 || c >= 127 && c < 160 || c === 0xAD || c === 0x61C || c >= 0x200B && c <= 0x200F || c >= 0x2028 && c <= 0x202E || c >= 0x2060 && c <= 0x206F || c === 0xFEFF || c >= 0xE0000) && s.length < 40) s += name[k]; } if (people[i]) names[i] = s ? { name: s, serial: people[i].serial } : null; if (W.onSign) W.onSign(); };
  W.quiet = function () { if (S) S.quiet(); if (V) V.leave(); };             // the machine starts anew, stopped or was switched off: nothing stays open
  function pass(p, b) { var f = new Uint8Array(b.length + 2); f[0] = VIA; f[1] = p.number; f.set(b, 2); people[0].line.send(f); }
  function passed(b) {
    var p = b.length > 2 ? by(b[1]) : null, t = b[2]; if (!p || !p.via) return;
    if (t === BYE) { gone(p, WHY.LEFT, true); return; }
    if (t === SCREEN && S && b.length > 3 && can(people.indexOf(p), CAN.SHOW)) { S.got(people.indexOf(p), b.subarray(3)); return; }
    if (t !== PING && t !== PONG) { p.talk.got(b.subarray(2)); return; }
    if (b.length !== 7) return;
    if (t === PING) pass(p, [PONG, b[3], b[4], b[5], b[6]]); else if (p.asked && stamp(b, 3) === p.asked) { p.rtt = smooth(p.rtt, cfg.now() - p.asked); p.asked = 0; }
  }

  // ---- for the machine ----
  W.state = function () { return rest === IS.ABSENT ? rest : busy() ? people[cur].line.state() : anybody() ? IS.CONNECTED : rest; };
  W.why = function () { return why; };
  W.flags = function () { return people[cur].line.flags() | (waiting ? 8 : 0) | (waiting && waiting.wide ? 16 : 0) | (spoiled ? 32 : 0) | (guest && there(people[0]) ? 64 : 0) | (place() < 0 ? 128 : 0); };
  W.rtt = function () { return people[0].line.rtt(); };
  W.text = function () { return people[cur].line.text(); };
  W.who = function (i) { // about one person: state, why, flags (4 silent for a moment, 64 passed on by the one in the middle), ms there and back, and a number that changes when it is somebody else
    var p = people[i], l; if (!p) return [0, 0, 0, 0, 0];
    l = p.line; if (guest && i > 0) return [p.via ? IS.CONNECTED : p.why ? IS.ENDED : IS.IDLE, p.why, 64 | people[0].line.flags() & 4, p.rtt, p.serial];
    return [l.state(), l.why(), l.flags() & 4, l.rtt(), p.serial];
  };
  W.take = function (text) { // something pasted, or the address of the page. What it was, or what is wrong with it
    var o, l = people[cur].line, a = l.mine();
    if (rest === IS.ABSENT) return TOOK.NOT_NOW;
    o = find(text); if (o.took < 0) return o.took;
    if (o.took === TOOK.INVITATION) {
      if (a && !l.theirs() && numberOf(o.bytes) === numberOf(a.bytes)) return TOOK.OWN;
      if (anybody() || l.state() === IS.CONNECTING) return TOOK.NOT_NOW;
      waiting = o; news(-1); return o.took;
    }
    if (a && l.theirs() && link.encode(a.bytes) === link.encode(o.bytes)) return TOOK.OWN;
    if (l.state() !== IS.INVITED) return TOOK.NOT_NOW;
    if (o.of !== numberOf(a.bytes)) return TOOK.OTHER;
    l.answered(o); return o.took;
  };
  W.invited = function (text) { var r = W.take(text); spoiled = r === TOOK.INVITATION ? 0 : r; if (spoiled) news(-1); return r; };      // from the address of the page: nobody is there yet to be told what is wrong
  function use(i) { cur = i; why = 0; people[i].serial++; people[i].number = 0; return people[i].line; }
  W.act = function (what) { // 1 invite in the same house, 2 over the internet, 3 accept the invitation that waits, 4 forget it, 5 hang up, 6 only call off what was begun last, from 16 the end with one person
    var i, o;
    if (what === 4) spoiled = 0;
    if (rest === IS.ABSENT) return;
    if (what === 1 || what === 2) {
      if (guest && there(people[0]) || people[cur].line.state() === IS.CONNECTING) return;
      i = busy() ? cur : place(); if (i < 0) return;
      if (guest) { people[0].line.hangUp(); for (o = 1; o < PEOPLE; o++) people[o].why = 0; } guest = false; use(i).invite(what === 2);
    } else if (what === 3) {
      if (anybody()) return;
      o = waiting; waiting = null; if (!o) return;
      if (busy()) people[cur].line.hangUp();
      guest = true; for (i = 1; i < PEOPLE; i++) { people[i].number = 0; people[i].why = 0; } use(0).accept(o);
    } else if (what === 4) { waiting = null; news(-1); }
    else if (what === 5) W.hangUp();
    else if (what === 6) { if (busy()) people[cur].line.hangUp(); }
    else if (what >= 16 && what < 16 + PEOPLE) { o = people[what - 16]; if (o.via) { pass(o, [BYE]); gone(o, WHY.HUNG_UP, true); } else o.line.hangUp(); }
  };
  W.hangUp = function () { var i; for (i = PEOPLE - 1; i >= 0; i--) if (people[i].line.state() !== IS.ENDED) people[i].line.hangUp(); };
  function of(c) { return c >= 0 && c < PEOPLE * CHANNELS ? people[c / CHANNELS | 0].talk : people[0].talk; }
  function at(c) { return c >= 0 && c < PEOPLE * CHANNELS ? c % CHANNELS : -1; }
  W.own = function (f) { var i, t; own = null; for (i = 0; i < PEOPLE; i++) { t = people[i].talk; if (!f) { if (t.name(CHANNELS - 1) === OWN) t.close(CHANNELS - 1); } else if (t.name(CHANNELS - 1) !== OWN) { t.close(CHANNELS - 1); t.open(OWN, CHANNELS - 1); } } own = f; };      // f(channel, or -1), null closes them; its number is person * CHANNELS + CHANNELS - 1
  function ours(c) { return own !== null && at(c) === CHANNELS - 1; }
  W.open = function (name, who) { var r; who = who || 0; if (!people[who] || name === OWN) return -2; r = people[who].talk.open(name); return r < 0 ? r : who * CHANNELS + r; };
  W.reopen = function (c, name) { return ours(c) || name === OWN ? -2 : of(c).open(name, at(c)); };      // with the number it had before (host/freeze.js)
  W.close = function (c) { if (!ours(c)) of(c).close(at(c)); };
  W.closeAll = function () { W.quiet(); for (var c = 0; c < PEOPLE * CHANNELS; c++) W.close(c); };
  W.name = function (c) { return ours(c) ? '' : of(c).name(at(c)); };
  W.pages = ours;                                         // is it the page's own? The machine asks this before it uses the four below, which the page uses, too
  W.peer = function (c) { return of(c).peer(at(c)); };
  W.send = function (c, b) { return of(c).send(at(c), b); };
  W.next = function (c) { return of(c).next(at(c)); };
  W.recv = function (c) { return of(c).recv(at(c)); };
  return W;
}
module.exports = { VOICES: VOICES, SCREENS: SCREENS, SCREEN: SCREEN, CAN: CAN, create: create, pack: pack, unpack: unpack, describe: describe, candidate: candidate, find: find, numberOf: numberOf, IS: IS, WHY: WHY, TOOK: TOOK, ASK: ASK, MESSAGE: MESSAGE, WINDOW: WINDOW, CHANNELS: CHANNELS, FRAMES: FRAMES, PEOPLE: PEOPLE, VERSION: VERSION };
