# Tallow — the systems language of the Lantern computer

Files end in `.tlw`. A program is one root file plus everything it imports, compiled as
a whole. Functions that are never reached are left out of the binary.
Compile: `node tools/tlw.js build apps/foo.tlw -o build/foo.lx`.
Compile and run without the OS: `node tools/tlw.js run apps/foo.tlw args…` (see os.md).
On the machine itself: `tlw run foo.tlw args…`, also `build`, `check`, `asm`, `new` (bin/tlw.tlw and tlw/: the
same compiler written in Tallow, which makes the same files byte for byte).

## A taste

```
import "lib/std.tlw";

struct Item { name: str, price: i32, next: *Item }

enum Mode { Quiet, Loud = 5, Silly }

impl Item {
    fn label(self, sb: *StrBuf) {            // self is always a pointer: *Item
        sb.add(self.name);
        format(sb, " costs ", self.price, "\n");
    }
}

fn largest<T>(xs: []T, less: fn(*T, *T) -> bool) -> *T {
    var best: *T = null;
    for &x in xs { if best == null || less(best, x) { best = x; } }
    return best;
}

fn cheaper(a: *Item, b: *Item) -> bool { return a.price < b.price; }

fn main(args: []str) -> i32 {
    var items: Vec<Item>;                    // zeroed; an empty Vec is all zeros
    defer items.free();
    items.push(Item { name: "lamp", price: 30 });
    items.push(Item { name: "moth", price: 2 });
    let top = largest(items.items(), cheaper);
    println("best: ", top.name, " of ", items.len);
    return 0;
}
```

## Types

| Type | Notes |
|---|---|
| `i8 u8 i16 u16 i32 u32` | wrap on overflow. `int` = `i32` |
| `bool` | `true`, `false` |
| `f64`, `f32` | arithmetic is always done in f64; `f32` only matters in memory |
| `*T` | pointer, may be `null`; dereferencing null traps. `*void` converts to and from any pointer |
| `[]T` | slice: pointer + length, passed by value. `s.len` (i32), `s.ptr` (`*T`). Zero value is empty |
| `str` | the same type as `[]u8`; UTF-8 text |
| `[N]T` | array, a value (copied on assignment). N is a constant expression |
| `struct`, `enum` | enum values are `i32` constants written `Mode.Loud`; the type is freely interchangeable with integers |
| `fn(A, B) -> R` | function pointer |
| `Name<A, B>` | generic struct instance |

Everything declared without an initialiser is zeroed.

**Conversions.** Between integer types: implicit everywhere, narrowing truncates.
Integer → `f64`: implicit. `f64` → integer, pointer ↔ integer, pointer ↔ other pointer:
explicit `x as T` (float → int truncates and saturates, NaN → 0). Integers and pointers may
be used as conditions (non-zero = true). `bool as i32` works; other bool conversions don't
exist. Arrays convert to slices implicitly (`arr` or `arr[..]`).

Arithmetic on types smaller than 32 bits happens in `i32`. An operation mixing `i32` and
`u32` where the sign matters (`< <= > >= / %`) is a compile error unless one side is a
literal: cast one side. `>>` goes by its left side: it copies the sign of an `i32`, a `u32` gets zeros.

## Top level

```
import "lib/std.tlw";              // path from the project root, or relative to this file
const LIMIT = 40 * 2;              // int, float, bool or string constant
const PRIMES: [4]i32 = [2, 3, 5, 7];        // constant table (read only by convention)
const KEYS: []str = ["if", "else"];         // constant slice
const LOGO = embed("art/logo.bin");         // file contents as []u8
var counter: i32 = 1;              // global variable, constant initialiser
struct Pair<A, B> { a: A, b: B }
enum Color { Red, Green }
type Handler = fn(*Event) -> bool;
fn f(x: i32) -> i32 { ... }
impl Pair<A, B> { fn first(self) -> A { return self.a; } }
asm fn cpu_sleep() { wfi  ret }    // see "Low level"
```

All names share one global namespace across files, so prefix library-internal names
sensibly. A name that starts with `_` is private to its file (two files can both have
`_helper`). Order of declaration doesn't matter.

A function without `self` inside `impl T` is called as `T.name(...)` (non-generic T only).

## Statements

```
let x = 5;  let y: u8 = 7;         // cannot be assigned again
var n: i32;  var p = &thing;
n = 3; n += 2; n++; n--;           // also -= *= /= %= &= |= ^= <<= >>=
if a < b { } else if c { } else { }          // braces required, parentheses optional
while cond { }        loop { }
for i in 0..n { }                  // n excluded; i is i32 and read-only
for i in 0..=9 { }
for x in slice { }                 // x is a copy of the element
for &p in slice { }                // p points at the element
for i, x in slice { }              // index too; also `for i, &p in slice`
for var i = 10; i > 0; i -= 2 { }  // C style
outer: while a { while b { break outer; } }  // also `continue label`
return expr;
defer f(x);                        // runs when the enclosing block is left; arguments
                                   // are evaluated then, not now
match x {
    1, 2 => foo(),
    'a'..='z', '_' => { ... }
    Mode.Loud => return 3,
    else => {}
}
```

`match` works on integers, enums, bools and `str` (compared by content). Arms don't fall
through; no match and no `else` does nothing. Dense integer matches compile to a jump
table. An arm is a block or one statement followed by a comma (optional before `}`).

A block `{ ... }` is also a statement with its own scope. Shadowing is allowed.

## Expressions

Precedence, loosest first: `c ? a : b` · `||` · `&&` · `== != < <= > >=` · `|` · `^` · `&` ·
`<< >>` · `+ -` · `* / %` · `as` · unary `- ! ~ & *` · postfix `. [] ()`.
Note that `a & 1 == 0` means `(a & 1) == 0`.

* `a[i]` on slices and arrays is always bounds-checked. On `*T` it isn't.
* `s[a..b]`, `s[a..]`, `s[..b]`, `s[..]`: slicing, checked. Works on arrays, slices and
  (with an upper bound) pointers, unchecked there.
* `p.field`, `p.method()` look through pointers. `&x`, `*p`. Taking `&` of a local is
  allowed; never let it outlive the function.
* `p + n`, `p - n` scale by the element size; `p - q` counts elements.
* `a == b` on `str` compares contents. Structs and other slices can't be compared.
* `Point { x: 1, y: 2 }` missing fields are zero. Not allowed directly in the head of
  `if/while/for/match`; use parentheses there. Of a generic struct: `Pair::<i32, str> { a: 1 }`, but `new Pair<i32, str> { a: 1 }`.
* `[1, 2, 3]` array literal. `[0; 16]` repeats a value.
* `new Point { x: 1 }`, `new Point` → `*Point` on the heap, zeroed. `new [n]u8` → `[]u8`,
  zeroed. Release with `free(p)` (pointer or slice).
* Literals: `42 0xFF 0b101 1_000 'a' '\n' '\x1b' 1.5 2e9 "text\n\t\"\\\x41\u{2014}"`. A
  character literal is an integer; `'é'` is its code point. `` `raw text` `` is a string
  without escapes that may span lines.
* Generic functions infer their type arguments: `largest(xs, less)`. Spell them out as
  `largest::<Item>(...)`.

## Built in

| | |
|---|---|
| `sizeof(T)` | bytes |
| `slice_of(p, n)` | `[]T` from a pointer and length |
| `min(a,b) max(a,b) abs(x)` | integers or f64 |
| `sqrt floor ceil trunc rint(x)` | f64 → f64 (`rint` ties to even) |
| `clz ctz popcount rotl(x,n) mulhu(a,b) mulh(a,b)` | bit tricks, high half of a product |
| `to_int32(x: f64)` | modular conversion, as in JavaScript |
| `f64_lo(x) f64_hi(x) f64_make(lo, hi)` | raw float bits |
| `memcopy(dst, src, n)` | overlapping allowed; n in bytes |
| `memfill(dst, byte, n)`, `memfill32(dst, word, count)` | |
| `panic("msg")` | prints file, line, message; ends the process |
| `assert(cond)` | panics with the source line |
| `print(a, b, ...)`, `println(...)` | to standard output; each argument may be an integer, f64, bool, str, char via `ch(c)`, pointer (hex) |
| `format(sb, a, b, ...)` | the same into a `*StrBuf` |
| `hash_of(x)` | u32 hash of an integer, pointer, enum or str |
| `sys(n, a, b, ...)` | raw system call → i32; `n` is a constant from 0 to 65535 |
| `embed("file")` | file contents as a constant `[]u8`; path as for `import` |

`hex(x)` inside `print`/`format` prints 8 hex digits.

## Low level

`asm fn` bodies are raw Wick assembly, one instruction per line, with labels; arguments
arrive in `a0…`, `f0…` as described in cpu.md. `&name` in `li` or `call` refers to a function
or global. No prologue is generated; end with `ret`.

`port_in(p)`, `port_out(p, v)`, `sreg_read(n)`, `sreg_write(n, v)` (n constant) and `code_changed(p, bytes)` (`fencei`) are for the
kernel only: in a program they compile, and end it. `stack_pointer()` gives `sp`; `mem_hint(p, n, code)` is `hint` for `--check`.

**Calling convention.** Integer, pointer and bool arguments take the next of `a0–a7`; a
slice takes two; f64 the next of `f0–f7`; structs and arrays are passed as a pointer to a
copy. A struct result is written through a hidden first pointer argument. A slice comes
back in `a0,a1`. Arguments that don't fit go to the caller's outgoing area at `sp+0…`, in order.

**Stack.** Every function that calls others checks `sp` against the word at `tp+0` (the stack
limit) and panics with "stack overflow" instead of running over.

## The libraries

In `lib/`, on the machine in `/sys/share/tallow/lib`. Each file begins with an explanation and an example; these are the ones to know:

| File | |
|---|---|
| `std.tlw` | what almost every program imports: `core.tlw`, `heap.tlw` and `sys.tlw` together |
| `core.tlw` | text: `str_eq str_cmp str_starts str_ends str_find str_find_char str_trim str_dup str_cat parse_int utf8_next utf8_len`; `StrBuf` (`add add_char add_int str copy clear free`); `Vec<T>` (`push pop at get set last items insert remove resize clear free`, `len`); `sort`; `Map<K, V>` (`put get has find slot remove entries clear free`, `len`); `Arena` (`alloc dup free`), `arena_new`, `arena_array` |
| `num.tlw` | `f64_to_str`, `str_to_f64`: exact numbers as text |
| `sys.tlw` | files: `file_read file_write file_exists file_open file_close file_stat dir_list`; time: `time_ms sleep clock`; programs: `proc_spawn proc_wait pipe`; `random`. The other calls: `os.md` |
| `cli.tlw` | command line tools: options, messages, reading lines, colours |
| `gfx.tlw` | drawing and text on a surface |
| `bidi.tlw` | text from the right and from the left in one line, for Moth and Writer: `bidi_class bidi_mirror bidi_rtl bidi_text bidi_order` |
| `ui.tlw` | windows and controls; `ui_text.tlw`, `ui_files.tlw` for editing text and opening files |
| `game.tlw` | the frame of a game: time, keys, controllers, sound, scores |
| `look.tlw`, `look_py.tlw`, `ui_look.tlw` | looking into another program: its calls, variables, one line after the other (`tlw build --look`, `os.md`) |
| `theme.tlw`, `basket.tlw`, `finder.tlw`, `wallmove.tlw` | the colours of all windows, the wastebasket, the search of the launcher, the wallpapers that move |

What `new`, `str_dup`, `str_cat`, `file_read` and `StrBuf.copy` return belongs to the caller, who frees it. `items()`, `str()` and `get()` of a
`Map` give views that end with the next change. `parse_int` stops at the largest and smallest `i32`. A small block that is freed twice ends the program ("free of a bad pointer");
`--check` also finds memory used after it was freed, and most writing past the end of a block.

## Style that works well here

* Slices and scalars live in registers; structs live in memory. Pass big things by pointer.
* Heap memory is manual. For many small objects that die together use an `Arena`.
* Small leaf functions are inlined automatically.
