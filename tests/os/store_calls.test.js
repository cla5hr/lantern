'use strict';
// The calls of the Store (store_calls.tlw) in a machine that has a way to a shelf, and in one that has none.
var K = require('./kernel_host.js'), W = require('../../host/store.js'), ok = 0, bad = 0, list = new Uint8Array(300).map(function (x, i) { return i % 251; }), asked = {}, tried = 0;
function check(what, good, more) { if (good) ok++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 300))); } }
async function go(files, way) {
  var h = K.machine({ 'apps/desktop.lx': 'tests/os/store_calls.tlw', 'apps/notice.lx': 'tests/os/store_calls.tlw' }, { user: new K.Store(8192), files: files, store: way, limit: 60000 }), i, r;
  for (i = 0; i < 3000 && !h.power && !h.halted; i++) { h.wait(10); await new Promise(setImmediate); }
  r = K.tally(h); ok += r[0]; bad += r[1]; check('the program came to its end', h.output.indexOf('finished') >= 0, h.output.slice(-12));
}
(async function () {
  await go({}, null);
  await go({ 'share/way': 'yes' }, W.create({ site: 'store/', fetch: function (a, how) { asked[a] = how; return Promise.resolve(a === 'store/list' ? new Response(list) : new Response('', { status: 404 })); }, later: function (f, ms) { return setTimeout(f, ms).unref(); }, stop: clearTimeout, test: function () { tried++; return false; } }));
  check('only what may be asked for was asked for', Object.keys(asked).every(function (a) { return /^store\/(list|[a-z][a-z0-9-]*-\d+\.pack)$/.test(a); }), Object.keys(asked)); check('without cookies, from the same address', asked['store/list'].credentials === 'omit' && asked['store/list'].mode === 'same-origin' && asked['store/list'].redirect === 'error', asked['store/list']);
  console.log('calls of the Store: ' + ok + ' of ' + (ok + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
})();
