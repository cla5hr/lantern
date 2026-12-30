// What is to be typed is not known here, so f, j and the space come by turns; whoever does that makes many mistakes, and it has to say so.
module.exports = async function (t) {
  t.shot('lessons'); t.click(300, 76); await t.rest(200); t.shot('lesson');
  for (var i = 0; i < 420 && t.kept('results.txt') === null; i++) { var k = 'fj '[i % 3]; t.h.type(k); t.h.wait(30); if (i === 40) t.shot('typing'); }
  await t.rest(200); t.shot('result'); t.check('three lines, and the result is kept', t.kept('results.txt'), /^0 0 \d+ \d+ 0 0 /); t.check('it counts what went wrong', +t.kept('results.txt').split(' ')[3] < 80, true);
  t.key('Escape'); t.key('ArrowDown'); for (i = 0; i < 4; i++) t.key('ArrowDown'); t.key('Enter'); await t.rest(200); t.shot('later'); t.picture(); await t.again(); t.shot('again');
};
