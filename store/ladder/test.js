// The words are in the kept file, so the shortest way can be looked up here and typed.
var fs = require('fs'), W = fs.readFileSync(__dirname + '/words.txt', 'utf8').trim().split(/\s+/);
function way(from, to) { var was = {}, q = [from]; was[from] = ''; for (var i = 0; i < q.length && q[i] !== to; i++) W.forEach(function (w) { var n = 0; for (var k = 0; k < 4; k++) n += w[k] !== q[i][k]; if (n === 1 && was[w] === undefined) { was[w] = q[i]; q.push(w); } }); var r = [to]; while (was[r[0]]) r.unshift(was[r[0]]); return r; }
module.exports = async function (t) {
  function game() { return JSON.parse(t.kept('game.json')); }
  var g = game(), p = way(g.path[0], g.goal), at = 0; t.check('the ladder of the day', p.length >= 5 && p.length <= 7, true);
  async function go(word) { var now = game().path.slice(-1)[0], i = 0; while (now[i] === word[i]) i++; while (at < i) { t.key('ArrowRight'); at++; } while (at > i) { t.key('ArrowLeft'); at--; } t.type(word[i]); await t.rest(400); }
  await go(p[1]); await go(p[2]); t.check('two words up', game().path, p.slice(0, 3)); t.shot('two'); t.picture(); t.key('Backspace'); await t.rest(300); t.check('and one down', game().path, p.slice(0, 2));
  await t.again(); at = 0; t.check('it is there again', game().path, p.slice(0, 2)); for (var i = 2; i < p.length; i++) await go(p[i]); t.shot('done'); g = game(); t.check('up there', [g.path, g.climbed, g.shortest], [p, 1, 1]);
  t.key(' '); await t.rest(900); t.check('another one', game().path.length, 1); t.shot('next');
};
