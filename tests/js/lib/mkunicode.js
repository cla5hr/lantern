'use strict';
// Makes flit/b_unicode.bin, the character tables of the JavaScript engine, by asking the host's own
// string functions about every code point. Run by hand: node tests/js/lib/mkunicode.js
// Numbers are varints (7 bits per byte, low first); signed ones are zigzag coded.
var fs = require('fs'), path = require('path'), MAX = 0x110000, i, c;
function Out() { this.b = []; }
Out.prototype.n = function (v) { while (v > 127) { this.b.push(v & 127 | 128); v = Math.floor(v / 128); } this.b.push(v); return this; };
Out.prototype.s = function (v) { return this.n(v < 0 ? -v * 2 - 1 : v * 2); };
Out.prototype.text = function (t) { this.b.push(t.length); for (var i = 0; i < t.length; i++) this.b.push(t.charCodeAt(i)); return this; };
function S(c) { return String.fromCodePoint(c); }
function cps(s) { return Array.from(s).map(function (x) { return x.codePointAt(0); }); }
var sections = [];
// ranges [first, length] of the characters a property matches
var CHUNKS = []; for (c = 0; c < MAX; c = i) { i = c >= 0xD800 && c < 0xE000 ? c + 1 : Math.min(c + 0x800, MAX); var part = ''; for (var x = c; x < i; x++) part += S(x); CHUNKS.push([c, part]); }
function ranges(name, flags) {
  var re = new RegExp('\\p{' + name + '}+', 'g' + (flags || 'u')), rs = [];
  CHUNKS.forEach(function (p) {
    var at = p[0], big = p[0] > 0xFFFF ? 2 : 1, m; re.lastIndex = 0;
    while ((m = re.exec(p[1]))) { var a = at + m.index / big, n = m[0].length / big, l = rs[rs.length - 1]; if (l && l[0] + l[1] === a) l[1] += n; else rs.push([a, n]); }
  });
  return rs;
}
function putRanges(o, rs) { var at = 0; o.n(rs.length); rs.forEach(function (r) { o.n(r[0] - at).n(r[1]); at = r[0] + r[1]; }); }
function runs(lists) {                            // every character's list; 0 where it is in none
  var m = new Uint8Array(MAX), o = new Out();
  lists.forEach(function (rs, k) { if (k) rs.forEach(function (r) { m.fill(k, r[0], r[0] + r[1]); }); });
  for (var a = 0, b = 0; a < MAX; a = b) { while (b < MAX && m[b] === m[a]) b++; o.n(b - a).n(m[a]); }
  return o;
}
function sameNames(n, before) { n.split(' ').forEach(function (x) { if (JSON.stringify(ranges(before + x)) !== JSON.stringify(ranges(before + n.split(' ')[0]))) throw new Error('not the same: ' + n); }); }
// 0: general category, runs of (length, index into this list)
var CATS = ['Cn', 'Lu', 'Ll', 'Lt', 'Lm', 'Lo', 'Mn', 'Mc', 'Me', 'Nd', 'Nl', 'No', 'Pc', 'Pd', 'Ps', 'Pe', 'Pi', 'Pf', 'Po', 'Sm', 'Sc', 'Sk', 'So', 'Zs', 'Zl', 'Zp', 'Cc', 'Cf', 'Cs', 'Co'];
sections.push(runs(CATS.map(function (n) { return ranges(n); })));
// 1: scripts: count, names ("Latin Latn"), then runs as above
var SCRIPTS = ('Unknown Zzzz|Common Zyyy|Latin Latn|Greek Grek|Cyrillic Cyrl|Armenian Armn|Hebrew Hebr|Arabic Arab|Syriac Syrc|Thaana Thaa|Devanagari Deva|Bengali Beng|Gurmukhi Guru|Gujarati Gujr|Oriya Orya|Tamil Taml|Telugu Telu|Kannada Knda|Malayalam Mlym|Sinhala Sinh|Thai Thai|Lao Laoo|Tibetan Tibt|Myanmar Mymr|Georgian Geor|Hangul Hang|Ethiopic Ethi|Cherokee Cher|Canadian_Aboriginal Cans|Ogham Ogam|Runic Runr|Khmer Khmr|Mongolian Mong|Hiragana Hira|Katakana Kana|Bopomofo Bopo|Han Hani|Yi Yiii|Gothic Goth|Inherited Zinh Qaai|Braille Brai|Coptic Copt Qaac|Nko Nkoo|Tifinagh Tfng|Javanese Java|Balinese Bali|Cuneiform Xsux|Egyptian_Hieroglyphs Egyp|Linear_B Linb|' +
  'Adlam Adlm|Caucasian_Albanian Aghb|Ahom Ahom|Anatolian_Hieroglyphs Hluw|Avestan Avst|Bamum Bamu|Bassa_Vah Bass|Batak Batk|Beria_Erfe Berf|Bhaiksuki Bhks|Brahmi Brah|Buginese Bugi|Buhid Buhd|Carian Cari|Chakma Cakm|Cham Cham|Chorasmian Chrs|Cypriot Cprt|Cypro_Minoan Cpmn|Deseret Dsrt|Dives_Akuru Diak|Dogra Dogr|Duployan Dupl|Elbasan Elba|Elymaic Elym|Garay Gara|Glagolitic Glag|Grantha Gran|Gunjala_Gondi Gong|Gurung_Khema Gukh|Hanifi_Rohingya Rohg|Hanunoo Hano|Hatran Hatr|Imperial_Aramaic Armi|Inscriptional_Pahlavi Phli|Inscriptional_Parthian Prti|Kaithi Kthi|Kawi Kawi|Kayah_Li Kali|Kharoshthi Khar|Khitan_Small_Script Kits|Khojki Khoj|Khudawadi Sind|Kirat_Rai Krai|Lepcha Lepc|Limbu Limb|Linear_A Lina|Lisu Lisu|Lycian Lyci|Lydian Lydi|Mahajani Mahj|Makasar Maka|Mandaic Mand|Manichaean Mani|Marchen Marc|Masaram_Gondi Gonm|Medefaidrin Medf|Meetei_Mayek Mtei|Mende_Kikakui Mend|Meroitic_Cursive Merc|Meroitic_Hieroglyphs Mero|Miao Plrd|Modi Modi|Mro Mroo|Multani Mult|' +
  'Nabataean Nbat|Nag_Mundari Nagm|Nandinagari Nand|New_Tai_Lue Talu|Newa Newa|Nushu Nshu|Nyiakeng_Puachue_Hmong Hmnp|Ol_Chiki Olck|Ol_Onal Onao|Old_Hungarian Hung|Old_Italic Ital|Old_North_Arabian Narb|Old_Permic Perm|Old_Persian Xpeo|Old_Sogdian Sogo|Old_South_Arabian Sarb|Old_Turkic Orkh|Old_Uyghur Ougr|Osage Osge|Osmanya Osma|Pahawh_Hmong Hmng|Palmyrene Palm|Pau_Cin_Hau Pauc|Phags_Pa Phag|Phoenician Phnx|Psalter_Pahlavi Phlp|Rejang Rjng|Samaritan Samr|Saurashtra Saur|Sharada Shrd|Shavian Shaw|Siddham Sidd|Sidetic Sidt|SignWriting Sgnw|Sogdian Sogd|Sora_Sompeng Sora|Soyombo Soyo|Sundanese Sund|Sunuwar Sunu|Syloti_Nagri Sylo|Tagalog Tglg|Tagbanwa Tagb|Tai_Le Tale|Tai_Tham Lana|Tai_Viet Tavt|Tai_Yo Tayo|Takri Takr|Tangsa Tnsa|Tangut Tang|Tirhuta Tirh|Todhri Todr|Tolong_Siki Tols|Toto Toto|Tulu_Tigalari Tutg|Ugaritic Ugar|Vai Vaii|Vithkuqi Vith|Wancho Wcho|Warang_Citi Wara|Yezidi Yezi|Zanabazar_Square Zanb').split('|');
var sc = SCRIPTS.map(function (n) { sameNames(n, 'Script='); return ranges('Script=' + n.split(' ')[0]); }), o1 = new Out(), of = new Uint8Array(MAX);
sc.forEach(function (rs, k) { rs.forEach(function (r) { if (of.subarray(r[0], r[0] + r[1]).some(Boolean)) throw new Error('two scripts'); of.fill(k, r[0], r[0] + r[1]); }); });
if (sc.reduce(function (n, rs) { return rs.reduce(function (n, r) { return n + r[1]; }, n); }, 0) !== MAX) throw new Error('a script is missing');
o1.n(SCRIPTS.length); SCRIPTS.forEach(function (n) { o1.text(n); }); o1.b = o1.b.concat(runs(sc).b); sections.push(o1);
// 2: yes/no properties: count, then for each: names, number of ranges, (gap, length)…
var PROPS = ('ID_Start IDS|ID_Continue IDC|Alphabetic Alpha|Lowercase Lower|Uppercase Upper|White_Space space|Cased Cased|Case_Ignorable CI|Emoji Emoji|Emoji_Presentation EPres|Emoji_Modifier EMod|Emoji_Modifier_Base EBase|Emoji_Component EComp|Extended_Pictographic ExtPict|' +
  'Hex_Digit Hex|ASCII_Hex_Digit AHex|Dash|Math|Ideographic Ideo|Diacritic Dia|Quotation_Mark QMark|Regional_Indicator RI|Variation_Selector VS|Default_Ignorable_Code_Point DI|Noncharacter_Code_Point NChar|' +
  'Bidi_Control Bidi_C|Bidi_Mirrored Bidi_M|Changes_When_Casefolded CWCF|Changes_When_Casemapped CWCM|Changes_When_Lowercased CWL|Changes_When_NFKC_Casefolded CWKCF|Changes_When_Titlecased CWT|Changes_When_Uppercased CWU|Deprecated Dep|Extender Ext|Grapheme_Base Gr_Base|Grapheme_Extend Gr_Ext|IDS_Binary_Operator IDSB|IDS_Trinary_Operator IDST|Join_Control Join_C|Logical_Order_Exception LOE|Pattern_Syntax Pat_Syn|Pattern_White_Space Pat_WS|Radical|Sentence_Terminal STerm|Soft_Dotted SD|Terminal_Punctuation Term|Unified_Ideograph UIdeo|XID_Continue XIDC|XID_Start XIDS').split('|');
var o2 = new Out(); o2.n(PROPS.length);
PROPS.forEach(function (n) { sameNames(n, ''); o2.text(n); putRanges(o2, ranges(n.split(' ')[0])); });
sections.push(o2);
// 3 upper, 4 lower, 5 fold: count, runs of (gap, steps, stride, signed delta)
function mapping(f) {
  var o = new Out(), rs = [], at = 0, last = null;
  for (var c = 128; c < MAX; c++) { var t = f(c); if (t === c || t < 0) continue; var d = t - c;
    if (last && last.d === d && (last.n === 1 && c - last.end <= 2 || last.n > 1 && c - last.end === last.stride)) { last.stride = c - last.end; last.end = c; last.n++; } else rs.push(last = { a: c, end: c, n: 1, stride: 1, d: d }); }
  o.n(rs.length); rs.forEach(function (r) { o.n(r.a - at).n(r.n).n(r.stride).s(r.d); at = r.end; }); return o;
}
function one(s) { var x = cps(s); return x.length === 1 ? x[0] : -1; }
function up(c) { return one(S(c).toUpperCase()); }
function low(c) { return one(S(c).toLowerCase()); }
sections.push(mapping(up)); sections.push(mapping(low));
var link = new Map();
function join(a, b) { [[a, b], [b, a]].forEach(function (p) { if (!link.has(p[0])) link.set(p[0], new Set([p[0]])); link.get(p[0]).add(p[1]); }); }
var byUp = new Map();
for (c = 0; c < MAX; c++) { var u = S(c).toUpperCase(), l = S(c).toLowerCase(); if (u !== S(c)) { if (one(u) >= 0) join(c, one(u)); if (byUp.has(u)) join(c, byUp.get(u)); byUp.set(u, c); } if (l !== S(c) && one(l) >= 0) join(c, one(l)); }
var foldTo = new Map();
link.forEach(function (v, c) {
  if (foldTo.has(c)) return; var comp = new Set([c]), todo = [c]; while (todo.length) link.get(todo.pop()).forEach(function (x) { if (!comp.has(x)) { comp.add(x); todo.push(x); } });
  var list = Array.from(comp).sort(function (a, b) { return a - b; }), reps = [];
  // the representative is the lower-case letter if there is one, so that ASCII folds as usual
  list.sort(function (a, b) { return (low(a) === a ? 0 : 1) - (low(b) === b ? 0 : 1) || a - b; });
  list.forEach(function (x) { var r = reps.find(function (r) { return new RegExp('^\\u{' + r.toString(16) + '}$', 'iu').test(S(x)); }); if (r === undefined) { reps.push(x); r = x; } foldTo.set(x, r); });
});
sections.push(mapping(function (c) { return foldTo.has(c) ? foldTo.get(c) : c; }));
// 6: upper-case results of more than one character: count, (gap, length, code points…)
var sp = new Out(), many = []; for (c = 0; c < MAX; c++) { var x = cps(S(c).toUpperCase()); if (x.length > 1) many.push([c, x]); }
var at = 0; sp.n(many.length); many.forEach(function (m) { sp.n(m[0] - at).n(m[1].length); m[1].forEach(function (v) { sp.n(v); }); at = m[0]; }); sections.push(sp);
// 7: canonical decompositions: count, (gap, kind, code points as signed differences); kind 0: one, 1: two and composes, 2: two, never composed
var de = new Out(), ds = []; at = 0;
for (c = 128; c < MAX; c++) { if (c >= 0xAC00 && c <= 0xD7A3 || c >= 0xD800 && c < 0xE000) continue; var s = S(c), d = cps(s.normalize('NFD')); if (d.length === 1 && d[0] === c) continue;
  if (d.length === 1) ds.push([c, 0, d[0]]); else { var last = d[d.length - 1], first = one(String.fromCodePoint.apply(null, d.slice(0, -1)).normalize('NFC')); if (first < 0) { var e = String.fromCodePoint.apply(null, d.slice(0, -1)); first = -1; for (var y = 0x340; y < 0x1D200 && first < 0; y++) if (S(y).normalize('NFD') === e) first = y; } if (first < 0) throw new Error('decomposition of ' + c.toString(16)); ds.push([c, s.normalize('NFC') === s ? 1 : 2, first, last]); } }
de.n(ds.length); ds.forEach(function (r) { de.n(r[0] - at).n(r[1]).s(r[2] - r[0]); if (r[1]) de.n(r[3]); at = r[0]; }); sections.push(de);
// 8: combining order: count, (gap, length, rank); only the order of the ranks means something
var marks = []; for (c = 0x300; c < 0x1F000; c++) { var ch = S(c); if ((ch + '\u0334').normalize('NFD') !== ch + '\u0334' && ch.normalize('NFD') === ch && /\p{M}/u.test(ch) || ('\u0345' + ch).normalize('NFD') === ch + '\u0345' || c === 0x345) marks.push(c); }
marks = marks.filter(function (c) { return S(c).normalize('NFD') === S(c); });
marks.sort(function (a, b) { if (a === b) return 0; var x = S(a) + S(b), y = S(b) + S(a); return x.normalize('NFD') === y ? 1 : y.normalize('NFD') === x ? -1 : 0; });
var rank = new Map(), rk = 0; marks.forEach(function (c, i) { if (!i || (S(c) + S(marks[i - 1])).normalize('NFD') !== S(c) + S(marks[i - 1])) rk++; rank.set(c, rk); });
var cc = new Out(), cr = []; Array.from(rank.keys()).sort(function (a, b) { return a - b; }).forEach(function (c) { var l = cr[cr.length - 1]; if (l && l[0] + l[1] === c && l[2] === rank.get(c)) l[1]++; else cr.push([c, 1, rank.get(c)]); });
at = 0; cc.n(cr.length); cr.forEach(function (r) { cc.n(r[0] - at).n(r[1]).n(r[2]); at = r[0]; }); sections.push(cc);
// 9: compatibility decompositions (only where NFKD differs from NFD): count, (gap, length, code points…) as signed differences to the previous one
var ko = new Out(), ks = []; for (c = 128; c < MAX; c++) { if (c >= 0xAC00 && c <= 0xD7A3 || c >= 0xD800 && c < 0xE000) continue; var k = S(c).normalize('NFKD'); if (k !== S(c).normalize('NFD')) ks.push([c, cps(k)]); }
at = 0; ko.n(ks.length); var prev = 0; ks.forEach(function (r) { ko.n(r[0] - at).n(r[1].length); r[1].forEach(function (v) { ko.s(v - prev); prev = v; }); at = r[0]; }); sections.push(ko);
// 10: properties of strings: number of characters used in them, these characters (rising, as gaps); then for each property its name, the ranges of
// single characters, the number of strings, and for each string: characters shared with the one before, how many more, their places in the list
var ZWJ = '\u200d', VS = '\ufe0f', mods = cps('\u{1f3fb}\u{1f3fc}\u{1f3fd}\u{1f3fe}\u{1f3ff}').map(S), every = [], bases = [];
ranges('Emoji').forEach(function (r) { for (var c = r[0]; c < r[0] + r[1]; c++) { every.push(S(c)); if (/\p{Emoji_Modifier_Base}/u.test(S(c))) bases.push(S(c)); } });
function forms(list) { var r = []; list.forEach(function (x) { r.push(x, x + VS); if (bases.indexOf(x) >= 0) mods.forEach(function (m) { r.push(x + m); }); }); return r; }
function some(name, list) { var re = new RegExp('^\\p{' + name + '}$', 'v'); return list.filter(function (x) { return re.test(x); }); }
function pairs(name, a, b) { var r = []; a.forEach(function (x) { r = r.concat(some(name, b.map(function (y) { return x + y; }))); }); return r; }
function alphabet() { return 'abcdefghijklmnopqrstuvwxyz'.split('').map(function (x) { return S(0xE0000 + x.charCodeAt(0)); }); }
function joined() {                               // no way to ask for a list: try all pairs, then the longer ones that can be made from what pairs consist of
  var name = 'RGI_Emoji_ZWJ_Sequence', all = forms(every.filter(function (x) { return x > '\x7f'; })), two = pairs(name, all, all.map(function (x) { return ZWJ + x; }));
  var people = forms(['\u{1f468}', '\u{1f469}', '\u{1f9d1}', '\u{1f466}', '\u{1f467}', '\u{1f476}', '\u{1f9d2}']), second = {}, first = {};
  two.forEach(function (x) { var p = x.split(ZWJ); first[p[0]] = second[p[1]] = 1; }); people.concat(['\u2764', '\u2764' + VS, '\u{1f48b}', '\u{1f91d}', '\u{1f430}', '\u{1faef}', '\u27a1' + VS]).forEach(function (x) { second[x] = 1; }); people.forEach(function (x) { first[x] = 1; });
  var tail = Object.keys(second).map(function (x) { return ZWJ + x; }), mid = []; tail.forEach(function (x) { tail.forEach(function (y) { mid.push(x + y); }); });
  var three = pairs(name, Object.keys(first), mid), used = {}; three.forEach(function (x) { x.split(ZWJ).slice(1).forEach(function (y) { used[ZWJ + y] = 1; }); }); used[ZWJ + '\u{1f48b}'] = used[ZWJ + '\u2764' + VS] = 1; used = Object.keys(used); mid = [];
  used.forEach(function (x) { used.forEach(function (y) { people.forEach(function (z) { mid.push(x + y + ZWJ + z); }); }); });
  return two.concat(three, pairs(name, people, mid));
}
var RI = []; for (c = 0x1F1E6; c < 0x1F200; c++) RI.push(S(c));
var tags = [], tagLetters = alphabet(); tagLetters.forEach(function (a) { tagLetters.forEach(function (b) { tagLetters.forEach(function (d) { tags.push('\u{1f3f4}\u{e0067}\u{e0062}' + a + b + d + '\u{e007f}'); }); }); });
var SEQS = [['Basic_Emoji', some('Basic_Emoji', every.concat(every.map(function (x) { return x + VS; })))], ['Emoji_Keycap_Sequence', some('Emoji_Keycap_Sequence', every.map(function (x) { return x + VS + '\u20e3'; }))],
  ['RGI_Emoji_Modifier_Sequence', pairs('RGI_Emoji_Modifier_Sequence', bases, mods)], ['RGI_Emoji_Flag_Sequence', pairs('RGI_Emoji_Flag_Sequence', RI, RI)], ['RGI_Emoji_Tag_Sequence', some('RGI_Emoji_Tag_Sequence', tags)], ['RGI_Emoji_ZWJ_Sequence', joined()]];
function byCode(a, b) { var x = cps(a), y = cps(b); for (var i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return x.length - y.length; }
var o10 = new Out(), usedChars = new Set(), total = 0;
SEQS.forEach(function (q) { q.push(q[1].filter(function (x) { return cps(x).length > 1; }).sort(byCode)); q[2].forEach(function (x) { cps(x).forEach(function (c) { usedChars.add(c); }); }); total += q[1].length; if (some('RGI_Emoji', q[1]).length !== q[1].length) throw new Error(q[0]); });
usedChars = Array.from(usedChars).sort(function (a, b) { return a - b; }); o10.n(usedChars.length); at = 0; usedChars.forEach(function (c) { o10.n(c - at); at = c; });
var place = new Map(usedChars.map(function (c, i) { return [c, i]; }));
o10.n(SEQS.length); SEQS.forEach(function (q) {
  var single = q[1].filter(function (x) { return cps(x).length === 1; }).map(function (x) { return x.codePointAt(0); }).sort(function (a, b) { return a - b; }), rs = [], last = [];
  single.forEach(function (c) { var l = rs[rs.length - 1]; if (l && l[0] + l[1] === c) l[1]++; else rs.push([c, 1]); });
  o10.text(q[0]); putRanges(o10, rs); o10.n(q[2].length);
  q[2].forEach(function (x) { var u = cps(x), k = 0; while (k < last.length && u[k] === last[k]) k++; o10.n(k).n(u.length - k); u.slice(k).forEach(function (c) { o10.n(place.get(c)); }); last = u; });
});
sections.push(o10);
// 11: script extensions, only where they are not just the script: number of sets, each (count, scripts…), then number of runs of (gap, length, set)
var ext = new Map(); SCRIPTS.forEach(function (n, k) {
  var m = new Uint8Array(MAX); ranges('Script_Extensions=' + n.split(' ')[0]).forEach(function (r) { m.fill(1, r[0], r[0] + r[1]); });
  for (var c = 0; c < MAX; c++) if (m[c] !== (of[c] === k ? 1 : 0)) { if (!ext.has(c)) ext.set(c, []); if (m[c]) ext.get(c).push(k); }
});
ext.forEach(function (list, c) { if (new RegExp('\\p{Script_Extensions=' + SCRIPTS[of[c]].split(' ')[0] + '}', 'u').test(S(c)) && list.indexOf(of[c]) < 0) list.push(of[c]); });
var o11 = new Out(), sets = [], xr = []; Array.from(ext.keys()).sort(function (a, b) { return a - b; }).forEach(function (c) {
  var key = ext.get(c).join(), k = sets.indexOf(key), l = xr[xr.length - 1]; if (k < 0) { k = sets.length; sets.push(key); }
  if (l && l[0] + l[1] === c && l[2] === k) l[1]++; else xr.push([c, 1, k]);
});
o11.n(sets.length); sets.forEach(function (s) { var p = s ? s.split(',') : []; o11.n(p.length); p.forEach(function (x) { o11.n(+x); }); });
o11.n(xr.length); at = 0; xr.forEach(function (r) { o11.n(r[0] - at).n(r[1]).n(r[2]); at = r[0] + r[1]; }); sections.push(o11);
var head = new Out(), sizes = sections.map(function (s) { return s.b.length; }), off = sections.length * 4, buf = Buffer.alloc(off + sizes.reduce(function (a, b) { return a + b; }, 0));
sections.forEach(function (s, i) { buf.writeUInt32LE(off, i * 4); Buffer.from(s.b).copy(buf, off); off += s.b.length; });
fs.writeFileSync(process.argv[2] || path.join(__dirname, '../../../flit/b_unicode.bin'), buf); console.log('Unicode ' + process.versions.unicode + ', ' + total + ' emoji; b_unicode.bin: ' + buf.length + ' bytes; sections ' + sizes.join(' ') + ', ' + rk + ' combining ranks');
