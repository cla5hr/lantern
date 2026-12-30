'use strict';
// Talking in Tin Can with whole Lanterns: a laptop and two phones. The button asks the browser for the microphone, everybody sees who can be heard; mute,
// volume, leaving; and the microphone is closed when Tin Can is closed or ended and when the line breaks.    [-v] [--shots DIR]
var T = require('./wire_room.js')('talk'), IS = require('../../host/voice.js').IS, check = T.check, pass = T.pass, shot = T.shot, at = T.at;
function names(h) { return Object.keys(h.room.hears()).sort().join(' '); }
function flags(h) { return h.wire.voice.me()[0]; }
function closed(h) { return h.room.open() === 0 && !(flags(h) & IS.IN); }
(async function () {
  var a = T.boot('Mira', 'chrome', 1024, 700, 'theme=day'), b = T.boot('Jonas', 'firefox', 480, 853, 'theme=night'), c = T.boot('Lea', 'safari', 853, 480, 'theme=day'), i, w = 480, l;
  await pass(1500); for (i of T.all) await T.open(i, 'tin can'); check('Tin Can is open everywhere', T.all.every(function (h) { return T.slot(h) >= 0; })); check('two join', await T.join(a, b)); await pass(500); shot('joined', [a, b]);
  await at(a, 378, 62, 40); check('Talk: the browser is asked', a.room.asked === 1, a.room.asked); shot('asks', [a]); await pass(700); check('the microphone is open, and that is seen over there', a.room.open() === 1 && (b.wire.voice.who(0)[0] & IS.MIC) && b.room.asked === 0 && names(b) === ''); shot('calls', [a, b]);
  a.room.says = 0.4; await at(b, w - 46, 109, 900); check('Listen: heard, and no microphone', names(b) === 'Mira' && names(a) === '' && b.room.asked === 0, [names(b), names(a)]); shot('listens', [a, b]);
  await at(b, w - 106 - 74 + 34, 109, 900); check('Talk, too', b.room.asked === 1 && names(a) === 'Jonas', [b.room.asked, names(a)]); a.room.says = 0; b.room.says = 0.3; await pass(900); shot('both', [a, b]); b.room.says = 0;
  await at(a, 560 - 106 - 40, 109); check('Mute, with the button', a.wire.voice.me()[2] === 1 && names(b) === ''); shot('muted', [a, b]); await T.key(a, 'm', 2); check('and Ctrl+M opens it again', a.wire.voice.me()[2] === 0 && names(b) === 'Mira'); await T.key(a, 'm', 2); check('and closes it', names(b) === ''); await T.key(a, 'm', 2);
  check('a third one, a phone that lies on its side', await T.join(a, c)); await pass(400); shot('calls-third', [c]); c.room.says = 0.3; await at(c, 853 - 124, 109, 1500); check('three hear each other', names(a) === 'Jonas Lea' && names(b) === 'Lea Mira' && names(c) === 'Jonas Mira', T.all.map(names)); shot('three');
  await at(a, 560 - 8 - 150 + 8 + 40, 84 + 50 + 15); l = [a.wire.voice.who(0)[2], a.wire.voice.who(1)[2]]; check('how loud one of them is', l[0] > 10 && l[0] < 50 && l[1] === 100, l); shot('volume', [a]);
  // the ways in which Tin Can ends
  await T.key(c, 'F4', 4); shot('hang-up', [c]); await T.key(c, 'Enter', 0, 800); check('closed: the microphone, too', T.slot(c) < 0 && closed(c), [T.slot(c), c.room.open()]); check('and the others go on', names(a) === 'Jonas' && names(b) === 'Mira', [names(a), names(b)]);
  await T.open(c, 'tin can'); check('joined again', await T.join(a, c)); await pass(400); await at(c, 853 - 124, 109, 900); check('talking again', c.room.open() === 1 && names(c) === 'Jonas Mira', names(c)); await pass(6000);
  await T.open(c, 'rogue'); await pass(2500); check('ended by another program: the microphone, too', T.slot(c) < 0 && closed(c) && c.room.asked === 2, [T.slot(c), c.room.open(), c.room.asked]); l = c.output.filter(function (x) { return /^rogue/.test(x); }); check('which could not open it', l.length === 29 && l[0] === 'rogue: while another has it -12' && l.slice(1, 22).every(function (x) { return x === 'rogue: nonsense -2'; }) && l.slice(22, 26).every(function (x) { return x === 'rogue: denied -12'; }) && l[26] === 'rogue: nobody shows one -10' && l[28] === 'rogue: done 0', l); check('nor show the screen', !c.wire.show.showing());
  c.wire.hangUp(); await pass(1500); T.air.peers.filter(function (p) { return !p.closed; })[0].cut(); await pass(27000); check('the line breaks: closed on both sides', closed(a) && closed(b), [a.room.open(), b.room.open(), a.wire.who(0)]); shot('lost', [a, b]);
  T.end('talking in Tin Can');
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
