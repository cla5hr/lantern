'use strict';
// Compares the two compilers on programs nobody wrote: the random ones of fuzz.js and values.test.js, and real ones
// with small mistakes put in (whole messages must agree). Usage: node tests/lang/self_fuzz.js random|broken [count] [seed]
var fs = require('fs'), path = require('path'), L = require('./self_lib.js');
var mode = process.argv[2] || 'broken', N = +process.argv[3] || 40, seed = +process.argv[4] || 1, s;
function rnd(n) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var x = s ^ s >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 13; return (x >>> 0) % n; }
function pick(a) { return a[rnd(a.length)]; }
var file = 'build/tmp-self/f' + process.pid + '.tlw', abs = path.join(L.ROOT, file), same = 0, wrong = 0, crashed = 0, messages = new Set();

function compare(n, text, more, opts) {
  fs.writeFileSync(abs, text);
  var t = L.theirs(file, opts), m = L.mine(file, ['--plain'].concat(more || []), text.length < 20000 && !/lib\/ui/.test(text) ? L.SMALL : {}), d = '';
  if (!t.data && !/^\S+\.tlw:\d+(:\d+)?: error: |^error: |: immediate out of range in |^link: /.test(t.text)) { // the other compiler broke down: ours must still end properly
    crashed++; if (m.error) d = 'theirs broke down (' + t.text + '), ours too: ' + m.text; else if (process.env.V) console.log('theirs broke down: ' + t.text + '\n' + m.out);
  } else if (t.data && m.data) d = L.differ(m.data, t.data, file, opts);
  else if (/ is larger than any memory/.test(m.text + m.out)) crashed++; // the other one makes a program that can't work
  else { var o = (m.text + m.out).replace(/\n$/, ''); if (t.data || m.data || o !== t.text) d = '\n  theirs ' + (t.text || 'a program') + '\n  ours   ' + (m.data ? 'a program' : o); else messages.add(t.text.split('\n')[0].replace(/^.*?error: /, '').replace(/'[^']*'|\d+/g, '_')); }
  if (!d) { same++; return; }
  wrong++; console.log('DIFFERENT, program ' + n + ': ' + d);
  fs.writeFileSync(path.join(L.TMP, 'diff-' + mode + '-' + n + '.tlw'), text);
}

if (mode === 'random') {
  var makers = ['fuzz.js', 'values.test.js'].map(function (f) { var src = fs.readFileSync(path.join(__dirname, f), 'utf8'); return new Function('var s;\n' + src.slice(src.indexOf('function rnd('), src.indexOf('var good = 0;')) + '\nreturn function (n) { s = n; return gen().t; };')(); });
  for (var i = 0; i < N; i++) { var t = makers[i % 2](Math.imul(seed + i, 2654435761) >>> 0), plain = i % 5 === 4, look = i % 3 === 1; compare(seed + i, t, (plain ? ['--noinline'] : []).concat(look ? ['--look'] : []), Object.assign(plain ? { noinline: true } : {}, look ? { look: true } : {})); }
} else {
  var bases = [], words = ['{', '}', '(', ')', '[', ']', ';', ',', ':', '.', '..', '..=', '=', '==', '+', '-', '*', '/', '%', '&', '&&', '|', '!', '~', '<', '>', '<<', '->', '=>', '::', '?', '+=', '0', '1', '-1', '300', '3.5', '0x80000000', '4294967295', '"text"', "'a'",
    'null', 'true', 'let', 'var', 'const', 'if', 'else', 'while', 'for', 'in', 'loop', 'match', 'return', 'break', 'continue', 'defer', 'fn', 'struct', 'enum', 'impl', 'type', 'new', 'as', 'sizeof', 'embed', 'i32', 'u32', 'u8', 'f64', 'f32', 'bool', 'str', 'void', 'self', 'args', 'main', 'min', 'abs', 'print', 'Vec', 'StrBuf', 'len', 'ptr'];
  ['tests/lang/ok', 'bin', 'share/tallow/examples'].forEach(function (d) { if (fs.existsSync(path.join(L.ROOT, d))) fs.readdirSync(path.join(L.ROOT, d)).forEach(function (f) { if (/\.tlw$/.test(f) && f !== 'tlw.tlw' && f !== 'flit.tlw') bases.push(d + '/' + f); }); });
  for (i = 0; i < N; i++) {
    s = Math.imul(seed + i, 2654435761) >>> 0;
    var toks = fs.readFileSync(path.join(L.ROOT, pick(bases)), 'utf8').match(/\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|`[^`]*`|'(?:\\.|[^'\\])+'|[A-Za-z_]\w*|\d[\w.]*|\s+|<<=|>>=|\.\.=|::|->|=>|==|!=|<=|>=|&&|\|\||<<|>>|\.\.|\+\+|--|[-+*\/%&|^]=|./g);
    var solid = []; toks.forEach(function (x, k) { if (!/^\s|^\/\//.test(x)) solid.push(k); });
    for (var k = 1 + rnd(2); k > 0; k--) {
      var a = pick(solid), b = pick(solid);
      switch (rnd(8)) {
        case 0: toks[a] = ''; break;
        case 1: toks[a] += ' ' + toks[a]; break;
        case 2: toks[a] = pick(words); break;
        case 3: toks[a] += ' ' + pick(words) + ' '; break;
        case 4: var same_ = solid.filter(function (q) { return /^[a-zA-Z_]/.test(toks[q]); }); a = pick(same_); toks[a] = toks[pick(same_)]; break;
        case 5: var x = toks[a]; toks[a] = toks[b]; toks[b] = x; break;
        case 6: var near = solid[Math.min(solid.indexOf(a) + 1, solid.length - 1)]; x = toks[a]; toks[a] = toks[near]; toks[near] = x; break;
        case 7: var nums = solid.filter(function (q) { return /^\d/.test(toks[q]); }); if (nums.length) toks[pick(nums)] = pick(words.slice(32, 41)); break;
      }
    }
    compare(seed + i, toks.join(''));
  }
}
fs.unlinkSync(abs);
console.log(mode + ': ' + same + ' the same, ' + wrong + ' different' + (crashed ? ', ' + crashed + ' where the other compiler broke down' : '') + (messages.size ? ', ' + messages.size + ' kinds of messages' : ''));
process.exitCode = wrong ? 1 : 0;
