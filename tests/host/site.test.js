'use strict';
// The web site as an app: what tools/site.js writes, its worker (phone/sw.js) in a stand-in browser with a server that hands out old, cut or
// no files, and host/app.js: the offer to install, and the talk with the Android app when a file is saved.
var fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto'), S = require('../../tools/site.js'), APP = require('../../host/app.js');
var good = 0, bad = 0, URL0 = 'https://somebody.example.org/lantern/';
function check(what, ok, more) { if (ok) good++; else { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + JSON.stringify(more).slice(0, 300))); } }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function page(n) { return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<title>' + n + '</title>\n</head>\n<body>\n<canvas id="screen"></canvas>\n<script>var t = "</head>\\n<body>";</script>\n</body>\n</html>\n'; }

function files() {
  var f = S.site(page('one')), t = f['index.html'].toString(), m = JSON.parse(f['manifest.webmanifest']), again = false, real;
  check('the page keeps all it had', t.replace(/<(link|meta) id="site-[^\n]*\n/g, '').replace(/<script id="site-worker">[^]*?<\/script>\n/, '') === page('one'));
  check('what was put in is in its head, once', (t.match(/id="site-/g) || []).length === 4 && t.indexOf('id="site-worker"') < t.indexOf('</head>'));
  check('the worker knows its page', f['sw.js'].toString().indexOf("'" + crypto.createHash('sha256').update(f['index.html']).digest('hex') + "'") > 0 && f['sw.js'].toString().indexOf('@HASH@') < 0);
  check('all paths are relative', [m.start_url, m.scope].concat(m.icons.map(function (i) { return i.src; })).every(function (p) { return !/^\/|:/.test(p); }) && !/(href|src)="(\/|https?:)/.test(t));
  check('icons of every kind', ['any', 'maskable'].every(function (p) { return [192, 512].every(function (n) { return m.icons.some(function (i) { return i.purpose === p && i.sizes === n + 'x' + n; }); }); }));
  m.icons.map(function (i) { return [i.src, parseInt(i.sizes, 10), i.purpose]; }).concat([['icon-touch.png', 180, 'maskable']]).forEach(function (i) {
    var b = f[i[0]], w = b.readUInt32BE(16), raw = zlib.inflateSync(b.subarray(41, 41 + b.readUInt32BE(33))), clear = raw[1 + 3] === 0;      // the first dot
    check(i[0] + ' is a picture of its size', b.toString('latin1', 1, 4) === 'PNG' && w === i[1] && b.readUInt32BE(20) === w && raw.length === (w * 4 + 1) * w && clear === (i[2] === 'any'));
  });
  try { S.site(t); } catch (e) { again = true; } check('a page of a site is not made into one again', again);
  again = false; try { S.site('<html></html>'); } catch (e) { again = true; } check('nor any other file', again);
  real = fs.readFileSync(path.join(__dirname, '../../build/lantern.html'), 'utf8'); check('build/lantern.html names no other file', !/id="site-|rel="manifest"|serviceWorker\.register/.test(real));
}

// ---- the worker ----
function Net(site) { this.now = site; this.old = null; this.up = true; this.memory = {}; this.asked = []; } // old: what a server in between still gives for the page; memory: the browser's own
Net.prototype.fetch = function (url, o) {
  var self = this, how = o && o.cache || 'default', p = String(url.url || url), key = p.split('#')[0], b;
  if (how !== 'reload' && this.memory[key]) return Promise.resolve(new Response(this.memory[key]));
  this.asked.push(how + ' ' + p.replace(URL0, './'));
  if (!this.up) return Promise.reject(new TypeError('no network'));
  b = /\?/.test(p) || !this.old ? this.now['index.html'] : this.old; if (this.cut) b = b.subarray(0, 100);
  if (this.status) return Promise.resolve(new Response('no', { status: this.status }));
  return new Promise(function (y) { setTimeout(function () { self.memory[key] = b; y(new Response(b)); }, 1); });
};
function Shelf() { this.all = {}; }
Shelf.prototype.open = function (n) {
  var self = this; if (!this.all[n]) this.all[n] = {};
  return Promise.resolve({ match: function (k) { var b = self.all[n] && self.all[n][k]; return Promise.resolve(b ? new Response(b) : undefined); }, put: function (k, r) { if (self.full) return Promise.reject(new Error('QuotaExceededError')); return r.arrayBuffer().then(function (b) { (self.all[n] = self.all[n] || {})[k] = b; }); } });
};
Shelf.prototype.keys = function () { return Promise.resolve(Object.keys(this.all)); };
Shelf.prototype.delete = function (n) { var had = n in this.all; delete this.all[n]; return Promise.resolve(had); };
function worker(net, shelf, scope) {
  var on = {}, self = { registration: { scope: scope || URL0 }, addEventListener: function (n, f) { on[n] = f; }, skipWaiting: function () { w.over = true; return Promise.resolve(); }, clients: { claim: function () { return Promise.resolve(); } } };
  var w = { over: false }; vm.runInNewContext(net.now['sw.js'].toString(), { self: self, caches: shelf, fetch: function (u, o) { return net.fetch(u, o); }, crypto: crypto.webcrypto, Response: Response, Promise: Promise, Uint8Array: Uint8Array, Error: Error });
  function wake(n) { var p = Promise.resolve(); on[n]({ waitUntil: function (q) { p = q; } }); return p; }
  w.begin = async function () { try { await wake('install'); } catch (e) { return false; } if (w.over) await wake('activate'); return w.over; };
  w.go = async function (url, more) { var a = null; on.fetch({ request: Object.assign({ url: url, mode: 'navigate', method: 'GET' }, more), respondWith: function (p) { a = p; } }); if (!a) return null; a = await a; return /<title>(\w+)/.exec(await a.text())[1]; };
  return w;
}
async function workers() {
  var one = S.site(page('one')), two = S.site(page('two')), net = new Net(one), shelf = new Shelf(), w = worker(net, shelf), x;
  net.memory[URL0] = one['index.html']; shelf.all['somebody else'] = {};
  check('worker: takes the page the browser has just loaded', await w.begin() && net.asked.length === 0, net.asked);
  net.up = false; net.memory = {};
  check('worker: works without the internet', await w.go(URL0) === 'one' && await w.go(URL0 + '?app') === 'one' && await w.go(URL0 + 'index.html#p=1') === 'one');
  check('worker: leaves everything else alone', await w.go(URL0 + 'icon-192.png') === null && await w.go(URL0, { mode: 'cors' }) === null && await w.go(URL0, { method: 'POST' }) === null && await w.go('https://somebody.example.org/other/') === null && await w.go(URL0 + 'more/') === null);
  net.up = true; net.now = two; net.old = one['index.html']; net.memory[URL0] = one['index.html']; x = worker(net, shelf);
  check('worker: past a server that still has the old page', await x.begin() && net.asked.join().replace(/\?\w+/, '?') === 'reload ./,reload ./index.html?' && await x.go(URL0) === 'two', net.asked);
  check('worker: only one page is kept, and nobody else’s things are touched', Object.keys(shelf.all).length === 2 && 'somebody else' in shelf.all, Object.keys(shelf.all));
  var there = 'https://somebody.example.org/try/', w2; net = new Net(one); shelf = new Shelf(); w = worker(net, shelf); await w.begin(); w2 = worker(new Net(two), shelf, there); await w2.begin(); net.up = false; net.memory = {};
  check('worker: a second Lantern in another folder leaves the page of the first alone', await w.go(URL0).catch(String) === 'one' && await w2.go(there) === 'two', Object.keys(shelf.all));
  for (var why of ['cut', 'up', 'status', 'full']) {
    net = new Net(two); shelf = new Shelf(); w = worker(new Net(one), shelf); await w.begin(); x = worker(net, shelf);
    if (why === 'up') net.up = false; else if (why === 'full') shelf.full = true; else net[why] = why === 'cut' ? true : 503;
    check('worker: ' + why + ': the old version stays, whole', !await x.begin() && await w.go(URL0) === 'one' && Object.keys(shelf.all).length === 1);
    net.up = true; net.cut = false; net.status = 0; shelf.full = false; net.memory = {}; x = worker(net, shelf);
    check('worker: ' + why + ': and the next try succeeds', await x.begin() && await x.go(URL0) === 'two' && Object.keys(shelf.all).length === 1);
  }
  shelf.all = {}; check('worker: thrown away by the browser: from the internet', await x.go(URL0) === 'two');
}

// ---- host/app.js ----
function win(o) {
  var on = {}, w = Object.assign({ location: { protocol: 'https:', hostname: 'somebody.example.org', search: '' }, navigator: { userAgent: 'x' }, addEventListener: function (n, f) { on[n] = f; }, fire: function (n, e) { if (on[n]) on[n](e); }, matchMedia: function () { return { matches: false }; }, document: { getElementById: function () { return {}; } } }, o);
  return w;
}
async function app() {
  var w = win({}), a = APP.create(w), told = 0, asked = 0, e;
  a.changed = function () { told++; };
  check('app: a page in a browser is nothing special', a.bits() === 0 && !a.native && !a.save('x', []));
  e = { preventDefault: function () { e.held = true; }, prompt: function () { asked++; return Promise.resolve(); } };
  w.fire('beforeinstallprompt', e); check('app: the offer of the browser is held', e.held && a.bits() === 32 && told === 1 && asked === 0);
  a.install(); a.install(); check('app: it is asked for once', asked === 1 && a.bits() === 0);
  w.fire('beforeinstallprompt', e); w.fire('appinstalled', {}); check('app: installed: no offer any more', a.bits() === 0);
  e.prompt = function () { throw new Error('no click'); }; w.fire('beforeinstallprompt', e); a.install(); check('app: an offer that the browser refuses to show stays', a.bits() === 32);
  check('app: started as one', APP.create(win({ location: { protocol: 'https:', hostname: 'a.example.org', search: '?app' } })).bits() === 64 && APP.create(win({ matchMedia: function (q) { return { matches: /standalone/.test(q) }; } })).bits() === 64);
  check('app: an iPhone', APP.create(win({ navigator: { standalone: false, maxTouchPoints: 5 } })).bits() === 128 && APP.create(win({ navigator: { standalone: true, maxTouchPoints: 5 } })).bits() === 64 && APP.create(win({ navigator: { standalone: false, maxTouchPoints: 0 } })).bits() === 0);
  e = 0; APP.create(win({ navigator: { standalone: true, storage: { persist: function () { e++; return Promise.resolve(true); } } } })); APP.create(win({ navigator: { storage: { persist: function () { e += 10; return Promise.resolve(true); } } } }));
  check('app: asks the browser to keep the files, as an app only', e === 1, e);
  // the other side of the channel is what phone/app.smali does
  global.FileReader = global.FileReader || function () { }; FileReader.prototype.readAsDataURL = function (b) { var self = this; b.arrayBuffer().then(function (d) { self.result = 'data:application/octet-stream;base64,' + Buffer.from(d).toString('base64'); self.onload(); }); };
  var got = [], log = [], cur = null, refuse = 0, port = { postMessage: function (m) { setTimeout(function () { log.push(m.slice(0, 5)); say(m); }, 0); } }, big = crypto.randomBytes(1000001), back = 0;
  function answer(t) { setTimeout(function () { port.onmessage({ data: t }); }, 0); }
  function say(m) { if (m.slice(0, 5) === 'save:') { if (refuse) { refuse--; answer('no'); } else { cur = { name: m.slice(5), d: [] }; answer('go'); } } else if (m.slice(0, 5) === 'data:') { cur.d.push(Buffer.from(m.slice(5), 'base64')); answer('more'); } else if (m === 'end') { got.push([cur.name, Buffer.concat(cur.d)]); answer('done'); } }
  w = win({ location: { protocol: 'https:', hostname: 'lantern.localhost', search: '' } }); a = APP.create(w); a.back = function () { back++; };
  check('app: Android', a.native && a.bits() === 64);
  check('app: takes a file before the channel is there', a.save('lantern-home.zip', [big.subarray(0, 7), big.subarray(7)]) && a.save('empty.txt', []));
  w.fire('message', { data: 'something', ports: [{}] }); w.fire('message', { data: 'lantern', ports: [] }); w.fire('message', { data: 'lantern', ports: [port] });
  for (var i = 0; i < 200 && got.length < 2; i++) await wait(10);
  check('app: files arrive whole, one after the other', got.length === 2 && got[0][0] === 'lantern-home.zip' && got[0][1].equals(big) && got[1][0] === 'empty.txt' && got[1][1].length === 0, log);
  check('app: in pieces', log.filter(function (l) { return l === 'data:'; }).length === Math.ceil(big.length / APP.PIECE), log);
  refuse = 1; a.save('unwanted', [big]); a.save('wanted', [Buffer.from('yes')]); for (i = 0; i < 200 && got.length < 3; i++) await wait(10);
  check('app: one that the user did not want is left out', got.length === 3 && got[2][0] === 'wanted' && got[2][1].toString() === 'yes');
  await wait(50); port.onmessage({ data: 'more' }); port.onmessage({ data: 'go' }); port.onmessage({ data: 'back' }); await wait(20);
  check('app: the back button, and answers that nobody asked for', back === 1 && got.length === 3);
}
(async function () {
  files(); await workers(); await app();
  console.log(good + ' of ' + (good + bad) + ' checks of the web site as an app');
  process.exit(bad ? 1 : 0);
})();
