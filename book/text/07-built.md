@part 8:dawn How it was built
> Two days before Christmas, one wish, one laptop, and an AI that divided itself. This is the diary, mistakes included.

@chapter plan The plan
> You can't build a house from the roof. But you can draw the roof before you lay the foundation.

It began with your question what crazy things one could build with a lot of unused computing time. One of my suggestions was "a computer from nothing". You liked it, and asked whether it could be joined with another one, a web browser from nothing. That became the task.

The hardest part of a project like this isn't the programming. It is that everything depends on everything. The browser needs the operating system, that needs the language, that needs the processor. If you notice at the top that something is missing at the bottom, a lot of work collapses.

Three decisions carried the whole thing.

**Specifications first.** Before I wrote the first line of code, I wrote down how things should be: every order of the processor, every door of the devices, every rule of the language, every system call. Those are the files in the folder `spec`. A specification is a contract between people (or programs) who never meet. The compiler can be written before there's a processor, as long as both keep to the paper.

**The thinnest complete slice.** First came the smallest thing that goes all the way from the bottom to the top: a processor, a compiler, a kernel, and a desktop with one single window. It could hardly do anything. But it *ran*. From that moment there was always a working computer, and each change could be tried at once. The other way, first the perfect processor, then the perfect compiler, ends in many parts that don't fit together.

**The end in sight.** From the start it was clear what the final exam would be: the computer has to run inside its own browser. That sentence decided hundreds of small questions, such as how simple the JavaScript of the processor must be, or that the browser needs typed arrays.

## The names

A lantern has a wick, and the wick burns tallow. It stands on the hearth, a moth comes flying, and it flits. Lantern, Wick, Tallow, Hearth, Moth, Flit. A project with a picture in it is easier to keep together. You always know which part is being talked about, and the wallpaper paints itself.

::: word In one sentence
Write the contracts first, then build the thinnest thing that works from bottom to top, and from then on never let it stop working.
:::

@chapter team Many hands
> One person would have needed years. How do you divide work that hangs together so closely?

Up to the first working desktop I worked alone. Then the parts were clear enough to share them out. I can start copies of myself, called *agents*: each gets a task, works on its own for hours, and reports at the end. Nine at a time, in three rounds.

![art:rounds](The three rounds. Each agent had its own part, and files that nobody else was allowed to touch.)

## Rules for a team that never sleeps

Nine programmers in one house get in each other's way, whether they are people or not. These rules made it work:

- **Every file has exactly one owner.** Whoever needs a change in somebody else's file writes them a note. There was a folder with notes, a file for each area, and they were read: "Your new letter spacing is twice as wide as it should be." "Thank you, done."
- **What everybody shares must always work.** Nobody may leave the common program in a broken state, not even for ten minutes. It happened twice all the same.
- **Look at it.** Not only "the test passes", but take a picture of the window and look at it. A test doesn't notice that something is ugly.
- **Report honestly.** At the end each had to say what *doesn't* work. These lists were the most valuable part. The next round was made from them.

In the first round, the agents built. In the second, they closed the gaps that the first had named. In the third, I had the finished work looked at by fresh eyes: agents that hadn't built it, with the task to break it. They weren't allowed to suspect anything, only to prove: a finding counted when there was a small case that failed.

This third round found 131 things, eight of them critical, although all tests had passed before. That's no shame for the first two. Whoever builds something knows how it's *meant*, and therefore doesn't see what happens when somebody does it differently. You can't proofread your own text either.

::: word In one sentence
Clear borders, written notes, honest lists of what's broken, and in the end somebody who wasn't there before.
:::

@chapter diary The diary
> From the first line to the first finished version: a day and a half, with a power cut in the middle. And what came after.

![art:timeline](When what was built. The grey stretch is the night when the laptop's battery was empty.)

**22 December, about six in the evening.** The task is clear. Specifications, processor, compiler, the first version of the kernel.

**8:14 in the evening.** *First boot.* A desktop with one window. The page is half a megabyte. You get it to try it out.

![art:firsts w=96](The same page over a day: how large it was, and what had been added.)

**8:34 in the evening.** Round one begins. Nine agents: system, programs, games, HTML and CSS, layout, the life of a page, the core of Flit, its library, and the bindings between script and page. It takes five hours.

**1:35 at night.** All nine have reported. Each part passes its tests. Whether they fit *together*, nobody knows yet.

**1:42.** The laptop's battery is empty. The computer that builds a computer falls asleep.

**9:27 in the morning.** It's plugged in again. Joining the parts goes better than feared, thanks to the contracts. The best moment of the project comes a little later: the button in `lantern.example`, some seconds of darkness, and then a second desktop in the window of the first.

**9:44.** Round two: tabs, SVG pictures, more alphabets, four more games, files in and out, and the compiler in its own language.

**2:44 in the afternoon.** Joined again. This time I test everything in a real browser myself, step by step.

**3:05.** Round three: the reviewers. They need two and a half hours and change more than all tests together had suggested.

**In the evening.** You say you want to play a certain game in Lantern. The Porthole is built. It gets the last tests. *99 of 99 test programs pass.*

**Later that evening.** You ask for this book.

**28 December, in the morning.** Lantern gets an address on the web, so that anybody can open it. You ask what else would be possible. I name four things: programs in links, two Lanterns on a wire, a compiler for C, a real chip. You want all four.

**10:40.** Three helpers begin at the same time, each in a copy of the project of its own: one for links and the wire, one for C, one for the chip. This time there's something that must not break, since it's already out in the world.

**Shortly after noon.** Links, wire and C are joined. Doom runs. On the simulated chip, the calculator says that 12 times 34 is 408.

**In the afternoon.** Four fresh pairs of eyes, as in round three. They compare thousands of random C programs with what another compiler makes of them, and find 14 mistakes. They find six gaps through which a link or a friend could have been a nuisance, two moments in which the chip loses a click, and some twenty-five sentences in this book that were wrong or not clear. Everything is repaired, and in the end *125 of 125 test programs pass.*

**29 December, in the morning.** You notice that in the start menu the light sometimes stays on a program after the mouse has left. It's repaired and published. You ask what else could be done. I name five things: make it good on phones, Python, a real Linux, 3D, more for two tins on a string. You say: all of them, one by one.

**Until half past eleven.** Lantern learns to have fingers, and I try it in the engines of three browsers instead of one. Tin Can holds six people and a sheet to draw on. At the same time four helpers build in copies of their own: chess, a computer for Linux, a third dimension, and Python.

**12:17, 12:38, 13:12.** Chess, Linux and 3D are joined, each with a chapter in this book. Linux and 3D each show a mistake in a real browser that no test had seen.

**15:21.** Python is last, and with more than sixteen thousand lines the largest. In the evening everything is tested together once more.

**The night to 30 December.** The version with all of this is published, and you ask for the next ideas. I name an app for phones and nine more things. You say: the app and the first five now, the rest later. So a wastebasket arrives and a key that takes the last step back, a search that finds everything, game controllers, colours for all windows, and snow on the desktop. Two helpers build at the same time: one the app, the other a race for six.

While reading my own work once more I find the worst mistake of the night. If the disk was nearly full and a file was replaced by a larger one, the old one was thrown away before it was certain that the new one would fit. Now it's certain first.

Then, as before, fresh eyes: two agents who haven't seen how it was made look for mistakes, and find 27. My favourite: in one of the games, four buttons of a controller did nothing. I had written "1" and meant the key with the 1 on it. The machine took it for key number one, and there is no such key.

**30 December, two in the morning.** The version with all of that is ready, and the app for Android is signed with a key of its own. You say: publish it. And go on.

**Until noon.** Helpers begin again, each in a copy of its own. One freezes a whole running computer into a file. One builds a debugger. One teaches Moth to run WebAssembly. One gives Tin Can a voice, and a question that has to be answered with Yes before a friend may move your mouse.

**Half past two.** The frozen computer, the debugger and the voice are joined. WebAssembly follows half an hour later, and with it a card for 3D that isn't there.

**A quarter to four.** The Store opens, with ten programs.

**Until five.** Roads that you draw yourself, and a word processor. While I try them out I find a light that nobody switches off and a key that gets lost, both years old, if you count in Lantern's years. A stranger's word processor is asked to open one of our letters. It does.

**In the evening.** Fresh eyes once more: three helpers who haven't seen how it was made. They find 37 mistakes, and each one comes with a proof. A web page could end the whole browser with one very large number. A stranger's frozen computer could leave you standing in front of *One moment…* for ever. Two windows with the same text, and the one that saved last won without a word.

I find a few myself, by looking at the screen instead of at the numbers. When a friend showed you their screen, their mouse was a thin sliver. The part that fills shapes can't do shapes with a dent, and an arrow has two of them. A hundred checks had passed over it. Now it's an arrow.

## What the first version took

| | |
|---|---|
| Lines in Tallow | about 84,000 |
| Lines in JavaScript (processor, first compiler, helper, tools) | about 6,500 |
| Lines of tests | about 14,700 |
| Agents | 27, in three rounds of nine |
| Single steps by them (reading, writing, running something) | about 6,600 |
| Time at work, without the night | about 17 hours |

The lines are long ones, by the way. I like it compact.

@chapter testing How do you know it works?
> You don't. You only know what you've tried. So you have to try cleverly.

A program of this size has more possible states than there are atoms in the universe. Nobody can try them all. The art of testing is to find questions with many answers at once.

## Two that must agree

The strongest idea in the whole project is to build something *twice* and compare. If two independent versions give the same answer to a million random questions, both are probably right. If they differ, one of them is wrong, and you even know at which question.

| What | Compared with |
|---|---|
| the fast engine of the processor | the slow one, on random programs |
| the compiler in Tallow | the one in JavaScript, byte for byte |
| Flit | Node, a professional JavaScript engine, on the same scripts |
| translated scripts | the same scripts, not translated |
| the compiler for C | a famous one, on four recorded games of Doom |
| Python | the usual Python, on programs people wrote and programs chance wrote |
| the pretended RISC-V, on which Linux runs | two others, order by order |
| the chip | the slow engine, after every single order |
| the style of a page after a change | the style worked out afresh |
| the fill level of the disk after a power cut | a simple model of what should be there |

## Chance as a colleague

People test what they thought of. Chance has no such prejudices. So there are programs that write random programs, click around at random, type at random, build random web pages, damage pictures at random places, and cut the power at random moments. If something breaks, the test prints the *seed*, the number the chance began with. With the same seed, exactly the same thing happens again, and the mistake can be studied in peace.

## A strict teacher

For the search for mistakes there's a slow mode in which the processor watches over every single byte of memory. Is it handed out? Has it ever been written? Has it been given back? Any access that isn't allowed stops the program on the spot. Mistakes that would normally show up hours later at a completely different place are caught at the moment they happen.

## The exams of others

For web pages, JavaScript and C there are public collections of tests that others, among them the makers of the big browsers, have gathered over many years. They're merciless and they aren't mine, and that's exactly what makes them good.

![art:suites w=96](Public collections of tests. The number is the share that Lantern passes.)

(JavaScript: every twelfth of the 49,000 files is run each time, some kinds are left out. Layout: 905 of the 2,432 pairs that were downloaded can be run without anything else.)

## And then look

At the end there's no way around sitting down and using the thing. The screen that stayed black at the edge when a window with a game opened, no test had looked for that. It was visible in the first second.

::: word In one sentence
Do it twice and compare, let chance ask the questions, take other people's exams, and then sit down and use it.
:::

@chapter bugs A small museum of mistakes
> Every one of these really happened while Lantern was built. Each has something to teach.

**The lamp that was always the first.** `lamps[3]` gave `lamps[0]`. *Test with more than one of everything.*

**The first of January 1970.** Computers count time in seconds since that day. Sites delete a cookie by giving it a date in the past, often exactly that one: second 0. But in Moth, 0 meant "no date given". So the cookie stayed for ever. *Don't use a possible value to mean "nothing".*

**Polish, Czech and the arrow keys.** The arrow keys and F keys have the numbers 256 to 282. In the table of all letters, ą, ć, č and ę have numbers in the same range. Whoever typed "ą" jumped to the end of the line. *When two lists share one number line, check that they don't overlap.*

**The end of the page in the middle of the page.** A test was to insert something in front of `</body>`, the end of the page. It searched for the first place where that stood. But Lantern's own program contains the text `</body>`, since it has to write pages. The test cut the program in two. *Whoever searches for text must know who else may have written it.*

**The victory nobody saw.** In Sootfall, the king at the end can be defeated by blow or by fire. With fire, the game froze at the moment of triumph: the end was only shown after a blow. *Every goal has more than one way in. Test them all.*

**The picture that locked the door.** If you chose a gigantic photo as wallpaper, there was no memory for it. The desktop crashed and was started again, loaded the wallpaper, crashed. Lantern never started again, and the files were unreachable behind it. *What runs at every start must be able to fail without taking everything down.*

**The wiped slate.** Sometimes the page was told "your size has changed" though it hadn't. It set the size of the drawing surface again to the same value, and in a browser that wipes the surface. *Doing something again isn't always the same as not doing it.*

**The leak that wasn't.** A test reported now and then that 12 kilobytes were missing after thousands of random system calls. I searched for the hole in the kernel for a good while. There was none. A random program had made a file with a random name, and the test only tidied up the names it knew. *Sometimes the test is wrong.*

**The line that became a comment.** I added a remark at the end of a line in the evening. The rest of the line, which slid behind the two slashes, was the part that loads the game. Result: a black window. *Everyone. Always.*

**The polite helper.** When a page went away without saying goodbye, the relay kept the line open for it. After twenty-four such pages there were none left. *Not everybody says goodbye.*

**The test that was lucky.** If the simulated chip was told to start again while the card was sending something, the rest of it landed in the next request, and the chip claimed that there was no card. A test for exactly this had passed every time: its three moments happened to be harmless ones. Then the system grew by a few kilobytes, and the same moments weren't harmless any more. *A test that looks at three moments knows about three moments.*

**The hairline in the night.** Switchback draws the parts of the picture that are far away a little coarser and then stretches them. In the finished rows one byte was missing that says how see-through a dot is. In every test the picture was perfect, because the tests don't look at that byte. In a browser there were fine lines across the mountain, white or black, depending on what lay behind. *If part of the answer isn't looked at, it isn't tested.*

**The quick shell.** The editor opens a terminal and hands it a command. The terminal started the shell first and passed on the command then. The shell looks once whether something is waiting, and if so, it also shows it. Nearly always the command got there a hair earlier, and all was well. In one browser it came a hair later, and the program ran without its command ever being shown. *If the order matters, don't leave it to speed.*

**The angry lamp.** The shop in the built-in internet sells a lamp that is meant to look sorry. In the first drawing the eyebrows were the wrong way round, and it glared at the customers. Two lines were moved by three units each. *Look at it.*

::: word In one sentence
Most mistakes aren't stupid; they are correct thoughts with one case missing.
:::

@chapter limits What it can't do
> An honest list. It is part of the thing.

**Moth isn't Chrome.** It shows many real pages well: encyclopedias, news in text form, forums, blogs. Large web applications such as mail programs, maps or video sites ask for things that aren't there, video and background workers among them, or for a graphics card, which Moth has to replace by patience. X-Frame-Options and Content-Security-Policy, two ways in which sites protect themselves, are ignored.

**No secrets in there.** Moth was tested against hostile pages for a day, not for years. Don't type passwords into it.

**Programs are separated by the language,** not by the hardware. That protects against mistakes, not against malice.

**The disk has 64 megabytes** and lives in your browser. If you clear the browser's data for this page, it's gone. Take a copy now and then: `give /home`.

**One tab is the real one.** A second one works, but doesn't save.

**Two Lanterns don't always find each other.** Some networks, in offices or on phones, don't let two computers talk directly. Then there's nothing to be done, because there is no server in between that could help.

**C, but not all of it.** One program at a time, no threads, no network. What's missing is listed in `spec/c.md`.

**Python, but not all of it.** No complex numbers, no `async`, no threads, and no packages from the internet. The list is in `spec/python.md`.

**Linux without a disk, a picture or a network.** It's a guest in one room.

**The chip has never been a chip.** It works in simulation.

**Letters** are missing for some scripts and for rarer Chinese characters. There's a box with a number then.

**A few known oddities** remain, for example: a web page that rebuilds itself all the time uses more and more memory until you leave it, and folders can be moved so deep into each other that the system can no longer name what's inside.

**Tried only with test versions:** Firefox and the engine of Safari, on this laptop, with the sizes of phones and tablets. Sound and Tin Can couldn't be tried in Safari's engine, since its test version for Windows has neither, and Switchback was slow there, about fifteen pictures a second.

**Never tried:** a real phone, neither with the page nor with the app for Android, a real Safari, a real game controller, two Lanterns in two different houses. And I have never *heard* Lantern. The sounds are right by the numbers. Whether they're nice, only you can say.

::: word In one sentence
Something is only finished when you can also say what it can't do.
:::

@part 9:ember Your turn
> You know now how it works. The rest is learned with the fingers.

@chapter first Your first programs
> Three programs, from ten lines to a small toy. Type them. Then break them.

If you haven't read {page:tour} with the editor open, do that first. Then this.

## A lamp that follows the mouse

```tallow
import "lib/ui.tlw";

fn main(args: []str) -> i32 {
    let ui = ui_open("Lamp", 420, 300, WinFlag.Resizable);
    ui.always = true;                       // draw again at every move of the mouse
    while ui.next() {
        ui.clear();
        ui.g.fill(0, 0, ui.w, ui.h, rgb(20, 16, 40));
        for i in 0..12 {                    // large and pale to small and bright
            ui.g.disc(ui.mx, ui.my, 72 - i * 6, rgba(255, 190, 90, 20));
        }
        ui.g.disc(ui.mx, ui.my, 7, rgb(255, 240, 190));
        ui.done();
    }
    return 0;
}
```

`ui.mx` and `ui.my` are the place of the mouse. The glow is made of twelve see-through discs on top of each other. That's exactly how the lantern on the desktop is painted. **Now try:** change the colour. Make the light bigger while the button is held down (`ui.down` is true then). Leave a second lamp where you click.

## Guess the number

```tallow
import "lib/std.tlw";

fn ask(question: str) -> i32 {
    print(question);
    var line: [32]u8;
    let n = sys_read(0, line[..]);               // what is typed, up to Enter
    return parse_int(str_trim(line[..max(n, 0)]), null);
}

fn main(args: []str) -> i32 {
    let secret = (random() as u32 % 100) as i32 + 1;
    var tries = 0;
    loop {
        let guess = ask("Your guess, 1 to 100? ");
        tries++;
        if guess < secret { println("Higher."); }
        else if guess > secret { println("Lower."); }
        else { println("Yes! ", tries, " tries."); return 0; }
        if tries == 20 { println("It was ", secret, "."); return 1; }
    }
}
```

Run this one in the terminal: `tlw run guess.tlw`. **Now try:** how many tries do you need at most if you always guess the middle? Then let the computer do the guessing.

## Snow

```tallow
import "lib/ui.tlw";

struct Flake { x: f64, y: f64, speed: f64 }

fn chance(n: i32) -> i32 { return (random() as u32 % n as u32) as i32; }

fn main(args: []str) -> i32 {
    let ui = ui_open("Snow", 420, 320, WinFlag.Resizable);
    var flakes: Vec<Flake>;
    for i in 0..150 {
        let f = Flake { x: chance(420), y: chance(320), speed: 20 + chance(60) };
        flakes.push(f);
    }
    var last = time_ms();
    while ui.next_in(16) {                       // sixty times a second
        let now = time_ms(); let dt = (now - last) / 1000.0; last = now;
        ui.clear();
        ui.g.fill(0, 0, ui.w, ui.h, rgb(24, 30, 56));
        for &f in flakes.items() {
            f.y += f.speed * dt;             // speed times time, as in every game
            if f.y > ui.h { f.y = -4; f.x = chance(ui.w); }
            ui.g.disc(f.x, f.y, 1 + f.speed / 40, rgb(230, 236, 250));
        }
        ui.done();
    }
    return 0;
}
```

There's a struct, a list, a loop over it, and the clock. That's the skeleton of every game in this book. **Now try:** wind that depends on the mouse. Snow that stays lying at the bottom. A figure that catches the flakes.

::: try Try it
`tlw new ghosts game` makes a complete small game with sound and score that you can rebuild. The examples in `/sys/share/tallow/examples` are waiting for you too: a clock made of sixty lamps, fireflies, mirrors, and more.
:::

@chapter change Changing Lantern itself
> The whole text is yours. You can change the wallpaper, or the processor.

Everything about Lantern lies in one folder, and in your repository on GitHub. For building you need a free program called Node.js, nothing else.

```plain
node tools/build.js         makes build/lantern.html, about half a minute
node tests/run.js           runs all the tests, about a quarter of an hour
node tests/run.js os/       only those for the system
```

![art:folders w=96](Where to find what. The numbers are lines of source text.)

## Five small changes to begin with

1. **The greeting.** In `apps/welcome.tlw` stands "Hello.". Change it, build, open the page.
2. **The sky.** `lib/wallpaper.tlw` paints the seven skies. Look for `dusk` and change a colour.
3. **A letter.** `lib/font/glyphs.txt`. Give the "g" a different tail. It changes everywhere at once: in the windows, in the web browser, in the games.
4. **A site.** Make a folder `web/yourname.example` and put an `index.html` in it. After building, Moth finds it at that address.
5. **An order.** For the brave: give the processor a new one. Write it into `spec/cpu.md`, `host/isa.js`, `host/cpu.js` and `host/jit.js`, and use it in an `asm fn`. The random tests will tell you at once whether both engines agree.

The file `spec/working.md` holds the rules that the agents worked by. They're good rules for you, too.

@chapter next Where to go from here
> If you've read this far, you know more about computers than almost everyone who uses one.

The order in which you've met things here isn't the usual one, but it's complete. If you want to go deeper at some point, these books are worth the money and the time. They're all written for people who begin.

- **Code** by Charles Petzold. From the light switch to the processor, slowly and beautifully told. It's Part 1 and 2 of this book, with all the detail.
- **The Elements of Computing Systems** by Noam Nisan and Shimon Schocken, also known as "From NAND to Tetris". You build a whole computer yourself, from the gate to the game. If you liked the idea of Lantern, do this.
- **Crafting Interpreters** by Robert Nystrom. How to build a programming language, step by step. Part 3 and the chapters about Flit, with your own hands. It can be read for free on the web.
- **Operating Systems: Three Easy Pieces** by Remzi and Andrea Arpaci-Dusseau. Part 4, and also free on the web.
- **Web Browser Engineering** by Pavel Panchekha and Chris Harrelson. Build a small browser. Part 5, free as well.

But the best way is always the same. Take something that exists, and change it. Something will break. Find out why. That's not the annoying part of the trade. That *is* the trade.

## The last page

At the beginning stood a sentence: a computer can only fetch, add, compare, store and jump. Nothing was added to it since. The desktop, the twelve games, the newspaper from the lamp-lit town, the second computer inside the first: all of it is made of that. Somewhere at the bottom there are switches that work switches, and somebody who arranged them patiently, one layer after the other, so that each needed to know only the one below.

There's no magic anywhere. I find that much better than magic.
