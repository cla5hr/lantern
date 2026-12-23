'use strict';
// Random scripts must never bring the page down: random surgery on the tree with checks of its links, then every
// member of every class called with random objects and arguments. Runs with memory checks.
// node tests/web/dom_fuzz.test.js [ROUNDS] [FIRST SEED] [fast]
var S = require('./script.js'), a = process.argv.slice(2), rounds = +a[0] || 6, first = +a[1] || 1, check = a.indexOf('fast') < 0;
var COMMON = 'var seed = SEED, bad = 0; function R(n) { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; var t = Math.imul(seed ^ seed >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) % n; } function P(l) { return l[R(l.length)]; }\n';
function surgery() {
  var tags = 'div p span b i a table tbody tr td ul li select option optgroup form input button textarea template svg canvas img script style details summary dialog label fieldset legend h1 pre br x-a'.split(' ');
  var html = ['', 'x', '<b>1</b>2', '<table><tr><td>a<td>b</table>', '<p>a<p>b', '<ul><li>1<li>2<ul><li>3</ul></ul>', '<select><option>1<option selected>2</select>', '<form id=f1><input name=q><input type=radio name=r checked></form>', '<div id=dup class="a b"><span id=dup>s</span></div>', '<template><i>t</i></template>', '<svg><path d="M0 0L5 5"/><foreignObject><p>x</p></foreignObject></svg>', '<x-a at=1><x-a></x-a></x-a>', '<!--c-->t<style>p{color:red}</style>', '</p></div>&amp;<b><i></b></i>', '<a href="#x">l</a><img src="data:,x">'];
  var sels = ['*', 'p', '#dup', '.a', 'div > p', 'p + p', ':not(b)', 'li:nth-child(2n+1)', '[class]', 'x-a', ':checked', 'a:hover', 'div :first-child', 'td, th'];
  customElements.define('x-a', class extends HTMLElement { static get observedAttributes() { return ['at']; } connectedCallback() { if (R(4) === 0) this.remove(); else if (R(6) === 0) this.append('c'); } disconnectedCallback() { if (R(5) === 0 && all.length) this.textContent = 'gone'; } attributeChangedCallback() { if (R(5) === 0 && this.parentNode) this.parentNode.append('x'); } });
  var all = [document.body, document.documentElement, document.head], lists = [], ranges = [], obs = new MutationObserver(function (l) { l.forEach(function (r) { r.target.nodeName; r.addedNodes.length; }); });
  function N() { var n = P(all); return n; }
  function keep(n) { if (n && n.nodeType) { if (all.length > 220) all[3 + R(all.length - 3)] = n; else all.push(n); } return n; }
  var ops = [
    function () { keep(document.createElement(P(tags))); }, function () { keep(document.createTextNode('t' + R(99))); }, function () { keep(document.createComment('c')); }, function () { keep(document.createDocumentFragment()); }, function () { keep(document.createElementNS(P(['http://www.w3.org/2000/svg', null, 'urn:x']), P(['g', 'path', 'q:z']))); },
    function () { N().appendChild(N()); }, function () { var p = N(); p.insertBefore(N(), P([null, p.firstChild, p.lastChild, N()])); }, function () { N().append(N(), 'txt', N()); }, function () { N().prepend(N(), N()); }, function () { N().before(N(), 'b'); }, function () { N().after(N()); }, function () { N().replaceWith(N(), 'r'); }, function () { N().replaceChildren(N(), N()); },
    function () { var n = N(); if (n.parentNode && n !== document.body && n !== document.documentElement) n.parentNode.removeChild(n); }, function () { var n = N(); if (n !== document.documentElement) n.remove(); }, function () { var p = N(); if (p.firstChild) p.replaceChild(N(), p.firstChild); },
    function () { N().innerHTML = P(html); }, function () { var n = N(); if (n !== document.body && n !== document.documentElement) n.outerHTML = P(html); }, function () { N().insertAdjacentHTML(P(['beforebegin', 'afterbegin', 'beforeend', 'afterend']), P(html)); }, function () { N().textContent = P(['', 'x', null, 'long '.repeat(9)]); }, function () { N().innerText = 'a\nb'; },
    function () { keep(N().cloneNode(R(2) === 0)); }, function () { keep(document.importNode(N(), true)); }, function () { N().normalize(); }, function () { var t = N(); if (t.splitText) keep(t.splitText(R(4))); }, function () { var t = N(); if (t.replaceData) t.replaceData(R(3), R(3), 'zz'); },
    function () { N().setAttribute(P(['id', 'class', 'style', 'at', 'name', 'for', 'type', 'value', 'href', 'hidden', 'open', 'selected', 'multiple', 'form']), P(['', 'dup', 'a b', 'color: red; width: 5px', 'display:none', 'radio', 'f1', '1'])); }, function () { N().removeAttribute(P(['id', 'class', 'style', 'type', 'open'])); }, function () { var n = N(); if (n.classList) n.classList.toggle(P(['a', 'b'])); }, function () { var n = N(); if (n.style) n.style[P(['color', 'width', 'display', 'position', 'float'])] = P(['red', '10px', 'none', 'absolute', 'left', '']); },
    function () { lists.push(P([function () { return N().childNodes; }, function () { return N().children; }, function () { return N().getElementsByTagName(P(tags)); }, function () { return document.getElementsByClassName('a'); }, function () { return N().querySelectorAll(P(sels)); }, function () { return N().options; }, function () { return N().elements; }])()); if (lists.length > 30) lists.splice(R(30), 1); }, function () { var l = P(lists); if (l) { var n = l.length; if (n) { keep(l[R(n)]); l[n]; } for (var x of l) x.nodeName; } },
    function () { keep(N().querySelector(P(sels))); }, function () { N().matches(P(sels)); }, function () { keep(N().closest(P(sels))); }, function () { N().compareDocumentPosition(N()); N().contains(N()); N().isEqualNode(N()); }, function () { N().getBoundingClientRect(); N().offsetWidth; }, function () { getComputedStyle(N()).width; }, function () { var n = N(); n.scrollTop = R(50); n.scrollIntoView(); }, function () { document.elementFromPoint(R(800), R(600)); },
    function () { N().focus(); }, function () { N().click(); }, function () { var n = N(); n.addEventListener(P(['click', 'x']), function (e) { if (R(3) === 0) N().remove(); if (R(3) === 0) e.stopPropagation(); }, R(2) === 0); }, function () { N().dispatchEvent(new Event(P(['x', 'click', 'input']), { bubbles: R(2) === 0 })); }, function () { var n = N(); n.value = P(['1', 'x', '']); n.checked = R(2) === 0; n.selectedIndex = R(3) - 1; }, function () { new FormData(N()); }, function () { N().reset(); },
    function () { obs.observe(N(), { childList: true, subtree: true, attributes: true, characterData: true }); }, function () { obs.disconnect(); }, function () { var g = document.createRange(); g.setStart(N(), R(3)); g.setEnd(N(), R(3)); ranges.push(g); if (ranges.length > 9) ranges.shift(); }, function () { var g = P(ranges); if (g) P([function () { String(g); }, function () { keep(g.cloneContents()); }, function () { keep(g.extractContents()); }, function () { g.deleteContents(); }, function () { g.insertNode(N()); }, function () { g.getBoundingClientRect(); }, function () { getSelection().addRange(g); }])(); },
    function () { var w = document.createTreeWalker(N(), P([1, 4, 0xffffffff])), i = 0; while (w.nextNode() && ++i < 300); }, function () { keep(new DOMParser().parseFromString(P(html), 'text/html').body.firstChild); }, function () { var n = N(); if (n.content) keep(n.content); }, function () { document.title = 't' + R(9); }, function () { if (R(8) === 0) document.body = document.createElement('body'); if (document.body) all[0] = document.body; }, function () { N().attachShadow && 0; N().toggleAttribute('hidden'); }
  ];
  function links() {
    for (var i = 0; i < all.length; i++) {
      var p = all[i], k = 0, last = null; if (!p || !p.nodeType) continue;
      for (var c = p.firstChild; c; c = c.nextSibling) { if (c.parentNode !== p || c.previousSibling !== last) { bad++; console.log('broken links under ' + p.nodeName); return; } last = c; if (++k > 5000) { bad++; console.log('endless children'); return; } }
      if (p.lastChild !== last || p.childNodes.length !== k) { bad++; console.log('wrong end of children in ' + p.nodeName + ' ' + k + ' ' + p.childNodes.length); return; }
      var up = 0; for (var q = p; q; q = q.parentNode) if (++up > 5000) { bad++; console.log('a circle'); return; }
      if (p.isConnected !== (p.getRootNode().nodeType === 9)) { bad++; console.log('isConnected of ' + p.nodeName); return; }
    }
  }
  var t0 = performance.now(), n = 0;
  function some() { for (var i = 0; i < 150; i++) { var f = P(ops); n++; try { f(); } catch (e) { if (!(e instanceof DOMException) && !(e instanceof TypeError)) { bad++; console.log('odd error ' + e + ' from ' + f); } } } links(); if (n < STEPS && !bad) setTimeout(some, 0); else { ok('tree still in order', !bad); ok('enough done', n >= STEPS || bad); } }
  some();
}
function storm() {
  var skip = /^(alert|confirm|prompt|print|open|close|stop|write|writeln|assign|reload|replace|href|go|back|forward|submit|requestSubmit|__end|eval|location|setInterval|constructor|eq|ok|throws|near|rejects|define)$/, objs = [], names = Object.getOwnPropertyNames(window), protos = [];
  function add(o) { if (o !== null && (typeof o === 'object' || typeof o === 'function') && objs.length < 900) objs.push(o); }
  names.forEach(function (n) { var c; try { c = window[n]; } catch (e) { return; } if (typeof c === 'function' && c.prototype && /^[A-Z]/.test(n)) { protos.push([n, c.prototype, c]); } });
  'div p a img input select option textarea form button canvas table tr td template label dialog details audio video script style link iframe output progress meter fieldset svg x-z'.split(' ').forEach(function (t) { add(document.createElement(t)); }); [document, window, document.body, document.createTextNode('x'), document.createComment('c'), document.createDocumentFragment(), location, history, navigator, screen, localStorage, performance, document.body.childNodes, document.body.children, document.body.attributes, document.body.classList, document.body.style, document.body.dataset, getComputedStyle(document.body), document.createElement('canvas').getContext('2d'), new Event('x'), new MouseEvent('click'), document.createRange(), getSelection(), new URL('http://a.example/'), new URLSearchParams('a=1'), new FormData(), new Headers(), new Blob(['x']), new AbortController(), new AbortController().signal, new XMLHttpRequest(), new Path2D('M0 0L9 9'), new ImageData(2, 2), new TextEncoder(), new TextDecoder(), new MutationObserver(function () {}), new DOMMatrix(), matchMedia('all'), crypto].forEach(add);
  objs.slice(0, 20).forEach(function (o, i) { if (i % 2) try { document.body.appendChild(o); } catch (e) { } });
  function val() { switch (R(16)) { case 0: return undefined; case 1: return null; case 2: return R(9) - 3; case 3: return P([NaN, Infinity, -1e300, 0.5, 4294967296, -0]); case 4: return P(['', 'x', 'id', 'div', '2d', 'http://b.example/', '\ud800', 'color', 'constructor', '__proto__', '0']); case 5: return true; case 6: return {}; case 7: return []; case 8: return function () { return P(objs); }; case 9: return P([Symbol.iterator, Symbol('s')]); case 10: return { toString: function () { if (R(2)) throw new Error('mean'); return 'x'; }, valueOf: function () { return R(5); }, capture: true, childList: true, get signal() { return P(objs); } }; case 11: return new Uint8Array(4); case 12: return Object.create(P(objs)); default: return P(objs); } }
  var n = 0, t0 = performance.now();
  function some() {
    for (var i = 0; i < 200; i++) {
      n++; var p = P(protos), o = R(5) ? P(objs) : R(2) ? p[1] : val(), src = R(3) ? p[1] : o, k; if (src === null || src === undefined) continue;
      try {
        if (R(25) === 0) { add(new p[2](val(), val(), val())); continue; } var ks = []; for (var q = Object(src), d = 0; q && d < 6; q = Object.getPrototypeOf(q), d++) ks = ks.concat(Object.getOwnPropertyNames(q)); k = P(ks); if (skip.test(k)) continue;
        if (R(3) === 0) { Reflect.set(Object(src), k, val(), o); continue; } if (R(12) === 0) { delete Object(o)[k]; continue; }
        var f = Reflect.get(Object(src), k, o); if (Object(o).length > 1e6) continue; if (typeof f === 'function' && src !== window) { var r = f.call(o, val(), val(), val(), val()); add(r); if (r && typeof r.then === 'function' && r instanceof Promise) r.then(null, function () {}); } else add(f);
      } catch (e) { }
    }
    if (n < STEPS && performance.now() - t0 < 25000) setTimeout(some, 0); else console.log = log, log('CALLS ' + n), ok('page still alive', true);
  }
  var log = console.log; some();
}
var pass = 0, fail = 0;
for (var i = 0; i < rounds; i++) [['surgery', surgery, 3000], ['storm', storm, 6000]].forEach(function (k) {
  var src = '// options: -ms 26000\n' + COMMON.replace('SEED', first + i) + '(' + String(k[1]).replace(/STEPS/g, k[2]) + ')();', out = [], log = console.log; console.log = function (s) { out.push(s); };
  var r; try { r = S.run([{ name: k[0] + ' ' + (first + i), src: src }], { check: check, limit: 55000, lines: 400 }); } finally { console.log = log; }
  var text = out.join('\n').split('\n').filter(function (l) { return !/^\s*(\[|error: |warning: |at |CALLS|storm|surgery)/.test(l) || /: did not|: bad|: time|memory|leak/.test(l); }).filter(function (l) { return /FAIL|broken|circle|endless|wrong end|isConnected|odd error|did not|bad |memory|\.tlw|time/.test(l); });
  if (r.fail) { fail++; console.log(k[0] + ' ' + (first + i) + ':\n  ' + text.slice(0, 24).join('\n  ')); } else pass++;
});
console.log('dom_fuzz: ' + pass + ' passed, ' + fail + ' failed' + (check ? ' (with memory checks)' : ''));
process.exitCode = fail ? 1 : 0;
