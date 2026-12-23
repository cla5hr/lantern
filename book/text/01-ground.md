@part 1:dusk What a computer is
> Before we can build one we have to know what it is. It is simpler than you think, and stranger.

@chapter orders A box that follows orders
> A computer can do almost nothing. It does it very fast, and it never gets bored. Everything else is patience.

Here is a complete list of what the heart of a computer can do. It can fetch a number from somewhere. It can add two numbers, or compare them. It can put a number somewhere else. And depending on a comparison it can go on with a different order than the next one.

That's it. There is no order called "show a video" and none called "open WhatsApp". There isn't even an order called "write a letter A". When you see a video, that is some thousand million tiny steps of fetching, adding, comparing and storing, one after the other, every second.

## Four parts

Every computer, from a washing machine to a phone, has the same four parts.

![art:fourparts](The four parts. The arrows are the only roads between them.)

**The processor** does the steps. It is a clerk with a very small desk, who reads one order, does it, and reads the next. People also call it the CPU.

**The memory** is a huge wall of numbered pigeonholes, each holding one small number. The processor's desk is tiny, so nearly everything lives in memory, and most orders are about bringing something from there or putting it back. When the power goes, the memory is empty.

**The disk** is slower and bigger, and it keeps what is on it when the power goes. Your files live there.

**The devices** are the ways in and out: keyboard, mouse, screen, loudspeaker, network. Without them the computer would work and nobody would ever know.

## The orders are in memory too

Where does the processor get its orders from? From memory. An order is written as a number, in the same pigeonholes as everything else. The number 2,960,129, for example, tells Lantern's processor to add two numbers. You will take exactly that number apart on {page:instructions}.

This was a brilliant idea when people had it in the 1940s. Machines before that were built for one job, and to give them another job somebody had to pull out cables and plug them in again. With orders in memory, a new job is just other numbers in the pigeonholes. A list of orders is what we call a **program**. Installing an app means: copy a list of numbers onto the disk. Starting it means: copy it into memory and tell the processor where to begin.

It also means that a program can write another program. That sounds like a philosophical remark, but Part 3 depends on it completely.

## How stupid is it?

Completely. The processor doesn't know that the numbers it adds are the price of a pizza, or the brightness of a dot in a photo. If an order says to fetch from pigeonhole 700 and there is rubbish in 700, it fetches rubbish and calculates on with a straight face. All meaning is in the heads of the people who wrote the program.

What it has instead of intelligence is speed. The laptop on which Lantern was built does several thousand million steps in a second. Imagine you could do one step per second, without sleeping. What this laptop does in *one* second would take you more than a hundred years.

::: word In one sentence
A computer is a clerk who can only fetch, add, compare, store and jump, and who does it a few thousand million times a second, following a list of numbers called a program.
:::

@chapter numbers Everything is a number
> A computer knows only one thing: numbers. Letters, colours and songs are numbers that people have agreed about.

## Two fingers

We count with ten digits because we have ten fingers. After 9 we run out of digits, so we write a 1 one place further left and begin again: 10. A place further left is worth ten times as much.

A computer has two fingers. A wire has either voltage or not; a switch is on or off. So it has the digits 0 and 1 only, and it runs out after 1. The same rule applies: write a 1 one place further left and begin again. A place further left is worth *two* times as much.

![art:counting w=88](Counting to eight with two digits. Nothing is different from what you do, except that the carry comes sooner.)

One such digit is a **bit**. Eight bits together are a **byte**. With eight bits you can count from 0 to 255, because there are 2×2×2×2×2×2×2×2 = 256 ways to set eight switches.

![art:byte w=88](The byte 01001101. Add up the places where there is a 1: 64 + 8 + 4 + 1 = 77.)

Nobody likes to read long rows of zeros and ones, so programmers write four bits as one digit. Four bits have 16 combinations, and as there are only ten digits, the letters a to f help out: a is 10, b is 11, and so on until f is 15. This is called **hexadecimal**, or hex. The byte above is `4d`: a 4 for `0100` and a d for `1101`. When you see something like `0x4D` in this book, that is a hex number; the `0x` in front only says so. It isn't magic and it isn't hacking. It is short handwriting for bits.

## Letters

How does a number become a letter? By agreement. Long ago people sat down and made a table: 65 is A, 66 is B, 97 is a small a, 32 is a space, 33 is an exclamation mark. Every computer on earth uses that table, and Lantern does too.

![art:letters w=92](The word "moth" in memory. Four bytes in a row, and somebody who knows the table.)

The first table had 128 signs and no room for ä, я, अ or 灯. Today there is one huge table for all the writing systems of the world, called Unicode, with over a hundred thousand signs in it; the butterfly 🦋 is number 129,419. A number that big doesn't fit into a byte. So there is a second agreement, UTF-8, that says how to spread it over two, three or four bytes. Lantern uses UTF-8 everywhere, like the web does.

## Colours and pictures

A screen is a grid of dots. Look at one with a strong magnifying glass: every dot consists of a tiny red, a green and a blue lamp. How bright each of the three shines is a number from 0 to 255. So a colour is three bytes.

![art:pixels](A piece of Lantern's screen, enlarged until the dots show. Every dot is three numbers.)

Lantern's screen may have 1,280 dots across and 800 down. That is a little over a million dots. It uses four bytes for each (three for the colour, one spare, because four is a rounder number for the processor), which makes about four megabytes for one picture. To show a movement, it changes these numbers up to sixty times a second.

## Sounds

Sound is air that swings back and forth. A loudspeaker is a piece of paper that a magnet pushes and pulls. If you write down, many thousand times per second, where the paper should be, you have a row of numbers, and that row *is* the sound. A high note swings quickly, a low one slowly.

![art:waves](The five shapes of swinging that Lantern's sound chip can make. They have the same pitch and sound quite different: the first like an old game, the fourth like wind.)

## Less than nothing, and in between

What about −5? There is no minus sign among zeros and ones. The agreement is a clever one. Take 32 bits. Counting up from 0 you reach very large numbers. And counting *down* from 0, one step below zero, all bits are 1, just as an old car's mileage counter would jump from 00000 to 99999. So "all ones" is used for −1, the pattern before it for −2, and so on. The beauty of it is that adding works without knowing about minus at all: −1 + 1 makes every place overflow and leaves 0.

With 32 bits you can count from −2,147,483,648 to 2,147,483,647. If you add 1 to the largest number, you land on the smallest. That is called overflow, and a number that didn't fit its place has once destroyed a real rocket.

And 3.14? For numbers with a fraction there is a format called *floating point*. It works like the scientific way of writing: 6.02 times ten to the 23. Some of the 64 bits hold the digits, others say where the point goes. It can hold enormous and tiny numbers, but only about sixteen digits of each. So 0.1 + 0.2 is not quite 0.3 on a computer. It is 0.30000000000000004. That isn't a mistake of the machine. A tenth simply can't be written exactly with two fingers, just as you can't write a third exactly with ten: 0.3333…

::: try Try it
In Lantern, open the terminal (the black icon with the arrow), type `flit` and press Enter. Now type `0.1 + 0.2` and Enter. Then `"moth".charCodeAt(0)`, which asks for the number of the first letter. Leave with Ctrl+D.
:::

::: word In one sentence
There are only numbers in there; an "a", a sunset and a song are three different agreements about what the numbers mean.
:::

@chapter switches Switches that work switches
> How can a thing without a brain add two numbers? With thirty-six light switches.

This chapter goes one floor below Lantern. Lantern doesn't build its own switches; it borrows them from the chip in your laptop. But without this floor the word "processor" would stay magic, and I promised you no magic.

## One stubborn switch

A light switch is worked by a finger. A **transistor** is a switch that is worked by electricity: if there is voltage on its middle leg, current can pass between the two others. So the output of one switch can work the next switch. That is the whole secret of electronics.

Put a few transistors together and you get a **gate**. The most useful one is called NAND. It has two inputs, A and B, and one output. The output is off only if A *and* B are both on. In every other case it is on.

![art:nand w=80](The NAND gate and everything it can ever do.)

It sounds stubborn. But you can build everything from it. Connect both inputs to the same wire and it turns "on" into "off" and "off" into "on"; that is NOT. Put a NOT behind a NAND and you have AND. With a few more you get OR, and "one of the two, but not both", called XOR.

## Adding

Add two bits by hand. 0 + 0 = 0. 0 + 1 = 1. 1 + 1 = 10, which means: write 0, carry 1. Look closely. The digit you write is 1 when exactly one of the two is 1: that is XOR. The carry is 1 when both are 1: that is AND. So adding is made of gates.

![art:adder](Four places of an adder in a row. Each place hands its carry to the left, as you learned at school.)

To add whole numbers, build one such group for each place, and let every group pass its carry to its neighbour on the left. Nine NAND gates are enough for one place. Four places in a row, thirty-six gates, add numbers up to 15. A processor of 32 bits has thirty-two places in a row. No thinking happens anywhere. Current flows through switches, and when it has settled the right answer stands on the wires.

Subtracting is adding the negative number. Multiplying is adding many times, shifted. Comparing is subtracting and looking at whether the result is below zero.

## Remembering

One more trick is needed. Connect two gates so that the output of each is an input of the other, and the pair can sit in two stable positions. Push it once and it stays there. It *remembers one bit*. Eight of these pairs are a byte. A large part of any chip is exactly this, copied billions of times.

## The beat

Current needs a moment to settle. So a chip has a clock that beats, a few thousand million times a second. On each beat the results are taken over into the remembering cells, and the next step starts. When an advertisement says "3.8 GHz", it means this beat.

::: try Try it
Open **Moth** (the butterfly icon), and go to `insideout.example/switches.html`. It is a room in a small museum inside Lantern. There you can work a NAND gate and the adder from this chapter with your own mouse.
:::

::: word In one sentence
Switches that work other switches can add, compare and remember, and a processor is nothing but a great many of them and a clock.
:::

@chapter memory Memory, a very long street
> Memory is a street with 268 million houses. In each house lives one small number. Everything else is knowing the address.

## Houses with numbers

Memory is one long row of bytes. Every byte has a number that says where it is: its **address**. Lantern's memory has 256 megabytes, that is 268,435,456 bytes, and so it has just as many addresses.

You can ask two things of it. "What is in house 70,000?" and "Put 9 into house 70,000." More it can't do. It doesn't know who owns a house or what a number there means.

A number of 32 bits needs four bytes, so it lives in four neighbouring houses. Which of the four gets the small end of the number? Both ways are possible, and there were real quarrels about it. Lantern puts the small end first, like the chip in your laptop. This is called *little-endian*, after a story about people who fight over which end of a boiled egg to open.

![art:street](The number 1000 lives in four houses. In hex it is `000003e8`, and the small end, `e8`, comes first.)

## An address is a number too

Now the thought that beginners find hardest, and it is only one sentence long. An address is a number, so *an address can be stored in memory*. In house 500 may stand the number 70,000, and it can mean: "what you are looking for is in house 70,000."

A number that is meant as an address is called a **pointer**. Think of a note on a door: "I moved to number 70,000." Pointers are how things are tied together: a list where each entry holds the address of the next one; a window that holds the address of its picture; a web page where each paragraph knows where its parent is. Nearly all interesting structures in this book are made of numbers and pointers.

They are also the most famous source of disasters. If a pointer is wrong, the processor goes to the wrong house without a doubt in its mind, and reads or overwrites what somebody else keeps there. Much of the design of Lantern, from the processor up to the language, is about catching that. You will see how.

## The map of Lantern's memory

Who lives where in Lantern's street is decided by agreement.

![art:memmap](The memory of Lantern. The first 64 kilobytes are empty on purpose.)

The beginning is empty for a good reason. The pointer 0 is used everywhere to mean "nothing" or "nobody". If a program forgets to check and goes to house 0 anyway, it should fall into a hole at once instead of on somebody's toes. So the first 65,536 addresses don't exist. Going there stops the program with a message.

After it comes the zone for programs: the orders themselves. All programs that run at the same time share these eight megabytes. The rest, by far the largest part, is for data: the kernel's own notes, the pictures of the windows, and whatever programs ask for.

::: code In the real code
In the page around it, all of Lantern's memory is a single JavaScript object, one block of 268,435,456 bytes. The byte with the address *a* stands at the place *a* − 65,536 in it. The block is made in the function `Cpu` near the top of `host/cpu.js`.
:::

::: word In one sentence
Memory is a numbered row of bytes, and a pointer is a number that says which one is meant.
:::

@chapter page A computer inside a page
> Lantern has no chip, no fan and no plug. How can a computer be made of nothing but a web page?

## Pretending, exactly

Suppose you know the rules of a machine completely. You know that order number 1 means "add", you know what every pigeonhole holds, and you know what comes next. Then you could play that machine yourself, with paper and a lot of patience: read the order, change the numbers, go to the next. You would be slow. But every number on your paper would be exactly the number in the real machine. In a real sense you would *be* the machine.

A program can do that too. Such a program is called an **emulator** or a virtual machine. People use them to play games of old consoles on a phone. The phone plays the console, order by order.

Lantern is the same thing, with one difference. The machine it plays never existed. I made up its rules first, wrote them down, and then wrote the program that follows them. From the inside there is no difference. A program running on Lantern has no way to tell that its processor isn't made of silicon. It adds, and the sum is right.

## What it stands on

Something real has to be at the bottom, of course. This is the whole tower:

![art:tower w=86](Every layer uses only the one below it. The book climbs from the bottom to the top.)

At the very bottom is your laptop with its chip. On it runs your normal operating system, on that your normal browser. A browser can run programs that come with a web page; they are written in **JavaScript**. Everything above that line is Lantern.

What does the browser lend us? Astonishingly little:

| From the browser | What Lantern makes of it |
|---|---|
| A big block of bytes | the memory |
| A drawing surface where you can set the colour of every dot | the screen |
| "A key was pressed", "the mouse moved" | keyboard and mouse |
| A tone generator | the sound chip |
| A small store that survives closing the page | the disk |
| WebAssembly, a way to run code nearly at full speed | the fast engine, chapter 12 |

That is all. The browser has wonderful abilities: it can lay out text, show buttons, play videos, draw letters in hundreds of fonts. Lantern uses none of them. Its screen is one grey rectangle to the browser, in which a million dots change. When you see a button in Lantern, the browser has no idea that there is a button.

## One file

Everything lies in one file, `lantern.html`: a small beginning that a browser can read, then the machine itself (the JavaScript of the processor and devices, about 2,900 lines), then two long blocks of text. The first is the kernel, already compiled to Wick's numbers. The second is Lantern's system disk with all programs, games, letters and web sites, squeezed to less than half its size and written with letters and digits, because a web page is text. At the start the page unpacks them, puts the kernel into memory and lets the processor begin at its first order. About a second later you see the desktop.

::: try Try it
Turn off your Wi-Fi and open `lantern.html`. Everything works. The page doesn't ask anybody for anything.
:::

::: word In one sentence
If you follow the rules of a machine exactly, you are that machine, and it doesn't matter whether the rules were ever built in metal.
:::
