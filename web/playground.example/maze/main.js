import { dig, can, step } from './dig.js';
const $ = id => document.getElementById(id), c = $('c'), g = c.getContext('2d'), W = c.width, H = c.height;
let m, me, steps, wet, way, walker = null, turn = 0;
const say = t => { $('said').textContent = t; };

function fresh() { const w = +$('size').value; m = dig(w, Math.max(4, Math.round(w * H / W))); me = 0; steps = 0; wet = []; way = []; walker = null; turn++; say('\u00a0'); draw(); }
function draw() {
  const s = Math.min((W - 20) / m.w, (H - 20) / m.h), ox = (W - s * m.w) / 2, oy = (H - s * m.h) / 2, x = at => ox + (at % m.w) * s, y = at => oy + Math.floor(at / m.w) * s;
  g.clearRect(0, 0, W, H); g.fillStyle = '#22365f'; for (const at of wet) g.fillRect(x(at), y(at), s + .5, s + .5);
  if (way.length > 1) { g.strokeStyle = '#ffd46b'; g.lineWidth = Math.max(2, s / 6); g.lineJoin = 'round'; g.beginPath(); way.forEach((at, i) => g[i ? 'lineTo' : 'moveTo'](x(at) + s / 2, y(at) + s / 2)); g.stroke(); }
  g.strokeStyle = '#7fd6c8'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.rect(ox, oy, s * m.w, s * m.h);
  for (let at = 0; at < m.w * m.h; at++) { if (at % m.w < m.w - 1 && !can(m, at, 1)) { g.moveTo(x(at) + s, y(at)); g.lineTo(x(at) + s, y(at) + s); } if (at < m.w * (m.h - 1) && !can(m, at, 2)) { g.moveTo(x(at), y(at) + s); g.lineTo(x(at) + s, y(at) + s); } } g.stroke();
  const r = s * .3, ex = x(m.end) + s / 2, ey = y(m.end) + s / 2; g.fillStyle = '#ffd46b'; g.beginPath(); g.moveTo(ex - r, ey + r * .7); g.lineTo(ex + r, ey + r * .7); g.lineTo(ex + r, ey - r * .4); g.closePath(); g.fill();
  g.fillStyle = '#e8785a'; g.beginPath(); g.arc(x(me) + s / 2, y(me) + s / 2, r, 0, 7); g.fill();
}
async function let_(name, what) {                  // the walkers come from a module of their own, when somebody wants them
  const mine = ++turn, walkers = await import('./walk.js'); if (mine !== turn) return;
  me = 0; wet = []; way = []; walker = walkers[name](m, 0); let n = 0; const quick = Math.max(1, Math.round(m.w * m.h / 260));
  const go = () => {
    if (mine !== turn) return;
    for (let i = 0; i < quick; i++) { const r = walker.next(); if (r.done) { way = name === 'wall' ? [] : r.value; me = m.end; draw(); say(what + ' looked into ' + n + ' places' + (name === 'wall' ? '.' : ', and the way is ' + (r.value.length - 1) + ' steps long.')); return; } wet.push(me = r.value); n++; }
    draw(); requestAnimationFrame(go);
  }; go();
}
$('new').onclick = fresh; $('size').oninput = fresh; $('wall').onclick = () => let_('wall', 'The hand on the wall'); $('flood').onclick = () => let_('flood', 'The water'); $('nose').onclick = () => let_('nose', 'The nose');
addEventListener('keydown', e => {
  const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d < 0 || e.target.type === 'range') return; e.preventDefault();
  if (walker) { turn++; walker = null; me = 0; steps = 0; wet = []; way = []; } if (me === m.end || !can(m, me, d)) { draw(); return; }
  if (way.length > 1 && way[way.length - 2] === step(m, me, d)) way.pop(); else { if (!way.length) way = [me]; way.push(step(m, me, d)); } me = step(m, me, d); steps++; draw();
  say(me === m.end ? 'Cheese! ' + steps + ' steps, and the shortest way has ' + (way.length - 1) + '.' : steps + ' steps');
});
fresh();
