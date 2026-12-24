# Status

Updated 2026-12-24.

## In short
- Everything in the README works and was seen in a real browser. Last complete run, 24 December 12:05: `node tests/run.js`, 99 of 99 test programs in 208 s.
- Not tried: sound by ear, a real phone, Safari and Firefox.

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
- The suites' tests that check through scripts in a page (testharness.js) are not run: that file is not among those downloaded.
