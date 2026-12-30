'use strict';
// A stand-in for the browser's WebRTC with a clock of its own, for the tests of host/wire.js: as much of it as the wire uses. It
// writes session descriptions the way Chrome, Firefox and Safari do, reads those it is given strictly, and joins two of them
// when name, password and fingerprint fit and there is a way from one to the other.
// It can also carry sound (fake_sound.js has the rest of that): addTransceiver, offers and answers over a connection that stands, with what the
// three browsers insist on then: the parts in the same order, the same keys, passwords and roles as before, one step after the other.
//   var air = new Air({ latency: 30 }), wire = require('../../host/wire.js').create(air.cfg('chrome'));   await air.pass(2000);
var link = require('../../host/link.js');
function Air(o) { this.o = Object.assign({ latency: 30, joined: true, outside: true }, o); this.time = 1000; this.jobs = []; this.id = 0; this.peers = []; this.asked = []; this.seed = 77; }
Air.prototype.rnd = function (n) { this.seed = Math.imul(this.seed, 1103515245) + 12345 | 0; return (this.seed >>> 8) % n; };
Air.prototype.at = function (f, ms) { var j = { t: this.time + Math.max(0, ms), id: ++this.id, f: f }, i = this.jobs.length; while (i && this.jobs[i - 1].t > j.t) i--; this.jobs.splice(i, 0, j); return j.id; };
Air.prototype.stop = function (id) { this.jobs = this.jobs.filter(function (j) { return j.id !== id; }); };
// Lets time pass; promises get their turn in between.
Air.prototype.pass = async function (ms) { var end = this.time + ms, j, k; for (;;) { for (k = 0; k < 8; k++) await null; if (!this.jobs.length || this.jobs[0].t > end) break; j = this.jobs.shift(); this.time = Math.max(this.time, j.t); j.f(); } this.time = end; };
Air.prototype.passNow = function (ms) { var end = this.time + ms, j; while (this.jobs.length && this.jobs[0].t <= end) { j = this.jobs.shift(); this.time = Math.max(this.time, j.t); j.f(); } this.time = end; }; // without promises
Air.prototype.cfg = function (style, more) { var air = this; return Object.assign({ RTC: function (c) { return new RTC(air, style, c); }, base: link.HOME, now: function () { return air.time; }, timer: function (f, ms) { return air.at(f, ms); }, stop: function (id) { air.stop(id); } }, more || {}); };

var DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', HEX = '0123456789abcdef';
function RTC(air, style, cfg) {
  var self = this; this.air = air; this.style = style; this.iceGatheringState = 'new'; this.iceConnectionState = 'new'; this.connectionState = 'new'; this.localDescription = null; this.remote = null; this.dc = null; this.closed = false; this.lines = []; this.added = 0; this.started = 0; this.trs = []; this.signalingState = 'stable'; this.role = ''; this.rounds = 0;
  function some(set, n) { var s = ''; while (n--) s += set.charAt(air.rnd(set.length)); return s; }
  this.ice = style === 'firefox' ? [some(HEX, 8), some(HEX, 32)] : [some(DIGITS, 4), some(DIGITS, 24)];
  this.print = []; for (var i = 0; i < 32; i++) this.print.push((some(HEX, 2)).toUpperCase()); this.print = this.print.join(':');
  this.wide = !!(cfg && cfg.iceServers && cfg.iceServers.length); if (this.wide) air.asked.push(cfg.iceServers);
  function uuid() { return [8, 4, 4, 4, 12].map(function (n) { return some(HEX, n); }).join('-') + '.local'; }
  var port = 40000 + air.rnd(20000), host = uuid();
  this.ways = style === 'chrome' ? ['candidate:' + air.rnd(1e9) + ' 1 udp 2113937151 ' + host + ' ' + port + ' typ host generation 0 network-cost 999', 'candidate:' + air.rnd(1e9) + ' 1 udp 2113939711 ' + uuid() + ' ' + (port + 1) + ' typ host generation 0 network-cost 999']
    : style === 'firefox' ? ['candidate:0 1 UDP 2122252543 ' + host + ' ' + port + ' typ host', 'candidate:2 1 TCP 2105524479 ' + host + ' 9 typ host tcptype active', 'candidate:0 2 UDP 2122252542 ' + host + ' ' + (port + 1) + ' typ host']
    : ['candidate:' + air.rnd(1e9) + ' 1 udp 2113937151 ' + host + ' ' + port + ' typ host generation 0 ufrag ' + this.ice[0] + ' network-cost 999'];
  if (style === 'open') this.ways = ['candidate:1 1 udp 2122260223 192.168.1.23 ' + port + ' typ host generation 0 network-id 1', 'candidate:2 1 udp 2122197247 2001:db8::1:7f 50001 typ host generation 0 network-id 2', 'candidate:3 1 tcp 1518280447 192.168.1.23 9 typ host tcptype active generation 0'];
  if (this.wide && air.o.outside) this.ways.push(style === 'firefox' ? 'candidate:1 1 UDP 1686052863 203.0.113.' + (1 + air.rnd(250)) + ' ' + port + ' typ srflx raddr 0.0.0.0 rport 0' : 'candidate:842163049 1 udp 1677729535 203.0.113.' + (1 + air.rnd(250)) + ' ' + port + ' typ srflx raddr 0.0.0.0 rport 0 generation 0 network-cost 999');
  air.peers.push(this);
}
var R = RTC.prototype;
R.createDataChannel = function (label, o) { if (!o.negotiated || o.id !== 0 || !o.ordered) throw new Error('expected a negotiated channel'); return this.dc = new Channel(this); };
R.sdp = function (type) {
  var role = type === 'offer' ? 'actpass' : this.role || 'active', t = this.trs.filter(function (x) { return x.mid !== null; })[0], more = t ? this.audio(t, role) : [], c = this.lines.map(function (l) { return 'a=' + l; }), l;
  if (this.style === 'firefox') l = ['v=0', 'o=mozilla...THIS_IS_SDPARTA-99.0 4857893215468 0 IN IP4 0.0.0.0', 's=-', 't=0 0', 'a=fingerprint:sha-256 ' + this.print, 'a=group:BUNDLE 0' + (t ? ' ' + t.mid : ''), 'a=ice-options:trickle', 'a=msid-semantic:WMS *', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'].concat(c, ['a=sendrecv', 'a=ice-pwd:' + this.ice[1], 'a=ice-ufrag:' + this.ice[0], 'a=mid:0', 'a=setup:' + role, 'a=sctp-port:5000', 'a=max-message-size:1073741823']);
  else l = ['v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0' + (t ? ' ' + t.mid : ''), 'a=extmap-allow-mixed', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'].concat(c, ['a=ice-ufrag:' + this.ice[0], 'a=ice-pwd:' + this.ice[1], 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + this.print, 'a=setup:' + role, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144']);
  return l.concat(more).join('\r\n') + '\r\n';
};
R.audio = function (t, role) { // the part for sound, as each of them writes it
  var way = ['a=ice-ufrag:' + this.ice[0], 'a=ice-pwd:' + this.ice[1], 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + this.print, 'a=setup:' + role];
  if (t.refused) return ['m=audio 0 UDP/TLS/RTP/SAVPF ' + t.pt, 'c=IN IP4 0.0.0.0', 'a=mid:' + t.mid, 'a=inactive'];
  if (this.style === 'firefox') return ['m=audio 9 UDP/TLS/RTP/SAVPF ' + t.pt + (t.asked ? '' : ' 9 0 8 101'), 'c=IN IP4 0.0.0.0', 'a=' + t.direction, 'a=extmap:1 urn:ietf:params:rtp-hdrext:ssrc-audio-level', 'a=extmap:3 urn:ietf:params:rtp-hdrext:sdes:mid', 'a=fmtp:' + t.pt + ' maxplaybackrate=48000;stereo=1;useinbandfec=1', 'a=ice-pwd:' + this.ice[1], 'a=ice-ufrag:' + this.ice[0], 'a=mid:' + t.mid, 'a=msid:- {6e1c0b0c-9f7f-4f5e-b1a6-0d6f8d1f0a11}', 'a=rtcp-mux', 'a=rtpmap:' + t.pt + ' opus/48000/2', 'a=setup:' + role, 'a=ssrc:' + t.ssrc + ' cname:{0f2f5a4e-7a34-4d3b-9c39-3c2d1b0a9f8e}'];
  return ['m=audio 9 UDP/TLS/RTP/SAVPF ' + t.pt + (t.asked ? '' : ' 63 9 0 8 13 110 126'), 'c=IN IP4 0.0.0.0', 'a=rtcp:9 IN IP4 0.0.0.0'].concat(way, ['a=mid:' + t.mid, 'a=extmap:1 urn:ietf:params:rtp-hdrext:ssrc-audio-level', 'a=extmap:4 urn:ietf:params:rtp-hdrext:sdes:mid', 'a=' + t.direction, 'a=msid:- 5f3b8c1e-2f0a-4c39-8d53-6a4f5d0c7b21', 'a=rtcp-mux', 'a=rtpmap:' + t.pt + ' opus/48000/2', 'a=rtcp-fb:' + t.pt + ' transport-cc', 'a=fmtp:' + t.pt + ' minptime=10;useinbandfec=1', 'a=ssrc:' + t.ssrc + ' cname:Q0nLkP1yqXvN3ZtB', 'a=ssrc:' + t.ssrc + ' msid:- 5f3b8c1e-2f0a-4c39-8d53-6a4f5d0c7b21']);
};
// One line for sound. What comes out of receiver.track is what the other side's sender has on it.
function Transceiver(pc, direction) {
  var t = this; this.pc = pc; this.direction = direction; this.currentDirection = null; this.mid = null; this.pt = pc.style === 'firefox' ? 109 : 111; this.ssrc = 1 + pc.air.rnd(1e9); this.asked = false; this.refused = false;
  this.sender = { track: null, changes: 0, replaceTrack: function (x) { if (x && x.kind !== 'audio') return Promise.reject(new TypeError('kind')); if (pc.closed) return Promise.reject(new Error('InvalidStateError')); t.sender.track = x; t.sender.changes++; return Promise.resolve(); } };
  this.receiver = { track: { kind: 'audio', enabled: true, muted: false, readyState: 'live', remote: true, stop: function () { this.readyState = 'ended'; }, onended: null, hears: function () {
    var m = pc.mate, o = m && !m.closed && !pc.closed && !pc.dead && m.trs[0]; if (!this.enabled || this.readyState !== 'live' || !o || !/send/.test(o.currentDirection || '') || !/recv/.test(t.currentDirection || '') || !o.sender.track) return {};
    return o.sender.track.hears();
  } } };
}
R.addTransceiver = function (kind, o) { if (kind !== 'audio' || this.closed) throw new TypeError('kind'); var t = new Transceiver(this, o && o.direction || 'sendrecv'); this.trs.push(t); return t; };
R.getTransceivers = function () { return this.trs.slice(); };
R.later = function (v, bad) { var self = this; return new Promise(function (yes, no) { self.air.at(function () { if (self.closed) return; if (bad) no(new Error(bad)); else yes(v); }, 3); }); };
R.createOffer = function () { this.trs.forEach(function (t, i) { if (t.mid === null) t.mid = String(i + 1); }); return this.later({ type: 'offer' }, this.signalingState === 'stable' ? '' : 'InvalidStateError'); };
R.createAnswer = function () { return this.later({ type: 'answer' }, this.signalingState === 'have-remote-offer' ? '' : 'InvalidStateError'); };
R.setLocalDescription = function (d) {
  var self = this, type = d.type;
  if (type === 'offer' ? this.signalingState !== 'stable' : this.signalingState !== 'have-remote-offer') return this.later(null, 'InvalidStateError: ' + type + ' while ' + this.signalingState);
  this.signalingState = type === 'offer' ? 'have-local-offer' : 'stable'; this.rounds++; if (type === 'answer') { this.role = this.role || 'active'; this.trs.forEach(function (t) { t.currentDirection = t.refused ? 'stopped' : t.direction; }); }
  Object.defineProperty(this, 'localDescription', { configurable: true, value: { type: type, get sdp() { return self.sdp(type); } } });
  if (this.rounds > 1) return this.later();              // the ways are known already
  this.iceGatheringState = 'gathering';
  this.ways.forEach(function (w, i) { self.air.at(function () { if (self.closed) return; self.lines.push(w); if (self.onicecandidate) self.onicecandidate({ candidate: { candidate: w } }); }, 20 + i * 40 + (/srflx/.test(w) ? 150 : 0)); });
  if (!self.air.o.endless) this.air.at(function () { if (self.closed) return; self.iceGatheringState = 'complete'; if (self.onicegatheringstatechange) self.onicegatheringstatechange(); if (self.onicecandidate) self.onicecandidate({ candidate: null }); }, 500);
  return this.later();
};
function strict(sdp) { // what every browser insists on; gives what matters
  var l = sdp.split('\r\n'), o = { ways: [], parts: [], audio: null }, at = null, i, m; if (l.pop() !== '') throw new Error('SDP does not end with a line end');
  if (l[0] !== 'v=0' || !/^o=\S+ \d+ \d+ IN IP4 \S+$/.test(l[1]) || !/^s=/.test(l[2]) || !/^t=0 0$/.test(l[3])) throw new Error('SDP head: ' + l.slice(0, 4));
  for (i = 4; i < l.length; i++) {
    if (!/^[acm]=\S/.test(l[i])) throw new Error('SDP line: ' + l[i]);
    if (/^m=/.test(l[i])) { o.parts.push(at = { m: l[i] }); if (/^m=audio/.test(l[i])) { o.audio = at; if (!(m = /^m=audio 9 UDP\/TLS\/RTP\/SAVPF (\d+)$/.exec(l[i]))) throw new Error('sound: ' + l[i]); at.pt = +m[1]; } else if (o.parts.length > 1) throw new Error('order of parts'); continue; }
    if (o.audio) { if ((m = /^a=(ice-ufrag|ice-pwd|setup|mid|fingerprint|ssrc|rtpmap|fmtp|msid):(.+)$/.exec(l[i]))) at[m[1]] = m[2]; else if (/^a=(sendrecv|recvonly|sendonly|inactive|rtcp-mux)$/.test(l[i])) at[l[i].slice(2)] = true; else if (!/^(c=IN IP4 0\.0\.0\.0|a=rtcp:9 IN IP4 0\.0\.0\.0|a=ice-options:trickle)$/.test(l[i])) throw new Error('sound: ' + l[i]); continue; }
    if ((m = /^a=(ice-ufrag|ice-pwd|setup|mid|group|sctp-port|fingerprint):(.+)$/.exec(l[i]))) o[m[1]] = m[2];
    if (/^a=candidate/.test(l[i])) { if (!/^a=candidate:\d+ 1 udp \d+ \S+ \d+ typ (host|srflx raddr 0\.0\.0\.0 rport 0)$/.test(l[i]) || +l[i].split(' ')[3] > 2147483647) throw new Error('candidate: ' + l[i]); o.ways.push(l[i].split(' ').slice(4, 6).join(' ')); }
  }
  if (!/^sha-256 ([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(o.fingerprint) || o.group !== 'BUNDLE ' + o.mid + (o.audio ? ' ' + o.audio.mid : '') || o['sctp-port'] !== '5000' || !l.some(function (x) { return x === 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel'; })) throw new Error('SDP incomplete');
  if (o.audio) {
    ['ice-ufrag', 'ice-pwd', 'setup', 'fingerprint'].forEach(function (k) { if (o.audio[k] !== o[k]) throw new Error('sound: other ' + k); });
    if (!o.audio.mid || o.audio.mid === o.mid || !o.audio['rtcp-mux'] || o.audio.rtpmap !== o.audio.pt + ' opus/48000/2' || (o.audio.fmtp || '').indexOf(o.audio.pt + ' ') !== 0 || o.audio.ssrc && !/^[1-9]\d* cname:\S+$/.test(o.audio.ssrc)) throw new Error('sound incomplete');
  }
  return o;
}
R.setRemoteDescription = function (d) {
  var o, self = this; try { o = strict(d.sdp); } catch (e) { return this.later(null, e.message); }
  if (d.type === 'answer' && (!/^(active|passive)$/.test(o.setup) || !this.localDescription)) return this.later(null, 'answer: ' + o.setup);
  if (d.type === 'offer' && o.setup !== 'actpass') return this.later(null, 'offer: ' + o.setup);
  if (d.type === 'offer' ? this.signalingState !== 'stable' : this.signalingState !== 'have-local-offer') return this.later(null, 'InvalidStateError: remote ' + d.type + ' while ' + this.signalingState);
  if (this.remote) { // once more: the connection must stay what it is
    if (['ice-ufrag', 'ice-pwd', 'fingerprint', 'mid'].some(function (k) { return self.remote[k] !== o[k]; }) || d.type === 'answer' && this.remote.setup !== o.setup && this.remote.setup !== 'actpass') return this.later(null, 'another connection');
    if (!o.audio) return this.later(null, 'the part for sound is gone');
  } else if (o.audio) return this.later(null, 'sound at the beginning was not expected');
  if (o.audio && d.type === 'offer') { if (!this.trs.length) { var t = new Transceiver(this, 'recvonly'); t.mid = o.audio.mid; t.asked = true; t.pt = o.audio.pt; t.refused = !!this.air.o.deaf; this.trs.push(t); this.air.at(function () { if (self.ontrack) self.ontrack({ track: t.receiver.track, streams: [], transceiver: t }); }, 3); } }
  else if (o.audio) { if (!this.trs[0] || this.trs[0].mid !== o.audio.mid || this.trs[0].pt !== o.audio.pt) return this.later(null, 'an answer to something else'); this.trs[0].currentDirection = this.trs[0].direction; }
  this.signalingState = d.type === 'offer' ? 'have-remote-offer' : 'stable';
  if (this.remote) { this.remote = o; return this.later(); }
  this.remote = o; this.started = this.air.time; this.be('checking'); this.air.at(function () { self.look(); }, 10); this.air.at(function () { self.tire(); }, 1000);
  return this.later();
};
R.addIceCandidate = function (c) { this.added++; if (!/^candidate:\d+ 1 udp \d+ \S+ \d+ typ /.test(c.candidate)) return Promise.reject(new Error('bad candidate')); this.fed = this.air.time; return Promise.resolve(); };
// Firefox gives up for good some seconds after there is nothing left to try; Chrome comes back when it hears something.
R.tire = function () { var self = this; if (this.closed || this.up) return; var t = this.air.time - Math.max(this.started, this.fed || 0); if (t > 13000 && !(this.air.o.stubborn && this.style === 'firefox')) this.be('failed'); if (this.air.o.stubborn && this.style === 'firefox' && this.air.time - this.started > 13000) { this.gone = true; this.be('failed'); } this.air.at(function () { self.tire(); }, 1000); };
R.be = function (s) { if (this.iceConnectionState === s) return; this.iceConnectionState = s; this.connectionState = s === 'checking' ? 'connecting' : s === 'completed' ? 'connected' : s; if (this.oniceconnectionstatechange) this.oniceconnectionstatechange(); if (this.onconnectionstatechange) this.onconnectionstatechange(); };
R.look = function () { // is the other one there, and does each know the other?
  var self = this, r = this.remote, o; if (this.closed || this.up) return;
  function knows(a, b) { return a.remote && a.remote['ice-ufrag'] === b.ice[0] && a.remote['ice-pwd'] === b.ice[1] && a.remote.fingerprint === 'sha-256 ' + b.print; }
  o = this.air.peers.filter(function (p) { return p !== self && !p.closed && !p.gone && !p.up && knows(self, p) && knows(p, self); })[0];
  if (!o || !this.air.o.joined) return;
  this.up = o.up = true; this.mate = o; o.mate = this;
  [this, o].forEach(function (p) { self.air.at(function () { if (p.closed) return; p.be('connected'); p.air.at(function () { if (!p.closed && p.dc) { p.dc.readyState = 'open'; if (p.dc.onopen) p.dc.onopen({}); } }, self.air.o.latency); }, self.air.o.latency * 2); });
};
R.close = function () { var m = this.mate, self = this; this.closed = true; this.trs.forEach(function (t) { t.receiver.track.readyState = 'ended'; }); if (this.dc) this.dc.readyState = 'closed'; if (m && !m.closed) this.air.at(function () { if (m.closed || !m.dc) return; m.dc.readyState = 'closed'; if (m.dc.onclose) m.dc.onclose({}); }, this.air.o.latency); };
R.cut = function () { var self = this; [this, this.mate].forEach(function (p) { p.dead = true; self.air.at(function () { if (!p.closed) p.be('disconnected'); }, 5000); }); }; // the way is gone, nobody says so
R.mend = function () { [this, this.mate].forEach(function (p) { p.dead = false; var h = p.dc.held; p.dc.held = []; p.be('connected'); h.forEach(function (d) { p.dc.send(d); }); }); };
function Channel(pc) { this.pc = pc; this.readyState = 'connecting'; this.bufferedAmount = 0; this.sent = 0; this.bytes = 0; this.held = []; }
Channel.prototype.send = function (d) {
  var c = this, m; if (this.readyState !== 'open') throw new Error('InvalidStateError'); this.sent++; this.bytes += d.byteLength || 0;
  if (this.pc.dead) { this.held.push(d); return; }
  m = this.pc.mate; d = typeof d === 'string' ? d : d.slice(0);
  var self = this, air = this.pc.air, speed = air.o.speed, n = d.byteLength || 0, out = air.time;
  if (speed) { out = this.free = Math.max(this.free || 0, air.time) + n / speed; this.bufferedAmount += n; air.at(function () { self.bufferedAmount -= n; }, out - air.time); }      // speed: bytes in a ms; what comes faster waits here
  this.due = Math.max(this.due || 0, out + air.o.latency + (air.o.shaky ? air.rnd(air.o.shaky) : 0));      // nothing overtakes what was sent before, even when the way gets faster
  this.pc.air.at(function () { if (m.closed) return; if (m.dc.readyState !== 'open') { m.dc.readyState = 'open'; if (m.dc.onopen) m.dc.onopen({}); } if (m.dc.onmessage) m.dc.onmessage({ data: d }); }, this.due - this.pc.air.time);
};
Channel.prototype.close = function () { this.readyState = 'closed'; };
module.exports = { Air: Air, strict: strict };
