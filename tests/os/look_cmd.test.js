'use strict';
// The debugger on the command line (bin/look.tlw), with what somebody types.   node tests/os/look_cmd.test.js [-v] [--show]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), ROOT = path.join(__dirname, '../..'), good = 0, bad = 0, show = process.argv.indexOf('--show') >= 0;
var files = {};
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) { if (e.name !== 'font') walk(path.join(d, e.name), pre + e.name + '/'); } else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'lib'), 'share/tallow/lib/');
var text = {
  'sum.tlw': ['import "lib/std.tlw";', 'struct Item { name: str, price: i32, next: *Item }', 'var _paid: i32;', 'fn total(items: []Item) -> i32 {', '    var sum = 0;', '    for &it in items {', '        sum += it.price;', '    }',
    '    return sum;', '}', 'fn pay(n: i32) {', '    _paid += n;', '}', 'fn main(args: []str) -> i32 {', '    let items: [3]Item = [Item { name: "lamp", price: 30 }, Item { name: "moth", price: 5 }, Item { name: "jar", price: 7 }];',
    '    let t = total(items);', '    pay(t);', '    println("paid ", _paid);', '    let last = items[2].next;', '    if args.len > 0 { println(last.name); }', '    return 3;', '}'].join('\n'),
  'deep.tlw': ['import "lib/std.tlw";', 'fn most<T>(a: T, b: T) -> T {', '    return a > b ? a : b;', '}', 'fn down(n: i32) -> i32 {', '    let twice = n * 2;', '    return down(n + 1) + twice;', '}', 'fn main(args: []str) -> i32 {', '    println(most(3, 4));', '    return down(1);', '}'].join('\n')
};
files['share/sum.tlw'] = text['sum.tlw']; files['share/deep.tlw'] = text['deep.tlw'];
function run(script) {
  files['share/test'] = script.map(function (s) { return s[0] + '\n' + s.slice(1).map(function (l) { return '<' + l + '\n'; }).join(''); }).join('');
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/look_cmd.tlw', 'bin/look.lx': 'bin/look.tlw', 'bin/tlw.lx': 'bin/tlw.tlw', 'bin/cp.lx': 'bin/cp.tlw' }, { files: files });
  h.until(function () { return h.power; }, 100000);
  if (h.halted || !h.power) { bad++; console.log(h.output.slice(-40).join('\n')); }
  var out = h.output.filter(function (l) { return /^\| |^==/.test(l); }).map(function (l) { return l === '==' ? '==' : l.slice(2); }).join('\n').split('==\n');
  if (show) console.log(out.join('\n----\n'));
  return out;
}
function says(what, got, want) { var k = 0, miss = null; want.forEach(function (w) { var i = got.indexOf(w, k); if (i < 0) { if (miss === null) miss = w; } else k = i + w.length; }); if (miss === null) good++; else { bad++; console.log('FAIL ' + what + ': "' + miss + '" is missing in\n' + got); } }
var o = run([
  ['cp /sys/share/sum.tlw /home/sum.tlw'],
  ['look sum.tlw', 'stop 7', 'stop', 'go', 'vars', 'show it.price * 2', 'over', 'go', 'calls', 'call 1', 'vars', 'stop away', 'out', 'over', 'into', 'into', 'out', 'go'],
  ['look sum.tlw', 'stop 7 if it.price < 10', 'go', 'show it', 'to 18', 'to 18', 'show _paid', '', 'end'],
  ['look sum.tlw x', 'stop total', 'go', 'code', 'regs', 'memory items', 'one', 'one', 'stop away 1', 'go', 'vars', 'show last.name', 'calls', 'go'],
  ['look sum.tlw', 'nonsense', 'stop nowhere', 'stop 99', 'show 1 +', 'show 5 / 0', 'show 7 / 2', 'show "a" == "b"', 'list 3', 'help'],
  ['look none.tlw'], ['look /sys/bin/cp.lx'], ['look 1'],
  ['look sum.tlw', 'stop 20 if last != null && last.price > 1', 'stop 21 if last == null || last.price > 1 && last.next != null', 'go', 'show (last != null && last.price > 1) || t == 42', 'show last != null && last.price > 1', 'end']
]);
var p = run([['cp /sys/share/deep.tlw /home/deep.tlw'], ['look deep.tlw', 'stop most', 'go', 'stop away', 'go', 'vars', 'call 1', 'vars', 'end']
]);
says('stops and variables', o[1], ['sum.tlw waits before its first line', 'Stop 1: sum.tlw line 7', '1  sum.tlw line 7', 'line 7 of sum.tlw, in total', 'o>   7          sum += it.price;', 'sum = 0', 'items = [{ name: "lamp", price: 30, next: null }', '60', '>   6 ', 'sum = 30   (was 0)', 'line 7 of', '>  0  line 7 of sum.tlw, in total', '1  line 16 of sum.tlw, in main',
  'items = [{ name: "lamp"', 'All stops are gone', 'total gave 42', '16', '17', 't = 42', 'line 12 of sum.tlw, in pay', '13', 'line 17', 'paid 42', 'It has ended, with 3', 'ended with 3']);
says('a condition', o[2], ['Stop 1: sum.tlw line 7 if it.price < 10', 'line 7 of sum.tlw, in total', '"moth"', 'line 18', '  42', 'It has ended', 'ended with 3']);
says('machine code and a crash', o[3], ['line 5 of sum.tlw, in total', ' > ', 'a0', 'ra', 'pc', '1e 00 00 00', 'crashed: used a null pointer', 'last = null', 'the pointer is null', 'line 20 of sum.tlw, in main', 'That was its end.']);
says('mistakes', o[4], ['I don\'t know "nonsense"', 'Where?', 'Nothing happens on that line', 'something is missing at the end', 'division by zero', '3', 'false', '>   3  var _paid', 'Ctrl+C']);
says('no such file', o[5], ['none.tlw', 'ended with 1']); says('not into the system', o[6], ['permitted', 'ended with 1']); says('nor by its number', o[7], ['ended with 1']);
says('what is behind && and || only counts when it must', o[8], ['Stop 2', 'line 21 of sum.tlw', 'true', 'false']); says('no null pointer on the way', o[8].indexOf('null pointer') < 0 ? 'fine' : o[8], ['fine']);
says('a function with types, the stack is full', p[1], ['Stop 1: deep.tlw line 3', 'line 3 of deep.tlw, in most', 'crashed', 'line 5 of deep.tlw, in down', 'line 7 of deep.tlw, in down', 'twice = ', 'n = ']); says('nothing that is not true yet', / (n|twice) = 0\n/.test(p[1]) ? p[1] : 'fine', ['fine']);
console.log('look on the command line: ' + good + ' of ' + (good + bad) + ' conversations as they should be');
process.exitCode = bad ? 1 : 0;
