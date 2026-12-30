module.exports = async function (t) {
  function boxes() { return (t.kept('Capitals.txt.box') || '').trim().split('\n').map(function (l) { return l.split(' ')[1]; }).sort().join(''); }
  t.shot('boxes'); t.check('two boxes to begin with', Object.keys(t.files().files).filter(function (p) { return /Cards\//.test(p); }).sort(), ['/home/Documents/Cards/Capitals.txt', '/home/Documents/Cards/Spanish.txt']);
  t.click(200, 90); await t.rest(300); t.shot('front'); t.key(' '); await t.rest(400); t.shot('back'); t.picture(); t.key('2'); await t.rest(300); t.check('a card that was known moves on', boxes(), '2');
  t.key(' '); await t.rest(300); t.key('1'); await t.rest(300); t.check('and one that was not stays in the first', boxes(), '12'); for (var i = 0; i < 9; i++) { t.key(' '); await t.rest(300); t.key('2'); await t.rest(300); } t.shot('done'); t.check('ten new ones a day', boxes(), '2222222222');
  await t.later(86400); t.key('Escape'); t.click(200, 90); await t.rest(300); t.shot('tomorrow'); t.key(' '); await t.rest(300); t.key('2'); await t.rest(200); t.check('they come again on the next day', boxes(), '2222222223');
  t.key('Escape'); await t.rest(200); t.key('2'); await t.rest(300); t.key(' '); await t.rest(300); t.shot('spanish'); await t.again(); t.shot('again');
};
