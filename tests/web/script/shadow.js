/*html
<style>p { color: rgb(1, 1, 1) } #h { position: absolute; left: 0; top: 0; width: 200px } b { color: rgb(9, 9, 9) }</style>
<div id="h"><b id="one">one</b><i id="two" slot="x">two</i> loose</div><div id="dec"><template shadowrootmode="open"><style>em { color: rgb(7, 7, 7) }</style><em id="inner">declared</em><slot></slot></template><u>light</u></div><div id="box"></div><img id="im">
*/
// Shadow trees: attachShadow, slots, styles that stay inside, events that leave or don't, focus, custom elements, made sheets.
var h = $('#h'), one = $('#one'), two = $('#two');
function col(n) { return getComputedStyle(n).color; }
var r = h.attachShadow({ mode: 'open' }); eq('root', [r instanceof ShadowRoot, r instanceof DocumentFragment, r.host === h, r.mode, h.shadowRoot === r, r.nodeType, r.parentNode, r.isConnected, r.getRootNode() === r, r.getRootNode({ composed: true }) === document, String(r)], [true, true, true, 'open', true, 11, null, true, true, true, '[object ShadowRoot]']);
throws('only one', function () { h.attachShadow({ mode: 'open' }); }, 'NotSupportedError'); throws('not every element', function () { $('#im').attachShadow({ mode: 'open' }); }, 'NotSupportedError'); throws('a mode is needed', function () { $('#box').attachShadow({}); }, 'TypeError');
r.innerHTML = '<style>p { color: rgb(2, 2, 2) } :host { border-left: 5px solid } ::slotted(b) { color: rgb(3, 3, 3) }</style><p id="p">in <button id="k">k</button><slot></slot></p><slot name="x" id="sx"><s>fall back</s></slot><slot name="none" id="sn"><s id="fb">fall back</s></slot>';
var p = r.getElementById('p'), k = r.querySelector('#k'), sx = r.querySelector('#sx'), s0 = r.querySelector('slot:not([name])'), sn = r.querySelector('#sn');
eq('hidden from outside', [document.getElementById('p'), document.querySelector('#k'), h.querySelector('p'), h.contains(p), document.contains(p), h.children.length, h.innerHTML.indexOf('fall back'), p.closest('#h'), r.firstChild.parentNode === r, p.getRootNode() === r], [null, null, null, false, false, 2, -1, null, true, true]);
eq('styles', [col(p), col($('#h')) !== '', col(one), getComputedStyle(h).borderLeftWidth], ['rgb(2, 2, 2)', true, 'rgb(9, 9, 9)', '5px']); var q = document.createElement('p'); $('#box').append(q); eq('outside untouched', col(q), 'rgb(1, 1, 1)');
eq('slots', [s0.assignedNodes().map(function (n) { return n.nodeName; }), s0.assignedElements().length, sx.assignedNodes()[0] === two, one.assignedSlot === s0, sn.assignedNodes().length, sn.assignedNodes({ flatten: true })[0].id, two.firstChild.assignedSlot], [['B', '#text'], 1, true, true, 0, 'fb', null]);
ok('laid out', one.getBoundingClientRect().width > 0 && k.getBoundingClientRect().width > 0 && sn.firstChild.getBoundingClientRect().width > 0 && sx.firstChild.getBoundingClientRect().width === 0);
// events
var log = []; function hear(name, t, type, cap) { t.addEventListener(type, function (e) { log.push(name + ':' + (e.target === h ? 'host' : e.target.id || e.target.nodeName) + ':' + e.eventPhase); }, cap); }
[['doc', document], ['h', h], ['r', r], ['p', p], ['k', k]].forEach(function (x) { hear(x[0], x[1], 'zap'); }); hear('h!', h, 'zap', true);
k.dispatchEvent(new Event('zap', { bubbles: true, composed: true })); eq('composed', log, ['h!:host:2', 'k:k:2', 'p:k:3', 'r:k:3', 'h:host:2', 'doc:host:3']); log = [];
k.dispatchEvent(new Event('zap', { bubbles: true })); eq('not composed', log, ['k:k:2', 'p:k:3', 'r:k:3']); log = [];
k.dispatchEvent(new Event('zap', { composed: true })); eq('composed, no bubbles', log, ['h!:host:2', 'k:k:2', 'h:host:2']); log = [];
one.dispatchEvent(new Event('zap', { bubbles: true })); eq('through a slot', log, ['h!:one:1', 'p:one:3', 'r:one:3', 'h:one:3', 'doc:one:3']); log = [];
var path; h.addEventListener('zap2', function (e) { path = e.composedPath(); }); k.dispatchEvent(new Event('zap2', { composed: true })); eq('composedPath', path.map(function (n) { return n === window ? 'window' : n.id || n.nodeName; }).join(' '), 'k p #document-fragment h BODY HTML #document window');
var ev = new Event('zap3', { bubbles: true, composed: true }); k.dispatchEvent(ev); eq('afterwards', [ev.target === h, ev.currentTarget, ev.composedPath().length], [true, null, 0]);
var clicks = []; document.addEventListener('click', function (e) { clicks.push(e.target.id + (e.composed ? '+' : '-')); }); k.click(); eq('click', clicks, ['h+']);
var over = []; h.addEventListener('mouseover', function (e) { over.push('h'); }); r.addEventListener('mouseover', function (e) { over.push('r'); }); p.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, composed: true, relatedTarget: k })); p.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, composed: true, relatedTarget: document.body })); eq('moved about inside', over, ['r', 'r', 'h']);
// focus
k.focus(); eq('focus', [document.activeElement === h, r.activeElement === k, h.matches(':focus-within')], [true, true, true]); k.blur(); eq('blur', [document.activeElement === document.body, r.activeElement], [true, null]);
// closed
var c = document.createElement('div'), cr = c.attachShadow({ mode: 'closed' }); $('#box').append(c); cr.innerHTML = '<a id="ca">x</a><slot></slot>'; c.append('t'); eq('closed', [c.shadowRoot, cr.mode, c.firstChild.assignedSlot], [null, 'closed', null]);
c.addEventListener('zap2', function (e) { path = e.composedPath(); }); cr.firstChild.dispatchEvent(new Event('zap2', { composed: true })); eq('closed path', path[0] === c, true);
// from the markup
var d = $('#dec'); eq('declared', [!!d.shadowRoot, d.shadowRoot && d.shadowRoot.querySelector('em').textContent, d.children.length, col(d.shadowRoot.querySelector('em'))], [true, 'declared', 1, 'rgb(7, 7, 7)']); var again = d.attachShadow({ mode: 'open' }); eq('taken over', [again === d.shadowRoot, again.childNodes.length], [true, 0]); throws('only once', function () { d.attachShadow({ mode: 'open' }); }, 'NotSupportedError');
throws('host into itself', function () { r.append(h); }, 'HierarchyRequestError');
// custom elements with a tree of their own, made before they are in the page
var life = [];
class Card extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }).innerHTML = '<style>h4 { color: rgb(5, 5, 5) }</style><h4><slot name="title"></slot></h4><x-dot></x-dot><slot></slot>'; } connectedCallback() { life.push('card'); } disconnectedCallback() { life.push('card gone'); } }
class Dot extends HTMLElement { connectedCallback() { life.push('dot ' + (this.getRootNode() instanceof ShadowRoot)); } disconnectedCallback() { life.push('dot gone'); } }
customElements.define('x-dot', Dot); customElements.define('x-card', Card); $('#box').innerHTML = '<x-card id="cd"><b slot="title">T</b>text</x-card>'; var cd = $('#cd'); eq('custom', [life, col(cd.shadowRoot.querySelector('h4')), cd.querySelector('b').assignedSlot.name], [['dot true', 'card'], 'rgb(5, 5, 5)', 'title']); cd.remove(); eq('gone', life.slice(2), ['card gone', 'dot gone']); $('#box').append(cd); eq('back', col(cd.shadowRoot.querySelector('h4')), 'rgb(5, 5, 5)');
// sheets made by scripts
var sh = new CSSStyleSheet(); sh.replaceSync('h4 { color: rgb(6, 6, 6) } i { color: rgb(8, 8, 8) }'); cd.shadowRoot.adoptedStyleSheets = [sh]; eq('adopted', [col(cd.shadowRoot.querySelector('h4')), cd.shadowRoot.adoptedStyleSheets[0] === sh, sh.cssRules.length, col(two) !== 'rgb(8, 8, 8)', sh.ownerNode], ['rgb(6, 6, 6)', true, 2, true, null]);
sh.cssRules[0].style.color = 'rgb(66, 6, 6)'; eq('changed rule', col(cd.shadowRoot.querySelector('h4')), 'rgb(66, 6, 6)'); sh.insertRule('h4 { color: rgb(67, 6, 6) }', 2); eq('new rule', col(cd.shadowRoot.querySelector('h4')), 'rgb(67, 6, 6)');
document.adoptedStyleSheets.push(sh); eq('for the document too', [col(two), document.adoptedStyleSheets.length], ['rgb(8, 8, 8)', 1]); document.adoptedStyleSheets = []; ok('and no longer', col(two) !== 'rgb(8, 8, 8)'); throws('not a sheet', function () { document.adoptedStyleSheets = [1]; }, 'TypeError'); throws('not a made one', function () { document.adoptedStyleSheets = [document.styleSheets[0]]; }, 'NotAllowedError');
// slotchange, then the end
var sc = []; r.addEventListener('slotchange', function (e) { sc.push(e.target.id || 'plain'); }); one.slot = 'x'; h.append(document.createElement('u'));
Promise.resolve().then(function () { return new Promise(function (y) { setTimeout(y, 5); }); }).then(function () { eq('slotchange', sc.sort(), ['plain', 'sx']); eq('moved', [sx.assignedNodes().length, s0.assignedElements()[0].nodeName], [2, 'U']); });
