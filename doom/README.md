# Doom on Lantern

Doom is a game from 1993. Its makers gave its program text away a few years later, and since then people try to make it run on
everything that has a screen. Here it runs on Lantern: on a processor that exists only in this project, translated by Lantern's own compiler.

Doom itself is **not** in this project. It belongs to others and has a licence of its own. This folder has only what Lantern adds: the window, the keys, the sound.
You fetch the rest yourself, once. That takes about five minutes.

## What you need

* A computer with [Node.js](https://nodejs.org) (version 20 or newer). That is a free program that runs other programs. Take the big green button there and click through the installation.
* This project, as a folder on your computer.

## Step 1: make the game

Open a terminal: on Windows press the Windows key, type `powershell`, press Enter; on a Mac search for "Terminal". Go into the folder of this project:
type `cd`, a blank, then drag the folder into the terminal window, press Enter. Then type this and press Enter:

```
node tools/doom.js --fetch
```

It loads two files from the internet, a few dozen megabytes together: the text of the program from https://github.com/ozkl/doomgeneric and a free set of
levels, monsters and music, called Freedoom, from https://github.com/freedoom/freedoom. Then it makes the game. When it is done there are two files in the folder `build/doom`:

* `doom.lx`, the game,
* `freedoom1.wad`, the levels.

**If you have loaded the files yourself** (or own the real Doom and want its levels), say where they are. Zip files need not be unpacked:

```
node tools/doom.js --source doomgeneric-master.zip --wad freedoom-0.13.0.zip
node tools/doom.js --source doomgeneric-master.zip --wad DOOM.WAD
```

## Step 2: bring it to Lantern

1. Open Lantern (`build/lantern.html`) in your browser.
2. Open the folder `build/doom` of your computer beside it.
3. Drag `doom.lx` and `freedoom1.wad` onto Lantern and let go. A note in the corner says "2 files are now in Downloads". Click on it.
4. Double-click `doom.lx`.

The files stay in Lantern: the next time only the last step is needed. You find them in "Files" under "Downloads".

## Playing

| Key | |
|---|---|
| Arrow up, down, or W, S | forwards, backwards |
| Arrow left, right, or the mouse | turn |
| A, D | step to the side |
| Ctrl, or the left mouse button | shoot |
| Space, or the right mouse button | open doors, press switches |
| Shift | run |
| 1 to 7 | choose a weapon |
| Tab | map |
| Escape | menu: new game, save, load, loudness |
| F2, F3 | save, load |
| Alt+Enter | whole screen and back |

**Ctrl and W together** close a tab in every browser, and no page can prevent that. Your browser asks first while a game is on: choose to stay. Better walk with the arrow keys or shoot
with the mouse. On the whole screen (Alt+Enter), Chrome and Edge leave all keys to the game.

On a Mac, Ctrl with an arrow changes the desktop: shoot with the mouse there. Click into another window and the game waits for you.
There is sound after the first click or key, as on every web page.

Saved games and settings are in the folder `doom-saves` beside the levels, on Lantern's disk. That disk is in your browser:
if you clear the browser's data for this page, they are gone.

## If something does not work

* **"Doom needs its data"**: the `.wad` file is missing. It has to be in the same folder as `doom.lx`.
* **Nothing happens when you drop the files**: wait a moment, 28 MB take a second or two. Lantern's disk has 64 MB; if it is full, delete something.
* **"there is no doomgeneric.h"**: the folder after `--source` is not the right one. It has to be the one from the address above.
* **It stutters**: close other tabs. Without WebAssembly (`?interp` in the address) it is thirty times slower.

## Making it on Lantern itself

Lantern can compile Doom without help. Drag the folder `doomgeneric` (the inner one, with the many `.c` files) onto Lantern, open the
terminal there and type:

```
cd Downloads
sh /sys/share/doom/make.sh doomgeneric
```

About a second later `doom.lx` is there.

## For people who program

| File | |
|---|---|
| `main.c` | window, picture, keys, mouse, time, where the data and saved games are |
| `sound.c` | noises: each channel of the game is a stream of samples of the machine (`spec/os.md`, ports 0x64 to 0x68) |
| `music.c` | music: reads MUS and MIDI, and works like the FM chip of old sound cards, with the instruments from the data |
| `settings.h`, `SDL_mixer.h` | two small things the source wants |
| `check.c` | a platform without a picture, for tests |
| `make.sh` | the recipe for Lantern's own shell |

Nothing in Doom's source is changed. `node tools/doom.js --source ... --wad ... --check` plays the four demos of Freedoom 0.13.0 and compares, every 100
frames, a sum over all pictures so far and one over all monsters, shots and things with those of the same source compiled by clang
(`tests/c/doom_demos.json`). A single wrong instruction would show.

Doom's source is under the GNU General Public License, version 2. That holds for `doom.lx` as well: who passes it on has to offer the
source too. `tools/doom.js` puts the licence and a note about the source beside it.
