# Lantern

A whole computer in one web page, made from nothing: processor (Wick), language (Tallow), system (Hearth), browser (Moth), JavaScript engine (Flit), programs and games.
Start with `README.md`; the technical side is in `docs/GUIDE.md`, the specifications in `spec/`, the rules for working on it in `spec/working.md`, what was tested when in `STATUS.md`.

## Commands

```
node tools/build.js                      # everything into build/lantern.html
node tools/tlw.js check build/all.tlw    # only looks for mistakes, a few seconds
node tests/run.js [words]                # all tests, or those whose name has one of the words: node tests/run.js web/ os/fs
node book/make.js                        # the book: book/text/*.md -> book/lantern-book.pdf (needs Chrome or Edge, and Python with pymupdf)
node relay/relay.js                      # helper for real web sites; prints the address to open
node relay/relay.js --game FOLDER        # the same, and shows a browser game from FOLDER in the window "Porthole"
```

Node.js 20 or newer, no packages. The three `public` tests need `node tools/fetch-suites.js` first (it downloads about 280 MB); without it they fail, and that is all right.

## Rules

* Nothing from outside goes into the page: no libraries, fonts, pictures or copied code. `lantern.html` makes no requests.
* `toolchain/` and `tlw/` are the same compiler twice. Change both in one step; the `lang/self` tests compare their bytes.
* Files in `host/` also run inside Lantern's own browser: plain, conservative JavaScript there.
* The helper in `relay/` listens on 127.0.0.1 only and refuses private addresses. Never loosen that.
* Commit messages: a few words, no "Co-Authored-By" lines.
* No names, mail addresses or folder names of a person in any file.

---

# The owner's game in a window of Lantern

This is the job on this laptop: the owner wants to play **their own copy of GTA: Vice City** inside Lantern, in the window called Porthole. Their original game files are on this
laptop. Ask where, if you can't tell.

## How it works

Lantern doesn't run the game; it can't. The normal browser around Lantern runs a browser port of it, and Lantern shows that page inside one of its windows:

```
Chrome
 ├─ Lantern            http://127.0.0.1:8930   relay/relay.js serves it
 │    └─ window "Porthole"  (apps/porthole.tlw tells the kernel where it is)
 └─ a frame laid exactly over that window (host/shell.js, onHole)
      └─ /~lantern/     http://127.0.0.1:8931   relay/outside.js serves the game's folder, read-only
           └─ host.html, the port's own page, unchanged
```

## What is needed

1. **Node.js** 20 or newer, and **Docker** (only for converting the data).
2. **The port**: revcDOS by the DOS.Zone Team. It is not in this repository, and must not be added to it. The owner gets it: the repository `Carter54git/revcdos` on GitHub has the converter, and its
   release `v9` has `vc-sky-9.zip` (2.6 MB) with `host.html`, `index.html`, `index.js`, `index.wasm`, `game.js`. The publisher has had this code taken down before, so whether to use it is the owner's decision; leave the download to them.
3. **The original game files** of the owner.

## Steps

1. Make a folder **outside this repository**, for example `~/vc`. Unpack `vc-sky-9.zip` into `~/vc/game`, so that `host.html` lies directly in it. Put a line with the name for the window into `~/vc/game/name.txt`.
2. Convert the data, in the folder of the port's repository (its README has the details):
   ```
   docker build -t revcdos-compile .
   docker run --rm -v "PATH_TO_THE_GAME:/input" -v "PATH_TO_VC/data:/output" revcdos-compile /input /output
   ```
   Unpack the `output.zip` it makes. The port asks for the folder named `vc-assets`.
3. Start it: `node relay/relay.js --game ~/vc/game`. It prints the address of Lantern, `http://127.0.0.1:8930/`.
4. **Try the port alone first**: open `http://127.0.0.1:8931/host.html` in a tab of its own, choose `vc-assets`, see whether the game starts. If it doesn't work there, Lantern has nothing to do with it.
5. Then open `http://127.0.0.1:8930/`, start Porthole from the launcher (lantern at the bottom left), press Open, choose `vc-assets` again.

In the picture: click to play. Ctrl+Alt+L gives the mouse and the keyboard back to Lantern. Ctrl+W closes the whole browser tab (the browser asks first): use F11.

## What is known, and what isn't

Tried in Chrome with a small stand-in (`tests/host/porthole`): graphics card (WebGL 2), shared memory, keys, clicks, holding the pointer, choosing a folder, parts of files, saving in the browser,
moving, covering, closing. **Never tried with the real port.** Nobody here has seen the inside of its `host.html`; only its README was read. That README says:

* `host.html` puts `index.html` into a frame and talks to it with `postMessage`.
* `Module.initFS` in `game.js` has to fill the game's file system with the files named in `preload_files.list` (about 50 MB at the start).
* `Module.getAsyncUrl` has to give an address for every further file the game asks for.
* The authors want three things kept: credit with a link to dos.zone/revcdos, cloud saving switched on, their logo in the menu.

## If something is wrong

| What you see | Where to look |
|---|---|
| "There is no host.html or index.html in ..." | The zip was unpacked one folder too deep |
| Porthole explains itself instead of offering "Open" | Lantern was opened as a file, or the helper runs without `--game` |
| Black window | F12, Console. Pages in the frame must be allowed by `Cross-Origin-Embedder-Policy: require-corp`: something loaded from another server without permission is blocked. `relay/outside.js`, `COMMON` |
| Choosing the folder does nothing | Browsers refuse `showDirectoryPicker` in frames. `relay/outside.js`, `folder()`, puts a replacement there, read-only. If the port uses more of that interface, extend it there |
| It asks for the folder every time | Normal: browsers forget such permissions. Better: serve `vc-assets` through the helper and answer `initFS` and `getAsyncUrl` from it, in a host page of our own. Read the port's `host.html` first |
| Keys go to Lantern, not to the game | Click into the picture. `host/shell.js`: `there`, `home`, `hole.kept` |
| No sound | Click into the picture once |
| Port 8930 is taken | `--port 9000`; the game then gets 9001 |

After changes to the window: `node tests/run.js porthole web/outside web/relay`, then `node tools/build.js`, and try it in the browser.

## Keep out of the repository

The game, the port, the converted data. `.gitignore` covers `game/`, `vc/` and `vc-assets/`, but look at `git status` before every commit. Don't put the game on a public server: the helper is made so that only this computer can reach it.
