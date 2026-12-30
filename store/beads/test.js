// Today is Wednesday, 30 December 2026: day 20817.
module.exports = async function (t) {
  async function fresh(n) { t.click(t.w - 80, 30); await t.rest(200); t.type(n); t.key('Enter'); await t.rest(200); }
  await fresh('Read before bed'); t.check('a string', t.kept('beads.txt'), '= 0 7 Read before bed\n\n'); t.key(' '); await t.rest(100); t.check('a bead for today', t.kept('beads.txt'), '= 0 7 Read before bed\n20817\n');
  for (var i = 0; i < 9; i++) { t.key('ArrowLeft'); if (i !== 6) t.key(' '); } await t.rest(100); t.check('and for days before, in order', t.kept('beads.txt'), '= 0 7 Read before bed\n20808 20809 20811 20812 20813 20814 20815 20816 20817\n');
  await fresh('A walk'); t.key('ArrowDown'); for (i = 0; i < 14; i++) { if (i % 3 !== 1) t.key(' '); t.key('ArrowLeft'); } await fresh('Water the plants'); t.key('ArrowDown'); for (i = 0; i < 40; i++) t.key('ArrowRight'); for (i = 0; i < 16; i++) { if (i % 5 === 2) t.key(' '); t.key('ArrowLeft'); } for (i = 0; i < 16; i++) t.key('ArrowRight');
  t.click(t.w - 200, 60); await t.rest(200); t.shot('beads'); t.picture(); t.key('Enter'); await t.rest(200); t.shot('about'); t.key('Escape'); await t.rest(200); var was = t.kept('beads.txt'); t.click(100, 78 + 6 + 46); await t.rest(200); t.check('a touch sets one', t.kept('beads.txt') !== was, true); t.click(100, 78 + 6 + 46); await t.rest(200); t.check('and takes it away', t.kept('beads.txt'), was);
  await t.later(86400); await t.again(); t.shot('tomorrow'); t.check('all is there the next day', t.kept('beads.txt'), was);
};
