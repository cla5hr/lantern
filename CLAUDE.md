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
node relay/relay.js --shelf FOLDER       # the same, and lists the browser games and programs in FOLDER in the window "Porthole"
node tools/togo.js                      # build/lantern-to-go/: a folder for another computer, with an empty shelf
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

# Porthole: the owner's games and programs in a window of Lantern

Porthole is for anything made for browsers: games, tools, whatever the owner of a computer has. Lantern brings none of it, and nothing in the repository may depend on a certain
one. A new computer starts with an empty shelf. The last section is an example of one that took work.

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

Games, ports, converted data. `.gitignore` covers `shelf/`, `game/`, `vc/` and `vc-assets/`, but look at `git status` before every commit. Don't put them on a public server: the helper is
made so that only this computer can reach them.

## Example: GTA: Vice City on one laptop

Only for an owner who has the game and asks for it. On the laptop where this was done everything is in `~/vc`, and `~/vc/lantern.cmd` starts it. From the beginning:

1. **What is needed**: the original game files of the owner; Node.js; Docker, or Python and ffmpeg; and revcDOS by the DOS.Zone Team. The repository `Carter54git/revcdos` on GitHub has the
   converter, and its release `v9` has `vc-sky-9.zip` (2.6 MB). The publisher has had this code taken down before, so whether to use it is the owner's decision; leave the download to them.
2. Unpack the zip into `~/vc/port`. Convert the data into `~/vc/shelf/vice-city/vc-assets/local`: with the port's Docker image (its README), or with `~/vc/tools/convert.py GAME OUT`, which
   does the same without Docker. An `.adf` is an mp3 with every byte XOR 0x22; name the encoder (`libmp3lame`), or ffmpeg may take one that refuses 12 kHz.
3. Make `audio/sound.cache`, the length of every track. The port's converter forgets it, and the game stops with "remainder by zero". The engine writes a right one itself if
   all files of `audio/` are in its memory at the start, once.
4. Make our page: `node ~/vc/tools/make-page.js ~/vc/port ~/vc/shelf/vice-city`. The port's own `host.html` can't work in Porthole: `game.js` asks `window.top` for its files, and
   `index.html` leaves for dos.zone unless its address begins with `localhost`. Ours fetches the files from `vc-assets` through the helper, so nobody has to choose a folder.

Played in Chrome on 24 December 2026: new game, cutscenes, walking, driving, police, saving at the hotel, loading after a reload, a maximised window. Sound comes out of the engine; nobody
has judged it by ear. Not tried: real full screen (Chrome refused it to a remote-controlled tab), cloud saves, a gamepad.

* Its port is 8931 in `ports.json`: the saves hang on it.
* The mouse turns the camera in cars only with `FreeCam=1` in the settings (`vcsky.revc.ini` in localStorage). `make-page.js` switches it on. Mods for the Windows game (.asi) can't work here.
* Without graphics acceleration 78 frames a second in the small window, 22 maximised.
* The authors want three things kept: credit with a link to dos.zone/revcdos, cloud saving switched on, their logo in the menu.
