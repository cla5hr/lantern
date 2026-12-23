'use strict';
// Sound in numbers, see games_sound.js: the songs fit together, every game is about as loud as the
// others, the music stays below the effects, nothing clips, few harsh intervals, M means silence.
var fs = require('fs'), S = require('./games_sound.js'), G = require('./games_run.js'), ok = G.ok, games = Object.keys(G.GAMES).filter(function (g) { return g !== 'laurels'; }), mus = [], eff = [], talk = process.argv[2] === '-v';
if (process.argv[3]) games = process.argv[3].split(',');       // -v GAME,GAME: only these
games.forEach(function (g) {
  var s = S.song(g); ok(s, g + ' has no song'); if (!s) return;
  s.lead.concat(s.bass).forEach(function (p, i) { ok(p.bad === null, g + ': not a note: ' + p.bad); ok(p.len % 16 === 0, g + ': part ' + (i + 1) + ' has ' + p.len + ' steps'); });
  s.over.forEach(function (n, i) { ok(n === s.under[i % s.under.length], g + ': turn ' + (i + 1) + ' has ' + n + ' steps above and ' + s.under[i % s.under.length] + ' below'); });
  var r = S.measure(g, 10, 45); mus.push(r.music); eff.push(r.effects);
  ok(r.music > -46 && r.music < -37, g + ': music at ' + r.music.toFixed(1) + ' dBA'); ok(r.loudest < -18 && r.peak < 0.5, g + ': as loud as ' + r.loudest.toFixed(1) + ' dBA, peak ' + r.peak.toFixed(2)); ok(r.rough < 0.1, g + ': ' + (r.rough * 100).toFixed(1) + '% harsh intervals');
  ok(r.effects < -22 && r.effects > -42, g + ': effects at ' + r.effects.toFixed(1) + ' dBA'); ok(r.calls > 5, g + ' makes no sound');
});
function span(l) { return Math.max.apply(null, l) - Math.min.apply(null, l); }
ok(span(mus) < 6, 'music differs by ' + span(mus).toFixed(1) + ' dB: ' + mus.map(Math.round));
ok(span(eff) < 8, 'the effects of the games differ by ' + span(eff).toFixed(1) + ' dB: ' + eff.map(Math.round));
// silence: with M, with Shift+M only the music, and when the window loses the focus
function heard(ev, from) { var d = G.root('snd_quiet'), c = S.record('taper', [{ frames: 40 }].concat(ev, [{ frames: 150 }, { close: true }]), { root: d }); if (talk) console.log(JSON.stringify(ev), c.length, 'calls, last sound at', c.reduce(function (m, x) { return x[3] > 0 ? x[0] : m; }, 0)); return c.filter(function (x) { return x[0] > 1800 && x[3] > 0; }).length; }
ok(heard([]) > 20, 'the start screen has no music'); ok(heard([{ key: 'm' }]) === 0, 'M does not silence the music'); ok(heard([{ key: 'm', mods: 1 }]) === 0, 'Shift+M does not stop the music'); ok(heard([{ raw: [10, 0, 0, 0, 0, 0, 0, 0] }]) === 0, 'the music goes on without the focus'); ok(heard([{ key: 'm', mods: 1 }, { key: 'm', mods: 1 }]) > 20, 'the music does not come back');
G.end('sound: music ' + mus.map(Math.round).join(' ') + ', effects ' + eff.map(Math.round).join(' ') + ' dBA');
