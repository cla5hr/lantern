'use strict';
// The debugger on the command line with programs in C.   node tests/os/look_c.test.js [-v]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), ROOT = path.join(__dirname, '../..'), good = 0, bad = 0, files = {};
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'share/c'), 'share/c/');
files['share/list.c'] = ['#include <stdio.h>', '#include <stdlib.h>', 'typedef struct Item { char name[12]; const char *kind; double price; struct Item *next; } Item;', 'static int made; long long big = 5000000000LL;', 'union Both { int i; float f; };', 'Item *item(const char *name, double price, Item *next) {',
  '    Item *n = malloc(sizeof *n);', '    int i;', '    for (i = 0; name[i] && i < 11; i++)', '        n->name[i] = name[i];', '    n->name[i] = 0;', '    n->kind = "thing"; n->price = price; n->next = next;', '    made++;', '    return n;', '}', 'double sum(Item *all) {', '    double s = 0;', '    while (all) {',
  '        double here = all->price;', '        s += here;', '        all = all->next;', '    }', '    return s;', '}', 'int main(int argc, char **argv) {', '    unsigned char flag = 200; short small = -7; unsigned u = 4000000000u;', '    int grid[2][3] = {{1, 2, 3}, {4, 5, 6}}; union Both b; b.i = 1;', '    Item *all = item("lamp", 30, item("moth", 5.5, 0));', '    printf("%g\\n", sum(all));',
  '    for (int k = 0; k < 3; k++) {', '        int twice = k * 2; static int calls; calls += twice;', '    }', '    Item copy = *all; copy.price = 1;', '    return (int)copy.next->next->price + flag;', '}', ''].join('\n');
files['share/wide.c'] = ['#include <limits.h>', 'long long less(long long x) { return x - 1; }', 'unsigned long long mix(unsigned long long h) { return h * 1099511628211ULL; }', 'int main(void) {', '    long long most = LLONG_MAX, least = LLONG_MIN, odd = -9007199254740993LL, none = 0;', '    unsigned long long all = ULLONG_MAX;', '    odd = less(odd);', '    all = mix(14695981039346656037ULL);', '    return 0;', '}', ''].join('\n');
function run(script) {
  files['share/test'] = script.map(function (s) { return s[0] + '\n' + s.slice(1).map(function (l) { return '<' + l + '\n'; }).join(''); }).join('');
  var h = host.machine({ 'apps/desktop.lx': 'tests/os/look_cmd.tlw', 'bin/look.lx': 'bin/look.tlw', 'bin/cc.lx': 'bin/cc.tlw', 'bin/cp.lx': 'bin/cp.tlw' }, { files: files });
  h.until(function () { return h.power; }, 100000);
  if (h.halted || !h.power) { bad++; console.log(h.output.slice(-40).join('\n')); }
  return h.output.filter(function (l) { return /^\| |^==/.test(l); }).map(function (l) { return l === '==' ? '==' : l.slice(2); }).join('\n').split('==\n');
}
function says(what, got, want) { var k = 0, miss = null; want.forEach(function (w) { var i = (got || '').indexOf(w, k); if (i < 0) { if (miss === null) miss = w; } else k = i + w.length; }); if (miss === null) good++; else { bad++; console.log('FAIL ' + what + ': "' + miss + '" is missing in\n' + got); } }
var o = run([['cp /sys/share/list.c /home/list.c'],
  ['look list.c', 'stop 10', 'go', 'vars', 'calls', 'over', 'over', 'stop away', 'out', 'show made', 'to 20', 'vars', 'show all->name[0]', 'show all->next->price * 2', 'call 1', 'vars', 'show big', 'stop 31 if k == 2', 'go', 'vars', 'show calls', 'over', 'over', 'over', 'show copy.kind', 'go', 'vars', 'go'],
  ['look list.c', 'into', 'over', 'over', 'over', 'into', 'end'], ['look none.c'],
  ['cp /sys/share/wide.c /home/wide.c'], ['look wide.c', 'to 7', 'vars', 'into', 'out', 'over', 'into', 'out', 'end']]);
says('stops, variables, values', o[1], ['list.c waits before', 'Stop 1: list.c line 10', 'line 10 of list.c, in item', 'i = 0', 'n = → { name: "", kind: null, price: 0, next: null }', 'price = 5.5', 'name = "moth"', '>  0  line 10', '1  line 28 of list.c, in main', '>   9', 'i = 1   (was 0)', 'item gave → { name: "moth", kind: "thing", price: 5.5, next: null }',
  'b = { i: 1, f: 1.4', 'grid = [[1, 2, 3], [4, 5, 6]]', 'u = 4000000000', 'small = -7', 'flag = 200', 'argv = → "list"', 'argc = 1', '  1\n', 'line 20 of list.c, in sum', 'here = 30', '  108', '  11\n', 'line 29 of list.c, in main', 'line 31 of list.c, in main', 'k = 2', '  2\n', '"thing"', 'It has crashed: used a null pointer', 'line 34 of list.c', 'copy = { name: "lamp"', 'ended with 101']);
says('line by line', o[2], ['line 26', '>  27', 'flag = 200', '>  28', '>  29', 'all = →', 'line 17 of list.c, in sum']); says('no such file', o[3], ['none.c', 'ended with 1']);
says('numbers of 64 bits', o[5], ['all = 18446744073709551615\n', 'none = 0\n', 'odd = -9007199254740993\n', 'least = -9223372036854775808\n', 'most = 9223372036854775807\n', 'less gave -9007199254740994\n', 'mix gave 12638153115695167455\n'.replace('12638153115695167455', String(BigInt.asUintN(64, 14695981039346656037n * 1099511628211n)))]);
if (process.argv.indexOf('-v') >= 0) o.forEach(function (p, i) { console.log('--- ' + i + '\n' + p); });
console.log('look with C: ' + good + ' of ' + (good + bad) + ' conversations as they should be');
process.exitCode = bad ? 1 : 0;
