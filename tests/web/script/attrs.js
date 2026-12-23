/*html
<div id="d" class=" a  b a " data-user-name="kay" data-n="3" style="color: red; margin-top: 4px" hidden title="tip"></div>
<a id="l" href="../x/y.html?q=2#h" target="_top" rel="next nofollow">go</a>
<img id="im" src="pic.png" alt="A" width="30" height="20">
<input id="in" type="CheckBox" name="n" value="v" maxlength="7" required checked>
<label id="lab" for="in">L</label>
*/
// Attributes, properties that mirror them, class lists, data sets and styles.
var d = $('#d'), l = $('#l'), im = $('#im'), inp = $('#in');
eq('getAttribute', [d.getAttribute('TITLE'), d.getAttribute('nope'), d.getAttribute('hidden'), l.getAttribute('href')], ['tip', null, '', '../x/y.html?q=2#h']);
d.setAttribute('X-Y', 5); eq('setAttribute', [d.getAttribute('x-y'), d.hasAttribute('X-y')], ['5', true]);
d.removeAttribute('x-y'); d.removeAttribute('x-y'); eq('removeAttribute', d.hasAttribute('x-y'), false);
throws('bad name', function () { d.setAttribute('', 'x'); }, 'InvalidCharacterError');
eq('toggleAttribute', [d.toggleAttribute('foo'), d.hasAttribute('foo'), d.toggleAttribute('foo'), d.toggleAttribute('foo', false), d.toggleAttribute('foo', true), d.toggleAttribute('foo', true)], [true, true, false, false, true, true]); d.removeAttribute('foo');
eq('names', [d.getAttributeNames().join(), d.hasAttributes(), document.createElement('i').hasAttributes()], ['id,class,data-user-name,data-n,style,hidden,title', true, false]);
var at = d.attributes; eq('attributes', [at.length, at[0].name, at[0].value, at.title.value, at.getNamedItem('id').value, at.nope, String(at), at[0] instanceof Attr], [7, 'id', 'd', 'tip', 'd', undefined, '[object NamedNodeMap]', true]);
at.title.value = 'new'; eq('through Attr', [d.title, d.getAttributeNode('title').value, d.getAttributeNode('zip')], ['new', 'new', null]);
eq('attributes list', Array.from(at, function (x) { return x.name; }).length, 7);
d.setAttributeNS(null, 'k', 'v'); eq('NS', [d.getAttributeNS(null, 'k'), d.hasAttributeNS(null, 'k')], ['v', true]); d.removeAttributeNS(null, 'k'); eq('NS removed', d.hasAttribute('k'), false);

// class lists
var c = d.classList;
eq('classList', [c.length, c[0], c[1], c[2], c.item(1), c.item(5), c.contains('b'), c.value, String(c)], [2, 'a', 'b', undefined, 'b', null, true, ' a  b a ', ' a  b a ']);
ok('same object', d.classList === c);
c.add('c', 'a', 'd'); eq('add', d.className, 'a b c d'); c.remove('b', 'zz'); eq('remove', d.className, 'a c d');
eq('toggle', [c.toggle('a'), c.toggle('e'), c.toggle('e', true), c.toggle('q', false), d.className], [false, true, true, false, 'c d e']);
eq('replace', [c.replace('d', 'D'), c.replace('nope', 'x'), d.className], [true, false, 'c D e']);
throws('empty token', function () { c.add(''); }, 'SyntaxError'); throws('white space', function () { c.add('a b'); }, 'InvalidCharacterError');
d.className = 'x y'; eq('className set', [c.length, c.contains('x'), Array.from(c).join('|')], [2, true, 'x|y']); d.classList = 'z'; eq('classList set', d.className, 'z');
var n = 0; c.forEach(function (v) { n++; }); eq('forEach', n, 1); c.remove('z'); eq('empty class stays', [d.getAttribute('class'), c.length], ['', 0]);
eq('relList', [l.relList.length, l.relList.contains('next'), String(l.relList)], [2, true, 'next nofollow']);

// data sets
eq('dataset', [d.dataset.userName, d.dataset.n, d.dataset.nope, 'n' in d.dataset, 'x' in d.dataset], ['kay', '3', undefined, true, false]);
d.dataset.fooBar = 1; d.dataset.n = null; eq('dataset set', [d.getAttribute('data-foo-bar'), d.getAttribute('data-n')], ['1', 'null']); delete d.dataset.fooBar; eq('dataset delete', d.hasAttribute('data-foo-bar'), false);
eq('dataset keys', [Object.keys(d.dataset).join(), JSON.stringify(d.dataset)], ['userName,n', '{"userName":"kay","n":"null"}']); throws('dataset bad name', function () { d.dataset['a-b'] = 1; }, 'SyntaxError');

// styles
var s = d.style;
eq('style', [s.color, s.marginTop, s['margin-top'], s.paddingLeft, s.getPropertyValue('margin-top'), s.length], ['red', '4px', '4px', '', '4px', 2]);
s.backgroundColor = 'blue'; s['font-size'] = '12px'; s.setProperty('z-index', '4'); eq('style set', [d.getAttribute('style').indexOf('background-color: blue') >= 0, s.fontSize, s.zIndex], [true, '12px', '4']);
s.color = ''; s.removeProperty('margin-top'); eq('style removed', [s.color, s.marginTop], ['', '']); s.width = 'nonsense'; eq('nonsense is ignored', s.width, '');
s.cssText = 'left: 1px; top: 2px'; eq('cssText', [s.left, s.top, s.fontSize, s.length], ['1px', '2px', '', 2]); d.style = 'right: 3px'; eq('style = text', [s.right, s.left], ['3px', '']);
s.setProperty('--Main', ' 5px '); eq('custom property', s.getPropertyValue('--Main').trim(), '5px'); s.setProperty('height', '9px', 'important'); eq('priority', [s.getPropertyPriority('height'), s.getPropertyPriority('right')], ['important', '']);
ok('same style object', d.style === s); eq('in style', ['color' in s, 'marginTop' in s, 'nope' in s, s.nope], [true, true, false, undefined]); s.opacity = 0.5; eq('number', s.opacity, '0.5'); s.cssFloat = 'left'; eq('cssFloat', s.getPropertyValue('float'), 'left');
d.removeAttribute('style'); eq('style gone', s.length, 0);

// mirrored properties
eq('strings', [d.id, d.title, d.lang, im.alt, l.target, l.rel, d.dir], ['d', 'new', '', 'A', '_top', 'next nofollow', '']);
d.id = 'dd'; d.lang = 'de'; eq('set', [d.getAttribute('id'), d.getAttribute('lang'), document.getElementById('dd') === d], ['dd', 'de', true]); d.id = 'd';
eq('booleans', [d.hidden, inp.required, inp.disabled, inp.defaultChecked, inp.autofocus], [true, true, false, true, false]); d.hidden = false; inp.disabled = 1; eq('booleans set', [d.hasAttribute('hidden'), inp.getAttribute('disabled')], [false, '']); inp.disabled = false;
eq('addresses', [l.href, im.src, String(l)], ['http://site.example/x/y.html?q=2#h', 'http://site.example/dir/pic.png', 'http://site.example/x/y.html?q=2#h']);
eq('link parts', [l.protocol, l.host, l.hostname, l.port, l.pathname, l.search, l.hash, l.origin], ['http:', 'site.example', 'site.example', '', '/x/y.html', '?q=2', '#h', 'http://site.example']);
l.hash = 'z'; l.search = ''; eq('link parts set', l.getAttribute('href'), 'http://site.example/x/y.html#z'); l.href = 'k'; eq('href set', [l.getAttribute('href'), l.href], ['k', 'http://site.example/dir/k']); eq('no href', [document.createElement('a').href, document.createElement('img').src], ['', '']);
eq('known values', [inp.type, (inp.type = 'nonsense', inp.type), inp.getAttribute('type')], ['checkbox', 'text', 'nonsense']); inp.type = 'checkbox';
eq('numbers', [inp.maxLength, document.createElement('input').maxLength, d.tabIndex, l.tabIndex, inp.size, document.createElement('td').colSpan], [7, -1, -1, 0, 20, 1]); d.tabIndex = 3; eq('tabIndex set', d.getAttribute('tabindex'), '3'); throws('negative maxLength', function () { inp.maxLength = -5; }, 'IndexSizeError');
eq('names in script', [$('#lab').htmlFor, $('#lab').control === inp, inp.labels.length], ['in', true, 1]);
eq('image', [im.width, im.height, im.naturalWidth, typeof im.complete], [30, 20, 0, 'boolean']);
eq('contentEditable', [d.contentEditable, d.isContentEditable, d.draggable, d.spellcheck], ['inherit', false, false, true]);
eq('access', [d.accessKey, d.role, d.ariaLabel], ['', null, null]); d.ariaLabel = 'x'; eq('aria', d.getAttribute('aria-label'), 'x');
eq('unknown property', [d.nope, 'nope' in d, 'id' in d, 'onclick' in d, 'ontouchstart' in window], [undefined, false, true, true, false]);
var m = document.createElement('meta'); m.httpEquiv = 'x'; m.content = 'y'; eq('meta', m.outerHTML, '<meta http-equiv="x" content="y">');
var td = document.createElement('td'); td.colSpan = 3; td.align = 'left'; eq('td', td.outerHTML, '<td colspan="3" align="left"></td>');
var sc = document.createElement('script'); eq('script', [sc.async, sc.defer, sc.src, sc.text], [true, false, '', '']);
var o = document.createElement('ol'); eq('ol', [o.start, o.reversed], [1, false]); o.start = 5; eq('ol start', o.outerHTML, '<ol start="5"></ol>');
eq('Image', (function () { var i = new Image(4, 5); return [i.width, i.height, i.nodeName, i instanceof HTMLImageElement, i instanceof Image]; })(), [4, 5, 'IMG', true, true]);
eq('Option', (function () { var o = new Option('t', 'v', false, true); return [o.text, o.value, o.selected, o.outerHTML]; })(), ['t', 'v', true, '<option value="v">t</option>']);
eq('Audio', (function () { var a = new Audio('x.mp3'); return [a.nodeName, a.paused, a.src, a.volume, a.canPlayType('audio/mpeg'), a.canPlayType('video/mp4')]; })(), ['AUDIO', true, 'http://site.example/dir/x.mp3', 1, 'maybe', '']);
eq('descriptors', (function () { var p = Object.getOwnPropertyDescriptor(Element.prototype, 'id'); return [typeof p.get, typeof p.set, p.enumerable, p.configurable]; })(), ['function', 'function', true, true]);
// overriding and extending prototypes
Element.prototype.twice = function () { return this.id + this.id; }; eq('extended prototype', d.twice(), 'dd'); delete Element.prototype.twice;
HTMLElement.prototype.mark = 1; ok('seen by all', $('body').mark === 1 && l.mark === 1); delete HTMLElement.prototype.mark;
