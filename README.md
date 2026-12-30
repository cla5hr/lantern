<h1 align="center">Lantern</h1>

<p align="center"><b>A whole computer, built from nothing, in one web page.</b><br>
Its own processor. Its own programming language. Its own operating system.<br>Its own web browser, with its own JavaScript engine. Twelve games. Even the letters.</p>

<p align="center"><img src="book/img/lantern.gif" width="768" alt="Lantern: the desktop, a terminal, two games and the web browser"></p>

<p align="center"><code>0 dependencies</code> &nbsp; <code>125,000 lines in its own language</code> &nbsp; <code>156 of 156 test programs pass</code> &nbsp; <code>1 HTML file, 11.6 MB</code></p>

<p align="center"><i>Built by Claude, an AI, from one person's wish. The <a href="book/lantern-book.pdf">book</a> tells how it went, mistakes included.</i></p>

<h3 align="center"><a href="https://cla5hr.github.io/lantern/">Try it now, in your browser</a></h3>

---

## Try it

Open **[cla5hr.github.io/lantern](https://cla5hr.github.io/lantern/)**. That's all. The first time it loads about 8.5 MB; nothing gets installed, and what you save stays in your browser.

It is made for phones and tablets, too: a tap is a click, lists move with the finger, and games that need keys show buttons. **And it can be an app**, with an icon of its own, that starts without the internet:

- **Android:** get `lantern.apk` from the [latest release](../../releases/latest), or choose *Install* in Lantern's Settings under Storage.
- **iPhone and iPad:** open the web site in Safari, tap *Share*, then *Add to Home Screen*.
- **Computer:** *Install* in Settings, or the sign in the address bar of Chrome or Edge.

All of this was tested in browsers the size of a phone and in a stand-in for Android, but not on a real phone yet. If something is odd on yours, please open an issue. [More about phones](docs/phone.md)

To keep it, download `lantern.html` from the [latest release](../../releases/latest) and open it with a double click. That works without the internet too.

Then:

- Click the lantern at the bottom left and start something.
- Open the terminal, type `tlw new party`, open `party.tlw` in the editor and press <kbd>F5</kbd>. You have just compiled a program **on** the machine, with a compiler that is written in the machine's own language.
- Write a small program, choose *Share as a link* in the editor's File menu, and send it to a friend. The whole program is in the link; it opens in a Lantern of its own, away from your friend's files.
- Open the browser and go to `lantern.example`. Press the button. A second Lantern starts **inside** the first one.

<p align="center"><img src="book/img/finale.png" width="720" alt="Lantern running inside its own web browser"><br><i>The computer, running in its own browser, running in your browser.</i></p>

## What is in there

| Layer | Name | What it is |
|---|---|---|
| 🔥 Processor | **Wick** | An original 32-bit instruction set. One engine interprets it, a second one translates it to WebAssembly while it runs |
| 🕯️ Language | **Tallow** | A typed systems language. The compiler exists twice: in JavaScript, and in Tallow itself. Both make the same bytes |
| 🧰 C | **cc** | A compiler for C with its library. It runs on the machine, and it compiles Doom |
| 🐍 Python | | Python 3 with big numbers, classes, generators, more than forty modules, and the turtle. It is compared with the real one line by line |
| 🏠 System | **Hearth** | Programs side by side, memory, windows, and a file system that survives a power cut |
| 🦋 Browser | **Moth** | HTML, CSS, flexbox, grid, SVG, tabs, forms, frames, animations |
| ⚡ JavaScript | **Flit** | Classes, modules, generators, garbage collection, and a translator of its own for hot code |
| 🔌 Chip | | The processor once more as real hardware, in Verilog. So far it runs only in simulation |
| 🌍 Internet | | Fourteen small sites made for it, and real ones through a small helper |

Nothing in the page is a port. No library is used, no font, no icon set, no sound file.

## A look around

| | |
|---|---|
| ![Writing a program](book/img/editor.png) | ![The terminal](book/img/terminal.png) |
| ![Paint](book/img/paint.png) | ![The Music box](book/img/music.png) |
| ![The Dusk Courier, a newspaper in the built-in internet](book/img/courier.png) | ![A museum about the machine](book/img/museum.png) |
| ![Dark colours for all windows](book/img/night.png) | ![A wallpaper where it snows](book/img/snow.png) |

- **Find anything:** press <kbd>Ctrl</kbd>+<kbd>Space</kbd> and type. It finds programs, settings, files, words inside your texts and pages of the built-in internet, and forgives `setitngs`.
- **Nothing is lost by mistake:** <kbd>Ctrl</kbd>+<kbd>Z</kbd> in Files takes back the last step, and the wastebasket keeps things for thirty days.
- **Make it yours:** eight sets of colours, light and dark, or one of your own; six wallpapers that move.

### Take it with you, or turn it back

A running computer is a large number, and numbers can be copied. *Carry on* in the start menu freezes the whole Lantern, with every open window and the half-written sentence, into one file of about 9 MB. Open it on another device, and the cursor blinks where you left it.

<p align="center"><img src="book/img/rewind.png" width="640" alt="The last minutes as a row of pictures"></p>

And if something went wrong, hold <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Z</kbd>: the last minutes go past as pictures. Let go, and it's then. Not just the text: all windows, all files, and the game with the ball in the air.

### Write a letter

<p align="center"><img src="book/img/paper.png" width="640" alt="A report in Writer, with a table of contents"></p>

**Writer** is a word processor with real pages: styles, lists, tables, pictures, footnotes, and a table of contents that keeps itself right. It makes PDFs, reads and writes `.docx`, and knows Hebrew and Arabic, which run from the right. If the light goes out in the middle of a sentence, it offers you a copy that is a few seconds old.

### Pause, and look inside

<p align="center"><img src="book/img/look.png" width="720" alt="A program, paused at a red dot, with all its variables"></p>

Click beside a line and press <kbd>F5</kbd>: the program stops there, and all its variables stand beside the text. <kbd>F7</kbd> does one line. When a program crashes, you see the very line, and why. For Tallow, Python and C.

### The Lantern Store

<p align="center"><img src="book/img/shelf.png" width="720" alt="The Store with an anthill, a string of beads and a metronome"></p>

Ten more programs, from a star map to an anthill, and room for yours. A package is always the *text* of a program: your own Lantern builds it, and you can read it first. The Store asks for its list when you open it and for a program when you press *Get*, and for nothing else.

A package from a friend can be tried in an empty Lantern of its own, while yours sleeps. How to make one: [store/README.md](store/README.md).

### Web pages in three dimensions

<p align="center"><img src="book/img/glow.png" width="640" alt="A paper lantern on a web page, drawn with WebGL"></p>

Moth runs **WebAssembly** and **WebGL**. There is no graphics card in Lantern, so the browser works out every pixel itself. Try the paper lantern and the race at `playground.example`.

### Twelve games

With the keyboard, the mouse, a finger, or an Xbox or PlayStation controller.

<p align="center"><img src="book/img/switchback.png" width="720" alt="Switchback: carts race down a mountain at dusk"><br><b>Switchback</b>: race down a mountain at night, on twelve roads, alone or with up to five friends. Real 3D, without a graphics card: the processor works out every dot</p>

**Or build your own road.** Pull a line down an empty map, and a mountain grows around it: hills, trees, lamps, a windmill. The game's own drivers try it out while you draw. The whole road fits into a link of a few hundred letters, and friends can race you on it.

<p align="center"><img src="book/img/workshop.png" width="720" alt="The workshop: a road with two loops, seen from above, with its heights below"></p>

| | |
|---|---|
| ![Cold Fire, a road over the glacier](book/img/coldfire.png) | ![Hundred Lights, a town after the rain](book/img/hundred.png) |

| | | |
|---|---|---|
| ![Vesper](book/img/vesper.png) **Vesper**: glide over an island at dusk | ![Holm](book/img/holm.png) **Holm**: keep an island dry for 28 days | ![Sootfall](book/img/sootfall.png) **Sootfall**: eight dark floors and one lamp |
| ![Neap](book/img/neap.png) **Neap**: jump, and steer the tide | ![Weather Jar](book/img/weatherjar.png) **Weather Jar**: a world in a glass | ![Thaw](book/img/thaw.png) **Thaw**: a solitaire of fire and frost |
| ![Taper](book/img/taper.png) **Taper**: a flame that lasts three steps | ![Glim](book/img/glim.png) **Glim**: a puzzle with moths | ![Bluster](book/img/bluster.png) **Bluster**: a duel of bellows, alone or for two |
| ![Chess](book/img/chess.png) **Chess**: against four players in the machine, or a friend | ![Lariat](book/img/lariat.png) **Lariat**: a spark that never stops, and loops of light | |

## Python

<p align="center"><img src="book/img/python.png" width="640" alt="Python and its turtle in windows of Lantern"></p>

Open **Python** in the start menu, or write `hello.py` in the editor and press <kbd>F5</kbd>. It isn't a port: it was written for this machine, from the first letter on, and its answers are compared with those of CPython 3.12, error messages included.
Loops and function calls run about as fast as there, or faster; most other things take two to six times as long. What is missing is listed in [`spec/python.md`](spec/python.md). For a start: `python /sys/share/python/examples/spiral.py` in the terminal.

## Does it run Doom?

<p align="center"><img src="book/img/doom.png" width="640" alt="Doom in a window of Lantern"><br><i>Compiled by Lantern's compiler, running on Lantern's processor. Levels and pictures: <a href="https://freedoom.github.io/">Freedoom</a>, <a href="book/img/doom-LICENSE.txt">BSD license</a>.</i></p>

Yes, at 35 pictures a second, with sound and music. Doom isn't part of this project. This command gets its public source and the free levels of Freedoom, and compiles them:

```
node tools/doom.js --fetch
```

Drop the two files it makes onto Lantern's desktop and double-click `doom`. [doom/README.md](doom/README.md) explains every step.

For C programs of your own, write `hello.c` in the editor and press <kbd>F5</kbd>. An example to start with: `cc run /sys/share/c/examples/pond.c` in the terminal.

## Does it run Linux?

<p align="center"><img src="book/img/burrow.png" width="560" alt="Linux in a window of Lantern"></p>

That, too. **Burrow** is a second, smaller computer inside this one, with a RISC-V processor, and a real Linux 6.1 runs on it. Linux isn't part of this project: when you open Burrow for the first time, it tells you
where to get it (one free file, 1.5 MB). Drop it on the window, and about a second later there's a shell with `vi` and `top`. Close the window, and Linux sleeps until you come back.

## Up to six Lanterns on strings

<p align="center"><img src="book/img/sheet.png" width="760" alt="Three people draw on one sheet, each in their own browser"></p>

**Tin Can** connects Lanterns from browser to browser, up to six people: talk and chat, files, one sheet to draw on together, games for two, and a race for all six. You send a friend a link, they send you back a short code. No server carries what you say. For a friend outside your own
network, your browser asks two public servers how its address looks from outside, and only then. Some networks don't let two computers talk directly; Tin Can says so if that happens.

<p align="center"><img src="book/img/shoulder.png" width="720" alt="A friend helps: their hand moves on this screen, with their name on it"></p>

Show a friend your screen, and if you say yes, let them use your mouse and keys. Their hand carries their name, your own hand always wins, and <kbd>Esc</kbd> ends it at once. While somebody helps, Lantern's doors to your real computer are shut.

## The processor as a chip

<p align="center"><img src="chip/calculator.png" width="480" alt="The calculator, drawn by the simulated chip"><br><i>This picture went through the wires of the simulated chip.</i></p>

[`chip/`](chip/README.md) describes the processor in Verilog, with memory, card and screen around it, and brings its own simulator. It starts the same system and is compared with the processor in the page after every
instruction. By the numbers it fits into an FPGA that hobbyists can buy. Nobody has tried it on a real board yet.

## Read the book

[**The Lantern Book**](book/lantern-book.pdf) (PDF, 193 pages, made for printing on A4) explains the whole thing from the very beginning, for somebody who has never written a line of code:
what a number is to a machine, what a processor does, how a language becomes instructions, how windows, files and web pages work, and how all of this was built and tested.

<p align="center"><a href="book/lantern-book.pdf"><img src="book/img/pages.png" alt="Six pages of the book"></a></p>

## Real web sites, and games of your own

In the **Android app**, Moth opens real web sites by itself: type an address. In a browser, a web page can't open network connections, so a small helper does it. It needs [Node.js](https://nodejs.org) and nothing else.

```
node relay/relay.js                     # Moth can now open real web sites
node relay/relay.js --shelf FOLDER      # browser games and programs you have, each in a folder in FOLDER, in a window of Lantern
```

The release has all of this ready to use: unpack `lantern-to-go.zip` and start `lantern.cmd` (on a Mac or Linux: `sh lantern.sh`).

It listens on your own computer only, and refuses to reach into your home network. More in the [guide](docs/GUIDE.md).

## Build and test

```
node tools/build.js                     # everything into build/lantern.html, about half a minute
node tests/run.js                       # all tests, about a quarter of an hour
```

The tests run both processors against each other, both compilers against each other, the file system with the power cut at random moments, the
JavaScript engine against Node, Python against CPython, and the browser against parts of the public web platform tests:

| Public tests | Passed |
|---|---|
| JavaScript (test262, every 12th file) | 3,519 of 3,520 |
| HTML parsing | 1,967 of 1,967 |
| Page layout | 888 of 905 |
| C (c-testsuite) | 220 of 220 |

These suites aren't part of the repository: `node tools/fetch-suites.js` gets them. Without them, three test programs fail, and the one for C has nothing to check.

## What it can't do

It is a real computer, but a small one. Moth shows many real pages well and will never be Chrome. Don't type passwords into it. The [guide](docs/GUIDE.md#known-limits)
has the honest list.

## Where to look

`host/` processor and devices · `toolchain/` and `tlw/` the two compilers · `os/` the system · `lib/` libraries and letters · `apps/` programs and games ·
`moth/` the browser · `flit/` the JavaScript engine · `cc/` the C compiler · `py/` Python · `chip/` the processor as a chip · `web/` the built-in internet · `relay/` the helper · `phone/` the Android app · `spec/` how everything is meant to work · `tests/`

## License

[MIT](LICENSE): use it, change it, pass it on, as long as the notice stays with it.
