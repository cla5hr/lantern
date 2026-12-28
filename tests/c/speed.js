'use strict';
// A long C program, made up, to measure how fast cc is: node tests/c/speed.js [functions]
// text(n): the program; result(n): what it prints.
function text(n) {
  var s = '#include <stdio.h>\n#include <string.h>\n#include <stdlib.h>\n#define MIX(a, b) ((a) * 31 + (b))\nstruct item { int a, b; short c; unsigned char d; struct item *next; };\nstatic unsigned total;\n', i;
  for (i = 0; i < n; i++) s += 'static int step' + i + '(struct item *p, int n)\n{\n    int i, sum = ' + i + ';\n    char room[16];\n    for (i = 0; i < n; i++) {\n        struct item *q = p + i % 3;\n        if (q->a > q->b && (q->c & ' + (1 << i % 8) + ')) sum += q->a - q->b;\n        else if (q->d != ' + i % 200 + ') sum = MIX(sum, q->d);\n        switch (sum & 3) {\n        case 0: q->a++; break;\n        case 1: q->b += i;  /* on */\n        case 2: q->c ^= sum; break;\n        default: q->d = (unsigned char)(sum >> 3);\n        }\n    }\n    memset(room, i, sizeof room);\n    total = MIX(total, (unsigned)sum + room[3]);\n    return sum;\n}\n';
  s += 'int main(void)\n{\n    struct item x[3] = { { 1, 2, 3, 4, 0 }, { 5, 6, 7, 8 }, { .a = 9, .d = 10 } };\n';
  for (i = 0; i < n; i++) s += '    step' + i + '(x, ' + (5 + i % 7) + ');\n';
  return s + '    printf("%u\\n", total);\n    return 0;\n}\n';
}
function result(n) {
  var x = [{ a: 1, b: 2, c: 3, d: 4 }, { a: 5, b: 6, c: 7, d: 8 }, { a: 9, b: 0, c: 0, d: 10 }], total = 0;
  for (var k = 0; k < n; k++) {
    var sum = k, m = 5 + k % 7;
    for (var i = 0; i < m; i++) {
      var q = x[i % 3];
      if (q.a > q.b && (q.c & (1 << k % 8))) sum = sum + q.a - q.b | 0; else if (q.d !== k % 200) sum = Math.imul(sum, 31) + q.d | 0;
      switch (sum & 3) { case 0: q.a = q.a + 1 | 0; break; case 1: q.b = q.b + i | 0; case 2: q.c = (q.c ^ sum) << 16 >> 16; break; default: q.d = sum >> 3 & 255; }
    }
    total = Math.imul(total, 31) + (sum + m | 0) >>> 0;
  }
  return String(total);
}
module.exports = { text: text, result: result };
if (require.main === module) {
  var fs = require('fs'), os = require('os'), path = require('path'), cc = require('../../tools/cc.js'), n = +process.argv[2] || 2000, f = path.join(os.tmpdir(), 'lantern-speed.c'), t = text(n);
  fs.writeFileSync(f, t); for (var i = 0; i < 3; i++) { var b = cc.build([cc.here(f)]); console.log(t.split('\n').length + ' lines, ' + (t.length / 1024 | 0) + ' KB: ' + b.ms.toFixed(0) + ' ms, ' + b.bytes + ' bytes'); }
  var r = cc.run(b.img, {}); console.log(r.out.trim() === result(n) ? 'and it runs right' : 'WRONG: ' + r.out + ' instead of ' + result(n)); fs.unlinkSync(f);
}
