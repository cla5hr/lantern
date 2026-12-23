// Body of function (N, window): members of elements that are rarely used. The native side puts stand-ins with these
// names on the prototypes (JB_MORE in moth/bind.tlw); the first use of one runs this file, which defines the real ones.
'use strict';
const { document, Event, Node } = window;
const S = Symbol('state');
const fail = (name, msg) => N.error(name, msg);
const P = tag => Object.getPrototypeOf(document.createElement(tag));
const add = (proto, members) => { for (const k of Object.keys(Object.getOwnPropertyDescriptors(members))) { const d = Object.getOwnPropertyDescriptor(members, k); d.enumerable = true; d.configurable = true; Object.defineProperty(proto, k, d); } };
const st = el => el[S] || (Object.defineProperty(el, S, { value: {} }), el[S]);
const is = (el, ...tags) => !!el && el.nodeType === 1 && tags.includes(el.localName);

// ---- tables --------------------------------------------------------------------------------------------
const child = (t, name) => Array.from(t.children).find(c => is(c, name)) || null;
const range = (i, n) => { if (i < -1 || i > n) throw fail('IndexSizeError', 'There is no row or cell of this number'); };
function part(name, place) {
  const make = t => { let e = child(t, name); if (!e) { e = document.createElement(name); place(t, e); } return e; };
  return { make, drop: t => { const e = child(t, name); if (e) e.remove(); }, set: (t, v) => { if (v !== null && !is(v, name)) throw v instanceof Node ? fail('HierarchyRequestError', 'The value is not a ' + name) : new TypeError('The value is not a ' + name); const e = child(t, name); if (e) e.remove(); if (v) place(t, v); } };
}
const caption = part('caption', (t, e) => t.prepend(e)), foot = part('tfoot', (t, e) => t.append(e));
const head = part('thead', (t, e) => { const ref = Array.from(t.children).find(c => !is(c, 'caption', 'colgroup')) || null; t.insertBefore(e, ref); });
add(P('table'), {
  get caption() { return child(this, 'caption'); }, set caption(v) { caption.set(this, v); },
  get tHead() { return child(this, 'thead'); }, set tHead(v) { head.set(this, v); },
  get tFoot() { return child(this, 'tfoot'); }, set tFoot(v) { foot.set(this, v); },
  createCaption() { return caption.make(this); }, deleteCaption() { caption.drop(this); },
  createTHead() { return head.make(this); }, deleteTHead() { head.drop(this); },
  createTFoot() { return foot.make(this); }, deleteTFoot() { foot.drop(this); },
  createTBody() { const b = document.createElement('tbody'), all = this.tBodies; if (all.length) all[all.length - 1].after(b); else this.append(b); return b; },
  insertRow(i = -1) {
    const rows = this.rows, n = rows.length, r = document.createElement('tr');
    range(i, n);
    if (!n) (this.tBodies.length ? this.tBodies[this.tBodies.length - 1] : this.createTBody()).append(r);
    else if (i === -1 || i === n) rows[n - 1].after(r); else rows[i].before(r);
    return r;
  },
  deleteRow(i) { const n = this.rows.length; range(i, n - 1); if (i === -1) i = n - 1; if (n) this.rows[i].remove(); }
});
add(P('tbody'), {
  insertRow(i = -1) { const n = this.rows.length, r = document.createElement('tr'); range(i, n); this.insertBefore(r, i === -1 || i === n ? null : this.rows[i]); return r; },
  deleteRow(i) { const n = this.rows.length; range(i, n - 1); if (i === -1) i = n - 1; if (n) this.rows[i].remove(); }
});
add(P('tr'), {
  insertCell(i = -1) { const n = this.cells.length, c = document.createElement('td'); range(i, n); this.insertBefore(c, i === -1 || i === n ? null : this.cells[i]); return c; },
  deleteCell(i) { const n = this.cells.length; range(i, n - 1); if (i === -1) i = n - 1; if (n) this.cells[i].remove(); }
});

// ---- dialogs ----------------------------------------------------------------------------------------------------
add(P('dialog'), {
  get returnValue() { return st(this).value || ''; }, set returnValue(v) { st(this).value = String(v); },
  show() { if (this.open) return; st(this).before = document.activeElement; this.open = true; enter(this); },
  showModal() {
    if (this.open) throw fail('InvalidStateError', 'The dialog is already open');
    if (!this.isConnected) throw fail('InvalidStateError', 'The dialog is not in the document');
    st(this).before = document.activeElement; st(this).modal = true;
    this.setAttribute('open', ''); this.setAttribute('data-moth-modal', ''); N.shown(this, true);       // the page's own style sheet places modal dialogs by this mark
    enter(this);
  },
  close(v) {
    if (!this.open) return;
    this.removeAttribute('open'); this.removeAttribute('data-moth-modal'); N.shown(this, false);
    if (v !== undefined) st(this).value = String(v);
    const b = st(this).before; st(this).before = null;
    if (b && b !== document.body && b.focus) b.focus();
    N.task(() => N.fire(this, new Event('close')));
  },
  requestClose(v) { if (this.open && N.fire(this, new Event('cancel', { cancelable: true }))) this.close(v); }
});
function enter(d) { const f = d.querySelector('[autofocus]') || d.querySelector('button, input:not([type=hidden]), select, textarea, a[href], [tabindex]'); if (f) f.focus(); }

// ---- validity of form controls -------------------------------------------------------------------------------------------
const NUMERIC = ['number', 'range'], DATED = ['date', 'month', 'week', 'time', 'datetime-local'];
function toNumber(type, v) {                      // NaN if v doesn't fit the type
  if (v === '') return NaN;
  let m;
  switch (type) {
    case 'number': case 'range': return /^-?(\d+(\.\d+)?|\.\d+)([eE][-+]?\d+)?$/.test(v) ? Number(v) : NaN;
    case 'date': m = /^(\d{4,})-(\d\d)-(\d\d)$/.exec(v); if (!m) return NaN; { const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? d.getTime() : NaN; }
    case 'month': m = /^(\d{4,})-(\d\d)$/.exec(v); return m && m[2] >= 1 && m[2] <= 12 ? (m[1] - 1970) * 12 + (m[2] - 1) : NaN;
    case 'week': m = /^(\d{4,})-W(\d\d)$/.exec(v); if (!m || m[2] < 1 || m[2] > 53) return NaN; { const j = new Date(Date.UTC(+m[1], 0, 4)); return j.getTime() - ((j.getUTCDay() + 6) % 7) * 864e5 + (m[2] - 1) * 6048e5; }
    case 'time': m = /^(\d\d):(\d\d)(?::(\d\d(?:\.\d{1,3})?))?$/.exec(v); return m && m[1] < 24 && m[2] < 60 && (m[3] || 0) < 60 ? m[1] * 36e5 + m[2] * 6e4 + Math.round((m[3] || 0) * 1000) : NaN;
    case 'datetime-local': m = /^(\d{4,}-\d\d-\d\d)[T ](\d\d:\d\d.*)$/.exec(v); return m ? toNumber('date', m[1]) + toNumber('time', m[2]) : NaN;
  }
  return NaN;
}
const two = n => String(n).padStart(2, '0');
function fromNumber(type, n) {
  if (type === 'month') return Math.floor(n / 12) + 1970 + '-' + two((n % 12 + 12) % 12 + 1);
  if (type === 'number' || type === 'range') return String(n);
  const d = new Date(n), day = d.getUTCFullYear().toString().padStart(4, '0') + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate());
  const s = d.getUTCSeconds() + d.getUTCMilliseconds() / 1000, time = two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + (s ? ':' + (s < 10 ? '0' : '') + s : '');
  if (type === 'date') return day;
  if (type === 'time') return time;
  if (type === 'datetime-local') return day + 'T' + time;
  const t = new Date(n); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return t.getUTCFullYear() + '-W' + two(Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7));
}
const UNIT = { number: 1, range: 1, date: 864e5, month: 1, week: 6048e5, time: 1000, 'datetime-local': 1000 }, STEP = { number: 1, range: 1, date: 1, month: 1, week: 1, time: 60, 'datetime-local': 60 };
function stepOf(el) { const a = el.getAttribute('step'); if (a !== null && a.toLowerCase() === 'any') return 0; const v = parseFloat(a); return (v > 0 ? v : STEP[el.type]) * UNIT[el.type]; }
function baseOf(el) { const m = toNumber(el.type, el.min); if (!isNaN(m)) return m; const v = toNumber(el.type, el.getAttribute('value') || ''); return isNaN(v) ? el.type === 'week' ? -2592e5 : 0 : v; }
const quiet = el => el.disabled || el.closest('fieldset[disabled]') || is(el, 'object', 'output', 'fieldset') || (is(el, 'input') && ['hidden', 'reset', 'button'].includes(el.type)) || (is(el, 'button') && el.type !== 'submit') || (el.readOnly && !is(el, 'select')) || !!el.closest('datalist');
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
function judge(el) {
  const f = { valueMissing: false, typeMismatch: false, patternMismatch: false, tooLong: false, tooShort: false, rangeUnderflow: false, rangeOverflow: false, stepMismatch: false, badInput: false, customError: !!st(el).error }, type = is(el, 'input') ? el.type : el.localName, v = el.value;
  if (el.required && !el.readOnly) f.valueMissing = type === 'checkbox' ? !el.checked : type === 'radio' ? !el.checked && !(el.name && Array.from((el.form || document).querySelectorAll('input[type=radio]')).some(r => r.name === el.name && r.form === el.form && r.checked)) : v === '' || v === undefined;
  if (is(el, 'input', 'textarea') && v) {
    if (type === 'email') f.typeMismatch = !(el.multiple ? v.split(',').map(s => s.trim()) : [v]).every(s => EMAIL.test(s));
    if (type === 'url') f.typeMismatch = !N.url(v);
    const p = is(el, 'input') && ['text', 'search', 'tel', 'url', 'email', 'password'].includes(type) && el.getAttribute('pattern');
    if (p) try { f.patternMismatch = !new RegExp('^(?:' + p + ')$', 'u').test(v); } catch (e) {}
    if (['text', 'search', 'tel', 'url', 'email', 'password', 'textarea'].includes(type)) { f.tooShort = el.minLength > 0 && v.length < el.minLength && v !== el.defaultValue; f.tooLong = el.maxLength >= 0 && v.length > el.maxLength && v !== el.defaultValue; }
    if (type in UNIT) {
      const n = toNumber(type, v), lo = toNumber(type, el.min), hi = toNumber(type, el.max), s = stepOf(el);
      f.badInput = isNaN(n); f.rangeUnderflow = n < lo; f.rangeOverflow = n > hi;
      if (s && !isNaN(n)) { const k = (n - baseOf(el)) / s; f.stepMismatch = Math.abs(k - Math.round(k)) > 1e-7 * Math.max(1, Math.abs(k)); }
    }
  }
  f.valid = !Object.values(f).some(Boolean);
  return Object.defineProperty(f, Symbol.toStringTag, { value: 'ValidityState', configurable: true });
}
function text(el) {
  const v = judge(el);
  if (v.valid || quiet(el)) return '';
  if (v.customError) return st(el).error;
  if (v.valueMissing) return el.type === 'checkbox' ? 'Please tick this box.' : el.type === 'radio' ? 'Please choose one of these.' : is(el, 'select') ? 'Please choose something from the list.' : 'Please fill in this field.';
  if (v.typeMismatch) return el.type === 'email' ? 'Please enter an e-mail address.' : 'Please enter a complete address.';
  if (v.patternMismatch) return el.title ? 'Please use the wanted form: ' + el.title : 'Please use the wanted form.';
  if (v.tooShort) return 'Please use at least ' + el.minLength + ' characters.';
  if (v.tooLong) return 'Please use at most ' + el.maxLength + ' characters.';
  if (v.rangeUnderflow) return 'The value must be ' + el.min + ' or more.';
  if (v.rangeOverflow) return 'The value must be ' + el.max + ' or less.';
  if (v.stepMismatch) return 'Please enter one of the allowed values.';
  return 'Please enter a proper value.';
}
const valid = el => { if (quiet(el) || judge(el).valid) return true; N.fire(el, new Event('invalid', { cancelable: true })); return false; };
for (const t of ['input', 'textarea', 'select', 'button', 'output', 'fieldset', 'object']) add(P(t), {
  get validity() { return judge(this); },
  get validationMessage() { return text(this); },
  get willValidate() { return !quiet(this); },
  checkValidity() { return valid(this); },
  reportValidity() { const ok = valid(this); if (!ok) this.focus(); return ok; },
  setCustomValidity(s) { st(this).error = String(s); N.blame(this, String(s)); }
});
const each = f => Array.from(f.elements).filter(el => !is(el, 'fieldset') && !valid(el));
add(P('form'), { checkValidity() { return !each(this).length; }, reportValidity() { const bad = each(this); if (bad.length) bad[0].focus(); return !bad.length; } });
N.hook('closing', (el, v) => { st(el).value = v; });      // a form in a dialog was sent by this button
N.hook('wrong', el => text(el));
const step = (el, dir, n = 1) => {
  if (!(el.type in UNIT)) throw fail('InvalidStateError', 'This kind of input has no steps');
  const s = stepOf(el);
  if (!s) throw fail('InvalidStateError', 'This input has no steps');
  const type = el.type, lo = toNumber(type, el.min), hi = toNumber(type, el.max), b = baseOf(el);
  let v = toNumber(type, el.value); if (isNaN(v)) v = 0;
  const k = (v - b) / s, whole = Math.abs(k - Math.round(k)) < 1e-9;
  v = whole ? b + (Math.round(k) + dir * n) * s : b + (dir > 0 ? Math.ceil(k) + n - 1 : Math.floor(k) - n + 1) * s;
  if (v < lo) v = b + Math.ceil((lo - b) / s - 1e-9) * s; if (v > hi) v = b + Math.floor((hi - b) / s + 1e-9) * s;
  el.value = fromNumber(type, Number(v.toPrecision(15)));
};
add(P('input'), {
  get valueAsNumber() { return toNumber(this.type, this.value); },
  set valueAsNumber(n) { if (!(this.type in UNIT)) throw fail('InvalidStateError', 'This kind of input is not a number'); this.value = isNaN(n) ? '' : fromNumber(this.type, Number(n)); },
  get valueAsDate() { const n = DATED.includes(this.type) && this.type !== 'datetime-local' ? toNumber(this.type, this.value) : NaN; return isNaN(n) ? null : this.type === 'month' ? new Date(Date.UTC(1970, n)) : new Date(n); },
  set valueAsDate(d) { this.value = d === null ? '' : fromNumber(this.type, this.type === 'month' ? (d.getUTCFullYear() - 1970) * 12 + d.getUTCMonth() : d.getTime()); },
  stepUp(n) { step(this, 1, n); }, stepDown(n) { step(this, -1, n); }, showPicker() {}
});
for (const t of ['input', 'textarea']) add(P(t), {
  setRangeText(s, a = this.selectionStart, b = this.selectionEnd, mode = 'preserve') {
    if (a > b) throw fail('IndexSizeError', 'The start lies after the end');
    const v = this.value, i = this.selectionStart, j = this.selectionEnd; s = String(s);
    this.value = v.slice(0, a) + s + v.slice(b);
    const end = a + s.length, d = s.length - (Math.min(b, v.length) - a), move = p => p > b ? p + d : p > a ? end : p;
    if (mode === 'select') this.setSelectionRange(a, end); else if (mode === 'start') this.setSelectionRange(a, a); else if (mode === 'end') this.setSelectionRange(end, end); else this.setSelectionRange(move(i), move(j));
  }
});

// ---- sound and films: silent stand-ins ---------------------------------------------------------------------------------------------
const media = Object.getPrototypeOf(P('audio')), sound = el => is(el, 'audio');
const later = (el, ...types) => { for (const t of types) N.task(() => N.fire(el, new Event(t))); };
class TimeRanges { get length() { return 0; } start() { throw fail('IndexSizeError', 'There is no such part'); } end() { throw fail('IndexSizeError', 'There is no such part'); } }
add(media, {
  play() { const s = st(this); if (!sound(this)) return Promise.reject(fail('NotSupportedError', 'This browser shows no films')); s.playing = true; s.ended = false; later(this, 'play', 'playing'); if (!this.loop) { clearTimeout(s.t); s.t = window.setTimeout(() => { if (s.playing) { s.playing = false; s.ended = true; later(this, 'timeupdate', 'pause', 'ended'); } }, 50); } return Promise.resolve(); },
  pause() { const s = st(this); if (s.playing) { s.playing = false; later(this, 'timeupdate', 'pause'); } },
  load() { N.sound(this); },
  canPlayType(t) { return sound(this) && /^audio\/(mpeg|mp3|ogg|wav|x-wav|wave|webm|aac|mp4|flac)/i.test(String(t)) ? 'maybe' : ''; },
  fastSeek(t) { this.currentTime = t; },
  get paused() { return !st(this).playing; }, get ended() { return !!st(this).ended; }, get seeking() { return false; },
  get duration() { return NaN; }, get readyState() { return sound(this) && this.getAttribute('src') ? 4 : 0; }, get networkState() { return this.getAttribute('src') ? 1 : 0; },
  get currentTime() { return st(this).time || 0; }, set currentTime(v) { st(this).time = Number(v) || 0; later(this, 'seeking', 'timeupdate', 'seeked'); },
  get volume() { const v = st(this).volume; return v === undefined ? 1 : v; }, set volume(v) { v = Number(v); if (!(v >= 0 && v <= 1)) throw fail('IndexSizeError', 'The volume must be between 0 and 1'); st(this).volume = v; later(this, 'volumechange'); },
  get muted() { const m = st(this).muted; return m === undefined ? this.hasAttribute('muted') : m; }, set muted(v) { st(this).muted = !!v; later(this, 'volumechange'); },
  get playbackRate() { return st(this).rate || 1; }, set playbackRate(v) { st(this).rate = Number(v); later(this, 'ratechange'); },
  get defaultPlaybackRate() { return 1; }, set defaultPlaybackRate(v) {},
  get currentSrc() { return this.src; }, get error() { return null; }, get buffered() { return new TimeRanges(); }, get played() { return new TimeRanges(); }, get seekable() { return new TimeRanges(); }, get textTracks() { return []; }, get srcObject() { return st(this).object || null; }, set srcObject(v) { st(this).object = v; }
});
add(P('video'), { get videoWidth() { return 0; }, get videoHeight() { return 0; } });

// ---- pictures and the rest -----------------------------------------------------------------------------------------------------------------
add(P('img'), {
  decode() { return new Promise((ok, no) => { const end = () => N.imageState(this) === 1 ? ok() : no(fail('EncodingError', 'The picture could not be decoded')); if (this.complete) end(); else { this.addEventListener('load', end, { once: true }); this.addEventListener('error', end, { once: true }); } }); }
});

// ---- style sheets --------------------------------------------------------------------------------------
// The native side keeps every top rule of a sheet as text (N.sheet). The objects here are made from that text; when a
// script changes one, the text of the top rule it stands in is put together anew and takes the place of the old one.
function split(t) {                               // the rules (and loose declarations) in t, one after the other
  const out = [];
  let from = 0, deep = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '/' && t[i + 1] === '*') { const e = t.indexOf('*/', i + 2); i = e < 0 ? t.length : e + 1; continue; }
    if (c === '"' || c === "'") { while (++i < t.length && t[i] !== c) if (t[i] === '\\') i++; continue; }
    if (c === '\\') { i++; continue; }
    if (c === '(' || c === '[' || c === '{') deep++;
    else if (c === ')' || c === ']' || c === '}') { deep--; if (c === '}' && deep <= 0) { out.push(t.slice(from, i + 1).trim()); from = i + 1; deep = 0; } }
    else if (c === ';' && deep === 0) { out.push(t.slice(from, i + 1).trim()); from = i + 1; }
  }
  const rest = t.slice(from).trim();
  if (rest) out.push(rest);
  return out.filter(x => x && x !== ';');
}
const bare = t => t.replace(/\/\*[\s\S]*?(\*\/|$)/g, '').trim();
class CSSRule {
  get cssText() { return textOf(this); } set cssText(v) {}
  get parentStyleSheet() { return this[S].sheet; }
  get parentRule() { return this[S].up; }
  get type() { return this[S].type; }
}
'STYLE_RULE CHARSET_RULE IMPORT_RULE MEDIA_RULE FONT_FACE_RULE PAGE_RULE KEYFRAMES_RULE KEYFRAME_RULE _ NAMESPACE_RULE COUNTER_STYLE_RULE SUPPORTS_RULE'.split(' ').forEach((k, i) => { if (k !== '_') for (const o of [CSSRule, CSSRule.prototype]) Object.defineProperty(o, k, { value: i + 1, enumerable: true }); });
class CSSRuleList { get length() { return this[S].length; } item(i) { return this[S][i >>> 0] || null; } }
CSSRuleList.prototype[Symbol.iterator] = Array.prototype[Symbol.iterator];
function listOf(rules, l = Object.create(CSSRuleList.prototype)) { for (let i = rules.length; i < (l[S] || []).length; i++) delete l[i]; rules.forEach((r, i) => { l[i] = r; }); if (!l[S]) Object.defineProperty(l, S, { value: rules, writable: true }); else l[S] = rules; return l; }
function styleOf(rule, text) {                    // the declarations of a rule: those of an element nobody sees, watched
  const s = rule[S];
  if (s.style) return s.style;
  const el = s.el = document.createElement('i');
  el.setAttribute('style', text); let last = el.style.cssText;
  const look = () => { const now = el.style.cssText; if (now !== last) { last = now; s.touched = true; changed(rule); } };
  return s.style = new Proxy(el.style, {
    get(t, k) { if (k === 'parentRule') return rule; const v = t[k]; return typeof v === 'function' ? (...a) => { const r = v.apply(t, a); look(); return r; } : v; },
    set(t, k, v) { t[k] = v; look(); return true; }
  });
}
function kidsOf(rule) {                           // the rules inside a rule
  const s = rule[S];
  if (!s.kids) { s.kids = split(s.body).filter(t => t.endsWith('}')).map(t => make(t, s.sheet, rule)); s.list = listOf(s.kids); }
  return s.kids;
}
function textOf(rule) {
  const s = rule[S];
  if (s.body === null) return s.head + ';';
  const own = s.el ? s.el.style.cssText : s.plain ? bare(s.group ? '' : split(s.body).filter(t => !t.endsWith('}')).join(' ')) : '', kids = s.group || (s.kids && s.kids.length) || (s.type === 1 && s.body.includes('{')) ? kidsOf(rule).map(textOf) : [];
  if (s.group) return s.head + ' {' + kids.map(t => '\n  ' + t.replace(/\n/g, '\n  ')).join('') + '\n}';
  return s.head + ' { ' + (own && !own.endsWith(';') ? own + ';' : own) + (kids.length ? ' ' + kids.join(' ') : '') + (own || kids.length ? ' }' : '}');
}
function changed(rule) {
  let top = rule;
  while (top[S].up) top = top[S].up;
  const el = top[S].sheet[S], l = rulesOf(top[S].sheet), at = l.indexOf(top);
  if (at < 0) return;                             // it was taken out of its sheet
  const old = N.sheet(el, 1, at);
  N.sheet(el, 3, at);
  if (N.sheet(el, 2, textOf(top), at) !== true) N.sheet(el, 2, old, at);
}
class CSSGroupingRule extends CSSRule {
  get cssRules() { kidsOf(this); return this[S].list; }
  insertRule(t, at = 0) { const k = kidsOf(this); at >>>= 0; if (at > k.length) throw fail('IndexSizeError', 'There are only ' + k.length + ' rules'); const parts = split(String(t)); if (parts.length !== 1 || !parts[0].endsWith('}')) throw fail('SyntaxError', 'The rule could not be understood'); k.splice(at, 0, make(parts[0], this[S].sheet, this)); listOf(k, this[S].list); changed(this); return at; }
  deleteRule(at) { const k = kidsOf(this); at >>>= 0; if (at >= k.length) throw fail('IndexSizeError', 'There is no rule of this number'); const [r] = k.splice(at, 1), old = k.length; r[S].up = null; delete this[S].list[old]; listOf(k, this[S].list); changed(this); }
}
class CSSStyleRule extends CSSGroupingRule {
  get selectorText() { return this[S].head; }
  set selectorText(v) { v = String(v).trim(); try { document.createDocumentFragment().querySelector(v.replace(/&/g, '*').replace(/::[-\w]+(\([^)]*\))?/g, '') || '*'); } catch (e) { return; } this[S].head = v; changed(this); }
  get style() { return styleOf(this, split(this[S].body).filter(t => !t.endsWith('}')).join(' ')); }
  set style(v) { this.style.cssText = String(v); }
}
class CSSConditionRule extends CSSGroupingRule { get conditionText() { return this[S].head.replace(/^@[-\w]+\s*/, ''); } }
class MediaList {
  get mediaText() { return this[S].get(); } set mediaText(v) { this[S].set(String(v)); } get length() { return words(this).length; } item(i) { return words(this)[i] || null; } toString() { return this.mediaText; }
  appendMedium(m) { const l = words(this); if (!l.includes(m)) this.mediaText = l.concat(m).join(', '); } deleteMedium(m) { this.mediaText = words(this).filter(x => x !== m).join(', '); }
}
const words = l => l.mediaText.split(',').map(x => x.trim()).filter(Boolean), mediaList = (get, set) => Object.defineProperty(Object.create(MediaList.prototype), S, { value: { get, set } });
class CSSMediaRule extends CSSConditionRule { get media() { return mediaList(() => this.conditionText, v => { this[S].head = '@media ' + v; changed(this); }); } }
class CSSSupportsRule extends CSSConditionRule {}
class CSSContainerRule extends CSSConditionRule {}
class CSSLayerBlockRule extends CSSGroupingRule { get name() { return this[S].head.replace(/^@layer\s*/i, ''); } }
class CSSImportRule extends CSSRule { get href() { return (/url\(\s*["']?([^"')]*)|["']([^"']*)/.exec(this[S].head) || []).slice(1).find(Boolean) || ''; } }
class CSSFontFaceRule extends CSSRule { get style() { return styleOf(this, this[S].body); } }
class CSSKeyframeRule extends CSSRule { get keyText() { return this[S].head; } set keyText(v) { this[S].head = String(v); changed(this); } get style() { return styleOf(this, this[S].body); } }
class CSSKeyframesRule extends CSSRule {
  get name() { return this[S].head.replace(/^@[-\w]+\s*/, '').replace(/^(["'])(.*)\1$/, '$2'); } set name(v) { this[S].head = '@keyframes ' + v; changed(this); }
  get cssRules() { kidsOf(this); return this[S].list; }
  findRule(k) { return kidsOf(this).find(r => same(r[S].head) === same(k)) || null; }
  appendRule(t) { const k = kidsOf(this); k.push(make(String(t), this[S].sheet, this)); listOf(k, this[S].list); changed(this); }
  deleteRule(q) { const k = kidsOf(this), i = k.findIndex(r => same(r[S].head) === same(q)); if (i < 0) return; k.splice(i, 1); listOf(k, this[S].list); delete this[S].list[k.length]; changed(this); }
}
const same = k => String(k).toLowerCase().split(',').map(x => x.trim().replace(/^from$/, '0%').replace(/^to$/, '100%')).join();
function make(t, sheet, up) {
  t = t.replace(/^(\s|\/\*[\s\S]*?\*\/)+/, '');
  const open = split(t).length ? t.search(/\{/) : -1, name = (/^@(?:-\w+-)?([-\w]+)/.exec(t) || [])[1], block = open >= 0 && (name !== 'import' && name !== 'charset');
  const [C, type, group] = name === undefined ? up && up[S].type === 7 ? [CSSKeyframeRule, 8] : [CSSStyleRule, 1] : { media: [CSSMediaRule, 4, true], supports: [CSSSupportsRule, 12, true], container: [CSSContainerRule, 0, true], layer: block ? [CSSLayerBlockRule, 0, true] : [CSSRule, 0], scope: [CSSGroupingRule, 0, true], keyframes: [CSSKeyframesRule, 7, true], import: [CSSImportRule, 3], 'font-face': [CSSFontFaceRule, 5], page: [CSSRule, 6], namespace: [CSSRule, 10] }[name.toLowerCase()] || [CSSRule, 0];
  const r = Object.create(C.prototype);
  Object.defineProperty(r, S, { value: { sheet, up: up || null, type, group: !!group, plain: true, head: bare(block ? t.slice(0, open) : t.replace(/;\s*$/, '')).replace(/\s+/g, ' '), body: block ? t.slice(open + 1, t.lastIndexOf('}') > open ? t.lastIndexOf('}') : t.length) : null } });
  return r;
}
class StyleSheet {
  get type() { return 'text/css'; } get ownerNode() { return made.has(this) ? null : this[S]; } get href() { const e = this[S]; return is(e, 'link') ? e.href : null; } get title() { return this[S].title || null; } get parentStyleSheet() { return null; }
  get media() { const e = this[S]; return mediaList(() => e.getAttribute('media') || '', v => e.setAttribute('media', v)); } set media(v) { this[S].setAttribute('media', v); }
  get disabled() { return N.sheet(this[S], 4) === true; } set disabled(v) { N.sheet(this[S], 5, !!v); }
}
function rulesOf(sheet) {                         // the same objects as long as the sheet is the same
  const el = sheet[S], s = st(el), id = N.sheet(el, 6), n = N.sheet(el, 0);
  if (s.id !== id || s.rules.length !== Math.max(n, 0)) { s.id = id; s.rules = []; for (let i = 0; i < n; i++) s.rules.push(make(N.sheet(el, 1, i), sheet, null)); s.list = listOf(s.rules); }
  return s.rules;
}
const made = new WeakSet(), adopted = new WeakMap();        // sheets made with new, and the lists of the trees that use them
class CSSStyleSheet extends StyleSheet {
  constructor(o) {
    super(); const el = document.createElement('style'); Object.defineProperty(this, S, { value: el }); st(el).sheet = this; made.add(this);
    N.made(el, ''); if (o && o.disabled) this.disabled = true; if (o && o.media !== undefined) el.media = typeof o.media === 'string' ? o.media : o.media.mediaText;
  }
  replaceSync(text) { if (!made.has(this)) throw fail('NotAllowedError', 'Only sheets made with new CSSStyleSheet() can be replaced'); N.made(this[S], String(text).replace(/@import[^;]*;/g, '')); }
  replace(text) { try { this.replaceSync(text); return Promise.resolve(this); } catch (e) { return Promise.reject(e); } }
  get cssRules() { if (N.sheet(this[S], 7) !== true) throw fail('SecurityError', 'The style sheet comes from another site'); rulesOf(this); return st(this[S]).list; }
  get rules() { return this.cssRules; } get ownerRule() { return null; }
  insertRule(text, at = 0) {
    const el = this[S], l = this.cssRules[S]; at >>>= 0;
    if (at > l.length) throw fail('IndexSizeError', 'There are only ' + l.length + ' rules');
    if (N.sheet(el, 2, String(text), at) !== true) throw fail('SyntaxError', 'The rule could not be understood');
    l.splice(at, 0, make(N.sheet(el, 1, at), this, null)); listOf(l, st(el).list);
    return at;
  }
  deleteRule(at) { const el = this[S], l = this.cssRules[S]; at >>>= 0; if (N.sheet(el, 3, at) !== true) throw fail('IndexSizeError', 'There is no rule of this number'); l.splice(at, 1); delete st(el).list[l.length]; listOf(l, st(el).list); }
  addRule(sel, body, at) { this.insertRule(sel + '{' + body + '}', at === undefined ? this.cssRules.length : at); return -1; } removeRule(at = 0) { this.deleteRule(at); }
}
function adopt(root, list) {
  list = Array.from(list); for (const s of list) if (!(s instanceof CSSStyleSheet)) throw new TypeError('This is not a CSSStyleSheet'); else if (!made.has(s)) throw fail('NotAllowedError', 'Only sheets made with new CSSStyleSheet() can be adopted');
  let l = adopted.get(root); if (!l) adopted.set(root, l = { of: [] }); l.of = list; N.adopt(root, list.map(s => s[S]));
}
const adoptedOf = {                                // the list is an array that tells about every change
  get adoptedStyleSheets() {
    let l = adopted.get(this); if (!l) adopted.set(this, l = { of: [] });
    if (!l.view || l.seen !== l.of) { const root = this, of = l.seen = l.of; let q = false; const tell = () => { if (l.of !== of) return; if (!q) { q = true; try { N.adopt(root, of.filter(s => made.has(s)).map(s => s[S])); } finally { q = false; } } };
      l.view = new Proxy(of, { set(t, k, v) { if (k !== 'length' && !made.has(v)) throw new TypeError('This is not a CSSStyleSheet made with new'); t[k] = v; tell(); return true; }, deleteProperty(t, k) { delete t[k]; return true; } }); }
    return l.view;
  },
  set adoptedStyleSheets(v) { adopt(this, v); }
};
const sheetOf = el => { if (N.sheet(el, 0) < 0) return null; const s = st(el); if (!s.sheet) { s.sheet = Object.create(CSSStyleSheet.prototype); Object.defineProperty(s.sheet, S, { value: el }); } return s.sheet; };
for (const C of [CSSRule, CSSRuleList, CSSGroupingRule, CSSStyleRule, CSSConditionRule, CSSMediaRule, CSSSupportsRule, CSSContainerRule, CSSLayerBlockRule, CSSImportRule, CSSFontFaceRule, CSSKeyframeRule, CSSKeyframesRule, MediaList, StyleSheet, CSSStyleSheet]) Object.defineProperty(C.prototype, Symbol.toStringTag, { value: C.name, configurable: true });
add(Document.prototype, adoptedOf); add(ShadowRoot.prototype, adoptedOf); add(ShadowRoot.prototype, { get styleSheets() { const l = Array.from(this.querySelectorAll('style, link')).map(sheetOf).filter(Boolean); l.item = i => l[i] || null; return l; } });
add(P('link'), { get sheet() { return sheetOf(this); } });
add(P('style'), { get sheet() { return sheetOf(this); }, get disabled() { const s = sheetOf(this); return !!s && s.disabled; }, set disabled(v) { const s = sheetOf(this); if (s) s.disabled = v; } });
// ---- element.animate() -------------------------------------------------------------------------------------------
let token = null; const moving = new Set();
const NOT_CSS = new Set(['offset', 'easing', 'composite', 'computedOffset']);
const dashed = k => k === 'cssFloat' ? 'float' : k === 'cssOffset' ? 'offset' : k.startsWith('--') ? k : k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
function framesOf(f) {                             // → [[offset, 'left: 5px; …', easing], …]
  if (f === null || f === undefined) return [];
  let l = [];
  if (typeof f[Symbol.iterator] === 'function') l = Array.from(f, x => { const css = Object.keys(x).filter(k => !NOT_CSS.has(k)).map(k => dashed(k) + ':' + x[k]).join(';'); return [x.offset === undefined || x.offset === null ? null : +x.offset, css, x.easing || '']; });
  else {
    const at = new Map(), eases = [].concat(f.easing || []), offs = f.offset === undefined ? [] : [].concat(f.offset);
    for (const k of Object.keys(f)) if (!NOT_CSS.has(k)) { const v = [].concat(f[k]); v.forEach((x, i) => { const o = offs[i] !== undefined && offs[i] !== null ? +offs[i] : v.length === 1 ? 1 : i / (v.length - 1); at.set(o, (at.get(o) || '') + dashed(k) + ':' + x + ';'); }); }
    l = Array.from(at).sort((a, b) => a[0] - b[0]).map(([o, css], i) => [o, css, eases.length ? eases[i % eases.length] : '']);
  }
  if (!l.length) return l;
  if (l[l.length - 1][0] === null) l[l.length - 1][0] = 1;
  if (l[0][0] === null) l[0][0] = 0;
  for (let i = 1; i < l.length; i++) if (l[i][0] === null) { let j = i; while (l[j][0] === null) j++; const a = l[i - 1][0], b = l[j][0]; for (let k = i; k < j; k++) l[k][0] = a + (b - a) * (k - i + 1) / (j - i + 1); }
  for (let i = 0; i < l.length; i++) if (!(l[i][0] >= 0 && l[i][0] <= 1) || (i && l[i][0] < l[i - 1][0])) throw new TypeError('The offsets of the frames must grow from 0 to 1');
  return l;
}
function start(a) {
  const s = a[S], h = s.how, dirs = ['normal', 'reverse', 'alternate', 'alternate-reverse'], fills = ['none', 'forwards', 'backwards', 'both'];
  s.over = ''; s.id = N.anim(0, s.n, s.keys.flat(), s.dur, +h.delay || 0, s.many === Infinity ? 1e9 : s.many, Math.max(0, dirs.indexOf(h.direction)), Math.max(0, fills.indexOf(h.fill)), h.easing || 'linear');
  moving.add(a);
}
class Animation extends EventTarget {
  constructor(t) { super(); if (!t || t !== token) throw new TypeError('Illegal constructor'); }
  get id() { return this[S].name; } set id(v) { this[S].name = String(v); }
  get playState() { const s = this[S]; if (s.over) return s.over; const p = N.anim(2, s.n, s.id); return p < 0 ? 'finished' : p & 4 ? 'paused' : (p & 3) === 2 ? 'finished' : 'running'; }
  get currentTime() { const s = this[S]; if (s.over === 'idle') return null; const t = N.anim(1, s.n, s.id), all = (+s.how.delay || 0) + s.dur * s.many; return t < 0 || s.over ? all : Math.min(t, all); }
  set currentTime(v) { const s = this[S]; if (s.over) start(this); N.anim(3, s.n, s.id, 4, +v || 0); }
  get playbackRate() { return 1; } get pending() { return false; } get startTime() { return null; } get replaceState() { return 'active'; }
  get effect() { const s = this[S]; return { target: s.n, getTiming: () => ({ duration: s.dur, iterations: s.many, delay: +s.how.delay || 0, easing: s.how.easing || 'linear', direction: s.how.direction || 'normal', fill: s.how.fill || 'auto' }), getKeyframes: () => s.keys.map(k => ({ offset: k[0], easing: k[2] || 'linear' })) }; }
  get finished() { return this[S].done; } get ready() { return Promise.resolve(this); }
  play() { const s = this[S]; if (s.over) { if (s.over === 'finished') s.done = new Promise((y, n) => { s.yes = y; s.no = n; }); start(this); } else N.anim(3, s.n, s.id, 3, 0); }
  pause() { const s = this[S]; if (!s.over) N.anim(3, s.n, s.id, 2, 0); }
  finish() { const s = this[S]; if (s.many === Infinity) throw fail('InvalidStateError', 'An animation without an end cannot be finished'); if (!s.over) N.anim(3, s.n, s.id, 1, 0); }
  cancel() { const s = this[S]; if (s.over !== 'idle') { if (!s.over || s.how.fill) N.anim(3, s.n, s.id, 0, 0); ended(this, 'cancel'); } }
  reverse() { const s = this[S], d = s.how.direction; s.how = Object.assign({}, s.how, { direction: d === 'reverse' ? 'normal' : 'reverse' }); if (!s.over) N.anim(3, s.n, s.id, 0, 0); start(this); }
  commitStyles() {} persist() {} updatePlaybackRate() {}
}
for (const w of ['finish', 'cancel']) Object.defineProperty(Animation.prototype, 'on' + w, { get() { return this[S].on[w] || null; }, set(f) { this[S].on[w] = f; }, configurable: true, enumerable: true });
Object.defineProperty(Animation.prototype, Symbol.toStringTag, { value: 'Animation', configurable: true });
function ended(a, how) {
  const s = a[S]; if (s.over) return;
  s.over = how === 'finish' ? 'finished' : 'idle'; moving.delete(a);
  if (how === 'finish') s.yes(a); else s.no(fail('AbortError', 'The animation was cancelled'));
  N.task(() => { const e = new Event(how); if (typeof s.on[how] === 'function') s.on[how].call(a, e); N.fire(a, e); });
}
N.hook('moved', (n, type, name, at, pseudo) => {
  if (pseudo === 'script') { if (type !== 'start') for (const a of moving) if (a[S].n === n && String(a[S].id) === name) { ended(a, type); break; } return; }
  const o = { bubbles: true, elapsedTime: at, pseudoElement: pseudo };
  N.fire(n, type.startsWith('transition') ? new window.TransitionEvent(type, Object.assign(o, { propertyName: name })) : new window.AnimationEvent(type, Object.assign(o, { animationName: name, cancelable: false })));
});

// ---- popovers ------------------------------------------------------------------------------------------------------
const shown = [];                                  // the open ones that a click elsewhere closes, in the order of opening
const kindOf = n => { const v = n.getAttribute('popover'); return v === null ? null : /^(manual|hint)$/i.test(v) ? v.toLowerCase() : 'auto'; };
const said = (n, from, to) => { const o = { oldState: from, newState: to }; return o; };
function pop(n, on, by) {
  const kind = kindOf(n); if (kind === null) throw fail('NotSupportedError', 'This element has no popover attribute');
  const is = N.shown(n); if (on === is) return is;
  if (on && !n.isConnected) throw fail('InvalidStateError', 'The element is not in the document');
  if (on) {
    if (!N.fire(n, new window.ToggleEvent('beforetoggle', Object.assign(said(n, 'closed', 'open'), { cancelable: true })))) return false;
    if (!n.isConnected || N.shown(n)) return N.shown(n);
    if (kind !== 'manual') { hideAll(shown.find(p => p.contains(n) || (by && p.contains(by))) || null); shown.push(n); }
    st(n).before = document.activeElement; N.shown(n, true);
    const f = n.hasAttribute('autofocus') ? n : n.querySelector('[autofocus]'); if (f) f.focus();
  } else {
    const i = shown.indexOf(n); if (i >= 0) { while (shown.length > i + 1) pop(shown[shown.length - 1], false); shown.splice(shown.indexOf(n), 1); }
    N.fire(n, new window.ToggleEvent('beforetoggle', said(n, 'open', 'closed'))); N.shown(n, false);
    const b = st(n).before; st(n).before = null; if (b && n.contains(document.activeElement) && b.focus) b.focus();
  }
  N.task(() => N.fire(n, new window.ToggleEvent('toggle', said(n, on ? 'closed' : 'open', on ? 'open' : 'closed'))));
  return on;
}
function hideAll(until) { while (shown.length && shown[shown.length - 1] !== until) pop(shown[shown.length - 1], false); }
add(window.HTMLElement.prototype, { showPopover(o) { if (N.shown(this) && kindOf(this) !== null) return; pop(this, true, o && o.source); }, hidePopover() { pop(this, false); }, togglePopover(f) { if (f && typeof f === 'object') f = f.force; return pop(this, f === undefined ? !N.shown(this) : !!f); } });
N.hook('lightly', (n, key) => {                    // a press somewhere (n) or Escape (key)
  if (key && !shown.length) { const d = Array.from(document.querySelectorAll('dialog[data-moth-modal]')).pop(); if (!d) return false; d.requestClose(); return true; }
  if (!shown.length) return false;
  if (key) { pop(shown[shown.length - 1], false); return true; }
  const b = n && n.closest('[popovertarget]'), t = b && document.getElementById(b.getAttribute('popovertarget'));
  hideAll(shown.slice().reverse().find(p => (n && p.contains(n)) || p === t) || null); return false;
});
N.hook('popover', b => { const t = document.getElementById(b.getAttribute('popovertarget')), how = (b.getAttribute('popovertargetaction') || 'toggle').toLowerCase(); if (!t || kindOf(t) === null) return false; const on = how === 'show' ? true : how === 'hide' ? false : !N.shown(t); if (on !== N.shown(t)) pop(t, on, b); return true; });
add(window.HTMLButtonElement.prototype, { get popoverTargetElement() { const i = this.getAttribute('popovertarget'); return i ? document.getElementById(i) : null; }, set popoverTargetElement(n) { this.setAttribute('popovertarget', n && n.id || ''); }, get popoverTargetAction() { return (this.getAttribute('popovertargetaction') || 'toggle').toLowerCase(); }, set popoverTargetAction(v) { this.setAttribute('popovertargetaction', v); } });
add(window.Element.prototype, {
  animate(frames, how) {
    how = typeof how === 'object' && how ? how : { duration: how };
    const k = framesOf(frames), many = how.iterations === undefined ? 1 : +how.iterations, dur = typeof how.duration === 'number' ? how.duration : 0;
    if (!(many >= 0) || !(dur >= 0)) throw new TypeError('The duration and the number of iterations must not be negative');
    const a = new Animation(token = {}); token = null;
    const s = a[S] = { n: this, id: 0, keys: k, how, dur, many, wait: [], over: '', name: how.id || '', on: {} };
    s.done = new Promise((yes, no) => { s.yes = yes; s.no = no; }); s.done.catch(() => {});
    start(a);
    return a;
  },
  getAnimations() { return Array.from(moving).filter(a => a[S].n === this); }, checkVisibility() { return this.getClientRects().length > 0; },
  requestFullscreen() { return Promise.reject(new TypeError('Pages can not fill the screen here')); }, requestPointerLock() {}, setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture() { return false; }
});
const D = window.Document.prototype;
for (const k of ['createRange', 'createTreeWalker', 'createNodeIterator', 'getSelection']) add(D, { [k](...a) { void window.Range; return N.call('document', k, a); } });
add(D, {
  get fonts() { return FONTS; }, get styleSheets() { const l = Array.from(document.querySelectorAll('style, link')).map(sheetOf).filter(Boolean); l.item = i => l[i] || null; return l; }, get fullscreenElement() { return null; }, get fullscreenEnabled() { return false; }, get pointerLockElement() { return null; }, get timeline() { return { currentTime: window.performance.now() }; },
  exitFullscreen() { return Promise.resolve(); }, exitPointerLock() {}, getAnimations() { return []; }, startViewTransition(f) { const p = Promise.resolve(f && f()); return { finished: p, ready: p, updateCallbackDone: p, skipTransition() {} }; }
});
const FONTS = { status: 'loaded', size: 0, check() { return true; }, load() { return Promise.resolve([]); }, add() { return this; }, delete() { return false; }, forEach() {}, addEventListener() {}, removeEventListener() {} };
FONTS.ready = Promise.resolve(FONTS);
add(window.Navigator.prototype, {
  get clipboard() { return { writeText: async s => { N.clip(String(s)); }, readText: async () => { const s = N.clip(); if (s === false) throw fail('NotAllowedError', 'Reading the clipboard needs a click or a key'); return s; } }; },
  get permissions() { return { query: async o => ({ name: o && o.name, state: 'denied', onchange: null }) }; },
  sendBeacon(url, data = null) { void window.fetch; return N.call('beacon', url, data); }, vibrate() { return false; }
});
const marks = [];
const entry = (name, entryType, startTime, duration, detail) => ({ name, entryType, startTime, duration, detail, toJSON() { return { name, entryType, startTime, duration }; } });
const markAt = v => { if (typeof v === 'number') return v; const m = marks.filter(e => e.entryType === 'mark' && e.name === String(v)).pop(); if (!m) throw fail('SyntaxError', "There is no mark '" + v + "'"); return m.startTime; };
add(window.Performance.prototype, {
  mark(name, o = {}) { const e = entry(String(name), 'mark', o.startTime === undefined ? window.performance.now() : o.startTime, 0, o.detail === undefined ? null : o.detail); marks.push(e); return e; },
  measure(name, a, b) { const o = a && typeof a === 'object' ? a : { start: a, end: b }; const end = o.end === undefined ? window.performance.now() : markAt(o.end), start = o.start === undefined ? 0 : markAt(o.start), e = entry(String(name), 'measure', start, o.duration === undefined ? end - start : o.duration, o.detail === undefined ? null : o.detail); marks.push(e); return e; },
  getEntries() { return marks.slice(); }, getEntriesByType(t) { return marks.filter(e => e.entryType === t); }, getEntriesByName(n, t) { return marks.filter(e => e.name === n && (t === undefined || e.entryType === t)); },
  clearMarks(n) { drop('mark', n); }, clearMeasures(n) { drop('measure', n); }, clearResourceTimings() {}, setResourceTimingBufferSize() {}
});
function drop(type, n) { for (let i = marks.length; i--;) if (marks[i].entryType === type && (n === undefined || marks[i].name === n)) marks.splice(i, 1); }
return { StyleSheet, CSSStyleSheet, MediaList, CSSRuleList, CSSRule, CSSGroupingRule, CSSStyleRule, CSSConditionRule, CSSMediaRule, CSSSupportsRule, CSSContainerRule, CSSLayerBlockRule, CSSImportRule, CSSFontFaceRule, CSSKeyframeRule, CSSKeyframesRule };
