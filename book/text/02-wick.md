@part 2:ember Wick, the processor
> The processor of Lantern is called Wick. In this part you will read its orders in the original, bit by bit, and watch it add up a list.

@chapter pockets Thirty-two pockets and a finger
> A processor has a very small desk: thirty-two pockets for numbers, and a finger that points to the next order.

## The pockets

Going to memory for every number would be slow. So the processor keeps the numbers it is working on right now at its fingertips, in **registers**. Wick has thirty-two of them, and each holds one number of 32 bits. For numbers with a fraction there are sixteen more, of 64 bits each.

They are numbered 0 to 31, but because people forget numbers they also have names, which say what they are used for:

| Registers | Names | Used for |
|---|---|---|
| 0 | `zero` | always 0. You can write to it, it stays 0 |
| 1 -- 8 | `a0` -- `a7` | what is handed to a function, and what comes back |
| 9 -- 15 | `t0` -- `t6` | short notes. Whoever is called may scribble over them |
| 16 -- 27 | `s0` -- `s11` | longer notes. Whoever is called has to leave them as they were |
| 28 | `at` | a spare hand for the compiler |
| 29 | `tp` | belongs to the operating system |
| 30 | `sp` | where the stack ends, see {page:calls} |
| 31 | `ra` | where to go back to |

A pocket that always holds zero sounds silly. It is one of the most useful ideas in processor design, because it saves whole orders. "Copy pocket 5 to pocket 6" doesn't have to exist: add zero to 5 and put it into 6. "Is it negative?" is: is it less than pocket 0?

The names after the number 8 are an agreement among programs. The processor itself treats all pockets alike, except number 0. We will see why the agreement matters when functions call each other.

## The finger

There is one more register, and it's the important one. The **program counter**, `pc`, holds the address of the order that is to be done next. It is the clerk's finger on the list.

What the processor does all day long is this circle:

![art:cycle w=78](Fetch, take apart, do, move on. There is nothing else.)

Usually "move on" means: four bytes further, because every order is four bytes long. But some orders write another address into the finger. That is a **jump**. Jump backwards, and the same orders are done again: a loop. Jump only if some number is zero, and you have a decision. All of the "if" and "again" in all programs in the world are jumps.

## The real thing {#loop}

Here is the actual heart of Lantern's processor, from `host/cpu.js`. I only added the comments. `M` is the memory, and the thirty-two registers are kept in its first places, so that `M[a]` is register number `a`.

```js
for (;;) {                              // for ever
  w = M[(pc - 65536) >> 2] | 0;         // fetch the order the finger points to
  a = (w >> 8) & 31;                    // take it apart: which three registers?
  b = (w >> 13) & 31;
  c = (w >> 18) & 31;
  switch (w & 255) {                    // which kind of order is it?
    case 0x01: if (a !== 0) M[a] = M[b] + M[c]; pc += 4; continue;   // add
    case 0x02: if (a !== 0) M[a] = M[b] - M[c]; pc += 4; continue;   // subtract
    ...                                 // and about 120 more
  }
}
```

If you take away everything clever that comes later, *this is the computer*. A loop, a number that is taken apart, and a long list of cases. Every window and every game in Lantern can be run by these few lines and the cases behind them.

::: code In the real code
`host/cpu.js` has 360 lines. It is the complete, exact processor. Without the fast engine of {page:fast} Lantern runs on this alone; add `?interp` to the address in the browser to see it.
:::

::: word In one sentence
A processor is an endless loop: fetch the order under the finger, do it, move the finger.
:::

@chapter instructions The orders it understands
> Every order is one number of 32 bits. Let's take one apart with tweezers.

## Anatomy of an order

In the first chapter I claimed that 2,960,129 tells Wick to add. In hex this number is `002d2b01`, and in bits:

![art:encoding](The order `add t2, t0, t2`, bit by bit. Read it from the right.)

The lowest eight bits say *what* to do: this is the operation code, and 1 is "add". The next five bits say into which register the result goes. Five bits can count to 31, just right for thirty-two registers. Then come five bits each for the two registers to be added. The rest is unused here.

So the order says: take what is in register 9, add what is in register 11, and put the sum into register 11. In the handwriting of programmers: `add t2, t0, t2`. This way of writing is called **assembly**. It is not another language than the number. It is the same order, spelled with letters, and a simple program called an *assembler* turns one into the other.

Many orders contain a number of their own, for example "add 1". For these, the upper 14 bits are the number. `addi t1, t1, 1` means: add 1 to register `t1`.

## All of them

Wick knows 123 orders. You find the complete list in the appendix, {page:app-wick}. They fall into a few groups:

| Group | Examples | What they do |
|---|---|---|
| Calculating | `add sub mul div and or xor shl` | with whole numbers |
| Comparing | `slt seq min max sel` | the answer is 1 or 0, or one of two values |
| Constants | `lis li` | put a number into a register |
| Fetching and storing | `lw lb sw sb lwx` | between memory and registers, 1, 2, 4 or 8 bytes |
| Jumping | `beq blt j switch` | if equal, if less, always, to one of many places |
| Calling | `call ret callr` | functions, the chapter after next |
| Fractions | `fadd fmul fsqrt flt` | with the 64-bit registers |
| Blocks | `mcpy mset` | copy or fill a whole stretch of memory |
| Checking | `chk` | stops the program if an index is too large |
| For the system | `sys wfi eret in out` | only the operating system may use most of these |

Real processors have more, some over a thousand. But the core is always this.

## Three ideas of its own

When I designed Wick I didn't copy an existing processor. There were three things I wanted, and all three pay off later.

**Checking is an order.** Suppose a list has five entries and a program asks for number seven. On many computers it gets whatever happens to lie behind the list, and this kind of mistake is behind a large part of all security holes in the world. Wick has an order for it: `chk index, length`. If the index is too large, the program is stopped on the spot. The language uses it at *every* access to a list. That costs one order each time, and it is worth it.

**Devices have their own doors.** In many computers the screen or the disk hides behind certain memory addresses. Then every single fetch must first find out whether the address is really memory. In Wick, devices are reached through separate orders, `in` and `out`. So memory is only memory, and that makes it fast.

**A call forgets the short notes.** After calling a function, the registers `t0` to `t6` hold rubbish, officially. Then the fast engine never has to save them for nobody.

There is a nice trick inside `chk`. Two things can be wrong with an index: it can be too large, or below zero. That should need two comparisons. But `chk` compares as if there were no negative numbers. Then −1, with all its bits on, counts as the largest number there is, and it is caught together with the ones that are too big. One comparison watches both ends.

::: word In one sentence
An order is a number whose bits say what to do, with which registers, and where the result goes.
:::

@chapter firstprogram A program, one step at a time
> Ten orders that add up a list. If you can follow this page, you know how every program works.

Here is a small function in Lantern's language, which you will learn in Part 3. You can probably guess what it does: it adds up all numbers of a list.

```tallow
fn sum(xs: []i32) -> i32 {
    var total = 0;
    for x in xs { total += x; }
    return total;
}
```

And this is what the compiler makes of it. It is the real output. On the left is the address, then the order as a number, then the same in letters, and on the right what it means.

```plain
11100  0000092c  lis   t0, 0            total = 0
11104  00000a2c  lis   t1, 0            i = 0
11108  00184a53  bge   t1, a1, 11120    if i >= length: go to 11120
1110c  00282b3c  lwx   t2, a0, t1       t2 = the number at place i of the list
11110  002d2b01  add   t2, t0, t2       t2 = total + t2
11114  00016920  addi  t0, t2, 0        total = t2
11118  00054a20  addi  t1, t1, 1        i = i + 1
1111c  fffffb56  j     11108            back to the comparison
11120  00012120  addi  a0, t0, 0        the result goes to a0
11124  0000005a  ret                    done, go back
```

There is our number from the last chapter, `002d2b01`, in the fifth line. When the function begins, `a0` holds the address of the list and `a1` its length. That is the agreement.

## Watch it run

Say the list is 3, 1, 4, 1, 5. Put your finger on the first order and follow the table. Each row is one round of the loop.

| Round | `t1` (i) | is i >= 5? | fetched number | `t0` (total) afterwards |
|---|---|---|---|---|
| before | 0 | | | 0 |
| 1 | 0 | no | 3 | 3 |
| 2 | 1 | no | 1 | 4 |
| 3 | 2 | no | 4 | 8 |
| 4 | 3 | no | 1 | 9 |
| 5 | 4 | no | 5 | 14 |
| 6 | 5 | **yes**, jump to 11120 | | 14 |

At the end 14 stands in `a0`, and `ret` goes back to whoever wanted to know. It took 35 orders. In the time in which you read this sentence, the fast engine could go through that loop more than a thousand million times.

Take your time with this page. Everything else a computer does is made of the same pieces: put a start value somewhere, compare, fetch, calculate, count up, jump back. Drawing a window is a loop over rows and columns. Finding a word in a text is a loop that compares letters. There is no other kind of program.

## A tiny confession

Look at the orders at `11110` and `11114`. The sum is put into `t2` first and then copied to `t0`. A better compiler would write it into `t0` at once and save an order. Mine doesn't notice. When the fast engine on {page:fast} hands the code to your browser, the browser's own optimiser removes such copies, so nobody gets hurt. Real compilers are full of such places too.

::: try Try it
In Lantern's terminal type `tlw new count tool`. That makes a small program, `count.tlw`. Now `tlw asm count.tlw main --noinline` shows you the orders that are made from its function `main`.
:::

::: word In one sentence
A program is a list of tiny steps, and a loop is a jump back to an earlier one.
:::

@chapter calls Calling for help: functions and the stack
> Nobody writes a program as one long list. You write small helpers and call them. For that the processor needs a good memory for where it was.

## Going away and coming back

`sum` is a helper. Any part of a program can use it: put the address of the list into `a0`, the length into `a1`, and `call sum`. The order `call` does two things. It writes the address of the *next* order into the register `ra`, the "return address". Then it moves the finger to the beginning of `sum`. At the end of `sum` stands `ret`, which moves the finger to where `ra` says.

That's a wonderful thing. The helper doesn't have to know who called it. It just goes back to where the note says.

## The problem with one note

But what if the helper calls a helper? The second `call` writes a new address into `ra`, and the first one is lost. The way home is gone.

So, before a function calls another one, it puts the old `ra` into memory. Where? Onto the **stack**. Think of a pile of notes on a desk. If you are interrupted, you write down where you were and lay the note on the pile. If that work is interrupted too, you lay another note on top. When something is finished, you take the topmost note, and it tells you exactly where to go on. The last one put down is the first one needed. A pile is just right.

![art:stack w=86](Three functions deep. Each has its own note on the pile; the register sp always points to the top.)

In memory the stack is simply a stretch of houses, and the register `sp` holds the address of its end. A function that needs room subtracts from `sp`, and when it's done it adds the same again. The variables of a function live there as well when the registers are not enough.

This also explains two things you may have heard of. If a function calls itself, and that again itself, and never stops, the pile reaches the ceiling: a **stack overflow**. In Lantern every function that calls others checks first whether there is still room, and stops with a clear message instead of growing into somebody else's memory. And when a program crashes, the pile tells how it got there: by reading the notes from top to bottom you get the list "it happened in *this*, which was called by *that*". That list is called a stack trace, and it's the first thing a programmer looks at.

## Who tidies up?

Two functions share the same thirty-two pockets. If I call you, will my numbers still be there afterwards? The agreement splits them. In `s0` to `s11` they will be: a function that wants to use one of these has to put the old content on the stack first and bring it back at the end. In `a0` to `a7` and `t0` to `t6` they won't, so whoever calls has to rescue what is still needed. Short notes in the one kind, long notes in the other. The compiler deals the cards, so that as little as possible has to be carried back and forth.

::: word In one sentence
A call leaves a note where to go on, and the notes lie on a pile, the stack, so that helpers can call helpers.
:::

@chapter traps When something happens
> A processor that only follows its list would never notice that you pressed a key. And who stops it when it wants to go where it mustn't?

## Traps

Sometimes an order can't be done. Division by zero. An address where there is no memory. An index that is too large. A number that isn't an order at all. On Wick each of these causes a **trap**: the processor drops the program, writes down what happened and where, and moves its finger to a fixed place where the operating system waits.

| Number | Reason | What it means in practice |
|---|---|---|
| 1 | illegal instruction | the finger points to something that is no order |
| 2 | bad memory address | very often: a pointer that is still "nobody" |
| 3 | division by zero | 7 / 0 has no answer |
| 4 | index out of bounds | the `chk` from the chapter before |
| 5 | break | the program gives up by itself, with a message |
| 6 | system call | the program *wants* to talk to the system, see {page:syscalls} |
| 7 | privileged instruction | the program tried to do something only the system may do |

The system then ends that program, frees its memory, closes its windows and shows a message. Everything else goes on. That is why a crash of one Lantern program doesn't take the others with it.

## Two kinds of citizens

Wick has a switch with two positions: *system* and *user*. The kernel runs in the first and may use every order. Programs run in the second, and in that position the orders that talk to devices, change the switch or handle traps are forbidden. If a program tries one, it causes trap 7. There are only two ways from user to system: a trap or an interrupt, and both lead to a place the kernel has chosen. A program can't simply climb over the fence.

## Interrupts

And the key? A device can pull on a line. Wick has four such lines: timer, input, disk and network. Before certain orders (jumps back, calls, returns) the processor looks at them. If one is pulled, it does the same as for a trap: remember where we are, go to the system. That's an **interrupt**, a tap on the shoulder. The system looks what's up, puts the key into the right program's letterbox, and lets the interrupted program go on exactly where it was. The program never notices.

The most important tap comes from the timer. The kernel sets it before it lets a program run: "tap me in 8 milliseconds at the latest." So no program can keep the processor for itself, not even one that is caught in an endless loop. This is the whole foundation of having several programs at the same time, and you'll see it again on {page:processes}.

![art:interrupt](A program is interrupted by a key and goes on as if nothing had happened.)

When nobody has anything to do, the kernel uses the order `wfi`, "wait for interrupt". The processor sleeps until somebody pulls a line. That's why Lantern doesn't heat your laptop while you read.

::: word In one sentence
Traps and interrupts are the two ways in which the processor leaves its list and asks the operating system what to do.
:::

@chapter devices Doors to the world
> The processor only knows numbers. The screen, the disk and the network are all reached by writing numbers through numbered doors.

Every device has a few numbered doors, called **ports**. The order `out` puts a number through a door, `in` takes one out. What a number means there is written in the manual of the machine, and I wrote that manual first of all (it's `spec/os.md`, if you're curious).

![art:ports](The doors of Lantern. Everything that comes in or goes out passes through one of these.)

**The screen** has its picture in ordinary memory. The kernel puts the address of the picture through door `0x22` once. From then on it draws by changing memory, and afterwards it says through the doors `0x23` and `0x24`: "this rectangle is new." Only then does the page copy those dots to the real screen. Copying a small rectangle instead of the whole screen is much faster.

**The clock.** Door `0x10` gives the milliseconds since the start. Through `0x12` you set the alarm for the next tap on the shoulder.

**Keyboard and mouse** share a queue. Door `0x30` hands out the next event: "key 97 down", "mouse at 312, 88", "left button up".

**The disk** gets four numbers, which sector, which memory address, how many, and "read" or "write". A sector is a piece of 512 bytes. There are two disks: number 0 holds the system and can only be read, number 1 is yours.

**The sound chip** has four voices. For each one you choose the shape of the wave, how loud, and how high. That's all, and it's enough for all the music in Lantern.

**The network card** opens lines to other computers, by name, and sends and receives bytes on them. Up to sixteen lines at once.

**The clipboard and files** have doors too, so that you can copy text from Lantern to your real computer and drop your own files onto its desktop.

Behind each door stands a bit of JavaScript in the page. For the machine it makes no difference. It has put a number through a door, and the rest of the world happens on the other side.

::: code In the real code
`host/machine.js`, 190 lines, holds the doors: the function `portIn` answers `in`, and `portOut` takes `out`. `host/shell.js` connects them to the browser: the canvas, the keys, the sound, the store for your files.
:::

::: word In one sentence
To the processor, the whole outside world is a row of numbered doors through which numbers pass.
:::

@chapter fast Making it fast
> Playing a machine order by order is slow. So Lantern has a second engine that doesn't play the orders but translates them.

## The cost of pretending

Look again at the loop on {page:loop}. To add two numbers, it fetches the order, takes it apart with three shifts, jumps to the right case, fetches two registers from memory, adds, stores one, and moves the finger. That's perhaps twenty steps of your real processor for one step of Wick. On the laptop where Lantern was built, this engine does about 180 million Wick orders a second. For a home computer from the nineties that would be excellent. For a web browser with a JavaScript engine inside, it's thin.

## Translating instead of playing

Think of a cook who gets a recipe in a foreign language. The slow way: look up each word every time it's needed, also when the same line comes up for the hundredth time. The clever way: translate the whole recipe once, write it down, and then cook from the translation.

That's what the second engine does. Your browser has a feature called **WebAssembly**: you can hand it a program in a compact form, and it turns that into real machine code for the chip in your laptop. So when a piece of Wick code has been reached 48 times, the engine takes the whole function, writes a WebAssembly program that does the same, and has the browser make it real. From then on that piece runs directly. This is called just-in-time compiling, **JIT** for short, and the JavaScript in your normal browser is run the same way.

![art:jit](From playing to translating. Only what runs often is worth the work.)

One order `add t2, t0, t2` becomes: take `t0`, take `t2`, add, put into `t2`. Four tiny pieces. And as the registers become variables of the translated program, the browser can keep them in real registers of your real chip. The adding is then *one* step of your laptop.

![art:speed w=94](Orders per second, measured with one simple loop on the laptop where Lantern was built. Real programs gain less, but still a great deal.)

## Where it gets difficult

The idea is simple. The work is in the exceptions, because the translated program has to behave *exactly* like the slow engine.

Translated code can only jump in tidy ways, forwards out of a block or back to the start of a loop. Wick can jump anywhere. So the engine first has to find out what the loops of a function are, from nothing but its jumps, and arrange the pieces accordingly.

It must be interruptible: every loop counts down a budget, and when it's used up it leaves in good order, so that the timer can do its work.

A program may write new orders into memory and run them. Moth's JavaScript engine does precisely that. Then the old translation is wrong and has to be forgotten.

And accesses to memory must not leave the machine's own memory. Here the browser helps: WebAssembly checks every access itself. Even a completely broken program can't reach out of Lantern into your browser.

## Two engines that watch each other

Two engines that should do the same are a gift for testing. A program makes up random programs, thousands of them, runs each in both engines and compares all registers and all memory at the end. If a single bit is different, one of them has a mistake. These random programs found faults no human would have looked for. More about it on {page:testing}.

The slow engine isn't only there for comparison. It's needed where a browser doesn't allow WebAssembly, and in the finale of this book. It is written in especially simple JavaScript, because it also has to run in a browser that I wrote myself.

::: code In the real code
`host/jit.js`, 760 lines. The function that finds the loops works with "dominators", an old idea of compiler builders: point A dominates point B if every way to B leads through A. A jump back to a point that dominates you is a loop.
:::

::: word In one sentence
What runs often is translated once into code for the real chip instead of being played order by order each time, and that makes it dozens of times faster.
:::
