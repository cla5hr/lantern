'use strict';
// The system calls for the other Lantern (wire_calls.tlw), with a friend at the other end who sends everything back; and in a machine
// that has no wire at all.
var K = require('./kernel_host.js'), W = require('../../host/wire.js'), F = require('../host/fake_rtc.js'), ok = 0, bad = 0;
function check(what, good, more) { if (good) ok++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 300))); } }
(async function () {
  var air = new F.Air({ latency: 25 }), wire = W.create(air.cfg('chrome')), you = W.create(air.cfg('safari')), h, e = you.open('echo'), i, m, given = false, late = [], r;
  h = K.machine({ 'apps/desktop.lx': 'tests/os/wire_calls.tlw', 'apps/notice.lx': 'tests/os/wire_calls.tlw' }, { user: new K.Store(8192), wire: wire, limit: 60000, check: process.argv.indexOf('--check') >= 0 });
  for (i = 0; i < 12000 && !h.power && !h.halted; i++) {
    h.wait(10); await air.pass(10);
    if (!given && h.output.indexOf('link') >= 0) { you.take(h.clip); you.act(3); given = true; }
    if (given === true && you.state() === W.IS.ANSWERED) { h.m.setClip(new Uint8Array(Buffer.from(you.text()))); given = 'code'; }
    while (late.length ? (r = you.send(e, late[0])) > 0 : (m = you.recv(e))) if (late.length) late.shift(); else late.push(m);
  }
  r = K.tally(h); ok += r[0]; bad += r[1]; check('the program came to its end', h.output.indexOf('finished') >= 0, h.output.slice(-12));
  await air.pass(3000); check('the friend was told', you.state() === W.IS.ENDED && you.why() === W.WHY.LEFT, [you.state(), you.why()]);
  // no wire: everything says so, nothing breaks
  h = K.machine({ 'apps/desktop.lx': 'tests/os/wire_none.tlw' }, { user: new K.Store(8192), limit: 60000 }); h.until(function () { return h.power; }, 20000); r = K.tally(h); ok += r[0]; bad += r[1]; check('no wire: the program came to its end', !!h.power, h.output.slice(-8));
  console.log('calls of the wire: ' + ok + ' of ' + (ok + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})().catch(function (e) { console.log('FAIL ' + e.stack); process.exitCode = 1; });
