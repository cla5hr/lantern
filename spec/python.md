# Python on Lantern

`python` (or `py`) runs Python programs. The interpreter is in `py/` (Tallow), its command in `bin/python.tlw`; the modules that are written in
Python are in `py/lib/` and become part of the program file. Everything is our own work. What it does is measured against CPython 3.12.

```
python                        the prompt: >>> and ..., _ is the last result, exit() or Ctrl+D leaves
python hello.py a b           a program with arguments, sys.argv        python -c "print(1)"
echo 'print(1)' | python      a program from a pipe                     python -i hello.py   stays at the prompt afterwards
-W ignore                     no warnings        -q  no greeting         --collect  (tests) tidies the memory all the time
```

F5 in the Editor runs a `.py`, shows a traceback in the output and puts the cursor on the line where it happened; a program with `input(` runs in a terminal.
A `.py` that comes in a link runs in the terminal of the visit. Examples: `/sys/share/python/examples`.

## The language

Python 3.12 with whole numbers of any size, floats that print as CPython prints them, texts of code points, bytes and bytearray, list, tuple, dict
(in order), set, frozenset, range, slices; functions with every kind of parameter, closures, decorators, generators with `send`, `throw` and `yield from`,
comprehensions, `with`, `match`, `:=`, f-strings with everything 3.12 allows in them, classes with C3, descriptors, `__slots__`, metaclasses, `__init_subclass__`;
exceptions with causes, notes and tracebacks that mark the place; "Did you mean" for names and attributes.

**Not there:** complex numbers, `async`/`await`, `except*` and exception groups, the `type` statement and type parameters in brackets (`def f[T]`), `memoryview`. Each of them is a SyntaxError or a
NameError that says so. No threads, no processes, no network.

## Modules

`abc atexit bisect calendar collections collections.abc colorsys contextlib copy csv dataclasses datetime enum fnmatch fractions functools gc glob heapq inspect
io itertools json keyword linecache math numbers operator os os.path pathlib pprint random re secrets shutil statistics string sys textwrap time timeit traceback turtle types typing
warnings`, each as far as ordinary programs use it, not to the last function. A program's own modules and packages are found beside it. `help()` knows the built-in functions, methods, keywords and
modules in our own words.

`turtle` draws in a window of its own: animated, with `speed`, `tracer`, fillings, dots, stamps, `undo`, `write`, shapes, several turtles, `onkey`, `onclick`, `ondrag`, `ontimer`, `textinput`, `numinput`,
world coordinates. It works at the prompt, too. When the program is over the window stays until somebody closes it, even without `done()`.

## Known differences from CPython

* `__del__` is never called and there is no `weakref`: memory is found by a collector, not by counting. A file nobody closes is written and closed later (at the latest at the end); reading, deleting or renaming it before that works all the same.
* Tracebacks at the prompt show the line, as 3.13 does. Lines of the library stand as `<frozen name>` with our own text. "Exception ignored in …" is never printed.
* A set prints its texts in another order than CPython (there it changes with every start; here it is always the same).
* `random`: the same results for whole numbers as seed in `random randint randrange choice choices shuffle sample uniform gauss`; others for a text or float as seed, `betavariate` and `gammavariate`.
* Files are UTF-8, whatever `encoding=` says. Paths are Lantern's, `os.sep` is `/`; `os.system` always fails. Time zones: only UTC and fixed distances.
* `re`: flags are plain numbers; `Match.regs` and `re.Scanner` are missing. `inspect` knows signatures and kinds of things, not frames.
* `turtle`: no pictures as shapes or background, no scroll bars, `getcanvas()` fails, `setup()` ignores the place; crossing lines fill as on Windows (all inside), on Linux tkinter leaves holes. A closed window ends a drawing program silently.
* The recursion limit is 1000 as there (`sys.setrecursionlimit` can raise it to some ten thousand), but functions of the library count differently. 180 brackets in each other are the most, there it is 200.
* Slots of a class (`A.x` for `__slots__`) aren't objects; `A.f = str.upper` can be read from an instance. Some messages for wrong arguments of rare functions are worded differently.

## How it is built

| | |
|---|---|
| `ob gc` | values and the heap. A value is a word: a whole number of 31 bits (lowest bit 1) or an address. Nothing moves; the native stack and the registers are searched for addresses, so native code needs no bookkeeping |
| `int float text dict fmt uni` | numbers, texts, dictionaries, `format()` |
| `lex tree parse parse_s scope comp code` | text to tokens, tree, names, instructions for a machine with registers |
| `vm exc trace` | the loop, calls, generators, exceptions; what is shown of them |
| `ops type coll show strs builtin files` | what operators and built-in types do |
| `modules m_core m_func m_re m_turtle rx lib` | modules in Tallow; `lib` lists those in Python. A new `py/lib/x.py` needs its two lines there |
| `main` | the command and the prompt |

*Exceptions.* A native function that returns `null` has left an exception in `vm_exc`; whoever gets `null` passes it on. (The mistake to look for: a function whose `null` means something else, too.)

*The loop* is there twice. `_loop` has the quick ways only; everything else goes through its one call of `_slow`, which does one instruction carefully. The processor's translator (`host/jit.js`)
translates a function anew for every place where it is entered again, so one big loop with calls everywhere would be slow for a long time.

*Memory of places.* Instructions for attributes and names of the module keep what they found (`[shape][place][epoch]` behind the instruction). `ty_epoch` changes whenever a class changes, `dict_epoch` when variables of a module come or go.
`tests/py/gen/attributes.py` invents programs that try to confuse exactly this.

*Full memory.* `py_full` leaves the native code in one jump and makes a MemoryError; one MB is kept back for the way out. Native code that holds something of the ordinary heap at such a moment loses it, nothing worse. Endless recursion ends at 1000 calls, or earlier when the native stack (4 MB) runs short.

*Speed.* Compared with CPython 3.12 on the same computer (Node, best of five): calls of functions 1 times its time, simple loops 0.3, making small objects 1.2, most other things 2 to 6 (dictionaries 4, sorting 2 to 5, texts 5, exceptions 4), numbers of more than 31 bits 4, arithmetic with numbers of ten thousands of digits 10 to 20.

*The terminal.* While it waits for a line Python asks the terminal for its prompt, indentation and history (call 39, code 6 to a terminal: `spec/os.md`), and takes Ctrl+C for itself (`Job.Own`).

### Looking into a program

`python --look FILE.py` is how the Editor and `look` start a program. The compiler then puts `B.Line` before each statement of files that are not on the system
disk (`py/look.tlw`); without `--look` there are none and nothing is slower. With them a program takes 8 to 20 % longer. The interpreter tells about itself with
`look_do(0, 8, table, why)` (`spec/os.md`): `table` is an array of words, `PyT` in `lib/look_types.tlw`, with the addresses of the current frame, instruction and
exception, the files that were compiled and the lines with statements. It stands still when a file was compiled (so that red dots find their lines), at a line that is wanted, and before an
exception that nobody will catch unwinds the frames. The one who looks (`lib/look_py.tlw`) writes three things into the table: whether to stand still at every line, up to which frame,
and 2048 bits for lines. So a loop or a recursion that is passed over runs at full speed. Everything else, frames, dictionaries, objects, he reads from the memory of the interpreter;
the places of the fields stand in `lib/look_py.tlw` as numbers and have to follow `py/ob.tlw` (`tests/os/look_py.test.js` notices if they don't).

A Python program that was started without `--look` can be looked into as well (Monitor): its calls and variables are there, but it only goes on, not line by line.

## Tests

`tests/py/`: `programs/` (programs and what a real 3.12 printed), `errors.txt` and `syntax.txt` (mistakes and how they are explained), limits, turtle, and the whole computer. They need no Python. `make.js` writes the expected
outputs anew and does need one; `gen/` has the generators of random programs, `gen/lines.py SEED N`, `gen/programs.py SEED N`, `gen/attributes.py SEED N`.
