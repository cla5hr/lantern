// 30 December 2026, 19:20 in universal time: the Moon has just passed its half, Saturn is in the south-west, Orion climbs in the south-east.
module.exports = async function (t) {
  var y = (t.h2 - 52 - 210) / 2; t.click(300, y + 86); await t.rest(200); t.click(377, y + 180); await t.rest(300); t.check('where one is: by mouse, and remembered', t.kept('settings.txt'), '0 5 1 1\n');
  t.click(616, t.h2 - 58); await t.rest(200); t.click(300 + 250 * 50 / 180, y + 86); await t.rest(200); t.key('Enter'); await t.rest(400); t.shot('now'); t.check('changed later', t.kept('settings.txt'), '53 5 1 1\n');
  t.key('ArrowRight'); t.key('ArrowRight'); for (var i = 0; i < 10; i++) t.key('ArrowRight'); await t.rest(300); t.shot('later'); t.picture();
  t.click(300, 200); await t.rest(200); t.shot('touched'); t.key('l'); t.key('n'); await t.rest(200); t.shot('bare'); t.check('without figures and names', t.kept('settings.txt'), '53 5 0 0\n');
  t.key('Home'); for (i = 0; i < 72; i++) t.h.key('ArrowLeft'); await t.rest(300); t.shot('day');
  await t.again(); t.check('it opens as it was', t.kept('settings.txt'), '53 5 0 0\n'); t.click(616, t.h2 - 58); await t.rest(200); t.shot('where');
};
