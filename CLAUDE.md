# Lantern

A whole computer in one web page, made from nothing: processor (Wick), language (Tallow), system (Hearth), browser (Moth), JavaScript engine (Flit), a compiler for C (`cc/`), Python (`py/`), programs and games.
Start with `README.md`; the technical side is in `docs/GUIDE.md`, the specifications in `spec/`, the rules for working on it in `spec/working.md`, what was tested when in `STATUS.md`.

## Commands

```
node tools/build.js                      # everything into build/lantern.html
node tools/tlw.js check build/all.tlw    # only looks for mistakes, a few seconds
node tests/run.js [words]                # all tests, or those whose name has one of the words: node tests/run.js web/ os/fs
node book/make.js                        # the book: book/text/*.md -> book/lantern-book.pdf (needs Chrome or Edge, and Python with pymupdf)
node relay/relay.js                      # helper for real web sites; prints the address to open
node relay/relay.js --shelf FOLDER       # the same, and lists the browser games and programs in FOLDER in the window "Porthole"
node tools/togo.js                      # build/lantern-to-go/: a folder for another computer, with an empty shelf
node tools/site.js                      # build/site/: the web site (index.html, sw.js, manifest, icons), which can be installed as an app (docs/phone.md)
node tools/apk.js --key FILE            # build/lantern.apk, the Android app; without --key signed with a key for tests only
node tools/cc.js run FILE.c             # a C program without the operating system; `cc` in Lantern's terminal is the same compiler
node tools/doom.js --fetch              # gets Doom's source and Freedoom, makes the two files to drop onto Lantern (doom/README.md)
node chip/boot.js --ms 5000 --shot d.png   # the processor as a chip, simulated: starts the real system, takes minutes (chip/README.md)
```

Node.js 20 or newer, no packages. The three `public` tests need `node tools/fetch-suites.js` first (it downloads about 280 MB); without it they fail, and that is all right.

## Rules

* Nothing from outside goes into the page: no libraries, fonts, pictures or copied code. `lantern.html` makes no requests by itself; what the web site needs more is put in by `tools/site.js` only. The one exception is the user's own choice in Tin Can to join somebody in another network.
* `toolchain/` and `tlw/` are the same compiler twice. Change both in one step; the `lang/self` tests compare their bytes.
* What comes in a link or over the wire is a stranger's: check every length, name and number, and never touch the visitor's own disk before they press Keep.
* The processor exists three times: `host/cpu.js` (the reference), `host/jit.js`, `chip/`. A new instruction goes into all three and into `spec/cpu.md`.
* `doom/` holds only our own few hundred lines between Doom and Lantern. Doom's text and data are fetched into `vendor/` and never committed.
* The same with Linux: `apps/burrow/` is the machine, Linux itself is fetched (`node tools/linux.js --fetch`) into `vendor/linux/`, never committed and not in the page. No test may need it.
* Python is written for Lantern, nothing in `py/` is copied from CPython. `tests/py/` holds what CPython 3.12 printed; only renewing that (`node tests/py/make.js`) needs a Python on this computer.
* Files in `host/` also run inside Lantern's own browser: plain, conservative JavaScript there.
* The helper in `relay/` listens on 127.0.0.1 only and refuses private addresses. Never loosen that.
* Commit messages: a few words, no "Co-Authored-By" lines.
* A release has four files, made from the tagged commit: `lantern.html`, `lantern-to-go.zip` (from `tools/togo.js`, with forward slashes in it), `lantern-book.pdf` and `lantern.apk` (from `tools/apk.js`, with the owner's real key, never the one for tests).
* The key of the Android app belongs to the owner and lies outside of this folder. Never put it into the repository, never make a new one in its place: phones take a newer app only with the same key. The address `https://lantern.localhost/` in `phone/app.smali` never changes either, the files of the users hang on it.
* The web address https://cla5hr.github.io/lantern/ shows the branch `gh-pages`: exactly the files that `node tools/site.js` makes from `build/lantern.html` of the release, all of them together (`sw.js` knows the check sum of `index.html`). Renew it with every release.
* No names, mail addresses or folder names of a person in any file.

---

# Porthole: the owner's games and programs in a window of Lantern

Porthole is for anything made for browsers: games, tools, whatever the owner of a computer has. Lantern brings none of it, and nothing in the repository may depend on a certain
one. A new computer starts with an empty shelf.

## How it works

Lantern doesn't run these things; it can't. The normal browser around Lantern runs them, and Lantern shows the page inside one of its windows:

```
Chrome
 ├─ Lantern            http://127.0.0.1:8930   relay/relay.js serves it
 │    └─ window "Porthole"  (apps/porthole.tlw: the list; it tells the kernel which page is to be seen, and where)
 └─ a frame laid exactly over that window (host/shell.js, onHole)
      └─ /~lantern/     http://127.0.0.1:8931, 8932, …   relay/outside.js serves each folder of the shelf on a port of its own, read-only
           └─ index.html or host.html of that folder, unchanged
```

One is open at a time. The X of the window asks, and leads back to the list.

## Put something on the shelf

1. Make a folder for it on the shelf, for example `~/lantern-shelf/chess`, **outside this repository**, with `index.html` or `host.html` directly in it. A first line in `name.txt` names it.
2. `node relay/relay.js --shelf ~/lantern-shelf`, open `http://127.0.0.1:8930/`, start Porthole from the launcher (lantern at the bottom left), choose. In a take-along folder: `lantern.cmd`.
3. `ports.json` on the shelf is written by the helper. What a thing saves lies in the browser and hangs on its port: never renumber or delete an entry, also not of something that is away.

`--game FOLDER` shows a single one without a list, always on the next port.

What can work: exports "for the web" of game engines, WebAssembly and WebGL ports, tools of one page. What can't: programs for Windows, and web sites that forbid being framed.
If something runs alone but not in Porthole, look for these in its scripts:

* `window.top` or `window.parent`: the top is Lantern here. Give it a first page of our own that answers instead.
* A test of its own address (`localhost` only, or its home site only). Here it is `127.0.0.1` with a port.
* It has to be served by a server that can do more than hand out files. Then it can't work: the helper only reads.
* New windows (`window.open`, `target=_blank`): the frame doesn't allow them.

## If something is wrong

| What you see | Where to look |
|---|---|
| It is not in the list | The black window says why: no `index.html` or `host.html` (often unpacked one folder too deep), or its port is taken. New folders are found when the helper starts |
| Porthole says there are none yet | Lantern was opened as a file, the helper runs without `--shelf`, or the shelf is empty |
| Black window | F12, Console. Things from other sites load without cookies in Chrome and Firefox, elsewhere only with permission. `relay/outside.js`, `open()` |
| Choosing a folder does nothing | Browsers refuse `showDirectoryPicker` in frames. `relay/outside.js`, `folder()`, puts a replacement there, read-only. If more of that interface is needed, extend it there |
| Keys go to Lantern, not to the page | Click into the picture. `host/shell.js`: `there`, `home`, `hole.kept` |
| No sound | Click into the picture once |
| Slow | Chrome's graphics acceleration is off: `chrome://settings/system` |
| Its saves are gone | Another browser, another port (`ports.json`), or the browser's data for `127.0.0.1` was cleared |
| Port 8930 is taken | `--port 9000`. The shelf keeps its ports |
| "ports.json is damaged" | Repair it by hand; the numbers matter |

In the picture: Ctrl+Alt+L gives the mouse and the keyboard back to Lantern. Ctrl+W closes the whole browser tab (the browser asks first): use F11.

After changes to the window: `node tests/run.js porthole web/outside web/relay`, then `node tools/build.js`, and try it in Chrome. The built-in browser of the Claude app can't hold the
pointer, and the helper refuses a page of the shelf to a tab that an extension opened: go through Lantern.

## Keep out of the repository

Games, ports, converted data, and notes about a certain game. `.gitignore` covers `shelf/` and some other names, but look at `git status` before every commit. Don't put them on a public server: the helper is
made so that only this computer can reach them.
