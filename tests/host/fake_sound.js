'use strict';
// A stand-in for what a browser has for sound, for the tests of host/voice.js: a microphone that is asked for, elements that play, a mixer. Nothing
// is computed but who can be heard: each source has a name, and hears() follows it through tracks, elements and mixers and gives { name: how loud }.
//   var room = new Room(air, 'mira', 'chrome');  wire = W.create(air.cfg('chrome', { voice: room.cfg() }));
//   room.press()  somebody pressed something in the page;  room.answer: 'yes', 'no', 'none', 'busy', 'never', or a number of ms to think about it;
//   room.says = 0.3  speaks that loud into the microphone;  room.hears()  what comes out of the loudspeaker;  room.open()  microphones that are open
function Room(air, name, style) { this.air = air; this.name = name; this.style = style; this.answer = 'yes'; this.says = 0; this.asked = 0; this.tracks = []; this.elements = []; this.mixers = []; this.pressedAt = -1e9; this.gesture = false; this.strict = style === 'safari'; Room.all[name] = this; }      // strict: an iPhone
Room.all = {};
var P = Room.prototype;
function add(to, from, k) { for (var n in from) if (from[n] * k > 0) to[n] = (to[n] || 0) + from[n] * k; return to; }
P.press = function () { this.pressedAt = this.air.time; this.gesture = true; var self = this; this.air.at(function () { self.gesture = false; }, 1); this.touched = true; if (this.voice) this.voice.unlock(); };
P.open = function () { return this.tracks.filter(function (t) { return t.readyState === 'live'; }).length; };
P.may = function () { return this.strict ? this.gesture || this.open() > 0 : !!this.touched; };
P.hears = function () { var out = {}; this.elements.forEach(function (e) { add(out, e.hears(), 1); }); this.mixers.forEach(function (m) { if (m.state === 'running') add(out, m.destination.hears(), 1); }); return out; };
P.microphone = function () {
  var room = this, t = { kind: 'audio', enabled: true, muted: false, readyState: 'live', onended: null, onmute: null, stop: function () { t.readyState = 'ended'; }, hears: function () { var o = {}; if (t.enabled && !t.muted && t.readyState === 'live') o[room.name] = 1; return o; } };
  if (this.style === 'safari') this.tracks.forEach(function (x) { if (x.readyState === 'live') { x.muted = true; if (x.onmute) x.onmute(); } });      // only one at a time there
  this.tracks.push(t); return t;
};
function Stream(l) { this.l = l || []; } Stream.prototype.getAudioTracks = Stream.prototype.getTracks = function () { return this.l.slice(); };
P.media = function () {
  var room = this; return { getUserMedia: function (o) {
    room.asked++; if (!o.audio || o.audio.echoCancellation !== true || o.video) throw new TypeError('asked for something else');
    return new Promise(function (yes, no) {
      var a = room.answer; function refuse(n) { var e = new Error(n); e.name = n; no(e); } if (a === 'never') return;
      room.air.at(function () { if (a === 'no') refuse('NotAllowedError'); else if (a === 'none') refuse('NotFoundError'); else if (a === 'busy') refuse('NotReadableError'); else yes(new Stream([room.microphone()])); }, typeof a === 'number' ? a : 60);
    });
  } };
};
P.element = function () {
  var room = this, vol = 1, quiet = false, el = { srcObject: null, playing: false, autoplay: false, setAttribute: function () { }, pause: function () { el.playing = false; }, plays: function (t) { return el.playing && el.srcObject && el.srcObject.l.indexOf(t) >= 0; },
    play: function () { var e; if (room.may()) el.blessed = true; if (!quiet && !room.may() && !(room.strict && el.blessed)) { el.playing = false; e = new Error('not without a tap'); e.name = 'NotAllowedError'; return Promise.reject(e); } el.playing = true; return Promise.resolve(); },
    hears: function () { var o = {}; if (el.playing && el.srcObject && !quiet) el.srcObject.l.forEach(function (t) { add(o, t.hears(), vol); }); return o; } };
  Object.defineProperty(el, 'volume', { get: function () { return vol; }, set: function (v) { if (!(v >= 0 && v <= 1)) throw new Error('IndexSizeError'); if (!room.strict) vol = v; } });
  Object.defineProperty(el, 'muted', { get: function () { return quiet; }, set: function (v) { if (quiet && !v && !room.may() && !el.blessed) el.playing = false; quiet = v; } });
  this.elements.push(el); return el;
};
P.mixer = function () {
  var room = this, m = { state: room.may() ? 'running' : 'suspended', resume: function () { if (room.may() && m.state !== 'closed') { m.state = 'running'; if (m.onstatechange) m.onstatechange(); } return Promise.resolve(); }, close: function () { if (m.state === 'closed') return Promise.reject(new Error('InvalidStateError')); m.state = 'closed'; return Promise.resolve(); } };
  function node(own) { var n = { from: [], connect: function (x) { x.from.push(n); return x; }, disconnect: function () { n.off = true; }, all: function () { var o = {}; n.from.forEach(function (f) { if (!f.off) add(o, f.hears(), 1); }); return o; } }; n.hears = own || n.all; return n; }
  m.destination = node();
  m.createGain = function () { var n = node(function () { return add({}, n.all(), n.gain.value); }); n.gain = { value: 1 }; return n; };
  m.createMediaStreamSource = function (s) { var t = s.getAudioTracks()[0]; if (!t) throw new Error('InvalidStateError'); return node(function () { if (t.remote && room.style === 'chrome' && !room.elements.some(function (e) { return e.plays(t); })) return {}; return m.state === 'running' ? t.hears() : {}; }); };
  m.createMediaStreamDestination = function () { var n = node(), t = { kind: 'audio', enabled: true, muted: false, readyState: 'live', mixed: true, stop: function () { t.readyState = 'ended'; }, hears: function () { return m.state === 'running' && t.enabled ? n.hears() : {}; } }; n.stream = new Stream([t]); return n; };
  m.createAnalyser = function () { var n = node(); n.fftSize = 2048; n.getByteTimeDomainData = function (d) { var l = n.hears(), v = 0, k, i; for (k in l) v += l[k] * Room.all[k].says; for (i = 0; i < d.length; i++) d[i] = 128 + Math.round(127 * Math.min(1, v) * Math.sin(i / 7) + (i & 1)); }; return n; };
  this.mixers.push(m); return m;
};
P.cfg = function () {
  var room = this, air = this.air; return { media: room.media(), Sound: function () { return room.element(); }, Stream: Stream, Context: function () { return room.mixer(); }, pressed: function () { return air.time - room.pressedAt; }, now: function () { return air.time; }, timer: function (f, ms) { return air.at(f, ms); }, stop: function (id) { air.stop(id); }, log: function (l) { room.log = (room.log || []).concat(l); } };
};
module.exports = { Room: Room, Stream: Stream };
