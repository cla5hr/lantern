'use strict';
// Takes the pictures for the short film at the top of the README:  node book/film.js, then  python book/film.py
var fs = require('fs'), path = require('path'), B = require('../tools/build.js'), H = require('../host/headless.js').Headless, OUT = path.join(__dirname, '../build/film');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
B.build({ programs: true, quiet: true }, function (err, img) {
  if (err) throw err;
  var h = new H(img, { log: null, width: 1024, height: 640, net: require('../host/net.js').create({ system: img.system, storage: null }) }), n = 0, list = [];
  function shot(ms) { var f = 'f' + String(100 + n++) + '.png'; h.shot(path.join(OUT, f)); list.push([f, ms]); }
  function film(ms, step) { for (var t = 0; t < ms; t += step) { h.wait(step); shot(step); } }
  function type(s) { for (var c of s) { h.type(c); h.wait(30); shot(60); } }
  function open(s) { h.click(60, 618); h.wait(400); shot(500); type(s); h.wait(250); shot(400); h.key('Enter'); h.wait(700); shot(500); }
  h.wait(2500); h.key('Escape'); h.wait(400); shot(900);
  open('terminal'); type('say built from nothing\n'); h.wait(500); shot(1500);
  open('holm'); h.key('Enter'); h.wait(600); shot(1500);
  open('vesper'); h.key('Enter'); h.wait(500); h.key(' '); film(5200, 200);
  open('moth'); h.wait(1500); shot(1800);
  fs.writeFileSync(path.join(OUT, 'list.json'), JSON.stringify(list)); console.log(n + ' pictures');
});
