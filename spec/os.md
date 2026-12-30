# Lantern: machine, system calls and libraries

Names: **Lantern** is the computer, **Wick** its CPU, **Tallow** the language, **Hearth** the
operating system, **Moth** the web browser and **Flit** Moth's JavaScript engine.

## 1. Devices (kernel only, `port_in`/`port_out`)

| Port | R/W | |
|---|---|---|
| 0x00 | W | debug console: write one byte |
| 0x01 | W | machine: 0 = power off, 1 = restart, 2 = test exit with status in 0x02 |
| 0x02 | RW | test exit status |
| 0x03 | R | RAM size in bytes |
| 0x04 | R | entropy: 32 random bits |
| 0x05 | R | 1 if the host is much faster than an interpreter (translator active) |
| 0x06, 0x07 | R | address after the kernel's code; address after its data and bss |
| 0x10 | R | milliseconds since power-on (u32) |
| 0x11 | R | microseconds since power-on (u32, wraps) |
| 0x12 | W | raise timer interrupt in N ms (0 cancels). Reading acknowledges |
| 0x13 | R | unix time, seconds |
| 0x14 | R | time zone offset in minutes to add to UTC |
| 0x20,0x21 | R | display width, height |
| 0x22 | W | frame buffer address: 32-bit pixels, `0xAABBGGRR` (red in the low byte), row length = width |
| 0x23 | W | dirty rectangle `x \| y<<16`, then |
| 0x24 | W | `w \| h<<16`: shows that rectangle |
| 0x25 | W | mouse pointer shape: 0 arrow, 1 text, 2 hand, 3 move, 4 resize ↘, 5 wait, 6 resize ↔, 7 resize ↕, 8 hidden, 9 resize ↗; plus 256 where a finger that moves up or down scrolls |
| 0x26 | R | what the screen is: 1 whole screen, 2 touched by fingers, 4 could be whole, 8 another tab runs the first Lantern (this one saves nothing), 16 the browser may forget what is saved, 32 it can be installed as an app now, 64 it runs as one, 128 only the user can install it (Safari on a phone or tablet: Share, Add to Home Screen), 1024 real web sites can be reached: something around the page opens lines for it, the helper in `relay/` or the Android app |
| 0x26 | W | asks for: 0 no whole screen, 1 whole screen, 2 keyboard on the screen, 3 none, 4 there is unsaved work, 5 there isn't, 6 the browser's question whether to install Lantern (right after a click or a key) |
| 0x30 | R | next input event: type (0 = none). Then 0x31, 0x32, 0x33 = a, b, c of that event. Type 10: the page around the machine was hidden (a = 1) or is back (0); the window with the keyboard gets Ev.Blur or Ev.Focus. Type 11: the user clicked into the page of port 0x91; its window comes to the front |
| 0x40 | W | disk number for the next command (0 system, 1 user) |
| 0x41 | W | first sector (512 bytes each) |
| 0x42 | W | memory address |
| 0x43 | W | sector count |
| 0x44 | W | command: 1 read, 2 write, 3 flush. Finishes at once |
| 0x45 | R | status of the last command: 0 ok |
| 0x46 | R | size in sectors of the selected disk. Writing it, and 0x47 for its first sector on the card, is for the first program of the chip only (`chip/rom.txt`); in the page nothing happens |
| 0x50.. | | network, see below |
| 0x60 | W | sound: voice 0–3 for the next three |
| 0x61 | W | wave: 0 square, 1 triangle, 2 saw, 3 noise, 4 sine |
| 0x62 | W | volume 0–255 (0 stops) |
| 0x63 | W | frequency in 1/16 Hz; takes effect immediately |
| 0x64 | R, W | sound from samples: how many streams there are (16); writing chooses the one for the next five |
| 0x65 | W | opens it: rate in Hz (1000–96000) \| kind << 24; kind 0 bytes (128 = silence), 1 sixteen bits, 2 sixteen bits, left and right. What waited is forgotten |
| 0x66 | W | volume 0–255 \| place << 8 (0 left, 128 middle, 255 right); at once, for what is waiting too |
| 0x67 | W, R | address of `{ptr, bytes}`: these samples are played after those that wait already. Then reading tells how many bytes were taken: all, or 0 when 30 seconds are waiting or more than two minutes come at once |
| 0x68 | R, W | how many samples (pairs for kind 2) still wait; writing anything forgets them |
| 0x90 | R, W | one of the pages that the browser outside can show in a window of ours (started by the helper in `relay/`), chosen with 0x92: length of its name, 0 = none; writing an address copies the name there |
| 0x92 | R, W | how many such pages there are; writing a number, from 0, chooses the one for 0x90 |
| 0x93 | W | address of a number n (up to 16) and n times x, y, width, height, key code, character: places on the screen that are keys for fingers, several at a time. The page sends them as key events |
| 0x91 | W | address of six numbers and a list: bits (1 it is open, 2 its window has the keyboard, from bit 8 the number of the page), x, y, width, height on our screen, then how many rectangles follow (up to 24) that no window covers, each x, y, width, height. The browser lays the page over our screen, cut to these |

**Input events**: type 1 key down, 2 key up: a = key code, b = character code point (0 if
none), c = modifiers (1 shift, 2 ctrl, 4 alt, 8 meta, 16 auto-repeat). Type 3 mouse move,
4 button down, 5 button up: a = x, b = y, c = button (0 left, 1 middle, 2 right) or buttons
held for moves, plus modifiers << 8; a move to −32768, −32768 says that the mouse has left the page. Type 6 wheel: a = x, b = y, c = distance in pixels (positive scrolls down).
Type 7: the host clipboard changed (read it through
ports 0x70–0x72). Type 8: the display now has size a × b. Type 9: files from the computer around us
wait at the ports 0x80–0x86; a, b = where they were dropped, -1, -1 = chosen in a dialog.

Type 12: how a game controller stands: a = its place 0–3 | its make << 4 (1 PlayStation, 2 Nintendo) | 256 if it is there, b = 17 buttons as bits
(`Btn`) | left trigger << 17 | right trigger << 24, 0–127 each, c = both sticks as four signed bytes, left x, left y, right x, right y. It comes with every change, and about
60 times a second as long as anything is held or leans.
Type 13: the machine is not where it was (section 9): a = 1 it has been thawed, 2 turned back, 3 it is about to be frozen: everything that waits in memory for the disk is written now.

Key codes: printable keys use the unshifted ASCII code (letters lower case). Others:
8 backspace, 9 tab, 13 enter, 27 escape, 127 delete, 256 left, 257 right, 258 up, 259 down,
260 home, 261 end, 262 page up, 263 page down, 264 insert, 265 shift, 266 ctrl, 267 alt,
268 meta, 269 print screen, 270 menu, 271–282 F1–F12.

**Clipboard.** 0x70 R: byte length of the text on the host's clipboard side. 0x71 W address: copy it
there. 0x72 W address of `{ptr, len}`: offer that text to the host clipboard.

**Network.** The card offers byte streams, not packets. 0x50 W selects a connection slot 0–15.
0x51 W address of a request block `{host_ptr, host_len, port, flags}` (flags bit0 = TLS) and
opens the slot. 0x52 R status: 0 closed, 1 connecting, 2 open, 3 finished (peer closed, data may
remain), 4 failed. 0x53 W buffer address, 0x54 W length then *send*; 0x55 R bytes waiting;
0x56 W max length then *receive* into the buffer, 0x57 R bytes actually received or sent. 0x58 W
closes. 0x59 R: bitmask of slots with news; reading acknowledges the interrupt.

**Files in and out.** What the user drops on the page or chooses waits in a queue; the next five are about its first
file. 0x80 R: how many wait. 0x81 R: how many are still being read. 0x82 R: bytes of its name (a path with `/`
if it came in a folder; an empty folder ends with `/`); 0x83 W address: copy the name there. 0x84 R: its size, -1 if it
could not be read. 0x85 W address of `{ptr, position, len}`: copy a part of it. 0x86 W: done with it. The other way:
0x87 W address of `{ptr, len}` begins a file with that name, 0x88 W address of `{ptr, len}` adds a part, 0x89 W 1 hands
it over (the browser saves it as a download), 0 forgets it; 0x89 R: 1 if somebody takes files. 0x8A W asks the user to choose:
1 files, 2 a folder, 3 one file.

**A file in the address of the page** (section 7). 0xA0 R: 0 none, 1 there is one and this is a visit, 2 the link was cut off, 3 it was
changed on the way, 4 it needs a newer page, 5 it holds too much; 9: this is no visit, but the file that waits at 0x82 was kept in one.
0xA1 W chooses: 0 the file, 1 its name, 2 the address that links begin with; 0xA1 R: how many bytes that is. 0xA2 W address of
`{ptr, position, len}`: copy a part of it. 0xA3 W 1 asks the user, outside of the machine, whether to keep the file; 0xA3 R: 1 if somebody can be asked.

**The other Lanterns** (section 8). Up to five others can be there, person 0 to 4, each with seven channels; a channel's number is person × 8 + 0 to 6 (the eighth is the page's own, section 9). 0xB0 R: how it stands (`WireIs`: 0 there is no wire here, 1 nothing yet, 2 making an invitation, 3 the link is ready, 4 making an
answer, 5 the code is ready, 6 joining, 7 joined, 8 ended), 0xB1 R: why it ended (`WireWhy`), 0xB2 R: `WireFlag`, 0xB3 R: milliseconds there and back, for person 0. 0xB0 W: 1 invite in the
same house, 2 over the internet, 3 accept the invitation that waits, 4 forget it, 5 hang up, 6 call off only what was begun last, from 16 on: the end with person 0, 1, … 0xB4 R: bytes of the link or code to pass on, 0xB4 W
address of `{ptr, position, len}`: copy a part of it. 0xB1 W address of `{ptr, len}`: a text that was pasted. 0xB5 W address of `{ptr, len, person}`: open the channel of that name. 0xB6 W chooses
a channel 0–39; for that one 0xB7 R: bytes of the next message, -1 none; 0xB7 W address of `{ptr, room}`: take it; 0xB8 R: 1 if it is open over there, too; 0xB8 W address of
`{ptr, len}`: send. 0xB9 W closes the channel of that number. 0xB5 R: how the last of these went. 0xB6 R: what has news, one after the other: channel + 2, 1 = how it stands, 0 = nothing more, and the interrupt (bit 4) is over.
0xBA W address of `{person, then room for state, why, flags, ms there and back, serial number}`: fills in the rest.
0xC8 W address of `{what, value}`: talking (`VoiceDo`, but not Name), 0xC9 W address of `{person or -1, then room for four numbers}`: `WireVoice` of that one or of oneself, 0xCA W address of `{ptr, len, person}`: what the signs of the
page call that person. 0xCB W address of `{what, a, and for Hand kind, three numbers}`: `ScreenDo`; 0xCC W address of `{person, address of points or 0, how many, tw, th, sx, sy, sw, sh, all, then room for ten numbers}`: `WireSight`.
0xC8 R: how the last of these went (0 or more, or an `Err`). In 0xB6, 42 is news about talking, 43 + person news about screens. 0xCD to 0xCF are free.

**The whole machine** (section 9). 0xC0 R: `CarryIs`, what the page can do with it: 1 freeze it, 2 open a frozen one, 4 turn it back, 8 moments for that are kept, 16 turning back can be undone, 32 the computer that was here
before is on the shelf, 64 this one is on a visit, 128 something is under way, 256 the browser keeps its disk. 0 = none of this. 0xC0 W: `CarryDo` | person << 8, a wish; the page asks the user. 0xC1 R: how much of what is under way is done, 0 to 100, or -1.
0xC2 W, at the start, once for each of its lists of free memory: address of `{first address, pages, address of the lengths, address of the owners}`, so that the page needn't take what is unused. 0xC3 R: how many seconds it can be turned back.

**The Store** (section 10). 0xD0 R: `StoreIs` | `StoreWhy` << 8 | `TriedIs` << 16. `StoreIs`: 1 there is a way to its shelf, 2 a package can be tried in a machine of its own, 4 something is on its way, 8 all of it is here, 16 it failed; `StoreWhy`: 1 no answer, 2 nothing is there,
3 too much, 4 no proper answer, 5 only a part, 6 nothing for 30 seconds; `TriedIs`, how the last try ended: 1 it still runs, 2 the user went back, 3 the user wants to keep it, 4 it could not be tried. 0xD0 W: address of `{what, ptr, len}`: asks, `StoreDo`: 0 never mind, 1 the list, 2 the package with
this name, as "ants-3". 0xD1 R: how many bytes came; W: address of `{ptr, position, len}`: copies a part of them there. 0xD2 R: how many it will be, 0 = nobody knows. 0xD3 W: address of `{ptr, len of a name, ptr, len}`: tries this package; R: 1 if the last wish at 0xD0 or 0xD3 was taken. In a visit,
and while a friend's hands are on the machine, all of them read 0 and hear nothing. No address goes through these ports: where the shelf lies, only the page knows (`host/store.js`).

## 2. Program files (`.lx`)

Header of eight u32: magic `WCK1` (0x314B4357), code bytes, data bytes, bss bytes, entry offset in
code, relocation count, stack bytes, bytes for a debugger (0 in ordinary programs). Then code, data, relocations, and what a
debugger wants to know: names, types and places of the variables, lines (`tlw build --look`; described in `toolchain/look.js`, read by `lib/look.tlw`). The loader puts code in the
code zone (16-byte aligned) and data+bss anywhere (16-byte aligned, bss zeroed). Each relocation
names a 32-bit word: bits 0–29 offset, bit 30 set = the word is in data (else in code), bit 31 set =
add the data base (else the code base).

A program starts at `rt_start(args: []str)` on a fresh thread with `tp` pointing to its thread block
(word 0 = stack limit, word 1 = upper end of the stack).

## 3. System calls

`sys(n, args…)` in Tallow; use the wrappers in `lib/sys.tlw`. Results ≥ 0 are success,
negative values are errors: -1 not found, -2 bad argument, -3 exists, -4 no space, -5 is a
directory, -6 not a directory, -7 not empty, -8 read only, -9 too many, -10 closed, -11 try again,
-12 not permitted.

| n | Name | |
|---|---|---|
| 1 | `exit(code)` | |
| 2 | `write(handle, ptr, len)` | 1 = standard output, 2 = messages: inherited from the parent; the terminal if handle 1 is one; else the debug log |
| 3 | `read(handle, ptr, len)` | 0 = standard input. 0 bytes = end. Blocks |
| 4 | `mem_get(bytes)` | whole pages (4 KiB), zeroed → address, or 0 |
| 5 | `mem_put(addr)` | give back a block from `mem_get` |
| 6 | `time_ms()` | since power-on |
| 7 | `time_us()` | |
| 8 | `clock(out: *[2]i32)` | unix seconds, zone offset minutes |
| 9 | `sleep(ms)` | |
| 10 | `yield()` | |
| 11 | `random()` | 32 bits (may be negative: no errors) |
| 12 | `panic(ptr, len)` | report a fatal message and end the process |
| 13 | `log(ptr, len)` | host debug console |
| 14 | `drop_next(name, max, out: *DropInfo)` | the first file that waits for this process: length of its name, 0 = none → `DropInfo { size, left, coming }` |
| 15 | `drop_read(position, buf, len)` | bytes of it |
| 16 | `drop_done()` | the next one, please |
| 17 | `host_ask(kind)` | lets the user choose 1 files, 2 a folder, 3 one file; then comes DROP_FILE. -12: nobody there to ask |
| 18 | `host_give(what, ptr, len)` | 0 a file with this name begins, 1 a part of it, 2 hand it over, 3 forget it |
| 19 | `host_screen(what)` | -1 only looks, else as port 0x26 → its bits |
| 20 | `open(path, len, mode)` | 1 read, 2 write (create + truncate), 3 read/write (create), 4 append → handle |
| 21 | `close(handle)` | |
| 22 | `seek(handle, pos, whence)` | 0 start, 1 current, 2 end → position |
| 23 | `stat(path, len, out: *Stat)` | `Stat { kind (1 file, 2 dir), size, mtime, readonly }`, all i32 |
| 24 | `mkdir(path, len)` | |
| 25 | `remove(path, len)` | file or empty directory |
| 26 | `rename(p, plen, q, qlen)` | |
| 27 | `list(path, len, buf, buflen)` | entries as `kind byte, name, 0` → bytes needed |
| 28 | `sync()` | writes everything to the disk; closing a written file, `mkdir`, `remove`, `rename` do it too |
| 29 | `disk_info(path, len, out: *DiskInfo)` | total and free KB, files, most files, of the disk the path is on |
| 30 | `spawn(path, len, args, nargs, in, out)` | args: `*str`; in/out handles or -1 → pid |
| 31 | `wait(pid)` | → exit code |
| 32 | `kill(pid)` | exit code 130 |
| 33 | `pipe(out: *[2]i32)` | read end, write end |
| 34 | `ps(buf, max)` | `ProcInfo` records → count |
| 35 | `getpid()` | |
| 36 | `poll(handle)` | bytes readable now without blocking; -10 at end. For the writing end of a pipe: bytes it has room for |
| 37 | `chdir(path, len)` | relative paths start here; children inherit it. Starts as `/home` |
| 38 | `getcwd(buf, max)` | → length |
| 39 | `job(pid, what)` | 0 interrupt: ends all descendants of pid and sets its "interrupted" flag; 1 detach: pid leaves its family; 2 was I interrupted? (clears the flag); 3 end pid and its descendants; 4 is pid alive? (0 or -1); 5 pid works in the background: 0 passes it and its descendants by, 3 does not, and it is stopped when it reads from the terminal; 6 it is in front again; 7 stop, 8 continue all descendants of pid (8 also pid) → how many; 9 as `wait`, but -11 when pid was stopped; 10 (pid, 10, out: *[256]i32) where the program that crashed last stood: pc and return address counted from its code, address of its code, number of words that follow, its stack; 11 I deal with interruptions myself: 0 only sets my flag then, and a read that waits gives -11; if I haven't looked at the flag when the next one comes, I am ended |
| 40 | `win_open(w, h, title, tlen, flags)` | → window id |
| 41 | `win_close(id)` | |
| 42 | `win_surface(id, out: *Surface)` | pixels, w, h, stride (in pixels) |
| 43 | `win_present(id, x, y, w, h)` | show part of the surface |
| 44 | `win_title(id, ptr, len)` | |
| 45 | `event(out: *Event, timeout_ms)` | -1 = wait forever, 0 = poll → 1 if an event was written |
| 46 | `win_cursor(id, shape)` | |
| 47 | `win_resize(id, w, h)` | |
| 48 | `screen(out: *[2]i32)` | usable desktop size |
| 49 | `win_timer(id, ms)` | periodic EV_TIMER, 0 stops |
| 50 | `clip_set(ptr, len)` / 51 `clip_get(buf, max)` | clipboard → length |
| 52 | `win_list(buf, max)` | `WinInfo` records of all framed windows, oldest first → count |
| 53 | `win_focus(id)` | raise, restore if minimised, and focus |
| 54 | `win_minimize(id)` | |
| 55 | `win_move(id, x, y)` | its own, or one of a program that it looks into (106) |
| 56 | `sys_info(out: *SysInfo)` | memory, load, uptime (`lib/sys_types.tlw`) |
| 57 | `pipe_mark(handle, value)` | a number kept with a pipe, value -1 only reads it. A terminal puts its size on its pipes (columns \| rows << 16), so 0 = this is no terminal |
| 58 | `handle_copy(from, to)` | handle `to` becomes the same as `from`; from -1 closes it |
| 59 | `code_mem(what, a, b)` | memory for instructions made at run time: 0 get a bytes → address or 0; 1 give back what is at a; 2 the b bytes of instructions at a changed |
| 60 | `net_open(host, hlen, port, flags)` | → connection |
| 61 | `net_send(c, ptr, len)` / 62 `net_recv(c, ptr, len)` | never block; -11 = nothing yet, recv 0 = end |
| 63 | `net_status(c)` / 64 `net_close(c)` | status as the device's 0x52 |
| 65 | `notify(ptr, len)` | a message in the corner: title, newline, more, newline, a path that a click opens |
| 66 | `note_take(buf, max)` | for the dock: the next message → length, 0 = none |
| 67 | `screen_copy(x, y, w, h, to: *u32)` | the pixels on the screen; black beside it |
| 68 | `file_watch(slot, path, len)` | FILES comes when something in this directory changes; four slots |
| 69 | `desk_set(n, win)` | workspaces 0–2: n -1 asks → the shown one \| their number << 8; n, 0 shows it; n, win takes a window there |
| 70 | `sound(voice, wave, volume, freq16)` | |
| 95 | `theme_get(out: *[40]u32)` / `theme_set(t)` | the colours of all windows, places `Tint` in `lib/sys_types.tlw` → 1, or 0 if nobody has chosen any. Setting them sends THEME to every window. `lib/theme.tlw` works them out, the desktop sets them |
| 96 | `joy_state(n, out: *Joy)` | how game controller n stands, counted from 0: `{on, kind, buttons (Btn), left, right, x, y, rx, ry}`; the triggers 0–127, the sticks −127–127, right and down positive → how many there are. For a program whose window has not the keyboard it is at rest |
| 97 | `win_joy(id, map: *JoyMap)` | the buttons of controllers are keys in this window; null: a pointer as everywhere. `gm.buttons` in `lib/game.tlw` does it for games |
| 106 | `look_do(pid, what, a, b)` | looks into another program, see below. `LookDo`: 0 takes it (it stands still at once), 1 lets go of it, 2 it stands still, 3 it goes on (a: how deep the stack may be for soft stops, 0 = anywhere), 4 one instruction, 5 its stops are now the b addresses at a, 6 waits until it stands still or has ended → why (`LookWhy`), 7 the next program that I start stands still before its first instruction and is mine, 8 (of itself, pid is ignored) at `a` I tell about myself, and if somebody looks into me and b isn't 0, I stand still → 1, or 0 if nobody does, 9 the word at a of its data becomes b |
| 107 | `look_state(pid, 0, out: *Held)` | does it stand still, why, its registers, where its code, data and stack are (`lib/look_types.tlw`) |
| 108 | `look_read(pid, at, buf, len)` | copies from its memory while it stands still → bytes, fewer where its pages end, 0 = nothing of it is there. Its own instructions are seen where stops stand |
| 109 | `look_words(pid, buf, len, which)` | which 0: what it said when it crashed, 1: the path of its file → how long that is |
| 90 | `pcm_open(rate, kind)` | → a stream of samples (port 0x65), -9 = all are taken. It ends with the program |
| 91 | `pcm_write(stream, ptr, bytes)` | plays them after what waits already → bytes taken, all or 0 |
| 92 | `pcm_level(stream, volume, place)` | 0–255 each, 128 = middle |
| 93 | `pcm_left(stream)` | how many samples still wait |
| 94 | `pcm_stop(stream, close)` | forgets what waits; close 1 also gives the stream back |
| 71 | `power(mode)` | 0 off, 1 restart, 2 erase the user's disk and restart |
| 72 | `win_zone(id, zone)` | puts a window at 1 left, 2 right half, 5, 6, 9, 10 a quarter (one of those + 4 above, + 8 below), 15 everything, 0 where it was, 16 closes it |
| 73 | `win_rect(id, out: *[4]i32)` | x, y, width, height with its frame |
| 74 | `win_hole(id, x, y, w, h, page)` | shows a page of the browser outside, by its number, in that part of the window (w = 0: closes it). One at a time; -1 = there is no such page |
| 75 | `outside_name(page, buf, max)` | the name of such a page, numbered from 0 → its length, 0 = there are no more |
| 76 | `link_info(out: *LinkInfo)` | the file in the address of the page, `{state, size, bytes of its name}` → `LinkIs` (port 0xA0) |
| 77 | `link_read(what, at, buf, len)` | 0 that file, 1 its name, 2 the address for links, from byte `at` → bytes |
| 78 | `link_ask()` | asks the user whether to keep that file; the answer never comes in here. -12: this is no visit |
| 80 | `wire_state(out: *WireInfo)` | the other Lanterns, all together: `{state, why, flags, rtt, bytes of the link or code}` → state (`WireIs`). Who asked once gets WIRE with x = -1 when it changes |
| 81 | `wire_do(what)` / `wire_do(0, ptr, len)` | `WireDo`: 1 invite in the same house, 2 over the internet, 3 accept the invitation that waits, 4 forget it, 5 hang up, 6 call off what was begun last, 16 + n the end with person n → state; 0: a text that was pasted → `WireTook`: 1 an invitation, 2 the answer, below 0 what is wrong with it |
| 82 | `wire_text(at, buf, len)` | the link or code to pass on, from byte `at` → bytes |
| 83 | `wire_open(name, len, who)` | a channel to person 0–4, whether somebody is there or not; 1 to 16 of a–z, 0–9 and - → its number. -3 = a program here has it open, -9 = all seven are, -12 = no wire here |
| 84 | `wire_close(ch)` | the end of a program closes its channels |
| 85 | `wire_send(ch, ptr, len)` | a message of up to 16,384 bytes, whole or not at all. -11 = too much is on its way (WIRE tells when to go on), -10 = nobody has it open over there |
| 86 | `wire_recv(ch, buf, max)` | the next message → its length. -11 = none, -10 = none, and nobody has it open over there, -4 = it is larger than `max` and stays |
| 87 | `wire_peer(ch)` | 1: a program over there has it open, too |
| 88 | `win_pad(id, list: []PadKey)` | up to 16 places in the window that are keys for fingers while it is in front; none takes them away. `ui.pad` in `lib/ui.tlw` draws such buttons |
| 89 | `wire_who(who, out: *WirePerson)` | about person 0–4: `{state, why, flags, ms there and back, serial}` → state: 7 is there, 8 not any more. The serial number changes when it is somebody else |
| 98 | `carry(what, who)` | a wish for the whole machine, `CarryDo`: 1 freeze it into a file, 2 send it to person `who` of the wire, 3 open a frozen one, 4 bring back the one from before, 5 show the last minutes, 6 keep them, 7 don't, 8 undo turning back, 9 forget the ones from before, and the last minutes. The page asks the user (not for 6, 7 and the last minutes); the answer never comes in here. A program that wants to be out of the picture ends first or at once. -12: nobody here can do that |
| 99 | `carry_state(out: *CarryInfo)` | `{can (CarryIs, port 0xC0), done, seconds}` |
| 102 | `wire_talk(what, value)` / `wire_name(who, name)` | `VoiceDo`: 0 leave the talk, 1 talk (the browser is asked for the microphone), 2 only listen, 3 mute, 4 speak again, 5 how loud: person \| 0–100 << 8. Only Tin Can may do 0 to 4; 1, 2 and 4 work only within 5 s after a click or a key in the page, and not while somebody else has mouse and keys: -12. -3 = another program does this. The end of the program closes the microphone. 6: the signs of the page call that person so (up to 100 bytes; what can't be seen is left out) |
| 103 | `wire_voice(who, out: *WireVoice)` | person 0–4, or -1 for oneself: `{flags (VoiceIs), level, volume, why (VoiceWhy)}` → the flags. Who asked once gets WIRE with x = -2 when it changes |
| 104 | `wire_screen(what, a)` / `wire_hand(who, h: *WireHand)` | `ScreenDo`: 1 show the screen to the persons in the bits a (-1 all; only within 5 s after a click or a key) → how many, 0 stop that; both only for Tin Can; 2 look at the screen that person a shows, 3 leave it, 4 ask for mouse and keys there, 5 give them back. -12 = not now or not this program, -10 = nobody shows one there, or that Lantern can't. All of it ends with the program. 6: something that mouse or keys do over there: `{kind, a, b, c}` like the events of port 0x30, kinds 1 to 6 |
| 105 | `wire_sight(who, s: *WireSight, to)` | how it stands with person 0–4 (`SightIs`), the size of the screen there, its pointer; with `to`: copies the part sx, sy, sw, sh of it, made as large as tw × th, there; only what is new, or all → the flags. Who asked once gets WIRE with x = -3 - person when something changes |
| 110 | `store_ask(what, name)` | the Store asks for its list (1), a package (2, "ants-3"), or for nothing any more (0). One thing at a time → 0, or -10: there is no way |
| 111 | `store_state(out: *StoreInfo)` | `{is (StoreIs), why (StoreWhy), tried (TriedIs), have, all}`: how it goes → `is`. There is no event for it: look again until it isn't Busy |
| 112 | `store_read(at, buf)` | what came, from byte `at` → bytes |
| 113 | `store_try(name, data)` | a package in a machine of its own (section 10), within 5 s after a click or a key. This machine sleeps meanwhile; then `tried` says how it ended |

**Looking into a program** (`os/look.tlw` in the kernel, `lib/look.tlw` for programs, `bin/look.tlw` on the command line). One program may look into
another that it has started itself, or that was started below it. Programs of the system disk may look into every program of the user, because there it
was the user who pointed at it. Nobody looks into a program of the system disk, into one that is waiting for him, or into one that somebody else looks into (-12, -3).
The one exception is a program of the system disk that carries out the user's programs and says so itself, with `look_do(.., 8, ..)`: Python does. Started with
7 before it, it belongs to the one who started it from that moment on; one that never says so just runs. Memory can be read while the program stands still,
and only what belongs to it. Two things are ever written into it: single words of its data (9; never its code), and `brk 77` in place of an instruction, a stop;
the kernel keeps what stood there, and up to 8192 of them can be set. An address with bit 0 set is a soft stop: it only counts while `sp` is not below
what was given when it went on, so that a step over a line passes by the calls that lie deeper. A `hint` under a stop (`tlw build --look` puts one before
each statement, see `spec/cpu.md`) is simply left out when it goes on; for any other instruction the kernel puts it back for one step, and works out
where it leads. While it stands still, a program makes no sound, its windows stay in sight above others but don't have the keyboard, keys and clicks that
meant it are dropped, and the X of its window ends it. A crash or `panic` makes it stand still, too (why 5); going on then ends it as it would have ended.
When the one who looks ends, all stops go away and the other goes on; when the other ends, he gets LOOK with why 6. For a program that looks and has
called `job(0, 4)`, Ctrl+C in its terminal only interrupts his waiting (-11).

*One step back* isn't there yet, but has a place: `How` in `lib/look.tlw`, and a button left of "One line". Everything that is shown comes through `Looker.mem` and
`look_state`; if these two answer from an earlier moment, calls, variables and what has changed follow by themselves. What it needs of the moments that the page
keeps for turning back is to read them from inside without turning: when they were, and for one of them a page of memory (the registers of a program lie in the memory of the kernel).
Turning the whole machine back would take the one who looks along.

**Pipes** hold 16 KB; `write` may take less than asked (use `write_all`). Writing 0 bytes gives the reader one "end of file"
without closing the pipe (Ctrl+D). A program without windows that writes to handle 1 when nobody reads it any more is ended
(code 141); otherwise the call returns -10. Files opened with mode 4 always write at the end. A child shares the position
of the files it inherits. `/dev/null` can be opened: it reads as empty and swallows what is written. `/dev/keys` is the keyboard of the terminal
around a program even when its input is something else (a pager in a pipe). A file that is open can't be removed or replaced (-12).

Window flags: 1 resizable, 2 no frame, 4 centred, 8 stays on top, 16 covers the whole screen,
32 desktop (always at the bottom, never focused by a click on it unless nothing else is), 64 dock
(sits along the bottom edge, on top; its height is taken off the usable desktop), 128 files can be dropped on it, 256 does not take the
focus when it opens.

`WinInfo { id, pid, state, title: [52]u8 }` (64 bytes; state bit 0 = focused, bit 1 = minimised, bit 2 = on another workspace, bits 8–15 its workspace, 16–23 its zone; title ends with 0).
`ProcInfo { pid, state (1 ready, 2 waiting, 3 stopped, 4 held by a debugger), mem_kb, cpu_ms, name: [48]u8 }` (64 bytes).

`Event { kind, win, x, y, key, ch, mods, button }` (all i32). Kinds: 1 KEY_DOWN, 2 KEY_UP, 3
MOUSE_MOVE, 4 MOUSE_DOWN, 5 MOUSE_UP, 6 WHEEL (`button` = distance), 7 CLOSE (the program should
close the window), 8 RESIZE (x,y = new size; the surface was replaced), 9 FOCUS, 10 BLUR,
11 TIMER, 12 NET (x = connection), 13 PAINT (redraw everything), 14 MOUSE_LEAVE, 15 DROP_FILE (files wait at `drop_next`; x, y = where they were dropped, -1 if chosen),
16 WINDOWS (sent to docks: the window list changed), 17 PIPE (x = handle: data or end arrived on a
pipe this process reads), 18 NOTE (to docks: a message waits), 19 FILES (x = slot of `file_watch`),
20 WIRE (x = channel: messages, room to send, or somebody came or left; -1: `wire_state` changed, -2: `wire_voice`, -3 - person: `wire_sight`),
21 THEME (the colours of the windows changed: ask for them with `theme_get` and draw everything),
22 JOY (for the dock: a game controller came or left, key = how many there are now),
30 LOOK (to the one that looks into a program: x = its pid, y = why it stands still now (`LookWhy`), 6 = it has ended, key = its exit code).
Coordinates are relative to the window's surface. Mouse events keep coming to a window
while a button pressed inside it is held.

**Keys the system keeps.** Meta alone, Ctrl+Space or Alt+F1: the launcher. Alt+Tab, Ctrl+\` or Alt+\`: the next window. Alt+F4 closes. Meta or
Ctrl+Alt with an arrow: zones; with 1–3: workspaces, with Shift the window comes along. Print or Ctrl+Alt+P: a picture of the screen, with
Alt or Shift of the window. Everything else goes to the focused window, F5 as well. Browsers keep Ctrl+W, Ctrl+N, Ctrl+T and Ctrl+Tab for
themselves, on Windows also Alt+F4 (it closes the browser): programs need another way for what these do, and texts for users should not name them alone.

When the screen gets a new size, what was wholly in sight stays so, in width and in height each by itself: a window that doesn't fit is pulled in, one that is too large and can be resized gets zone 15, and both go back to their own place with the next size that has room for it, unless they
were moved meanwhile. What the user had put half outside keeps 60 points in sight.

**Game controllers** (`os/joy.tlw`). A window can have keys for the buttons (call 97): then the left stick and the four arrows are arrow keys unless the map says
something else, an arrow that is held repeats, the right stick moves the pointer, and pressing it down clicks. In all other windows the left stick moves the pointer, A clicks
(or is Enter, when the arrows were used last), X is the right button, B Escape, the right stick the wheel, Start the launcher, L and R page up and down. The page around the
machine can't move its own pointer, so the system draws one until the mouse moves again. Player 1 is the first controller that is there, in the order of the browser.

**Codes of the terminal** beyond the usual ones for colours and the cursor: `ESC]7;DIR;CODE BEL` the shell waits in DIR, the last command ended
with CODE; `ESC]8;HZ;MS BEL` plays a note; `ESC]0;TEXT BEL` the title of the tab; `ESC]6;NAME;TEXT BEL` a program with a prompt of its own reads the next line: Up and Down go through what was typed there before (kept in
/home/.NAME_history), TEXT stands in the line already; `ESC]9;park;N BEL` puts the separate screen of job N aside, `back`
shows it, `gone` forgets it, `busy` says that a line typed ahead runs now.

**Limits.** 64 programs, 32 handles each, 16 connections, 8 messages waiting for the dock; 16 MB on the clipboard (-4), 64 MB of arguments for
`spawn` (-4), 255 bytes for the name of a host (-2), 1000 bytes of a panic, 64 KB at a time for the log. **Exit codes** the system gives: 101 stopped by a fault or a panic, 130 by
`kill` or Ctrl+C, 141 nobody reads the output any more.

## 4. Address space and safety

Hearth runs all programs in one address space. What keeps programs apart is the language: bounds
checks, null traps, stack checks. A program that traps is ended and its memory, windows and files
are released; the rest of the system keeps running. This is honest about its limit: a stray raw pointer
can still damage another program.

## 5. Files

`/sys` is the read-only system disk made by the build (`/sys/apps/*.lx`, `/sys/bin/*.lx` command line
tools, `/sys/web/**` built-in internet, `/sys/share/**`). `/home` is the user's disk and persists
between visits. `/tmp` lives in memory. Files dropped on the page go to `/home/Downloads`, or to the folder shown in the
window under the pointer. `/home/.settings` holds one `key=value` per line. The Daybook keeps `/home/Daybook/YYYY-MM-DD.txt`; the
desktop says lines of today's page that begin with a time when it is that late. Programs from the Store lie in `/home/.programs`,
what they keep in `/home/.kept` (section 10).

A road for Switchback, `/home/Roads/NAME.road` or a `.road` in `/home/Downloads`, is a file of at most 1600 bytes: the points on the map with what lies between them, up to three short cuts, and ten numbers about the
country. `apps/switchback/plan.tlw` describes and reads it. The reader checks the sum, the lengths and the range of every number before anything is built; what is formally right but can't be driven is still built, within
bounds (3.2 km, 1.9 km of land), and `apps/switchback/mend.tlw` says what is wrong with it. Best times and lights of earlier runs hang on a check sum of points and short cuts, so a changed road begins anew and a renamed one doesn't.

At every start the kernel walks through the user's disk. If it is damaged it is put in order; files whose directory is lost go to `/home/Recovered` as "file N"
and "folder N", and a message in the corner says so. `file_write` (`lib/sys.tlw`) writes a new file beside the old one, `.saving-PID`, and renames it, so that a full disk
or a power cut leaves the old version.

## 6. Running programs without the OS

`node tools/tlw.js run prog.tlw args…` implements these calls on the host: files map to the real
directory given with `--root DIR` (default: the current directory; `/x` means DIR/x), windows are
off-screen. Options: `--interp` slow exact engine, `--check` additionally verifies memory use (heap
overruns, use after free, reads of undefined registers), `--shot FILE.png` saves the last window
presented, `--events FILE.json` feeds input, `--time` prints statistics. A crash prints a stack
trace with source lines.

## 7. A file in a link

`share FILE`, and "Share as a link…" in the Editor and in Files, put a whole file into the part of an address that browsers keep to themselves:

    https://…/lantern/#p=1 and then, in base64url (without =):
    check sum of all that follows (crc32, 4 bytes) | length packed (3) | length unpacked (3) | packed: length of the name (1), name, bytes of the file

Numbers begin with their lowest byte, packed is raw deflate. A file may have 256 KB, and 48,000 bytes packed: a link of 64,000 letters. Blanks and line
ends in it say nothing, and what follows the end is ignored. `lib/link.tlw` writes this, `host/link.js` reads it.

Who opens such an address is a **visitor**. All programs share one memory (section 4), so what a stranger sent could take over the machine
it runs on; that machine therefore has nothing to take. Its user disk is empty and in memory only, and what the browser has stored is not even opened. It has no
helper, no pages around it, can't save files outside or ask for any, and may write to the clipboard only right after a click or a key. Nothing starts by itself.
These rules are in `host/visit.js`, `host/main.js` and `host/shell.js`, outside of the machine, and so are the strip above the screen that says that this is a visit, and "Keep the
file". That needs a real click there. It hands over the text of the link, nothing the machine made: to a Lantern that is open in another tab, or
through the page's `sessionStorage` to the one that starts next. There the link is checked again, its name is cleaned (no path, no invisible letters, not hidden,
at most 55 bytes, never `.lx`), and it goes to `/home/Downloads` beside what is there. It is not started. `tests/host/visit.test.js` lets a ROM try all ports of a visit.

## 8. Lanterns on a wire

Two people, each with a Lantern in a browser, are joined by a WebRTC data channel: straight from browser to browser, encrypted by them. No server of ours takes part. The two short
texts that the browsers need to find each other are carried by the people: a link one way, a code the other. `host/wire.js` does all this; the program `Tin Can` puts it into words.

    https://…/lantern/#m=1 and a=1, then in base64url: check sum of the rest (crc32, 3 bytes) | flags (1): 1 an answer, 2 over the internet,
    4 waits for the keys, from 16 the number of addresses | in an answer: which invitation (2) | letters of the name and of the password (1, 1) | both,
    6 bits a letter | fingerprint of the key (32) | addresses: kind (0 IPv4, 1 IPv6, 2 a random name; + 4 seen from outside), address, port (2)

What browsers write for each other (SDP) is pages long; everything else in it is the same each time and is written anew on the other side. "In the same house" asks nobody
anything. "Over the internet" lets the browser ask two public servers (STUN: `stun.l.google.com:19302`, `stun.cloudflare.com:3478`) how its address looks from outside; they get nothing else. There is no
relay, so some pairs of networks can't be joined. Before a choice was made not even the browser's part for it is created. In a visit (section 7) there is no wire at all.

**More than two.** Who invites can invite again, each friend with an own link, up to five. That one is in the middle and has a data channel with each; the others have only the one with the middle, whose page
passes on what they send each other. For programs there is no difference: `wire_who` tells of five persons, and each has channels. For a guest, person 0 is the one in the middle, who alone can invite. When the middle
hangs up, it is over for all. The page in the middle could read what it passes on, and nobody else can.

**Frames** on the data channel begin with their kind: 0 HELLO (`LW`, version, since 1.4 one byte more: 1 can talk, 2 can show a screen), 1 OPEN (channel, counter, name), 2 CLOSE (channel, counter), 3 DATA (channel, counter, message), 4 CREDIT (channel,
counter, bytes read so far), 5 PING and 6 PONG (4 bytes), 7 BYE, 8 GROUP (from the middle: your number, then the numbers of the other guests; again after each change), 10 ABLE (from the middle: number and that byte of each other guest), 11 VOICE, 12 SCREEN (both below), 9 VIA (a guest's number, then a frame of kind 1 to 7 or 12: from a guest to be passed on
to that one, from the middle passed on from that one). A number is given again only after 255 others. A channel works when both sides have opened the name; the numbers may differ. 131,072 bytes may be on their way in a channel, a message counts
for 8 more than it has, and only reading makes room: a slow program slows the other side down, and nobody can fill the other's memory. A frame that breaks these rules, or more than 4,000 in a
second, ends the connection; so do 20 seconds in which the browsers don't hear each other. A guest who breaks them towards another guest is not heard by that one any more; one who sends more than the middle can pass on is shown out.

**Older Lanterns.** 1.2 and 1.3 read only the first four bytes of HELLO, say nothing about what they can, and are never sent one of the kinds 10 to 12: for them nothing has changed, and the links are the same. Behind a middle that old
nobody can do the new things, not even two guests of 1.4. Tin Can says so on both sides (the older one gets it as an ordinary message).

**Talking** (`host/voice.js`) uses the browser's own sound (Opus, encrypted by the browsers) on the connection that stands. The line for it is made when both sides take part, always by the one who invited, so that two offers never meet.
Over the wire go only five bytes each way, the number of the format and of the stream: `describe` writes the text that browsers want from what is known already, and no text of the other side reaches a browser. A guest has one line, to the
middle. The page in the middle mixes for each guest what the others and it say, without that guest's own voice, each as loud as that guest wants it; for two there is nothing to mix, and the microphone goes out directly. Echo, noise and loudness are the browser's business.
After its kind a VOICE frame has: 1 OFFER and 2 ANSWER (format, stream (4)), 3 NO (this browser didn't manage it), 4 STATE (a guest: `VoiceIs` 1 to 8), 5 ALL (the middle: its own bits, then number and bits of each other guest in the talk), 6 VOLUME (whose, 0 the
middle, then 0 to 100).
*Nobody opens somebody else's microphone:* the browser is asked in one place only, that place wants a real click or key in this page less than five seconds ago, and no frame leads there. What others say about themselves is held against them: who says that the microphone is
closed is not played, whatever arrives. It is closed (the track is stopped, not only silent) when one leaves the talk, when nobody is left, when the line ends, when the program that opened it ends for whatever reason, when the machine stops, starts again or goes off, and with the page.

**Showing the screen** (`host/show.js`, packed by `host/tiles.js`; the window is `apps/shoulder.tlw`). The screen is cut into tiles of 32 × 32 points; what the machine puts on it is compared with what was there, and only tiles that differ are sent. A tile of one colour is
three bytes. Letters and windows are packed exactly: for each point, is it like the one on the left, above, or one of the last colours? Pictures and games go roughly first, as 8 × 8 waves, and are sent again exactly when they have stood still for 0.6 s.
Both kinds of answers go through a coder that learns how likely each is. A desktop of 1280 × 800 takes about 45 KB, a typed letter some 100 bytes. What little moves goes first. Each packet is acknowledged when it is on the other screen; when that takes 45 ms
longer than the shortest time lately, less is sent at once, so that no queue forms in which chat, a race or a voice would have to wait. A SCREEN frame has after its kind, from the one who shows: 1 BEGIN (serial, width (2), height (2)), 2 PICTURE (serial, number (2), then tiles:
which (2), 0 and how many in a row and the colour (3), or 1 exact or 2 rough and length (2) and bytes), 3 POINTER (x (2), y (2), shape), 4 END, 5 GRANT (0 or 1), 6 SHOWING; from the one who looks: 8 LOOK (0 or 1), 9 ACK (number (2)), 10 ASK, 11 HAND (kind, a (2), b (3), c (2)),
12 LETGO. Nothing is sent before a LOOK of somebody who was chosen. The one who looks takes screens of 64 to 8192 points a side and at most 9 million, unpacks for at most 8 ms at a time, and ends the line when more than 400,000 bytes wait.

**Helping.** Who shows decides, in a sign of the page outside of the machine (`host/band.js`): a strip above the screen that says who sees it, with "Stop", and a question that only a real click on it answers. No program and no frame can press it, and the yes holds until it is taken back, once.
Then HAND frames become events of the machine: keys 1 to 400, places on the screen, three buttons, at most 400 a second. One's own mouse, finger or key keeps the helper's out for 1.5 s and lets go of what they hold; Escape (the back button on a phone) and the strip end it.
What a helper can do is everything in this machine, and nothing outside of it. As long as somebody helps (`Machine.helped`) the machine's ways out are shut: no file given to or asked from the computer around it, nothing onto its clipboard, no full screen, no installing, no computers but the built-in ones
(a line that was open is closed when it is used), no page of the browser outside that wasn't there, no invitation given or taken, no microphone, no showing to more people. Two things follow from "everything": the helper can send files from here through Tin Can, and a program that was left behind can later do
what every program can. That is why the kernel lets only `/sys/apps/tincan.lx` open the microphone or show the screen, and why the press that ended the helping counts for neither. For two guests everything passes through the page in the middle, which with a changed Lantern could see it and take the helper's place; the question says so.

**The other side is a stranger.** `lib/wire.tlw` has what programs need for that: `WireMsg` reads a message and never past its end, `wire_clean` makes a text of one line without invisible or
turning letters, `wire_file_name` a name without a path, not hidden, never `.lx`. A program that keeps something about a person looks at the serial number, too. Tin Can writes a file only after a yes, beside what is in `/home/Downloads`, up to 16 MB if there is room, and doesn't open it.

**The sheet** (`apps/slate.tlw`) is drawn on by all: each stroke has an author, a number and a counted time, and everybody sorts by these, so that all see the same, whatever comes first.

**Games for two** use `lib/pair.tlw`: both sides run the same steps, and only keys are sent. A key counts some steps later (3 to 18 of 1/60 s, by the length of the way), a side that has not heard the
other's keys waits, and each second both compare a sum of their state. The game may depend on nothing but the keys and the common seed. Bluster is the example (Chess sends whole moves instead); Tin Can names the game in its question.

**A race for up to six** (`apps/switchback/crowd.tlw`, channel `carts`) can't wait for the slowest line of all. Each side reckons the whole race, but only its own cart for good; whoever invited also reckons
the machine's rivals, chooses the road and passes everything on. Fifteen times a second a note of 30 bytes says where a cart is, how fast it goes and which keys are down, together about 12 KB a second for six people
at the one in the middle. A note is some steps old when it arrives: the cart is driven on from there up to now, and what was wrong with the guess slips away in the picture only. All count the same clock. Who hasn't been
heard for a second and a half is drawn as a mere light and touches nobody; who leaves is replaced by one of the machine's drivers; when the one in the middle leaves, everybody is told and finishes alone; who comes during a race
waits for the next. The messages are listed at the top of the file, and every number in them is checked: nonsense from a guest ends only the line to that guest. In Tin Can the one in the middle opens the race for
all (`Say.Race`), and a guest can ask for one (`Say.Wish`).

If the road is one that somebody has built, its file (section 5) goes to the others when it is chosen, at the latest right before the start, and the start names its check sum. It is a stranger's file: it is read
by the same reader as every other, held in memory only, and gets onto the disk when "Keep" is pressed. This is version 2 of the race's messages; both sides say theirs first, and a Lantern with another one declines and says why.

The tests join whole machines: `tests/os/wire*.test.js`, and `tests/host/voice.test.js`, `show.test.js` and `band.test.js` try the parts of the page,
with a stand-in for WebRTC (`tests/host/fake_rtc.js`) that has the texts of Chrome, Firefox and Safari, and one for sound (`fake_sound.js`) with their habits.

## 9. A computer that is carried on elsewhere, and turned back

A machine is its memory, its processor, its devices and the user's disk. All registers lie in the first page of memory, so little is left beside it: the program counter, what the timer and the screen were set to, keys
that are down, which lines were open. The page can take all that at a **quiet moment**, when a program runs or all of them wait: then the kernel is in the middle of nothing (`Machine.settle`). `host/freeze.js` lifts it out of a machine and puts
it into a new one, which goes on with the next instruction, whatever engine either of them has. Memory that is free by the kernel's lists stays out: nobody needs it, and it may hold what somebody threw away.

What can't travel is cut, and each program hears of it as if the line had been cut: connections are over (0x52: 4), channels to other Lanterns are closed over there and opened again under the same name if there is still somebody, sound that waited is
gone, a page of the browser outside is closed. Keys that were down are let go. Then comes event 13; the kernel tells the page anew what it had told the other one, windows that are too large for the screen get smaller, and games wait for the player.
Machine time goes on where it stood; the clock is the new one.

**The file** (`.lantern`). All numbers have 32 bits and begin with their lowest byte:

    4C 41 4E 54 0D 0A 1A 46 | version of the file (16 bits), of the devices (16) | check sum of the rest of the head (crc32)
    when (seconds) | bytes of memory | width, height of the screen | system disk: when it was made, its check sum, its bytes | sectors of the user's disk
    then for each of the seven parts: bytes, bytes packed, check sum packed: picture, state, numbers of the pages, pages, numbers of the pieces of the disk, pieces, system disk
    and the parts, raw deflate, one behind the other

The system disk may be left out (0 packed bytes, but not 0 bytes): then only a Lantern with the same one can go on with it. Files that are saved always have it, because the programs in memory read from it and another version of Lantern has others. A newer
version of the file or of the devices is refused: "devices" counts up when a kernel needs a port that older pages don't have.

**It comes from a stranger.** Every length, number and sum is checked before anything is used, nothing is unpacked beyond the size that was said, and what may be said is bounded. A frozen machine can hold any program, even another kernel, so all that counts
is what it can reach, and that is as little as in a visit (section 7): no wire, no helper, no files in or out, no pages outside, the clipboard only after a click or a key; port 0xC0 says 64 and hears nothing. One's own machine is frozen meanwhile, in the memory of
the page, and the new one gets fresh memory, never the old one's. Its disk is not touched. "Make it mine" on the strip needs a real click and a second one on a card, both outside of the machine, and a tab that saves. Then one's own disk is written whole to a shelf (the database
`lantern-home-aside`), and only when it is there the new one takes its place, in one transaction; if the power fails anywhere between, one's own is still there or on the shelf. The shelf has two places, and "Bring back the one from before" changes the two. (`host/carry.js`)

**From Lantern to Lantern** it goes through the page's own channel, `carry`, which programs can neither open nor see. Messages: 0 OFFER (bytes without the system, bytes of the system, its check sum, when) 1 TAKE (1: that system is here) 2 NO 3 SIZE 4 PIECE 5 END (check sum)
6 STOP 7 HAVE. The other side is asked first, and again when it has arrived; who said no, or saw an offer taken back three times, is not asked again for a minute, and more than was offered is not taken.

**Turned back** (`host/rewind.js`, only with the translator). About every two seconds in which something was done, the page keeps a moment: a sum of each page tells which have changed, and only those are copied; pages and pieces of the disk that are the same are shared by all
moments that have them. At rest there is nothing to do. Older moments stand further apart. They may take 128 MB of the browser's memory, 48 on a device with 4 GB, 64 on a phone with more, and with less there are none. Going back puts pages and disk where they differ, throws away
translated code that lay there, and saves the disk in one transaction. What was there before going back is kept as a moment, too, for ten minutes: that is the way to undo it. Turned back twice, both can be undone, one after the other. Whatever has left the machine, to a friend, a server or a file outside, has left it.

For a debugger that wants to go back to the moment before something, the engine is `require('./rewind.js').engine({now, room, every, later, stop})`: `follow(machine)`; `ran(r, ms)` after each `Machine.run`, or `now()` for a moment at once; `list()` gives the moments, oldest first, each
`{at, when, pages, disk, state, picture}`, where `pages[n]` is page n of memory (4,096 bytes from 0x10000 + n × 4096) or null if it was free; `turn(i)` goes to one of them, `undo()` forward again. "The moment before X" is then the last i for which X can't yet be seen in `list()[i].pages`, a search that doesn't touch the
machine: `turn(i)`, then on in small steps until X happens. Between two moments nothing is recorded, so the way from one to the next is only the same if no input, time or network came in. There is no function of that name yet.

## 10. Packages and the Store

**A package** (`NAME.pack`, at most 1,500,000 bytes, 4,000,000 unpacked, 64 files) is a zip archive with texts, pictures and tunes, and nothing else: `about.txt`, one `main.tlw` or one `main.py`, `picture.png` if it likes, and what the program needs. Names have 3 to 48 small letters,
digits, `-`, `_` and dots, are at most one folder deep and end in `tlw py txt md json csv png glow tune`. A finished program (`.lx`) is refused: nobody could read what it does. The compiler of the machine makes it, so what runs is what can be read. Between, before and after its files the
archive has nothing, and the two places where zip says the same thing have to agree. `about.txt`, 8,000 bytes at most:

    id: ants                      2 to 20 small letters, digits and "-"; the name of its folder. The same id later is the same program
    name: Anthill                 1 to 24 letters. Names of Lantern's own programs are refused
    version: 1                    1 to 9999
    group: Worlds                 Everyday, Learning, Music, Games or Worlds
    by: The Lantern project       1 to 40
    about: Watch a colony find its way, with nobody in charge          4 to 90
    needs: 1.4                    the oldest Lantern that can run it. `const LANTERN` in `lib/pack.tlw` is this one: raise it with each release
    words: ants colony nature     if it likes: the search finds these, too, up to 120
    runs: window                  or terminal
    draw: disc 8a5a3c 12 21 9     its icon, if it likes, on 24 × 24: "box COLOUR x y w h r", "disc COLOUR x y r", "line COLOUR x0 y0 x1 y1 width", "poly COLOUR x y x y x y …" (without dents); one line each, all together

    and after an empty line the description, 20 to 1500 bytes.

A line that nobody knows is a mistake, unless `needs` names a newer Lantern: then the program is shown, and that it needs a newer one. In names and lines, characters are refused that nobody sees or that turn the direction of writing around. The rules are written twice, in `lib/pack.tlw` for the machine and
in `tools/store.js` for whoever builds the shelf; `tests/host/store.test.js` gives both the same thousands of damaged ones and compares what they say.

**What was got** lies in `/home/.programs/ID/`: the files of the package, `ID.lx` for one in Tallow, and `got.txt`: `store` or `friend`, version, SHA-256 of the package. The desktop shows it in the launcher, and the search finds it. It is on the user's disk like every other file, so copies of the disk and frozen computers
have it. A program keeps its own things in `/home/.kept/ID/` (`lib/kept.tlw`), games that use `lib/game.tlw` in `/home/.games/ID.txt`. *Getting:* everything goes into `.programs/.new-ID` and is compiled there. Only when that is whole, the old one moves to `.old-ID`, the new one to its place, and the old one is deleted. The desktop puts
in order at the start what a power cut left: `.new-` goes away, `.old-` comes back if its place is empty. So there is the old one, or the new one, or none, never a half (`lib/shelf.tlw`; `tests/os/store_shelf.test.js` cuts the power at each write). *Removing* puts the folder into the wastebasket and asks whether what the program keeps goes, too.
Files that it saved elsewhere, where the user said, stay. While it is compiled nothing of it runs; a compiler that needs more than two minutes is stopped.

**The list** is such an archive, too: `list.txt` begins with `lantern-store 1 DAY`, then a line `ID VERSION BYTES SHA256` for each program; `ID.txt` is its `about.txt`, `ID.png` its picture. 4,000,000 bytes, 12,000,000 unpacked, 400 programs. A line that is wrong is left out and counted. The Store keeps the last good list
(`/home/.kept/store/list`) and says of which day it is.

**The way to it.** `tools/site.js` puts `store/list`, `store/ID-VERSION.pack` and a page for people beside the web site and marks the page (`<meta id="site-store">`). There the page asks with the browser's `fetch`: same address, no cookies, no referrer, redirections are failures. With the helper and in the Android app it goes over a line
(ports 0x50) to `HOME` (`host/link.js`), TLS, port 443, and nowhere else. A plain file on a disk, a page without the mark, a visit and a computer inside a computer have no way. The machine can ask for two things, the list and a package that it names by id and version; it can't say an address. The list is
asked for when the user opens the Store, a package after "Get". Nothing else is sent. Who runs the server sees what every server sees: that somebody's address asked for it.

**Trying one.** A package that is not from the list is a stranger's. The Store shows what it says about itself and its text, and offers "Try it in a visit": the page freezes the user's machine (section 9), starts another in fresh memory with an empty disk and the rights of a visitor (section 7), and gives it the package as the file
of that visit. The strip above the screen, outside of the machine, says so. "Back to my own" wakes the first one as it was. "Keep it…" asks once more, with a real click, and says that the program can then read and change all files; the first machine hears only "keep" and installs the bytes that it had itself, not anything the visit
made. A link (section 7) with a package in it opens the same way.

**What is promised, and what isn't.** Programs in Lantern have no walls between them (section 4). A program that was got or kept can do what every program can: read and change all of the user's files, and use the net where there is one. Nothing here changes that, and the Store says it on its front page. What stands between is people:
on the list is only what somebody has read (`store/README.md`).

| Who | can | can't |
|---|---|---|
| a hostile package | do anything that a program can, once the user keeps it; call itself *almost* like another one; have the id of a program that somebody else made, and so find what that one kept: the question before keeping it says that there is one already and whom it came from | run before "Try", "Keep" or "Get"; write outside of its folder while it is installed; hide a finished program or invisible letters; have the name of one of Lantern's own; fill the memory or the disk by unpacking; leave a half behind |
| a hostile list | show wrong words and pictures, leave programs out, stay old | start anything; make the Store take a package whose sum is another one than the list says; replace a program without a click on "Get" or "Update" |
| a hostile server, or whoever has the account of the web site | send another list *and* other packages that fit to it. The sums come from the same place as the packages, so they help against damage and half loads, not against this. The same server also sends the page itself, all of Lantern: who has it has everything anyway | reach a Lantern that doesn't open the Store; be sent more than a name and a version |
| somebody on the way | see that the site is asked | change anything: it is TLS, checked by the browser, or by the helper or the app |
| a program in the machine | ask for the list or a package, and so tell the site's server a few bits by which ones it asks for; put something into `/home/.programs` itself, as with every other file | ask for another address; try a package without a click or key of the user in the last 5 seconds; answer "Keep it" on the strip |
