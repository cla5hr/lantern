'use strict';
// Random keys, clicks, drags, window sizes and lost focus for one or all games.
//   node tests/os/games_random.js GAME SEED SECONDS [check|interp]      repeats one run and prints its steps on failure
var G = require('./games_run.js'), SLOW = { vesper: 4, switchback: 6 };
function script(game, seed, n, small, count) {
  var s = seed; function r(k) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % k; }
  var W = G.SIZE[game][0], H = G.SIZE[game][1], ev = [], keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'Enter', ' ', ' ', 'Escape', 'Tab', 'Backspace', 'Delete', 'F1', 'Home', 'PageDown'].concat(Array.from('xxffhhzznrlmptcwud1234567890-.qQ'));
  function size() { W = small ? 40 + r(160) * 2 : 30 + r(1300); /* even: see build/notes/games.md, --check stumbles over odd x odd */ H = small ? 40 + r(220) : 30 + r(900); ev.push({ resize: [W, H] }); }
  function at() { return [r(W + 20) - 10, r(H + 20) - 10]; }
  if (small) size(); ev.push({ frames: 1 }, { key: 'Enter' }, { frames: 1 });
  for (var i = 0; i < n; i++) {
    var k = r(100), p = at(), q = at(), m = ev.length;
    if (k < 46) ev.push({ key: keys[r(keys.length)], mods: r(12) ? 0 : 1 << r(4) }); else if (k < 60) ev.push({ click: p, button: r(5) ? 0 : 1 + r(2), double: !r(6) }); else if (k < 68) ev.push({ drag: p.concat(q) });
    else if (k < 74) ev.push({ move: p, button: r(2) }); else if (k < 77) ev.push({ wheel: r(2) ? 1 : -1, at: p }); else if (k < (small ? 78 : 80)) size(); else if (k < 82) ev.push({ raw: [10, 0, 0, 0, 0, 0, 0, 0] }, { frames: 2 }, { raw: [9, 0, 0, 0, 0, 0, 0, 0] });
    else if (k < 88) { var c = 256 + r(4); ev.push({ raw: [1, 0, 0, 0, c, 0, 0, 0] }, { frames: 1 + r(small ? 3 : 25) }); if (r(4)) ev.push({ raw: [2, 0, 0, 0, c, 0, 0, 0] }); }
    ev.push({ frames: 1 + r(small ? 2 : 7) }, { get frames() { count.n++; return 0; } });
  }
  return ev.concat([{ close: true }]);
}
function go(game, seed, secs, how) { // two sittings: the second one finds what the first one saved
  var dir = G.root('rnd_' + (how || 'jit') + '_' + game), count = { n: 0 }, r;
  for (var part = SLOW[game] && how ? 1 : 0; part < 2; part++) { // the island and the roads take long to make when every step is checked
    r = G.play(game, script(game, seed + part * 1000, 4000, !!how, count).slice(0, part ? undefined : how ? 60 : 500).concat([{ close: true }]), { root: dir, limit: secs * (part ? 600 : 400), check: how === 'check', interp: how === 'interp', seed: seed, args: game === 'thaw' && how ? ['1'] : [] });
    if (r.error && r.error !== 'time limit reached') return { n: count.n, error: game + ', seed ' + seed + ', sitting ' + (part + 1) + ', after ' + count.n + ' inputs: ' + r.error + '\n  ' + r.trace.join('\n  ') };
  }
  return { n: count.n, error: null };
}
function all(secs, how, seeds, name) {
  var total = 0, bad = 0, each = [];
  Object.keys(G.GAMES).forEach(function (g) { var sum = 0; seeds.forEach(function (s) { var r = go(g, s, secs / seeds.length * (SLOW[g] && how ? SLOW[g] : 1), how); sum += r.n; if (r.error) { bad++; console.log('FAIL ' + r.error); } }); total += sum; each.push(g + ' ' + sum); });
  console.log(total + ' random inputs ' + name + ' with ' + bad + ' failures (' + each.join(', ') + ')'); process.exit(bad || !total ? 1 : 0);
}
module.exports = { all: all };
if (require.main === module) { var a = process.argv; var r = go(a[2], +a[3], +a[4], a[5]); console.log(r.error || r.n + ' inputs, all well'); process.exitCode = r.error ? 1 : 0; }
