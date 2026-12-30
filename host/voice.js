'use strict';
// Talking to the other Lanterns (host/wire.js), with the browser's own sound tracks over the connection that stands already.
// Who sits here says so with a press, and only then the browser is asked for the microphone. Nothing that comes over the wire
// leads to it: packets change what is shown and what is heard, never what is sent.
//   In the middle: hears each guest over the line to them, and sends each guest the others and itself, mixed, without the guest's own voice.
//   A guest: has one line, to the middle, with the finished mixture on it.
// Packets (wire.js, kind VOICE), then what:
//   1 OFFER, 2 ANSWER: number of the sound format, number of the stream (4). The rest of what browsers want to read is written anew (describe).
//   3 NO: this browser didn't manage it.   4 STATE, from a guest: bits.   5 ALL, from the middle: its own bits, then number and bits of each other guest.
//   6 VOLUME, from a guest: whose (0 the middle), 0 to 100.
// What somebody says about themselves is made true here: who isn't IN, or says that the microphone is closed, isn't played, whatever comes.
var IN = 1, MIC = 2, SPEAKS = 4, HUSHED = 8, OLD = 16, WAITS = 32, BROKEN = 64, ASKS = 128, TAP = 256, HELPED = 512;      // VoiceIs in lib/sys_types.tlw: takes part; can be heard; is speaking; the system holds the microphone back (a phone call); a Lantern that can't; the line is being made; it didn't work. Oneself: the browser asks; it wants a tap before it plays sound
var WHY = { NONE: 0, NOTHING: 1, NO: 2, BUSY: 3, GONE: 4, PRESS: 5, OLD: 6 };      // VoiceWhy: why there is no microphone. This page may not have one, or there is none; not allowed; another program has it; unplugged; nobody pressed anything here; nobody there can
var OFFER = 1, ANSWER = 2, NO = 3, STATE = 4, ALL = 5, VOLUME = 6;
var FRESH = 5000;                                      // ms: how old the press may be that the browser is asked for

// cfg: { media: navigator.mediaDevices or null, Sound: () → an audio element, Stream: MediaStream, Context: AudioContext or null, pressed(): ms since somebody here pressed something, now, timer, stop, log }
// net: { many, guest(), able(i): person i's Lantern can do this, there(i), number(i), by(number) → i or -1, apart(i, k): these two guests don't want to hear each other,
//   send(i, bytes), broken(i), open(i): makes the track on the line to i, helped(): somebody else has the mouse, free(): ms since that is over, news() }
function create(cfg, net) {
  var V = {}, me = { on: false, mic: null, stream: null, muted: false, asks: false, turn: 0, why: 0, level: 0, floor: 0.01, spoke: -9999, speaks: false, tap: false }, others = [], ctx = null, ear = null, micIn = null, timer = null, said = '', due = null, lastAll = -9999, i;
  function person() { return { bits: 0, volume: 100, tr: null, el: null, waits: false, failed: false, vols: {}, src: null, dest: null, gains: {}, out: undefined, loud: null, given: '' }; }      // vols: how loud a guest wants to hear the others, by their numbers; out: the track that goes there
  for (i = 0; i < net.many; i++) others.push(person());
  function log(t) { if (cfg.log) cfg.log('voice: ' + t); }
  function bits() { return me.on ? IN | (me.mic && !me.muted && me.mic.readyState !== 'ended' ? (me.mic.muted ? HUSHED : MIC | (me.speaks ? SPEAKS : 0)) : 0) : 0; }
  function quietly(f) { try { var p = f(); if (p && p.then) p.then(null, function () { }); } catch (e) { } }

  // ---- hearing ----
  function deaf(p) { if (!p.el) return; quietly(function () { p.el.pause(); }); try { p.el.srcObject = null; } catch (e) { } p.el = null; }
  function play(el) {
    var r; try { r = el.play(); } catch (e) { tapped(e); return; }
    if (r && r.then) r.then(function () { if (me.tap && me.on) { me.tap = false; net.news(); } }, tapped);
    function tapped(e) { if (e && e.name === 'NotAllowedError' && me.on && !me.tap) { me.tap = true; net.news(); } }      // an iPhone wants a tap first
  }
  // Who is played, and how loud. Chrome gives a mixer nothing of a track that no element plays, so the middle has one for each guest, silent if need be.
  // What must not be heard is switched off at the track: an element that falls silent and speaks again without a tap would be stopped by an iPhone.
  function hear() {
    var i, k, p, any = false;
    if (net.guest()) for (k = 0; k < net.many; k++) if (others[k].bits & MIC) any = true;
    for (i = 0; i < net.many; i++) {
      p = others[i]; if (!p.tr || !(net.guest() ? me.on : p.bits & IN && (me.on || p.src))) { if (p.el && (p.el.srcObject || !me.on)) deaf(p); if (p.loud) p.loud.gain.value = 0; continue; }
      p.tr.receiver.track.enabled = net.guest() ? any : (p.bits & MIC) !== 0;
      if (!p.el) p.el = element(); level(p); if (!p.el.srcObject) { p.el.srcObject = new cfg.Stream([p.tr.receiver.track]); play(p.el); }
    }
  }
  function element() { var e = cfg.Sound(); e.autoplay = true; try { e.setAttribute('playsinline', ''); } catch (x) { } return e; }
  function level(p) { // a guest's own element always plays all of it: the middle has mixed it as wanted. An iPhone doesn't let a page set the volume of an element: there the mixer does it
    var v = net.guest() ? 1 : p.volume / 100, byHand = false, was = p.el.muted, quiet;
    if (v > 0) { p.el.volume = v; byHand = v < 1 && Math.abs(p.el.volume - v) > 0.02 && !!context(); }
    if (byHand && !p.loud) { sources(); if (p.src) { p.loud = ctx.createGain(); p.src.connect(p.loud); p.loud.connect(ctx.destination); } }
    if (p.loud) p.loud.gain.value = byHand && me.on ? v : 0;
    quiet = !me.on || v === 0 || byHand && !!p.loud; p.el.muted = quiet; if (was && !quiet && p.el.srcObject) play(p.el);
  }

  // ---- what goes out ----
  function context() {
    if (!ctx && cfg.Context) { try { ctx = new cfg.Context(); ctx.onstatechange = net.news; } catch (e) { ctx = null; } }
    if (ctx && ctx.state !== 'running') quietly(function () { return ctx.resume(); });
    return ctx;
  }
  function loose(n) { if (n) try { n.disconnect(); } catch (e) { } }
  function sources() { // the microphone and the guests, as inputs of the mixer
    var i, p;
    if (me.mic && !micIn && ctx) { try { micIn = ctx.createMediaStreamSource(me.stream); } catch (e) { micIn = null; } }
    for (i = 0; i < net.many; i++) { p = others[i]; if (p.tr && !p.src && ctx) { try { p.src = ctx.createMediaStreamSource(new cfg.Stream([p.tr.receiver.track])); } catch (e) { p.src = null; } } }
  }
  function unmixed(p) { for (var k in p.gains) loose(p.gains[k]); p.gains = {}; loose(p.dest); p.dest = null; }
  function put(p, track) { if (p.out === track) return; p.out = track; if (p.tr) quietly(function () { return p.tr.sender.replaceTrack(track); }); }
  // Each guest gets the microphone itself as long as there is nothing to mix; that is the shortest way.
  function pass() {
    var i, k, p, q, want, n, g, v, mic = me.on && me.mic ? me.mic : null;
    if (net.guest()) { for (i = 0; i < net.many; i++) if (i || !others[0].tr) put(others[i], null); if (others[0].tr) put(others[0], mic); return; }
    for (i = 0; i < net.many; i++) {
      p = others[i]; if (!p.tr || !(p.bits & IN)) { unmixed(p); put(p, null); continue; }
      want = {}; n = 0;
      for (k = 0; k < net.many; k++) { q = others[k]; if (k !== i && q.tr && q.bits & IN && !net.apart(i, k)) { want[net.number(k)] = k; n++; } }
      v = p.vols[0] === undefined ? 100 : p.vols[0];
      if (!n && (v === 100 || !mic)) { unmixed(p); put(p, mic); continue; }
      if (!context()) { put(p, mic); continue; }       // a browser without a mixer: at least one's own voice
      sources(); if (!p.dest) p.dest = ctx.createMediaStreamDestination();
      if (micIn) want[0] = -1;
      for (k in p.gains) if (want[k] === undefined) { loose(p.gains[k]); delete p.gains[k]; }
      for (k in want) {
        q = want[k] < 0 ? null : others[want[k]]; g = p.gains[k];
        if (!g && (q ? q.src : micIn)) { g = p.gains[k] = ctx.createGain(); (q ? q.src : micIn).connect(g); g.connect(p.dest); }
        if (g) g.gain.value = (q ? q.bits & MIC : mic) ? (p.vols[k] === undefined ? 100 : p.vols[k]) / 100 : 0;
      }
      put(p, p.dest.stream.getAudioTracks()[0]);
    }
  }
  function tidy() { // nothing is left open that nobody needs
    var i, any = me.on; for (i = 0; i < net.many; i++) if (others[i].dest) any = true;
    if (any) return;
    for (i = 0; i < net.many; i++) { loose(others[i].src); loose(others[i].loud); others[i].src = others[i].loud = null; }
    loose(micIn); loose(ear); micIn = ear = null; if (ctx) { var c = ctx; ctx = null; quietly(function () { return c.close(); }); }
  }
  // Everything that follows from who takes part. The middle makes a line to each guest who does.
  function settle() {
    var i, p; if (!net.guest()) for (i = 0; i < net.many; i++) { p = others[i]; if (p.bits & IN && !p.tr && !p.waits && !p.failed && net.there(i)) { p.waits = true; net.open(i); } }
    pass(); hear(); tidy(); tell(); net.news();
  }

  // ---- telling the others ----
  function tell() {
    var b = bits(), i, k, l, s, t = cfg.now();
    if (net.guest()) { if (net.there(0) && net.able(0) && (said || b) && said !== 's' + b) { said = 's' + b; net.send(0, [STATE, b]); } return; }
    said = ''; if (due) return;
    if (t - lastAll < 100) { due = cfg.timer(function () { due = null; tell(); }, 100); return; }
    for (i = 0; i < net.many; i++) {
      if (!net.there(i) || !net.able(i)) { others[i].given = ''; continue; }
      l = [ALL, b]; for (k = 0; k < net.many; k++) if (k !== i && net.there(k) && others[k].bits & IN && !net.apart(i, k)) l.push(net.number(k), others[k].bits & (IN | MIC | SPEAKS | HUSHED));
      s = l.join(); if (s !== others[i].given) { if (others[i].given || b || l.length > 2) { net.send(i, l); lastAll = t; } others[i].given = s; }
    }
  }
  // Ten times a second: is somebody speaking into our microphone? Louder than the room has been lately.
  function listen() {
    var d, i, n, sum = 0, was = bits(), old = me.level;
    timer = null; if (!me.mic) return;
    timer = cfg.timer(listen, 100);
    if (context() && !ear) { sources(); if (micIn) { ear = ctx.createAnalyser(); ear.fftSize = 512; micIn.connect(ear); } }
    if (!ear) return;
    d = new Uint8Array(ear.fftSize); ear.getByteTimeDomainData(d); n = d.length;
    for (i = 0; i < n; i++) sum += (d[i] - 128) * (d[i] - 128);
    sum = me.muted ? 0 : Math.sqrt(sum / n) / 128; me.floor = Math.min(0.05, sum < me.floor ? sum : me.floor * 1.01 + 0.00002);
    if (sum > Math.max(0.012, me.floor * 3)) me.spoke = cfg.now();
    me.speaks = cfg.now() - me.spoke < 500; me.level = Math.min(100, Math.round(Math.sqrt(sum) * 160));
    if (was !== bits()) tell();
    if (was !== bits() || Math.abs(old - me.level) > 5) net.news();
  }

  // ---- the microphone ----
  function shut() { // closes it for certain; also when the browser is still asking
    var s = me.stream; me.turn++; me.asks = false; me.mic = me.stream = null; me.muted = false; me.speaks = false; me.level = 0;
    loose(ear); loose(micIn); ear = micIn = null; if (timer) cfg.stop(timer); timer = null;
    if (s) s.getTracks().forEach(function (t) { t.onended = t.onmute = t.onunmute = null; try { t.stop(); } catch (e) { } });
    for (var i = 0; i < net.many; i++) { if (others[i].gains[0]) { loose(others[i].gains[0]); delete others[i].gains[0]; } }
  }
  function may() { return !net.helped() && cfg.pressed() < Math.min(FRESH, net.free()); }      // somebody who sits here pressed something just now, and nobody else has the mouse
  function refused(e) {
    var n = e && e.name || ''; log(n + ' ' + (e && e.message || '')); me.asks = false;
    me.why = n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError' ? WHY.NO : n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError' ? WHY.BUSY : WHY.NOTHING; settle();
  }
  function ask() {
    var turn = ++me.turn, p; me.why = 0; me.asks = true;
    if (!cfg.media || !cfg.media.getUserMedia) { refused(null); return; }
    try { p = cfg.media.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); } catch (e) { refused(e); return; }
    p.then(function (s) {
      var t = s.getAudioTracks()[0];
      if (turn !== me.turn || !me.on || !t) { s.getTracks().forEach(function (x) { x.stop(); }); if (turn === me.turn && me.on) refused(null); return; }      // meanwhile it was left: closed at once
      me.asks = false; me.stream = s; me.mic = t; me.muted = false; me.floor = 0.01;
      t.onended = function () { if (me.mic === t) { shut(); me.why = WHY.GONE; settle(); } };
      t.onmute = t.onunmute = function () { if (me.mic === t) settle(); };
      settle(); listen();
    }, function (e) { if (turn === me.turn) refused(e); });
  }

  // ---- for the machine and the page ----
  V.join = function (mic) { // takes part, with the microphone or only listening. false: not now
    var i, some = false; for (i = 0; i < net.many; i++) if (net.there(i) && net.able(i)) some = true;
    if (!some) { me.why = WHY.OLD; net.news(); return false; }
    if (!may()) { me.why = WHY.PRESS; net.news(); return false; }
    me.on = true; me.tap = false; if (mic) { if (me.mic) V.mute(false); else if (!me.asks) ask(); }
    // An iPhone lets an element play that was told to while somebody pressed something. The line for sound is made only now, so they are told before there is anything to play.
    for (i = 0; i < net.many; i++) if (net.there(i) && net.able(i) && (i === 0 || !net.guest()) && !others[i].el) { others[i].el = element(); quietly(others[i].el.play.bind(others[i].el)); }
    settle(); return true;
  };
  V.mute = function (on) { if (!me.mic) return false; if (!on && me.muted && !may()) return false; me.muted = !!on; me.mic.enabled = !on; if (on) { me.speaks = false; me.level = 0; } settle(); return true; };
  V.leave = function () { if (!me.on) return; me.on = false; me.tap = false; me.why = 0; shut(); settle(); };
  V.volume = function (i, v) { var p = others[i]; if (!p || !(v >= 0 && v <= 100)) return; p.volume = v; if (net.guest() && net.there(0) && net.able(0)) net.send(0, [VOLUME, i ? net.number(i) : 0, v]); hear(); net.news(); };
  V.unlock = function () { // a click or a key in the page: what the browser has kept from us goes now
    if (!me.on && !ctx) return; if (ctx && ctx.state !== 'running') quietly(function () { return ctx.resume(); });
    if (me.tap) for (var i = 0; i < net.many; i++) if (others[i].el) play(others[i].el);
  };
  function stuck() { if (ctx && ctx.state !== 'running') for (var i = 0; i < net.many; i++) if (others[i].dest) return true; return false; }      // the mixer sleeps, and somebody waits for it
  V.me = function () { return [bits() | (me.asks ? ASKS : 0) | (me.tap || stuck() ? TAP : 0) | (net.helped() ? HELPED : 0), me.level, me.muted ? 1 : 0, me.why]; };
  V.who = function (i) { var p = others[i]; if (!p || !net.there(i)) return [0, 0, 100, 0]; return [(p.bits & (IN | MIC | SPEAKS | HUSHED)) | (net.able(i) ? 0 : OLD) | (me.on && !net.guest() && p.bits & IN && !p.tr && !p.failed || net.guest() && me.on && p.bits & IN && !others[0].tr && !others[0].failed ? WAITS : 0) | (others[net.guest() ? 0 : i].failed ? BROKEN : 0), 0, p.volume, 0]; };
  V.open = function () { return me.mic !== null; };
  V.apart = function () { settle(); };

  // ---- from the wire ----
  V.track = function (i, tr) { var p = others[i]; p.waits = false; p.failed = !tr; p.tr = tr; p.out = undefined; if (!tr) log('no line for sound'); settle(); };      // the line to person i carries sound now; null: it can't
  V.up = function (i) { others[i] = person(); said = ''; if (me.on) settle(); else tell(); };
  V.down = function (i) { // that one is gone, perhaps in the middle of a word
    var k, p = others[i], some = false; deaf(p); unmixed(p); loose(p.src); loose(p.loud); others[i] = person();
    for (k = 0; k < net.many; k++) if (k !== i && net.there(k)) some = true;
    if (!some || net.guest() && i === 0) { if (net.guest()) for (k = 0; k < net.many; k++) { deaf(others[k]); others[k] = person(); } V.leave(); }
    settle();
  };
  V.got = function (i, b) { // b[0] is what
    var p = others[i], k, q, j;
    if (b[0] === STATE && !net.guest()) { if (b.length !== 2) { net.broken(i); return; } k = b[1] & (IN | MIC | SPEAKS | HUSHED); if (!(k & IN)) k = 0; if (k !== p.bits) { q = (k ^ p.bits) & ~SPEAKS; p.bits = k; if (q) settle(); else { tell(); net.news(); } } return; }
    if (b[0] === VOLUME && !net.guest()) { if (b.length !== 3 || b[2] > 100) { net.broken(i); return; } if (b[1] === 0 || net.by(b[1]) >= 0) { p.vols[b[1]] = b[2]; pass(); } return; }
    if (b[0] === ALL && net.guest() && i === 0) {
      if (b.length < 2 || b.length % 2 || b.length > net.many * 2) { net.broken(i); return; }
      q = []; for (k = 0; k < net.many; k++) q.push(0); q[0] = b[1];
      for (k = 2; k < b.length; k += 2) { j = net.by(b[k]); if (j > 0) q[j] = b[k + 1]; }
      for (k = 0; k < net.many; k++) others[k].bits = q[k] & IN ? q[k] & (IN | MIC | SPEAKS | HUSHED) : 0;
      hear(); net.news(); return;
    }
    net.broken(i);
  };
  V.IN = IN;
  return V;
}
module.exports = { create: create, OFFER: OFFER, ANSWER: ANSWER, NO: NO, STATE: STATE, ALL: ALL, VOLUME: VOLUME, WHY: WHY, IS: { IN: IN, MIC: MIC, SPEAKS: SPEAKS, HUSHED: HUSHED, OLD: OLD, WAITS: WAITS, BROKEN: BROKEN, ASKS: ASKS, TAP: TAP, HELPED: HELPED } };
