#!/usr/bin/env node
'use strict';
// Builds what changed, starts the machine without a browser and plays a script.
//   node tools/boot.js [--interp] [--check] [--size 1024x700] [--shot out.png] [--verbose] [script.js | -e "code"]
// The script sees `h` (host/headless.js). Without one the machine runs for 2 seconds.
var args = process.argv.slice(2), o = { log: function (l) { console.log(l); } }, shot = null, script = null;
while (args.length) { var a = args.shift(); if (a === '--interp') o.interp = true; else if (a === '--check') o.check = true; else if (a === '--verbose') o.verbose = true; else if (a === '--shot') shot = args.shift(); else if (a === '--size') { var z = args.shift().split('x'); o.width = +z[0]; o.height = +z[1]; } else if (a === '-e') script = args.shift(); else script = require('fs').readFileSync(a, 'utf8'); }
require('./build.js').build({ programs: true, quiet: !o.verbose, tolerant: true }, function (err, img) {
  if (err) { console.error(err.message); process.exit(1); }
  try { o.net = require('../host/net.js').create({ system: img.system, log: o.log }); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  var h = new (require('../host/headless.js').Headless)(img, o), t = Date.now();
  if (script) new Function('h', 'require', script)(h, require); else h.wait(2000);
  if (shot) h.shot(shot);
  console.log('ran ' + (h.m.time() / 1000).toFixed(2) + ' s of machine time in ' + (Date.now() - t) + ' ms' + (h.halted ? ', HALTED' : ''));
  process.exit(h.halted || (h.power && h.power[1]) ? 1 : 0);
});
