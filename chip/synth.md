# How large, how fast

Numbers from Yosys 0.72 (which turns the text into tables and wires) and nextpnr (which finds places for them on the chip and measures the ways). For the
FPGA **LFE5U-85F**, the slowest of its three speeds (6), as on the board ULX3S. Nothing here was measured on a real chip.

## Size

| | Processor alone | Everything for the board | There are | |
|---|---|---|---|---|
| Tables with 4 inputs, those in adders and small memories included | 15084 | 20400 | 83640 | 24 % |
| Flip-flops (memory cells of one bit that change with the clock) | 3200 | 4839 | 83640 | 6 % |
| Block RAMs of 18 Kbit | 18 | 23 | 208 | 11 % |
| Multipliers of 18 x 18 bits | 13 | 13 | 156 | 8 % |

Where they go: the block RAMs hold the two caches of 16 KB each with their labels, two lines of the screen, the mouse pointers, the first program and the letters
that wait for the serial line. Four multipliers belong to whole numbers, nine to floats. The registers and other little memories are made of tables.

## Speed

The clock may only tick as fast as the slowest signal arrives. The design asks for 40 MHz. Where each part goes is searched by chance, starting from a number, the seed; so
the result differs a little from run to run:

| Seed | Computer (asked: 40) | Memory chip, twice as fast (80) | Points of the screen (25) | Bits of the screen (125) |
|---|---|---|---|---|
| 14 | **46.2 MHz** | 210 | 70 | 225 |
| 13 | 41.8 | 238 | 74 | 282 |
| 11 | 41.3 | 273 | 67 | 288 |
| 12 | 39.8, a little too slow | 226 | 64 | 260 |

So one takes seed 14. The processor alone, with nothing around it: 42.6, 40.4 and 38.0 MHz with three seeds. The file for the board has 0.6 MB.

The longest way decides whether an instruction may leave the room M: the label of the data cache comes out of its block RAM (that alone takes 5.6 ns of 22), is
compared, and the answer has to reach every room behind. To make that faster, a loaded value would have to come a tick later, and programs would lose ticks instead.

What was done to get here, each step with all tests again:

| Step | Measured |
|---|---|
| First version with five rooms and caches | processor alone, seed 1: 34.2 MHz |
| A waiting room between fetching and decoding: the instruction cache needn't know in the same tick whether the data cache has what it wants | the same: 43.6 |
| Floats: how far to shift is known one step earlier | the same: 44.0 |
| Divider and float unit no longer clear themselves with the last signal of a tick | whole computer, four seeds: 38.7, 42.6, 39.7, 37.3 (before that one try: 38.9) |
| Addresses outside the memory are noticed earlier | whole computer, seeds 11 to 14: 44.9, 40.1, 40.3, 39.1 |
| No event gets lost, a fence waits for the last store, and starting again waits for the card | the same seeds: 41.3, 39.8, 41.8, 46.2 |

Differences of two or three MHz are chance as much as merit. Only the first step was a large one.

## Ticks per instruction

| | |
|---|---|
| Starting the system up to the welcome window, 56.8 million instructions, screen on | 2.6 |
| The Tallow programs in `tests/chip/programs.test.js` | 2.4 |
| An addition of floats, a multiplication, a division, a root | 4.4, 5.7, 31, 19 |
| Whole numbers: a multiplication, a division | 1 (the result one tick later), 18 |

While the desktop paints its first picture, a quarter of all ticks goes into floats, a fifth is lost behind jumps and loads, and a twentieth into divisions.

## How long until the desktop stands

From power-on, with the screen on, memory and card as in `desk.v` (the card gives 20 MB per second; the real one in `board/sdcard.v` about 1.2, which by calculation adds one to three seconds):

| | Ticks | Instructions | At 40 MHz |
|---|---|---|---|
| The kernel says hello | 3.8 million | 0.8 million | 0.1 s |
| The desktop stands, the welcome window begins | 146.8 million | 56.8 million | 3.7 s |

It can be used, but it isn't quick: painting a window anew takes some tenths of a second. If a window is open, a double click on an icon behind it comes to nothing, because the
desktop looks at the second click more than 0.4 seconds after the first. One click and Enter opens it.

## Compared with the simulator of Yosys

The same Verilog went through our own simulator (`sim.js`) and through the one that Yosys makes (CXXRTL), with the same inputs. Everything was equal:

| | Ticks | Compared |
|---|---|---|
| 300 random expressions of all sizes (`compare.js words`) | 3000 | 900000 values |
| The processor with random programs and interrupts (`compare.js core`) | 25 million | all 198 registers at 883884 moments, 19 memories |
| The whole computer while it starts the real system (`compare.js desk`) | 5.2 million | 322 registers 130 times, 31 memories 13 times |

## Proofs

For five small parts a program (a SAT solver) showed that there is no input at all for which they are wrong (`proofs.v`, `node chip/build.js prove`): the arithmetic unit
except multiplying and dividing, counting bits, making a 64-bit float of a 32-bit one, the code for the screen, and that fetching instructions keeps to the rules of the way to the memory.
The rest is only tested, not proven. A proof for the float unit or the multiplier would be a project of its own.

## Do it yourself

```
node chip/build.js synth --what board --tools FOLDER
node chip/build.js place --what board --seed 14 --tools FOLDER
node chip/build.js pack --seed 14 --tools FOLDER
```

FOLDER is where `yowasp-yosys`, `yowasp-nextpnr-ecp5` and `yowasp-ecppack` are. They are free and can be installed with Python's `pip`. Placing takes some minutes.
