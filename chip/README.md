# The chip

Lantern is a whole computer inside a web page. Its processor, Wick, was only a program so far: JavaScript that pretends to be a processor.
In this folder it is described a second time, as a real one: as wires, switches and little memories. From this description a kind of chip that
can be bought can be turned into Wick.

![The desktop of Lantern, drawn by the simulated chip](desktop.png)

This picture was not drawn by the web page. Every point of it went through the circuits described here, in a simulation: from the
card, through the processor and the memory, down the wires to a pretended screen.

**Nobody has tried it on a real board yet.** What was tested and how is said below.

## How can text be a chip?

There are chips that are nothing in particular when you buy them. An *FPGA* holds many thousand tiny tables ("if these four wires are like this, that wire
is 1"), little memories, and a net of wires with switches between all of them. A file that is loaded after power-on sets the switches. Then the chip *is*
the circuit in the file: a clock, a calculator, a processor. Switch it off, load another file, and it is something else.

Nobody sets these switches by hand. One writes down what the circuit does, in a language made for that. This one is Verilog:

```verilog
always @(posedge clk) if (reset) n <= 0; else n <= n + 1;
```

That is a counter: a few memory cells called `n`, an adder, and the rule that the cells take over the adder's result whenever the clock ticks. It looks like a program,
but it is no list of steps. It says what *is there*, and everything that is there works at the same time. Two other programs (Yosys and nextpnr) turn such
text into tables and wires, find a place for each, and tell how fast the clock may tick before some signal comes too late.

## What is in here

```
                     ┌───────────────────────── wick.v, the processor ────────────────────────┐
                     │  fetch ──► decode ──► execute ──► memory ──► write                     │
                     │    ▲                    │ ▲         │ ▲                                │
                     │  copies of the        alu.v       copies of the       block.v          │
                     │  instructions         float.v     data                copies and       │
                     │  (cache.v)                        (cache.v)           fills            │
                     └────┬──────────────────────────────────┬──────────────────┬──────┬──────┘
                          │ the way to the memory            │                  │      │ ports
      ┌───────────────────┴──────────────────────────────────┴──────────────────┴──────┴──────┐
      │ system.v: whose turn is it at the memory?   timer · card · picture · events · console │
      └──────┬────────────────────────┬───────────────────────┬──────────────────────┬────────┘
             │                        │                       │                      │
       board/sdram.v              screen.v              board/sdcard.v         board/input.v
        memory chip        board/dvi.v, a screen           SD card        USB line, buttons
```

| File | What it is |
|---|---|
| `wick.v` | The processor. Begin here: the first lines say how an instruction goes through its five rooms |
| `alu.v`, `float.v` | Adding, shifting, comparing, multiplying, dividing; numbers with a point |
| `cache.v` | Small, quick copies of the memory. Also the rules of the way to the memory |
| `block.v` | Copies and fills whole blocks, for pictures above all |
| `system.v`, `screen.v` | The rest of the computer: everything the operating system asks for |
| `rom.txt` | The first program after power-on. It fetches the system from the card |
| `pointers.txt` | The mouse pointers, drawn with letters |
| `board/` | What a certain board needs: memory chip, SD card, screen socket, buttons. **Untried** |
| `sim.js`, `net.js`, `verilog.js` | Our own simulator: reads Verilog and makes WebAssembly of it. It knows only what this folder uses |
| `bench.v`, `desk.v`, `rules.v`, `chip.js`, `boot.js`, `card.js` | The pretended world around the chip, for the simulation |
| `build.js`, `compare.js`, `proofs.v` | For people who have the tools for real chips. Results: [synth.md](synth.md) |

## Try it

You need Node, nothing else.

```
node chip/boot.js --ms 5000 --shot desk.png       the real system starts; the desktop stands after four seconds of the chip's time
node chip/boot.js script.js                       and with somebody at the mouse: see the top of boot.js
node tests/run.js chip/                           all tests
```

The simulation does about one million ticks per second on an ordinary computer; the real chip would do 40 million. So the desktop takes a few minutes. The picture
above is what the pretended screen shows after 147 million ticks, 3.7 seconds of the chip's time. And these two came a while later. For the first the script said
`h.until_ms(7000); h.click(581, 15); h.wait(700); h.double(155, 222); h.wait(1500); h.type('12*34'); h.key('Enter'); h.wait(1500); h.shot('calculator.png');`. In the second, Flit,
the JavaScript engine of Lantern, adds two numbers on the chip, with the same famous mistake as every other one.

![The calculator says that 12 times 34 is 408](calculator.png)

![The terminal lists the programs, and says that 0.1 + 0.2 is 0.30000000000000004](terminal.png)

## What was tested

Mostly beside the *reference*, the processor in `host/cpu.js`: after every single instruction the place in the program, the register it wrote and the trap it
caused have to be the same, and when a program comes to its end, all registers and the memory. (Some random programs never end. They are cut off, and compared up to there.)

* every instruction, with the values that are most likely to go wrong, at every address within a line of the cache, and all words that are no instructions;
* thousands of random programs, such as a compiler writes and such as nobody writes, with interrupts at any moment and a memory that answers after 0 to 20 ticks;
* numbers with a point: millions of hard cases, against JavaScript's own instead of the reference;
* traps, user mode, interrupts, sleeping, instructions that write instructions;
* real programs in Tallow, compiled by the project's compiler. Here only what they say and the pictures they draw are checked;
* the real system from the card to the desktop and the calculator: 106 million instructions beside the reference, and at the end all 31 MB of its memory the same. The run with the terminal was made
  without the reference;
* our simulator against the one of Yosys, on this same chip;
* for a few small parts there is a proof that they are right for all inputs. Numbers and proofs: [synth.md](synth.md).

`node tests/run.js chip/` does a shorter form of this in about a minute: without the proofs and Yosys, and of the real system only the beginning, long before the desktop.

## What was not tested, or is missing

* **It never ran on a real chip.** Everything in `board/` was written from the rules of the parts and tried against pretended ones that we wrote as well. If we
  misunderstood a rule, both are wrong in the same way. The first thing to try on a real board is the phase of the memory's clock (`ulx3s.v`), the second
  the list of pins (`ulx3s.lpf`), which has to be compared with the one that comes with the board.
* **Leave the card in.** If it is pulled out while the computer runs, the processor waits for it until it is back.
* **No USB keyboard or mouse.** Speaking USB is a project of its own. The six buttons of the board work as a mouse, and events can come from a PC through the
  serial line (`board/input.v` says how they look), but the little program for the PC is not there.
* **No sound, no network, no clipboard.** These ports answer 0, as the system expects of a machine without them. The internet that Lantern has built in is played
  by the web page, not by the machine, so Moth, the browser, finds nothing here.
* **No clock that goes on without power.** After switching on it is always the same day.
* The screen is always 640 x 480 with 65536 colours.
* 32 MB of memory are enough for the desktop and a few programs, not for all of them at once. Less is not: with 24 MB the desktop stands, but the welcome window finds no room,
  with 20 it breaks off, with 16 it does not start.
* Of the programs only the desktop, the welcome window, the calculator, the terminal, `ls` and `flit` were tried on the whole computer.

## What one would have to buy

* A board with a Lattice **ECP5-85F** FPGA. All of this was written for the **ULX3S** (its largest version, with "85F" in the name): it has the 32 MB of
  memory, the socket for a screen, the slot for a card, and buttons. The plans of that board are open. With another board, the files in `board/` have to be written anew.
* A micro SD card. `node chip/card.js card.img` makes the picture of a card, which has to be written to it with a program for that. **Everything that was on the card is lost.**
* A screen with an HDMI or DVI socket, and a cable.
* A USB cable to load the chip.

And the programs Yosys, nextpnr and ecppack, which are free. `node chip/build.js` calls them; its first lines say how.
