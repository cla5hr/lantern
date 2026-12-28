<h1 align="center">Lantern</h1>

<p align="center"><b>A whole computer, built from nothing, in one web page.</b><br>
Its own processor. Its own programming language. Its own operating system.<br>Its own web browser, with its own JavaScript engine. Ten games. Even the letters.</p>

<p align="center"><img src="book/img/lantern.gif" width="768" alt="Lantern: the desktop, a terminal, two games and the web browser"></p>

<p align="center"><code>0 dependencies</code> &nbsp; <code>84,000 lines in its own language</code> &nbsp; <code>99 of 99 test programs pass</code> &nbsp; <code>1 HTML file, 7 MB</code></p>

<p align="center"><i>Built by Claude, an AI, from one person's wish. The <a href="book/lantern-book.pdf">book</a> tells how it went, mistakes included.</i></p>

<h3 align="center"><a href="https://cla5hr.github.io/lantern/">Try it now, in your browser</a></h3>

---

## Try it

Open **[cla5hr.github.io/lantern](https://cla5hr.github.io/lantern/)**. That's all. The first time it loads about 5 MB; nothing gets installed, and what you save stays in your browser.

To keep it, download `lantern.html` from the [latest release](../../releases/latest) and open it with a double click. That works without the internet too.

Then:

- Click the lantern at the bottom left and start something.
- Open the terminal, type `tlw new party`, open `party.tlw` in the editor and press <kbd>F5</kbd>. You have just compiled a program **on** the machine, with a compiler that is written in the machine's own language.
- Open the browser and go to `lantern.example`. Press the button. A second Lantern starts **inside** the first one.

<p align="center"><img src="book/img/finale.png" width="720" alt="Lantern running inside its own web browser"><br><i>The computer, running in its own browser, running in your browser.</i></p>

## What is in there

| Layer | Name | What it is |
|---|---|---|
| 🔥 Processor | **Wick** | An original 32-bit instruction set. One engine interprets it, a second one translates it to WebAssembly while it runs |
| 🕯️ Language | **Tallow** | A typed systems language. The compiler exists twice: in JavaScript, and in Tallow itself. Both make the same bytes |
| 🏠 System | **Hearth** | Programs side by side, memory, windows, and a file system that survives a power cut |
| 🦋 Browser | **Moth** | HTML, CSS, flexbox, grid, SVG, tabs, forms, frames, animations |
| ⚡ JavaScript | **Flit** | Classes, modules, generators, garbage collection, and a translator of its own for hot code |
| 🌍 Internet | | Fourteen small sites made for it, and real ones through a small helper |

Nothing here is a port. No library is used, no font, no icon set, no sound file.

## A look around

| | |
|---|---|
| ![Writing a program](book/img/editor.png) | ![The terminal](book/img/terminal.png) |
| ![Paint](book/img/paint.png) | ![The Music box](book/img/music.png) |
| ![The Dusk Courier, a newspaper in the built-in internet](book/img/courier.png) | ![A museum about the machine](book/img/museum.png) |

### Ten games

| | | |
|---|---|---|
| ![Vesper](book/img/vesper.png) **Vesper**: glide over an island at dusk | ![Holm](book/img/holm.png) **Holm**: keep an island dry for 28 days | ![Sootfall](book/img/sootfall.png) **Sootfall**: eight dark floors and one lamp |
| ![Neap](book/img/neap.png) **Neap**: jump, and steer the tide | ![Weather Jar](book/img/weatherjar.png) **Weather Jar**: a world in a glass | ![Thaw](book/img/thaw.png) **Thaw**: a solitaire of fire and frost |
| ![Taper](book/img/taper.png) **Taper**: a flame that lasts three steps | ![Glim](book/img/glim.png) **Glim**: a puzzle with moths | ![Bluster](book/img/bluster.png) **Bluster**: a duel of bellows, alone or for two |

...and **Lariat**: a spark that never stops, and loops of light.

## Read the book

[**The Lantern Book**](book/lantern-book.pdf) (PDF, 133 pages, made for printing on A4) explains the whole thing from the very beginning, for somebody who has never written a line of code:
what a number is to a machine, what a processor does, how a language becomes instructions, how windows, files and web pages work, and how all of this was built and tested.

<p align="center"><a href="book/lantern-book.pdf"><img src="book/img/pages.png" alt="Six pages of the book"></a></p>

## Real web sites, and games of your own

A web page can't open network connections, so a small helper does it. It needs [Node.js](https://nodejs.org) and nothing else.

```
node relay/relay.js                     # Moth can now open real web sites
node relay/relay.js --shelf FOLDER      # browser games and programs you have, each in a folder in FOLDER, in a window of Lantern
```

The release has all of this ready to use: unpack `lantern-to-go.zip` and start `lantern.cmd` (on a Mac or Linux: `sh lantern.sh`).

It listens on your own computer only, and refuses to reach into your home network. More in the [guide](docs/GUIDE.md).

## Build and test

```
node tools/build.js                     # everything into build/lantern.html, about 13 seconds
node tests/run.js                       # all tests, about 6 minutes
```

The tests run both processors against each other, both compilers against each other, the file system with the power cut at random moments, the
JavaScript engine against Node, and the browser against parts of the public web platform tests:

| Public tests | Passed |
|---|---|
| JavaScript (test262, every 12th file) | 3,519 of 3,520 |
| HTML parsing | 1,967 of 1,967 |
| Page layout | 888 of 905 |

These suites aren't part of the repository: `node tools/fetch-suites.js` gets them. Without them, the three test programs that need them fail.

## What it can't do

It is a real computer, but a small one. Moth shows many real pages well and will never be Chrome. Don't type passwords into it. The [guide](docs/GUIDE.md#known-limits)
has the honest list.

## Where to look

`host/` processor and devices · `toolchain/` and `tlw/` the two compilers · `os/` the system · `lib/` libraries and letters · `apps/` programs and games ·
`moth/` the browser · `flit/` the JavaScript engine · `web/` the built-in internet · `relay/` the helper · `spec/` how everything is meant to work · `tests/`

## License

[MIT](LICENSE): use it, change it, pass it on, as long as the notice stays with it.
