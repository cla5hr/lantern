/*html
<div id="o"><div id="m"><button id="b" onclick="log.push('attr ' + this.id + ' ' + event.type + ' ' + (event === arguments[0]))">B</button></div></div>
<input id="c" type="checkbox"><input id="r1" type="radio" name="r" checked><input id="r2" type="radio" name="r">
<label id="lb">text <input id="lc" type="checkbox"></label>
<details id="det"><summary id="sum">S</summary>body</details>
<a id="h" href="#there">x</a> <a id="js" href="javascript:void(window.jsran = 1)">y</a>
<form id="f"><input name="q" value="1"><button id="go">Go</button><button id="no" type="button">No</button><button id="rs" type="reset">R</button></form>
*/
// Events: order, phases, options, handlers, event classes, clicks and what they do.
var log = [], o = $('#o'), m = $('#m'), b = $('#b');
function rec(name) { return function (e) { log.push(name + e.eventPhase); }; }
function take() { var l = log; log = []; return l; }
o.addEventListener('ping', rec('oc'), true); o.addEventListener('ping', rec('ob')); m.addEventListener('ping', rec('mc'), true); m.addEventListener('ping', rec('mb')); b.addEventListener('ping', rec('b')); b.addEventListener('ping', rec('bc'), true);
window.addEventListener('ping', rec('wc'), true); document.addEventListener('ping', rec('d'));
b.dispatchEvent(new Event('ping', { bubbles: true })); eq('order of phases', take(), ['wc1', 'oc1', 'mc1', 'bc2', 'b2', 'mb3', 'ob3', 'd3']);
b.dispatchEvent(new Event('ping')); eq('without bubbling', take(), ['wc1', 'oc1', 'mc1', 'bc2', 'b2']);
m.addEventListener('ping', function (e) { e.stopPropagation(); }); m.addEventListener('ping', rec('m2')); b.dispatchEvent(new Event('ping', { bubbles: true })); eq('stopPropagation', take(), ['wc1', 'oc1', 'mc1', 'bc2', 'b2', 'mb3', 'm23']);
var e1 = new Event('zap', { bubbles: true, cancelable: true }), at = [];
b.addEventListener('zap', function (e) { at.push(e.target === b, e.currentTarget === b, this === b, e.composedPath().length, e.composedPath()[0] === b, e.composedPath().pop() === window); e.stopImmediatePropagation(); }); b.addEventListener('zap', function () { at.push('no'); }); o.addEventListener('zap', function () { at.push('no'); });
b.dispatchEvent(e1); eq('target and path', at, [true, true, true, 7, true, true]); eq('afterwards', [e1.currentTarget, e1.eventPhase, e1.target === b, e1.composedPath().length], [null, 0, true, 0]);
eq('event', [e1.type, e1.bubbles, e1.cancelable, e1.defaultPrevented, e1.isTrusted, e1.composed, typeof e1.timeStamp], ['zap', true, true, false, false, false, 'number']);
(function () {
  var n = 0, f = function () { n++; }, x = document.createElement('i');
  x.addEventListener('t', f); x.addEventListener('t', f, false); x.addEventListener('t', f, { capture: false }); x.addEventListener('t', f, true); x.dispatchEvent(new Event('t')); eq('duplicates are ignored', n, 2);
  x.removeEventListener('t', f); x.dispatchEvent(new Event('t')); eq('remove needs the same capture', n, 3); x.removeEventListener('t', f, { capture: true }); x.dispatchEvent(new Event('t')); eq('all removed', n, 3);
  x.addEventListener('t', f, { once: true }); x.dispatchEvent(new Event('t')); x.dispatchEvent(new Event('t')); eq('once', n, 4);
  x.addEventListener('t', null); x.addEventListener('p', function (e) { e.preventDefault(); n = e.defaultPrevented; }, { passive: true }); x.dispatchEvent(new Event('p', { cancelable: true })); eq('passive', n, false);
  x.addEventListener('g', function () { x.addEventListener('g', function () { n = 'late'; }); }); x.dispatchEvent(new Event('g')); eq('added while running', n, false);
  x.addEventListener('k', function () { x.removeEventListener('k', k2); }); var k2 = function () { n = 'removed ran'; }; x.addEventListener('k', k2); x.dispatchEvent(new Event('k')); eq('removed while running', n, false);
})();
throws('an event that is running', function () { var err; b.addEventListener('re', function (e) { try { b.dispatchEvent(e); } catch (x) { err = x; } }); b.dispatchEvent(new Event('re')); throw err; }, 'InvalidStateError');
throws('listener of the wrong kind', function () { b.addEventListener('x', 5); }, 'TypeError'); throws('no type', function () { new Event(); }, 'TypeError');
// errors in listeners don't stop the others
window.onerror = function (msg, file, line, col, err) { log.push(msg + '|' + (err && err.message)); return true; };
b.addEventListener('bad', function () { throw new Error('oops'); }); b.addEventListener('bad', function () { log.push('still'); }); b.dispatchEvent(new Event('bad')); eq('error in a listener', take(), ['Uncaught Error: oops|oops', 'still']); window.onerror = null;
window.addEventListener('error', function g(e) { log.push(e.message, e.error === 7, e instanceof ErrorEvent); e.preventDefault(); window.removeEventListener('error', g); }); b.addEventListener('bad2', function () { throw 7; }); b.dispatchEvent(new Event('bad2')); eq('error event', take(), ['Uncaught 7', true, true]);

// on… handlers
b.click(); eq('attribute handler', take(), ['attr b click true']);
b.onclick = function (e) { log.push('prop ' + (this === b) + e.type); }; b.click(); eq('property replaces it', take(), ['prop trueclick']); eq('still the attribute', b.hasAttribute('onclick'), true);
b.onclick = null; b.click(); eq('handler removed', take(), []); b.setAttribute('onclick', 'log.push("again"); return false'); eq('attribute set', typeof b.onclick, 'function'); eq('return false prevents', b.dispatchEvent(new MouseEvent('click', { cancelable: true })), false); take(); b.removeAttribute('onclick'); eq('attribute removed', b.onclick, null);
b.onclick = 5; eq('not a function', b.onclick, null);
b.addEventListener('click', function () { log.push(1); }); b.onclick = function () { log.push('first'); }; b.addEventListener('click', function () { log.push(2); }); b.onclick = function () { log.push('on'); }; b.click(); eq('handler keeps its place', take(), [1, 'on', 2]); b.onclick = null;
(function () { var f = document.createElement('div'); f.innerHTML = '<i onfoo="1" onclick="return this.nodeName + value + title">x</i>'; f.firstChild.title = 'T'; f.firstChild.value = 'V'; eq('scope of attribute handlers', f.firstChild.onclick(), 'IVT'); })();
(function () { var i = document.createElement('i'); i.setAttribute('onclick', 'syntax error here'); window.onerror = function () { log.push('reported'); return true; }; eq('bad handler', i.onclick, null); window.onerror = null; eq('bad handler told', take(), ['reported']); })();
window.onping = 3; eq('body and window share handlers', (function () { document.body.onhashchange = take; var r = window.onhashchange === take; window.onhashchange = null; return r; })(), true);

// event classes
var me = new MouseEvent('click', { clientX: 5, clientY: 6, button: 1, ctrlKey: true, bubbles: true, relatedTarget: b, detail: 2 }); eq('MouseEvent', [me.clientX, me.clientY, me.x, me.button, me.ctrlKey, me.shiftKey, me.bubbles, me.relatedTarget === b, me.detail, me instanceof UIEvent, me.getModifierState('Control')], [5, 6, 5, 1, true, false, true, true, 2, true, true]);
var ke = new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', repeat: true, keyCode: 65 }); eq('KeyboardEvent', [ke.key, ke.code, ke.repeat, ke.keyCode, ke.which, ke.location], ['a', 'KeyA', true, 65, 65, 0]);
var ie = new InputEvent('input', { data: 'x', inputType: 'insertText' }); eq('InputEvent', [ie.data, ie.inputType, ie.isComposing], ['x', 'insertText', false]);
eq('others', [new FocusEvent('focus').relatedTarget, new WheelEvent('wheel', { deltaY: 3 }).deltaY, new ProgressEvent('p', { loaded: 1, total: 2, lengthComputable: true }).loaded, new CustomEvent('c', { detail: 9 }).detail, new PointerEvent('p', { pointerId: 4 }).pointerId, new SubmitEvent('submit').submitter, new HashChangeEvent('h', { newURL: 'n' }).newURL, new PopStateEvent('p', { state: 1 }).state], [null, 3, 1, 9, 4, null, 'n', 1]);
var old = document.createEvent('Event'); old.initEvent('old', true, false); eq('createEvent', [old.type, old.bubbles, old.cancelable], ['old', true, false]); old = document.createEvent('CustomEvent'); old.initCustomEvent('oc', false, true, 'dt'); eq('initCustomEvent', [old.type, old.detail, old.cancelable], ['oc', 'dt', true]); throws('unknown kind', function () { document.createEvent('Nope'); }, 'NotSupportedError'); throws('uninitialised', function () { b.dispatchEvent(document.createEvent('Event')); }, 'InvalidStateError');
eq('returnValue, cancelBubble', (function () { var e = new Event('x', { cancelable: true }); e.returnValue = false; e.cancelBubble = true; return [e.defaultPrevented, e.returnValue, e.cancelBubble, e.srcElement]; })(), [true, false, true, null]);
class Mine extends Event { constructor(x) { super('mine', { bubbles: true }); this.extra = x; } } o.addEventListener('mine', function (e) { log.push(e.extra, e instanceof Mine); }); b.dispatchEvent(new Mine('q')); eq('own event class', take(), ['q', true]);
eq('window.event', (function () { var r; b.addEventListener('we', function (e) { r = window.event === e; }); b.dispatchEvent(new Event('we')); return [r, window.event]; })(), [true, undefined]);

// clicks and their default actions
var c = $('#c'); c.addEventListener('click', function () { log.push('click ' + c.checked); }); c.addEventListener('input', function () { log.push('input'); }); c.addEventListener('change', function () { log.push('change ' + c.checked); });
c.click(); eq('checkbox', take(), ['click true', 'input', 'change true']); c.addEventListener('click', function (e) { e.preventDefault(); }, { once: true }); c.click(); eq('checkbox prevented', [take(), c.checked], [['click false'], true]);
c.disabled = true; c.click(); eq('disabled', [take(), c.checked], [[], true]); c.disabled = false; c.checked = false; eq('setting checked sends nothing', take(), []);
var r1 = $('#r1'), r2 = $('#r2'); r2.click(); eq('radio', [r1.checked, r2.checked], [false, true]); r1.addEventListener('click', function (e) { e.preventDefault(); }); r1.click(); eq('radio prevented', [r1.checked, r2.checked], [false, true]);
$('#lb').click(); eq('label', $('#lc').checked, true); $('#lc').click(); eq('click inside a label counts once', $('#lc').checked, false);
$('#sum').click(); eq('details', $('#det').open, true); $('#sum').click(); eq('details closed', $('#det').open, false);
b.dispatchEvent(new MouseEvent('click', { bubbles: true })); take();
$('#h').click(); eq('fragment link', location.hash, '#there'); $('#js').click();
var f = $('#f'); f.addEventListener('submit', function (e) { log.push('submit ' + (e.submitter && e.submitter.id)); e.preventDefault(); }); f.addEventListener('reset', function () { log.push('reset'); });
$('#go').click(); $('#no').click(); eq('submit button', take(), ['submit go']); f.q.value = 'changed'; $('#rs').click(); eq('reset button', [take(), f.q.value], [['reset'], '1']); f.requestSubmit(); eq('requestSubmit', take(), ['submit null']);
f.submit();                                      // no event
// prints: [go GET http://site.example/dir/page.html?q=1]
eq('submit() sends no event', take(), []);

setTimeout(function () {
  eq('javascript: link', window.jsran, 1);
  // focus
  log = []; var q = f.q; ['focus', 'blur', 'focusin', 'focusout'].forEach(function (t) { q.addEventListener(t, function (e) { log.push(t + e.bubbles); }); });
  q.focus(); eq('activeElement', document.activeElement === q || document.activeElement === document.body, true);
}, 5);
var loads = []; document.addEventListener('DOMContentLoaded', function () { loads.push('dcl ' + document.readyState); }); window.addEventListener('load', function (e) { loads.push('load ' + document.readyState + (e.target === document)); setTimeout(function () { eq('loading', loads, ['dcl interactive', 'load completetrue', 'onload']); }, 0); }); window.onload = function () { loads.push('onload'); }; eq('while loading', document.readyState, 'loading');

// rejected promises nobody listens to
// prints: error: Uncaught (in promise) 42
var lost = []; addEventListener('unhandledrejection', function (e) { lost.push(e.reason, e.promise instanceof Promise, e.type); if (e.reason !== 42) e.preventDefault(); });
Promise.reject('quiet'); Promise.reject(42); Promise.reject('caught').catch(function () {}); (async function () { throw 'async'; })(); setTimeout(function () { eq('unhandledrejection', lost, ['quiet', true, 'unhandledrejection', 42, true, 'unhandledrejection', 'async', true, 'unhandledrejection']); }, 5);
