// Random tests. The same script runs under Node and Flit (with var SEED, COUNT and KINDS in front) and prints one line
// for each case: what went in, a tab, what came out. The two outputs must be equal.
(function () {
  var seed = SEED;
  function r32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
  function rnd(n) { return r32() % n; }
  function pick(a) { return a[rnd(a.length)]; }
  function attempt(f) { try { return f(); } catch (e) { return e instanceof Error ? e.name + ': ' + e.message.toWellFormed() : 'thrown ' + String(e); } }
  function plain(s) { return s.replace(/[^ -~]/g, function (c) { return c === '\n' ? '\\n' : '\\u' + (65536 + c.charCodeAt(0)).toString(16).slice(1); }); }
  function quote(s) { return JSON.stringify(s); }

  // ---- numbers ----
  var bits = new DataView(new ArrayBuffer(8));
  function double() {
    switch (rnd(8)) {
      case 0: return rnd(1000) - 500;
      case 1: return (rnd(2000000) - 1000000) / pick([10, 100, 1000, 3, 7]);
      case 2: return Math.floor(r32() / 65536) * Math.pow(2, rnd(60));
      case 3: return Number(rnd(100000) + 'e' + (rnd(80) - 40));
      case 4: return pick([0, -0, NaN, Infinity, -Infinity, 5e-324, 1.7976931348623157e308, 2.2250738585072014e-308, 1e21, 1e-7, 123456789012345680000, 0.000001, 4294967296, 9007199254740993]);
      case 5: return r32();
      default: bits.setUint32(0, r32()); bits.setUint32(4, r32()); return bits.getFloat64(0);
    }
  }
  function number() {
    var x = double(), d = rnd(22), p = 1 + rnd(30), radix = pick([2, 4, 8, 16, 32]), small = Math.trunc(x % 1e9) || 0, any = 2 + rnd(35);
    var digits = ''; for (var i = 1 + rnd(25); i > 0; i--) digits += rnd(10);
    var text = pick(['', '-', '+', ' ']) + digits.slice(0, rnd(digits.length + 1)) + pick(['', '.']) + digits.slice(rnd(digits.length)) + pick(['', '', 'e' + (rnd(700) - 350), 'E+' + rnd(9), 'x', ' ', '_1']);
    var out = [String(x), attempt(function () { return x.toFixed(d); }), attempt(function () { return x.toExponential(d); }), x.toPrecision(p), Math.abs(x) < 1e21 && Math.abs(x) > 1e-20 || x === 0 ? x.toString(radix) : '', small.toString(any), parseInt(small.toString(any), any) === small,
      Object.is(Number(String(x)), x), Number(text), parseFloat(text), parseInt(text), x | 0, x >>> 0, x % 7, Math.round(x), Math.trunc(x), Math.fround(x), isFinite(x) ? BigInt(Math.trunc(x)) : ''];
    return [[bitsOf(x), d, p, radix, any, text].join(' '), out.join(' ')];
  }
  function bitsOf(x) { if (x !== x) return 'nan'; bits.setFloat64(0, x); return (bits.getUint32(0) + 4294967296).toString(16).slice(1) + (bits.getUint32(4) + 4294967296).toString(16).slice(1); }

  // ---- big integers ----
  function big(long) { var n = long ? 60 + rnd(300) : rnd(5), v = 0n; while (n--) v = v << 32n | BigInt(rnd(9) ? r32() : pick([0, 4294967295, 2147483648])); return rnd(2) ? -v : v; }
  function bigint() {
    var long = rnd(60) === 0, a = big(long), b = big(long && rnd(2)), s = BigInt(rnd(130) - 20), radix = 2 + rnd(35);
    return [a + ' ' + b + ' ' + s + ' ' + radix, [a + b, a - b, a * b, b ? a / b : 0, b ? a % b : 0, a & b, a | b, a ^ b, ~a, a << s, a >> s, a ** BigInt(rnd(5)), a < b, a == b, a.toString(radix), BigInt.asIntN(rnd(100), a), BigInt.asUintN(rnd(100), a), Number(a), BigInt(String(b)), a > Number(b), BigInt('0x' + (b < 0n ? -b : b).toString(16))].join(' ')];
  }

  // ---- text ----
  var CH = ['a', 'b', 'c', 'A', 'B', '1', '_', ' ', '\n', '\u00e9', '\u00c9', 'k', '\u212a', 's', '\u017f', '\u03c3', '\u03c2', '\u{1F600}', '\u{10400}', '\u{10428}', '\ud83d', '-'];
  function chr() { return rnd(5) ? pick(['a', 'b', 'c', 'a', 'b', '1']) : pick(CH); }
  function text(max) { var s = '', n = rnd(max); while (n--) s += chr(); return s; }
  function string() {
    var s = text(16) + pick(['', '\u0301', 'e\u0301', '\ufb01', '\uac00', '\u01c6', '\u00df', '\u0130']), t = text(3), i = rnd(20) - 5, j = rnd(20) - 5, u = text(4);
    return [[quote(s), quote(t), i, j, quote(u)].join(' '), quote([s.indexOf(t), s.lastIndexOf(t), s.indexOf(t, i), s.lastIndexOf(t, j), s.includes(t, i), s.startsWith(t, i), s.endsWith(t, j), s.slice(i, j), s.substring(i, j), s.substr(i, j), s.split(t), s.split(t, 2), s.replace(t, '[$&$`$\']'), s.replaceAll(t, '<$$>'), s.toUpperCase(), s.toLowerCase(),
      s.normalize('NFC'), s.normalize('NFD'), s.normalize('NFKD'), s.trim(), s.padStart(12, u), s.padEnd(12, u), s.at(i), s.codePointAt(i), s.isWellFormed(), s.toWellFormed(), Array.from(s).length, s < t, s.concat(t, u), s.repeat(rnd(3)), attempt(function () { return encodeURIComponent(s); }), escape(s), unescape(escape(s)) === s])];
  }

  // ---- sorting ----
  function sort() {
    var n = pick([3, 5, 10, 11, 23, 64, 200]) + rnd(4), a = [], range = pick([3, 10, 100000]), kind = rnd(5), i;
    for (i = 0; i < n; i++) {
      if (kind === 0) a.push({ k: rnd(range), i: i });
      else if (kind === 1) a.push(rnd(range) - 50);
      else if (kind === 2) a.push(text(4));
      else if (kind === 3) { if (rnd(6)) a.push(pick([rnd(range), text(3), undefined, null, true])); else a.length++; }
      else a.push(rnd(2) ? double() || 0 : -rnd(10));
    }
    var calls = 0, by = kind === 0 ? function (x, y) { calls++; return x.k - y.k; } : kind === 4 ? function (x, y) { return x < y ? 1 : x > y ? -1 : 0; } : rnd(2) && kind === 1 ? function (x, y) { return y - x; } : undefined;
    function dump(l) { var s = ''; for (var i = 0; i < l.length; i++) s += (i in l ? kind === 0 ? l[i].k + ':' + l[i].i : typeof l[i] === 'string' ? quote(l[i]) : String(l[i]) : '-') + ' '; return s; }
    var before = dump(a), c = a.toSorted(by), out = dump(a.sort(by)) + '|' + (dump(c) === dump(a));
    if (kind === 4) out += '|' + Array.from(new Float64Array(c).sort()).map(function (x) { return Object.is(x, -0) ? '-0' : x; });
    if (calls > n * 20) out += ' too many comparisons';
    return [kind + ' ' + before, out];
  }

  // ---- JSON ----
  function value(d) {
    var k = rnd(d > 3 ? 7 : 11), n, o;
    if (k < 2) return double(); if (k < 4) return text(8) + pick(['', '"', '\\', '\t', '\u2028', '\u0001', '/']);
    if (k === 4) return rnd(2) === 0; if (k === 5) return null; if (k === 6) return pick([undefined, function () {}, Symbol('s'), new Date(r32() * 1000), Object(5), Object('x')]);
    n = rnd(5); if (k < 9) { o = []; while (n--) o.push(value(d + 1)); return o; }
    o = {}; while (n--) o[pick(['a', 'b', 'c', '1', '0', 'key', '', '__proto__x', 'toJSONx', text(4)])] = value(d + 1); return o;
  }
  function json() {
    var v = value(0), gap = pick([undefined, 2, '\t', 20, 'ab']), s = JSON.stringify(v, null, gap), t = JSON.stringify(v), names = [], back = '', bent = '';
    if (t !== undefined) {
      back = gap === 'ab' || JSON.stringify(JSON.parse(s)) === JSON.stringify(JSON.parse(t)) ? 'same' : 'other';
      JSON.parse(t, function (k, x) { names.push(k); return x; });
      var i = rnd(t.length + 1), u = t.slice(0, i) + pick(['', ',', '"', '}', ']', ':', '0', '-', 'x', ' ', '\n', '\\', 'null', '.']) + t.slice(i + rnd(3));
      bent = quote(u) + ' ' + attempt(function () { return JSON.stringify(JSON.parse(u)); });
    }
    return [String(quote(t)), [s, back, names, JSON.stringify(v, ['a', 'b', '1', 1]), bent].join(' ')];
  }

  // ---- dates ----
  function date() {
    var ms = Math.floor((r32() * 2097152 + rnd(2097152) - 4e15) * pick([1, 0.001, 0.0005])), d = new Date(ms), e = new Date(ms), k = rnd(300) - 100;
    e.setUTCMonth(k); var f = new Date(ms); f.setDate(k); var g = new Date(ms); g.setHours(k, rnd(100), rnd(100));
    var iso = d.toISOString(), parts = [rnd(3000), rnd(14), rnd(33), rnd(25), rnd(61), rnd(60)];
    var t = pick([iso, d.toString(), d.toUTCString(), parts.slice(0, 1 + rnd(6)).join('-'), (1 + rnd(12)) + '/' + (1 + rnd(31)) + '/' + (1900 + rnd(200)) + pick(['', ' 10:20', ' 5:06:07 PM', ' 1:2 am']), pick(['Jan', 'March', 'sept', 'Dec']) + ' ' + (1 + rnd(31)) + ', ' + (1950 + rnd(99))]);
    return [ms + ' ' + k + ' ' + quote(t), [iso, d.getFullYear(), d.getMonth(), d.getDate(), d.getDay(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(), String(d), e.getTime(), f.getTime(), g.getTime(), new Date(...parts).getTime(), Date.UTC(...parts), Date.parse(t), d.toLocaleDateString('en-US'), d.toLocaleTimeString('en-US').replace(/\u202f/g, ' ')].join(' ')];
  }

  // ---- regular expressions ----
  var uni, sets, names, groups;
  function patchar() { var c = chr(); if (c === '\n') return '\\n'; if (c === '-') return rnd(2) && !uni ? '\\-' : '-'; return c; }
  function cls() {
    var s = '[' + (rnd(3) ? '' : '^'), n = rnd(4);
    for (var i = 0; i <= n; i++) switch (rnd(8)) { case 0: s += pick(['\\d', '\\w', '\\s', '\\D', '\\W', '\\S']); break; case 1: s += 'a-c'; break; case 2: s += pick(['A-Z', '0-9', '\\x41-\\x5a', '\\u0000-\\u00ff', '\\b']); break; case 3: if (uni) { s += pick(['\\p{L}', '\\p{Lu}', '\\P{Ll}', '\\u{1F600}-\\u{1F64F}', '\\p{Script=Greek}']); break; } default: var c = patchar(); s += c === '-' ? '\\-' : c; }
    return s + (sets && rnd(3) === 0 ? ']' : ']');
  }
  function atom(d) {
    var k = rnd(20);
    if (k < 9) return patchar(); if (k === 9) return '.'; if (k < 12) return sets && rnd(3) === 0 ? '[' + pick(['\\w', cls(), 'a-c']) + pick(['--', '&&']) + pick(['b', '[a-b]', '\\d', '\\q{a|bc}']) + ']' : cls(); if (k === 12) return pick(['\\d', '\\w', '\\s', '\\W', '\\D', '\\S']);
    if (d > 3) return patchar();
    if (k === 13) return groups ? '\\' + (1 + rnd(groups)) : 'a';
    if (k === 14) return '(?:' + dis(d + 1) + ')';
    if (k === 15 && rnd(3) === 0) { var nm = 'n' + names++; groups++; return '(?<' + nm + '>' + dis(d + 1) + ')' + (rnd(2) ? '\\k<' + nm + '>' : ''); }
    if (k === 16 && rnd(4) === 0) return pick(['(?i:', '(?-i:', '(?s:', '(?m-i:']) + dis(d + 1) + ')';
    groups++; return '(' + dis(d + 1) + ')';
  }
  function quant() { return pick(['*', '+', '?', '{2}', '{1,2}', '{0,1}', '{2,}', '{0}', '{1,3}', '{0,2}']) + (rnd(3) ? '' : '?'); }
  function term(d) { var k = rnd(16); if (k === 0) return pick(['^', '$', '\\b', '\\B']); if (k === 1 && d < 4) return pick(['(?=', '(?!', '(?<=', '(?<!']) + dis(d + 1) + ')'; return atom(d) + (rnd(3) ? '' : quant()); }
  function alt(d) { var s = '', n = rnd(d ? 3 : 4) + (d ? 0 : 1); while (n--) s += term(d); return s; }
  function dis(d) { var s = alt(d); while (rnd(5) === 0) s += '|' + alt(d); return s; }
  function regexp() {
    uni = rnd(3) === 0; sets = uni && rnd(3) === 0; names = groups = 0;
    var p = dis(0), fl = (rnd(3) ? '' : 'i') + (rnd(4) ? '' : 'm') + (rnd(4) ? '' : 's') + (sets ? 'v' : uni ? 'u' : '') + (rnd(8) ? '' : 'y'), l = [text(12), text(12), text(12), 'aab'], w = '', r;
    // Node also tries to match between the two halves of a surrogate pair in u and v mode (the standard skips that place)
    if (uni) l = l.map(function (t) { return t.replace(/[\ud800-\udfff]+/g, 'x'); });
    if (rnd(12) === 0) { var at = rnd(p.length + 1); p = p.slice(0, at) + pick(['(', ')', '[', ']', '{', '}', '*', '?', '\\', '|', '(?<', '{1']) + p.slice(at); }
    r = attempt(function () { return new RegExp(p, fl + 'dg'); });
    if (typeof r === 'string') w = r;
    else {
      l.forEach(function (t) {
        r.lastIndex = 0; var hits = 0, m;
        while ((m = r.exec(t))) { m.indices.forEach(function (x) { w += (x ? x[0] + ',' + x[1] : '-') + ' '; }); w += ';'; if (++hits >= 5) break; if (m[0] === '') r.lastIndex++; }
        w += '/';
      });
      var q = new RegExp(p, fl + 'g'), t = l.join(''); w += quote([t.replace(q, '<$&$1>'), t.split(q), t.search(q), t.match(q)]);
    }
    return ['/' + p + '/' + fl + ' ' + quote(l), w];
  }

  // ---- classes of flag v: strings, \p{RGI_Emoji} and the like, unions, -- and && ----
  var LETTERS = ['a', 'b', 'c', 'k', 's', 'K', 'S', '\u017f', '\u212a', '\u{10400}', '\u{10428}', '1', '\ufe0f', '\u20e3', '\u{1f44d}', '\u{1f3fd}', '\u{1f1e9}', '\u{1f1ea}'], fold;
  // a single letter in \q{…} misses its other case in Node, so with flag i there are none
  function word() { var n = rnd(4), s = ''; if (fold && n === 1) n = 2; while (n--) s += pick(LETTERS); return s; }
  function operand(d) {
    switch (rnd(8)) {
      case 0: case 1: case 2: return '\\q{' + Array.from({ length: 1 + rnd(4) }, word).join('|') + '}';
      case 3: return pick(['\\p{RGI_Emoji}', '\\p{Emoji_Keycap_Sequence}', '\\p{RGI_Emoji_Flag_Sequence}', '\\p{RGI_Emoji_Modifier_Sequence}', '\\p{Basic_Emoji}']);
      case 4: return pick(['\\w', '\\d', '\\p{Lu}', '\\p{L}', '\\W', '\\p{scx=Latin}']);
      case 5: return d < 2 ? '[' + (rnd(6) ? '' : '^') + operands(d + 1) + ']' : 'a';
      default: return pick(LETTERS);
    }
  }
  function operands(d) { var s = operand(d), op = pick(['', '', '--', '&&']), n = 1 + rnd(3); while (n--) s += op + operand(d); return s; }
  function strings() {
    fold = rnd(2) === 1;
    var c = '[' + (rnd(8) ? '' : '^') + operands(0) + ']', fl = fold ? 'giv' : 'gv', t = '', n = rnd(10);
    var p = pick([c, c + '+', '(?:' + c + '){2}', '(?<=' + c + ')b', '(?<=(' + c + '+))(?=.)', '^' + c + '+$', c + '*?1', '(?<!' + c + ')' + c]);
    while (n--) t += rnd(3) ? pick(LETTERS) : word();
    var r = attempt(function () { return new RegExp(p, fl); });
    return ['/' + p + '/' + fl + ' ' + quote(t), typeof r === 'string' ? r : quote([t.match(r), t.replace(r, '<$1$&>')])];
  }

  var all = { strings: strings, number: number, bigint: bigint, string: string, sort: sort, json: json, date: date, regexp: regexp };
  KINDS.forEach(function (k) { for (var i = k === 'strings' ? Math.floor(COUNT * 7 / 8) : 0; i < COUNT; i++) { var r = all[k](); print(plain(k + ' ' + r[0].replace(/[\t\n]/g, ' ')) + '\t' + plain(r[1])); } });
})();
