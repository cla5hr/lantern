'use strict';
// Scripts that are not JavaScript (lang/wrong.txt): the engine must refuse them before running anything, with
// Node's message. One script per line, except for those in TWO.
var fs = require('fs'), path = require('path'), vm = require('vm');
// These need their line break: the line after them is their second line
var TWO = ['a', '(a)', 'async a', 'throw', 'function* f() { yield'];
exports.list = function () {
  var l = fs.readFileSync(path.join(__dirname, 'lang/wrong.txt'), 'utf8').replace(/\r/g, '').split('\n').filter(Boolean), out = [];
  for (var i = 0; i < l.length; i++) { if (TWO.indexOf(l[i]) >= 0 && i + 1 < l.length) { out.push(l[i] + '\n' + l[i + 1]); i++; } else out.push(l[i]); }
  return out;
};
exports.node = function (src) { try { new vm.Script(src); return 'fine'; } catch (e) { return e.name + ': ' + e.message; } };
// One snippet that compiles each of them and prints what the engine says; scripts that are correct must not run
exports.parts = function (list) {
  return [{ name: 'w', src: 'var list = ' + JSON.stringify(list) + ';\nfor (var s of list) { try { parse(s); print("fine"); } catch (e) { print(e.name + ": " + e.message); } }\n' }];
};
