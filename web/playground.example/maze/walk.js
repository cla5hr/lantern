// Three ways out. Each is a generator: it says where it is, and is asked for the next place when there is time to draw it.
import { can, step } from './dig.js';
export function* wall(m, from) {                   // always try left first, then straight on, right, back
  let at = from, d = 1; const way = [at];
  while (at !== m.end) { for (const turn of [3, 0, 1, 2]) { const k = (d + turn) % 4; if (can(m, at, k)) { d = k; at = step(m, at, k); break; } } way.push(at); yield at; }
  return way;
}
function* spread(m, from, better) {
  const came = new Map([[from, -1]]), edge = [from];
  while (edge.length) {
    let i = 0; if (better) for (let k = 1; k < edge.length; k++) if (better(edge[k]) < better(edge[i])) i = k;
    const at = edge.splice(i, 1)[0]; yield at;
    if (at === m.end) { const way = []; for (let k = at; k >= 0; k = came.get(k)) way.unshift(k); return way; }
    for (let d = 0; d < 4; d++) { const to = step(m, at, d); if (can(m, at, d) && !came.has(to)) { came.set(to, at); edge.push(to); } }
  }
  return [];
}
export const flood = (m, from) => spread(m, from, null);
export const nose = (m, from) => spread(m, from, at => m.w - at % m.w + m.h - Math.floor(at / m.w));
