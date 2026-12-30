@part 4:night Hearth, the operating system
> The processor runs one list of orders. You want windows, files, music and a game at the same time. Somebody has to organise that.

@chapter boot The first moments
> What happens between "the memory is empty" and "Welcome to Lantern".

When you switch on a computer, its memory is empty. There is no system, no window and no mouse pointer. So how does the first program get in, when it's programs that load programs? In every computer a small part of the beginning is fixed from outside. In a normal computer it's a chip on the board. In Lantern it is the web page.

![art:boottime w=96](The first moments, measured on the laptop where Lantern was built, without the browser around it. The times count from the moment the machine is switched on.)

1. The page unpacks two pieces: the **kernel** (the heart of the operating system) and the system disk. It creates the memory, the processor and the devices, copies the kernel into memory and puts the finger on its first order.
2. The kernel looks around. How much memory is there? How large is the screen? It sets up its books about who owns which piece of memory.
3. It looks at the disk of the user. Is there one at all? If not, this is the first start, and it makes an empty one with a few folders and examples. If there is one, it checks it from top to bottom, see {page:files}.
4. It starts one single program: the **desktop**.
5. From then on it goes round in circles, literally. The heart of the kernel is an endless loop, and we'll look at it in the next chapter.

The desktop then paints the evening sky, puts the icons on it, and starts the program that says "Hello."

## What is an operating system for?

You could write a program that uses the processor and the devices directly. Then it would be alone in the machine. As soon as there are two, they get in each other's way: who may draw where? Who gets the key that was just pressed? Who may use which memory? The operating system is the caretaker of the house. It has four jobs:

- It **deals out**: time on the processor, memory, places on the screen.
- It **hides details**. A program says "open the file `letter.txt`" and knows nothing of sectors.
- It **separates**. If one program crashes, the others go on.
- It **carries messages**: keys, clicks, clipboard, data from one program to another.

Lantern's system is called **Hearth**. The kernel with files and windows has 2,500 lines. The Linux kernel has more than thirty million. That says something about the difference between a small house and a city; but both are houses.

::: word In one sentence
The page puts the kernel into memory, the kernel starts the desktop, and from then on it's the caretaker for everybody.
:::

@chapter processes Sixty-four programs, one processor
> While a game runs, the clock ticks and a song plays. But there is only one processor, and it can only do one thing at a time.

## The conjuring trick

It's done like a chess master who plays against twenty people. The master stands at one board, makes a move, goes to the next, makes a move. From the point of view of each opponent there's a master sitting opposite who takes a moment to think. In truth there is only one, who walks fast.

A program that is running is called a **process**. Hearth can hold 64 of them. It lets one run for a very short time, at most 8 milliseconds, then the next. A hundred changes a second, and it looks to you as if everything happened at once.

![art:slices](The processor changes from one program to the next. Whoever waits for something isn't even asked.)

## How do you interrupt somebody without a trace?

A program that's in the middle of a sum mustn't notice that it was away. So everything that belongs to it has to be exactly as before when it continues. That isn't much: the thirty-two registers, the sixteen for fractions, and the finger. The kernel has a record for each process with room for these. When the timer taps, the registers are written into the record of the old program and those of the new one are loaded. Memory needn't be moved at all, since everybody has their own piece.

Loading the finger as the very last thing is the moment when one program turns into the other.

## Waiting is free

Most programs wait most of the time: for a key, for the network, for the next second. A program that waits says so to the kernel, "wake me when there's a key", and is left out of the round until that happens. That's why Lantern can have twenty windows open and need almost no power. In the Monitor program you can watch it: with a few open windows the load is well below one per cent.

If *all* wait, the processor sleeps, until somebody presses a key or the next alarm is due.

## The heart

Here is the endless loop of the kernel, a little shortened. You can read all of it now.

```tallow
loop {
    _now = port_in(0x10);                       // what time is it?
    _poll_input();                              // keys, mouse: into the letterboxes
    var next = _timers();                       // when is the next alarm due?
    let p = _pick(&turn);                       // who is next? null = all are waiting
    if wm_dirty() && (p == null || _now - painted >= 12) {
        painted = _now; wm_compose();           // something has changed: paint
    }
    if p == null {
        port_out(0x12, max(next, 1));           // set the alarm, then sleep
        cpu_wait();
        continue;
    }
    port_out(0x12, max(min(next, 8), 1));       // tap me in 8 ms at the latest
    k_run(&p.ctx[0]);                           // load its registers and off it goes
    let cause = sreg_read(3);                   // we are back. Why?
    if cause == 6 { _syscall(p, sreg_read(4)); }    // it wants something from us
    else if cause < 16 { _crash(p, "...") }         // it did something wrong
}
```

If you understand this loop you have understood the core of every operating system there is. Windows, Linux and macOS have more cases and more tricks, but at the centre sits somebody who picks the next one, lets it run, and asks why it came back.

::: code In the real code
The function `k_main` at the end of `os/kernel.tlw`. `k_run`, which swaps the registers, is one of the few functions written directly in assembly, because Tallow has no word for "become somebody else".
:::

::: word In one sentence
The kernel lets programs run in tiny turns and swaps their registers in between, so quickly that it looks like at the same time.
:::

@chapter syscalls Please, kernel
> A program isn't allowed to do anything by itself except calculate. For everything else it has to ask.

## The counter

A program runs in the position "user" ({page:traps}). It can't reach the devices, not even the screen. If it wants to read a file, it goes to the counter: it puts the number of its request into the order `sys`, and the details into the registers. That causes a trap, and the kernel is there. It checks the request, does it, puts the answer into `a0` and lets the program go on. This is a **system call**.

Hearth knows 91 of them. That's the complete list of what a program on Lantern can ask of the world, and you find it in the appendix, {page:app-hearth}. A few examples:

| Number | Request |
|---|---|
| 4 | I need memory |
| 6 | What time is it? |
| 20, 3, 2, 21 | open a file, read from it, write to it, close it |
| 30 | start another program |
| 40 | give me a window |
| 45 | is there an event for me? If not, wake me when there is |
| 60 | open a line to another computer |
| 70 | play a note |

The kernel mistrusts everybody. Is this address really memory? Is this number really a window, and does it belong to the one who asks? One of the tests throws every system call at the kernel with random, absurd and extreme numbers, many thousand times, while keys are pressed and programs are killed. The kernel has to survive that and in the end have exactly as much free memory as before.

## Requests that take time

What if a program wants to read a key and none has been pressed? The kernel has an elegant trick for that. It marks the program as waiting and *sets its finger back by one order*, to the system call itself. When there's news, the program is woken, does the very same order again, and this time there is something. So the kernel doesn't need to remember half-finished requests. The program simply asks again.

## Pipes: programs in a row

Programs can be connected so that what one of them writes is read by the next. The connection is called a **pipe**; in Hearth it is a buffer of 16 kilobytes. If it's full, the writer has to wait; if it's empty, the reader does. That's how they keep in step, all by themselves.

![art:pipe](Three small programs find out how many lines of a text mention Ctrl. None of them knows the others.)

```plain
cat Documents/Keys.txt | grep Ctrl | wc -l
```

`cat` prints a file, `grep` lets only lines pass that contain a certain word, `wc -l` counts lines. Each can do only one thing. The idea that many small programs are better than one large one comes from the 1970s, from the inventors of Unix, and it's still one of the best ideas in the field.

::: try Try it
Open the terminal and type the line above. Then try `ls /sys/bin | wc -l`, which counts how many little programs Lantern has.
:::

::: word In one sentence
Programs may only calculate; for everything else there is a counter with 91 numbered requests, and the kernel checks each one.
:::

@chapter pages Who owns which piece of memory?
> Sixty-four programs share one street. How do you keep them from moving into each other's houses?

The kernel deals out memory in pieces of 4,096 bytes, called **pages**. Lantern has about 60,000 of them. The kernel keeps two lists with one entry per page: who owns it, and how many pages belong to this piece. If a program asks for 100,000 bytes, the kernel looks for 25 free pages in a row, writes the program's number next to them, fills them with zeros and hands over the address.

The zeros are important. Otherwise a program could find in its fresh memory what another one has left there, a password for instance.

When a program ends, no matter whether it says goodbye properly, crashes or is killed, the kernel goes through the list and frees all pages with its number. The same goes for its windows, files and network lines. A program can't leave a mess behind.

## An honest confession

In your normal computer each program has its own street. There the chip has a unit that translates every address, and a program can't even *name* a house of somebody else. Wick doesn't have such a unit. All programs share one street, and what keeps them apart is the language: every access to a list is checked, "nobody" is noticed, and the pointers a program has are the ones it was given.

This protects against mistakes. It doesn't protect against malice: a program that calculates a wrong address on purpose could write to another program's houses. That was a decision. Such a unit costs time on every access and a lot of work in the kernel. In a computer where one person starts programs that come with it, the language is enough. And none of them can leave the page, whatever it does, because around everything stands the fence of your browser.

::: word In one sentence
The kernel keeps a list of who owns each page of 4,096 bytes, and when a program ends it takes everything back.
:::

@chapter files Files that survive a power cut
> A disk only knows numbered blocks. Names, folders and "your letter is still there tomorrow" have to be invented on top.

## From blocks to files

A disk is like memory, but coarser and more patient: a row of numbered blocks of 4,096 bytes, and you can only read or write a whole block. Yours in Lantern has 16,384 of them, 64 megabytes. Which of them belong to your letter, and in which order? That's what the **file system** knows.

![art:disk](The user's disk. At the front lie the books, behind them everything else.)

For each file there is a record of 64 bytes, called an *inode*. It holds the size, the time of the last change, and the numbers of the first ten blocks. If a file is longer, the record also names a block that is full of nothing but further block numbers, 1,024 of them. If even that isn't enough, it names a block with the numbers of blocks full of numbers. Small files are quick, large ones possible.

And **folders**? A folder is a file, too. Its content is a list: name, number of the record; name, number of the record. If you open `/home/Documents/Moths.tlw`, the system begins at the record of the topmost folder, looks up "Documents" in it, gets a number, goes to that record, looks up "Moths.tlw", and is there.

Notice that the name isn't in the file. It's in the folder. That's why renaming a huge film takes no time: only one line in a list is changed.

## The moment when the power goes

Now it gets serious. Saving a file means changing several blocks: the content, the record, the list of free blocks, the folder. If the power goes between the second and the third, the books don't match any more. A block then belongs to two files, or to none. Older computers spent minutes after a crash putting this in order, and sometimes lost everything.

Hearth is built so that the disk *always* holds a complete, correct state, no matter at which moment the power fails. Two ideas are enough for that.

**Never write over something that is still needed.** If a block of your letter changes, the new version goes into a *free* block. The old one stays untouched until the new state counts.

**A journal.** The books themselves (records and free list) do have their fixed places and must be overwritten. So the system first writes the changed pages of the books into a separate area, the journal. Then it writes one single sector, with a checksum: "What's in the journal counts." Only then does it copy them to their places.

![art:journal](Three moments at which the power can fail. In each case the disk is whole afterwards.)

Think it through. If the power goes *before* that one sector is written, the old state is complete, and nothing has happened. If it goes *after*, then at the next start the system finds a valid journal and simply does the copying again. There is exactly one instant at which old becomes new, and it's the writing of a single sector. There's no "half".

One of the tests cuts the power at random moments, hundreds of times in every run, starts the machine again and compares every file with what should be there.

## Where your files really are

The disk of Lantern is of course only pretended. In truth, your browser keeps it in a small database that belongs to the page. Whenever Hearth says "now this state counts", the page writes all changed pieces there in one go. So the promise holds all the way down.

This also means: your files live in *this* browser at *this* address. Another browser, or a copy of the file opened from somewhere else, has an empty disk. With `give /home` in the terminal you get everything as a zip file on your real computer.

::: story What went wrong
Two bad ones were found only in the last review. If the disk was *full* while a program saved, the old version of the file had already been emptied and the new one didn't fit: both gone. Now a new version is written beside the old one and takes its place only when it's complete.

And two browser tabs with the same Lantern shared one disk without knowing of each other. Each wrote its own idea of the books. Now only the first tab may save, and the second says so.
:::

::: word In one sentence
A new state is written next to the old one, and a single small write at the end decides that it counts, so there is never a half-saved disk.
:::

@chapter windows Windows are a lie, a nice one
> There are no windows. There is one picture with a million dots, and somebody who paints it so that you believe in windows.

## Every program paints into its own notebook

If a program wants a window, it asks the kernel, and gets a piece of memory: its **surface**. There it paints its picture, as large as the window, at any time, without thinking of others. It doesn't know where on the screen its window is, or whether anything covers it. When it's done it says: "This rectangle is new."

The part of the kernel that makes one picture of all these is called the window manager. It knows the order of the windows, from bottom to top, and does what you'd do with sheets of paper: put down the wallpaper, on it the lowest window, then the next. What lies on top wins.

![art:layers](What you see is one flat picture. It is put together from many: the desktop, each window, the bar.)

The frame, the title, the shadow and the round corners are painted by the window manager as well. That's why all windows look alike and why a program that hangs can still be moved.

## Only what has changed

Putting together a million dots takes a few milliseconds. If a cursor blinks somewhere, that would be a waste. So the window manager keeps a list of *damaged* rectangles. When a program says "this piece is new", or when a window moves away and sets free what was below, that rectangle goes onto the list. Then only there the picture is put together again. And if one window covers a damaged rectangle completely, everything below it can be skipped.

The same idea, touch only what has changed, returns in the web browser at every step. It's perhaps the most important trick for making things feel fast.

Six of Lantern's wallpapers move, and they live on this trick. In the one with the snow, eighty flakes come down at a time. Painting the whole sky anew for each step would keep the processor busy all day, for a wallpaper. Instead the sky was painted once and put aside. For each step the desktop goes to the places where flakes were, puts the piece of sky back, and paints the flakes a little lower. That takes less than three thousandths of a second. Where a window covers the snow, nothing happens at all.

## Whose click is it?

The mouse says: "left button, at 712, 340." The window manager goes through the windows from top to bottom and asks: are you there? The first one that says yes gets the click, converted into its own coordinates. For the program, the upper left corner of its window is always 0, 0.

Keys have no place. They go to the window that has the **focus**, the one with the bright title. A click on a window gives it the focus and brings it to the top.

If you hold the button on a title bar, the window manager moves the window along. It keeps some key combinations for itself, like Alt+Tab. Everything else goes into the letterbox of the program. There it lies until the program asks for the next event with system call 45.

## Buttons are a lie too

So the kernel knows windows, but no buttons. Those are the business of the programs, or rather of a library, `lib/ui.tlw`. It works in a very simple way: after each event the program paints its whole window again from the front, and painting a button *is* also asking about it.

```tallow
import "lib/ui.tlw";

fn main(args: []str) -> i32 {
    let ui = ui_open("Counter", 260, 120, 0);
    var n = 0;
    while ui.next() {                             // waits for the next event
        ui.clear();
        if ui.button(rect(16, 50, 90, 28), "Press") { n++; }
        var text: StrBuf; format(&text, "Pressed ", n, " times");
        ui.label(16, 16, text.str());
        text.free();
        ui.done();                                // show it
    }
    return 0;
}
```

`ui.button` paints a button into this rectangle, darker if the mouse is over it, and says `true` if it was clicked just now. That's a complete program with a window. Every program with a window in Lantern is made this way.

::: try Try it
Type this program in the editor and press F5. Then add a second button that sets `n` back to 0.
:::

## Ten fingers instead of one mouse

![fingers w=100](The same game on a phone, upright and on its side. The buttons are keys, drawn by the game.)

On a phone there's no mouse, no wheel and no keyboard. There is glass, and there are fingers. Lantern was written for a mouse, so the page has to translate. A tap becomes a click. A finger that stays where it is becomes the right button. But what does it mean when a finger *moves*? On a list, people want to push the list. On a drawing, they want to draw.

The page can't know that, and it doesn't have to. A program tells the system all the time which shape the mouse pointer should have at the moment: an arrow, a hand, a bar for text. Now it can add one thing to that: "here, up and down means pushing." So as soon as a finger comes down, the page already knows what the program would like. If you flick quickly and let go, the page keeps pushing for a moment, a little less each time, like a sheet of paper that slides on across the table.

Games that need keys paint some, and tell the system where they are. That's the one thing where a mouse is poorer than a hand: a mouse is in one place, but two thumbs can walk and jump at the same time.

## Two sticks and a cross

![controllers w=60](Settings shows what a controller says. The arrow to the left and the button B are pressed.)

A **game controller** is even stranger to a computer that was made for a mouse. It has no pointer, it only has two sticks that lean and seventeen buttons. The browser doesn't even say when one of them is pressed: somebody has to ask it, sixty times a second, "how do you stand now?" That's the page's job. It passes the answer on, and the machine decides what it means.

And it means two different things. A game says to the system: in my window the button A is the space bar, and B is the letter Z. From then on the game doesn't have to know that there are controllers in the world. It gets keys, as always. In all other windows the left stick moves the pointer, and A clicks. A page isn't allowed to move the real pointer of your mouse, so Lantern paints one of its own as soon as you touch the stick, and hides it when the real one moves again.

There's one detail you only notice when it's missing. A stick that is let go never comes back exactly to the middle. Without a small dead zone around it the pointer would creep across the screen like a snail, all by itself.

::: word In one sentence
Each program paints into its own memory, and the window manager lays these pictures over each other like sheets of paper and passes on the clicks.
:::

@chapter drawing Dots, lines and letters
> A line that isn't straight, a circle, the letter "a": how do you make round things out of square dots?

## Filling a rectangle

The simplest thing is a loop in a loop: for each row, for each column, set the dot to this colour. The place of a dot in memory is *row × width + column*. Almost all drawing begins like this.

## The edge

A circle on a grid of squares has stairs. The way out is **grey**. If the edge passes through a dot and covers a third of it, the dot gets a third of the colour and two thirds of what was there before. Seen from a normal distance the eye takes that for a smooth edge. It's called anti-aliasing.

![art:antialias](The same letter at the same size: once with black and white only, once with greys. Below, at its true size.)

Mixing two colours in this way, a little of the one and the rest of the other, is also how everything see-through is made: shadows under the windows, the glow around the lantern, glass in a game.

## Letters without a font file

Normally the letters come from a font file that somebody drew over years. Lantern has its own, and it works differently from most. Usual fonts describe the *outline* of a letter. Lantern's letters describe the *way of the pen*. This is the small "a", exactly as it's written in the file:

```plain
a 50  10,41 v:24,50 h:41,36 41,0 ; 41,29 22,29 h:8,14.5 v:21,0 h:41,14
```

The letter is 50 units wide. The pen goes down at 10,41, swings in an arc to 24,50, another arc to 41,36, straight down to 41,0. The pen lifts (that's the semicolon), goes down again at 41,29, and draws the belly.

![art:glyph](Left the way of the pen, with the points from the file. Right the same way with a thicker pen: that is all that bold is.)

The machine decides how thick the pen is. Bold is a thicker pen. Italic is the same way, leaning. For typewriter letters, where all have the same width, a few narrow ones like the i get feet. So a handful of numbers per letter makes a whole family. The titles and the drawings in this book are made from exactly these numbers.

For small print there's one more trick. If a thin horizontal stroke falls between two rows of dots, it becomes two pale grey rows, and the text looks dull. So the machine moves the strokes a little, to the nearest row, before it draws. That's why the crossbars of e, f and t are crisp.

A finished letter is kept. The next "e" of the same size costs nothing but copying.

## The writing of the world

There are drawings for Latin, Greek, Cyrillic, Arabic, Hebrew, the scripts of India, Thai, Georgian, Japanese, Korean, about 1,800 Chinese characters, and more than a thousand little coloured signs, among them 🦋 and 🏮. Some scripts need more than drawings: in Arabic each letter has a different shape at the beginning, in the middle and at the end of a word, and the text runs from right to left. That's rules, many pages of them, and they're in there too.

Chinese characters are put together from parts. In the file, 明 ("bright") is written as "the sun on the left, the moon on the right", because that is what it is.

::: word In one sentence
Round things are made by dots that are partly coloured, and Lantern's letters are paths of a pen from which the machine makes every size and thickness.
:::

@chapter programs The twenty programs
> A computer is what you can do with it. A walk through everything on the desktop, and what is clever inside.

**The desktop** itself is a program like any other. It paints the wallpaper, keeps the icons and the bar at the bottom, and opens the launcher. If you type `12*(3+4)` in the launcher, it shows the result, because it uses the same arithmetic as the calculator.

![launcher w=100](The launcher finds programs and files, and does sums.)

## Files

![files w=78](Files. The side shows the places, the middle what is in them.)

You go through folders, copy, move, rename and delete. Deleting asks nothing, because nothing is lost: the thing goes into the **wastebasket**, a hidden folder that keeps it for thirty days together with a note where it came from. And `Ctrl+Z` takes back the last step, whatever it was. A question before every deletion sounds safer, but after a week everybody answers it without reading. A way back is better than a question.

If you drop files from your real computer onto it, they arrive in this folder; "Save to your own computer" goes the other way. A double click on a zip file unpacks it. The program learned the hard way to be suspicious here: a zip file of a few kilobytes can claim to contain a file of many gigabytes.

## Finding things

![find w=78](Five letters, and everything that has to do with moths: programs, files, and words inside of texts and pages.)

Press Ctrl and the space bar, and type. The launcher looks through the names of all programs, settings and files, and it shows the best ones first: a name that *begins* with your letters is better than one that has them somewhere in the middle, and a short name is better than a long one. That usually takes less than a thousandth of a second. Your finger hasn't left the key yet.

If you type `setitngs`, it finds the settings all the same. Two words count as almost the same if one letter is wrong, missing, too much, or if two letters have changed places. These four cover most of what fingers do wrong.

Then it begins to read. It goes through all your texts, the pages of the built-in internet and the help, a hundred files or so, and looks for the word inside of them. That takes a tenth of a second, and a tenth of a second is long enough to feel sticky. So it reads for five thousandths, looks whether you've typed another letter, and reads on. Work in small bites is a very old recipe against waiting, and you've seen it already: the whole kernel is made that way.

## Editor

![editor w=78](The editor has run a program with F5. Below is what it printed.)

Texts in tabs, colours for Tallow, C, Python, JavaScript, web pages and shell scripts, search and replace, undo. You'd expect a clever structure behind a text editor so that inserting a letter at the front of a long text is quick. This one keeps the text as one long row of bytes and moves everything behind the cursor by one place. Moving a megabyte takes well under a millisecond. The simplest solution that's fast enough is the best one.

## Calculator, Tally, Daybook

![calc w=26](Type a sum or press keys.)
![tally w=62](Tally, a table that does sums.)

**The calculator** reads what you type like a compiler reads a program: words, tree, result. It knows brackets, powers, percent and functions.

**Tally** is a spreadsheet. A cell can hold a number, a text or a formula such as `=SUM(D3:D7)`. The exciting question is the order: if A1 needs B1 and B1 needs C1, then C1 has to be worked out first. The program solves it the lazy way. It starts anywhere, and whenever a formula needs a cell that isn't finished yet, that one is done first. While it's at it, it marks each cell as "in work". If it comes upon a cell that is in work already, the cells go in a circle, and it says so instead of running for ever.

**The Daybook** is a diary: one page for each day, one plain text file per page. If a line begins with a time, like *18:30 water the primroses*, the desktop reminds you when it's that late.

![daybook w=62](The Daybook saves by itself. There is no button for it.)

## Paint and Album

![paint w=74](Paint. The picture is one of the examples on the disk, coloured in with the fill tool.)

Brush, pencil, spray can, shapes, text, filling. The fill tool is a small classic. It starts with one dot and looks at its neighbours. Do they have the same colour? Then they go onto a list of dots still to be looked at. Take the next from the list, look at *its* neighbours, until the list is empty. The colour spreads like water. (If the outline has a gap, it runs out, as every child finds out who does this with paint.)

For **undo**, Paint keeps for each step only the piece of the picture that was changed, as it looked before. Going back means putting that piece back.

**Album** shows the pictures of a folder, also as a slide show. The code that unpacks JPEG and PNG files is the same that the web browser uses.

## Music box, Monitor, Settings

![monitor w=46](The Monitor: what is running, and what it costs.)
![settings w=48](Settings. The skies are painted by the machine, not stored, and six of them move.)

**The Music box** gets the next chapter. **Monitor** shows what the processor and memory are doing and can end a program that hangs. **Settings** changes the wallpaper, the colours of all windows and the clock, shows what a game controller does, and can save a copy of all your files. **Welcome** takes you on a short tour. **Terminal** gets a chapter of its own, and **Moth** gets a whole part of the book. **Porthole** is a window to the outside, and it closes Part 6. **Tin Can** connects you with friends, **Python** is a language to begin with, and **Burrow** is a small second computer that runs a real Linux. **Writer** is for letters and reports, the **Store** brings more programs, and **Carry on** takes your whole Lantern along to another device. You'll find these six in Part 7.

## Colours for everybody

![night w=78](The same programs in the colours called Night.)

Where does a window get its colours? In the first versions of Lantern they stood in the library for windows, as fixed numbers: this brown for letters, this cream for paper. Then somebody wants to work in the evening, and the cream shines like a lamp.

Now the kernel keeps a table with forty colours that have names: paper, letters, a line, something that is chosen. Settings can write another table, and every open window gets a letter in its box: *the colours are different now, please paint yourself again.* There are eight tables, five for the day and three for the night.

If you choose **your own**, you only pick two colours: the paper, and one that stands out. The other thirty-eight are calculated. The rule behind that is about reading: letters and paper have to be different enough in *brightness*, not in colour. Red letters on green paper are very different, and nobody can read them. So Lantern works out how bright both look to an eye, and pushes the letters towards black or white until the difference is large enough.

::: word In one sentence
Each of these programs is a loop: wait for an event, change something, paint the window.
:::

@chapter shell The terminal and the shell
> A black window with a blinking cursor. It looks like the past. It is the most powerful tool on the machine.

![terminal w=78](The terminal. Behind each line stands a small program.)

Clicking is like pointing at things in a foreign country. You get along, but only with what is on display. In the terminal you can *speak*. And what can be said can also be written down, repeated and combined.

Two programs work together here. The **terminal** is the window: it shows letters and passes on keys. The **shell** reads what you type and does it. It takes a line apart into words, the first word is the name of a program, the rest is handed to that program. The shell starts it and waits until it's done.

Lantern has nearly sixty such small programs. They all are in the appendix, {page:app-shell}. These will get you far:

| Type | and it … |
|---|---|
| `ls` | lists what's in this folder |
| `cd Documents` | goes into the folder Documents, `cd ..` goes back up |
| `cat FILE` | shows a file |
| `cp A B`, `mv A B`, `rm A` | copies, moves or renames, deletes |
| `find moth`, `grep lamp *.txt` | finds files by name, and texts by content |
| `calc 2^32` | calculates |
| `help`, `help grep` | explains |

But the shell isn't only for starting programs. It's a complete programming language, with variables, decisions, loops and functions:

```plain
for f in *.txt; do
  if grep lamp "$f" > /dev/null; then echo "$f mentions a lamp"; fi
done
```

The part of Lantern that understands this has 1,180 lines and works just like the compiler from Part 3: words, a tree, and then it walks through the tree. You see how the same ideas come back.

There's also a bit of nonsense: `say` lets a moth speak, `rain` and `life` paint moving things made of letters, `maze` and `worm` are little games.

::: try Try it
Type `seq 10 | sort -n -r | head -n 3`. Before you press Enter, guess what will come out. Then: `for i in $(seq 3); do say round $i; done`.
:::

::: word In one sentence
The shell turns typed words into programs that run, and as it can also repeat and decide, a line in the terminal can do the work of a hundred clicks.
:::

@chapter sound Sound, from four voices
> The sound chip can hold four notes at once. The rest is timing.

The chip knows only what you saw on {page:devices}: four voices, and for each a shape, a loudness and a pitch. It holds a note until told otherwise. A melody therefore means: "voice 0, sine, 440 swings a second"; wait a quarter of a second; "voice 0, 494"; wait.

How do names of notes become numbers? The A above middle C swings 440 times a second. One octave higher is exactly double, 880. In between lie twelve steps, and each is the same factor higher than the last: the twelfth root of 2, about 1.0595. So any note is a small calculation.

A real instrument doesn't start and stop like a switch. When you pluck a string it's loud at once and then fades. The programs imitate that by turning the volume down in small steps. A drum is noise that fades very quickly. A drop is a tone that slides upwards. With a few such recipes the ten games make all their sounds. There's no recording in Lantern.

![music w=80](The Music box. Each row is a step of the scale, each column a moment in time.)

**The Music box** lets you build tunes from patterns. The rows aren't all twelve steps but only those of one scale. That's why nothing sounds wrong, wherever you click. If you choose another scale, the same pattern changes its mood from cheerful to thoughtful.

The melodies of the games are written as text in the program. This is the beginning of one, from Vesper:

```plain
e4:6 c#5:2 b4:8 | a4:4 b4 f#4:8
```

E in the fourth octave, six steps long; C sharp in the fifth, two steps; B, eight steps; and so on.

::: word In one sentence
Music here means telling four simple tone generators, at the right moments, how high and how loud.
:::

@chapter games Twelve games and how they think
> A game is a loop that runs sixty times a second and asks each time: what has changed?

## The loop

All twelve games have the same skeleton:

![art:gameloop w=84](One round of a game. At sixty rounds a second there are about sixteen milliseconds for everything.)

The important part is hidden in the word "how long". If a game moved its figure by three dots per round, it would run faster on a fast computer. So each round asks how much time has passed since the last one, and moves everything by *speed × time*.

They also share a library for sounds, awards, the pause screen, saved games and high scores. In **Laurels** you can see what you've earned.

## Puzzles that can always be solved

![taper w=48](**Taper.** Carry a flame through dark vaults. It lasts a few steps, each burning lamp renews it.)
![glim w=48](**Glim.** Lamps are hidden in a garden, and only the moths know where.)

**Taper**, **Glim** and **Thaw** are puzzles. The question for whoever makes them is: how do I know that a puzzle can be solved? Answer: I let the computer solve it first. Each of these games contains a *solver*, a part that tries out all sensible moves.

For Taper that means: from the start, note all situations that can be reached with one step. From each of these, all that can be reached with two. And so on, leaving out what was seen before. The first time that all lamps burn, you know not only that it can be done but also the smallest number of steps. This is called breadth-first search, and it's the same idea as the paint that spreads.

Glim makes a new garden each time you ask for one. It hides lamps at random, puts in moths that point to them, and then takes hints away one by one, as long as the solver can still work out the one answer.

![thaw w=48](**Thaw.** A solitaire with one pile that climbs and one that falls.)
![lariat w=48](**Lariat.** A spark that never stops. Close a loop and what's inside is yours.)

**Thaw** shuffles until the solver has won. Every deal you get can be won, promised.

**Lariat** has to know what's inside a loop. Draw a line from the glint to the side and count how often it crosses the thread. An odd number means inside, an even one outside. Try it with a pencil.

## Worlds with rules

![weatherjar w=48](**Weather Jar.** A small world behind glass.)
![sootfall w=48](**Sootfall.** Eight dark floors, and your lamp oil is your life.)

**Weather Jar** is a grid of 200 × 118 cells, and in each is one material: air, sand, water, ice, fire, seed. Many times a second every cell looks at its neighbours and follows its rules. Sand: if below me is air, I swap places with it; otherwise I try to slide down at the side. Water: like sand, but it also runs sideways. Fire: heats its neighbours; ice becomes water, water becomes steam. Nobody programmed "rain". Steam rises, cools under the lid, becomes water, and falls. Such grids are called cellular automata, and it's touching how much life comes out of a few rules.

**Sootfall** builds a new house for each game: a few rooms at random, corridors that join each to its nearest neighbour, doors, and the stairs in the room that's *furthest* away. For that, the game floods the floor with numbers: 0 where you stand, 1 next to it, 2 next to that. The same numbers show the creatures the way to you: always go to the neighbour with the smaller number.

![holm w=48](**Holm.** Twenty-eight days until the great flood.)
![neap w=48](**Neap.** You steer the tide, and the tide moves everything else.)

**Holm** is a village on an island, turn by turn, a day at a time. Where the high tide reaches is found out by water that spreads from the edge over everything that's lower. Here, too, a computer player tests every new island beforehand, the "steward". An island is offered only when the steward has saved it.

**Neap** calculates with whole numbers only and in fixed steps of a sixtieth of a second. That's why a path through a level that worked once works for ever, on every computer. Each of the 24 levels carries a proven path with it; press G to watch.

## Opponents and mountains

![bluster w=66](**Bluster.** A duel of bellows across a pond.)

**Bluster** has a computer opponent. It looks at the pond every now and then, gives each boat a mark for how much it matters, goes to the most important one, and blows to where the boat will be when the wind arrives. Its three strengths differ in things like how often it looks and by how much it misses. A computer that always aims perfectly is no fun.

## If I go there, you go there

![chess w=74](**Chess.** Against the computer, against somebody beside you, or against a friend far away.)

How does a machine play **chess**? It knows no plans and feels no danger. It can do two things: count and try out.

*Counting* means giving a position a number. A pawn is worth 100, a knight about 330, a queen nearly 1,000. Then come small extras: a knight in the middle is worth more than one at the edge, a king behind his pawns more than one out in the open. Add up my side, take away yours, and you have a number that says who is better off. It's a rough number, and it's often wrong.

*Trying out* makes up for that. "If I go there, you go there, then I go there." For each of my thirty or so moves the machine looks at your thirty answers, then at my thirty answers to those, and it takes for granted that you always choose what is best for you. After four steps that's 810,000 positions, after eight it's 656 billion. Nobody has time for that.

So the most important part of a chess program is leaving things out. Say I've found a move after which I keep everything. Now I look at a second one, and the very first answer to it takes my queen. Then I needn't look at the other twenty-nine answers. Perhaps one is even worse for me; that makes no difference, the move is out. If the machine always looked at the best answer first, 656 billion would become about 1.6 million. It doesn't know which one is best, but it can guess: moves that take something first, then those that were good a moment ago in a similar position.

In a second and a half, the strongest of the four players looks about twelve steps ahead. The weakest one looks a single step ahead, misjudges things on purpose, and doesn't see one answer in five at all. That was harder to build than the strong one: a weak player should make mistakes that look like yours, and not simply throw away the queen.

**Vesper** draws mountains in three dimensions without a graphics card. The island is a map of 512 × 512 heights with a colour for each place. For each column of the screen the game walks away from you across the map, step by step, from near to far. At each step it asks how high the land is there and where that would be on the screen. If it's higher than everything drawn before in this column, it paints the piece that sticks out. What's lower is hidden behind it. With haste and a bit of haze in the distance this makes an evening over the sea, about thirty times a second.

![vesper w=100](**Vesper.** Glide over an island at dusk and light its beacons.)

![art:heights](How Vesper draws one column: from near to far, and only what rises above everything before it.)

The twelfth game, **Switchback**, goes one step further and gets the next chapter for itself.

::: try Try it
Start Weather Jar. Pour some soil and water, scatter seeds, and wait. Then put embers next to the ice. Twelve small wonders are hidden in it.
:::

::: word In one sentence
A game is a small world with rules, a loop that lets time pass in it, and a picture of it sixty times a second.
:::

@chapter solid A third dimension
> A screen is flat. How do you put a mountain into it?

![switchback w=100](**Switchback.** Down the mountain at night, in a cart that used to be a crate.)

In **Switchback** you race down a mountain at dusk. There are hedges, windmills, strings of lamps, four rivals, and all of it has depth: you can drive around the tree. Other games ask a graphics chip for that, which has thousands of small processors for this one task. Lantern has none. Every dot is worked out by Wick, one after the other, about fifty times a second.

## Divide by the distance

Hold your thumb in front of your eye, and it covers a house. The house is larger, but it is farther away. The rule behind this is the whole secret of depth, and it's one you can work out in your head: *twice as far, half as big.*

![art:depth](Two posts of the same height. On the glass between them and the eye, the far one is half as high.)

So the machine knows where each thing stands in the world, as three numbers: how far to the right, how high, how far ahead. For the screen, it divides the first two by the third. That's all. A road whose edges run side by side gets narrower and narrower and ends in one point at the horizon, though nobody ever said that it should.

## Everything is made of triangles

A cart isn't round, or square, or a cart. It's a few hundred triangles. Three points always lie on one flat surface, and so a triangle is the only shape with which nothing can go wrong. Put enough of them together and it looks like a wheel.

To paint one, the machine works out where its three corners land on the screen, and fills what's between them, row by row. On it goes a **skin**: a small picture of wooden boards, of leaves, of cobblestones. For each dot, it has to be found which place of the skin belongs there. And once more there's a division by the distance, or else the boards would bend.

## Who's in front?

Now two triangles want to be at the same dot, one of the hedge and one of the cart. Who wins? You could sort them and paint the far ones first. But which one is farther, if they are long and lie across each other?

The answer is so simple that it feels like cheating. Besides the picture there's a second one of the same size, and it holds no colours, only distances. Before a dot is painted, the machine looks there: is something nearer already at this place? Then leave it. If not, paint the dot and write down the new distance. So the order doesn't matter any more. This is called a *depth buffer*. When it was invented, in 1974, people found it terribly wasteful to spend so much memory on such a thing. Today every phone does it.

## Nine thousandths of a second

For a picture to look alive, it has to be ready in time. Switchback gives itself nine milliseconds. For half a million dots, that leaves about thirty orders for each, light and mist included. So most of the work, once again, is leaving things out. What's behind your back isn't painted. What's far away gets fewer triangles and a smaller skin. What a hill hides is skipped as a whole.

And if the computer is slow, or busy with something else? The game measures how long each picture took. If they take too long, it paints them a little smaller and stretches them to the size of the window. You see it only if you look for it.

::: story What went wrong
It was exactly this stretching. All tests had passed, every picture they made was right. Then the game ran in a real browser for the first time, and thin lines went across the sky, black ones on the computer and white ones on the phone. Every colour in Lantern has a fourth number, which says how much one can see through it. When a row was copied without any mixing, that number was lost and became 0: "perfectly clear". The tests save their pictures as files, and there nobody looks at that number. A browser does, and lets the page behind it shine through. Now the tests count the holes in every program.
:::

::: try Try it
Open `/sys/share/tallow/examples/crate.tlw`, a wooden crate that turns in the light of a lamp, in fifty-eight lines. Change `box(-1, -1, -1, 1, 1, 1)` to `box(-1, -1, -1, 1, 3, 1)`. Or press **How to play** in Switchback, and find out why it pays to slide.
:::

::: word In one sentence
Depth is a division, a body is a heap of triangles, and who's in front is decided dot by dot.
:::
