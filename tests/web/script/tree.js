/*html
<div id="a" class="one two"><p id="p1">Hello <b id="b1">big</b> world</p><!--note--><p id="p2" class="two">Second</p></div>
<ul id="list"><li>1</li><li class="on">2</li><li>3</li></ul>
<div id="work"></div>
<template id="tpl"><section class="card"><h2>T</h2><slot></slot></section></template>
*/
// Nodes and the tree: walking, making, moving, copying, live lists, queries, HTML in and out.
var a = $('#a'), p1 = $('#p1'), p2 = $('#p2'), w = $('#work'), list = $('#list');
function names(l) { return Array.from(l, function (n) { return n.nodeName; }).join(' '); }

// what nodes are
eq('document', [document.nodeType, document.nodeName, document.nodeValue, document.ownerDocument, document.parentNode], [9, '#document', null, null, null]);
eq('element', [a.nodeType, a.nodeName, a.tagName, a.localName, a.nodeValue, a.ownerDocument === document, a.namespaceURI], [1, 'DIV', 'DIV', 'div', null, true, 'http://www.w3.org/1999/xhtml']);
var t = p1.firstChild;
eq('text', [t.nodeType, t.nodeName, t.nodeValue, t.data, t.length, t.wholeText], [3, '#text', 'Hello ', 'Hello ', 6, 'Hello ']);
var cm = a.childNodes[1];
eq('comment', [cm.nodeType, cm.nodeName, cm.data], [8, '#comment', 'note']);
eq('doctype', [document.doctype.nodeType, document.doctype.name, document.doctype.publicId], [10, 'html', '']);
eq('constants', [Node.ELEMENT_NODE, Node.TEXT_NODE, Node.DOCUMENT_FRAGMENT_NODE, a.COMMENT_NODE], [1, 3, 11, 8]);
eq('classes', [a instanceof HTMLDivElement, a instanceof HTMLElement, a instanceof Element, a instanceof Node, a instanceof EventTarget, t instanceof Text, t instanceof CharacterData, cm instanceof Comment, document instanceof Document, p1 instanceof HTMLDivElement], [true, true, true, true, true, true, true, true, true, false]);
eq('tags of classes', [String(a), String(document), String(t), String(list), String(document.createElement('nav')), String(document.createElement('foo')), String(document.createElement('x-y'))], ['[object HTMLDivElement]', '[object HTMLDocument]', '[object Text]', '[object HTMLUListElement]', '[object HTMLElement]', '[object HTMLUnknownElement]', '[object HTMLElement]']);
throws('nobody makes a div with new', function () { new HTMLDivElement(); }, 'TypeError');
throws('a getter on the wrong object', function () { Object.getOwnPropertyDescriptor(Node.prototype, 'nodeType').get.call({}); }, 'TypeError');
ok('one wrapper per node', $('#a') === a && a.firstChild === p1 && p1.parentNode === a);
a.mine = { x: 1 }; eq('own properties stay', $('#a').mine.x, 1);

// walking
eq('children', [names(a.childNodes), names(a.children), a.childElementCount], ['P #comment P', 'P P', 2]);
eq('siblings', [p1.nextSibling === cm, p1.nextElementSibling === p2, p2.previousSibling === cm, p2.previousElementSibling === p1, p2.nextSibling, p1.previousSibling], [true, true, true, true, null, null]);
eq('ends', [a.firstChild === p1, a.lastChild === p2, a.firstElementChild === p1, a.lastElementChild === p2, t.firstChild], [true, true, true, true, null]);
eq('parents', [document.documentElement.parentNode === document, document.documentElement.parentElement, p1.parentElement === a], [true, null, true]);
eq('document parts', [document.documentElement.nodeName, document.head.nodeName, document.body.nodeName, document.title, document.compatMode], ['HTML', 'HEAD', 'BODY', 'Test', 'CSS1Compat']);
eq('contains', [a.contains(p1), a.contains(a), p1.contains(a), a.contains(null), document.contains(t)], [true, true, false, false, true]);
eq('position', [p1.compareDocumentPosition(p2), p2.compareDocumentPosition(p1), a.compareDocumentPosition(p1), p1.compareDocumentPosition(a), a.compareDocumentPosition(a)], [4, 2, 20, 10, 0]);
ok('position of strangers', document.createElement('i').compareDocumentPosition(a) & 1);
eq('getRootNode', [t.getRootNode() === document, document.createElement('i').getRootNode().nodeName], [true, 'I']);
eq('isConnected', [t.isConnected, document.createElement('i').isConnected], [true, false]);

// text
eq('textContent', [p1.textContent, a.textContent, document.textContent, cm.textContent], ['Hello big world', 'Hello big worldSecond', null, 'note']);
w.textContent = 'x < y'; eq('textContent set', [w.innerHTML, w.childNodes.length], ['x &lt; y', 1]);
w.textContent = ''; eq('textContent emptied', w.childNodes.length, 0);
w.textContent = null; eq('textContent null', w.innerHTML, '');
var tx = document.createTextNode('hello');
tx.appendData('!'); tx.insertData(0, '>'); tx.deleteData(1, 1); tx.replaceData(1, 2, 'EL'); eq('character data', tx.data, '>ELlo!');
eq('substringData', tx.substringData(1, 2), 'EL');
throws('offset past the end', function () { tx.insertData(99, 'x'); }, 'IndexSizeError');
w.appendChild(tx); var rest = tx.splitText(3); eq('splitText', [tx.data, rest.data, w.childNodes.length, tx.wholeText], ['>EL', 'lo!', 2, '>ELlo!']);
w.appendChild(document.createTextNode('')); w.normalize(); eq('normalize', [w.childNodes.length, w.firstChild.data], [1, '>ELlo!']);
eq('new Text', [new Text('q').data, new Comment('c').data, new Text().data], ['q', 'c', '']);
tx.data = 'a\u00e9\ud83d\ude00z'; eq('lengths in units', [tx.length, tx.substringData(2, 2), tx.data.length], [5, '\ud83d\ude00', 5]);

// making and moving
w.innerHTML = '';
var i1 = document.createElement('I'); eq('createElement lowers', i1.localName, 'i');
throws('bad name', function () { document.createElement('1x'); }, 'InvalidCharacterError');
throws('empty name', function () { document.createElement(''); }, 'InvalidCharacterError');
ok('appendChild returns the child', w.appendChild(i1) === i1);
var i2 = document.createElement('u'); w.insertBefore(i2, i1); eq('insertBefore', w.innerHTML, '<u></u><i></i>');
w.insertBefore(i1, i2); eq('moving', w.innerHTML, '<i></i><u></u>');
w.insertBefore(i1, null); eq('insertBefore null', w.innerHTML, '<u></u><i></i>');
w.insertBefore(i1, i1); eq('before itself', w.innerHTML, '<u></u><i></i>');
ok('removeChild returns the child', w.removeChild(i2) === i2 && i2.parentNode === null);
throws('remove a stranger', function () { w.removeChild(i2); }, 'NotFoundError');
throws('insert before a stranger', function () { w.insertBefore(document.createElement('b'), i2); }, 'NotFoundError');
throws('into itself', function () { w.appendChild(w); }, 'HierarchyRequestError');
throws('into a descendant', function () { i1.appendChild(w); }, 'HierarchyRequestError');
throws('into text', function () { t.appendChild(i2); }, 'HierarchyRequestError');
throws('a text into the document', function () { document.appendChild(document.createTextNode('x')); }, 'HierarchyRequestError');
throws('a second root', function () { document.appendChild(document.createElement('html')); }, 'HierarchyRequestError');
throws('not a node', function () { w.appendChild('x'); }, 'TypeError');
throws('null', function () { w.appendChild(null); }, 'TypeError');
throws('insertBefore needs two', function () { w.insertBefore(i2); }, 'TypeError');
ok('replaceChild returns the old one', w.replaceChild(i2, i1) === i1); eq('replaceChild', w.innerHTML, '<u></u>');
w.append('x', i1, 'y'); eq('append', w.innerHTML, '<u></u>x<i></i>y');
w.prepend('0', document.createElement('s')); eq('prepend', w.innerHTML, '0<s></s><u></u>x<i></i>y');
i1.before('<', i2); eq('before', w.innerHTML, '0<s></s>x&lt;<u></u><i></i>y');
i1.after('>', document.createElement('q')); eq('after', w.innerHTML, '0<s></s>x&lt;<u></u><i></i>&gt;<q></q>y');
i1.replaceWith('R'); eq('replaceWith', w.innerHTML, '0<s></s>x&lt;<u></u>R&gt;<q></q>y');
i2.remove(); i2.remove(); eq('remove twice', w.innerHTML, '0<s></s>x&lt;R&gt;<q></q>y');
w.replaceChildren('a', i1); eq('replaceChildren', w.innerHTML, 'a<i></i>'); w.replaceChildren(); eq('replaceChildren with nothing', w.innerHTML, '');
i1.before('nobody'); eq('before without a parent', i1.parentNode, null);
w.append(i1); i1.replaceWith(i1, 'z'); eq('replaceWith itself', w.innerHTML, '<i></i>z');

// fragments
var f = document.createDocumentFragment();
f.append(document.createElement('b'), 't'); eq('fragment', [f.nodeType, f.nodeName, f.childNodes.length, f.parentNode], [11, '#document-fragment', 2, null]);
w.innerHTML = '<hr>'; w.insertBefore(f, w.firstChild); eq('fragment inserted', [w.innerHTML, f.childNodes.length], ['<b></b>t<hr>', 0]);
f = new DocumentFragment(); f.append(document.createElement('em')); eq('query in a fragment', f.querySelector('em').nodeName, 'EM'); eq('its children', f.children.length, 1);

// copies
w.innerHTML = '<div id="src" class="c" data-x="1"><b>t</b><!--c--></div>';
var src = $('#src'), cp = src.cloneNode(); eq('shallow copy', cp.outerHTML, '<div id="src" class="c" data-x="1"></div>');
cp = src.cloneNode(true); eq('deep copy', [cp.outerHTML === src.outerHTML, cp === src, cp.parentNode, cp.isEqualNode(src), cp.isSameNode(src)], [true, false, null, true, false]);
cp.firstChild.append('!'); ok('copies differ now', !cp.isEqualNode(src));
eq('attributes in another order are equal', (function () { var x = document.createElement('a'), y = document.createElement('a'); x.setAttribute('a', 1); x.setAttribute('b', 2); y.setAttribute('b', 2); y.setAttribute('a', 1); return x.isEqualNode(y); })(), true);

// template
var tpl = $('#tpl');
eq('template', [tpl.childNodes.length, tpl.content.nodeType, tpl.content.children.length, tpl.content.firstElementChild.className], [0, 11, 1, 'card']);
var card = document.importNode(tpl.content, true); card.querySelector('h2').textContent = 'New'; w.replaceChildren(card);
eq('template used', [w.innerHTML, tpl.content.querySelector('h2').textContent], ['<section class="card"><h2>New</h2><slot></slot></section>', 'T']);
eq('template as text', tpl.innerHTML, '<section class="card"><h2>T</h2><slot></slot></section>');
eq('template copy', tpl.cloneNode(true).content.querySelector('h2').textContent, 'T');
eq('queries do not enter templates', document.querySelectorAll('section.card').length, 1);

// live lists
w.innerHTML = '<b></b>'; var kids = w.childNodes, ch = w.children, bs = w.getElementsByTagName('b'), fixed = w.querySelectorAll('b');
ok('the same list each time', w.childNodes === kids && w.children === ch);
w.append('t', document.createElement('b')); eq('lists follow', [kids.length, ch.length, bs.length, fixed.length], [3, 2, 2, 1]);
eq('items', [kids[1].data, kids.item(1).data, kids[9], kids.item(9), ch[1].nodeName, bs[-1]], ['t', 't', undefined, null, 'B', undefined]);
eq('iterable', [names(kids), names([...ch]), Array.from(kids.keys()).join(), Object.keys(kids).join()], ['B #text B', 'B B', '0,1,2', '0,1,2']);
var n = 0; kids.forEach(function (x, i, l) { n += i; ok('forEach list', l === kids); }); eq('forEach', n, 3);
eq('classes of lists', [String(kids), String(ch), kids instanceof NodeList, ch instanceof HTMLCollection], ['[object NodeList]', '[object HTMLCollection]', true, true]);
ch[0].id = 'named'; ch[1].setAttribute('name', 'other'); eq('by name', [ch.named === ch[0], ch.other === ch[1], ch.namedItem('named') === ch[0], ch.namedItem('x'), 'named' in ch], [true, true, true, null, true]);
eq('in', [0 in kids, 7 in kids, 'length' in kids], [true, false, true]);
while (kids.length) kids[0].remove(); eq('emptying a live list', w.childNodes.length, 0);
eq('by class', [document.getElementsByClassName('two').length, document.getElementsByClassName('two one').length, a.getElementsByClassName('one').length, document.getElementsByClassName('').length], [2, 1, 0, 0]);
eq('by tag', [list.getElementsByTagName('LI').length, list.getElementsByTagName('*').length, document.getElementsByTagName('nope').length], [3, 3, 0]);
eq('by id', [document.getElementById('p2') === p2, document.getElementById('nope'), document.getElementById('')], [true, null, null]);

// queries
eq('querySelector', [document.querySelector('#a > p.two') === p2, a.querySelector('div'), list.querySelector('li:nth-child(2)').className, document.querySelector('nope')], [true, null, 'on', null]);
eq('querySelectorAll', [document.querySelectorAll('li').length, names(document.querySelectorAll('b, #a, p')), document.querySelectorAll('li:not(.on)').length], [3, 'DIV P B P', 2]);
eq('scoped to the document', a.querySelectorAll('div p').length, 2); eq(':scope', a.querySelectorAll(':scope > p').length, 2);
eq('matches', [p2.matches('.two'), p2.matches('div p'), p2.matches('b'), p2.webkitMatchesSelector('p')], [true, true, false, true]);
eq('closest', [$('#b1').closest('p') === p1, $('#b1').closest('b').id, $('#b1').closest('ul')], [true, 'b1', null]);
throws('bad selector', function () { document.querySelector('p['); }, 'SyntaxError'); throws('empty selector', function () { a.matches(''); }, 'SyntaxError');
eq('escaped id', (function () { w.innerHTML = '<i id="1:x"></i>'; return document.querySelector('#' + CSS.escape('1:x')) === w.firstChild; })(), true);
eq('CSS.escape', [CSS.escape('a b'), CSS.escape('-'), CSS.escape('0a'), CSS.escape('--x_\u00e9')], ['a\\ b', '\\-', '\\30 a', '--x_\u00e9']);

// HTML in and out
w.innerHTML = '<p>one<p>two<br>x'; eq('parsed', w.innerHTML, '<p>one</p><p>two<br>x</p>');
eq('outerHTML', w.lastChild.outerHTML, '<p>two<br>x</p>');
w.firstChild.outerHTML = '<i>1</i>2'; eq('outerHTML set', w.innerHTML, '<i>1</i>2<p>two<br>x</p>');
eq('escaped', (function () { w.innerHTML = ''; w.append('a&b<c>\u00a0"'); w.setAttribute('title', 'a&b"<\u00a0'); var r = [w.innerHTML, /title="a&amp;b&quot;[<&]/.test(w.outerHTML)]; w.removeAttribute('title'); return r; })(), ['a&amp;b&lt;c&gt;&nbsp;"', true]);
w.innerHTML = '<b id="m">m</b>'; var m = $('#m');
m.insertAdjacentHTML('beforebegin', '1<i></i>'); m.insertAdjacentHTML('afterbegin', '2'); m.insertAdjacentHTML('beforeend', '3'); m.insertAdjacentHTML('afterend', '4');
eq('insertAdjacentHTML', w.innerHTML, '1<i></i><b id="m">2m3</b>4');
m.insertAdjacentText('beforeEnd', '<'); m.insertAdjacentElement('afterend', document.createElement('u')); eq('insertAdjacentText, Element', w.innerHTML, '1<i></i><b id="m">2m3&lt;</b><u></u>4');
throws('bad place', function () { m.insertAdjacentHTML('inside', ''); }, 'SyntaxError');
var tb = document.createElement('table'); tb.innerHTML = '<tr><td>1<td>2'; eq('table context', tb.innerHTML, '<tbody><tr><td>1</td><td>2</td></tr></tbody>');
tb = document.createElement('tr'); tb.innerHTML = '<td>x</td>'; eq('row context', tb.innerHTML, '<td>x</td>');
w.innerHTML = '<script>window.ran = 1<\/script>'; eq('scripts from innerHTML do not run', window.ran, undefined);
var sc = document.createElement('script'); sc.textContent = 'window.ran = (window.ran || 0) + 1; window.cur = document.currentScript;'; w.append(sc); eq('scripts that are inserted run at once', [window.ran, window.cur === sc, document.currentScript === null], [1, true, false]);
w.append(sc); eq('but only once', window.ran, 1);
sc = document.createElement('script'); sc.type = 'text/x-data'; sc.text = 'window.ran = 9'; w.append(sc); eq('not other types', window.ran, 1);
var xml = new DOMParser().parseFromString('<p>hi<p>ho', 'text/html'); eq('DOMParser', [xml.body.children.length, xml.querySelector('p').textContent, xml === document, xml.defaultView], [2, 'hi', false, null]);
var moved = document.adoptNode(xml.querySelector('p')); w.replaceChildren(moved); eq('adoptNode', [moved.ownerDocument === document, xml.body.children.length, w.innerHTML], [true, 1, '<p>hi</p>']);
w.append(xml.querySelector('p')); eq('adopted by inserting', [w.lastChild.ownerDocument === document, w.textContent], [true, 'hiho']);
eq('new document', (function () { var d = document.implementation.createHTMLDocument('T'); d.body.innerHTML = '<i>x</i>'; return [d.title, d.body.firstChild.ownerDocument === d, d.documentElement.outerHTML]; })(), ['T', true, '<html><head><title>T</title></head><body><i>x</i></body></html>']);
eq('XMLSerializer', new XMLSerializer().serializeToString(document.createTextNode('a<b')), 'a&lt;b');
eq('innerText', (function () { w.innerText = 'a\nb'; return [w.innerHTML, (w.innerHTML = 'x<br>y', w.innerText)]; })(), ['a<br>b', 'x\ny']);

// svg
var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), g = document.createElementNS(ns, 'linearGradient');
svg.append(g); eq('svg', [svg.tagName, svg.namespaceURI === ns, g.localName, svg.outerHTML, svg instanceof SVGElement, svg instanceof HTMLElement], ['svg', true, 'linearGradient', '<svg><linearGradient></linearGradient></svg>', true, false]);
w.innerHTML = '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>'; eq('svg parsed', [w.firstChild.namespaceURI === ns, w.firstChild.getAttribute('viewBox'), w.firstChild.firstChild.tagName], [true, '0 0 1 1', 'path']);

// many nodes
w.innerHTML = ''; for (n = 0; n < 2000; n++) { var d = document.createElement('span'); d.textContent = n; w.appendChild(d); }
eq('many', [w.childNodes.length, w.lastChild.textContent, w.children[1000].textContent], [2000, '1999', '1000']);
var deep = w; for (n = 0; n < 600; n++) deep = deep.appendChild(document.createElement('div')); eq('deep', w.cloneNode(true).querySelectorAll('div').length, 600); w.innerHTML = '';
document.title = '  New   title '; eq('title', [document.title, document.querySelector('title').textContent], ['New title', '  New   title ']);
