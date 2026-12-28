'use strict';
// The whole computer around the chip (chip/system.v, chip/desk.v) begins to start the real system: from the card, with memory, screen and interrupts, beside the
// reference. Up to the desktop it takes minutes, so this looks only at the beginning; node chip/boot.js goes all the way.
//   node tests/chip/boot.test.js [milliseconds of the chip's time]
var ms = +process.argv[2] || 170, pass = 0, fail = 0;
function check(name, ok, more) { if (ok) pass++; else { fail++; console.log('FAIL ' + name + (more === undefined ? '' : ': ' + more)); } }
require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log('FAIL ' + err.message); process.exitCode = 1; return; }
  var Desk = require('../../chip/boot.js').Desk, h = new Desk({ image: require('../../chip/card.js').make(img), beside: true, keep: ['box.ms', 'box.us', 'box.fb', 'box.base0', 'box.base1', 'box.again', 'box.job'] }), e = null, s = h.sim;
  try { h.until_ms(ms); h.event(3, 100, 50, 0); h.wait(10); } catch (x) { e = x; }
  check('the same as the reference', !e, e && (e.differs ? e.message : e.stack)); check('it goes on', h.on && !h.halted, h.output.slice(-1));
  check('the kernel speaks', /^Hearth: \d+ MB free, \d+ KB on the user disk$/.test(h.output[0]), h.output[0]); check('the desktop starts', /desktop\.lx/.test(h.output[1]), h.output[1]);
  check('the user disk is made', h.sectors[0] > 1000 && h.sectors[1] > 500, h.sectors.join()); check('the rules of the memory chip', s.get('rudeness') === 0 && s.get('broken') === 0, s.get('rudeness') + ', ' + s.get('broken'));
  check('the screen gets whole pictures', s.get('wrong') === 0 && s.get('pictures') >= Math.floor(ms / 17), s.get('pictures') + ', ' + s.get('wrong') + ' wrong');
  var first = [0, h.beside.count, h.beside.traps, h.beside.irqs, h.ticks]; h.beside = null; s.set('writing', 0);
  // it is told to start again, three times: in the middle of something, and twice while the card is at work
  for (var i = 0, n; i < 3; i++) {
    for (n = 0; n < 4000 && (n < 1 || (i && s.get('box.job') !== 1)); n++) { h.ticks += s.run(997, true); h.serve(); }
    check('the card is at work', !i || s.get('box.job') === 1, n);
    h.output = []; h.line = ''; s.set('box.again', 1); for (n = 0; n < (i < 2 ? 4 : 50) && !h.output.length; n++) h.wait(5);
  }
  check('it starts again', /^Hearth: /.test(h.output[0]) && h.on && s.get('broken') === 0, h.output[0] + ', ' + s.get('broken'));
  console.log('the system starts on the chip: ' + pass + ' of ' + (pass + fail) + ' checks hold, ' + first[1] + ' instructions, ' + first[2] + ' traps and ' + first[3] + ' interrupts beside the reference in ' + first[4] + ' ticks'); process.exitCode = fail ? 1 : 0;
});
