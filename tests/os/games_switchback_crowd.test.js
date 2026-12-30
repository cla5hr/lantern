'use strict';
// Up to six people in one race of Switchback, the rules alone (switchback_crowd.tlw joins six of them in one program): a whole race and a second one, three with rivals, two who leave,
// the one in the middle leaves, one comes late, a tab that sleeps, clocks that differ, nonsense over the wire, a road that the one in the middle has built, a Lantern that is older. With whole Lanterns: wire_race.test.js.    [-v]
var cp = require('child_process'), n = 0, bad = 0, left = 0, jobs = [['race'], ['three'], ['own'], ['old'], ['leave'], ['alone'], ['late'], ['sleep'], ['clocks', '105'], ['clocks', '93'], ['clocks', '300'], ['junk', '120', '1'], ['junk', '120', '2'], ['checked', 'junk', '16', '3'], ['checked', 'leave']];
function next() {
  var j = jobs.shift(); if (!j) return; left++; var checked = j[0] === 'checked', a = ['tools/tlw.js', 'run'].concat(checked ? ['--check'] : [], ['--limit', '200000', 'tests/os/switchback_crowd.tlw'], checked ? j.slice(1) : j), out = '';
  var p = cp.spawn(process.execPath, a); p.stdout.on('data', function (d) { out += d; }); p.stderr.on('data', function (d) { out += d; });
  p.on('close', function (code) { n++; if (code !== 0 || !/^0 problems/m.test(out)) { bad++; console.log('FAIL ' + j.join(' ') + '\n' + out.slice(0, 3000)); } else if (process.argv[2] === '-v') console.log(j.join(' ') + '\n' + out); left--; next(); if (!left && !jobs.length) { console.log((n - bad) + ' of ' + n + ' checks passed in Switchback for six'); process.exitCode = bad ? 1 : 0; } });
}
next(); next(); next();
