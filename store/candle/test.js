module.exports = async function (t) {
  var x = 204 + 22;
  t.click(x + 60, 180); t.type('Chapter 3'); t.key('Enter'); t.key(' '); await t.rest(600); t.shot('burns'); t.check('it is remembered what for, and that it burns', t.kept('settings.txt'), /^0 0 30 5 \d+ 1500 1 0\nChapter 3\n/);
  await t.again(); t.h.wait(1000); t.check('it burns on while the window is closed', t.kept('settings.txt'), /^0 0 30 5 \d+ 1500 1 /);
  t.key(' '); await t.rest(300); var left = +t.kept('settings.txt').split(' ')[5]; t.check('Space stops it', left < 1500 && left > 1400, true);
  t.key(' '); await t.later(25 * 60); t.shot('down'); t.check('after 25 minutes it stands on the shelf', t.kept('days.txt'), /^\d+ 25 Chapter 3\n$/); t.check('then comes the break', t.kept('settings.txt'), /^1 0 30 5 \d+ 300 0 1\n/);
  t.key('s'); for (var k = 0; k < 3; k++) { t.key(' '); await t.later(1501); if (k < 2) t.key('s'); } t.check('the fourth brings a long one', t.kept('settings.txt'), /^2 0 30 5 \d+ 900 0 0\n/);
  t.key('s'); t.key(' '); await t.later(480); await t.rest(9000); t.shot('row'); t.picture();      // until the notes are gone
};
