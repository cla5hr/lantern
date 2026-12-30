@plain app-wick All orders of the processor
> The complete list, all 123. There is nothing else a program on Lantern is made of.

The left column is the number of the order in hex; it stands in the lowest eight bits. "With sign" means that the highest bit counts as a minus. Unless something else is written, the result goes into a, and b and c are what is calculated with. Every special case is in `spec/cpu.md`.

@html <div class="cols">

| Code | Name | What it does |
|---|---|---|
| 00 | | nothing. The processor stops the program: "no such order" |
| 01–03 | `add sub mul` | add, subtract, multiply |
| 04, 05 | `mulh mulhu` | the upper half of a big product, with and without sign |
| 06, 07 | `div divu` | divide, with and without sign. By 0: trap |
| 08, 09 | `rem remu` | the rest of a division |
| 0A–0C | `and or xor` | bit by bit: both, at least one, exactly one |
| 0D–0F | `shl shr sar` | push the bits left, right, right and keep the sign |
| 10 | `rotl` | turn the bits round in a circle |
| 11, 12 | `seq sne` | 1 if equal; 1 if not equal; otherwise 0 |
| 13–16 | `slt sltu sle sleu` | 1 if less; 1 if less or equal. u: without sign |
| 17, 18 | `min max` | the smaller, the larger |
| 19–1B | `clz ctz popc` | count the zeros in front, the zeros at the end, the ones |
| 1C–1E | `sxb sxh zxh` | make 32 bits out of 8 or 16: with sign, with sign, without |
| 1F | `sel a,b,c,d` | a = c if b isn't 0, otherwise d |
| 20, 21 | `addi muli` | add or multiply by a number in the order |
| 22–24 | `andi ori xori` | and, or, exactly one, with a number in the order |
| 25–27 | `shli shri sari` | push the bits by so many places |
| 28–2B | `slti sltui seqi snei` | compare with a number in the order |
| 2C | `lis` | put a small number into a register (up to 262,143) |
| 2D | `li` | put any number into a register. It stands in the next word |
| 2E, 2F | `sgti sgtui` | 1 if greater than a number in the order |
| 30 | `lw` | fetch 4 bytes from memory |
| 31, 32 | `lh lhu` | fetch 2 bytes, with and without sign |
| 33, 34 | `lb lbu` | fetch 1 byte, with and without sign |
| 35–37 | `sw sh sb` | store 4, 2, 1 bytes |
| 38, 39 | `fld fst` | fetch and store a number with a fraction, 8 bytes |
| 3A, 3B | `flw fsw` | the same in the short format of 4 bytes |
| 3C–40 | `lwx lhx lhux lbx lbux` | fetch element number c of a list that begins at b |
| 41–43 | `swx shx sbx` | store as element number c |
| 44–47 | `fldx fstx flwx fswx` | the same for numbers with a fraction |
| 50, 51 | `beq bne` | jump if equal, if not equal |
| 52–55 | `blt bge bltu bgeu` | jump if less, if not less. u: without sign |
| 56 | `j` | jump |
| 57, 58 | `call callr` | call a function: at a fixed place, at an address in a register |
| 59 | `jr` | jump to an address in a register |
| 5A | `ret` | back from a function |
| 5B | `switch` | jump to one of many places, from a table behind the order |
| 60–63 | `fadd fsub fmul fdiv` | calculate with fractions |
| 64, 65 | `fmin fmax` | the smaller, the larger |
| 66 | `fsqrt` | square root |
| 67, 68 | `fneg fabs` | turn the sign round, drop it |
| 69–6C | `ffloor fceil ftrunc frint` | round down, up, towards 0, to the nearest |
| 6D, 6E | `fmov fsgl` | copy; round to the short format |
| 70–72 | `feq flt fle` | compare: equal, less, less or equal |
| 73, 74 | `fitod futod` | whole number to number with fraction |
| 75, 76 | `fdtoi fdtou` | and back, cut off. Too big becomes the biggest there is |
| 77 | `fdtoim` | and back in the way JavaScript wants it |
| 78–7A | `fgetlo fgethi fmake` | take the 64 bits apart, and put them together |
| 80 | `chk a,b` | trap if a isn't smaller than b: "behind the end of the list" |
| 81 | `mcpy a,b,c` | copy c bytes from b to a |
| 82, 83 | `mset msetw` | fill memory with one byte or one word |
| 90 | `sys n` | ask the kernel for something, number n |
| 91 | `brk n` | give up, for reason n |
| 92 | `eret` | system only: back to the interrupted program |
| 93 | `wfi` | system only: sleep until something happens |
| 94, 95 | `in out` | system only: read and write at a door of a device |
| 96, 97 | `rds wrs` | system only: read and write the system's own registers |
| 98 | `fencei` | system only: "the program there has changed, translate again" |
| 99 | `hint` | does nothing. Tools for finding mistakes use it |

@html </div>

@plain app-hearth All requests to the kernel
> A hundred and ten numbered requests. This is everything a program on Lantern can ask of the world.

A program puts the number into the order `sys`, and what the kernel needs to know into the registers `a0`, `a1` and so on. Afterwards the answer is in `a0`. If it is negative, something went wrong: −1 means "not found", −3 "exists already", −4 "no space", −12 "not allowed". The exact form of each request is in `spec/os.md`.

@html <div class="cols">

## Programs and time

| No. | Name | What a program asks for |
|---|---|---|
| 1 | `exit` | I'm finished; this is my result |
| 12 | `panic` | I can't go on, and this is why |
| 30 | `spawn` | start another program, and connect its input and output |
| 31 | `wait` | wait until that program ends, and get its result |
| 32 | `kill` | end a program |
| 34 | `ps` | which programs are running? |
| 35 | `getpid` | which number do I have? |
| 39 | `job` | everything for Ctrl+C and programs in the background |
| 6, 7 | `time_ms time_us` | time since switching on, in thousandths and millionths of a second |
| 8 | `clock` | date and time of day |
| 9 | `sleep` | wake me in so many thousandths of a second |
| 10 | `yield` | somebody else may go first |
| 11 | `random` | a random number |
| 56 | `sys_info` | how much memory, how busy, awake since when? |
| 71 | `power` | switch off, start again, or erase the disk and start again |
| 98, 99 | `carry carry_state` | freeze the whole computer, send it, turn it back; how is that going? |
| 106, 107 | `look_do look_state` | hold another program, let it go on, one order at a time; where does it stand, and why? |
| 108, 109 | `look_read look_words` | what is in its memory? What did it say when it fell? |

## Memory

| No. | Name | What a program asks for |
|---|---|---|
| 4, 5 | `mem_get mem_put` | give me memory; take it back |
| 59 | `code_mem` | memory for orders that a program makes itself (for the engine Flit) |

## Reading, writing, files

| No. | Name | What a program asks for |
|---|---|---|
| 2, 3 | `write read` | to and from a file, a pipe or the terminal |
| 20, 21 | `open close` | open a file; close it |
| 22 | `seek` | go to another place in the file |
| 23 | `stat` | how big, how old, file or folder? |
| 24 | `mkdir` | make a folder |
| 25, 26 | `remove rename` | delete; rename or move |
| 27 | `list` | what is in this folder? |
| 28 | `sync` | write everything to the disk now |
| 29 | `disk_info` | how full is the disk? |
| 37, 38 | `chdir getcwd` | go to a folder; where am I? |
| 68 | `file_watch` | tell me when something changes in this folder |
| 33 | `pipe` | make a pipe: one end to write, one to read |
| 36 | `poll` | is there something to read? |
| 57 | `pipe_mark` | a note on a pipe: "I belong to a terminal of this size" |
| 58 | `handle_copy` | make one connection the same as another |

## Windows and screen

| No. | Name | What a program asks for |
|---|---|---|
| 40, 41 | `win_open win_close` | open a window; close it |
| 42, 43 | `win_surface win_present` | where do I paint? This part is new, please show it |
| 44 | `win_title` | another title |
| 45 | `event` | what has happened? Key, mouse, new size, alarm ... |
| 46 | `win_cursor` | another shape for the mouse |
| 47, 55 | `win_resize win_move` | another size, another place |
| 49 | `win_timer` | an alarm again and again, for things that move |
| 52 | `win_list` | which windows are open? |
| 53, 54 | `win_focus win_minimize` | to the front; out of the way |
| 69 | `desk_set` | show one of the three workspaces, or put a window there |
| 72, 73 | `win_zone win_rect` | snap to a half or a quarter; where is it now? |
| 48, 67 | `screen screen_copy` | how big is the screen? A picture of a part of it |
| 95 | `theme_get theme_set` | the colours of all windows |
| 96, 97 | `joy_state win_joy` | how does the game controller stand? Its buttons shall be these keys |
| 88 | `win_pad` | show these keys on the glass, for fingers |
| 74, 75 | `win_hole outside_name` | the Porthole: show a page from outside, and what it's called |

## Between programs, and to the outside

| No. | Name | What a program asks for |
|---|---|---|
| 50, 51 | `clip_set clip_get` | copy and paste |
| 65, 66 | `notify note_take` | a message in the corner; the desktop fetches it |
| 70 | `sound` | this voice, this tone, this loud |
| 90–94 | `pcm_open` and four more | recorded sound: a queue of numbers, how loud, from which side |
| 60 | `net_open` | a connection to another computer |
| 61, 62 | `net_send net_recv` | send; has something arrived? |
| 63, 64 | `net_status net_close` | how is the connection? Hang up |
| 14–16 | `drop_next drop_read drop_done` | files that you dropped onto the window |
| 17, 18 | `host_ask host_give` | let the user choose a file outside; hand a file out |
| 19 | `host_screen` | full screen on and off |
| 76–78 | `link_info link_read link_ask` | the file in the address of the page; ask whether to keep it |
| 80–82 | `wire_state wire_do wire_text` | the other Lantern: is there one? Invite, join, hang up |
| 83, 84 | `wire_open wire_close` | a channel to a program over there |
| 85–87 | `wire_send wire_recv wire_peer` | send and receive; is anybody listening? |
| 89 | `wire_who` | who is there, and how far away? |
| 102, 103 | `wire_talk wire_voice` | join the talk, be quiet; who is speaking just now? |
| 104, 105 | `wire_screen wire_sight` | show the screen, look at a friend's, ask for the mouse; what is to be seen there? |
| 110–112 | `store_ask store_state store_read` | the Store: the list, or a package; is it there yet? |
| 113 | `store_try` | a package in an empty Lantern of its own |
| 13 | `log` | a line for whoever is looking for a mistake |

@html </div>

@plain app-shell All commands of the terminal
> Fifty-nine programs and the shell. `help NAME` tells more.

@html <div class="cols">

| Command | What it does |
|---|---|
| `ls` | lists a directory |
| `cd` | goes to one; .. is above, ~ is /home |
| `pwd` | where am I? |
| `tree` | a directory and all below it |
| `cat` | shows files (-n with line numbers) |
| `more` | shows a long text page by page |
| `head` | the first lines |
| `tail` | the last lines (-f: goes on) |
| `hex` | the bytes of a file |
| `cp` | copies (-r whole directories) |
| `mv` | moves or renames |
| `rm` | removes (-r whole directories) |
| `mkdir` | makes a directory |
| `rmdir` | removes an empty directory |
| `touch` | makes an empty file |
| `find` | finds files by name |
| `open` | opens a file in its program |
| `pack` | packs files into a zip file |
| `unpack` | takes them out again |
| `bring` | gets files from your own computer |
| `give` | saves files on your own computer |
| `share` | puts a file into a link |
| `df` | how full are the disks? |
| `grep` | finds lines |
| `sort` | sorts lines (-n by number) |
| `uniq` | joins equal lines (-c counts them) |
| `wc` | counts lines, words, bytes |
| `cut` | takes columns |
| `tr` | changes characters |
| `rev` | turns lines around |
| `tee` | copies what flows by into a file |
| `echo` | prints words |
| `seq` | counts |
| `yes` | never stops agreeing |
| `calc` | calculates |
| `ps` | running programs |
| `kill` | ends one |
| `sleep` | waits some seconds |
| `tell` | shows a message in the corner |
| `shot` | takes a picture of the screen |
| `date` | day and time |
| `cal` | a calendar |
| `uptime` | how long have we been awake? |
| `clear` | empties the screen |
| `sh` | runs a script |
| `tlw` | compiles and runs Tallow programs |
| `cc` | compiles and runs C programs |
| `look` | pauses a program and looks inside |
| `python` | runs Python programs |
| `flit` | runs JavaScript |
| `linux` | runs one command in Linux |
| `help` | shows these pages |
| `shell` | how commands work together |
| `jobs` | programs in the background |
| `read` | takes a line into variables |
| `test` | compares, for if and while |
| `alias` | gives a command another name |
| `set` | shows the variables |
| `source` | runs a script in this shell |
| `which` | tells what a name stands for |
| `wait` | waits for the background |
| `time` | how long does a command take? |
| `history` | what was typed before |
| `exit` | leaves the shell |
| `keys` | in the terminal |
| `windows` | keys for windows |
| `say` | lets the moth say something |
| `spark` | a thought |
| `banner` | large letters |
| `hearth` | a fire to sit at |
| `rain` | watch it from inside |
| `life` | cells that come and go |
| `maze` | find the way out |
| `worm` | eat lights, grow |

@html </div>

@plain app-keys Keys
> What works everywhere, and in each program.


@html <div class="cols">

## Everywhere

- **Meta (the key beside Alt), Ctrl+Space or Alt+F1:** find programs, files, settings, words in your texts
- **Alt+Tab:** next window; Ctrl+` where your browser's computer keeps that for itself
- **Alt+F4:** close the window (on Windows your browser takes this key and closes itself)
- **Meta and an arrow, or Ctrl+Alt and an arrow:** the window takes half of the screen, a quarter, or all of it
- **Meta+1 to Meta+3, or Ctrl+Alt+1 to 3:** another workspace; with Shift the window comes along
- **Print, or Ctrl+Alt+P:** a picture of the screen; with Alt or Shift only of the window
- **Hold Ctrl+Alt+Z:** turn the whole computer back, up to the last minutes
- **F11:** Lantern on the whole screen
- **F10, or Alt and the first letter:** open a menu
- **Enter and Escape:** the first and the last answer to a question

## Files

- **Arrows or letters:** choose something
- **Enter:** open it
- **Backspace:** one folder up
- **Alt+Left and Alt+Right:** back and forward
- **F2:** rename
- **Delete:** into the wastebasket; with Shift for good, after a question
- **Ctrl+Z:** take back the last step
- **Ctrl+C, Ctrl+X, Ctrl+V:** copy, cut, paste
- **Ctrl+A:** choose everything
- **Shift+Ctrl+N:** new folder

## Editor

- **Ctrl+S, Ctrl+O, Alt+N:** save, open, new
- **Ctrl+Tab, Alt+1 to Alt+9, Alt+W:** another tab, close this one
- **F5:** run the program, or show the page in Moth
- **Shift+F5:** stop it
- **F9, or a click beside the line:** a red dot, where the program pauses
- **F7, Shift+F7, Ctrl+F7:** one line; into the function; until it's over
- **F6, F8:** the output, the next message
- **Ctrl+F, Ctrl+H, F3:** find, replace, find the next one
- **Ctrl+G:** go to a line
- **Ctrl+Z, Ctrl+Y:** undo, redo
- **Ctrl+D:** double the line
- **Alt+Up, Alt+Down:** move the line
- **Ctrl+/:** turn program lines into comments and back
- **Alt+Z:** wrap long lines
- **Ctrl++, Ctrl+-, Ctrl+0:** larger, smaller, normal letters

## Writer

- **Ctrl+S, Ctrl+O, Alt+N, Ctrl+P:** save, open, new, print
- **Ctrl+B, Ctrl+I, Ctrl+U:** bold, italic, underlined
- **"- ", "1. " or "[] " at the start:** a list; Tab goes deeper
- **Ctrl+F, Ctrl+H, F3:** find, replace, find the next one
- **Ctrl+Z, Ctrl+Y:** undo, redo
- **Ctrl+Shift+V:** paste only the text

## Paint

- **S, I:** choose a part, pick up a colour
- **P, B, A, E:** pencil, brush, spray, eraser
- **L, R, O:** line, box, oval
- **F, T, G:** fill, text, glow
- **[ and ]:** thinner, thicker
- **X:** swap the two colours
- **Arrows:** move the chosen part, with Shift further
- **Space and drag:** move the sheet
- **Ctrl+Z, Ctrl+Y:** undo, redo

## Music box

- **Space:** play and stop
- **1 to 4:** choose a voice
- **A S D F G H J K L:** try the notes of this voice
- **Left and Right:** another pattern
- **Ctrl+C, Ctrl+V:** copy and paste a pattern
- **Delete:** clear the pattern

## Tally

- **Enter, Tab:** next cell below, or to the right
- **F2:** change the cell
- **= and a sum:** =A1*2, =SUM(B2:B9); click cells to put them in
- **Alt+=:** the sum of the numbers above
- **Ctrl+D, Ctrl+Shift+D:** fill down, fill to the right
- **Ctrl+Z, Ctrl+Y:** undo, redo

## Daybook

- **Alt+Left, Alt+Right:** the day before, the day after
- **Alt+Home:** today
- **Ctrl+F:** look for a word

## Album

- **Left, Right:** another picture
- **+ - 0 1:** larger, smaller, all of it, its real size
- **R:** turn it
- **F5:** slide show; Space waits, Escape ends it
- **E:** change it in Paint

## Terminal

- **Tab:** complete a name
- **Up, Down:** earlier commands
- **Ctrl+C, Ctrl+Z:** end the program, stop it for now
- **Alt+T, Alt+W, Alt+1 to Alt+9:** tabs
- **Ctrl and a click:** open an address or a file
- **help:** everything else

## Switchback, where roads are built

- **Arrows:** move the chosen point, with Shift further
- **Page up, Page down:** higher, lower
- **Tab, Delete:** the next point, take it away
- **Z, Y:** take back, do again
- **R, F, Escape:** ride from here, fly over it, back

## Launcher

- **Letters:** find a program or a file
- **A sum such as 12*7:** the answer, and Enter copies it

@html </div>
