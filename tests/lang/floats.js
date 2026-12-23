'use strict';
// Compares f64_to_str / str_to_f64 in lib/num.tlw with the host's own conversions.
var C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js'), N = +process.argv[2] || 20000;
var src = 'import "lib/std.tlw";\nvar buf: [80000]u8;\nfn main(args: []str) -> i32 { var sb: StrBuf; loop { var n = 0; while n < 80000 { let k = sys_read(0, buf[n..]); if k <= 0 { break; } n += k; } if n == 0 { break; }\n for var i = 0; i + 8 <= n; i += 8 { let v = f64_make(*((&buf[i]) as *u32), *((&buf[i + 4]) as *u32)); sb.clear(); fmt_f64(&sb, v); var u = 0; let s = sb.str(); let w = v < 0 ? -str_to_f64(s[1..], &u) : str_to_f64(s, &u); format(&sb, " ", w == v ? 1 : 0, "\\n"); sys_write(1, sb.str()); } } return 0; }';
var src2 = 'import "lib/std.tlw";\nfn main(args: []str) -> i32 { var e = 0; let t = file_read(args[0], &e); var i = 0; while i < t.len { let j = str_find_char(t, 10, i); var u = 0; let v = str_to_f64(t[i..j], &u); println(f64_lo(v), " ", f64_hi(v), " ", u); i = j + 1; } return 0; }';
var vals = [], dv = new DataView(new ArrayBuffer(8)), seed = 12345, i;
function r32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
[5e-324, 2.2250738585072014e-308, 2.225073858507201e-308, 1.7976931348623157e308, 1e21, 1e20, 999999999999999900000, 1e-6, 1e-7, 0.000001234, 123456.789, 4294967296, 4294967295, 9007199254740993, 1 / 3, 2 / 3, 1e23, 9.5, 100, 1e100].forEach(function (x) { vals.push(x); });
for (i = 1; i < 1074; i += 7) vals.push(Math.pow(2, -i), Math.pow(2, i % 1023));
while (vals.length < N) { var k = vals.length % 4; if (k === 0) { dv.setUint32(0, r32()); dv.setUint32(4, r32()); var x = dv.getFloat64(0); if (isFinite(x) && x !== 0) vals.push(x); } else if (k === 1) vals.push(r32() / 1000); else if (k === 2) vals.push(+(r32() / 4294967296).toFixed(r32() % 12) || 1); else vals.push(r32() * r32()); vals[vals.length - 1] = vals[vals.length - 1] || 1; }
var inp = Buffer.from(new Float64Array(vals).buffer), bad = 0;
var a = U.run(C.compile('x.tlw', { extra: { 'x.tlw': src } }), { stdin: inp }); if (a.error) { console.log(a.error, a.trace); process.exit(1); }
a.out.trim().split('\n').forEach(function (l, i) { if (l !== String(vals[i]) + ' 1') { if (bad++ < 5) console.log('print ' + vals[i] + ' gave ' + l); } });
if (a.out.trim().split('\n').length !== vals.length) { bad++; console.log('wrong count'); }
// harder inputs for reading: long digit strings and exact halfway points
var strs = [], n2 = Math.min(6000, N);
['0', '0.0', '1e400', '1e-400', '4.9e-324', '2.4703282292062327e-324', '2.4703282292062328e-324', '9007199254740993', '9007199254740992.99999999999999999999', '1.7976931348623158e308', '1.7976931348623159e308', '.5', '5.', '1e5x', '00012', '1e+', '123456789012345678901234567890'].forEach(function (s) { strs.push(s); });
while (strs.length < n2) { var d = ''; for (i = 1 + r32() % 40; i > 0; i--) d += r32() % 10; if (r32() % 2) d = d.slice(0, r32() % d.length) + '.' + d.slice(1); if (/^\.?$/.test(d)) d += '1'; if (r32() % 2) d += 'e' + (r32() % 660 - 340); strs.push(d);
  if (strs.length % 9 === 0) { var v = vals[r32() % vals.length], b = BigInt(Math.floor(Math.abs(v) % 1e15) + 2 ** 53) * 2n + 1n; strs.push((b * 2n).toString()); } }
var os = require('os'), path = require('path'), tmp = path.join(os.tmpdir(), 'tallow-floats-' + process.pid + '.txt'); require('fs').writeFileSync(tmp, strs.join('\n') + '\n');
var b2 = U.run(C.compile('x.tlw', { extra: { 'x.tlw': src2 } }), { args: ['/' + path.basename(tmp)], root: os.tmpdir() }); require('fs').unlinkSync(tmp); if (b2.error) { console.log(b2.error, b2.trace); process.exit(1); }
b2.out.trim().split('\n').forEach(function (l, i) { var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(strs[i])[0], p = l.split(' '); dv.setFloat64(0, Number(m)); if (+p[0] !== dv.getUint32(4) || +p[1] !== dv.getUint32(0) || +p[2] !== m.length) { if (bad++ < 10) console.log('read ' + strs[i] + ' wanted ' + Number(m) + ' got ' + l); } });
console.log('float conversion: ' + vals.length + ' numbers printed and ' + strs.length + ' read, ' + bad + ' wrong'); process.exit(bad ? 1 : 0);
