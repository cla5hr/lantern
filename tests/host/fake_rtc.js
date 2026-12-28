'use strict';
// A stand-in for the browser's WebRTC with a clock of its own, for the tests of host/wire.js: as much of it as the wire uses. It
// writes session descriptions the way Chrome, Firefox and Safari do, reads those it is given strictly, and joins two of them
// when name, password and fingerprint fit and there is a way from one to the other.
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
  var self = this; this.air = air; this.style = style; this.iceGatheringState = 'new'; this.iceConnectionState = 'new'; this.connectionState = 'new'; this.localDescription = null; this.remote = null; this.dc = null; this.closed = false; this.lines = []; this.added = 0; this.started = 0;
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
  var role = type === 'offer' ? 'actpass' : 'active', c = this.lines.map(function (l) { return 'a=' + l; }), l;
  if (this.style === 'firefox') l = ['v=0', 'o=mozilla...THIS_IS_SDPARTA-99.0 4857893215468 0 IN IP4 0.0.0.0', 's=-', 't=0 0', 'a=fingerprint:sha-256 ' + this.print, 'a=group:BUNDLE 0', 'a=ice-options:trickle', 'a=msid-semantic:WMS *', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'].concat(c, ['a=sendrecv', 'a=ice-pwd:' + this.ice[1], 'a=ice-ufrag:' + this.ice[0], 'a=mid:0', 'a=setup:' + role, 'a=sctp-port:5000', 'a=max-message-size:1073741823']);
  else l = ['v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'].concat(c, ['a=ice-ufrag:' + this.ice[0], 'a=ice-pwd:' + this.ice[1], 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + this.print, 'a=setup:' + role, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144']);
  return l.join('\r\n') + '\r\n';
};
R.later = function (v, bad) { var self = this; return new Promise(function (yes, no) { self.air.at(function () { if (self.closed) return; if (bad) no(new Error(bad)); else yes(v); }, 3); }); };
R.createOffer = function () { return this.later({ type: 'offer' }); };
R.createAnswer = function () { return this.later({ type: 'answer' }, this.remote ? '' : 'InvalidStateError'); };
R.setLocalDescription = function (d) {
  var self = this, type = d.type;
  Object.defineProperty(this, 'localDescription', { configurable: true, value: { type: type, get sdp() { return self.sdp(type); } } });
  this.iceGatheringState = 'gathering';
  this.ways.forEach(function (w, i) { self.air.at(function () { if (self.closed) return; self.lines.push(w); if (self.onicecandidate) self.onicecandidate({ candidate: { candidate: w } }); }, 20 + i * 40 + (/srflx/.test(w) ? 150 : 0)); });
  if (!self.air.o.endless) this.air.at(function () { if (self.closed) return; self.iceGatheringState = 'complete'; if (self.onicegatheringstatechange) self.onicegatheringstatechange(); if (self.onicecandidate) self.onicecandidate({ candidate: null }); }, 500);
  return this.later();
};
function strict(sdp) { // what every browser insists on; gives what matters
  var l = sdp.split('\r\n'), o = { ways: [] }, i, m; if (l.pop() !== '') throw new Error('SDP does not end with a line end');
  if (l[0] !== 'v=0' || !/^o=\S+ \d+ \d+ IN IP4 \S+$/.test(l[1]) || !/^s=/.test(l[2]) || !/^t=0 0$/.test(l[3])) throw new Error('SDP head: ' + l.slice(0, 4));
  for (i = 4; i < l.length; i++) {
    if (!/^[acm]=\S/.test(l[i])) throw new Error('SDP line: ' + l[i]);
    if ((m = /^a=(ice-ufrag|ice-pwd|setup|mid|group|sctp-port|fingerprint):(.+)$/.exec(l[i]))) o[m[1]] = m[2];
    if (/^a=candidate/.test(l[i])) { if (!/^a=candidate:\d+ 1 udp \d+ \S+ \d+ typ (host|srflx raddr 0\.0\.0\.0 rport 0)$/.test(l[i]) || +l[i].split(' ')[3] > 2147483647) throw new Error('candidate: ' + l[i]); o.ways.push(l[i].split(' ').slice(4, 6).join(' ')); }
  }
  if (!/^sha-256 ([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(o.fingerprint) || o.group !== 'BUNDLE ' + o.mid || o['sctp-port'] !== '5000' || !l.some(function (x) { return x === 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel'; })) throw new Error('SDP incomplete');
  return o;
}
R.setRemoteDescription = function (d) {
  var o, self = this; try { o = strict(d.sdp); } catch (e) { return this.later(null, e.message); }
  if (d.type === 'answer' && (!/^(active|passive)$/.test(o.setup) || !this.localDescription)) return this.later(null, 'answer: ' + o.setup);
  if (d.type === 'offer' && o.setup !== 'actpass') return this.later(null, 'offer: ' + o.setup);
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
R.close = function () { var m = this.mate, self = this; this.closed = true; if (this.dc) this.dc.readyState = 'closed'; if (m && !m.closed) this.air.at(function () { if (m.closed || !m.dc) return; m.dc.readyState = 'closed'; if (m.dc.onclose) m.dc.onclose({}); }, this.air.o.latency); };
R.cut = function () { var self = this; [this, this.mate].forEach(function (p) { p.dead = true; self.air.at(function () { if (!p.closed) p.be('disconnected'); }, 5000); }); }; // the way is gone, nobody says so
R.mend = function () { [this, this.mate].forEach(function (p) { p.dead = false; var h = p.dc.held; p.dc.held = []; p.be('connected'); h.forEach(function (d) { p.dc.send(d); }); }); };
function Channel(pc) { this.pc = pc; this.readyState = 'connecting'; this.bufferedAmount = 0; this.sent = 0; this.bytes = 0; this.held = []; }
Channel.prototype.send = function (d) {
  var c = this, m; if (this.readyState !== 'open') throw new Error('InvalidStateError'); this.sent++; this.bytes += d.byteLength || 0;
  if (this.pc.dead) { this.held.push(d); return; }
  m = this.pc.mate; d = typeof d === 'string' ? d : d.slice(0);
  this.due = Math.max(this.due || 0, this.pc.air.time + this.pc.air.o.latency);      // nothing overtakes what was sent before, even when the way gets faster
  this.pc.air.at(function () { if (m.closed) return; if (m.dc.readyState !== 'open') { m.dc.readyState = 'open'; if (m.dc.onopen) m.dc.onopen({}); } if (m.dc.onmessage) m.dc.onmessage({ data: d }); }, this.due - this.pc.air.time);
};
Channel.prototype.close = function () { this.readyState = 'closed'; };
module.exports = { Air: Air, strict: strict };
