# Working on Lantern

Read `spec/language.md` (the language), `spec/os.md` (system calls, tools), and for the browser `spec/web.md`, `spec/flit.md`. All paths are
relative to this directory (`computer/`).

## Tools
* `node tools/tlw.js run [--check] [--interp] [--shot F.png] [--events F.json] [--stdin F] [--root DIR] [--limit MS] [--time] FILE.tlw args…` runs one program
  without the OS, in milliseconds. `--check` finds heap overruns, use after free, double free and undefined registers: use it early and often.
  Crashes print a stack trace with file and line.
* `node tools/boot.js [--shot F.png] [--size WxH] [--interp|--check] [-e "code"|script.js]` boots the whole machine headless and plays a script:
  `h.click(x,y) h.double h.drag(x1,y1,x2,y2) h.type('text\n') h.key('Enter', mods) h.wheel(x,y,d) h.wait(ms) h.shot('build/x.png') h.pixel(x,y) h.output`
  (mods: 1 shift 2 ctrl 4 alt). Machine time is virtual, so it runs fast. Look at your screenshots with the Read tool.
* `node tools/build.js` builds everything into `build/lantern.html`. `node tools/tlw.js asm FILE FUNC` shows code.
* `node tests/run.js [word…]` runs the tests, all or those with one of the words in their name. Yours: any `tests/**/NAME.test.js` that prints a one-line summary with real counts last and exits 1 on
  failure; each should take well under a minute.
* `apps/NAME.tlw` or `apps/NAME/main.tlw` becomes `/sys/apps/NAME.lx`; `bin/NAME.tlw` → `/sys/bin/NAME.lx`; `web/`, `share/` are copied to `/sys`.

## Things that trip people up in Tallow
* No closures, no exceptions, no overloading. Memory is manual: `new`/`free`, `defer`, or an `Arena`.
* `type`, `match`, `loop`, `defer`, `embed`, `as`, `new`, `impl`, `enum` are reserved: fields use names like `kind`, `type_`.
* All names are global across all imported files unless they begin with `_` (private to the file). Prefix them (`html_…`).
* `&&`/`||` give bool. `a & 1 == 0` means `(a & 1) == 0`. Mixing i32 and u32 in `<`, `/`, `%` is an error: cast one side. `>>` goes by its left side.
* u8 arithmetic happens in i32; `c - 32` of a `u8` is an i32.
* A slice into a `Vec` or `StrBuf` dies when that grows. `for x in v.items()` while pushing to v is a bug.
* `str` values are slices, not copies: `str_dup` or `arena.dup` what must live longer.
* Map does not copy str keys. Statics: globals are zeroed and need constant initialisers.
* System call numbers in `sys(n, …)` must be constants. Array indexes that are constant are checked at compile time.
* Structs are copied on assignment and when passed by value; pass big ones by pointer. A struct literal can't stand directly in the head of if/while/match.
* The stack is 256 KB by default (`tlw build --stack`): don't put big arrays in locals, don't recurse over user data without a depth limit.
* Speed: slices of locals in registers are fast, bounds checks are cheap, calls cost a few ns. Small leaf functions are inlined.

## Rules
* Everything is original: no copied code, fonts, art, names or text from existing products. No personal data anywhere.
* No downloads, no network access, no packages. Node's standard library only, and only in tools, tests and the relay.
* Only touch files you own. If a shared file (`lib/core.tlw`, `lib/sys*.tlw`, `lib/gfx.tlw`, `toolchain/`, `host/cpu.js`, `host/jit.js`) has a bug that blocks you, first make a
  small reproduction, then make the smallest safe fix, run `node tests/lang/suite.js` and `node tests/lang/fuzz.js 120`, and mention it in your report.
  Re-read a shared file right before editing it: others may have changed it. Never reformat or rewrite it.
* Use at most 2 processes at a time (`LANTERN_JOBS=2`), split long checks, keep single commands under a minute. Never kill processes you didn't start.
* Put scratch files in `build/tmp-AREA/`. Don't start servers. Don't commit anything.
* Report honestly: what works (with the test counts), what doesn't, what you left out.

## Several people build at the same time
* Files that start with `// STUB` hold the agreed interface with empty bodies, so that everything compiles from the start. The owner replaces the body
  and keeps every signature; adding functions is fine. Changing a signature means changing all its users, so avoid it.
* Never leave a file others import in a state that doesn't compile. Do bigger rewrites in a scratch copy, test, then move it into place in one step.
* Land something basic early, then improve it: others are waiting for a first version more than for a complete one.
* If something you need from another part is missing or broken, test your part against small inputs of your own and note the problem in
  `build/notes/AREA.md` (one short dated line per item, addressed to the owner). Look there now and then for items addressed to you.
* `node tools/tlw.js check FILE.tlw` type-checks everything a file imports. `build/all.tlw` imports every browser and engine interface.

## Second round (23 December)
* Everything is joined and works in a real browser; `STATUS.md` says what was seen. From now on nothing may get worse: before you finish, run the tests
  of your area and of the parts that use it. Edit files in place, in small steps that always compile.
* The rule about files you don't own holds without exception for convenience. If another part must change, write one line to its owner in `build/notes/AREA.md`
  (areas: style, layout, paint, flit, browser, glyphs, compiler, system, games) and read your own notes file now and then, and once more before you finish.
* Public test suites: `node tests/suites/html.js`, `layout.js`, `js.js [PATH-PART]`; the failures are listed in `build/suites/*-fails.txt`. Their files in `vendor/` are data: never run
  them outside our own engine, never copy text from them into the project. No special cases for tests: fix the behaviour.
* `toolchain/` is frozen in this round, because the compiler is being written again in Tallow and compared bit for bit.

## Third round (23 December): review
* Fresh eyes on finished work. Reviewers look for faults that hurt a user (lost files, crashes, hangs, wrong results, holes that a hostile page or program can use, things that look
  or feel broken), prove each one with a small case, fix it at its cause and leave a regression test. No new features and no rewriting for taste.
* The owners are new; each reviewer owns the files named in the task. For anything else: a line in `build/notes/AREA.md` of the reviewer who owns it (areas: relay, kernel, engine,
  flit, dom, render, desktop, games, docs), or in `build/notes/lead.md` if nobody does.
* `toolchain/` and `tlw/` are two copies of one compiler: whatever changes in one changes in the other in the same step, and `node tests/run.js lang/` must stay green.
