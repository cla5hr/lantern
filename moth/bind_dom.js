// Body of function (N, window): observers, media queries, ranges and selection, tree walkers, custom elements,
// messages, structured clones, matrices. Runs when one of these names is first used.
'use strict';
const S = Symbol('state');
const { document, EventTarget, Event, Node, Element } = window;
const tag = (C, name) => Object.defineProperty(C.prototype, Symbol.toStringTag, { value: name || C.name, configurable: true });
const fail = (name, msg) => N.error(name, msg);
const need = (n, k, what) => { if (n < k) throw new TypeError(k + ' argument' + (k > 1 ? 's' : '') + ' required, but only ' + n + ' present' + (what || '')); };
const isNode = v => v instanceof Node;
const fn = f => { if (typeof f !== 'function') throw new TypeError('The callback is not a function'); return f; };

// ---- MutationObserver ---------------------------------------------------------------------------------------
const watchers = new Set();
let queued = false;
class MutationRecord {}
tag(MutationRecord, 'MutationRecord');
const list = a => Object.assign(a, { item(i) { return this[i] || null; } });
class MutationObserver {
  constructor(f) { need(arguments.length, 1); this[S] = { f: fn(f), spots: [], records: [] }; }
  observe(node, o = {}) {
    if (!isNode(node)) throw new TypeError('The argument is not a Node');
    o = { childList: !!o.childList, subtree: !!o.subtree, attributes: o.attributes === undefined ? o.attributeOldValue !== undefined || o.attributeFilter !== undefined : !!o.attributes, characterData: o.characterData === undefined ? o.characterDataOldValue !== undefined : !!o.characterData, attributeOldValue: !!o.attributeOldValue, characterDataOldValue: !!o.characterDataOldValue, filter: o.attributeFilter ? Array.from(o.attributeFilter, String) : null };
    if (!o.childList && !o.attributes && !o.characterData) throw new TypeError("At least one of 'childList', 'attributes' and 'characterData' must be true");
    const s = this[S], old = s.spots.find(x => x.node === node);
    if (old) old.o = o; else { s.spots.push({ node, o }); if (s.spots.length === 1) { watchers.add(this); N.observers(1); } }
  }
  disconnect() { const s = this[S]; if (s.spots.length) { watchers.delete(this); N.observers(-1); } s.spots = []; s.records = []; }
  takeRecords() { const r = this[S].records; this[S].records = []; return r; }
}
tag(MutationObserver, 'MutationObserver');
N.hook('mutate', (type, target, added, removed, prev, next, name, old) => {
  for (const w of watchers) {
    let hit = null, keep = false;
    for (const { node, o } of w[S].spots) {
      if (node !== target && !(o.subtree && node.contains(target))) continue;
      if (!o[type] || (type === 'attributes' && o.filter && !o.filter.includes(name))) continue;
      hit = o; if (type === 'attributes' ? o.attributeOldValue : o.characterDataOldValue) keep = true;
    }
    if (!hit) continue;
    const r = new MutationRecord();
    Object.assign(r, { type, target, addedNodes: list(added), removedNodes: list(removed), previousSibling: prev, nextSibling: next, attributeName: name, attributeNamespace: null, oldValue: keep ? old : null });
    w[S].records.push(r);
    if (!queued) { queued = true; window.queueMicrotask(deliver); }
  }
});
function deliver() {
  queued = false;
  for (const w of Array.from(watchers)) { const r = w.takeRecords(); if (r.length) try { w[S].f.call(w, r, w); } catch (e) { N.report(e); } }
}

// ---- looking again after layout: ResizeObserver, IntersectionObserver, media queries -------------------------------------
const lookers = new Set();
function look(o, on) { if (on === lookers.has(o)) { if (on) wake(); return; } if (on) lookers.add(o); else lookers.delete(o); N.watch(on ? 1 : -1); if (on) wake(); }
function wake() { N.watch(0); N.task(() => {}); }
N.hook('look', () => { for (const o of Array.from(lookers)) try { o[S].look(); } catch (e) { N.report(e); } });
class ResizeObserver {
  constructor(f) {
    const s = this[S] = { f: fn(f), at: new Map(), look: () => {
      const out = [];
      for (const [el, old] of s.at) {
        const c = window.getComputedStyle(el), r = el.getBoundingClientRect(), n = k => parseFloat(c.getPropertyValue(k)) || 0;
        const l = n('padding-left'), t = n('padding-top');
        const w = Math.max(0, el.isConnected ? r.width - l - n('padding-right') - n('border-left-width') - n('border-right-width') : 0), h = Math.max(0, el.isConnected ? r.height - t - n('padding-bottom') - n('border-top-width') - n('border-bottom-width') : 0);
        if (old.w === w && old.h === h) continue;
        old.w = w; old.h = h;
        const box = [{ inlineSize: w, blockSize: h }];
        out.push({ target: el, contentRect: new window.DOMRectReadOnly(l, t, w, h), contentBoxSize: box, borderBoxSize: [{ inlineSize: r.width, blockSize: r.height }], devicePixelContentBoxSize: box });
      }
      if (out.length) s.f.call(this, out, this);
    } };
  }
  observe(el) { if (!(el instanceof Element)) throw new TypeError('The argument is not an Element'); if (!this[S].at.has(el)) this[S].at.set(el, { w: -1, h: -1 }); look(this, true); }
  unobserve(el) { this[S].at.delete(el); if (!this[S].at.size) look(this, false); }
  disconnect() { this[S].at.clear(); look(this, false); }
}
tag(ResizeObserver, 'ResizeObserver');
class IntersectionObserver {
  constructor(f, o = {}) {
    const steps = (o.threshold === undefined ? [0] : [].concat(o.threshold)).map(Number).sort((a, b) => a - b);
    if (steps.some(v => !(v >= 0 && v <= 1))) throw new RangeError('A threshold must be between 0 and 1');
    const m = String(o.rootMargin || '0px').trim().split(/\s+/);
    if (m.length > 4 || m.some(v => !/^-?[\d.]+(px|%)$/.test(v) && v !== '0')) throw new SyntaxError('The margin must be given in pixels or percent');
    const margin = [m[0], m[1] || m[0], m[2] || m[0], m[3] || m[1] || m[0]];
    const s = this[S] = { f: fn(f), root: o.root || null, steps, margin, at: new Map(), records: [], look: () => {
      let R = s.root && s.root instanceof Element ? s.root.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
      const px = (v, size) => v.endsWith('%') ? parseFloat(v) * size / 100 : parseFloat(v), w = R.right - R.left, h = R.bottom - R.top;
      R = { left: R.left - px(margin[3], w), top: R.top - px(margin[0], h), right: R.right + px(margin[1], w), bottom: R.bottom + px(margin[2], h) };
      for (const [el, old] of s.at) {
        const r = el.getBoundingClientRect();
        let l = Math.max(r.left, R.left), t = Math.max(r.top, R.top), rr = Math.min(r.right, R.right), b = Math.min(r.bottom, R.bottom);
        const shown = el.isConnected && (r.width || r.height || el.getClientRects().length > 0) && rr >= l && b >= t;
        if (!shown) l = t = rr = b = 0;
        const area = r.width * r.height, ratio = !shown ? 0 : area ? Math.min(1, (rr - l) * (b - t) / area) : 1;
        let step = 0; while (step < steps.length && steps[step] <= ratio) step++;
        if (!shown) step = 0;
        if (old.step === step && old.shown === shown) continue;
        old.step = step; old.shown = shown;
        s.records.push({ time: window.performance.now(), target: el, isIntersecting: shown, intersectionRatio: ratio, boundingClientRect: r, intersectionRect: new window.DOMRectReadOnly(l, t, rr - l, b - t), rootBounds: new window.DOMRectReadOnly(R.left, R.top, R.right - R.left, R.bottom - R.top) });
      }
      const out = this.takeRecords();
      if (out.length) s.f.call(this, out, this);
    } };
  }
  get root() { return this[S].root; }
  get rootMargin() { return this[S].margin.join(' '); }
  get thresholds() { return this[S].steps.slice(); }
  observe(el) { if (!(el instanceof Element)) throw new TypeError('The argument is not an Element'); if (!this[S].at.has(el)) this[S].at.set(el, { step: -1, shown: null }); look(this, true); }
  unobserve(el) { this[S].at.delete(el); if (!this[S].at.size) look(this, false); }
  disconnect() { this[S].at.clear(); look(this, false); }
  takeRecords() { const r = this[S].records; this[S].records = []; return r; }
}
tag(IntersectionObserver, 'IntersectionObserver');
let token = null;
class MediaQueryList extends EventTarget {
  constructor(q) {
    if (token !== q) throw new TypeError('Illegal constructor');
    super();
    const s = this[S] = { media: q[0], was: N.media(q[0]), on: null, look: () => { const now = N.media(s.media); if (now !== s.was) { s.was = now; N.fire(this, new window.MediaQueryListEvent('change', { media: s.media, matches: now })); } } };
    this.addEventListener('change', e => { if (typeof s.on === 'function') s.on.call(this, e); });
  }
  get media() { return this[S].media; }
  get matches() { return N.media(this[S].media); }
  get onchange() { return this[S].on; }
  set onchange(f) { this[S].on = typeof f === 'function' ? f : null; look(this, true); }
  addEventListener(...a) { super.addEventListener(...a); if (this[S]) look(this, true); }
  addListener(f) { if (f) this.addEventListener('change', f); }
  removeListener(f) { if (f) this.removeEventListener('change', f); }
}
tag(MediaQueryList, 'MediaQueryList');
function matchMedia(q) { need(arguments.length, 1); token = [String(q).trim()]; try { return new MediaQueryList(token); } finally { token = null; } }

// ---- walking the tree ----------------------------------------------------------------------------------------------------------
const NodeFilter = { FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3, SHOW_ALL: 0xffffffff, SHOW_ELEMENT: 1, SHOW_ATTRIBUTE: 2, SHOW_TEXT: 4, SHOW_CDATA_SECTION: 8, SHOW_PROCESSING_INSTRUCTION: 64, SHOW_COMMENT: 128, SHOW_DOCUMENT: 256, SHOW_DOCUMENT_TYPE: 512, SHOW_DOCUMENT_FRAGMENT: 1024 };
function judge(s, n) {
  if (!(s.show >>> (n.nodeType - 1) & 1)) return 3;
  if (!s.filter) return 1;
  if (s.busy) throw fail('InvalidStateError', 'The filter is already running');
  s.busy = true;
  try { return Number(typeof s.filter === 'function' ? s.filter(n) : s.filter.acceptNode(n)); } finally { s.busy = false; }
}
class TreeWalker {
  constructor(root, show, filter) { this[S] = { root, show, filter, at: root }; }
  get root() { return this[S].root; }
  get whatToShow() { return this[S].show; }
  get filter() { return this[S].filter; }
  get currentNode() { return this[S].at; }
  set currentNode(n) { if (!isNode(n)) throw new TypeError('The value is not a Node'); this[S].at = n; }
  parentNode() { const s = this[S]; let n = s.at; while (n && n !== s.root) { n = n.parentNode; if (n && judge(s, n) === 1) return s.at = n; } return null; }
  firstChild() { return kids(this[S], 'firstChild', 'nextSibling'); }
  lastChild() { return kids(this[S], 'lastChild', 'previousSibling'); }
  nextSibling() { return beside(this[S], 'nextSibling', 'firstChild'); }
  previousSibling() { return beside(this[S], 'previousSibling', 'lastChild'); }
  nextNode() {
    const s = this[S];
    let n = s.at, r = 1;
    for (;;) {
      while (r !== 2 && n.firstChild) { n = n.firstChild; r = judge(s, n); if (r === 1) return s.at = n; }
      let t = n, next = null;
      while (t) { if (t === s.root) return null; next = t.nextSibling; if (next) break; t = t.parentNode; }
      if (!next) return null;
      n = next; r = judge(s, n);
      if (r === 1) return s.at = n;
    }
  }
  previousNode() {
    const s = this[S];
    let n = s.at;
    while (n !== s.root) {
      let p = n.previousSibling;
      while (p) { n = p; let r = judge(s, n); while (r !== 2 && n.lastChild) { n = n.lastChild; r = judge(s, n); } if (r === 1) return s.at = n; p = n.previousSibling; }
      if (n === s.root || !n.parentNode) return null;
      n = n.parentNode;
      if (judge(s, n) === 1) return s.at = n;
    }
    return null;
  }
}
tag(TreeWalker, 'TreeWalker');
function kids(s, first, next) {
  let n = s.at[first];
  while (n) {
    const r = judge(s, n);
    if (r === 1) return s.at = n;
    if (r === 3 && n[first]) { n = n[first]; continue; }
    while (n) { if (n[next]) { n = n[next]; break; } const p = n.parentNode; if (!p || p === s.root || p === s.at) return null; n = p; }
  }
  return null;
}
function beside(s, next, first) {
  let n = s.at;
  if (n === s.root) return null;
  for (;;) {
    let t = n[next];
    while (t) { n = t; const r = judge(s, n); if (r === 1) return s.at = n; t = n[first]; if (r === 2 || !t) t = n[next]; }
    n = n.parentNode;
    if (!n || n === s.root || judge(s, n) === 1) return null;
  }
}
class NodeIterator {
  constructor(root, show, filter) { this[S] = { root, show, filter, at: root, before: true }; }
  get root() { return this[S].root; }
  get whatToShow() { return this[S].show; }
  get filter() { return this[S].filter; }
  get referenceNode() { return this[S].at; }
  get pointerBeforeReferenceNode() { return this[S].before; }
  nextNode() { const s = this[S]; let n = s.at, b = s.before; for (;;) { if (b) b = false; else { n = after(n, s.root); if (!n) return null; } if (judge(s, n) === 1) { s.at = n; s.before = false; return n; } } }
  previousNode() { const s = this[S]; let n = s.at, b = s.before; for (;;) { if (!b) b = true; else { n = ahead(n, s.root); if (!n) return null; } if (judge(s, n) === 1) { s.at = n; s.before = true; return n; } } }
  detach() {}
}
tag(NodeIterator, 'NodeIterator');
function after(n, root) { if (n.firstChild) return n.firstChild; while (n && n !== root) { if (n.nextSibling) return n.nextSibling; n = n.parentNode; } return null; }
function ahead(n, root) { if (n === root) return null; if (!n.previousSibling) return n.parentNode; n = n.previousSibling; while (n.lastChild) n = n.lastChild; return n; }
function walkerArgs(root, show, filter) { if (!isNode(root)) throw new TypeError('The root is not a Node'); return [root, show === undefined || show === null ? 0xffffffff : show >>> 0, filter === undefined ? null : filter]; }

// ---- ranges ---------------------------------------------------------------------------------------------------------------------------
const isText = n => n.nodeType === 3 || n.nodeType === 8;
const size = n => n.nodeType === 10 ? 0 : isText(n) ? n.length : n.childNodes.length;
const index = n => { let i = 0; while ((n = n.previousSibling)) i++; return i; };
function order(a, i, b, j) {                      // -1 before, 0 same, 1 after
  if (a === b) return i < j ? -1 : i > j ? 1 : 0;
  const p = a.compareDocumentPosition(b);
  if (p & 2 && !(p & 8)) return -order(b, j, a, i);
  if (p & 8) return -order(b, j, a, i);
  if (p & 16) { let c = b; while (c.parentNode !== a) c = c.parentNode; return index(c) < i ? 1 : -1; }
  return -1;
}
function top(n) { return n.getRootNode(); }
// r[S] is a native object with the boundaries a, i and b, j: they move along when the tree changes (moth/bind_range.tlw).
const spots = r => r[S];
class AbstractRange {
  get startContainer() { return spots(this).a; }
  get startOffset() { return spots(this).i; }
  get endContainer() { return spots(this).b; }
  get endOffset() { return spots(this).j; }
  get collapsed() { const s = spots(this); return s.a === s.b && s.i === s.j; }
}
tag(AbstractRange, 'AbstractRange');
class Range extends AbstractRange {
  constructor() { super(); this[S] = N.range(); }
  get commonAncestorContainer() { let n = spots(this).a; while (!n.contains(spots(this).b)) n = n.parentNode; return n; }
  setStart(n, i) { const s = spots(this); i = spot(n, i); s.a = n; s.i = i; if (top(n) !== top(s.b) || order(n, i, s.b, s.j) > 0) { s.b = n; s.j = i; } }
  setEnd(n, i) { const s = spots(this); i = spot(n, i); s.b = n; s.j = i; if (top(n) !== top(s.a) || order(s.a, s.i, n, i) > 0) { s.a = n; s.i = i; } }
  setStartBefore(n) { this.setStart(up(n), index(n)); }
  setStartAfter(n) { this.setStart(up(n), index(n) + 1); }
  setEndBefore(n) { this.setEnd(up(n), index(n)); }
  setEndAfter(n) { this.setEnd(up(n), index(n) + 1); }
  collapse(start = false) { const s = spots(this); if (start) { s.b = s.a; s.j = s.i; } else { s.a = s.b; s.i = s.j; } }
  selectNode(n) { const p = up(n), i = index(n); Object.assign(spots(this), { a: p, i, b: p, j: i + 1 }); }
  selectNodeContents(n) { if (!isNode(n)) throw new TypeError('The argument is not a Node'); if (n.nodeType === 10) throw fail('InvalidNodeTypeError', 'A doctype has no contents'); Object.assign(spots(this), { a: n, i: 0, b: n, j: size(n) }); }
  compareBoundaryPoints(how, r) {
    const s = spots(this), t = spots(r);
    if (top(s.a) !== top(t.a)) throw fail('WrongDocumentError', 'The ranges are in different trees');
    if (how === 0) return order(s.a, s.i, t.a, t.i);
    if (how === 1) return order(s.b, s.j, t.a, t.i);
    if (how === 2) return order(s.b, s.j, t.b, t.j);
    if (how === 3) return order(s.a, s.i, t.b, t.j);
    throw fail('NotSupportedError', 'Unknown kind of comparison');
  }
  comparePoint(n, i) { const s = spots(this); i = spot(n, i); return order(n, i, s.a, s.i) < 0 ? -1 : order(n, i, s.b, s.j) > 0 ? 1 : 0; }
  isPointInRange(n, i) { return top(n) === top(spots(this).a) && this.comparePoint(n, i) === 0; }
  intersectsNode(n) { const s = spots(this); if (top(n) !== top(s.a)) return false; const p = n.parentNode; if (!p) return true; const i = index(n); return order(p, i, s.b, s.j) < 0 && order(p, i + 1, s.a, s.i) > 0; }
  cloneRange() { const r = new Range(), { a, i, b, j } = spots(this); Object.assign(spots(r), { a, i, b, j }); return r; }
  cloneContents() { return contents(this, false); }
  extractContents() { return contents(this, true); }
  deleteContents() { contents(this, true); }
  insertNode(n) {
    const s = spots(this);
    if (!isNode(n)) throw new TypeError('The argument is not a Node');
    if (s.a.nodeType === 8 || (s.a.nodeType === 3 && !s.a.parentNode) || s.a === n) throw fail('HierarchyRequestError', 'Nothing can be inserted here');
    let ref = s.a.nodeType === 3 ? s.a : s.a.childNodes[s.i] || null;
    const p = ref ? ref.parentNode : s.a, was = this.collapsed;
    if (s.a.nodeType === 3) { const k = s.i, t = s.a, j = s.j; ref = t.splitText(k); if (s.b === t) { s.b = ref; s.j = Math.max(0, j - k); } }
    if (ref === n) ref = ref.nextSibling;
    if (n.parentNode) n.remove();
    const to = (ref ? index(ref) : p.childNodes.length) + (n.nodeType === 11 ? n.childNodes.length : 1);
    p.insertBefore(n, ref);
    if (was) { s.b = p; s.j = to; }
  }
  surroundContents(n) { const s = spots(this); for (let c = s.a; c !== null; c = c.parentNode) if (!c.contains(s.b) && c.nodeType !== 3) throw fail('InvalidStateError', 'The range holds only a part of an element'); const f = this.extractContents(); while (n.firstChild) n.firstChild.remove(); this.insertNode(n); n.appendChild(f); this.selectNode(n); }
  toString() {
    const s = spots(this);
    if (s.a === s.b && s.a.nodeType === 3) return s.a.data.slice(s.i, s.j);
    let out = '';
    const root = this.commonAncestorContainer;
    for (let n = root; n; n = after(n, root)) if (n.nodeType === 3) { if (n === s.a) out += n.data.slice(s.i); else if (n === s.b) out += n.data.slice(0, s.j); else if (order(n, 0, s.a, s.i) >= 0 && order(n, n.length, s.b, s.j) <= 0) out += n.data; }
    return out;
  }
  getClientRects() {
    const s = spots(this), out = [];
    if (this.collapsed) return out;
    const root = this.commonAncestorContainer;
    for (let n = root; n; n = after(n, root)) if (n.nodeType === 1 && n !== root && this.intersectsNode(n) && !n.firstElementChild) out.push(...n.getClientRects());
    if (!out.length) { const e = root.nodeType === 1 ? root : root.parentElement; if (e) out.push(...e.getClientRects()); }
    return out;
  }
  getBoundingClientRect() {
    const r = this.getClientRects();
    if (!r.length) return new window.DOMRect(0, 0, 0, 0);
    const l = Math.min(...r.map(q => q.left)), t = Math.min(...r.map(q => q.top));
    return new window.DOMRect(l, t, Math.max(...r.map(q => q.right)) - l, Math.max(...r.map(q => q.bottom)) - t);
  }
  createContextualFragment(html) { const t = document.createElement('template'); t.innerHTML = html; return document.importNode(t.content, true); }
  detach() {}
}
tag(Range, 'Range');
['START_TO_START', 'START_TO_END', 'END_TO_END', 'END_TO_START'].forEach((k, v) => { for (const o of [Range, Range.prototype]) Object.defineProperty(o, k, { value: v, enumerable: true }); });
function up(n) { if (!isNode(n)) throw new TypeError('The argument is not a Node'); if (!n.parentNode) throw fail('InvalidNodeTypeError', 'The node has no parent'); return n.parentNode; }
function spot(n, i) { if (!isNode(n)) throw new TypeError('The argument is not a Node'); if (n.nodeType === 10) throw fail('InvalidNodeTypeError', 'A doctype can not hold a range'); i = i >>> 0; if (i > size(n)) throw fail('IndexSizeError', 'The offset is larger than the length of the node'); return i; }
function contents(r, take) {                      // copies or moves what the range covers into a fragment
  const s = r[S], f = document.createDocumentFragment();
  if (r.collapsed) return f;
  const { a, i, b, j } = s;
  if (a === b && isText(a)) { const c = a.cloneNode(); c.data = a.data.slice(i, j); f.append(c); if (take) { a.replaceData(i, j - i, ''); r.collapse(true); } return f; }
  const root = r.commonAncestorContainer;
  let to = null;                                  // where the emptied range goes
  if (take) { if (a.contains(b)) to = [a, i]; else { let n = a; while (n.parentNode && !n.parentNode.contains(b)) n = n.parentNode; to = [n.parentNode, index(n) + 1]; } }
  const piece = (n, i, j) => { const c = n.cloneNode(); c.data = n.data.slice(i, j); if (take) n.replaceData(i, j - i, ''); return c; };
  const left = n => {                             // the part of n (which holds the start) after the start
    if (n === a && isText(n)) return piece(n, i, n.length);
    const c = n.cloneNode();
    let k = n === a ? n.childNodes[i] || null : null;
    if (n !== a) { let q = a; while (q.parentNode !== n) q = q.parentNode; k = q.nextSibling; c.append(left(q)); }
    while (k) { const next = k.nextSibling; c.append(take ? k : k.cloneNode(true)); k = next; }
    return c;
  };
  const right = n => {                            // the part of n (which holds the end) before the end
    if (n === b && isText(n)) return piece(n, 0, j);
    const c = n.cloneNode();
    let stop = n === b ? n.childNodes[j] || null : null;
    if (n !== b) { stop = b; while (stop.parentNode !== n) stop = stop.parentNode; }
    for (let k = n.firstChild; k && k !== stop;) { const next = k.nextSibling; c.append(take ? k : k.cloneNode(true)); k = next; }
    if (n !== b) c.append(right(stop));
    return c;
  };
  const under = n => { if (n === root) return null; while (n.parentNode !== root) n = n.parentNode; return n; };
  const p = under(a), q = under(b);
  let k = p ? p.nextSibling : root.childNodes[i] || null;
  const stop = q || (b === root ? root.childNodes[j] || null : null);
  if (p) f.append(left(p));
  while (k && k !== stop) { const next = k.nextSibling; f.append(take ? k : k.cloneNode(true)); k = next; }
  if (q) f.append(right(q));
  if (to) Object.assign(s, { a: to[0], i: Math.min(to[1], size(to[0])), b: to[0], j: Math.min(to[1], size(to[0])) });
  return f;
}
class Selection {
  constructor() { if (token !== 'selection') throw new TypeError('Illegal constructor'); this[S] = { r: null, back: false }; }
  get rangeCount() { return this[S].r ? 1 : 0; }
  get isCollapsed() { return !this[S].r || this[S].r.collapsed; }
  get type() { return !this[S].r ? 'None' : this[S].r.collapsed ? 'Caret' : 'Range'; }
  get anchorNode() { const { r, back } = this[S]; return r && (back ? r.endContainer : r.startContainer); }
  get anchorOffset() { const { r, back } = this[S]; return r ? back ? r.endOffset : r.startOffset : 0; }
  get focusNode() { const { r, back } = this[S]; return r && (back ? r.startContainer : r.endContainer); }
  get focusOffset() { const { r, back } = this[S]; return r ? back ? r.startOffset : r.endOffset : 0; }
  get direction() { return this.isCollapsed ? 'none' : this[S].back ? 'backward' : 'forward'; }
  getRangeAt(i) { if (i !== 0 || !this[S].r) throw fail('IndexSizeError', 'There is no such range'); return this[S].r; }
  addRange(r) { if (!(r instanceof Range)) throw new TypeError('The argument is not a Range'); if (!this[S].r) { this[S].r = r; this[S].back = false; moved(); } }
  removeRange(r) { if (this[S].r !== r) throw fail('NotFoundError', 'The range is not selected'); this.removeAllRanges(); }
  removeAllRanges() { if (this[S].r) { this[S].r = null; moved(); } }
  empty() { this.removeAllRanges(); }
  collapse(n, i = 0) { if (n === null) return this.removeAllRanges(); const r = new Range(); r.setStart(n, i); r.collapse(true); this[S].r = r; this[S].back = false; moved(); }
  setPosition(n, i) { this.collapse(n, i); }
  collapseToStart() { if (!this[S].r) throw fail('InvalidStateError', 'Nothing is selected'); this.collapse(this[S].r.startContainer, this[S].r.startOffset); }
  collapseToEnd() { if (!this[S].r) throw fail('InvalidStateError', 'Nothing is selected'); this.collapse(this[S].r.endContainer, this[S].r.endOffset); }
  extend(n, i = 0) { if (!this[S].r) throw fail('InvalidStateError', 'Nothing is selected'); this.setBaseAndExtent(this.anchorNode, this.anchorOffset, n, i); }
  setBaseAndExtent(a, i, b, j) { spot(a, i); spot(b, j); const r = new Range(), back = order(a, i, b, j) > 0; if (back) { r.setStart(b, j); r.setEnd(a, i); } else { r.setStart(a, i); r.setEnd(b, j); } this[S].r = r; this[S].back = back; moved(); }
  selectAllChildren(n) { const r = new Range(); r.selectNodeContents(n); this[S].r = r; this[S].back = false; moved(); }
  containsNode(n, partly = false) { const r = this[S].r; if (!r) return false; if (partly) return r.intersectsNode(n); const p = n.parentNode, i = index(n); return !!p && r.comparePoint(p, i) === 0 && r.comparePoint(p, i + 1) === 0; }
  deleteFromDocument() { if (this[S].r) this[S].r.deleteContents(); }
  modify() {}
  toString() { return this[S].r ? this[S].r.toString() : ''; }
}
tag(Selection, 'Selection');
let told = false;
function moved() { if (!told) { told = true; N.task(() => { told = false; N.fire(document, new Event('selectionchange')); }); } }
token = 'selection'; const chosen = new Selection(); token = null;
function getSelection() { return chosen; }
N.hook('document', (name, args) => {              // members of document that live here
  switch (name) {
    case 'createRange': return new Range();
    case 'createTreeWalker': return new TreeWalker(...walkerArgs(...args));
    case 'createNodeIterator': return new NodeIterator(...walkerArgs(...args));
    case 'getSelection': return chosen;
  }
});

// ---- custom elements ----------------------------------------------------------------------------------------------------------------------------
const defs = new Map(), waiting = new Map();
class CustomElementRegistry {
  define(name, C) {
    name = String(name);
    if (typeof C !== 'function' || !C.prototype) throw new TypeError('The second argument is not a constructor');
    if (!/^[a-z][^\s/>A-Z\0]*-[^\s/>A-Z\0]*$/.test(name) || /^(annotation-xml|color-profile|font-face(-.*)?|missing-glyph)$/.test(name)) throw fail('SyntaxError', "'" + name + "' is not a valid name for an element");
    if (defs.has(name)) throw fail('NotSupportedError', "'" + name + "' has already been defined");
    for (const c of defs.values()) if (c === C) throw fail('NotSupportedError', 'This constructor has already been used');
    const p = C.prototype, calls = ['connectedCallback', 'disconnectedCallback', 'attributeChangedCallback', 'adoptedCallback'].map(k => { const f = p[k]; if (f !== undefined && typeof f !== 'function') throw new TypeError(k + ' is not a function'); return f; });
    const seen = calls[2] && C.observedAttributes !== undefined ? Array.from(C.observedAttributes, String) : [];
    defs.set(name, C);
    N.define(name, C, calls, seen);
    const w = waiting.get(name);
    if (w) { waiting.delete(name); w.done(C); }
  }
  get(name) { return defs.get(String(name)); }
  getName(C) { for (const [k, c] of defs) if (c === C) return k; return null; }
  whenDefined(name) {
    name = String(name);
    if (defs.has(name)) return Promise.resolve(defs.get(name));
    if (!waiting.has(name)) { const w = {}; w.p = new Promise(done => { w.done = done; }); waiting.set(name, w); }
    return waiting.get(name).p;
  }
  upgrade() {}
}
tag(CustomElementRegistry, 'CustomElementRegistry');
const customElements = new CustomElementRegistry();

// ---- copies of values, messages -------------------------------------------------------------------------------------------------------------------------
function copy(v, seen) {
  if (typeof v === 'symbol' || typeof v === 'function') throw fail('DataCloneError', String(v).slice(0, 60) + ' could not be cloned');
  if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v);
  const put = r => { seen.set(v, r); return r; }, kind = Object.prototype.toString.call(v).slice(8, -1);
  if (Array.isArray(v)) { const r = put(new Array(v.length)); for (const k of Object.keys(v)) r[k] = copy(v[k], seen); return r; }
  if (v instanceof Date) return put(new Date(v.getTime()));
  if (v instanceof RegExp) return put(new RegExp(v.source, v.flags));
  if (v instanceof Map) { const r = put(new Map()); for (const [k, x] of Array.from(v)) r.set(copy(k, seen), copy(x, seen)); return r; }
  if (v instanceof Set) { const r = put(new Set()); for (const x of Array.from(v)) r.add(copy(x, seen)); return r; }
  if (v instanceof ArrayBuffer) return put(v.slice(0));
  if (ArrayBuffer.isView(v)) { const b = copy(v.buffer, seen); return put(v instanceof DataView ? new DataView(b, v.byteOffset, v.byteLength) : new v.constructor(b, v.byteOffset, v.length)); }
  if (v instanceof Error) { const C = { EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError }[v.name] || Error, r = put(Object.create(C.prototype)); const e = new C(v.message); if (v.stack !== undefined) Object.defineProperty(e, 'stack', { value: v.stack, writable: true, configurable: true }); seen.set(v, e); if ('cause' in v) e.cause = copy(v.cause, seen); return e; }
  if (v instanceof Boolean || v instanceof Number || v instanceof String || v instanceof BigInt) return put(Object(v.valueOf()));
  if (v instanceof window.ImageData) return put(new window.ImageData(copy(v.data, seen), v.width, v.height));
  if (kind === 'Blob' || kind === 'File') return put(kind === 'File' ? new window.File([v], v.name, { type: v.type, lastModified: v.lastModified }) : new window.Blob([v], { type: v.type }));
  if (kind === 'DOMRect' || kind === 'DOMRectReadOnly') return put(new window.DOMRect(v.x, v.y, v.width, v.height));
  if (v instanceof Promise || v instanceof WeakMap || v instanceof WeakSet || v instanceof EventTarget || v instanceof Event || /^(Generator|WeakRef|CanvasRenderingContext2D|CSSStyleDeclaration|NodeList|HTMLCollection|DOMTokenList|DOMStringMap|Storage)$/.test(kind)) throw fail('DataCloneError', kind + ' object could not be cloned');
  const r = put({});
  for (const k of Object.keys(v)) r[k] = copy(v[k], seen);
  return r;
}
function structuredClone(v) { need(arguments.length, 1); return copy(v, new Map()); }
N.hook('clone', v => copy(v, new Map()));
class MessagePort extends EventTarget {
  constructor() { if (token !== 'port') throw new TypeError('Illegal constructor'); super(); this[S] = { other: null, open: false, wait: [], on: null }; this.addEventListener('message', e => { if (typeof this[S].on === 'function') this[S].on.call(this, e); }); }
  postMessage(v) { const o = this[S].other; v = copy(v, new Map()); if (!o) return; N.task(() => { if (o[S].open) arrive(o, v); else o[S].wait.push(v); }); }
  start() { const s = this[S]; if (s.open) return; s.open = true; const w = s.wait; s.wait = []; for (const v of w) N.task(() => arrive(this, v)); }
  close() { const s = this[S]; if (s.other) s.other[S].other = null; s.other = null; }
  get onmessage() { return this[S].on; }
  set onmessage(f) { this[S].on = f; this.start(); }
}
function arrive(p, v) { N.fire(p, new window.MessageEvent('message', { data: v })); }
class MessageChannel {
  constructor() { token = 'port'; const a = new MessagePort(), b = new MessagePort(); token = null; a[S].other = b; b[S].other = a; this[S] = [a, b]; }
  get port1() { return this[S][0]; }
  get port2() { return this[S][1]; }
}
tag(MessagePort, 'MessagePort'); tag(MessageChannel, 'MessageChannel');
function postMessage(v, target) {
  need(arguments.length, 1);
  if (target && typeof target === 'object') target = target.targetOrigin;
  v = copy(v, new Map());
  const origin = window.location.origin;
  if (target !== undefined && target !== '*' && target !== '/' && target !== null) { const u = N.url(String(target)); if (!u) throw fail('SyntaxError', "'" + target + "' is not a valid origin"); if (u[8] !== origin) return; }
  N.task(() => N.fire(window, new window.MessageEvent('message', { data: v, origin, source: window })));
}
let idle = 0;
const idles = new Map();
function requestIdleCallback(f, o) { fn(f); const id = ++idle; idles.set(id, window.setTimeout(() => { idles.delete(id); const t = window.performance.now(); f({ didTimeout: false, timeRemaining: () => Math.max(0, 12 - (window.performance.now() - t)) }); }, 1)); return id; }
function cancelIdleCallback(id) { window.clearTimeout(idles.get(id)); idles.delete(id); }

// ---- geometry ----------------------------------------------------------------------------------------------------------------------------------------------
class DOMPointReadOnly {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = +x; this.y = +y; this.z = +z; this.w = +w; }
  static fromPoint(p = {}) { return new this(p.x, p.y, p.z, p.w); }
  matrixTransform(m) { return new DOMMatrix(m).transformPoint(this); }
  toJSON() { return { x: this.x, y: this.y, z: this.z, w: this.w }; }
}
class DOMPoint extends DOMPointReadOnly {}
class DOMMatrixReadOnly {
  constructor(v) {
    let m = [1, 0, 0, 1, 0, 0];
    if (typeof v === 'string') m = fromText(v);
    else if (v instanceof DOMMatrixReadOnly) m = v[S];
    else if (v && typeof v === 'object' && (Array.isArray(v) || ArrayBuffer.isView(v))) { if (v.length === 16) m = [v[0], v[1], v[4], v[5], v[12], v[13]]; else if (v.length === 6) m = v; else throw new TypeError('The array must have 6 or 16 numbers'); }
    else if (v && typeof v === 'object') m = ['a', 'b', 'c', 'd', 'e', 'f'].map((k, i) => v[k] !== undefined ? v[k] : v[['m11', 'm12', 'm21', 'm22', 'm41', 'm42'][i]] !== undefined ? v[['m11', 'm12', 'm21', 'm22', 'm41', 'm42'][i]] : m[i]);
    this[S] = Array.from(m, Number);
  }
  static fromMatrix(v) { return new this(v); }
  static fromFloat32Array(v) { return new this(v); }
  static fromFloat64Array(v) { return new this(v); }
  get is2D() { return true; }
  get isIdentity() { return this[S].join() === '1,0,0,1,0,0'; }
  multiply(o) { return new DOMMatrix(times(this[S], new DOMMatrix(o)[S])); }
  translate(x = 0, y = 0) { return new DOMMatrix(times(this[S], [1, 0, 0, 1, +x, +y])); }
  scale(x = 1, y = x, z = 1, ox = 0, oy = 0) { return new DOMMatrix(times(times(times(this[S], [1, 0, 0, 1, ox, oy]), [+x, 0, 0, +y, 0, 0]), [1, 0, 0, 1, -ox, -oy])); }
  rotate(deg = 0) { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return new DOMMatrix(times(this[S], [c, s, -s, c, 0, 0])); }
  skewX(deg = 0) { return new DOMMatrix(times(this[S], [1, 0, Math.tan(deg * Math.PI / 180), 1, 0, 0])); }
  skewY(deg = 0) { return new DOMMatrix(times(this[S], [1, Math.tan(deg * Math.PI / 180), 0, 1, 0, 0])); }
  flipX() { return new DOMMatrix(times(this[S], [-1, 0, 0, 1, 0, 0])); }
  flipY() { return new DOMMatrix(times(this[S], [1, 0, 0, -1, 0, 0])); }
  inverse() { const [a, b, c, d, e, f] = this[S], k = a * d - b * c; return new DOMMatrix(k ? [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k] : [NaN, NaN, NaN, NaN, NaN, NaN]); }
  transformPoint(p = {}) { const [a, b, c, d, e, f] = this[S], x = p.x || 0, y = p.y || 0, w = p.w === undefined ? 1 : p.w; return new DOMPoint(a * x + c * y + e * w, b * x + d * y + f * w, p.z || 0, w); }
  toFloat64Array() { const m = this[S]; return new Float64Array([m[0], m[1], 0, 0, m[2], m[3], 0, 0, 0, 0, 1, 0, m[4], m[5], 0, 1]); }
  toFloat32Array() { return new Float32Array(this.toFloat64Array()); }
  toString() { return 'matrix(' + this[S].join(', ') + ')'; }
  toJSON() { const o = {}; for (const k of ['a', 'b', 'c', 'd', 'e', 'f', 'm11', 'm12', 'm13', 'm14', 'm21', 'm22', 'm23', 'm24', 'm31', 'm32', 'm33', 'm34', 'm41', 'm42', 'm43', 'm44', 'is2D', 'isIdentity']) o[k] = this[k]; return o; }
}
class DOMMatrix extends DOMMatrixReadOnly {}
const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
[['a', 'm11'], ['b', 'm12'], ['c', 'm21'], ['d', 'm22'], ['e', 'm41'], ['f', 'm42']].forEach((names, i) => { for (const k of names) { Object.defineProperty(DOMMatrixReadOnly.prototype, k, { get() { return this[S][i]; }, configurable: true, enumerable: true }); Object.defineProperty(DOMMatrix.prototype, k, { get() { return this[S][i]; }, set(v) { this[S][i] = +v; }, configurable: true, enumerable: true }); } });
for (const k of ['m13', 'm14', 'm23', 'm24', 'm31', 'm32', 'm34', 'm43']) Object.defineProperty(DOMMatrixReadOnly.prototype, k, { get() { return 0; }, configurable: true, enumerable: true });
for (const k of ['m33', 'm44']) Object.defineProperty(DOMMatrixReadOnly.prototype, k, { get() { return 1; }, configurable: true, enumerable: true });
for (const k of ['multiply', 'translate', 'scale', 'rotate', 'skewX', 'skewY']) DOMMatrix.prototype[k + 'Self'] = function (...a) { this[S] = this[k](...a)[S]; return this; };
DOMMatrix.prototype.invertSelf = function () { this[S] = this.inverse()[S]; return this; };
DOMMatrix.prototype.preMultiplySelf = function (o) { this[S] = times(new DOMMatrix(o)[S], this[S]); return this; };
DOMMatrix.prototype.setMatrixValue = function (t) { this[S] = fromText(String(t)); return this; };
function fromText(t) {
  let m = new DOMMatrix();
  if (/^\s*(none)?\s*$/.test(t)) return m[S];
  for (const [, name, args] of t.matchAll(/([a-zA-Z0-9]+)\(([^)]*)\)/g)) {
    const v = args.split(/[\s,]+/).filter(Boolean).map(x => /turn$/.test(x) ? parseFloat(x) * 360 : /g?rad$/.test(x) ? parseFloat(x) * (/grad$/.test(x) ? 0.9 : 180 / Math.PI) : parseFloat(x));
    if (v.some(isNaN)) throw fail('SyntaxError', 'This is not a transform');
    if (name === 'matrix') m = m.multiply(new DOMMatrix(v)); else if (name === 'translate' || name === 'translate3d') m = m.translate(v[0], v[1] || 0); else if (name === 'translateX') m = m.translate(v[0]); else if (name === 'translateY') m = m.translate(0, v[0]);
    else if (name === 'scale') m = m.scale(v[0], v[1] === undefined ? v[0] : v[1]); else if (name === 'scaleX') m = m.scale(v[0], 1); else if (name === 'scaleY') m = m.scale(1, v[0]); else if (name === 'rotate' || name === 'rotateZ') m = m.rotate(v[0]); else if (name === 'skewX') m = m.skewX(v[0]); else if (name === 'skewY') m = m.skewY(v[0]); else throw fail('SyntaxError', 'This is not a transform');
  }
  return m[S];
}
[DOMPointReadOnly, DOMPoint, DOMMatrixReadOnly, DOMMatrix].forEach(C => tag(C, C.name));
N.hook('matrix', (...m) => new DOMMatrix(m));

// ---- what is on its way between programs: copy, cut, paste --------------------------------------------------------
class DataTransferItemList { get length() { return Object.keys(this).length; } }
class DataTransfer {
  constructor() { this[S] = { data: new Map(), fixed: false }; this.dropEffect = 'none'; this.effectAllowed = 'uninitialized'; }
  getData(t) { return this[S].data.get(kindOf(t)) || ''; }
  setData(t, v) { if (!this[S].fixed) this[S].data.set(kindOf(t), String(v)); }
  clearData(t) { if (this[S].fixed) return; if (t === undefined) this[S].data.clear(); else this[S].data.delete(kindOf(t)); }
  setDragImage() {}
  get types() { return Array.from(this[S].data.keys()); }
  get files() { return []; }
  get items() { const l = new DataTransferItemList(); this.types.forEach((type, i) => { l[i] = { kind: 'string', type, getAsString: f => { const v = this.getData(type); N.task(() => f(v)); }, getAsFile: () => null }; }); return l; }
}
tag(DataTransfer, 'DataTransfer'); tag(DataTransferItemList, 'DataTransferItemList');
const kindOf = t => { t = String(t).toLowerCase(); return t === 'text' ? 'text/plain' : t === 'url' ? 'text/uri-list' : t; };
N.hook('clip', (target, name, text) => {          // null: go on as usual; a string: a script has dealt with it, this goes to the clipboard
  const d = new DataTransfer(), paste = name === 'paste';
  if (paste) { d[S].data.set('text/plain', text); d[S].fixed = true; }
  const go = N.fire(target, new window.ClipboardEvent(name, { bubbles: true, cancelable: true, composed: true, clipboardData: d }));
  return go ? null : paste ? '' : d.getData('text/plain');
});

N.hook('storage', (key, oldValue, newValue, url) => { N.fire(window, new window.StorageEvent('storage', { key, oldValue, newValue, url, storageArea: window.localStorage })); });

// ---- odds and ends -------------------------------------------------------------------------------------------------------------------------------------------------
const CSS = {
  supports: (...a) => N.supports(...a.map(String)),
  escape(s) {
    s = String(s);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i), ch = s[i];
      if (c === 0) out += '\ufffd';
      else if (c < 32 || c === 127 || (/\d/.test(ch) && (i === 0 || (i === 1 && s[0] === '-')))) out += '\\' + c.toString(16) + ' ';
      else out += c >= 128 || /[\w-]/.test(ch) && !(ch === '-' && s.length === 1) ? ch : '\\' + ch;
    }
    return out;
  }
};
Object.defineProperty(CSS, Symbol.toStringTag, { value: 'CSS', configurable: true });
class VisualViewport extends EventTarget { get width() { return window.innerWidth; } get height() { return window.innerHeight; } get scale() { return 1; } get offsetLeft() { return 0; } get offsetTop() { return 0; } get pageLeft() { return window.scrollX; } get pageTop() { return window.scrollY; } }
tag(VisualViewport, 'VisualViewport');
function OffscreenCanvas(w, h) { if (!new.target) throw new TypeError("Please use the 'new' operator"); const c = document.createElement('canvas'); c.width = w; c.height = h; c.convertToBlob = o => new Promise(done => c.toBlob(done, o && o.type)); c.transferToImageBitmap = () => snapshot(c, 0, 0, c.width, c.height); return c; }
function snapshot(src, x, y, w, h, o = {}) { const c = document.createElement('canvas'); c.width = o.resizeWidth || w; c.height = o.resizeHeight || h; const g = c.getContext('2d'); g.drawImage(src, x, y, w, h, 0, 0, c.width, c.height); c.close = () => {}; return c; }
async function createImageBitmap(src, ...a) {
  let o = {};
  if (a.length && typeof a[a.length - 1] === 'object') o = a.pop() || {};
  if (src instanceof window.ImageData) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').putImageData(src, 0, 0); src = c; }
  else if (src instanceof window.Blob) { const im = new window.Image(); im.src = window.URL.createObjectURL(src); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(fail('InvalidStateError', 'The picture could not be decoded')); }); src = im; }
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  if (!w || !h) throw fail('InvalidStateError', 'The source has no pixels');
  return a.length >= 4 ? snapshot(src, a[0], a[1], a[2], a[3], o) : snapshot(src, 0, 0, w, h, o);
}
return { MutationObserver, MutationRecord, ResizeObserver, IntersectionObserver, MediaQueryList, matchMedia, NodeFilter, TreeWalker, NodeIterator, AbstractRange, Range, Selection, getSelection, CustomElementRegistry, customElements, structuredClone, MessagePort, MessageChannel, postMessage, requestIdleCallback, cancelIdleCallback, DOMPointReadOnly, DOMPoint, DOMMatrixReadOnly, DOMMatrix, WebKitCSSMatrix: DOMMatrix, CSS, VisualViewport, visualViewport: new VisualViewport(), OffscreenCanvas, createImageBitmap, DataTransfer, DataTransferItemList };
