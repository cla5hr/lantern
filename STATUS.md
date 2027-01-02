# Status

Updated 2026-12-30.

## In short
- Everything in the README works and was seen in a real browser, except the chip, which exists only in simulation. Last complete run, 2 January: `node tests/run.js`, 220 of 221 test programs in 726 s; the one left, `suites/fetch`, stumbled over a virus scanner that held a folder, now tries again, and passes.
- Not tried: sound by ear, a real phone (neither the page nor the Android app), a real game controller, a real Safari, two Lanterns in two different networks, the chip on a board.

## Version 1.4 (30 December): the Store, Writer, look inside, WebAssembly, carry on, own roads
- **Carry on, turn back** (`host/freeze.js`, calls 98 and 99): the whole running computer in one file, or sent to a friend; Ctrl+Alt+Z runs the last minutes backwards.
- **Tin Can**: talk, show the screen, let a friend use mouse and keys after a question (calls 102 to 105). Both sides need 1.4.
- **Look inside** (`os/look.tlw`, `lib/look.tlw`, calls 106 to 109): red dots, one line at a time, variables, for Tallow, C and Python; in the Editor, in Monitor, and as `look` in the terminal.
- **WebAssembly and WebGL** in Moth (`flit/wasm.tlw`, `spec/flit.md`; `moth/gl*.tlw`, `spec/web.md`). Checked against Node with random and damaged modules.
- **The Store** (`apps/store/`, `store/`, calls 110 to 113): ten programs, each can be tried in an empty Lantern of its own first. The web site has to carry the folder `store/`.
- **Writer** (`apps/writer/`, `spec/leaf.md`): pages, styles, lists, tables, pictures, footnotes, contents; PDF and .docx. All four templates were opened in the real Microsoft Word: no complaint, 1, 2, 1 and 1 pages.
- **Roads of one's own** in Switchback (`apps/switchback/shop.tlw`, `mend.tlw`, `plan.tlw`): drawn, tried out by the game's drivers, sent as a link, raced together. Races between 1.3 and 1.4 are refused with a message.
- **The Android app** has lines to the internet of its own, so that Moth reaches real pages without the helper. **No Android has seen this yet**, only the stand-in (`docs/phone.md` has a list for the first real phone).
- Found while joining: keys were lost on the page with the roads while a road was being built (also in 1.3); words of a menu stayed lit when the pointer left over the title of the window (`tests/os/pointer.test.js` walks through 21 programs now).
- Three reviewers with fresh eyes found 37 faults, all proved with a case, repaired and covered by a check (one of them by eye only): what strangers can send (a page could end Moth through WebGL; a frozen computer with a nonsense disk left no way back; a friend's question was answered by what one was just typing; sound could fill the memory),
  daily use (two windows with the same text, in Writer and in the Editor; the rescue copy after "Don't save" and Cancel; pictures beside a Markdown copy; turning back twice), and looking inside (wrong lines after a change of the text, `&&` that didn't stop, Python in `with` and `finally`).
- Decided afterwards: computers that were put aside are erased only after a question of the page; undoing a turn back asks when minutes have passed; "Surprise me" leaves one's own road in its file.
- `tests/os/narrow.test.js` opens every program at the width of a phone and looks for controls that stick out; it found five in Settings and the Store.
- Not tried: talking and showing the screen between two homes, a real voice, a finger in Writer, Firefox and Safari with 1.4.
- Tried in two real Chrome windows, joined for real: a race on a road that one of them had just drawn (both tables the same), showing the screen of a window of phone size, helping, taking back, stopping.

## Version 1.3 (30 December): an app, six carts, controllers, search, wastebasket, colours
- **App** (`docs/phone.md`). The web site can be installed (`tools/site.js`, `phone/sw.js`); in Chrome 159 it counts as installable and starts without a network. The Android app (`tools/apk.js`, `phone/app.smali`, `tools/dex.js`) is made without Android's tools and was
  checked by a second reader, a type check of every instruction, a table of Android's calls and a stand-in for Android. **No Android has seen it yet.** The real key is made by the owner, once: `node tools/apk.js --new-key FILE`.
- **Switchback** has twelve roads and a race for up to six (`apps/switchback/crowd.tlw`, `spec/os.md`): nobody waits, each side decides about its own cart. Tried with six machines in one test and with three in Chrome, joined for real; not between people, and not from house to house. The new roads: 50 to 52 pictures a second in Chrome.
- **Controllers** (`os/joy.tlw`, calls 96 and 97, input event 12): a pointer everywhere, keys in games (`gm.buttons`). Tried with a made-up controller in Chrome; browsers give the buttons of Xbox and PlayStation controllers the same numbers ("standard mapping"), others may be mixed up.
- **Search** (`lib/finder.tlw`): Ctrl+Space, or typing on the empty desktop. Names at once, then texts and pages some milliseconds at a time.
- **Wastebasket and Ctrl+Z** in Files (`lib/basket.tlw`). What is thrown away moves as a whole, takes no more room, and goes after 30 days. `rm` in the terminal still deletes for good.
- **Colours** (`lib/theme.tlw`, call 95): eight sets, own ones, dark in the evening; Moth tells pages (`prefers-color-scheme`). Six wallpapers that move (`lib/wallmove.tlw`): 2 to 4 % of one core in Chrome, nothing while a window covers them.
- Lantern inside of Lantern sometimes said "This page used up the memory" (seen while making 1.3, not in 1.2): Moth looked for one free piece of 21 MB instead of that much in all, and gave a page 128 MB of 141. `tests/web/inside.test.js` starts it with three sizes of the page.
- Two reviewers with fresh eyes found 27 faults, all proved with a case, repaired and covered by a check (two of them by eye only). The worst: the Android app could delete an older copy that somebody was saving over, if Android ended Lantern in that very moment;
  Ctrl+Z in /tmp deleted for good what had been written in since; numbers in the wastebasket were given out twice, so that one window could bring back what another had thrown away.
- Left open: folders nested more than 30 deep can be thrown away but not emptied out; Settings, Controllers draws 30 times a second while a controller is connected, also behind other windows; buttons of controllers that the browser doesn't know may be in the wrong places.
- Found while reading it once more: a replaced file could get lost when the disk was nearly full (`tests/os/apps_full.test.js`).

## Version 1.2 (29 December): fingers, six people, chess, Linux, 3D, Python
- **Fingers.** A finger scrolls, a long press is the right button, games show buttons (`win_pad`, call 88), several fingers at once. Seen in Chrome, Firefox 162 and WebKit (test builds for Windows) in five sizes from a phone held
  upright to a desktop. WebKit's build for Windows has neither sound nor WebRTC, so sound and Tin Can stay untried there.
- **Tin Can for six** (`spec/os.md`, wire version 2): a star around whoever invites, a sheet to draw on together (`apps/slate.tlw`), Bluster for two on one tablet.
- **Chess** (`apps/chess/`): rules counted against known numbers of positions, four strengths, by wire with a friend.
- **Linux** (`apps/burrow/`, `spec/linux.md`): an RV32 with a translator into Wick orders, compared with two other processors over 1.5 million orders. The image isn't ours and is fetched by whoever wants it.
- **3D** (`lib/solid.tlw`, `spec/solid.md`) and the game **Switchback**: 43 to 55 pictures a second in Chrome, 38 to 50 in Firefox, only 14 to 19 in WebKit's build for Windows (translated code runs about four times slower there than in Chrome, and it draws without a graphics card; how it is in a real Safari, nobody knows yet). The one mistake only a real browser showed: rows with alpha 0. `Headless.holes()` looks for that now.
- **Python** (`py/`, `spec/python.md`, `tests/py/`): 50 programs and 554 mistakes answered as CPython 3.12 does. Of the last eight programs, all ordinary ones, half found something (`OrderedDict` as a base class, `cell_contents`, `range(…)[x]` with `__index__`, types as texts in `get_type_hints`), so there will be a few more.
- The launcher knows what programs are for ("spreadsheet", "chat", "learn"), and a terminal opened with a command always shows it.
- Two tests depended on the speed of the computer (`games_chess_os`, `burrow`); they wait for results now. `games_switchback` is three files, for it took five minutes. Time limits are four times as long as before (`LANTERN_PATIENCE`), since they said "failed" whenever something else kept the computer busy.
- Not tried by a person: how hard chess and Switchback are.

## Version 1.1.1 (29 December)
- What the mouse lights up (29 December): in the launcher, in menus and in the level lists of Neap and Taper two entries could be lit at once, because the light moved while the list was being drawn. Now it moves before.
  And the page tells the system when the mouse has left it, so nothing stays lit. `tests/os/apps_hover.test.js`; seen in Chrome, old and new side by side.
- `tests/host/disk.test.js` waited 20 ms for the stand-in database, too short on a busy computer. It waits for the result now.

## Joined (23 December, morning)
- All nine parts are joined into one page of 3.6 MB (the system disk is packed with deflate, `host/inflate.js`).
- Seen in a real browser: boot to the desktop, windows, editor, a saved file that survives a reload, terminal, Moth with the
  built-in internet and pages with JavaScript, and the finale: http://lantern.example/computer.html hands out the page's own
  source (`source` in `host/main.js`), and the complete system boots inside Moth on the plain interpreter in about ten seconds;
  its terminal can be used.
- Repaired while joining: the parser's buffer for long scripts, cookies deleted with a date of 1 January 1970, screens with
  125 % scaling (one of our pixels is now a whole number of the display's), less memory if 128 MB can't be had.

- Seen too: all six games start; the page also runs without WebAssembly (`?interp`); through the relay Moth shows example.com,
  a text news site, a long encyclopedia article with pictures and a link site readably (faults: icons made with CSS masks and
  SVG picture files are missing, letters beyond Latin are boxes).
- `build/lantern-milestone-2.html` is a copy of this state.

## Second round joined (23 December, afternoon)
- Nine builders closed gaps: tabs, frames, shadow trees, SVG, WebP, vertical text, animations, modules and a translator in the JavaScript
  engine, more alphabets and emoji, files in and out, four more games, and the compiler written in Tallow (`tlw/`, `bin/tlw.tlw`), which
  runs on the machine and makes the same bytes as the one in JavaScript.
- Repaired while joining: private types of the same name in two files were mixed up in generic functions, `f(x).len` called f twice (both in both
  compilers, `tests/lang/ok/twins.tlw`), a failed save could be followed by a partial one, a second tab went unnoticed where the browser
  refuses locks (`tests/host/disk.test.js`), a script that uses up the memory gets an error instead of ending the browser (`rt_full`).
- `node tests/run.js`: 79 programs in 281 s on a quiet machine; 77 passed, the other two held old expectations for the width of text fields and
  pass since. Afterwards `host/disk` was added (80 programs).
- Seen in a real browser (Chrome 159): boot, two tabs (the second says that it does not save), files dropped on the desktop, `tlw build` and `tlw run` in
  the terminal, F5 in the editor, Moth with tabs, the whole computer inside Moth in less than twelve seconds, all four new games, a phone-sized touch
  screen, `?interp`, and through the relay a long encyclopedia article, a link site, a text news site and example.com.
- `build/lantern-milestone-3.html` is a copy of this state.

## Review by fresh eyes (third round, 23 December, 15:05 to 17:45)
- Workflow `lantern-review`, run `wf_e2cc749a-bbc`: nine reviewers (relay, kernel, engine, flit, dom, render, desktop, games, docs). Seven reported 131 findings,
  almost all proved with a case, fixed and covered by a test; engine and render ended just before their reports, with their work landed and tested.
- The worst ones: a damaged disk could stop the machine for good or be formatted without a word; saving on a full disk destroyed the old file; the relay could reach
  public addresses of the user's own network; pages could read other sites' answers, end the browser by filling the memory, or use freed memory in a dozen
  places; letters such as ą and č were taken for arrow keys; Sootfall froze at the moment of victory.
- Left open: folders moved so deep that their path is over 512 bytes, thousands of nested brackets in one shell command, a page that rebuilds itself all the time takes
  more and more memory until it is left, X-Frame-Options and Content-Security-Policy are ignored.
- One slip: a new test of the relay's address rules was run once against the old relay and really connected to a public address (8.20.29.1, ports 80 and 443); nothing was
  sent beyond the handshake. The test now blocks every connection that is not to this computer.

## A window for the user's own games (23 December, evening)
- `apps/porthole.tlw`, `win_hole` in the kernel, `relay/outside.js` (`node relay/relay.js --game FOLDER`), `tools/togo.js` (a folder for another computer).
- Decisions: the page of the game lies on top of our canvas, cut to the parts that no window covers (a hole in the canvas above it looks the same, but Chrome then keeps the
  clicks from a page of another process); it has an origin of its own on the next port of 127.0.0.1 (not `localhost`: that would be a foreign site, whose storage browsers limit); it is
  shown unchanged, inside a small page of ours that listens for Ctrl+Alt+L and stands in for `showDirectoryPicker`, which browsers refuse in frames.
- Seen in a real browser with a stand-in of our own (`tests/host/porthole`): graphics card, threads' shared memory, keys, clicks, holding the pointer, choosing a folder, moving, covering,
  putting away, closing with a question.
- Repaired on the way: a "resize" message without a new size wiped the screen; games did not pause when another browser tab was in front.

## A shelf for the window (24 December)
- Porthole shows a list: `node relay/relay.js --shelf FOLDER`, every folder in it is one thing. `--game FOLDER` is still there for a single one. `win_hole` and `outside_name` carry the number of
  the page (no new system calls), port 0x92 chooses it.
- Decisions: one open at a time, going back to the list closes it; a port for each, remembered in `ports.json` on the shelf, because what browsers save hangs on it, and so that nothing
  new inherits the saves of something old; a port that is taken leaves its thing out instead of moving it; Chrome and Firefox get `credentialless` instead of `require-corp` for the shelf's pages.
- A real, big game was played in it in Chrome: new game, driving, saving, loading after a reload.
- Repaired on the way: a name of more than 64 bytes (21 letters of some alphabets) ended Porthole with an error.
- The book was not changed: it describes the window with a single game, which still works.

## Version 1.0 (24 December)
- MIT license, notes about a certain game taken out, and a release with `lantern.html`, `lantern-to-go.zip` and the book.

## Version 1.1 (28 December): links, a wire, C, a chip
- **Links** (`share`, *Share as a link*, `host/link.js`, `host/visit.js`): a file in the address after `#p=`. It opens in a visit: a Lantern without a disk, relay or wire, which can't press the page's own button "Keep the file".
- **The wire** (`host/wire.js`, `lib/wire.tlw`, `lib/pair.tlw`, Tin Can): two Lanterns joined by WebRTC with a link and a code that people carry; chat, files, Bluster in lockstep with a check sum every second. STUN
  servers are asked only after the user chooses "Somewhere else".
- **C** (`cc/`, `bin/cc.tlw`, `share/c/`): a second front half for the Tallow compiler, with a library. c-testsuite: 220 of 220. New device for recorded sound (`host/samples.js`, system calls 90 to 94).
- **Doom** (`doom/`, `tools/doom.js`): our layer only; source and data are downloaded in fixed versions. Its four recorded games give the same check sums as a build with clang: every 100 pictures one over all dots, one over
  everything that moves. In Chrome 35 pictures a second in the window and at 1920 x 1080, with sound; saved games survive a reload.
- **The chip** (`chip/`): Wick in Verilog with a computer around it and our own simulator, compared with `host/cpu.js` after every instruction, up to the desktop, the calculator and the terminal. `chip/synth.md` has size and speed
  according to the tools for real chips. Never on a board.
- Seen in real Chrome: a link made, opened, kept, also with the own Lantern open in another tab, and a cut link; invitation, code, chat, a file of 221 KB, a whole match with the same result on both sides, hanging up; all on one computer.
- Four reviews by fresh eyes, everything found was proved with a case and fixed:
  - C: about 3,200 random programs beside clang, 29 ordinary ones, 3,091 broken ones. 14 mistakes, nearly all in rare corners (values given twice, packed bit fields, unions).
  - Links and the wire: no way to a visitor's own files without "Keep". A program from a link could hold the tab or fill its memory; a page lying loose in Downloads could read its neighbours; half a file could stay behind.
  - The chip: about 46,000 random programs and 33 million floats beside the reference without a wrong result; two moments in which an event got lost, a fence that relied on quick memory, a restart that disturbed the card.
  - The book: about 25 sentences.
- Left open in C: `[0 ... 3] = f()` calls `f` four times; two members given for a union without a name keep bytes of the first. `spec/c.md` has the rest.
- Left open elsewhere: whoever carries both the link and the code of an invitation could exchange them and sit in between (`docs/GUIDE.md`); on the chip a double click on an icon behind an open window comes too slowly.

## If the work is interrupted
- `build/lantern.html` is built from the present sources; `build/lantern-milestone-3.html` is the version before the review.
- Check with `node tools/tlw.js check build/all.tlw` and `node tests/run.js`.

## Public test suites
Downloaded with the user's go-ahead into `vendor/` (`node tools/fetch-suites.js`), exact versions in `tests/suites/versions.json`.
Plain data, for testing only: never in the page, and test code runs only inside our own engine, without files. Last run, 23 December:
- JavaScript, test262: 3,519 of 3,520 files, every 12th of 49,069; left out are document.all, additions after ES2025, shared memory and several
  realms. The last run of all files (second round) passed 43,053 of 43,063. `node tests/suites/js.js --all`.
- HTML trees (web platform tests): 1,967 of 1,967; HTML tokens (html5lib): 7,042 of 7,042; 10 could not be run. `node tests/suites/html.js`.
- Layout pairs that must look the same (web platform tests): 888 of 905, chosen from 2,432; the others need files outside the folders
  downloaded, scripts, pictures or a special font. `node tests/suites/layout.js`.
- C (c-testsuite): 220 of 220. `node tests/suites/c.js`.
- The suites' tests that check through scripts in a page (testharness.js) are not run: that file is not among those downloaded.
