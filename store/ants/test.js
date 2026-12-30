// The first line of the kept file says how many ants there are, what is in the nest, how much was brought home and how old the world is.
module.exports = async function (t) {
  function now() { return (/^ants 1 (\d+) (\d+) (\d+) (\d+)\n/.exec(t.kept('world.dat')) || []).slice(1).map(Number); }
  t.key('s'); var X = t.x, Y = t.y, cx = t.w >> 1, cy = (t.h2 - 48) >> 1;
  for (var i = 0; i < 4; i++) t.click(cx + 60 + i * 9, cy - 30); await t.rest(200); t.shot('crumbs'); t.key('f'); await t.rest(21000); var a = now(); t.check('the world is kept while it runs', a.length, 4); t.check('ants found crumbs and brought them home', a[2] > 5, true); t.shot('roads'); t.picture();
  t.key('s'); await t.rest(100); t.shot('bare'); t.key(' '); await t.rest(300); await t.again(); t.key(' '); await t.rest(200); t.shot('again'); var b = now(); t.check('it is there again, no younger', b.length === 4 && b[3] >= a[3], true);
};
