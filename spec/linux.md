# Linux in a window

Burrow (`apps/burrow`) is a computer inside Lantern: another processor, RISC-V, with its memory, clock and serial line, written in Tallow. On it runs
a real Linux 6.1 for RISC-V without memory management. Linux is not part of this project and must not get into it, not into the page and not into a test:
the user fetches it once. Burrow and `node tools/linux.js --fetch` name the address and check the file. Everything else here is our own work, made after the public
specifications (RISC-V unprivileged and privileged, 16550, CLINT, PLIC, device tree).

```
Burrow in the menu            the window: explains where to get Linux, then a terminal at its serial line
linux                         the same from the terminal        linux 'uname -a; ls /'     one command, without a window; what is passed in goes to the command
node tools/linux.js COMMAND   the same on the host, --fetch gets the file, --image FILE takes another
```

| File | |
|---|---|
| `hart.tlw` | the processor: state, traps, system registers, the interpreter |
| `trans.tlw` | the translator for what runs often |
| `board.tlw` | clock, serial lines, interrupt controller, switch, device tree |
| `guest.tlw` | talks to Linux: logs in, tells it date and size of the window, types at a speed it can follow, moves files |
| `glass.tlw` | the terminal: a VT100 with what came later. `lib/cells.tlw` paints it, as it does for `apps/terminal.tlw` |
| `image.tlw`, `nap.tlw`, `alone.tlw`, `main.tlw` | looks at kernels; sleeps in a file; `linux COMMAND`; the window |

## The machine

rv32ima with Zicsr and Zifencei, machine mode and user mode, no `mmu`, no compressed instructions, no floating point, no physical memory protection (its registers
read 0). An address that is not a multiple of the size works for loads and stores (AMO, LR and SC trap). Values that the specification leaves open are as in
`tests/linux/model.js`. WFI ends when an interrupt is pending that `mie` allows.

| Address | |
|---|---|
| `0x80000000` | memory, 64 MB (32 if there is not so much). The kernel lies at its beginning, the last 64 KB hold the device tree and are not announced |
| `0x10000000` | 16550, interrupt 10 of the PLIC. It is always ready to send |
| `0x0C000000` | PLIC with 31 sources for one processor |
| `0x11004000`, `0x1100BFF8` | CLINT: `mtimecmp`, `mtime` (1 MHz); `0x11000000` is the software interrupt |
| `0x11100000` | the switch: 0x5555 off, 0x7777 off and on |
| CSR `0x139`, `0x140` | a second line: a byte written goes out, a byte read comes in, -1 = none. This Linux calls it `/dev/hvc0` |

At the start `a0` is 0 (the number of the processor) and `a1` the address of the device tree, which `board_tree` writes for the size of memory and the words for the kernel.
Everything that is no memory and none of these gives an access fault.

Two clocks. In the window `mtime` is the real time. If nobody runs the board for 30 seconds or more (the page was asleep), it goes on by one second only and `b.lost` says what is missing: Linux
works off every hundredth of a second it missed, and a night of them would take minutes. `guest.tlw` then sets the date again. For tests and `linux COMMAND` time comes from the number of
instructions (100 in a microsecond), pauses are skipped, and a run is the same every time.

**Asleep.** Linux at rest wakes a hundred times a second for its tick. After a while without work `guest_rest` lets it sleep longer, a twentieth of the time that it has been quiet, up to a second, and
Linux catches up. So a `sleep 60` may end up to a second late, and a key still wakes it at once.

## The translator

The interpreter counts how often a place is jumped to. After 2000 times (`HOT`) `trans.tlw` makes a *region* of it: all that branches, jumps and calls of small functions reach from there, up to 400
instructions, as one function in our own processor's code (`code_mem`), which `host/jit.js` translates to WebAssembly in its turn.

* The registers that are used most live in ours (20 of them), the others stay in memory. Constants (`lui`, `auipc`, `addi`) are followed, so addresses and jumps through them are known.
* An access to memory needs one addition and one comparison, `address - 0x80000000 < size`; accesses near the same register share it. Whatever fails that, every fault, every system instruction except the plain ones
  leaves the region before the instruction, and the interpreter does it. So a trap is always exact, and only one place has to be right about it.
* Instructions are counted block by block; where a jump goes backwards the region looks whether the slice is over. Interrupts are taken between regions, at most some hundred instructions late.
* `_spin` (hart.tlw) goes from region to region without coming back to `hart_run`.
* Instructions may change only with FENCE.I. A copy of every page that was translated is kept; `trans_sync` compares, and forgets what was made of a page that is different. Linux does FENCE.I for every
  program it loads, and most pages are as before. 3 MB of translations, then it begins anew.

The guest is a stranger. All its addresses are compared before they are used, in both engines; translated code has no way to form another; what it writes to the devices is cut to size; what it prints
goes through `glass.tlw`, which cuts every number to the grid. A sleeping file is checked like a file from outside. What Linux prints can change nothing but its own window.

## Speed

On the laptop where it was made (other work was running, so these are the better ones of several runs):

| | |
|---|---|
| interpreter | 100 to 120 million instructions a second |
| translated, CoreMark | 1100 to 1460 million in Node, 3131 iterations a second = 1080 million in Chrome |
| translated, `sha256sum` of 3 MB | 2000 million |
| shell loops, many short programs | 50 to 210 million: the code changes all the time and little gets hot |
| from the click to the first prompt | 0.5 to 0.9 s in Node, 1.3 s in Chrome with unpacking and checking the zip file. 44 million instructions |
| a file in, a file out | about 1 MB and 2.5 MB a second |
| at rest | the page's thread in Chrome is busy 1.2 % of the time, the process with all its threads takes about 3 % of one core (the bare desktop 0.5 %) |
| asleep in a file | 3 MB, 0.7 s; awake again in 0.1 s |

## The window

80 × 25 letters at first. It logs in as `root` by itself and starts a second shell (`exec sh`): the login shell of this image reads `/etc/profile` for every subshell, there starts another
subshell, and so on until the memory is full. `stty` with the size and `date` are typed when the shell waits at an empty line, and what they print is not shown; after another
size they are typed again. A program that runs meanwhile does not hear of the new size. "Tell Linux the size" in the menu types it for all to see.

Keys as in a VT100, on a phone with a row of those its keyboard lacks; what is typed before the first prompt waits until then. Ctrl+C copies if something is selected and is sent otherwise, Shift+Page up looks back (3000 lines). Dropped files go into the directory where the shell is
(`head -c SIZE > 'name'` in raw mode, fed in pieces of 2 KB whenever Linux waits), "Get a file out…" brings one to Downloads over the second line. Both need the shell to wait at an empty line; 24 MB at most.

Closing asks if something was typed: *Sleep* writes `/home/Burrow/asleep`: all registers, the devices, the glass with 200 lines of its past, and all pieces of memory that are not empty, packed. The next start goes on there.
The kernel stays as `/home/Burrow/linux` (packed if it came so). A zip file that lies in Downloads is found, too. Another kernel is asked about once; for it there is no automatic login, and no `linux COMMAND`.

**One mistake of this Linux is mended on the way** (`_mend` in guest.tlw, only for the image with the known sum). Its C library hands `ftruncate64`, `truncate64`, `pread64` and `pwrite64` a length with a free register before
it, its kernel does not expect one: every file that `vi` saves is 4294967296 times too long, on any machine. We move the number when the call comes by. Not a bit of the image is changed.

## Tests

`node tests/run.js linux/`. None needs Linux; `burrow.test.js` does more if `tools/linux.js` finds it (`vendor/linux/`, or a path in `LANTERN_LINUX`).

* `hart.test.js [programs] [seed] [tell about this one]`: every arithmetic instruction with all pairs of 23 awkward numbers, programs that change themselves, and random ones with loops, calls, faults and interrupts, in the translator, the
  interpreter and a model of its own in JavaScript (`model.js`). After every stretch all three must be the same.
* `board.test.js`: a kernel of our own (`tiny.js`) at the devices, the device tree read back, sleeping and waking, check sums, zip files; random accesses to the devices, damaged files.
* `glass.test.js [texts] [seed]`: what the codes of a terminal do, and noise with memory checks.
* `burrow.test.js`: the window on the whole machine.

## What is missing

* No network, no disk, no picture: this Linux has no drivers for more than a serial line, and files are gone when it is switched off (not when it sleeps).
* Compressed instructions and floating point: other images need them often. A kernel must be for rv32ima without memory management, with its own files inside.
* The size of the window while a program runs (a serial line has no way to say it). `linux COMMAND` is not for programs that want a screen.
* One processor. A program that waits in a loop instead of sleeping keeps ours busy, too.
* Two windows are two machines, but they share the kernel and the file for sleeping: a second one wakes from it, too, and the one that sleeps last is kept.
