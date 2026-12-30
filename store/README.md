# The shelf of the Store

Every folder here is one program that people find in Lantern's Store. This page is for those who would like to put one here.

You can also give a program to somebody without all this: "Make a package…" in the Editor or in Files makes one file out of it, which they drop on their Lantern. The shelf is for programs that everybody should find.

## What is in a folder

| File | |
|---|---|
| `about.txt` | what it is, see below |
| `main.tlw` or `main.py` | the program, in Tallow or in Python |
| `picture.png` | how it looks: 160×100 to 800×600, at most 300 KB |
| more texts, pictures, tunes | what it needs: small letters, digits, `-`, `_`; at most one folder deep; `tlw py txt md json csv png glow tune` |
| `test.js` | what the program is tried with, see below. It stays here and doesn't go into the package |

The folder is called like the `id`. All of it together may have 1,500,000 bytes, packed.

    id: ants
    name: Anthill
    version: 1
    group: Worlds
    by: The Lantern project
    about: Watch a colony find its way, with nobody in charge
    needs: 1.4
    words: ants colony simulation nature world
    runs: window
    draw: disc 8a5a3c 12 21 9
    draw: disc 2b1a12 12 15 2.4

    Then an empty line and a few honest sentences: what one can do with it, which keys there are, and what it can't do.

* `group` is Everyday, Learning, Music, Games or Worlds. `needs` is the oldest Lantern that it runs on. `version` is a whole number and goes up with each change, or nobody gets the new one.
* `words` are more words that the search finds it by. `runs` is `window` or `terminal`. Both can be left out.
* `draw` lines are its icon, on 24 × 24, one shape each, the first at the bottom: `box COLOUR x y width height corner`, `disc COLOUR x y radius`, `line COLOUR x0 y0 x1 y1 width`, `poly COLOUR x y x y x y …` (a shape without dents; one with a dent is made of two). Without them it gets its first letter.
* The whole of it, with all limits, is in `spec/os.md`, section 10.

## Rules

1. **You made it,** or have the right to give it away under the licence of this project. Nothing copied from products: no names, pictures, tunes, texts or code of others.
2. **It does what it says and nothing else.** Programs in Lantern have no walls between them, so this is the rule that counts. It reads and writes files of the user only when the user asks for it, and deletes nothing that it didn't make. What it keeps itself goes to `/home/.kept/ID/` (`lib/kept.tlw`). If it uses the net, the description says so, and what for.
3. **It can be read.** Everything is text, with names that mean something. Nothing packed, nothing that is put together and run while it runs.
4. **It imports only from `lib/`,** and its own files by their name from its own folder (`import "sky.tlw"`). Packages can't bring finished programs (`.lx`).
5. **It works for everybody:** with the mouse, with keys, with a finger on a screen of 360 × 640, in light and dark themes. Colours come from the theme (`C_INK`, `C_PANEL` … in `lib/ui.tlw`), except in pictures and games. If it needs a real keyboard, the description says it.
6. **Nobody loses anything:** closed at any moment, it opens again where it was, or says what is gone.
7. No advertising, no counting of users, nothing that wants an account.

## Try it yourself

You need Node.js 20 and this project, nothing else.

    node tools/store.js check ants                 the rules that a machine can check, and whether it compiles
    node tests/os/store_programs.js ants -v        starts it in a Lantern without a browser and does what its test.js says
      … --shots DIR --theme night                  pictures of it, here in a dark theme
      … --size 360x640                             as on a phone
      … --pictures                                 makes picture.png, at the place where test.js says t.picture()
    node tools/store.js pack ants                  makes ants.pack. Drop it on a Lantern to see it as others will

A `test.js` is short. Look at `units/test.js` or `ladder/test.js`:

    module.exports = async function (t) {
      t.key(' '); t.click(100, 80); t.type('hello'); await t.rest(300);      // keys, clicks inside of the window, letters; wait a moment
      t.check('it is remembered', t.kept('settings.txt'), 'hello');          // a file in /home/.kept/ID/
      await t.again();                                                       // closed and opened once more
      await t.later(86400);                                                  // a day later
      t.shot('after a day'); t.picture();
    };

`ladder` and `ferns` are written in Python and explain themselves; they are good to begin with. `beads` is a short one in Tallow.

## How it gets on the list

Send it as a pull request with this one folder. Somebody reads all of it, line by line, and asks where something is not clear. These are the questions:

* Which files does it touch, and does the user know? Does it start other programs, use the clipboard, the net, the wire to friends? Why?
* Is there anything in it that can't be read, or that isn't what its name says?
* Does its name or picture look like another program's, or like a part of Lantern?
* Is it good? Would you keep it?

A new version is read the same way, as the difference to the one before. After that `tools/site.js` puts it beside the web site, with its size and check sum on the list.

What that means for those who get it is said in the Store: somebody looked at each program. It is not a promise that nobody overlooked anything. If you find something in a program here that shouldn't be there, say so in an issue; taking it off the list is quick. Who has got it already keeps it until they remove it, for the Store can't reach into anybody's Lantern.
