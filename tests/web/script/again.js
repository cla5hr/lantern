/*html
<style id="css">.a { color: red } @media screen { .b { width: 40px; height: 5px } .c { width: 7px } } @keyframes go { from { left: 0 } 50% { left: 5px } to { left: 9px } }</style>
<p id="p">one <b id="b">two</b> three</p><div id="q" class="b"></div><div id="z" class="c"></div>
<form id="f" action="/x"><input id="i" name="i" value="v"><input id="need" name="need" required><input id="up" type="file" name="up"><button id="go" name="go" value="1">Go</button></form>
<template id="tm"><p>inside</p></template>
*/
// Second round: ranges that follow the tree, rules as objects, what a form sends, blame, templates, the clipboard.
var p = $('#p'), t1 = p.firstChild, b = $('#b'), t3 = p.lastChild;
function at(r) { return [r.startContainer, r.startOffset, r.endContainer, r.endOffset]; }
function range(a, i, c, j) { var r = document.createRange(); r.setStart(a, i); r.setEnd(c, j); return r; }

// ranges
var r = range(p, 1, p, 3); p.insertBefore(document.createElement('i'), p.firstChild); eq('insert before', at(r), [p, 2, p, 4]); p.firstChild.remove(); eq('and take it away', at(r), [p, 1, p, 3]);
var s = range(b.firstChild, 1, t3, 3), u = range(b.firstChild, 0, b.firstChild, 2); b.remove(); eq('the start is taken away', at(s), [p, 1, t3, 3]); eq('all of it is', at(u), [p, 1, p, 1]); p.insertBefore(b, t3);
eq('put back: it stays before', at(u), [p, 1, p, 1]); s = range(t3, 2, t3, 6); t3.insertData(0, 'XY'); eq('text before', at(s), [t3, 4, t3, 8]); t3.deleteData(3, 3); eq('text in the middle goes', at(s), [t3, 3, t3, 5]); t3.replaceData(0, 3, ' t'); eq('replaced', [s.startOffset <= 2, t3.data], [true, ' tee']);
t3.data = ' three'; eq('all new', at(s), [t3, 0, t3, 0]); s = range(t3, 1, t3, 6); var t4 = t3.splitText(3); eq('split', at(s), [t3, 1, t4, 3]); p.normalize(); eq('joined', [at(s), p.childNodes.length], [[t3, 1, t3, 6], 3]); eq('toString', s.toString(), 'three');
s = range(p, 0, p, 3); p.innerHTML = 'one <b id="b">two</b> three'; eq('children replaced', at(s), [p, 0, p, 0]); s.selectNodeContents(p); var f = s.extractContents(); eq('extract', [f.childNodes.length, p.childNodes.length, at(s)], [3, 0, [p, 0, p, 0]]); s.insertNode(f); eq('insert', [p.textContent, s.toString()], ['one two three', 'one two three']);
var w = range(p.firstChild, 1, p.firstChild, 2), em = document.createElement('em'); w.surroundContents(em); eq('surround', [p.innerHTML, w.toString()], ['o<em>n</em>e <b id="b">two</b> three', 'n']); p.innerHTML = 'one <b id="b">two</b> three'; b = $('#b');
var many = []; for (var k = 0; k < 300; k++) many.push(range(p, k % 3, p, 3)); p.append('!'); p.prepend('?'); eq('many', [many[4].startOffset, many[299].endOffset], [2, 4]); many = null; p.innerHTML = 'one <b id="b">two</b> three'; b = $('#b');

// rules
var sheet = $('#css').sheet, rules = sheet.cssRules, m = rules[1], kf = rules[2]; eq('kinds', Array.from(rules, function (x) { return x.constructor.name + x.type; }), ['CSSStyleRule1', 'CSSMediaRule4', 'CSSKeyframesRule7']);
eq('the same objects', [sheet.cssRules === rules, sheet.cssRules[1] === m, m.cssRules[0] === m.cssRules[0], m.cssRules[0].parentRule === m, m.cssRules[0].parentStyleSheet === sheet, rules[0].parentRule], [true, true, true, true, true, null]);
eq('media', [m.media.mediaText, m.conditionText, m.cssRules.length, m.cssRules[1].selectorText, m.cssRules[1].style.width, m instanceof CSSGroupingRule], ['screen', 'screen', 2, '.c', '7px', true]);
eq('before', [$('#q').offsetWidth, $('#z').offsetWidth], [40, 7]); m.cssRules[0].style.width = '55px'; eq('a nested rule changes the page', [$('#q').offsetWidth, m.cssRules[0].cssText], [55, '.b { width: 55px; height: 5px; }']); m.cssRules[0].style.setProperty('width', '56px', 'important'); eq('setProperty', $('#q').offsetWidth, 56); m.cssRules[0].style.removeProperty('width');
ok('removeProperty', $('#q').offsetWidth > 100); m.insertRule('.b { width: 21px }', 0); eq('insertRule in @media', [$('#q').offsetWidth, m.cssRules.length, m.cssRules[0].selectorText], [21, 3, '.b']); m.deleteRule(0); ok('deleteRule in @media', $('#q').offsetWidth > 100 && m.cssRules.length === 2); throws('no such rule', function () { m.deleteRule(9); }, 'IndexSizeError');
m.cssRules[1].selectorText = '#q, #z'; eq('selectorText', [$('#q').offsetWidth, m.cssRules[1].selectorText], [7, '#q, #z']); m.cssRules[1].selectorText = '(('; eq('a bad one is ignored', m.cssRules[1].selectorText, '#q, #z'); m.media.mediaText = 'print'; ok('for print only', $('#q').offsetWidth > 100);
eq('keyframes', [kf.name, kf.cssRules.length, kf.cssRules[0].keyText, kf.findRule('50%').style.left, kf.findRule('100%').keyText, kf.findRule('10%')], ['go', 3, 'from', '5px', 'to', null]); kf.appendRule('75% { left: 7px }'); eq('appendRule', kf.cssRules[3].keyText, '75%'); kf.deleteRule('from'); eq('deleteRule', kf.cssRules.length, 3);
rules[0].style.cssText = 'color: rgb(1, 2, 3); width: 5px'; eq('cssText', [rules[0].cssText, rules[0].style.length, sheet.cssRules.length], ['.a { color: rgb(1, 2, 3); width: 5px; }', 2, 3]); sheet.deleteRule(2); eq('list is live', [rules.length, rules[2]], [2, undefined]);
sheet.insertRule('.k { color: blue; & b { color: red } }', 2); eq('nested style rule', [rules[2].cssRules.length, rules[2].cssRules[0].selectorText, rules[2].style.color], [1, '& b', 'blue']); $('#css').textContent = '.b { width: 3px }'; eq('new text, new list', [$('#css').sheet.cssRules.length, $('#q').offsetWidth], [1, 3]);

// forms: blame
var need = $('#need'), i = $('#i'); $('#css').textContent = ':invalid { width: 111px } :valid { width: 99px } input { box-sizing: border-box }'; i.setCustomValidity('no good'); eq('blame', [i.validity.customError, i.validity.valid, i.validationMessage, i.matches(':invalid') || 'later'].slice(0, 3), [true, false, 'no good']);
i.setCustomValidity(''); eq('forgiven', [i.validity.valid, i.validationMessage, need.validity.valueMissing], [true, '', true]);
eq('email', ['a@b.c', 'a@', 'a b@c.d', 'x@-y', ''].map(function (v) { var e = document.createElement('input'); e.type = 'email'; e.value = v; return e.validity.valid; }), [true, false, false, false, true]);

// forms: what is sent
eq('files', [$('#up').files.length, $('#up').files instanceof FileList, i.files, $('#up').files === $('#up').files, $('#up').files.item(0)], [0, true, null, true, null]);
var seen = []; $('#f').addEventListener('submit', function (e) { seen.push(e.submitter && e.submitter.id, e.constructor.name, e.isTrusted); }); document.addEventListener('formdata', function (e) { e.formData.append('more', 'yes'); e.formData.set('i', 'other'); e.formData.delete('go'); seen.push('formdata ' + e.target.id); });
var bad = []; $('#f').addEventListener('invalid', function (e) { bad.push(e.target.id); }, true); $('#go').click(); eq('held back', [bad, seen], [['need'], []]); need.value = 'n'; $('#go').click(); eq('submitter', seen, ['go', 'SubmitEvent', true, 'formdata f']);
var d = new FormData($('#f'), $('#go')); eq('entries', Array.from(d).map(function (e) { return e[0] + '=' + (e[1].name === '' ? 'no file ' + e[1].size : e[1]); }), ['i=other', 'need=n', 'up=no file 0', 'more=yes']);

// templates
var c = $('#tm').content; eq('a document of its own', [c.ownerDocument === document, c.firstChild.ownerDocument === c.ownerDocument, c.ownerDocument.defaultView, c.nodeType], [false, true, null, 11]); var im = document.importNode(c, true); eq('importNode', [im.ownerDocument === document, im.firstChild.textContent], [true, 'inside']); document.body.append(c.firstChild); eq('moved into the page', [document.body.lastChild.ownerDocument === document, c.childNodes.length], [true, 0]);

// the clipboard
var dt = new DataTransfer(); dt.setData('text', 'T'); dt.setData('text/html', '<b>T</b>'); eq('DataTransfer', [dt.getData('text/plain'), dt.types, dt.items.length, dt.getData('url')], ['T', ['text/plain', 'text/html'], 2, '']); dt.clearData('Text'); eq('clearData', dt.types, ['text/html']);
