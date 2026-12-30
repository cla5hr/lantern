# C on Lantern

`cc` compiles C programs, on the machine and on the host. The compiler is in `cc/` (Tallow), its command in `bin/cc.tlw`, its library in
`share/c/` (on the machine `/sys/share/c`). Everything is our own work.

```
cc run hello.c words          compile and start              cc check a.c b.c     only look for mistakes
cc build a.c b.c -o x.lx      make a program file            cc pre a.c           the text after the preprocessor
cc asm a.c FUNCTION           the instructions of a function
-I DIR  -D NAME=VALUE  -U NAME  -o FILE  -w (no warnings)  --time  --stack BYTES (1 MB)
```

`node tools/cc.js` does the same without the machine: the same compiler, run by `host/usermode.js`. More options before the command stand at the
top of that file. All files of a program are named in one command: there are no object files and no `-c`, because
compiling is fast (about 100,000 lines a second when it is warm, a small program in 0.1 to 0.2 seconds).

## The language

C99, and from C11 `_Static_assert`, `_Generic`, `_Alignas`, `_Alignof`, `_Noreturn` and unnamed structs and unions. Old programs work too: functions in the
style of 1978, calls without a declaration (with a warning), tentative definitions. From other compilers: `typeof`, `({ ... })`, `case 1 ... 5`,
`__attribute__` with `packed`, `aligned` and `naked`, `#pragma once`, `pack`, `push_macro`, `#include_next`, `0b101`.

| Type | Bytes | |
|---|---|---|
| `char` | 1 | signed |
| `short`, `int`, `long` | 2, 4, 4 | |
| `long long` | 8 | aligned to 8; two registers |
| `float`, `double` | 4, 8 | `long double` is `double` |
| pointers, `size_t` | 4 | `size_t` is `unsigned long`, `wchar_t` is `int` |

Structs, bit-fields and enums are laid out as clang does it for wasm32. Signed numbers that grow too large wrap around. Shifts use the
lowest 5 (or 6) bits of the distance. `>>` keeps the sign. Memory may be read at any address. Reading address 0 stops the program and shows the line.

**Not there:** `_Complex`; functions inside functions; addresses of labels (`&&x`); `__int128`; `asm` except as the whole body of a `naked` function;
threads (`_Atomic` and `_Thread_local` are accepted and mean nothing). `__GNUC__` is not defined, `__lantern__` and `__wick__` are.

Known differences: in `{ [0 ... 3] = f() }` the function is called for every element; `case 1 ... 5` works up to 32 bits; if one `{ }` gives values to two members of a union without a
name, bytes of the first stay; with `, ## __VA_ARGS__` a macro that stands in its own arguments is replaced there too.

## The library

`stdio stdlib string strings ctype math time setjmp stdarg stdint inttypes limits float errno assert signal locale wchar wctype getopt`, and of POSIX
`unistd fcntl dirent sys/stat sys/time` as far as one program needs it. `printf` and `scanf` are complete and round correctly.
Mathematical functions are right to about the last binary digit. Not there: processes (`fork`, `exec`; `system` always fails), sockets, `select`, threads, other
languages than "C". Signals exist only for `raise` and `abort`.

`lantern.h` has what the machine can do more: windows with their pixels, keys and mouse, four simple voices, streams of samples. It explains itself;
`share/c/examples/pond.c` uses all of it. `__syscall(number, ...)` calls the system directly (`spec/os.md`).

A program may define functions with names of the library; the library goes on using its own (except `malloc`, `calloc`, `realloc`, `free`).
Only the files of the library that a program needs are compiled with it. `share/c/lib/index` says what is where; after a change there run
`node tools/cindex.js`.

## How it is built

| File in `cc/` | |
|---|---|
| `text`, `lex`, `literal`, `wide` | files, places and messages; tokens; numbers and strings; arithmetic with 64 bits |
| `pre` | the preprocessor. A file is cut into tokens once, however often it is included |
| `types`, `tree` | types and their layout; the tree, which folds constants as it grows |
| `parse`, `parse_x`, `parse_s`, `init` | declarations, expressions, statements, values in braces |
| `gen`, `gen_s` | the tree of one function becomes the intermediate code of `tlw/ir.tlw` |
| `unit` | files of a program, the library, what can be reached |

From there on it is the compiler for Tallow: optimiser, registers, instructions and linker are those of `tlw/`.

* Integers up to 32 bits live in a register, always extended for their type. A `float` is a `double` that was rounded. Variables whose
  address nobody takes are in registers.
* Arguments go into the registers of `spec/language.md`; a `long long` takes two. A struct is passed as the address of a copy, and a function that returns
  one gets the address of the place for it. Arguments behind `...` lie in memory, 4 or 8 bytes each, and one hidden argument points there: that is `va_list`.
* Arrays with a length worked out at run time, and `alloca`, lie on a pile of their own (`share/c/lib/vla.c`), not on the stack.

## Tests

`cc build --look` puts names, types and places of the variables into the program file, for the Editor and `look` (the same data as `tlw build --look`, `toolchain/look.js`; written by `cc/look.tlw`). What is in a register is also
written to the stack, before each statement stands a `hint`, and a null pointer stops at its very line. Such a program is 7 to 23 % slower. Bit fields are not shown.

`tests/c`: programs with their output, messages, headers, random programs against a small reference in JavaScript (`gen.js`, `fuzz.js [programs] [seed]`), `cc`
on the whole computer. `node tests/suites/c.js` runs the public c-testsuite if it was fetched. The hardest test is Doom, see `doom/README.md`.
