/*html
<form id="f" action="/go" method="post" name="main">
<input id="t" name="t" value="one"><input id="p" type="password" name="p">
<input id="c" type="checkbox" name="c" value="yes"><input id="c2" type="checkbox" name="c2" checked>
<input id="r1" type="radio" name="r" value="a"><input id="r2" type="radio" name="r" value="b" checked><input id="r3" type="radio" name="r" value="c">
<select id="s" name="s"><option value="1">One</option><option selected>  Two  words </option><option value="3" disabled>Three</option></select>
<select id="m" name="m" multiple><option value="x" selected>X</option><option value="y">Y</option><option value="z" selected>Z</option></select>
<select id="e" name="e"><option disabled>None</option><option value="k">K</option></select>
<textarea id="a" name="a">
first
second</textarea>
<input id="h" type="hidden" name="h" value="hid"><input id="off" name="off" value="no" disabled>
<fieldset id="fs" disabled><legend>L <input id="lg" name="lg" value="in legend"></legend><input id="fi" name="fi" value="q"></fieldset>
<button id="b" name="b" value="bv">Send</button><button id="b2" type="button">Plain</button><input id="im" type="image" name="im"><input id="rs" type="reset">
<output id="o" name="o">out</output>
</form>
<input id="far" form="f" name="far" value="away"><label id="lb" for="t">T <b>x</b></label><label id="lb2">In <input id="inl"></label>
<form id="v"><input id="v1" required><input id="v2" type="email" value="nope"><input id="v3" type="number" min="2" max="10" step="2" value="5"><input id="v4" pattern="[a-c]+" value="abd"></form>
*/
// options: -ms 1000
// Forms: their elements, values, checked and selected state, reset, FormData, validity, selection in text fields.
var f = $('#f'), t = $('#t'), c = $('#c'), s = $('#s'), m = $('#m'), a = $('#a');
eq('form', [f.method, f.action, f.name, f.enctype, f.length, document.forms.length, document.forms.main === f, document.forms[0] === f, document.forms.v.id], ['post', 'http://site.example/go', 'main', 'application/x-www-form-urlencoded', f.elements.length, 2, true, true, 'v']);
eq('elements', Array.from(f.elements, function (x) { return x.id; }).join(), 't,p,c,c2,r1,r2,r3,s,m,e,a,h,off,fs,lg,fi,b,b2,rs,o,far');
eq('by name', [f.elements.t === t, f.elements.namedItem('a') === a, f.t === t, f[0] === t, f.elements.nope, f.elements.namedItem('nope')], [true, true, true, true, undefined, null]);
var rl = f.elements.r; eq('radio list', [rl.length, rl.value, rl instanceof RadioNodeList], [3, 'b', true]); rl.value = 'c'; eq('radio list set', [$('#r3').checked, $('#r2').checked, rl.value], [true, false, 'c']);
eq('form of', [t.form === f, $('#far').form === f, $('#inl').form, $('#b').form === f, $('#s').options[0].form === f], [true, true, null, true, true]);

// text values: the value lives its own life once it was set
eq('value', [t.value, t.defaultValue, t.getAttribute('value')], ['one', 'one', 'one']);
t.setAttribute('value', 'two'); eq('attribute moves a clean value', t.value, 'two');
t.value = 'three'; eq('value set', [t.value, t.defaultValue, t.getAttribute('value')], ['three', 'two', 'two']);
t.setAttribute('value', 'four'); eq('attribute leaves a dirty value', [t.value, t.defaultValue], ['three', 'four']);
t.value = 'a\nb\r\nc'; eq('one line', t.value, 'abc'); t.value = null; eq('null', t.value, ''); t.value = 12; eq('number', t.value, '12');
eq('type', [t.type, $('#p').type, c.type, s.type, m.type, a.type, $('#b').type, $('#b2').type, $('#o').type, $('#fs').type], ['text', 'password', 'checkbox', 'select-one', 'select-multiple', 'textarea', 'submit', 'button', 'output', 'fieldset']);
var x = document.createElement('input'); x.type = 'nonsense'; eq('unknown type', [x.type, x.getAttribute('type'), x.value], ['text', 'nonsense', '']);
x.type = 'checkbox'; eq('checkbox value', [x.value, x.checked, x.indeterminate], ['on', false, false]); x.value = 'k'; eq('checkbox value set', [x.getAttribute('value'), x.value], ['k', 'k']);

// checked
eq('checked', [c.checked, c.defaultChecked, $('#c2').checked, $('#c2').defaultChecked], [false, false, true, true]);
c.checked = true; eq('checked set', [c.checked, c.hasAttribute('checked'), c.matches(':checked')], [true, false, true]); c.click(); eq('click', c.checked, false);
$('#c2').removeAttribute('checked'); eq('clean checked follows', $('#c2').checked, false); c.setAttribute('checked', ''); eq('dirty checked stays', c.checked, false); c.removeAttribute('checked');
$('#r1').checked = true; eq('one of the group', [$('#r1').checked, $('#r2').checked, $('#r3').checked], [true, false, false]);
$('#r3').click(); eq('radio click', [$('#r1').checked, $('#r3').checked, rl.value], [false, true, 'c']);
var log = []; c.onclick = function () { log.push('click ' + c.checked); }; c.oninput = function () { log.push('input ' + c.checked); }; c.onchange = function () { log.push('change ' + c.checked); };
c.click(); eq('order of events', log, ['click true', 'input true', 'change true']); log = [];
c.onclick = function (e) { log.push('click ' + c.checked); e.preventDefault(); }; c.click(); eq('prevented click goes back', [log, c.checked], [['click false'], true]); c.onclick = c.oninput = c.onchange = null; c.checked = false;

// select
eq('select', [s.value, s.selectedIndex, s.length, s.options.length, s.options[1].value, s.options[1].text, s.options[1].label, s.options[0].text, s.options.selectedIndex], ['Two words', 1, 3, 3, 'Two words', 'Two words', 'Two words', 'One', 1]);
s.value = '1'; eq('value picks', [s.selectedIndex, s.options[0].selected, s.options[1].selected, s.options[1].defaultSelected], [0, true, false, true]);
s.value = 'nothing'; eq('no such value', [s.selectedIndex, s.value], [-1, '']); s.selectedIndex = 2; eq('selectedIndex', s.value, '3'); s.options[1].selected = true; eq('option.selected', [s.selectedIndex, s.selectedOptions.length, s.selectedOptions[0].index], [1, 1, 1]);
eq('first enabled', [$('#e').selectedIndex, $('#e').value], [1, 'k']);
eq('multiple', [m.value, m.selectedIndex, Array.from(m.selectedOptions, function (o) { return o.value; }).join()], ['x', 0, 'x,z']); m.options[1].selected = true; eq('more of them', m.selectedOptions.length, 3); m.options[0].selected = false; eq('less', m.value, 'y');
var o = new Option('New', 'n', false, true); eq('Option', [o.text, o.value, o.selected, o.defaultSelected, o.index], ['New', 'n', true, false, 0]);
s.add(o); eq('add', [s.length, s.value, o.index, o.parentNode === s], [4, 'n', 3, true]); s.add(new Option('Before'), 0); eq('add before', [s.length, s.options[0].text, s.options[0].value, s.value], [5, 'Before', 'Before', 'n']);
s.remove(0); eq('remove', [s.length, s.options[0].value], [4, '1']); s.remove(3); eq('the chosen one goes', [s.length, s.selectedIndex], [3, 0]); s.options.length = 1; eq('length', [s.length, s.innerHTML.indexOf('Three')], [1, -1]); s.options[1] = new Option('Z', 'z'); eq('options[1] =', [s.length, s.options[1].value, s.item(1).text, s.options.item(9)], [2, 'z', 'Z', null]); s.length = 0; eq('empty', [s.selectedIndex, s.value], [-1, '']);
s.innerHTML = '<optgroup label="G"><option value="g1">1<option value="g2">2</optgroup><option>3'; eq('groups', [s.length, s.value, s.options[1].parentNode.label], [3, 'g1', 'G']); s.selectedIndex = 1;

// textarea
eq('textarea', [a.value, a.defaultValue, a.textLength, a.textContent], ['first\nsecond', 'first\nsecond', 12, 'first\nsecond']); a.value = 'x\r\ny'; eq('textarea set', [a.value, a.defaultValue], ['x\ny', 'first\nsecond']); a.defaultValue = 'dd'; eq('its default', [a.value, a.textContent], ['x\ny', 'dd']);

// selection in a field
t.value = 'hello world'; eq('caret after set', [t.selectionStart, t.selectionEnd], [11, 11]); t.setSelectionRange(2, 5); eq('range', [t.selectionStart, t.selectionEnd, t.selectionDirection === 'none' || t.selectionDirection === 'forward'], [2, 5, true]);
t.setRangeText('LLO'); eq('setRangeText', t.value, 'heLLO world'); t.setRangeText('__', 0, 2, 'end'); eq('setRangeText end', [t.value, t.selectionStart, t.selectionEnd], ['__LLO world', 2, 2]); t.setSelectionRange(5, 99); eq('clamped', t.selectionEnd, 11);
t.selectionStart = 3; t.selectionEnd = 4; eq('one by one', [t.selectionStart, t.selectionEnd], [3, 4]); t.select(); eq('select()', [t.selectionStart, t.selectionEnd], [0, 11]); eq('not for boxes', c.selectionStart, null); throws('nor to set', function () { c.setSelectionRange(0, 0); }, 'InvalidStateError');

// labels, disabled
eq('labels', [t.labels.length, t.labels[0].id, $('#inl').labels[0].id, $('#lb').htmlFor, $('#lb').control === t, $('#lb2').control.id], [1, 'lb', 'lb2', 't', true, 'inl']);
eq('disabled', [$('#off').disabled, $('#fi').disabled, $('#fi').matches(':disabled'), $('#lg').matches(':disabled'), $('#fs').disabled, t.disabled], [true, false, true, false, true, false]);
var hits = 0; $('#off').onclick = function () { hits++; }; $('#off').click(); eq('disabled hears no click', hits, 0);

// what is sent
t.value = 'ü & 1'; $('#p').value = 'pw'; c.checked = true; a.value = 'l1\nl2'; m.options[2].selected = false;
var d = new FormData(f), list = []; d.forEach(function (v, k) { list.push(k + '=' + v); });
eq('FormData', list, ['t=ü & 1', 'p=pw', 'c=yes', 'r=c', 's=g2', 'm=y', 'e=k', 'a=l1\nl2', 'h=hid', 'lg=in legend', 'far=away']);
eq('with a button', [new FormData(f, $('#b')).get('b'), new FormData(f).has('b')], ['bv', false]); eq('as query', new URLSearchParams(new FormData(f)).toString().slice(0, 20), 't=%C3%BC+%26+1&p=pw&'.slice(0, 20));
function more(e) { e.formData.append('extra', '1'); } f.addEventListener('formdata', more); eq('formdata event', new FormData(f).get('extra'), '1'); f.removeEventListener('formdata', more);

// reset
f.addEventListener('reset', function () { list = ['reset ' + t.value]; }); f.reset();
eq('reset', [list[0], t.value, $('#p').value, c.checked, $('#r2').checked, a.value, s.value, m.selectedOptions.length], ['reset ü & 1', 'four', '', false, true, 'dd', 'g1', 2]);
t.setAttribute('value', 'five'); eq('clean again', t.value, 'five'); f.addEventListener('reset', function (e) { e.preventDefault(); }); t.value = 'keep'; f.reset(); eq('prevented', t.value, 'keep');

// validity
var v = $('#v'), bad = []; v.addEventListener('invalid', function (e) { bad.push(e.target.id); }, true);
eq('validity', [$('#v1').validity.valueMissing, $('#v1').validity.valid, $('#v2').validity.typeMismatch, $('#v3').validity.stepMismatch, $('#v4').validity.patternMismatch, t.validity.valid, t.willValidate], [true, false, true, true, true, true, true]);
eq('checkValidity', [v.checkValidity(), bad.join(), t.checkValidity()], [false, 'v1,v2,v3,v4', true]); ok('a message', $('#v1').validationMessage.length > 0);
$('#v1').value = 'x'; $('#v2').value = 'a@b.example'; $('#v3').value = '4'; $('#v4').value = 'abc'; eq('all well', [v.checkValidity(), $('#v1').validationMessage], [true, '']);
$('#v1').setCustomValidity('No.'); eq('custom', [$('#v1').validity.customError, $('#v1').validationMessage, v.checkValidity()], [true, 'No.', false]); $('#v1').setCustomValidity(''); $('#v3').value = '12'; eq('range', [$('#v3').validity.rangeOverflow, $('#v3').valueAsNumber], [true, 12]);
var n = $('#v3'); n.value = '4'; n.stepUp(); eq('stepUp', n.value, '6'); n.stepDown(2); eq('stepDown', n.value, '2'); n.value = 'abc'; eq('not a number', [n.value, isNaN(n.valueAsNumber)], ['', true]); n.valueAsNumber = 8; eq('valueAsNumber', n.value, '8');
var g = document.createElement('input'); g.type = 'range'; eq('range input', [g.value, g.min, g.max], ['50', '', '']); g.value = '500'; eq('range clamps', g.value, '100'); g.type = 'color'; eq('colour', g.value, '#000000');

// submitting: stopped here, so that the page stays
var sent = []; v.onsubmit = function (e) { sent.push(e.submitter ? e.submitter.id : 'none', e instanceof SubmitEvent); e.preventDefault(); };
$('#v3').value = '4'; v.requestSubmit(); eq('requestSubmit', sent, ['none', true]); sent = []; $('#v1').value = ''; v.requestSubmit(); eq('not when invalid', sent, []); v.noValidate = true; v.requestSubmit(); eq('novalidate', sent, ['none', true]);
var sb = document.createElement('button'); sb.id = 'sb'; v.append(sb); sent = []; sb.click(); eq('button', sent, ['sb', true]); throws('a stranger as submitter', function () { v.requestSubmit($('#b')); }, 'NotFoundError');
eq('output', [$('#o').value, $('#o').defaultValue], ['out', 'out']); $('#o').value = '7'; eq('output set', [$('#o').textContent, $('#o').value], ['7', '7']);
var pr = document.createElement('progress'); eq('progress', [pr.position, pr.value, pr.max], [-1, 0, 1]); pr.max = 4; pr.value = 1; eq('progress set', [pr.position, pr.value], [0.25, 1]);
// prints: [go POST http://site.example/go t=keep&p=&r=b&s=g1&m=x&m=z&e=k&a=dd&h=hid&lg=in+legend&far=away]
f.submit(); window.finished = true;                   // the hint at the invalid field stays for five seconds
