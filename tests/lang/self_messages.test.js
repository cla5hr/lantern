'use strict';
// Every message of the compiler: tlw (bin/tlw.tlw) must say the same as toolchain/, at the same place.
// Each line is a program: what stands before the first `#` goes outside of functions, the rest into main.
var fs = require('fs'), path = require('path'), L = require('./self_lib.js');
var file = 'build/tmp-self/m' + process.pid + '.tlw', abs = path.join(L.ROOT, file), text = String.raw`
# let s = "\q";
# let s = "\xz1";
# let s = "\u{}";
# let s = "\u{12";
# let s = "abc
# let s = ${'`'}abc
# let c = 'a;
# let c = 'ab';
# let c = '';
# let x = 99999999999;
# let x = 0x;
# let x = 0xfffffffff;
# let x = 0b12;
# let x = 1.5.2;
# let x = 1e;
# let x = 12abc;
# let x = 1_000 + 0b1010_0101 + 0xFF_FF; println(x, " ", 1.5e3, " ", 2e-2);
# /* never ends
# let ä = 1;
# println("ünïcödé"); let x = ;
# println("a𝄞b"); let x: = 1;
# @
# \
# #
asm fn f() { nop
# if a == b == c { }
# let p = &&x;
# x.5;
# let a = [1, 2]; let b = a[0..=1];
# let v = Vec<i32>;
# let x = (1;
# { let a = 1;
# let x;
# let x: i32;
# for &i, x in y { }
# for i, x in 0..5 { }
# match 1 { else => return 0, else => return 1 }
# match 1 { 1 => return 0 2 => return 1 }
const A;
var a;
impl *i32 { }
impl Vec<*i32> { }
impl Foo { struct }
foo
import lib;
import "nothing/here.tlw";
fn f(a, b) {}
struct S { a i32 }
enum E { a b }
type X = ;
fn f<T() {}
struct S { a: i32 } impl S { fn f(self) {} fn f(self) {} }
struct i32 { a: i32 }
struct S { a: i32 } fn S() {}
const N = 4; const N = 5;
fn g() {} var x: [g]i32;
var y: [2.5]i32;
var y: [-1]i32;
var y: Foo;
type A = B; type B = A; var y: A;
const C = 1; var y: C;
struct V<T> { x: T } var y: V;
struct V<T> { x: T } var y: V<i32, i32>;
struct W { x: i32 } var y: W<i32>;
enum E { A = "x" }
enum E { A = 1.5 }
enum E { A, B, A }
enum E { A = 5, B, C = 2 } # println(E.A, E.B, E.C); println(E.D);
struct S { a: void }
struct S { a: i32, a: i32 }
struct S { a: S }
struct S { a: T } struct T { s: [2]S }
const X = 1.5 % 2.0;
const X = 1.5 & 1;
const X = 5 / 0;
const X = 5 % 0;
const X = Y; const Y = X; # println(X);
const X: u8 = 300; # println(X);
const X: i32 = 1.5; # println(X);
const X: str = 5; # println(X);
const X: bool = 1; # println(X);
const X: f64 = 1; # println(X);
var t = [];
var t = foo;
fn g() -> i32 { return 1; } var t = g();
var t: void;
struct P { x: i32 } var t: P = 5;
struct P { x: i32 } struct Q { x: i32 } var t: P = Q { x: 1 };
struct P { x: i32 } var t: P = P { y: 1 };
var t: [3]i32 = [1; 2];
var t: [3]i32 = 5;
var t: [2]i32 = [1, 2, 3];
var t: [4]u8 = "abcde";
var t: []i32 = 5;
const A: [2]u8 = [1, 2]; var t: []i32 = A;
var t: i32 = 1.5;
var t: *i32 = 5;
var t: i32 = true;
var t: bool = 0;
fn g(x: i32) {} var t: fn() = g;
var q: i32; var t: *u8 = &q;
var q: i32; var t: *i32 = &q; var u: *void = &q; # println(t == u);
var t: i32 = "x";
var t: i32 = null;
impl Foo { fn x() {} }
enum E { A } impl E { fn f(self) {} }
struct V<T> { x: T } impl V { fn f(self) {} }
struct V { x: i32 } impl V<T> { fn f(self) {} }
fn nothing() {} # let x = nothing();
fn nothing() {} # let x = nothing() + 1;
# let x = "abc" + 1;
# let x: i32 = "abc";
# let x: *u8 = 5;
# let x: str = null; println(x.len); let y: i32 = null;
# let a: []i32 = "abc" as []i32;
# let x = 1; x = 2;
# let x = 1; x++;
# let s = "abc"; s.len = 2;
# var s = "abc"; s.len = 2; println(s);
# let x = 1; println(*x);
# let p = null as *void; println(*p);
# let x = 1; println(x[0]);
# let s = "abc"; println(s[1.5]);
# let s = "abc"; println(s["a"]);
# let p = null as *void; println(p[0]);
# var a: [3]i32; println(a[3]);
# var a: [3]i32; println(a[-1]);
struct P { x: i32 } # var p: P; println(p.y);
struct P { x: i32 } # var p: P; let q = &p; let r = &q; println(r.x);
# let x = 5; println(x.y);
# let s = "abc"; println(s.y);
# var a: [3]i32; println(a.len, a.y);
# var a: [3]i32; a.len = 5;
# if 1.5 { }
# if "a" { }
struct P { x: i32 } # var p: P; if p { }
# while 1.5 && true { }
# if !"x" { }
# println(1 == "a");
# println("a" < "b");
# println(true < false);
# println(1.5 == true);
struct P { x: i32 } # var p: P; println(p == p);
# var a: i32; var b: u32; println(a < b);
# var a: u32; println(a < -1);
# var a: u32; println(a == -1);
# var a: u32; var b: u8; var c: i8; println(a < b); println(a < c);
# var a: i32; var b: u32; println(a / b);
# var a: i32; var b: u32; println(a % b);
# var a: i32; var b: u32; println(a >> b, a + b);
# var a: *i32; var b: *u8; println(a == b);
# println(1.5 % 2.0);
# var x = 1.5; println(x << 1);
# var x = 1.5; println(x & x);
# println(true + 1);
# println("a" * 2);
# println(null + 1);
# println(foo);
# foo = 1;
# println(foo.bar);
fn id<T>(x: T) -> T { return x; } # let f = id;
fn id<T>(x: T) -> T { return x; } # let f: fn(i32) -> i32 = id; println(f(5));
fn mk<T>() -> *T { return null; } # let f = mk();
fn mk<T>() -> *T { return null; } # let f: *i32 = mk(); println(f == null);
fn mk<T>(n: i32) { println(n); } # let f: fn(i32) = mk;
struct P { x: i32 } # println(P);
struct P { x: i32 } # P;
enum E { A } # println(E);
# println(-"a", ~1.5);
# let x = ~1.5;
# println(-true);
# let x = 5; println(&5);
# let x = 5; let y = &x; println(*y);
# let s = "abc"; println(&s.len == null);
# let x = []; 
# let n = 5; let x = [0; n];
# let x = 5 { };
# let s = "abc"; let p = s.ptr; println(p[1..]);
# let x = 5; println(x[1..2]);
# let x = true ? null : null;
# let x = true ? 1 : "a";
# var c = true; let x = c ? 1 : "a";
# var c = true; let x = c ? null : 5;
struct P { x: i32 } struct Q { x: i32 } # let x: P = Q { x: 1 };
struct P { x: i32 } # let x = P { y: 1 };
struct P { x: i32 } # let x = P { x: 1, x: 2 };
struct P { x: i32 } # let x = i32 { x: 1 };
struct P { x: i32 } # let x = Nope { x: 1 };
# let x: [2]i32 = [1, 2, 3];
# let x: [2]i32 = [1; 3];
# let x = [1.5; 100];
struct P { x: i32 } # var p: P; let x = [p; 100];
fn f(a: i32) {} # f();
fn f(a: i32) {} # f(1, 2);
fn f(a: i32) {} # f("x");
fn f(a: str) {} # f(1);
# nofun(1);
struct P { x: i32 } # P.make();
struct P { x: i32 } impl P { fn get(self) -> i32 { return self.x; } fn make() -> P { return P { x: 3 }; } } # P.get();
struct P { x: i32 } impl P { fn get(self) -> i32 { return self.x; } fn make() -> P { return P { x: 3 }; } } # let p = P.make(); p.make();
struct P { x: i32 } impl P { fn get(self) -> i32 { return self.x; } fn make() -> P { return P { x: 3 }; } } # println(P.make().get()); p.get();
struct P { x: i32 } # var p: P; p.x();
struct P { x: i32 } # var p: P; p.y();
# let x = 5; x.foo();
# let x = 5; x();
# "abc"();
struct P { f: fn(i32) -> i32 } fn dbl(x: i32) -> i32 { return x * 2; } # var p = P { f: dbl }; println(p.f(4)); p.f();
struct P { x: i32 } # var p: P; println(p);
# var a: [3]i32; println(a);
# var a: [3]u8; println(a.len); println(a[..]); println(a);
# println(min(1, "a"));
# println(min(1));
# println(abs("a"));
# println(sqrt("a"));
# println(clz(1.5));
# println(slice_of(5, 1));
# println(rotl(1));
# memcopy(1, 2, 3);
# memcopy("abc", "abc", 1.5);
# free(5);
# format();
# format(5);
# format("abc", 1);
struct P { x: i32 } # var p: P; println(hash_of(p));
# println(hash_of(1.5));
# var n = 5; sys(n);
# sys();
# sys(1, 1.5);
# sys(1, 1, 2, 3, 4, 5, 6, 7, 8, 9);
# sys(2, 1, "abc", "abc", "abc", "abc");
# var n = 5; println(sreg_read(n));
# var n = 5; sreg_write(n, 1);
# var n = 5; mem_hint(null, 0, n);
# println(stack_pointer(1));
# assert(5 > 3); assert(1.5);
# panic(foo);
# let x = 1; let x = 2;
# let x = 1; { let x = "a"; println(x); } println(x);
# let x = null;
# var x = null;
# 5 = 6;
# "a".len = 5;
fn f() {} # f = 5;
const C = 5; # C = 6;
const C = [1, 2, 3]; # C[1] = 6;
const C = [1, 2, 3]; # C = 5;
var g: i32; # g = "a";
# var s = "a"; s += "b";
struct P { x: i32 } # var p: P; p += 1;
# var x = 1; x += 1.5;
# var x = 1; x += "a";
# var x: u8 = 250; x += 10; println(x); x <<= 1; println(x);
# var x: u32 = 5; x -= 10; println(x); x /= -1;
# for i in 1.5..2 { }
# for i in 0.."a" { }
# for i in 0..5 { let p = &i; }
# for i in 0..5 { i = 3; }
# defer { defer { } }
# defer { return; }
# defer { break; }
# for i in 0..2 { defer { break; } }
# for i in 0..2 { defer { for j in 0..2 { break; } } }
# break;
# continue;
# loop { break out; }
# out: loop { loop { break out; } }
# for x in 5 { }
struct P { x: i32 } # var p: P; for x in p { }
# var v: Vec<i32>; for x in v { }
# match "a" { 5 => {} else => {} }
# match "a" { "a".."b" => {} else => {} }
const K = "k"; # match "k" { K => println(1), else => {} }
# match 1.5 { 1 => {} }
# match "a".ptr { 1 => {} }
# var n = 1; match 1 { n => {} }
# match 1 { 1.5 => {} }
# match 1 { 5..5 => {} }
# match 1 { 5..=4 => {} }
# match 1 { 1 => {} 2, 1 => {} }
# match 1 { 1 => {} 0..5 => {} }
# match true { true => println(1), false => println(2) }
fn f() { return 5; }
fn f() -> i32 { return; }
fn f() -> i32 { }
fn f(c: bool) -> i32 { if c { return 1; } }
fn f(c: bool) -> i32 { while true { } }
fn f(c: bool) -> i32 { loop { } }
fn f(c: bool) -> i32 { loop { break; } }
fn f() -> i32 { return "a"; }
fn f(a: i32, a: i32) {}
fn f(a: void) {}
fn f(a: Nope) {}
fn f() -> Nope {}
asm fn f() { call &nothere }
# let x = print;
# let main = 5; main();
# let r = "x" == null;
# let e = embed("nothing");
const E = embed("nothing");
# println(sizeof(Nope));
# println(sizeof(i32), sizeof([3]u8), sizeof(*u8), sizeof(str));
# let a = new Nope { };
# let a = new [1.5]i32;
# let a = new i32; *a = 5; println(*a);
# let f: fn(i32) = main;
# let x = 1 as str;
# let x = 1.5 as *u8;
# let x = "a" as i32;
# let x = true as f64;
# let x = main as i32; println(x != 0);
fn a<T>(x: T, y: T) -> T { return y; } # println(a(1, 2.5));
fn a<T>(x: T, y: T) -> T { return y; } # println(a(1, "x"));
fn a<T>(x: T) -> T { return x + 1; } # println(a("x"));
fn a<T>(x: T) -> T { return x + 1; } # println(a::<i32, i32>(5));
fn a<T>(x: T) -> T { return x + 1; } # println(a::<f64>(5));
fn a<T, U>(x: T) -> U { return x as U; } # println(a::<f64>(5));
fn a<T, U>(x: T) -> U { return x as U; } # let v: i32 = a(5.5); println(v);
fn _p() {} # _p(); _q();
import "lib/cli.tlw"; # _name = "x";
# x: for i in 0..3 { continue y; }
# x: println(1);
# var s: StrBuf; format(&s, 1, "a", 'c', 1.5, true, null); println(s.str());
# println(hex(255), ch(65), hex("a"));
# println(hex(1, 2));
# println(1 ? 2 : 3);
# println(1.5 ? 2 : 3);
# return 5; println(foo);
# if false { foo(); }
# let x = 3; let y = x as u8 as i8 as u16 as i16; println(y, 300 as u8, -1 as u16, 200 as i8, 1e10 as i32, -5.5 as u32, 3000000000.0 as u32);
# println(1/0);
# println(1.0/0.0, " ", -1.0/0.0, " ", 0.0/0.0, " ", -(0.0));
# println(0x7fffffff + 1, " ", -2147483648, " ", 1 << 31, " ", 1 << 33, " ", 5 >> 1, " ", -5 >> 1, " ", -5 / 2, " ", -5 % 3);
# println(4294967295, " ", 4294967295 + 1, " ", 2147483648);
# println(min(1.5, 2), " ", max(1, 2), " ", min(true, 2));
# let x: f32 = 0.1; println(x, " ", x * 2.0);
# println(!5, " ", !0, " ", !null);
# println(-true);
# var x: i32 = 4294967295; println(x); let y: u8 = -1; println(y); let z: i8 = 200; println(z);
`.split('\n').filter(Boolean);
var same = 0, wrong = 0, kinds = new Set(), from = 0, to = text.length;
if (process.argv[2]) { from = +process.argv[2]; to = from + 1; }
for (var i = from; i < to; i++) {
  var k = text[i].indexOf('# '), src = 'import "lib/std.tlw";\n' + (k < 0 ? text[i] + '\nfn main(args: []str) -> i32 { return 0; }\n' : text[i].slice(0, k) + '\nfn main(args: []str) -> i32 {\n    ' + text[i].slice(k + 2) + '\n    return 0;\n}\n');
  fs.writeFileSync(abs, src);
  var t = L.theirs(file), m = L.mine(file, ['--plain'], L.SMALL), o = (m.text + m.out).replace(/\n$/, ''), d;
  if (t.data) { d = m.data ? L.differ(m.data, t.data, file) : 'a program | ' + o; kinds.add('(a program)'); } else if (!/error: /.test(t.text)) { d = /error: /.test(o) ? '' : 'the other one broke down, ours: ' + o; } // it knows no answer
  else { d = m.data ? t.text + ' | a program' : o === t.text ? '' : t.text + '\n  ours: ' + o; kinds.add(t.text.split('\n')[0].replace(/^.*?error: /, '')); }
  if (d) { wrong++; console.log('DIFFERENT, case ' + i + ': ' + text[i] + '\n  ' + d); } else same++;
}
fs.unlinkSync(abs);
console.log('messages of tlw: ' + same + ' of ' + (to - from) + ' programs as with the other compiler, ' + kinds.size + ' different answers'); process.exitCode = wrong ? 1 : 0;
