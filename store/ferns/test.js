module.exports = async function (t) {
  function garden() { var g = t.kept('garden.json'); return g ? JSON.parse(g) : null; }
  function touch(x, y) { t.click(Math.round(x * t.w), Math.round(y * t.h2)); }
  t.check('nothing is kept before the first seed', garden(), null); t.key('5'); touch(0.47, 0.72); await t.rest(300); t.shot('sprout'); t.check('three stood there, one was planted', garden().map(function (p) { return p[0]; }), [1, 0, 3, 4]);
  for (var i = 0; i < 6; i++) { t.key(String(i + 1)); touch(0.09 + i * 0.14, 0.55 + i * 0.113 % 0.27); await t.rest(300); } await t.rest(5000); t.shot('garden'); t.picture(); var g = garden(); t.check('ten plants', g.length, 10);
  t.key('Backspace'); await t.rest(200); t.check('the last one is taken back', garden(), g.slice(0, 9)); t.key('7'); touch(0.47, 0.7); await t.rest(300); t.check('and one dug up', garden().length, 8); g = garden();
  await t.again(); t.shot('again'); t.key('1'); touch(0.78, 0.2); await t.rest(300); t.check('all stand there again, and one fell out of the sky', garden().slice(0, 8), g);
};
