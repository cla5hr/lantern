'use strict';
// Damaged scripts: statements of the language snippets with tokens dropped, doubled, swapped or taken from elsewhere.
// Both engines only parse them; they must agree on which ones are JavaScript, and with what kind of error they are refused.
var fs = require('fs'), path = require('path'), vm = require('vm');
var TOKEN = /\/\/[^\n]*|\/\*[^]*?\*\/|`(?:\\[^]|[^\\`])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\d[\w.]*|#?[A-Za-z_$][\w$]*|=>|\.\.\.|\?\?=?|\?\.|\*\*=?|&&=?|\|\|=?|[=!]==?|>>>?=?|<<=?|[-+*\/%&|^<>]=?|\+\+|--|\s+|[^]/g;
var EXTRA = ['(', ')', '{', '}', '[', ']', ';', ',', '=', '=>', '...', 'let', 'const', 'var', 'function', 'function*', 'async', 'await', 'yield', 'class', 'static', 'get', 'set', 'new', 'super', 'this', 'of', 'in', ':', '?', '?.', '??', '**', '#x', '\n', 'return', 'if', 'else', 'for', 'while', 'do', 'try', 'catch', 'finally', 'switch', 'case', 'default', 'break', 'continue', 'throw', 'delete', 'typeof', 'void', 'a', '1', '"s"', '`t`', '/r/', '1n', '"use strict";', 'extends', 'label:', 'arguments', 'eval', '++', '-', '!', '&&=', 'instanceof', 'with', 'enum', 'null', 'debugger'];
exports.make = function (seed, count) {
  var x = seed * 7919 + 13, lines = [], all = [], out = [];
  function rnd(n) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return (x >>> 8) % n; }
  fs.readdirSync(path.join(__dirname, 'lang')).sort().forEach(function (f) { if (/\.js$/.test(f)) fs.readFileSync(path.join(__dirname, 'lang', f), 'utf8').split('\n').forEach(function (l) { if (l.length > 8 && l.length < 260 && l.slice(0, 2) !== '//') { var t = l.match(TOKEN); lines.push(t); all = all.concat(t.slice(0, 12)); } }); });
  while (out.length < count) {
    var t = lines[rnd(lines.length)].slice();
    for (var k = 1 + rnd(3); k > 0; k--) {
      var i = rnd(t.length), j = rnd(t.length), y;
      switch (rnd(6)) {
        case 0: t.splice(i, 1); break;
        case 1: t.splice(i, 0, t[i]); break;
        case 2: y = t[i]; t[i] = t[j]; t[j] = y; break;
        case 3: t.splice(i, 0, all[rnd(all.length)]); break;
        case 4: t[i] = ' ' + EXTRA[rnd(EXTRA.length)] + ' '; break;
        case 5: t.splice(i, 0, ' ' + EXTRA[rnd(EXTRA.length)] + ' '); break;
      }
      if (t.length === 0) t = ['a'];
    }
    out.push(t.join(''));
  }
  return out;
};
// Scripts on which the two disagree whether they are JavaScript. Assigning to a call in strict code is an error in the
// language and in Flit, but not in Node
exports.differ = function (list, said) {
  return list.map(function (s, i) { return { src: s, node: exports.node(s), flit: said[i] === undefined ? 'no answer' : said[i] }; }).filter(function (d) {
    return (d.node === 'fine') !== (d.flit === 'fine') && !(d.node === 'fine' && /use strict|class/.test(d.src) && /^SyntaxError: Invalid left-hand side/.test(d.flit));
  });
};
exports.node = function (src) { try { new vm.Script(src); return 'fine'; } catch (e) { return e.name + ': ' + e.message; } };
