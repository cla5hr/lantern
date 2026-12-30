'use strict';
// The Store in two windows at once, and on a phone where there is no way to the shelf.    [-v] [--shots DIR]
var X = require('./store_host.js'), t = X.host('store_moments'), W = require('../../host/store.js'), CX = 122, CY = 34, hold = [];
function at(x, y) { t.h.click(CX + x, CY + 29 + y); t.wait(300); }
function slow(a) { X.asked.push(a); var b = X.shelf[a]; function r() { return new Response(b, { headers: { 'content-length': '' + b.length } }); } return /\.pack$/.test(a) ? new Promise(function (ok) { hold.push(function () { ok(r()); }); }) : Promise.resolve(r()); }
(async function () {
  // one window waits for a program; a second one is opened and wants something, too
  X.put(X.one); X.start(W.create({ site: 'store/', fetch: slow, later: function (f, ms) { return setTimeout(f, ms); }, stop: clearTimeout, test: null }));
  X.open('store'); await X.rest(1500); at(199, 415); await X.rest(500); t.check('a program is on its way', X.asked, ['store/list', 'store/ants-1.pack']);
  X.open('store'); await X.rest(1500); t.shot('second'); at(445, 451); await X.rest(500); t.shot('second-get'); t.check('the second window waits', X.asked.length, 2);
  hold.forEach(function (f) { f(); }); await X.rest(3000); t.check('what the first one waited for has come', X.files(/ants\.lx/), ['/home/.programs/ants/ants.lx']);
  at(445, 451); await X.rest(500); t.check('and then the way is free', X.asked[2], 'store/bees-1.pack');

  // a narrow screen, as the page makes it on a phone (host/shell.js, fit)
  t.user = new (require('./kernel_host.js').Store)(32768); X.start(X.way(null), { width: 480, height: 932 }); X.open('store'); await X.rest(500); t.shot('narrow');
  var out = 0; for (var y = 100; y < 860; y++) if (t.h.pixel(477, y) !== t.h.pixel(477, 100)) out++; t.check('no button runs over the edge', out, 0);
  t.done();
})();
