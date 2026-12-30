// A click on a line copies it, so the clipboard says what stands there.
module.exports = async function (t) {
  async function ask(s, want, line) { t.key('a', 2); t.type(s); await t.rest(100); t.h.clip = ''; t.click(200, 134 + 40 * (line || 0)); await t.rest(100); t.check(s, +t.h.clip, want); }
  t.shot('first'); await ask('5 ft 3 in in cm', 160.02); await ask("6'2\"", 1.8796); await ask('350F', 176.666667); await ask('2 1/2 cups to ml', 591.470591); await ask('-40 C', -40); await ask('1,500 m in km', 1.5); await ask('1,5 km in m', 1500); await ask('26.2 miles in km', 42.164813); await ask('1 light', 0); await ask('100 kmh to mph', 62.137119); await ask('1 stone and 4 lb in kg', 8.164663);
  t.key('a', 2); t.type('180 lb'); await t.rest(200); t.shot('pounds'); t.picture(); t.check('it is remembered', t.kept('last.txt'), '180 lb'); t.key('a', 2); t.type('12 bananas'); await t.rest(200); t.shot('bananas'); await t.again(); t.shot('again');
};
