import { assemble, step, machine } from './wick.js';
const $ = id => document.getElementById(id), values = { width: 12, height: 9, border: 3 };
function pieces(s) {                               // 1. into words
  const out = []; let at = 0;
  while (at < s.length) {
    const m = /^(\s+)|^(\d+)|^([A-Za-z_]\w*)|^([-+*\/%()])/.exec(s.slice(at));
    if (!m) throw new Error('“' + s[at] + '” means nothing here');
    if (m[2]) out.push({ kind: 'n', text: m[2] }); else if (m[3]) out.push({ kind: 'v', text: m[3] }); else if (m[4]) out.push({ kind: 'o', text: m[4] });
    at += m[0].length;
  }
  return out;
}
function tree(l) {                                 // 2. into a tree: * before +
  let at = 0; const is = (...w) => at < l.length && l[at].kind === 'o' && w.includes(l[at].text);
  function one() {
    if (is('(')) { at++; const t = sum(); if (!is(')')) throw new Error('A “)” is missing'); at++; return t; }
    if (is('-')) { at++; return { op: '-', a: { n: 0 }, b: one() }; }
    const p = l[at++]; if (!p || p.kind === 'o') throw new Error(p ? 'Did not expect “' + p.text + '”' : 'Something is missing at the end');
    if (p.kind === 'n') { if (+p.text > 200000) throw new Error('This is too big for the exhibit'); return { n: +p.text }; }
    return { v: p.text };
  }
  function product() { let a = one(); while (is('*', '/', '%')) { const op = l[at++].text; a = fold({ op, a, b: one() }); } return a; }
  function sum() { let a = product(); while (is('+', '-')) { const op = l[at++].text; a = fold({ op, a, b: product() }); } return a; }
  const t = sum(); if (at < l.length) throw new Error('Did not expect “' + l[at].text + '”'); return t;
}
function fold(t) {                                 // two numbers: the answer is known already
  if (t.a.n === undefined || t.b.n === undefined || ((t.op === '/' || t.op === '%') && !t.b.n)) return t;
  const n = { '+': t.a.n + t.b.n, '-': t.a.n - t.b.n, '*': t.a.n * t.b.n, '/': t.b.n && Math.trunc(t.a.n / t.b.n), '%': t.b.n && t.a.n % t.b.n }[t.op];
  return Math.abs(n) > 200000 ? t : { n, was: true };
}
function instructions(t, vars) {                   // 3. into instructions; the names are in a0, a1 …
  const out = [], OP = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '%': 'rem' };
  (function go(t, to) {
    if (to > 6) throw new Error('This is too deep for the exhibit');
    const r = 't' + to;
    if (t.n !== undefined) { out.push('lis ' + r + ', ' + t.n); return r; }
    if (t.v) return 'a' + vars.indexOf(t.v);
    const a = go(t.a, to), small = t.b.n !== undefined && Math.abs(t.b.n) < 8000;
    if (small && (t.op === '+' || t.op === '-')) out.push('addi ' + r + ', ' + a + ', ' + (t.op === '+' ? t.b.n : -t.b.n));
    else if (small && t.op === '*') out.push('muli ' + r + ', ' + a + ', ' + t.b.n);
    else { const b = go(t.b, a === r ? to + 1 : to); out.push(OP[t.op] + ' ' + r + ', ' + a + ', ' + b); }
    return r;
  })(t, 0);
  if (t.v) out.push('add t0, a' + vars.indexOf(t.v) + ', zero');
  return out;
}
function draw(t) {
  const c = $('tree'), w = c.clientWidth, h = 230, g = c.getContext('2d'); c.width = w; c.height = h;
  let n = 0; const all = [];
  (function place(t, y) { if (t.op) { place(t.a, y + 1); } t.x = n++; t.y = y; all.push(t); if (t.op) place(t.b, y + 1); })(t, 0);
  const deep = Math.max(...all.map(t => t.y)), sx = Math.min(74, (w - 60) / n), sy = Math.min(48, (h - 40) / Math.max(1, deep)), x = t => w / 2 + (t.x - (n - 1) / 2) * sx, y = t => 20 + t.y * sy;
  g.strokeStyle = '#5d7a70'; g.lineWidth = 1.5; for (const t of all) if (t.op) for (const k of [t.a, t.b]) { g.beginPath(); g.moveTo(x(t), y(t)); g.lineTo(x(k), y(k)); g.stroke(); }
  g.font = '14px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const t of all) { const s = t.op || String(t.v || t.n), r = Math.max(28, g.measureText(s).width + 16); g.fillStyle = t.op ? '#d9481f' : t.v ? '#dff0d8' : '#dcebf1'; g.beginPath(); g.roundRect(x(t) - r / 2, y(t) - 14, r, 28, 14); g.fill(); g.fillStyle = t.op ? '#fff' : '#17332c'; g.fillText(s, x(t), y(t) + 1); }
}
let vars = [], code = [];
function work() {
  const m = machine(); vars.forEach((v, i) => { m.r[1 + i] = values[v]; });
  try { while (step(m, code)); $('result').innerHTML = 'After ' + m.steps + ' steps <code>t0</code> holds <b></b>.'; $('result').querySelector('b').textContent = m.r[9]; } catch (e) { $('result').textContent = e.message; }
}
function all() {
  try {
    const l = pieces($('expr').value), t = tree(l); vars = [...new Set(l.filter(p => p.kind === 'v').map(p => p.text))]; if (vars.length > 6) throw new Error('Six names are enough for one formula');
    $('bits').textContent = ''; for (const p of l) { const s = document.createElement('span'); s.className = p.kind; s.textContent = p.text; $('bits').append(s); }
    const text = instructions(t, vars); code = assemble(text.join('\n') + '\nbrk'); $('code').textContent = text.join('\n'); draw(t);
    $('vars').textContent = ''; vars.forEach((v, i) => { if (!(v in values)) values[v] = 5; const l = document.createElement('label'), e = document.createElement('input'); e.type = 'number'; e.value = values[v]; e.oninput = () => { values[v] = e.valueAsNumber | 0; work(); }; l.append(v + ' (a' + i + ') ', e); $('vars').append(l); });
    work();
  } catch (e) { $('code').textContent = ''; $('vars').textContent = ''; $('result').textContent = e.message; }
}
$('expr').oninput = all; addEventListener('resize', all); all();
