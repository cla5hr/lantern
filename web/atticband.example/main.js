import { TUNES, own } from 'band/tunes.js';
import { BAND, strike, clock, wake, sound } from 'band/player.js';
const $ = id => document.getElementById(id), START = 'g4:4 b4 d5 b4 | c5 e5 d5:8 | b4:4 d5 g5 d5 | e5 c5 b4:8\nb3:16 | c4:8 b3 | d4:16 | c4:8 d4\ng2:8 d3 | c3 g2 | g2 d3 | c3 g2\n';
let tune = TUNES[0], playing = false, from = 0, began = 0, sent = [0, 0, 0, 0], live = [], timer = 0;
const rate = () => tune.beat * $('speed').value / 100, place = () => playing ? from + (clock() - began) * rate() : from;       // in sixteenths

function choose(t, play) { stop(); tune = t; from = 0; [...$('bill').children].forEach((b, i) => b.classList.toggle('on', TUNES[i] === t)); $('title').textContent = t.name; draw(); if (play) start(); }
async function start() { await wake(); if (from >= tune.end) from = 0; began = clock() + .06; playing = true; aim(); $('play').textContent = 'Stop'; clearInterval(timer); timer = setInterval(feed, 60); feed(); requestAnimationFrame(frame); }
function stop() { from = Math.max(0, Math.min(place(), tune.end)); playing = false; clearInterval(timer); live.forEach(n => n.h.stop()); live = []; $('play').textContent = 'Play'; $('band').querySelectorAll('.bulb').forEach(b => { b.style.background = ''; }); }
function aim() { sent = tune.voices.map(v => { const i = v.notes.findIndex(n => n.at >= from); return i < 0 ? v.notes.length : i; }); }
function feed() {                                  // hands over what comes in the next quarter of a second
  const now = place(), r = rate();
  tune.voices.forEach((v, k) => { for (; sent[k] < v.notes.length && v.notes[sent[k]].at < now + r * .25; sent[k]++) { const n = v.notes[sent[k]], at = Math.max(clock(), began + (n.at - from) / r); live.push({ end: at + n.long / r + .2, h: strike(k, n.n, at, n.long / r * .92) }); } });
  live = live.filter(n => n.end > clock());
  if (now >= tune.end + 1) { if ($('loop').checked) { from = 0; began = clock() + .05; aim(); } else { stop(); from = 0; draw(); } }
}
function frame() { if (!playing) return; draw(); requestAnimationFrame(frame); }

const c = $('score'), g = c.getContext('2d'); let left = 0, wide = 9;
function draw() {
  const w = c.clientWidth, h = 260, now = place(), notes = tune.voices.flatMap(v => v.notes.map(n => n.n)), low = Math.min(...notes) - 2, high = Math.max(...notes) + 2, y = n => h - 14 - (n - low) / (high - low) * (h - 28), tall = Math.max(5, (h - 28) / (high - low) * .8);
  if (c.width !== w) { c.width = w; c.height = h; }
  wide = Math.max(7, w / Math.max(64, tune.end)); left = Math.max(0, Math.min(now * wide - w * .35, tune.end * wide - w));
  g.fillStyle = '#1c1a26'; g.fillRect(0, 0, w, h);
  for (let t = 0; t <= tune.end; t += tune.bar) { const x = t * wide - left; if (x < 0 || x > w) continue; g.fillStyle = '#35314a'; g.fillRect(x, 0, 1, h); }
  tune.voices.forEach((v, k) => { const lamp = $('band').children[k].querySelector('.bulb'); let on = false; for (const n of v.notes) { const x = n.at * wide - left, l = n.long * wide - 2; if (x + l < 0 || x > w) continue; const now_ = playing && now >= n.at && now < n.at + n.long * .92; if (now_) on = true; g.globalAlpha = BAND[k].level > 0 ? now_ ? 1 : n.at + n.long < now ? .35 : .7 : .12; g.fillStyle = now_ ? '#fff' : BAND[k].colour; g.beginPath(); g.roundRect(x, y(n.n) - tall / 2, Math.max(3, l), tall, tall / 2.5); g.fill(); } lamp.style.background = on ? BAND[k].colour : ''; });
  g.globalAlpha = 1; g.fillStyle = '#d63a2f'; g.fillRect(now * wide - left, 0, 2, h);
  const s = Math.floor(now / rate()); $('where').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function move(t) { const p = playing; stop(); from = Math.max(0, Math.min(tune.end, t)); if (p) start(); else draw(); }
c.onclick = e => move((e.clientX - c.getBoundingClientRect().left + left) / wide);
$('play').onclick = () => playing ? (stop(), draw()) : start();
$('speed').onpointerdown = () => { if (playing) { from = place(); began = clock(); } }; $('speed').oninput = () => { draw(); }; $('speed').onchange = () => move(place());

TUNES.forEach(t => { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = t.name; b.append(n, t.about); b.onclick = () => choose(t, true); $('bill').append(b); });
BAND.forEach(b => { const d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('small'), l = document.createElement('div'), r = document.createElement('input'); d.className = 'player'; l.className = 'bulb'; n.textContent = b.name; s.textContent = b.about; r.type = 'range'; r.max = 100; r.value = b.level * 100; r.setAttribute('aria-label', 'How loud: ' + b.name); r.oninput = () => { b.level = r.value / 100; if (!playing) draw(); }; d.append(l, n, s, r); $('band').append(d); });

const KEYS = 'awsedftgyhujk', held = {};
KEYS.split('').forEach((k, i) => { const d = document.createElement('div'); if ('wetyu'.includes(k)) d.className = 'black'; d.textContent = k.toUpperCase(); d.dataset.i = i; $('keys').append(d); });
function press(i) { if (held[i]) return; held[i] = true; $('keys').children[i].classList.add('down'); wake().then(() => { if (held[i]) held[i] = strike(0, 60 + i, clock(), 2); }); }
function lift(i) { const h = held[i]; if (!h) return; delete held[i]; if (h.stop) h.stop(); $('keys').children[i].classList.remove('down'); }
addEventListener('keydown', e => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i < 0 || e.key.length > 1 || e.repeat || e.ctrlKey || e.metaKey || /^(TEXTAREA|INPUT)$/.test(e.target.nodeName) && e.target.type !== 'range') return; press(i); });
addEventListener('keyup', e => { const i = e.key.length === 1 ? KEYS.indexOf(e.key.toLowerCase()) : -1; if (i >= 0) lift(i); });
$('keys').onmousedown = e => { const i = e.target.dataset.i; if (i !== undefined) { press(+i); e.preventDefault(); } }; $('keys').onmouseover = e => { if (e.buttons & 1 && e.target.dataset.i !== undefined) { Object.keys(held).forEach(lift); press(+e.target.dataset.i); } }; addEventListener('mouseup', () => Object.keys(held).forEach(lift)); addEventListener('blur', () => Object.keys(held).forEach(lift));

let store = {}; try { store = localStorage; } catch (e) { }
$('own').value = store.tune || START; $('own').oninput = () => { store.tune = $('own').value; };
$('try').onclick = () => { try { const t = own($('own').value); $('said').textContent = ''; choose(t, true); c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { $('said').textContent = e.message + '.'; } };
$('reset').onclick = () => { delete store.tune; $('own').value = START; $('said').textContent = ''; };
if (!sound()) { $('note').hidden = false; $('note').textContent = 'This browser gives pages no sound. You can still read along, and hum.'; }
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { stop(); } }); addEventListener('resize', draw);
choose(TUNES[0], false);
