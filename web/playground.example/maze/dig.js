// A maze is a list of cells; each keeps a bit for every side that is open: 1 up, 2 right, 4 down, 8 left.
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export function dig(w, h, chance = Math.random) {
  const open = new Uint8Array(w * h), seen = new Uint8Array(w * h), trail = [0]; seen[0] = 1;
  while (trail.length) {
    const at = trail[trail.length - 1], x = at % w, y = (at / w) | 0, ways = [0, 1, 2, 3].filter(d => { const a = x + DX[d], b = y + DY[d]; return a >= 0 && b >= 0 && a < w && b < h && !seen[b * w + a]; });
    if (!ways.length) { trail.pop(); continue; }
    const d = ways[(chance() * ways.length) | 0], to = at + DX[d] + DY[d] * w; open[at] |= 1 << d; open[to] |= 1 << ((d + 2) % 4); seen[to] = 1; trail.push(to);
  }
  return { w, h, open, end: w * h - 1 };
}
export const can = (m, at, d) => (m.open[at] >> d & 1) === 1;
export const step = (m, at, d) => at + DX[d] + DY[d] * m.w;
