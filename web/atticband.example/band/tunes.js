// The tunes. Melodies are written out; bass and arpeggio follow from the chords, as they do in any attic.
const STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function note(w) { const m = /^([a-g])(#|b)?(-?\d)$/.exec(w); return m ? STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) : null; }
export function line(text) {                       // "c4:4 e4 . g4:8" -> [{at, long, n}], in sixteenths
  const out = []; let at = 0, long = 4;
  for (const w of text.trim().split(/\s+/)) {
    if (w === '|' || !w) continue;
    const m = /^([^:]+)(?::(\d+))?$/.exec(w); if (!m) throw new Error('“' + w + '” cannot be played');
    if (m[2]) long = Math.max(1, +m[2]); if (m[1] !== '.') { const n = note(m[1]); if (n === null || n < 24 || n > 108) throw new Error('“' + w + '” is not a note here'); out.push({ at, long, n }); }
    at += long;
  }
  return { notes: out, end: at };
}
const chord = w => { const m = /^([A-G])(#|b)?(m?)$/.exec(w), r = note(m[1].toLowerCase() + (m[2] || '') + '2'); return [r, r + (m[3] ? 3 : 4) + 12, r + 7 + 12, r + 24]; };
function follow(chords, bar, bass, arp) {          // patterns: "r5" = root and fifth, digits = notes of the chord
  const b = [], a = [];
  chords.split(' ').forEach((w, i) => { const c = chord(w), at = i * bar; bass.forEach(([t, l, k]) => b.push({ at: at + t, long: l, n: k === 5 ? c[0] + 7 : c[0] })); arp.forEach(([t, l, k]) => a.push({ at: at + t, long: l, n: c[k] + 12 })); });
  return [{ notes: b, end: chords.split(' ').length * bar }, { notes: a, end: chords.split(' ').length * bar }];
}
const tune = (name, about, beat, bar, melody, second, chords, bass, arp) => { const v = [line(melody), line(second), ...follow(chords, bar, bass, arp)]; return { name, about, beat, bar, voices: v, end: Math.max(...v.map(x => x.end)) }; };
export const TUNES = [
  tune('Up the Ladder', 'A jig. Mind the third step.', 9.2, 12,
    'd5:2 b4 g4 b4 d5 g5 | f#5:4 e5:2 d5:6 | c5:2 e5 g5 e5 c5 a4 | b4:4 d5:2 b4:6 | d5:2 b4 g4 b4 d5 g5 | a5:4 g5:2 f#5 e5 d5 | e5 g5 e5 c5 a4 f#4 | g4:10 .:2 | g5:4 a5:2 b5:4 g5:2 | f#5 d5 f#5 a5:6 | g5:2 e5 c5 e5 g5 e5 | d5:4 b4:2 g4:6 | c5:2 d5 e5 d5 c5 b4 | a4 b4 c5 d5 e5 f#5 | g5 d5 b4 a4 f#4 a4 | g4:12',
    'b3:6 d4 | d4 a3 | e4 c4 | d4 g3 | b3 d4 | c4 d4 | e4 c4 | b3:12 | d4:6 g4 | f#4 d4 | e4 c4 | b3 d4 | c4 e4 | c4 a3 | b3 d4 | b3:12',
    'G D C G G D C G G D C G C D G G', [[0, 5, 1], [6, 5, 5]], [[2, 2, 1], [4, 2, 2], [8, 2, 1], [10, 2, 3]]),
  tune('Dust in a Sunbeam', 'A slow waltz for one lamp and nobody.', 6.4, 12,
    'e5:8 c5:4 | b4:8 a4:4 | c5 d5 e5 | b4:12 | a4:8 c5:4 | f5:8 e5:4 | d5 c5 b4 | c5:12 | e5:8 g5:4 | f5:8 d5:4 | e5 c5 a4 | b4:12 | a4:4 c5 e5 | f5 d5 b4 | c5:8 b4:4 | a4:12',
    'c4:12 | e4 | a3 | g#3 | c4 | a3 | g3 | e4 | c4 | d4 | c4 | e4 | a3 | d4 | e4:8 g#3:4 | a3:12',
    'Am E Am E Am F G C C Dm Am E Am Dm E Am', [[0, 10, 1]], [[4, 3, 1], [8, 3, 2]]),
  tune('The Kettle Reel', 'Too fast, and proud of it.', 11.5, 16,
    'd5:2 f#5 a5 f#5 d5 f#5 a5 f#5 | e5 g5 b5 g5 e5 c#5 a4 c#5 | d5 f#5 a5 f#5 b5 a5 f#5 d5 | e5 d5 c#5 e5 d5:4 a4 | d5:2 f#5 a5 f#5 d5 f#5 a5 f#5 | g5 b5 g5 e5 c#5 e5 a4 c#5 | d5 e5 f#5 g5 a5 f#5 g5 e5 | d5:4 f#5:2 e5 d5:8 | b4:2 d5 f#5 d5 b4 d5 f#5 d5 | a4 c#5 e5 c#5 a4 c#5 e5 c#5 | g4 b4 d5 b4 g4 b4 d5 g5 | f#5 e5 d5 e5 f#5:4 a4 | b4:2 d5 f#5 d5 b4 d5 f#5 b5 | a5 g5 f#5 e5 d5 c#5 b4 a4 | g4 b4 d5 g5 f#5 d5 e5 c#5 | d5:4 a4 d5:8',
    'f#4:8 d4 | e4 c#4 | d4 f#4 | c#4 d4 | f#4 d4 | g4 e4 | d4 c#4 | d4:16 | d4:8 b3 | c#4 e4 | d4 b3 | a3 d4 | d4 b3 | c#4 e4 | b3 c#4 | d4:16',
    'D A D D D G D D Bm A G D Bm A G D', [[0, 3, 1], [4, 3, 5], [8, 3, 1], [12, 3, 5]], [[2, 2, 1], [6, 2, 2], [10, 2, 1], [14, 2, 3]]),
  tune('Lantern, Going Home', 'For the walk back. Best in F.', 5.6, 16,
    'c5:6 d5:2 c5:4 a4 | f4:8 a4 | bb4:6 c5:2 bb4:4 g4 | a4:16 | c5:6 d5:2 f5:4 e5 | d5:8 c5 | bb4:4 a4 g4 a4 | f4:16 | f5:6 e5:2 d5:4 c5 | d5:8 bb4 | c5:6 bb4:2 a4:4 f4 | g4:16 | c5:6 d5:2 f5:4 a5 | g5:8 f5 | d5:4 c5 a4 g4 | f4:16',
    'a3:16 | c4 | d4 | c4 | a3 | bb3 | d4:8 c4 | a3:16 | a3 | bb3 | a3 | c4 | a3 | bb3 | bb3:8 c4 | a3:16',
    'F Dm Bb F F Bb C F F Bb F C F Bb C F', [[0, 14, 1]], [[0, 4, 1], [4, 4, 2], [8, 4, 3], [12, 4, 2]])];
export function own(text) {
  const v = text.split('\n').filter(l => l.trim()).slice(0, 4).map(line); if (!v.length) throw new Error('Not a note on the page');
  while (v.length < 4) v.push({ notes: [], end: 0 });
  const end = Math.max(...v.map(x => x.end)); if (!end) throw new Error('Not a note on the page'); return { name: 'Yours', about: '', beat: 8, bar: 16, voices: v, end };
}
