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

The simulation does about @SPEED@ ticks per second on an ordinary computer, the real chip would do 40 million. So the desktop takes a few minutes.

## What was tested

@TESTS@

## What was not tested, or is missing

* **It never ran on a real chip.** Everything in `board/` was written from the rules of the parts and tried against pretended ones that we wrote as well. If we
  misunderstood a rule, both are wrong in the same way. The first thing to try on a real board is the phase of the memory's clock (`ulx3s.v`), the second
  the list of pins (`ulx3s.lpf`), which has to be compared with the one that comes with the board.
* **No USB keyboard or mouse.** Speaking USB is a project of its own. The six buttons of the board work as a mouse, and events can come from a PC through the
  serial line (`board/input.v` says how they look), but the little program for the PC is not there.
* **No sound, no network, no clipboard.** These ports answer 0, as the system expects of a machine without them. Moth shows only what is built in where no network is needed.
* **No clock that goes on without power.** After switching on it is always the same day.
* The screen is always 640 x 480 with 65536 colours.
* 32 MB of memory are enough for the desktop and a few programs, not for all of them at once.
* Traps in the web page's fast translator are not exact (spec/cpu.md); the chip is always exact, like the reference.

## What one would have to buy

* A board with a Lattice **ECP5-85F** FPGA. All of this was written for the **ULX3S** (its largest version, with "85F" in the name): it has the 32 MB of
  memory, the socket for a screen, the slot for a card, and buttons. The plans of that board are open. With another board, the files in `board/` have to be written anew.
* A micro SD card. `node chip/card.js card.img` makes the picture of a card, which has to be written to it with a program for that. **Everything that was on the card is lost.**
* A screen with an HDMI or DVI socket, and a cable.
* A USB cable to load the chip.

And the programs Yosys, nextpnr and ecppack, which are free. `node chip/build.js` calls them; its first lines say how.
