/*html
<div id="r"><p id="a">one <b id="b">two</b> three</p><!--note--><p id="c">four</p></div>
*/
// Walkers, iterators, ranges and the selection.
var r = $('#r'), a = $('#a'), b = $('#b'), c = $('#c');
function names(w) { var o = [], n; while ((n = w.nextNode())) o.push(n.nodeType === 1 ? n.id : n.data); return o.join('|'); }
eq('all nodes', names(document.createTreeWalker(r)), 'a|one |b|two| three|note|c|four');
eq('elements', names(document.createTreeWalker(r, NodeFilter.SHOW_ELEMENT)), 'a|b|c'); eq('text', names(document.createTreeWalker(r, NodeFilter.SHOW_TEXT)), 'one |two| three|four'); eq('comments', names(document.createTreeWalker(r, NodeFilter.SHOW_COMMENT)), 'note');
eq('reject', names(document.createTreeWalker(r, NodeFilter.SHOW_ALL, function (n) { return n === b ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; })), 'a|one | three|note|c|four');
eq('skip', names(document.createTreeWalker(r, NodeFilter.SHOW_ALL, { acceptNode: function (n) { return n === b ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT; } })), 'a|one |two| three|note|c|four');
eq('iterator rejects like skip', names(document.createNodeIterator(r, NodeFilter.SHOW_ALL, function (n) { return n === b ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; })), 'r|a|one |two| three|note|c|four');
var w = document.createTreeWalker(r, 1); eq('steps', [w.firstChild().id, w.firstChild().id, w.nextSibling(), w.parentNode().id, w.nextSibling().id, w.previousSibling().id, w.lastChild().id, w.previousNode().id, w.previousNode().id, w.previousNode(), w.parentNode(), w.currentNode.id, w.root.id, w.whatToShow], ['a', 'b', null, 'a', 'c', 'a', 'b', 'a', 'r', null, null, 'r', 'r', 1]);
w.currentNode = c; eq('currentNode', [w.previousNode().id, w.lastChild()], ['b', null]);
var it = document.createNodeIterator(r, 1); eq('iterator', [it.nextNode().id, it.nextNode().id, it.previousNode().id, it.previousNode().id, it.previousNode(), it.nextNode().id], ['r', 'a', 'a', 'r', null, 'r']);

// ranges
var g = document.createRange(); eq('new range', [g.startContainer === document, g.startOffset, g.collapsed, g.commonAncestorContainer === document], [true, 0, true, true]);
g.selectNodeContents(a); eq('contents', [String(g), g.startOffset, g.endOffset, g.collapsed], ['one two three', 0, 3, false]);
g.setStart(a.firstChild, 2); g.setEnd(a.lastChild, 3); eq('across', [String(g), g.commonAncestorContainer === a], ['e two th', true]);
var f = g.cloneContents(); eq('cloneContents', [f.childNodes.length, f.textContent, f.firstElementChild.id, a.textContent], [3, 'e two th', 'b', 'one two three']);
g.selectNode(b); eq('selectNode', [g.startContainer === a, g.startOffset, g.endOffset, String(g)], [true, 1, 2, 'two']);
g.setStartBefore(b); g.setEndAfter(b); eq('before and after', [g.startOffset, g.endOffset], [1, 2]); g.collapse(true); eq('collapse', [g.collapsed, g.endOffset], [true, 1]);
g.setStart(c, 0); eq('start past the end moves the end', [g.endContainer === c, g.collapsed], [true, true]); g.setEnd(a, 0); eq('and the other way', [g.startContainer === a, g.startOffset], [true, 0]);
throws('offset too big', function () { g.setStart(a, 9); }, 'IndexSizeError'); throws('selectNode without parent', function () { g.selectNode(document.createElement('i')); }, 'InvalidNodeTypeError');
var h = document.createRange(); g.selectNode(a); h.selectNode(b); eq('compare', [g.compareBoundaryPoints(Range.START_TO_START, h), g.compareBoundaryPoints(Range.END_TO_END, h), h.compareBoundaryPoints(Range.START_TO_START, g)], [-1, 1, 1]);
eq('points', [g.isPointInRange(b, 0), h.isPointInRange(c, 0), h.comparePoint(a, 0), h.comparePoint(c, 0), g.intersectsNode(b), h.intersectsNode(c)], [true, false, -1, 1, true, false]);
g.setStart(a.firstChild, 1); g.setEnd(a.firstChild, 3); g.deleteContents(); eq('delete in a text', [a.firstChild.data, g.collapsed, g.startOffset], ['o ', true, 1]);
g.insertNode(document.createTextNode('NE')); eq('insertNode', [a.textContent, a.childNodes.length, g.toString()], ['oNE two three', 5, 'NE']); a.normalize(); eq('normalize', [a.childNodes.length, a.firstChild.data], [3, 'oNE ']);
g.setStart(a.firstChild, 1); g.setEnd(b.firstChild, 1); var x = g.extractContents(); eq('extract', [x.textContent, a.textContent, x.childNodes.length, b.textContent, x.lastChild.id], ['NE t', 'owo three', 2, 'wo', 'b']);
g.selectNodeContents(c); var em = document.createElement('em'); g.surroundContents(em); eq('surround', c.innerHTML, '<em>four</em>'); g.setStart(a.firstChild, 0); g.setEnd(em.firstChild, 1); throws('partly', function () { g.surroundContents(document.createElement('i')); }, 'InvalidStateError');
var cr = document.createRange(); cr.selectNode(c); eq('fragment', cr.createContextualFragment('<i>x</i>y').childNodes.length, 2); var k = cr.cloneRange(); ok('cloneRange', k !== cr && k.startOffset === cr.startOffset && k.startContainer === cr.startContainer);
g.selectNodeContents(r); r.removeChild(c); eq('ranges stay inside their nodes', g.endOffset, 2); a.lastChild.insertData(0, '##'); r.appendChild(c);

// the selection
var s = getSelection(); eq('selection', [s.rangeCount, s.isCollapsed, s.type, s.anchorNode, String(s)], [0, true, 'None', null, '']);
s.selectAllChildren(a); eq('selectAllChildren', [s.rangeCount, s.type, String(s), s.anchorNode === a, s.focusOffset], [1, 'Range', a.textContent, true, a.childNodes.length]);
s.collapse(c, 0); eq('collapse', [s.type, s.isCollapsed, s.anchorNode === c], ['Caret', true, true]); s.extend(c, 1); eq('extend', [String(s), s.focusOffset, s.containsNode(em)], ['four', 1, true]);
var q = document.createRange(); q.selectNode(b); s.removeAllRanges(); s.addRange(q); eq('addRange', [String(s), s.getRangeAt(0) === q, document.getSelection() === s], ['wo', true, true]); s.setBaseAndExtent(a.lastChild, 2, a.lastChild, 0); eq('backwards', [s.anchorOffset, s.focusOffset, s.getRangeAt(0).startOffset], [2, 0, 0]);
throws('no such range', function () { s.getRangeAt(1); }, 'IndexSizeError'); s.deleteFromDocument(); eq('deleteFromDocument', a.lastChild.data, ' three'); s.empty(); eq('empty', s.rangeCount, 0);
var changes = 0; document.addEventListener('selectionchange', function () { changes++; }); s.selectAllChildren(c); setTimeout(function () { ok('selectionchange', changes >= 1); }, 0);

// importing, adopting, other documents
var d = document.implementation.createHTMLDocument('T2'); eq('second document', [d.title, d.body.childNodes.length, d.defaultView, d.contentType], ['T2', 0, null, 'text/html']); var i = d.importNode(a, true); eq('importNode', [i.ownerDocument === d, i.textContent === a.textContent, a.ownerDocument === document, i.parentNode], [true, true, true, null]);
d.body.appendChild(c); eq('moved', [c.ownerDocument === d, r.contains(c), c.parentNode === d.body], [true, false, true]); eq('adoptNode', [document.adoptNode(c) === c, c.ownerDocument === document, c.parentNode], [true, true, null]);
var pd = new DOMParser().parseFromString('<title>P</title><p id=z>hi<script>window.ran = 1</' + 'script>', 'text/html'); eq('DOMParser', [pd.title, pd.getElementById('z').textContent.slice(0, 2), window.ran], ['P', 'hi', undefined]);
var tp = document.createElement('template'); tp.innerHTML = '<li>1</li><li>2</li>'; eq('template', [tp.childNodes.length, tp.content.childNodes.length, tp.content instanceof DocumentFragment, tp.innerHTML], [0, 2, true, '<li>1</li><li>2</li>']); eq('its clone', [tp.cloneNode(true).content.childNodes.length, tp.cloneNode(false).content.childNodes.length, document.importNode(tp.content, true).children.length], [2, 0, 2]);
ok('serializer', new XMLSerializer().serializeToString(b).indexOf('wo') > 0);
