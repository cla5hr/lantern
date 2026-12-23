/*html
<a id="named" name="nm">x</a><p id="target" style="margin-top:3000px">far</p><iframe name="fr"></iframe>
*/
// The window: names, location, history, timers, storage, cookies, console, dialogs, navigator, screen.
eq('window', [window === self, window.window === window, top === window, parent === window, frames === window, globalThis === window, String(window), window instanceof Window, window instanceof EventTarget, this === window], [true, true, true, true, true, true, '[object Window]', true, true, true]);
var glob = 5; eq('globals', [window.glob, 'glob' in window, delete window.glob, typeof undefinedThing, named.id, window.target.id, window.nothing], [5, true, false, 'undefined', 'named', 'target', undefined]);
eq('sizes', [innerWidth, innerHeight, outerWidth >= innerWidth, devicePixelRatio, scrollX, pageYOffset, screen.width >= 800, screen.colorDepth], [800, 600, true, 1, 0, 0, true, 24]);
eq('opener', [opener, closed, name, isSecureContext, origin, typeof indexedDB, 'indexedDB' in window], [null, false, '', false, 'http://site.example', 'undefined', false]);

// location
var L = location; eq('location', [L.href, L.protocol, L.host, L.hostname, L.port, L.pathname, L.search, L.hash, L.origin, String(L), document.URL, document.documentURI, document.location === L, document.domain], ['http://site.example/dir/page.html?q=1#frag', 'http:', 'site.example', 'site.example', '', '/dir/page.html', '?q=1', '#frag', 'http://site.example', L.href, L.href, L.href, true, 'site.example']);
eq('document', [document.title, document.readyState, document.characterSet, document.contentType, document.compatMode, document.hidden, document.visibilityState, document.referrer, document.defaultView === window, document.scrollingElement === document.documentElement, document.hasFocus() === true || document.hasFocus() === false, document.doctype.name], ['Test', 'loading', 'UTF-8', 'text/html', 'CSS1Compat', false, 'visible', '', true, true, true, 'html']);
document.title = '  New \n title '; eq('title', [document.title, $('title').textContent], ['New title', '  New \n title ']);

// history
var len = history.length, pops = []; addEventListener('popstate', function (e) { pops.push(e.state, L.search); }); addEventListener('hashchange', function (e) { pops.push('hash ' + e.oldURL.split('#')[1] + ' ' + e.newURL.split('#')[1]); });
history.pushState({ n: 1, l: [1, 2] }, '', '?q=2'); eq('pushState', [L.href, history.length, history.state], ['http://site.example/dir/page.html?q=2', len + 1, { n: 1, l: [1, 2] }]); history.replaceState({ n: 2 }, '', '/dir/other'); eq('replaceState', [L.pathname, history.length, history.state.n], ['/dir/other', len + 1, 2]);
throws('another site', function () { history.pushState(null, '', 'http://other.example/'); }, 'SecurityError'); throws('state that can not be copied', function () { history.pushState(function () {}, ''); }, 'DataCloneError'); eq('scrollRestoration', history.scrollRestoration, 'auto');

// timers, one after the other
var step = Promise.resolve(), log = [], n = 0, dead, iv, t0;
function wait(ms) { return new Promise(function (y) { setTimeout(y, ms); }); }
function then(f) { step = step.then(f).catch(function (e) { ok('no error: ' + e, false); }); }
ok('performance', performance.now() > 0 && performance.timeOrigin > 1e12 && Math.abs(Date.now() - performance.timeOrigin - performance.now()) < 5000);
then(function () { return wait(1); }); then(function () {
  setTimeout(function (a, b) { log.push('t0' + a + b); }, 0, 1, 2); setTimeout('log.push("text")', 1); queueMicrotask(function () { log.push('micro'); }); Promise.resolve().then(function () { log.push('then'); });
  dead = setTimeout(function () { log.push('never'); }, 1); clearTimeout(dead); clearTimeout(12345); clearTimeout(); ok('ids', typeof dead === 'number' && dead > 0); iv = setInterval(function () { if (++n === 3) { clearInterval(iv); log.push('i3'); } }, 2);
  return new Promise(function (y) { var t = 0; (function look() { if (n === 3 || ++t > 40) wait(20).then(y); else setTimeout(look, 20); })(); }); }); then(function () { eq('timers', log, ['micro', 'then', 't012', 'text', 'i3']); eq('interval stopped', n, 3); t0 = performance.now(); return wait(30); });
then(function () { ok('waited', performance.now() - t0 >= 29); ok('not for ever', performance.now() - t0 < 3000); return new Promise(function (y) { requestAnimationFrame(function (t) { requestAnimationFrame(function (t2) { ok('frames go on', t2 >= t && t > 0); y(); }); }); cancelAnimationFrame(requestAnimationFrame(function () { ok('cancelled frame', false); })); }); });
then(function () { history.back(); return wait(40); }); then(function () { eq('back', [pops, L.search, history.state], [[null, '?q=1'], '?q=1', null]); pops = []; history.forward(); return wait(40); }); then(function () { eq('forward', [pops[0].n, L.pathname, history.state.n], [2, '/dir/other', 2]); history.go(-1); return wait(40); });
then(function () { pops = []; L.hash = 'two'; eq('hash', [L.hash, L.href, history.length], ['#two', 'http://site.example/dir/page.html?q=1#two', len + 1]); return wait(40); }); then(function () { eq('hashchange', pops.filter(function (x) { return x === 'hash frag two'; }).length, 1); L.hash = '#two'; return wait(20); }); then(function () { eq('same hash: nothing', pops.filter(function (x) { return String(x).indexOf('hash') === 0; }).length, 1); });

// storage
localStorage.clear(); eq('empty', [localStorage.length, localStorage.getItem('x'), localStorage.x, localStorage.key(0)], [0, null, undefined, null]);
localStorage.setItem('k', 'v'); localStorage.other = 7; localStorage['a b'] = 'ü\n"'; eq('storage', [localStorage.length, localStorage.k, localStorage.getItem('other'), localStorage['a b'], Object.keys(localStorage).sort().join(), 'k' in localStorage, 'zip' in localStorage, JSON.stringify(localStorage).length > 10], [3, 'v', '7', 'ü\n"', 'a b,k,other', true, false, true]);
localStorage.removeItem('k'); delete localStorage.other; eq('removed', [localStorage.length, localStorage.k, localStorage.other], [1, undefined, undefined]); localStorage.setItem('getItem', 'x'); eq('methods stay', [typeof localStorage.getItem, localStorage.getItem('getItem')], ['function', 'x']); sessionStorage.s = 1; eq('session', [sessionStorage.length, sessionStorage.s, localStorage.s, sessionStorage instanceof Storage], [1, '1', undefined, true]);
throws('too much', function () { localStorage.big = 'x'.repeat(6e6); }, 'QuotaExceededError');

// cookies
document.cookie = 'a=1'; document.cookie = 'b=two words; path=/'; document.cookie = 'gone=1; max-age=0'; document.cookie = 'far=1; domain=other.example'; document.cookie = 'sub=1; path=/elsewhere'; eq('cookies', document.cookie.split('; ').sort(), ['a=1', 'b=two words']); document.cookie = 'a=; expires=Thu, 01 Jan 1970 00:00:00 GMT'; eq('expired', document.cookie, 'b=two words'); eq('cookieEnabled', navigator.cookieEnabled, true);

// console: %-forms, tables of values, counts
// prints: a 1 [1, 2] {x: 1}
// prints: warning: w
// prints: error: e
// prints: 5 of 7 px 100%
console.log('a', 1, [1, 2], { x: 1 }); console.warn('w'); console.error('e'); console.log('%d of %i %s 100%%', 5.7, '7', 'px'); console.debug(); console.assert(true, 'no');
// prints: error: Assertion failed: yes
// prints: n: 1
// prints: n: 2
// prints: g
// prints: {}
console.assert(false, 'yes'); console.count('n'); console.count('n'); console.group('g'); console.groupEnd(); console.time('t'); console.dir({}); console.trace; console.clear;

// dialogs: the test answers "yes" and adds "!" to the default
// prints: [alert hi]
// prints: [confirm sure?]
// prints: [prompt who]
eq('dialogs', [alert('hi'), confirm('sure?'), prompt('who', 'me')], [undefined, true, 'me!']);

eq('navigator', [navigator.onLine, navigator.language, navigator.languages[0], typeof navigator.userAgent, navigator.userAgent === navigator.appVersion || navigator.userAgent.length > 5, navigator.hardwareConcurrency >= 1, navigator.webdriver, navigator.maxTouchPoints, navigator instanceof Navigator], [true, 'en-US', 'en-US', 'string', true, true, false, 0, true]); ok('no names of others', !/Chrome|Firefox|Safari/.test(navigator.userAgent) || /Moth/.test(navigator.userAgent));
eq('btoa', [btoa('Hello'), atob('SGVsbG8='), btoa('')], ['SGVsbG8=', 'Hello', '']); throws('btoa wide', function () { btoa('ü€'); }, 'InvalidCharacterError'); throws('atob bad', function () { atob('*'); }, 'InvalidCharacterError');
var rnd = new Uint8Array(32); ok('getRandomValues', crypto.getRandomValues(rnd) === rnd && rnd.some(function (x) { return x; })); ok('randomUUID', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(crypto.randomUUID())); throws('floats', function () { crypto.getRandomValues(new Float32Array(1)); }, 'TypeMismatchError');
eq('matchMedia', [matchMedia('(min-width: 700px)').matches, matchMedia('(max-width: 700px)').matches, matchMedia('print').matches, matchMedia('(min-width:700px)').media], [true, false, false, '(min-width:700px)']); eq('screen', [screen instanceof Screen, screen.availWidth <= screen.width], [true, true]);

// scrolling
scrollTo(0, 500); eq('scrollTo', [scrollY, document.documentElement.scrollTop], [500, 500]); scrollBy(0, -100); eq('scrollBy', pageYOffset, 400); scrollTo({ top: 50 }); eq('with options', scrollY, 50); scrollTo(0, 1e9); ok('not past the end', scrollY > 2000 && scrollY <= document.documentElement.scrollHeight - 600); $('#target').scrollIntoView(); ok('scrollIntoView', $('#target').getBoundingClientRect().top >= -1 && $('#target').getBoundingClientRect().top < 600); scrollTo(0, 0);
eq('structuredClone', [structuredClone({ a: [1, { b: 2 }], d: new Date(5) }).d.getTime(), structuredClone(new Map([[1, 2]])).get(1)], [5, 2]); throws('functions stay', function () { structuredClone(function () {}); }, 'DataCloneError');
var got = []; addEventListener('message', function (e) { got.push(e.data.x, e.origin, e.source === window); }); postMessage({ x: 3 }, '*'); then(function () { eq('postMessage', got.slice(0, 3), [3, 'http://site.example', true]); });
var mc = new MessageChannel(); mc.port1.onmessage = function (e) { got.push('port ' + e.data); }; mc.port2.postMessage('hey'); then(function () { ok('ports', got.indexOf('port hey') >= 0); });
