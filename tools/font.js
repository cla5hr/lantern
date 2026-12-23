'use strict';
// Turns the drawings in lib/font/*.txt into the tables lib/glyph.tlw reads:
//   lib/font/core.bin    in every program: Latin, Greek, Cyrillic, punctuation, common signs
//   share/font/more.bin  read when first needed: other scripts and rarer signs
//   share/font/signs.bin colour signs (tools/font_signs.js)
//
// A line: CHAR ADVANCE strokes separated by ;   (100 units per em, baseline 0, x-height 50, capitals 70)
//   CHAR is the character, U+XXXX, `space`, {name} (a part for others) or one of these after mono: ital: serif:
//   x,y  straight line to       v:x,y  quarter arc leaving vertically    h:x,y  leaving horizontally
//   q:cx,cy,x,y  quadratic curve    *x,y  dot    @C  the strokes of C    @C/sx,sy,dx,dy  scaled (percent) and moved
//   ^XXXX  a mark (code point) put on it by rule    %N  pen in percent    wide  a full em, no letter heights
//   fill, stroke, carve  how what follows is drawn: filled shape, pen line, pen line cut out    flat  no grid fitting
// CHAR = C  the same as C.
//
// Table (little endian): u32 ranges; per range u32 first code, u16 count, u16 index of its offsets, u32 base;
// u16 offsets (count + 1 per range, from base); then per glyph: advance (255: that of the first glyph used),
// operations: kind << 5 | n: 1 start + n-1 lines, 2 n lines, 3 n arcs, the first leaving vertically, then taking turns,
// 4 the same leaving horizontally, 5 n curves, 6 n dots, 7 special n (S below: FAR a mark u16, BIG a reference u24). A coordinate is a byte: (value + 27.5) * 2.
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
var STYLE = { mono: 1, ital: 2, serif: 3, serit: 4 };
var S = { REF: 1, AFF: 2, MARK: 3, PEN: 4, WIDE: 5, FLAT: 6, FILL: 7, STROKE: 8, CARVE: 9, FAR: 10, BIG: 11 };
var parts = new Map();                                    // {name} -> its code, from 0xE000 up
function codeOf(t, line) {
  var m = /^(mono|ital|serif|serit):(.+)$/.exec(t); if (m) return codeOf(m[2], line) + STYLE[m[1]] * 0x1000000;
  if (t === 'space') return 32;
  if (/^U\+[0-9A-Fa-f]+$/.test(t)) return parseInt(t.slice(2), 16);
  if (/^\{.+\}$/.test(t)) { if (!parts.has(t)) parts.set(t, 0xE000 + parts.size); return parts.get(t); }
  if (Array.from(t).length !== 1) throw new Error('what is ' + t + ' in: ' + line);
  return t.codePointAt(0);
}
function encode(text, line) { // -> bytes of operations
  var out = [], uses = [];
  function co(v) { var b = Math.round((v + 27.5) * 2); if (!(b >= 0 && b <= 255)) throw new Error('out of the grid: ' + v + ' in: ' + line); return b; }
  function code(c) { uses.push(c); if (c > 0xFFFF) throw new Error('part out of reach in: ' + line); out.push(c & 255, c >> 8); }
  text.split(';').forEach(function (st) {
    var toks = st.trim().split(/\s+/).filter(Boolean), segs = [], start = null, dots = [];
    toks.forEach(function (tok) {
      var m = /^([vhq]):(.*)$/.exec(tok), n;
      if (tok[0] === '*' && tok.length > 1) { dots.push(tok.slice(1).split(',').map(Number)); return; }
      if (tok[0] === '@' && tok.length > 1) {
        var r = /^@(\S[^\/]*|\/)(?:\/([-\d.,]+))?$/.exec(tok); if (!r) throw new Error('bad reference ' + tok + ' in: ' + line);
        var c = codeOf(r[1], line);
        if (r[2] === undefined) { out.push(7 << 5 | S.REF); code(c); } else { n = r[2].split(',').map(Number); if (n.length !== 4) throw new Error('four numbers: ' + tok); out.push(7 << 5 | S.AFF); code(c); if (Math.abs(n[0]) > 127 || Math.abs(n[1]) > 127) throw new Error('scale ' + tok); out.push(Math.round(n[0]) & 255, Math.round(n[1]) & 255, co(n[2]), co(n[3])); }
        return;
      }
      if (tok[0] === '^' && tok.length > 1) { out.push(7 << 5 | S.MARK, parseInt(tok.slice(1), 16) - 0x300); return; }
      if (tok[0] === '%' && tok.length > 1) { out.push(7 << 5 | S.PEN, +tok.slice(1)); return; }
      if (/^(wide|flat|fill|stroke|carve)$/.test(tok)) { out.push(7 << 5 | S[tok.toUpperCase()]); return; }
      n = (m ? m[2] : tok).split(',').map(Number); if (n.length !== (m && m[1] === 'q' ? 4 : 2) || n.some(isNaN)) throw new Error('bad point ' + tok + ' in: ' + line);
      if (!start) start = n; else segs.push({ k: m ? m[1] : 'l', p: n });
    });
    if (start) {
      var i = 0, run, pts;
      for (run = [start]; i < segs.length && segs[i].k === 'l'; i++) run.push(segs[i].p);
      put(1, run);
      while (i < segs.length) {
        var k = segs[i].k; pts = [segs[i].p]; i++;
        if (k === 'v' || k === 'h') { var want = k === 'v' ? 'h' : 'v'; while (i < segs.length && segs[i].k === want) { pts.push(segs[i].p); i++; want = want === 'v' ? 'h' : 'v'; } put(k === 'v' ? 3 : 4, pts); }
        else { while (i < segs.length && segs[i].k === k) { pts.push(segs[i].p); i++; } put(k === 'q' ? 5 : 2, pts); }
      }
    }
    if (dots.length) put(6, dots);
  });
  function put(kind, pts) {
    var first = true;
    while (pts.length) { var part = pts.splice(0, 31); out.push((kind === 1 && !first ? 2 : kind) << 5 | part.length); part.forEach(function (p) { p.forEach(function (v) { out.push(co(v)); }); }); first = false; }
  }
  return { ops: out, uses: uses };
}
function read(files) {
  var glyphs = new Map();
  files.forEach(function (f) {
    if (!fs.existsSync(path.join(ROOT, 'lib/font', f))) return;
    (f === 'han.txt' ? require('./font_han.js')(path.join(ROOT, 'lib/font', f)) : fs.readFileSync(path.join(ROOT, 'lib/font', f), 'utf8')).split(/\r?\n/).forEach(function (l) {
      if (!l || (/^#/.test(l) && !/^# \d/.test(l))) return;
      var m = /^(\S+) (?:(\d+)\s*(.*)|= (\S+))$/.exec(l.trimEnd()), g; if (!m) throw new Error(f + ': bad line: ' + l);
      if (m[4]) { g = { adv: 255, ops: [7 << 5 | S.REF], uses: [codeOf(m[4], l)] }; g.ops.push(g.uses[0] & 255, g.uses[0] >> 8); }
      else { g = encode(m[3], l); g.adv = +m[2]; }
      var c = codeOf(m[1], l); if (glyphs.has(c) && glyphs.get(c).file !== 'glyphs.txt') throw new Error(f + ': twice: ' + m[1]);
      g.line = l; g.name = m[1]; g.file = f; glyphs.set(c, g);
    });
  });
  return glyphs;
}
// Letters with marks that Unicode has as one character: the letter plus marks put on by rule.
function compose(glyphs, from, to, has) {
  for (var c = from; c <= to; c++) {
    if (glyphs.has(c)) continue;
    var d = Array.from(String.fromCodePoint(c).normalize('NFD')).map(function (x) { return x.codePointAt(0); });
    if (d.length < 2 || !has(d[0]) || !d.slice(1).every(function (m) { return /\p{M}/u.test(String.fromCodePoint(m)) && has(m); })) continue;
    var above = d.slice(1).some(function (m) { return m < 0x315 || (m >= 0x33D && m <= 0x346); }), b = !above ? d[0] : d[0] === 0x69 || d[0] === 0x456 ? 0x131 : d[0] === 0x6A || d[0] === 0x458 ? 0x237 : d[0], ops = [7 << 5 | S.REF, b & 255, b >> 8];
    d.slice(1).forEach(function (m) {
      if (m === 0x327 && /[GKLNRklnr]/.test(String.fromCharCode(d[0]))) m = 0x326;     // Latvian letters: a comma, not a cedilla
      if (m === 0x327 && d[0] === 0x67) m = 0x312;
      if (m < 0x370) ops.push(7 << 5 | S.MARK, m - 0x300); else ops.push(7 << 5 | S.FAR, m & 255, m >> 8);
    });
    glyphs.set(c, { adv: 255, ops: ops, uses: [b], name: String.fromCodePoint(c) });
  }
}
// Signs Unicode describes as a small, raised, circled … form of others: put together from those, scaled.
function derive(into, has, get) {
  function width(c) { var g = get(c); for (var n = 0; g && g.adv === 255 && n < 5; n++) g = get(g.uses[0]); return g ? g.adv : 0; }
  function base(c) { return Array.from(String.fromCodePoint(c).normalize('NFKD')).map(function (x) { return x.codePointAt(0); }); }
  function put(c, adv, text) { if (into.has(c) || has(c)) return; var g = encode(text, 'U+' + c.toString(16)); g.adv = Math.round(adv); g.name = String.fromCodePoint(c); into.set(c, g); }
  function row(cs, scale, x, y) { return cs.map(function (c) { var t = '@U+' + c.toString(16) + '/' + scale + ',' + scale + ',' + (Math.round(x * 2) / 2) + ',' + y; x += width(c) * scale / 100; return t; }).join(' ; '); }
  function total(cs) { return cs.reduce(function (s, c) { return s + width(c); }, 0); }
  function each(from, to, f) { for (var c = from; c <= to; c++) { var d = base(c); if ((d.length > 1 || d[0] !== c) && d.every(function (x) { return x === 0x2044 || has(x); })) f(c, d); } }
  function raised(c, d) { put(c, total(d) * 0.64 + 1, '%85 ; ' + row(d, 64, 0, 32)); }
  function lowered(c, d) { put(c, total(d) * 0.64 + 1, '%85 ; ' + row(d, 64, 0, -12)); }
  function fraction(c, d) { var k = d.indexOf(0x2044), a = d.slice(0, k), b = d.slice(k + 1), w = total(a) * 0.58; put(c, w + 14 + total(b) * 0.58, '%85 ; ' + row(a, 58, 0, 32) + ' ; ' + (w - 5) + ',-2 ' + (w + 17) + ',72' + (b.length ? ' ; ' + row(b, 58, w + 13, -2) : '')); }
  function circled(c, d) { d = d.filter(function (x) { return x !== 40 && x !== 41; }); var k = d.length > 1 ? 50 : 66, w = total(d) * k / 100; put(c, 84, '%85 ; 6,31 v:42,67 h:78,31 v:42,-5 h:6,31 ; ' + row(d, k, 42 - w / 2, 31 - (d[0] > 96 ? 25 : 35) * k / 100)); }
  [0xAA, 0xBA, 0xB2, 0xB3, 0xB9].forEach(function (c) { raised(c, base(c)); });
  each(0x2B0, 0x2B8, raised); each(0x2E0, 0x2E4, raised); each(0x1D2C, 0x1D61, raised); each(0x1D9B, 0x1DBF, raised); each(0x2070, 0x207F, raised); each(0x1D62, 0x1D6A, lowered); each(0x2080, 0x209C, lowered);
  each(0xBC, 0xBE, fraction); each(0x2150, 0x215F, fraction); each(0x2189, 0x2189, fraction);
  each(0x2160, 0x217F, function (c, d) { put(c, total(d), row(d, 100, 0, 0)); });
  each(0x2460, 0x2473, circled); each(0x24B6, 0x24EA, circled);
  each(0x2474, 0x24B5, function (c, d) { var k = Math.min(80, 9600 / total(d)); put(c, total(d) * k / 100, row(d, k, 0, 0)); });
  [[0x2776, 0x31], [0x24FF, 0x30]].forEach(function (x) { for (var i = 0; i < (x[1] === 0x30 ? 1 : 9); i++) put(x[0] + i, 84, 'fill ; 4,31 v:42,69 h:80,31 v:42,-7 h:4,31 ; carve ; ' + row([x[1] + i], 66, 42 - 17, 8)); });
  put(0x277F, 84, 'fill ; 4,31 v:42,69 h:80,31 v:42,-7 h:4,31 ; carve ; ' + row([0x31, 0x30], 50, 16, 13.5));
  each(0x3250, 0x3250, circled); each(0x3251, 0x325F, circled); each(0x3280, 0x32BF, circled);
  each(0xFF01, 0xFF5E, function (c, d) { var w = width(d[0]), ch = String.fromCharCode(d[0]); put(c, 100, 'wide ; ' + row(d, 100, /[,.)\]}]/.test(ch) ? 6 : /[([{]/.test(ch) ? 94 - w : Math.max(0, (100 - w) / 2), 0)); });
  each(0xFF61, 0xFF9F, function (c, d) { if (d.length === 1) put(c, 50, 'wide ; @U+' + d[0].toString(16) + '/50,100,0,0'); });
  each(0x3300, 0x33FF, function (c, d) { if (d[0] < 0x250 || d[0] === 0x3BC) { var k = Math.min(100, 9600 / total(d)) | 0; put(c, 100, 'wide ; ' + row(d, k, (100 - total(d) * k / 100) / 2, 35 - k * 0.35)); } });
  for (var i = 0; i < 10; i++) { put(0x2780 + i, 84, '@U+' + (0x2460 + i).toString(16)); put(0x278A + i, 84, '@U+' + (0x2776 + i).toString(16)); put(0x24F5 + i, 84, '@U+' + (0x2460 + i).toString(16)); put(0x24EB + i, 84, '@U+' + (0x246A + i).toString(16)); }
  for (i = 0; i < 26; i++) {                               // letters in a square, on a disc, on a square
    var l = [0x41 + i], x = 42 - width(l[0]) * 0.33;
    put(0x1F130 + i, 84, '%85 ; 6,-6 6,68 78,68 78,-6 6,-6 ; ' + row(l, 66, x, 8)); put(0x1F150 + i, 84, 'fill ; 4,31 v:42,69 h:80,31 v:42,-7 h:4,31 ; carve ; ' + row(l, 66, x, 8));
    put(0x1F170 + i, 84, 'fill ; 4,-8 4,70 80,70 80,-8 4,-8 ; carve ; ' + row(l, 66, x, 8));
  }
  each(0x1F110, 0x1F129, function (c, d) { var k = Math.min(80, 9600 / total(d)); put(c, total(d) * k / 100, row(d, k, 0, 0)); });
  each(0x2100, 0x214F, function (c, d) { if (d.length === 1) put(c, width(d[0]), '@U+' + d[0].toString(16)); });
  each(0xFB00, 0xFB06, function (c, d) { put(c, total(d) - (d.length - 1) * 2, row(d, 100, 0, 0)); });
}
function pack(glyphs) {
  var codes = Array.from(glyphs.keys()).sort(function (a, b) { return a - b; }), ranges = [], r = null, data = [], offs = [];
  codes.forEach(function (c) { if (!r || c - r.last > 4 || data.length - r.base > 60000) { if (r) { offs.push(data.length - r.base); r.n++; } r = { first: c, last: c - 1, n: 0, at: offs.length, base: data.length }; ranges.push(r); } while (r.last < c) { r.last++; offs.push(data.length - r.base); r.n++; } var g = glyphs.get(c); data.push(g.adv); g.ops.forEach(function (b) { data.push(b); }); });
  if (r) { offs.push(data.length - r.base); r.n++; }
  var head = Buffer.alloc(4 + ranges.length * 12 + offs.length * 2), p = 4; head.writeUInt32LE(ranges.length, 0);
  ranges.forEach(function (x) { x.base += head.length; head.writeUInt32LE(x.first, p); head.writeUInt16LE(x.n - 1, p + 4); head.writeUInt16LE(x.at, p + 6); head.writeUInt32LE(x.base, p + 8); p += 12; });
  offs.forEach(function (o) { head.writeUInt16LE(o, p); p += 2; });
  return Buffer.concat([head, Buffer.from(data)]);
}
var CORE = ['glyphs.txt', 'latin.txt', 'greek.txt', 'cyrillic.txt', 'marks.txt', 'signs_core.txt'];
var MORE = ['ipa.txt', 'signs_more.txt', 'semitic.txt', 'caucasus.txt', 'indic.txt', 'kana.txt', 'hangul.txt', 'han.txt'];
function build(ifOld) {
  if (ifOld) {                                            // only when a drawing or a tool is newer than the tables
    var at = function (f) { return fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0; }, made = Math.min.apply(null, ['lib/font/core.bin', 'share/font/more.bin', 'share/font/signs.bin'].map(function (f) { return at(path.join(ROOT, f)); }));
    var src = fs.readdirSync(path.join(ROOT, 'lib/font')).filter(function (f) { return /\.txt$/.test(f); }).map(function (f) { return path.join(ROOT, 'lib/font', f); }).concat(['font.js', 'font_signs.js', 'font_arabic.js', 'font_han.js'].map(function (f) { return path.join(__dirname, f); }));
    if (src.every(function (f) { return at(f) < made; })) return null;
  }
  parts.clear();
  var core = read(CORE), more = read(MORE);
  function inCore(c) { return core.has(c); } function any(c) { return core.has(c) || more.has(c); }
  compose(core, 0xC0, 0x24F, inCore); compose(core, 0x374, 0x3FF, inCore); compose(core, 0x400, 0x52F, inCore); compose(core, 0x1E00, 0x1EFF, inCore);
  compose(more, 0x1F00, 0x1FFF, any); compose(more, 0x3040, 0x30FF, any); compose(more, 0xFB1D, 0xFB4E, any); compose(more, 0x0958, 0x095F, any);
  require('./font_arabic.js')(function (c, adv, text, same) {
    if (more.has(c)) throw new Error('twice: ' + c.toString(16));
    var g = text === null ? { ops: [7 << 5 | S.BIG, same & 255, same >> 8 & 255, same >> 16], uses: [same] } : encode(text, 'U+' + c.toString(16)); g.adv = text === null ? 255 : adv; g.name = 'U+' + c.toString(16); more.set(c, g);
  });
  var few = new Map(); derive(few, inCore, function (c) { return core.get(c); });
  few.forEach(function (g, c) { (/[\u00AA-\u00BE\u2070-\u208E\u2122\uFB00-\uFB06]/.test(g.name) ? core : more).set(c, g); });
  derive(more, any, function (c) { return core.get(c) || more.get(c); });
  [[core, inCore], [more, any]].forEach(function (x) { x[0].forEach(function (g) { g.uses.forEach(function (c) { if (!x[1](c)) throw new Error('missing part U+' + c.toString(16) + ' in ' + (g.line || g.name)); }); }); });
  var a = pack(core), b = pack(more), out = { core: core.size, coreBytes: a.length, more: more.size, moreBytes: b.length };
  fs.writeFileSync(path.join(ROOT, 'lib/font/core.bin'), a); fs.mkdirSync(path.join(ROOT, 'share/font'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'share/font/more.bin'), b);
  return Object.assign(out, require('./font_signs.js').build(pack));
}
module.exports = { build: build, read: read, CORE: CORE, MORE: MORE };
if (require.main === module) console.log(build());
