/*html
<div id="d"><p id="p">text</p></div><div id="far" style="position:absolute;top:5000px;left:0;width:10px;height:10px"></div><div id="z" style="width:100px;height:20px"></div>
<table id="t"><tr><td>1</td></tr></table><dialog id="dl"><form method="dialog"><button id="ok" value="yes">OK</button></form></dialog><details id="de"><summary id="su">S</summary>x</details>
*/
// Observers, custom elements, tables, dialogs, media stand-ins and other rarely used members.
var step = Promise.resolve(), d = $('#d'), p = $('#p');
function wait(ms) { return new Promise(function (y) { setTimeout(y, ms); }); }
function then(f) { step = step.then(f).catch(function (e) { ok('no error: ' + e, false); }); }

// MutationObserver
var recs = [], mo = new MutationObserver(function (l, o) { eq('this', [this === mo, o === mo], [true, true]); recs = recs.concat(l); });
throws('nothing to watch', function () { mo.observe(d, {}); }, 'TypeError'); throws('no node', function () { mo.observe({}, { childList: true }); }, 'TypeError');
mo.observe(d, { childList: true, subtree: true, attributes: true, attributeOldValue: true, characterData: true, characterDataOldValue: true });
then(function () {
  p.className = 'a'; p.className = 'b'; p.firstChild.data = 'new'; var i = document.createElement('i'); d.insertBefore(i, p); d.removeChild(i); p.setAttribute('class', 'b'); eq('later', recs.length, 0); return null;
});
then(function () {
  eq('records', recs.map(function (r) { return r.type + ' ' + (r.target.id || r.target.nodeName) + ' ' + r.attributeName + ' ' + r.oldValue + ' ' + r.addedNodes.length + r.removedNodes.length; }), ['attributes p class null 00', 'attributes p class a 00', 'characterData #text null text 00', 'childList d null null 10', 'childList d null null 01', 'attributes p class b 00']);
  eq('siblings', [recs[3].nextSibling === p, recs[3].previousSibling, recs[3].addedNodes[0].nodeName, recs[0] instanceof MutationRecord], [true, null, 'I', true]); recs = [];
  p.title = 'x'; var t = mo.takeRecords(); eq('takeRecords', [t.length, mo.takeRecords().length], [1, 0]); mo.disconnect(); p.title = 'y'; return wait(1);
});
then(function () { eq('disconnected', recs.length, 0); mo.observe(d, { attributes: true, attributeFilter: ['title'] }); d.lang = 'x'; d.title = 't'; p.title = 'not me'; return wait(1); });
then(function () { eq('filter', recs.map(function (r) { return r.attributeName + r.oldValue; }), ['titlenull']); mo.disconnect(); recs = []; mo.observe(d, { childList: true }); d.innerHTML = '<b>1</b>2'; return wait(1); });
then(function () { eq('innerHTML is one step', recs.reduce(function (n, r) { return [n[0] + r.addedNodes.length, n[1] + r.removedNodes.length]; }, [0, 0]), [2, 1]); mo.disconnect(); });

// sizes and visibility
var ro = [], io = [];
then(function () { var o = new ResizeObserver(function (l) { ro.push(l[0].contentRect.width, l[0].target.id, l[0].borderBoxSize[0].blockSize); }); o.observe($('#z')); return wait(80).then(function () { eq('first size', ro, [100, 'z', 20]); $('#z').style.width = '50px'; return wait(80); }).then(function () { eq('new size', ro.slice(3), [50, 'z', 20]); o.disconnect(); $('#z').style.width = '70px'; return wait(60); }).then(function () { eq('no more', ro.length, 6); }); });
then(function () { var o = new IntersectionObserver(function (l) { l.forEach(function (e) { io.push(e.target.id, e.isIntersecting, e.intersectionRatio); }); }); o.observe($('#z')); o.observe($('#far')); return wait(100).then(function () { eq('seen', io, ['z', true, 1, 'far', false, 0]); io = []; scrollTo(0, 5000); return wait(120); }).then(function () { ok('now the other', io.join() === 'far,true,1' || io.indexOf('far') >= 0 && io[io.indexOf('far') + 1] === true); scrollTo(0, 0); o.disconnect(); }); });

// custom elements
var life = [];
class Tag extends HTMLElement { constructor() { super(); life.push('new'); } static get observedAttributes() { return ['a']; } connectedCallback() { life.push('in ' + this.isConnected); } disconnectedCallback() { life.push('out'); } attributeChangedCallback(n, o, v) { life.push(n + ' ' + o + ' ' + v); } get twice() { return this.getAttribute('a') + this.getAttribute('a'); } }
then(function () {
  var early = document.createElement('x-tag'); early.setAttribute('a', '0'); d.append(early); ok('not yet', !(early instanceof Tag)); var when = customElements.whenDefined('x-tag');
  customElements.define('x-tag', Tag); eq('upgrade', [life, early instanceof Tag, early.twice], [['new', 'a null 0', 'in true'], true, '00']); life = [];
  var e = document.createElement('x-tag'); eq('create', [life, e instanceof Tag, e.localName], [['new'], true, 'x-tag']); e.setAttribute('a', '1'); e.setAttribute('b', '1'); d.append(e); e.remove(); e.removeAttribute('a'); eq('life', life, ['new', 'a null 1', 'in true', 'out', 'a 1 null']);
  life = []; d.insertAdjacentHTML('beforeend', '<x-tag a="5"></x-tag>'); eq('from html', life, ['new', 'a null 5', 'in true']); eq('new Tag', [new Tag().nodeName, customElements.get('x-tag') === Tag, customElements.get('y-tag')], ['X-TAG', true, undefined]);
  throws('bad name', function () { customElements.define('nodash', class extends HTMLElement {}); }, 'SyntaxError'); throws('twice', function () { customElements.define('x-tag', class extends HTMLElement {}); }, 'NotSupportedError'); throws('not defined', function () { new (class extends HTMLElement {})(); }, 'TypeError'); return when;
});
then(function (c) { eq('whenDefined', c === Tag, true); });

// tables
then(function () {
  var t = $('#t'), r = t.insertRow(); eq('insertRow', [t.rows.length, r.rowIndex, r.sectionRowIndex, r.parentNode === t.tBodies[0]], [2, 1, 1, true]); var c = r.insertCell(); c.textContent = 'c'; r.insertCell(0).textContent = 'b'; eq('cells', [r.cells.length, r.cells[1] === c, c.cellIndex, r.textContent, c.colSpan], [2, true, 1, 'bc', 1]);
  r.deleteCell(-1); eq('deleteCell', r.cells.length, 1); t.insertRow(0); eq('first', [t.rows[1].textContent, t.rows.length], ['1', 3]); t.deleteRow(0); eq('deleteRow', t.rows.length, 2); throws('no such row', function () { t.deleteRow(9); }, 'IndexSizeError');
  var h = t.createTHead(); eq('thead', [t.tHead === h, t.createTHead() === h, t.firstChild === h, t.createCaption() === t.caption, t.firstChild === t.caption, t.createTFoot() === t.lastChild], [true, true, true, true, true, true]); t.deleteTHead(); t.deleteCaption(); eq('gone', [t.tHead, t.caption], [null, null]); t.createTBody(); eq('bodies', t.tBodies.length, 2);
});

// dialogs and details
then(function () {
  var g = $('#dl'), log = []; g.onclose = function () { log.push('close ' + g.returnValue); }; g.oncancel = function () { log.push('cancel'); }; eq('closed', [g.open, g.returnValue, getComputedStyle(g).display], [false, '', 'none']); g.show(); eq('show', [g.open, g.hasAttribute('open'), getComputedStyle(g).display], [true, true, 'block']); g.close('v'); eq('close', [g.open, g.returnValue], [false, 'v']);
  g.showModal(); throws('open already', function () { var x = document.createElement('dialog'); x.showModal(); }, 'InvalidStateError'); return wait(5).then(function () { eq('event', log, ['close v']); $('#ok').click(); return wait(5); }).then(function () { eq('its button closes it', [g.open, log], [false, ['close v', 'close yes']]); });
});
then(function () { var x = $('#de'), n = 0; x.addEventListener('toggle', function (e) { n++; }); $('#su').click(); eq('details', x.open, true); x.open = false; x.open = true; return wait(20).then(function () { ok('toggle', n >= 1); }); });

// media, animation, shapes: enough to keep pages going
then(function () { var a = new Audio(), v = document.createElement('video'); eq('audio', [a.paused, a.volume, a.muted, a.loop, a.canPlayType('audio/mpeg'), a instanceof HTMLAudioElement, a instanceof HTMLMediaElement, a.nodeName], [true, 1, false, false, 'maybe', true, true, 'AUDIO']); a.volume = 0.5; eq('volume', a.volume, 0.5); throws('volume 2', function () { a.volume = 2; }, 'IndexSizeError'); v.width = 30; eq('video', [v.videoWidth, v.getAttribute('width'), v.ended], [0, '30', false]); var q = a.play(); ok('play gives a promise', q && typeof q.then === 'function'); return q.then(function () {}, function () {}); });
then(function () { var a = d.animate([{ opacity: 0 }, { opacity: 1 }], 10); return a.finished.then(function () { ok('animate', true); }); });
then(function () { var m = new DOMMatrix([1, 0, 0, 1, 5, 6]), q = m.transformPoint(new DOMPoint(1, 2)); eq('matrix', [q.x, q.y, m.e, m.isIdentity, m.multiply(new DOMMatrix([2, 0, 0, 2, 0, 0])).a], [6, 8, 5, false, 2]); eq('CSS', [CSS.escape('1a b'), CSS.supports('color', 'red'), CSS.supports('color', 'nonsense'), CSS.supports('(display: flex)')], ['\\31 a\\ b', true, false, true]); var r = new DOMRect(1, 2, 3, 4); eq('rect', [r.right, r.bottom, r.left], [4, 6, 1]); });
then(function () { return new Promise(function (y) { requestIdleCallback(function (l) { ok('idle', typeof l.timeRemaining() === 'number' && l.didTimeout === false); y(); }); }); });
then(function () { performance.mark('a'); performance.mark('b'); performance.measure('m', 'a', 'b'); eq('marks', [performance.getEntriesByType('mark').length, performance.getEntriesByName('m')[0].duration >= 0], [2, true]); return document.fonts.ready; }); then(function () { ok('fonts', document.fonts.status === 'loaded'); });
eq('missing on purpose', [typeof indexedDB, typeof Worker, typeof SharedWorker, typeof WebGL2RenderingContext, 'serviceWorker' in navigator], ['undefined', 'undefined', 'undefined', 'undefined', false]); eq('there since 1.4', [typeof WebGLRenderingContext, typeof WebAssembly], ['function', 'object']);
