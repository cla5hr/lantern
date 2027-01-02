@plain app-tallow Tallow on two pages
> The language at a glance, to keep beside the keyboard.

```tallow
import "lib/std.tlw";                       // a library, or a file beside this one
const DAYS = 365;                           // known to the compiler
var visits: i32;                            // for the whole program, starts as 0

let a = 5;            // for good           // inside functions
var b = 5;            // may change
b += 1;  b -= 1;  b *= 2;  b++;

fn half(x: f64) -> f64 { return x / 2; }    // a function

if a < b { } else if a == b { } else { }    // decisions
while a < b { }                             // as long as
for i in 0..10 { }                          // 0 to 9;  0..=10 includes the 10
for x in list { }                           // each element, as a copy
for i, &p in list { }                       // its number, and a pointer to it
loop { break; }                             // for ever, until break

match n {                                   // choose
    1, 2 => println("few"),
    3..=9 => { println("some"); }
    else => {}
}

struct Moth { name: str, wings: i32 }       // a new kind of thing
impl Moth { fn show(self) { println(self.name); } }
let m = Moth { name: "Dusty", wings: 4 };
m.show();
enum Mood { Quiet, Loud = 5 }               // names for numbers: Mood.Loud

let p = new Moth { name: "Grey" };          // on the heap; p is a *Moth
defer free(p);                              // give it back when we leave here
if p != null { p.wings = 4; }
```

| Type | |
|---|---|
| `i8 i16 i32`, `u8 u16 u32` | whole numbers of 8, 16, 32 bits; u: never below zero |
| `f64` | with a fraction |
| `bool`, `str` | true or false; text |
| `*T` | a pointer to a T, or `null` |
| `[]T` | a piece of a list: `s.len`, `s[0]`, `s[1..3]` |
| `[5]T` | exactly five of them |
| `Vec<T>` | a list that grows: `push pop len items() free()` |
| `Map<K, V>` | finds a V for a K: `put has remove`; `get` gives a pointer to it, or `null` |
| `StrBuf` | for building text: `add`, `str()`, `free()` |

| Calculating | |
|---|---|
| `+ - * / %` | `/` of whole numbers is whole; `%` is the rest |
| `== != < <= > >=` | compare; texts by content |
| `&& \|\| !` | and, or, not |
| `& \| ^ << >>` | bit by bit |
| `c ? a : b` | a if c, else b |
| `x as i32` | into another type, on purpose |

| Useful | |
|---|---|
| `println(a, b, ...)`, `print(...)` | writes to the terminal |
| `format(&sb, a, b, ...)` | writes into a StrBuf |
| `file_read(path, null)`, `file_write(path, text)` | whole files |
| `parse_int(s, null)`, `str_trim(s)`, `str_find(s, t, 0)` | text |
| `sort(list, less)`, `min max abs sqrt floor` | |
| `time_ms()`, `sleep(ms)`, `random()` | |

@plain app-words Words
> Everything that sounds worse than it is.

- **Address.** The number of a byte in memory. Also: where a web page lives.
- **Agent.** A copy of an AI that works on a task by itself.
- **Algorithm.** A recipe that a machine can follow.
- **Anti-aliasing.** Making edges smooth by colouring dots partly.
- **Arena.** A pile of memory that is thrown away all at once.
- **Assembly.** Processor orders written with letters.
- **Bit.** One digit that is 0 or 1. **Byte:** eight of them.
- **Bootstrapping.** A compiler compiling itself.
- **Bug.** A mistake in a program.
- **Bytecode.** Orders for a processor that is itself a program.
- **Cache.** A place for things you'll probably need again soon.
- **Cascade.** The order in which style rules win over each other.
- **Checksum.** A number calculated from data, to see later whether it is still the same.
- **Compiler.** A program that translates a language into orders for a processor.
- **Compositing.** Making one picture of many windows.
- **Cookie.** A note from a web site that the browser shows it next time.
- **CPU.** The processor.
- **CSS.** The language that says what a web page looks like.
- **DNS.** The telephone directory of the internet: names to numbers.
- **DOM.** The tree a browser makes of a page.
- **Emulator.** A program that plays a machine.
- **Event.** "Something happened": a key, a click, an answer.
- **File system.** What makes files and folders out of a row of blocks.
- **Floating point.** The way numbers with a fraction are stored.
- **Focus.** Whoever has it gets the keys.
- **FPGA.** A chip that is nothing in particular until you load a file into it. Then it is the circuit in that file.
- **Function.** A piece of program with a name that can be called.
- **Garbage collector.** Finds memory nobody can reach any more, and frees it.
- **Gate.** A few switches that calculate something with bits.
- **Glyph.** The drawing of a letter.
- **Grammar.** The rules for what may stand where in a language.
- **Hash.** A number mixed from a text, for finding things quickly.
- **Heap.** The memory from which `new` hands out pieces.
- **Hexadecimal.** Writing numbers with sixteen digits, 0 to 9 and a to f.
- **HTML.** The language of web pages. **HTTP:** the way they are asked for.
- **Inline cache.** Remembering at a place in a program what was found there last time.
- **Inode.** The record of a file: size, date, where its blocks are.
- **Interrupt.** A tap on the processor's shoulder.
- **JavaScript.** The programming language of web pages.
- **JIT.** Translating a program while it is running.
- **Journal.** Where changes are noted before they are carried out.
- **Kernel.** The heart of an operating system.
- **Layout.** Working out where everything on a page goes.
- **Lexer.** Cuts text into words.
- **Library.** Tools for programs, made once for all.
- **Linker.** Puts the pieces of a program together and works out the addresses.
- **Loop.** Orders that are repeated.
- **Null.** The pointer to nobody.
- **Operating system.** The caretaker of a computer.
- **Optimiser.** Makes a program faster without changing what it does.
- **Origin.** The front part of a web address, which decides who may touch what.
- **Overflow.** When a number gets too big for its place.
- **Page.** 4,096 bytes of memory; also a web page.
- **Parser.** Finds the grammar in a row of words and makes a tree of it.
- **Pipe.** A connection through which one program feeds the next.
- **Pipeline.** Several orders in the processor at the same time, each in another room.
- **Pixel.** One dot of the screen.
- **Pointer.** A number that is an address.
- **Port.** A numbered door, to a device or to a program on another computer.
- **Process.** A program that is running.
- **Protocol.** Rules for a conversation between machines.
- **Recursion.** When a function solves a problem by calling itself for a smaller one.
- **Register.** One of the few places for numbers inside the processor.
- **Relay.** Lantern's helper for real web sites.
- **Shader.** A small program that says what colour each point of a triangle has.
- **Shape.** What objects that are built alike have in common, in a JavaScript engine.
- **Shell.** The program that understands what you type in a terminal.
- **Simulation.** A program works out what a thing would do that doesn't exist yet.
- **Slice.** An address together with a length.
- **Source code.** The text a person writes.
- **Stack.** The pile of notes about which function called which.
- **Struct.** Several values tied together into one thing.
- **System call.** A request from a program to the kernel.
- **Tag.** A mark in HTML, such as `<p>`.
- **Thread, time slice.** A line of work; the short moment it has the processor.
- **Token.** A word or sign, as the lexer sees it.
- **Transistor.** A switch worked by electricity.
- **Trap.** When the processor drops a program because something is wrong or wanted.
- **Tree.** A shape in which everything has one parent and any number of children.
- **Type.** What kind of thing a value is.
- **Unicode, UTF-8.** The numbers of all letters of the world; how they are stored in bytes.
- **Verilog.** A language in which one writes down what a chip is, not what it does step by step.
- **Virtual machine.** A computer that exists only as a program.
- **WebAssembly.** A compact language that browsers run at nearly full speed.
- **WebGL.** The way in which web pages draw in three dimensions, with a graphics card or, here, without.
- **WebRTC.** The way in which two browsers can talk directly to each other.
- **Window manager.** Decides which window lies on top and who gets the click.

@plain app-size Lantern in numbers
> For those who like to know how much.

![art:sizes w=96](Lines of source text, by part.)

| | |
|---|---|
| Orders the processor knows | 123 |
| Registers | 32 for whole numbers, 16 for fractions |
| Memory | 256 MB, of which 8 MB for programs |
| System calls | 110 |
| Programs that may run at once | 64 |
| Your disk | 64 MB, at most 2,048 files and folders |
| Programs, games, commands | 20, 12 (and Laurels), 59 |
| Sites in the built-in internet | 14 |
| Chinese characters drawn | 1,771 |
| Orders in the browser Moth | about 770,000 |
| Functions in it | about 6,500 |
| Size of the page | 11.6 MB; unpacked, the system disk alone has 20 MB |
| From switching on to the greeting | about a quarter of a second on the machine itself |
| Test programs | 221 |
