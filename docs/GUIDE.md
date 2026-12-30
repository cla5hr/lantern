# Lantern, the guide

The technical side: what is where, how to build and test it, how the layers fit, and what it can't do. The [front page](../README.md) is shorter.

A complete computer that lives in one browser tab, made from nothing: its own processor, programming language and compiler,
operating system, programs, games, web browser and JavaScript engine. All of it is one HTML file that makes no outside
requests by itself.

| Layer | Name | Where | Made in |
|---|---|---|---|
| Processor, 32 bit, original instruction set | Wick | `host/cpu.js` (interpreter), `host/jit.js` (translator to WebAssembly) | JavaScript |
| The same as a real chip | | `chip/` | Verilog |
| Machine around it: screen, disk, sound, network | | `host/machine.js`, `host/shell.js`, `host/net.js` | JavaScript |
| Language and compiler | Tallow (`.tlw`) | `toolchain/` in JavaScript; `tlw/` with `bin/tlw.tlw`, the same compiler in Tallow, which runs on the machine; libraries in `lib/` | JavaScript, Tallow |
| Compiler for C | `cc` | `cc/`, `bin/cc.tlw`; its library in `share/c/` | Tallow, C |
| Operating system | Hearth | `os/`, tools in `bin/` | Tallow |
| Desktop, programs, games | | `apps/`, `lib/ui.tlw` | Tallow |
| Web browser | Moth | `moth/`, `apps/moth/` | Tallow |
| JavaScript engine | Flit | `flit/` | Tallow |
| Built-in internet | | `web/`, `host/sites.js` | HTML |
| Helper for live web sites and for games of your own | | `relay/` | JavaScript (Node) |
| The Store and its shelf | | `apps/store/`, `host/store.js`, `lib/pack.tlw`, `lib/shelf.tlw`, `store/`, `tools/store.js` | Tallow, Python, JavaScript |
| The app for phones | | `phone/`, `host/app.js`, `tools/site.js`, `tools/apk.js` | JavaScript, Android's assembly language |

## Use it

Open `build/lantern.html` in a current browser (Chrome, Edge, Firefox or Safari, on a computer or a phone). Nothing has to be installed. Files you save stay in that browser, on that
address: a copy of the page opened from somewhere else starts with an empty disk.

* The lantern at the bottom left opens the launcher, and so does Ctrl+Space; type to find programs, files, settings, words inside your texts, pages of the built-in internet, or the answer to a sum.
  Small mistakes in typing are forgiven. On the bare desktop you can simply start to type.
* `help` in the terminal lists the commands.
* Twenty programs and twelve games are there, and Laurels, which keeps the results of the games.
* **Write a program on the machine itself:** `tlw new party` in the terminal makes one with a window; open it in the editor and press F5.
  The tutorial is at `almanac.example/tutorial.html` in Moth.
* **Linux in a window:** open Burrow (typing "linux" finds it) and do what its first page says; see [below](#linux).
* **Thrown away by mistake?** Ctrl+Z in Files takes back the last steps, and the wastebasket keeps what was deleted for 30 days. Only `rm` in the terminal and Shift+Delete delete at once.
* **Colours and wallpapers:** right click on the desktop, or Settings. There are eight sets of colours for all windows, light and dark, and one of your own; the dark ones can come by themselves in the
  evening. Six of the wallpapers move: snow, fireflies, rain, northern lights, clouds, sparks. They rest while a window covers all of them.
* **Game controllers:** connect an Xbox, PlayStation or similar controller to your computer and press one of its buttons. Browsers tell of it only then. The left stick moves the pointer, A clicks, Start
  opens the launcher; in games the buttons are the game's own, and "How to play" lists them. Settings, Controllers shows what arrives. Two controllers are two players in Bluster.
* Drop files from your computer on the window to bring them in; `give` in the terminal, or the menu in Files, takes them out again.
* **Send a program to a friend:** "Share as a link…" in the Editor (menu File) or in Files (right click), or `share party.tlw` in the terminal. The link is then
  on the clipboard. The whole file is inside it, so nothing is uploaded and nobody needs an account; for the same reason it can't be taken back. Texts, pictures and tunes work as well.
* **More programs:** open the Store. On the web site, in the Android app and with the helper it asks for its list when you open it, and for a program when you press "Get". A page that was opened as a file has no way out; there, and everywhere else, drop a package
  (`NAME.pack`) on the window. What you got stands in the launcher; "Yours" in the Store removes it again and asks whether what it kept goes, too.
* **Give your own to others:** "Make a package…" in the Editor or in Files asks for a name, a few words and a picture, and makes one file, or a link if it is small. To put it on the shelf for everybody, see [store/README.md](../store/README.md).
* **A package from somebody else** is shown first, with its text. "Try it in a visit" runs it in an empty Lantern of its own while yours sleeps; "Keep it…" puts it into yours.
* **Open such a link,** and you are a visitor: a strip at the top of the page says so. The Lantern below it is an empty one, not yours. You can read what was sent, run it, and
  "Keep the file" puts it into Downloads in your own Lantern. Nothing is started unless you say so.
* **Build your own road for Switchback:** "Build your own road" on its first page, or "Your own roads" where the road is chosen. Press on the map and pull a line down the mountain: that is a road already, and you can ride it at once. Then pull its points about, on the map and in the side view
  below, which has the heights; "+" at the end makes it longer. On the right you say what a stretch looks like (a village, a wood, a cliff, a bridge, a tunnel, ice…), what time of day it is, and what grows there. "Ride" starts at the point you have chosen, "Fly" shows it from above, Escape brings you back, Ctrl+Z or Z takes back.
  If a bend is too tight or a slope too steep, the line at the bottom says so, and "Smooth this" mends it. The times for the medals come from the game's own drivers, who try the road out while you build. Roads are kept by themselves, as small files in the folder Roads.
* **Send a road to a friend:** "Send…" in the workshop makes a link that holds the whole road, short enough for any chat; the file itself (`.road`) works as well. In a race through Tin Can whoever invited can choose one of their own roads: the others get it before the start, and "Keep the road" puts it on their own shelf.
* **Join a friend's Lantern:** open Tin Can and choose "Invite somebody in the same house" (you share one Wi-Fi) or "somewhere else". You get a link; send it by mail or chat. Your friend
  opens it, says "Join", and gets a code to send back to you; paste it into Tin Can, and you are joined. Now you can write, send files up to 16 MB, draw on one sheet, play
  against each other, and race down the mountain together in Switchback, all six at once. Whoever invited can invite up to four more, each with a link of their own; then everybody hears everybody, through the browser of the one in the middle. No account, no server in between, nothing is kept. Both pages have to stay open. If your friend has Lantern open already, the link can be pasted into Tin Can there.
* **Talk to each other:** in Tin Can press "Talk" (or Ctrl+M). Your browser asks for the microphone, and only then. The others see that you would like to talk and can talk, or only listen. As long as your microphone is open there is a red sign at the upper edge of the page; one press on it mutes you.
  Tin Can shows who speaks, and has a slider for how loud you hear each of them. Closing Tin Can closes the microphone. Headphones are best when several people talk.
* **Show your screen, get help:** "Show…" in Tin Can shows the whole screen of your Lantern to one friend or to all. Nothing else of your computer is seen. A red strip above the screen says who sees it, with "Stop". If you like, one of them may use your mouse and keys: you are asked each time, your own mouse always wins, and Esc ends it.
  They can do everything in your Lantern then, as if they sat there: read, change and delete your files, and send them to themselves. Nothing outside of it: not your computer's own files, not its clipboard, not your microphone, not the internet. Allow it only to people you would also let sit at your desk.
* **Carry on elsewhere:** "Carry on" in the launcher freezes the whole computer as it is, with open windows, half-written text and a running game, into one file (about 9 MB; more with many windows or a large game). Take the file to another device, a phone for example, drop it on the Lantern there
  or choose "Open a frozen computer", and it goes on where it stood. Over there it is a visit first: the strip at the top says so, what that Lantern had before rests untouched, and "Back to my own" returns to it. "Make it mine…" puts the visitor in its place; the old one is put aside, and "Bring back the one from before"
  gets it again. If two Lanterns are joined by Tin Can, "Computer…" there sends it straight over. The file holds everything, your files and what is open, and is not locked: give it only to people who may see that.
* **Turn it back:** something deleted, spoilt, lost? Hold Ctrl+Alt+Z and watch the last minutes run backwards; let go, and the computer goes on from there, files and all. Tapped only, the keys show a strip of pictures to choose from; so does "Turn it back" in "Carry on" and in the menu of the bar (right click). "Undo" returns
  to where you were. What was sent to a friend or saved outside stays as it is. "Carry on" also switches this off.
* Moth starts at Wickfinder, the search page of the built-in internet. Alt+T, Alt+W and Alt+N open and close tabs and windows:
  the usual Ctrl+T, Ctrl+W and Ctrl+N belong to the browser around it, and Ctrl+W closes the whole computer.
* **The computer inside the computer:** open `lantern.example` in Moth and press "Switch on the one inside". Moth loads the page
  you are looking at, and a second Lantern starts in it, on the plain interpreter, in about ten seconds.
* Add `?interp` to the address to run without WebAssembly. Everything works, more slowly.
* The browser's zoom (Ctrl and +) makes everything larger if it is too small for you.
* **On a phone or tablet** a tap is a click, holding a finger still is the right button, and lists, texts and web pages move with the finger. A tap on a text field brings the keyboard.
  Windows fill a small screen. When the screen gets smaller, a window that doesn't fit any more is pulled in, and goes back when there is room again. Games that need keys, and the terminal, show buttons for them; turn the phone and they move to the sides.
* **As an app:** the web site can be installed, on Android, on an iPhone and on a computer, and then starts without the internet, too. For Android there is also a file, `lantern.apk`. [phone.md](phone.md) says how, and where
  your files are then.

## Write a letter

Writer is in the launcher; typing "letter" finds it, too. A new text is an empty page; "New…" in the menu File has four that are begun already: a letter, a report, an invitation and a list.

* **Kinds of paragraphs.** The first box in the bar says what a paragraph is: text, title, heading, quote… "Styles…" in the menu Format changes how a kind looks, and with it every paragraph of that kind. If your headings are headings,
  "Contents" in the menu Insert makes a table of contents that stays right by itself.
* **Lists** begin by themselves: write `- `, `1. ` or `[] ` at the start of a line. Tab goes one step deeper, Shift+Tab back; Enter in an empty line ends the list. A click ticks a box.
* **Pictures** come from the menu, from the clipboard (copy in Paint, paste here), from Files, or by dropping one on the window. Click it and pull its corner to scale it. **Tables** come from the menu or out of Tally; pull the lines between the columns, and Tab
  goes to the next cell. The menu Table is there while you are in one.
* **Pages** are A4 or Letter, upright or sideways: "Page…" in the menu Format, with margins, page numbers, and lines for the top and the bottom of each page. In a narrow window, on a phone for instance, Writer shows only the text; the sign with the lines at the lower edge changes between the two.
* **Hebrew, Arabic and other texts from the right** begin at the right by themselves. The arrow keys go where they point.
* **Finding:** Ctrl+F, and Ctrl+H to replace. The search of the launcher looks into your texts as well and opens them at the place.
* **Files** end in `.leaf`. For others, the menu File makes a PDF, a `.docx`, a web page, Markdown or plain text; Writer opens the last four of these, too, and tells you if something could not be taken along.
  When it saves such a text, it makes a `.leaf` file and leaves yours as it was.
* **Printing** is not possible from inside the page. "Print…" gives your computer a PDF, which it can print; it looks just like the pages in Writer.
* **If the light goes out,** Writer keeps a copy of unsaved work, a few seconds old, and offers it the next time you open it.

## Find a mistake: pause and look inside

A program does what is written, not what was meant. The Editor can stop it in the middle and show what it has in its hands at that moment. It works for
Tallow, Python and C.

Try it with a program that is wrong on purpose. Open `/sys/share/tallow/examples/jars.tlw` in the Editor and press F5: five jars of pebbles, and the crown,
meant for the fullest one, stands on the last. Close it, then:

1. Click beside line 24, left of its number. A red dot appears: the program will pause there.
2. Press F5. It stops before line 24, and beside the text you see the variables: `here` is 9, `most` is 0.
3. Press F7 to carry out one line, and again. What has just changed is marked. With F5 it runs on to the red dot, for the next jar.
4. `here` is 31 now. But `most` is still 0, and stays 0, whatever comes. So every jar looks fuller than the fullest one so far. Nobody ever writes `most = here;`.

That line belongs under `best = i;`. Now click to the right of the last jar. The program crashes, and the Editor opens at the very line, with the reason in
plain words and all variables as they were.

| | |
|---|---|
| F5 | run, or go on until the next red dot; with Shift: end it |
| F7 | one line; if nothing runs yet, begin and pause at the first line; if it runs, pause it now |
| Shift+F7, Ctrl+F7 | into the function that is called; on until this function is over |
| F9, or a click beside the line | a red dot, or away with it |
| Shift+F9, or a right click there | pause only when something is true, such as `i == 10` |
| Ctrl+F9 | run until this line |

The same things are in the menu Run and, while it is paused, as buttons above. Things with parts open with a click. Point at a name in the text to see what it is
worth, or ask in the field "What is … ?": `jars[1].pebbles * 2`. "How it came here" lists the functions that called each other; click one to look at its variables. The window of the paused
program stays visible, with two bars in its title; it just doesn't answer. Lines you change meanwhile count when you run it again.

One step deeper: "Machine" shows the instructions that the processor carries out for this line, its registers and the memory, and goes on by a single instruction.

A program that is running already can be looked into as well: choose it in Monitor and press "Look inside". Only your own programs, not those of the system. One in Tallow
or C shows its variables there if it was built with `tlw build --look` or `cc build --look`. In the terminal, `look jars.tlw` does all of this without a mouse.

## Build it

Needs Node.js 20 or newer and nothing else.

```
node tools/build.js          # compiles everything into build/lantern.html
node tests/run.js            # all tests, one line each; words after it pick some, for example: node tests/run.js web/ os/fs
node tools/boot.js --shot build/x.png -e "h.wait(2000)"      # starts the machine without a browser and takes a picture
node tools/tlw.js run FILE.tlw                                # runs one Tallow program without the operating system
node tools/cc.js run FILE.c                                   # the same for one C program
node tools/togo.js                                            # makes build/lantern-to-go/, a folder to take to another computer
node tools/site.js                                            # makes build/site/, the web site that can be installed as an app
node tools/store.js check                                     # checks the programs in store/, which site.js puts beside the page
node tools/apk.js                                             # makes build/lantern.apk, the app for Android, with a key for tests
```

Where to begin reading, if you know C: the tutorial (`share/tallow/tutorial.txt`), `spec/language.md`, a small tool (`bin/wc.tlw`), the core
library (`lib/core.tlw`), a window (`share/tallow/examples/clock.tlw`), then `spec/os.md` with `os/kernel.tlw`, `spec/web.md` with `moth/page.tlw`
and `spec/flit.md` with `flit/engine.tlw`.

## Real web sites

A page in a browser can't open network connections. Something around it has to:

| Lantern runs | Real web sites |
|---|---|
| as the Android app | yes, the app opens the connections ([docs/phone.md](phone.md#real-web-sites)) |
| through the helper below, on a computer | yes |
| as a file or web page in a browser, also when installed from there | no |
| on an iPhone or iPad | no, there is no way: only web pages can be installed there |

Moth's start page and Settings, About, say which it is. On a computer a small helper program does it:

```
node relay/relay.js
```

It prints an address such as `http://127.0.0.1:8930/`. Open that instead of the file and type any address into Moth. Stop the
relay with Ctrl+C when you are done; nothing else starts it. It listens on this computer only, serves only the page that
carries its random key, checks who is asking, looks names up itself, refuses private and local addresses and everything in the network
this computer is part of, connects only to ports 80 and 443, and checks certificates. A page may be 16 MB, a download 64 MB. It stores and logs nothing. Sites see a request that names neither you
nor Lantern.

Because the address differs from the file's, Lantern has another, empty disk there.

## Your own games and programs, in a window

The helper can also show something Lantern can't run itself: games and other programs made for browsers that lie in folders of your computer.

```
node relay/relay.js --shelf FOLDER
```

`FOLDER` is a shelf: every folder in it holds one such thing, `index.html` or `host.html` and everything that belongs to it. It is called like
its folder, or as the first line of a file `name.txt` in it says. Open Lantern at the address the helper prints, start "Porthole" and choose from
the list. The browser around Lantern runs it, with the graphics card, and lays it into the window. Click into the picture to use it; Ctrl+Alt+L
gives the mouse and the keyboard back, and the X of the window leads back to the list. One is open at a time. New folders are found when the helper starts.

The files stay where they are and are only read. Each thing gets an address of its own (a port, kept in `ports.json` on the shelf), so it can touch
neither Lantern nor the others, and nobody but this computer can reach it. What browsers save for it hangs on that address: leave `ports.json` where it is.
What it does with the internet is its own affair; in Chrome and Firefox, fonts, scripts and pictures from there work. Nothing comes with Lantern: a new shelf is empty.

For a single one, `node relay/relay.js --game FOLDER` with its own folder (another first page: `--start PAGE.html`, another name: `--name`).

## C programs, and Doom

`cc` in the terminal compiles C, on the machine itself: `cc run hello.c`, or open the file in the editor and press F5. It knows C99 and what is
common of C11, with a complete library, windows, keys and sound (`lantern.h`; `/sys/share/c/examples/pond.c` shows how). What it can
and can't do stands in `spec/c.md`.

It is good enough for Doom. The game is not in this project; `node tools/doom.js` makes it out of its free source, and
[doom/README.md](../doom/README.md) says step by step how to get and play it, also for somebody who has never done such a thing.

## Python

Python in the start menu, or `python` in the terminal, gives a prompt; `python hello.py` runs a program, and F5 in the editor does the same for a `.py` file. It is Python 3 written for
Lantern, with the usual modules and with `turtle` for drawing; `/sys/share/python/examples` has some programs to begin with. What it has and how it
differs from the Python everybody else has stands in `spec/python.md`.

## Linux

Burrow is a small RISC-V computer inside Lantern, with 64 MB of memory, a clock and a line for text. On it runs a real Linux 6.1, made by the project mini-rv32ima-images on GitHub. It isn't part of Lantern and
not in this repository; you fetch it once:

1. Open Burrow, press "Copy the address", and open that address in a new tab. A zip file of 1.5 MB arrives.
2. Drop it on Burrow's window, or press "Choose the file…". Burrow checks that it is the right one and keeps it in `/home/Burrow`.

It logs in by itself. "Put a file in…" and "Get a file out…" carry files between Lantern and Linux, 24 MB at most, while the shell waits at an empty line. Closing the window asks whether Linux should sleep; then it
goes on at the same place next time. After "Switch off" its files are gone, because it has no disk. In Lantern's terminal, `linux 'uname -a'` runs one command, and `ls | linux 'wc -l'` sends it something.

There is no network, no picture and no floating point in it, and a program that is running doesn't notice when the window changes its size. `spec/linux.md` has the details, also the one mistake
of that Linux that Burrow works around.

## How the layers fit

1. `host/main.js` unpacks the kernel and the system disk from the page and starts a `Machine`: 256 MB of memory in one typed
   array, a processor, and devices behind numbered ports. The translator turns hot code into WebAssembly while it runs; the
   interpreter does exactly the same, step for step (`tests/cpu`).
2. The kernel (`os/kernel.tlw`) starts programs, hands out memory and time slices, reads the system disk, keeps the
   user's disk with a journal, and draws the windows (`os/wm.tlw`). The page saves the user's disk in the browser's IndexedDB.
3. Programs are `.lx` files on the system disk. They talk to the kernel through system calls (`spec/os.md`), draw with
   `lib/gfx.tlw` and build their windows from `lib/ui.tlw`.
4. Moth fetches a page (`moth/http.tlw`), parses it (`html.tlw`), works out styles (`css*.tlw`, `style.tlw`), lays it out
   (`layout*.tlw`), paints it (`paint*.tlw`), and runs its scripts in Flit through the bindings (`bind*.tlw`).
5. Addresses ending in `.example` are answered by `host/net.js` inside the page itself; others go through the relay or the
   Android app, if there is one.

The specifications are in `spec/`: `cpu.md`, `language.md`, `c.md`, `python.md`, `os.md`, `web.md`, `flit.md`, `solid.md` (3D), `linux.md`, `leaf.md` (the files of Writer); `working.md` holds the rules for working on this project. `STATUS.md` says what was tested when.

## The chip

`chip/` holds the processor a second time, as a description of a real chip in Verilog, with a computer around it (memory, screen, card, timer, input). In simulation
it starts the same Hearth from a card and draws the same desktop, checked instruction by instruction against `host/cpu.js`. Nobody has tried it on a real board yet.

* `node chip/boot.js --ms 5000 --shot desk.png` switches it on. It needs only Node, and some minutes. `--beside` runs the reference beside it.
* `node tests/run.js chip/` runs its tests: every instruction, random programs, floats, traps, Tallow programs, the first steps of the real system.
* `chip/README.md` explains it for people who never saw such a thing; `chip/synth.md` says how large and how fast it would be on an FPGA of the kind ECP5-85F.

## Tests

`node tests/run.js` runs everything: both processors against each other on random programs; the compiler on a growing set of
programs, wrong programs and random programs checked against a small reference; the one for C in the same way; the kernel, file system (with power cuts at
random points), shell, programs and games by driving the real machine; Flit against Node on the same scripts; the browser's
parts one by one and together.

Four public test suites are used as well, three of them in part. They are not included: `node tools/fetch-suites.js` downloads the exact versions
named in `tests/suites/versions.json` into `vendor/` (about 280 MB on disk). They are never part of the page. Results are in `STATUS.md`.

## Known limits

* **One tab, one computer.** Two tabs with the same page would share one stored disk. Only the first one saves; the second says so.
* **Programs share one address space.** The language's checks and the kernel keep them apart, not the processor. A program written
  to attack the others on the same machine could do so. None of them can leave the page: the translated code can only touch
  the machine's own memory.
* **Links hold one small file:** up to 256 KB, and 48 KB packed; long pictures and most tunes from outside are too large. Up to about 2,000 letters get
  through nearly every chat program, the example programs take 300 to 2,400. Beyond 8,000 many programs cut them; Lantern says how long a link is, and says so when one arrives cut. A
  program that imports files of your own does not run at a friend's.
* **A visit protects your Lantern, a kept program does not.** What you keep and then start in your own Lantern can reach all files there, like every program. Read it first, or know whom it comes from.
* **The Store has no walls either.** A program from it can do what every program can: read and change all your files. On the list is only what somebody has read, and that is all the safety there is; a package from elsewhere had nobody but you. The check sums on the list find damage, not a web site in wrong hands.
* **Not every network lets two browsers join.** Many company and mobile networks don't, and Lantern has no server that could step in; after 40 seconds Tin Can says so. In the same house both have to be on the same
  Wi-Fi, and guest networks often keep their devices apart. Each invitation is good for one friend and one time, and shouldn't wait too long: Firefox gives up after a while and then shows a new code.
* **Who joins learns your address,** as every web site does, and the invitation contains it. "Somewhere else" also lets your browser ask a server of Google and one of Cloudflare how that address looks
  from outside. Lantern asks nobody anything before you choose this. Send the link and the code by a way you trust: whoever carries both could exchange them and sit in between. Say yes only to people you know: Tin Can checks all that comes in, but it can't know what is in a file that you take and open.
* **Talking and showing need Lantern 1.4 on both sides,** and in a group also in the middle. Tin Can says so when a Lantern is older; load the page again there. A page that was opened as a file asks for the microphone each time, and some browsers don't allow it there at all. A tab in the background
  still carries voices, but the screen it shows comes slowly. A game or a film on a screen that is shown arrives at a few pictures a second: this is made for windows and letters.
* **Six people at most,** and the browser of whoever invited passes everything on: that person could read it with a changed Lantern, and when they leave, all are apart. Bluster and Chess are for two; Switchback is for up to six,
  and whoever invited opens the race, chooses the road and starts it. A tab in the background is slowed down by the browser: files then take longer, a match waits, and in a race the moth steers for you.
* **A frozen computer is a copy, not a link:** what you do on one device afterwards doesn't reach the other. Its lines are cut: a page that was loading, Tin Can, Porthole and Linux's network begin anew. A Lantern that is older than the file refuses it and says so.
* **Turning back needs memory:** up to 128 MB for the last minutes, less on phones, and none on devices with 2 GB or without WebAssembly. With very much open at once (Linux, or many large pages) it reaches back less far, or not at all.
* **Moth is a small browser.** It shows many real pages well, but not web applications that need everything a current browser
  has. No video, service workers or fonts from the net.
* **WebAssembly and WebGL** work in Moth (try the lantern and the race at `playground.example`), but there is no graphics card behind them: Moth works out every pixel by itself. Small scenes turn smoothly;
  a big game made for a graphics card will be very slow or run out of memory. WebGL 2 is missing.
* **Letters:** Latin, Greek, Cyrillic, Arabic, Hebrew, the main scripts of India, kana, Hangul, about 1,800 Chinese characters and the usual emoji are
  drawn; anything else shows as a box with its number. The editor shows Arabic and Hebrew in the order they are stored.
* **Security of Moth:** same-origin rules, cookie rules and certificate checks are there and were tested against hostile pages, but not the
  way a real browser is. X-Frame-Options and Content-Security-Policy are ignored. Don't enter passwords in it.
* **Sound** needs a click first, as in every web page.
* Without WebAssembly large pages and some games are slow. Switchback then draws a smaller, coarser picture.
* **Roads of your own** can be 300 m to 3.2 km long, with up to 96 points and three short cuts; the land around them may be 1.9 km wide. Races through Tin Can need Lantern 1.4 on all sides, on every road: otherwise the game says "Your Lanterns are of different ages", and loading the page again helps.
