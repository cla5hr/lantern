@part 5:shore Moth and Flit, the web
> A web browser is the most complicated program that most people ever use. This one has 31,000 lines, and the engine for its scripts another 23,000. Let's take it apart.

@chapter click What happens when you open a page
> You type an address and press Enter. Half a second later there's a newspaper. In between lie seven steps.

![courier w=84](The Dusk Courier, one of the fourteen sites in Lantern's built-in internet, shown by Moth.)

1. **Take the address apart.** `http://duskcourier.example/lighthouse.html` says: use the rules called HTTP, talk to the computer `duskcourier.example`, ask it for `/lighthouse.html`.
2. **Ask.** Open a line to that computer and send a request. The answer is a long text.
3. **Read.** That text is written in **HTML**. Moth makes a tree of it: this heading, in it this text, then this picture.
4. **Decide on the looks.** With the page come style sheets, written in **CSS**. They say: headings are large, links are blue. Moth works out for each part of the tree which of these rules count.
5. **Arrange.** Now each part gets a place and a size. Where do the lines break? How wide is the column? This is the hardest step.
6. **Paint.** Backgrounds, borders, text, pictures, in the right order.
7. **Run.** Many pages bring programs along, written in **JavaScript**. The engine called **Flit** runs them. They can change the tree, and then it goes on again from step 4.

![art:browser](The seven steps. Whatever changes, only the steps after it are done again.)

Each step gets its own chapter now. They all have something in common that makes writing a browser so strange: the input is *foreign*. Anybody can write a web page, also somebody who made a hundred mistakes, and also somebody who means harm. A compiler may say "error in line 4". A browser never may. It has to make the best of everything, and it mustn't trust anybody.

::: try Try it
In Moth, press Ctrl+U on any page. You see the text it's made of. Compare it with what you saw before.
:::

::: word In one sentence
A browser fetches a text, turns it into a tree, dresses it, arranges it, paints it, and lets its scripts change it again.
:::

@chapter network Letters to other computers
> The internet is a postal service. HTTP is the way letters are written. And Lantern can only go outside with a little help.

## Finding the computer

Computers on the internet have numbers, not names: `93.184.215.14`, for instance. Names are for people. So the first thing is always a question to a kind of telephone directory, the *domain name system* (DNS): which number belongs to this name?

Then a **line** is opened to that number. In truth, everything is cut into small parcels that travel separately, get lost and overtake each other. A set of rules called TCP numbers them, asks for missing ones, and puts them in order, so that at the end it feels like a line: what goes in at one side comes out at the other, in the same order.

## The letter

What travels over the line is astonishingly readable. This is how Moth asks for a page:

```plain
GET /lighthouse.html HTTP/1.1
Host: duskcourier.example
User-Agent: Mozilla/5.0 (Lantern; Wick) Flit/1.0 Moth/1.0
Accept: text/html,image/png,image/*;q=0.8,*/*;q=0.5
Accept-Language: en
Accept-Encoding: gzip, deflate
Connection: keep-alive
```

And this is how an answer begins:

```plain
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Length: 5120

<!DOCTYPE html>
<html lang="en"> …
```

First a line that says how it went. 200 is "fine", 404 "I don't have that", and 301 "it has moved, ask over there". Then a few lines about the content, an empty line, and then the content itself.

A server doesn't remember you. Each request stands alone. If it wants to recognise you, it sends along a note: "please show me this next time." That's a **cookie**. Moth keeps these notes and shows each one only to the site it came from. The rules for this are long, because so much depends on them: whoever gets your login cookie *is* you, as far as the site is concerned.

## The envelope

Anybody on the way can read an ordinary letter: the café with the Wi-Fi, the provider. That's why most pages today come with an S, `https`. Before the first letter, the two sides agree on a secret key, in a way so clever that someone who listens to the whole conversation still doesn't know it. And the server shows a certificate, a kind of passport, that says that it really is who it claims to be.

## An internet inside the machine

Lantern brings its own internet along. If a name ends in `.example`, the request never leaves the page: a small web server inside answers it, with real HTTP. There are fourteen sites, all made up: an encyclopedia about Lantern itself, a newspaper that reports what happened after everybody went home, a shop for lamps with opinions, a band, a forum, a museum, a garden, and a search engine that has read all of it.

![wickfinder w=48](**Wickfinder** knows every page of the built-in internet.)
![oddlamp w=48](**Odd Lamp & Sundry** has a working basket and checkout.)
![museum w=48](**The Inside-Out Museum** explains the machine you're looking at.)
![attic w=48](**The Attic Band** plays its music with JavaScript.)

## Going outside {#relay}

A web page isn't allowed to open lines to just any computer, and with good reason. Lantern *is* a web page. So for real sites there's a helper, a small program that runs next to the browser: the **relay**. Moth tells it "a line to en.wikipedia.org, please", and it passes the bytes back and forth.

![art:relay](Two ways out. The built-in internet is answered inside the page; everything else goes through the relay on your own computer.)

A program that opens lines on demand is dangerous. If any web page could use it, it could look around in your home network: the router, the printer, the network drive with the photos. So the relay is suspicious:

- It listens only to your own computer, not to the network.
- It serves exactly one page, Lantern, and that page carries a random secret word that changes with every start. Whoever doesn't know the word gets nothing.
- It looks up every name itself, and if the number belongs to a private or local network, it refuses. It decides on the *number*, never on the spelling, because there are dozens of odd ways to write 127.0.0.1.
- It connects to precisely the number it has checked. Otherwise somebody could give a harmless answer at the check and another one a moment later.

The last review found that this wasn't enough. With newer addresses (IPv6), the computers at home often have *public* numbers, and only the router stands in front of them. Now the relay also asks which networks your computer is part of, and stays out of all of them.

::: word In one sentence
The web is a conversation in readable letters, and the art is in deciding who may talk to whom.
:::

@chapter html From text to a tree
> HTML is text with marks in it. The trouble is that nobody writes it correctly.

This is a very small web page:

```plain
<h1>Moths</h1>
<p>They like <b>light</b>.</p>
<img src="moth.png">
```

What stands between `<` and `>` is a **tag**. `<p>` means "a paragraph begins here", `</p>` "it ends". What is in between belongs to it. So tags lie inside each other like boxes, and from that comes a tree:

![art:domtree w=88](The tree that Moth makes of it. The words in ordinary type are pieces of text, the others are elements.)

This tree is called the **DOM**, the document object model. It's the heart of the browser. All further steps read it, and scripts change it.

## The rules for forgiving

So far it's like the compiler. But what about this?

```plain
<p>One <b>two <i>three</b> four</i>
<table>five<tr><td>six
```

The `b` is closed while the `i` is still open inside it. Loose text stands in a table where none is allowed. Nothing is closed at the end. A compiler would complain. A browser *has to* make something of it, because the web is full of such pages, and people want to read them.

In the early years each browser guessed in its own way, and pages looked different everywhere. Then people sat down and wrote exactly what has to come out for *every possible* text. Not only for the correct ones: for every one. It takes more than a hundred pages. Moth follows them step by step. There are twenty-one "moods" for the part that builds the tree: in the head, in the body, in a table, in a cell, after the end … In each mood each tag means something specific. In a table, for example, the loose "five" is moved out in front of it.

It sounds like punishment to write this. In fact it's a relief, because there are tests: nearly two thousand small, nasty pages with the right tree beside each. Moth gets all 1,967 right.

::: code In the real code
`moth/html.tlw`. The part that cuts text into tags and words is quite like the lexer of the compiler, only that the text may arrive in pieces, and one of them can end in the middle of a tag.
:::

::: word In one sentence
Out of any text, however broken, exact rules make exactly one tree, the same one in every browser.
:::

@chapter css Who decides what it looks like
> One rule says "headings are red", another says "this one is blue". Which one wins?

HTML says *what* something is. What it looks like is in a second language, CSS. A style sheet is a list of rules:

```plain
h1        { color: maroon; font-size: 28px }
.warning  { color: red }
nav a     { color: white; text-decoration: none }
#top      { color: green }
```

In front stands the **selector**: which elements are meant? All `h1`; everything with the class `warning`; all links `a` inside a `nav`; the one element with the name `top`. In the braces stands what should apply to them.

## The cascade

Often several rules fit the same element and contradict each other. Then there's a strict order, the *cascade*, which gave CSS its first letter:

![art:cascade](Five rules want to set the colour of one heading. From top to bottom, the last question that makes a difference decides.)

First: where does the rule come from? The page beats the browser's own defaults. Then: how precise is the selector? A name (`#top`) weighs more than a class (`.warning`), and a class more than a mere kind (`h1`). If everything is equal, the later one wins.

Some properties are also *inherited*. If the body has blue text, so does every paragraph in it, unless somebody objects. Borders are not inherited, luckily.

At the end each element has a complete list: colour, size, margins, everything, about two hundred and fifty properties. This is its computed style.

## Fast enough

A large page has ten thousand elements and three thousand rules. Trying each rule on each element would be thirty million comparisons. So Moth sorts the rules beforehand: by the name, class or kind that stands at the far *right* of the selector. An element with the class `card` then only looks into the drawers "card" and "div", and in there are perhaps five rules. That's a `Map` from {page:hash} once more.

And if the mouse moves over a link and its colour changes, only this link is worked out again. Moth keeps a book on which rules could be touched by which kind of change. With ten thousand elements and three thousand rules the first time takes about 30 to 60 thousandths of a second, and a change under the mouse one thousandth.

::: try Try it
Open `cabinet.example` in Moth. It is a piece of furniture made of style sheets; every drawer shows something else that CSS can do.
:::

::: word In one sentence
Many rules want to have a say in how something looks, and origin, precision and order decide, in that sequence.
:::

@chapter layout Where everything goes
> Now each element has a style but no place yet. How wide is the text? Where does the line break? What lies next to what?

## Everything is a box

Each element becomes a rectangle, and around its content lie three layers: some space inside (*padding*), the *border*, and distance to the others (*margin*).

![art:boxmodel w=72](The box model. This drawing explains half of all questions people have about CSS.)

Two basic kinds of boxes behave quite differently. **Blocks**, such as paragraphs and headings, take the full width and stand below each other. **Inline** boxes, such as words, links and bold text, flow side by side in lines.

## Breaking lines

Moth measures word by word how wide it is in the chosen font. As long as it still fits, it goes into the line. If not, a new line begins. When the line is complete, it is moved to the left, the middle or the right, and all words are placed on a common line at the bottom, even if some of them are larger.

It sounds simple. Then come the exceptions: spaces at the end of a line don't count. In Chinese you may break almost anywhere, but not in front of a full stop. A picture floats at the side and makes some lines shorter. Hebrew in the middle of an English sentence runs the other way. A very long word sticks out, or it is broken, depending on the style. Each of these is a small rule, and there are hundreds.

## The width from above, the height from below

There's a pattern behind it that you can see on the tree. The *width* is handed down from top to bottom: the window is 1,000 wide, so the body is 1,000, so the column is 700, so the paragraph is 660. The *height* comes back up from the bottom: the paragraph needs five lines, that's 110, so the column is as high as all its paragraphs together. Moth walks through the tree once, sets widths on the way down and collects heights on the way up.

## Rows and grids

For a long time that was all there was, and people built pages out of tricks. Then came two real tools. **Flexbox** arranges things in a row and distributes what's left over: this one grows, that one doesn't, all are centred. **Grid** draws a table of invisible lines and puts things into the cells.

![art:flexgrid](Left a flexbox: three boxes share the space that is left over, one of them takes twice as much. Right a grid.)

What makes both of them hard is a circle. How wide the column should be depends on what's inside. How what's inside looks depends on how wide the column is. So one has to ask first: "What's the smallest you can be? What's the largest you'd like?" Then the space is dealt out, and only then is it arranged for good.

Layout was the part with the most work. In the first version, 653 of 905 public test pages looked right. Then I went through the wrong ones, group by group. Now it is 888.

::: word In one sentence
Everything is a rectangle; widths are handed down the tree, heights come back up, and in between lines are filled with words.
:::

@chapter paint Painting, and pictures
> The last step is a list of rectangles, letters and pictures, from back to front. And somebody has to unpack the photos.

## From back to front

A painter puts the sky first, then the mountains, then the tree. A browser does the same: background of the page, backgrounds and borders of the blocks, floating things, text and pictures, and last whatever is lifted up expressly. If the order is wrong, a menu disappears behind the text.

While you scroll, nearly everything stays the same; it's only in a different place. So Moth pushes the finished dots up and paints only the narrow strip that is new at the bottom. A step of scrolling then takes about one thousandth of a second instead of fifteen.

## How a picture gets small

A photo from a phone has twelve million dots, at three bytes each. That's 36 megabytes. The file is only three. Where's the rest?

**PNG** loses nothing. It looks for repetitions: "the same as the 40 bytes that you saw 1,200 bytes ago." And it gives frequent things short codes and rare things long ones, like Morse code, where E is a single dot. For drawings and screenshots that's excellent.

**JPEG** cheats, very skilfully. It relies on the fact that your eye notices brightness finely and colour only roughly, and that it hardly notices fine patterns. It cuts the photo into tiles of 8 × 8 dots and describes each as a mixture of 64 basic patterns, from "evenly grey" to "fine chessboard". Then it rounds, and it rounds the fine patterns most. Most of the 64 numbers become zero, and zeros can be packed well.

![art:dct w=64](The 64 patterns of which every JPEG photo is mixed. A photo of the sky needs only the ones at the top left.)

Moth can read PNG, JPEG, GIF, WebP, BMP and ICO, and drawings in the SVG format. All of these are written from the specifications. Here, too, mistrust is the most important virtue. A picture file can claim to be 60,000 dots wide and high; if you believe it, the memory is gone. The tests damage thousands of pictures at random places and look whether the program survives.

::: word In one sentence
Paint the back first and the front last, only what's visible, and only what's new.
:::

@chapter flit Flit: running other people's programs
> The pages bring programs along. So the browser needs what we built in Part 3, once more, for a different language, and faster.

JavaScript is the language of the web. The engine that runs it in Moth is called **Flit**. (That's what moths do.) Its beginning looks familiar: cut the text into words, build a tree, find out which variable is meant by each name. But then it takes another way than Tallow.

## Two reasons why it's different

First, the program arrives *now* and must run *at once*. Nobody waits five seconds for a compiler when opening a page.

Second, JavaScript doesn't tell you the types. In Tallow, `a + b` adds two whole numbers, and that is one order. In JavaScript `a + b` may mean: add two numbers; or join two texts; or ask two objects first what they would like to be. Which of them it is only becomes clear at the moment it happens, and it can be something else in the next round.

## Bytecode

So Flit doesn't make orders for the processor but for a processor that it plays itself: **bytecode**. It's the idea of {page:page}, one floor higher. This little function

```js
function sum(list) {
  let total = 0;
  for (let i = 0; i < list.length; i++) total += list[i];
  return total;
}
```

becomes the following. It's real output again; `r1` is the list, `r2` the total, `r3` is i:

```plain
 0  LoadInt  r2, 0            total = 0
 1  LoadInt  r3, 0            i = 0
 2  Jmp      8                first compare
 4  GetElem  r4 = r1[r3]      list[i]
 5  Add      r2 = r2 + r4     total += …, whatever "+" may mean here
 6  Inc      r3               i++
 7  Loop                      time to look whether somebody wants to stop us
 8  GetLen   r4 = r1.length
13  JLt      r3, r4, 4        if i < length: back to 4
15  Ret      r2
```

Compare it with the ten orders on {page:firstprogram}. It's the same loop! Only that each of these steps can do more: `Add` looks at the labels of both values first and decides what to do.

## Every value wears a label

A value in Flit is eight bytes long: four with the content and four with the label. The label says "whole number", "text", "object", "true or false", "nothing". And numbers with a fraction? They need all eight bytes for themselves. There's a trick for that: certain bit patterns can never occur in the first half of a fraction, and precisely these are used as labels. Whatever isn't a label is a fraction.

::: word In one sentence
Flit turns scripts into orders for a small machine of its own, and every value wears a label that says what it is.
:::

@chapter objects Objects, and the cleaner who comes at night
> In JavaScript everything can be changed at any time. How can that be fast? And who clears up?

## Shapes

```js
let moth = { name: "Dusty", wings: 4 };
moth.colour = "grey";
```

An object is a collection of names with values, and you can add names whenever you like. The obvious way is a `Map` for each object. But then every `moth.name` means mixing letters into a number and opening drawers, and scripts do that millions of times.

The observation that saves everything is this: objects that are made at the same place in the program almost always have the *same* names in the same order. So Flit separates the two. The **shape** says "name is at place 0, wings at place 1, colour at place 2". The object itself has only its values and a pointer to its shape. A thousand moths share a single shape.

![art:shapes](Three moths, one shape. The object itself holds only the values.)

Now at each `x.name` in the program, Flit writes down: "last time the shape was number 77, and name was at place 0." Next time it only compares: 77 again? Then take place 0. That's one comparison instead of a search. It's called an inline cache, and it's what made JavaScript fast.

## Once more into the translator

What runs often is translated further, from bytecode into Wick orders. While running, Flit has seen which labels occur at each place. If at this `Add` there have always been whole numbers, it writes one single `add` with a quick look in front: "Still whole numbers?" If one day there's a text, it leaves the fast version, goes on with the bytecode at the same place, and makes a new version later that knows about it.

Think for a moment about what's happening there. JavaScript is translated to bytecode, that to Wick orders, those to WebAssembly by Lantern's translator, and that into real machine code by your browser. Four translations in a row, and each one makes it faster.

## Nobody gives anything back

In Tallow you have to give memory back with `free`. In JavaScript there's no such thing. Scripts only ever take. So somebody has to find out what isn't needed any more: the **garbage collector**.

How do you recognise rubbish? Not by asking "is it still needed?", nobody can know that. But by asking "can anybody still *get* there?" If no variable and no reachable object points to a thing any more, then no program can ever use it again.

![art:gc](Start at the variables, follow all the arrows, and mark what you reach. What has no mark is swept away.)

Flit does this about every 24 megabytes of new things. It stops the script, starts at everything that is certainly in use, follows every pointer, marks what it reaches, and frees the rest. The two things on the right in the drawing point to each other, and still they're rubbish, since nobody gets there from outside.

::: story What went wrong
The collector must know *every* place where a pointer may hide. If it misses one, it throws away something that's still needed. The last review found such a place: while a regular expression was being prepared, the names of its groups were known only to the part that prepared them. If the cleaner came at exactly that moment, the names were gone, and the program went on with rubbish. In normal use that happens once in a blue moon. The tests therefore have a mode in which the cleaner comes after *every single* new thing. It's terribly slow and finds such mistakes in seconds.
:::

::: word In one sentence
Watch what programs usually do, make exactly that fast, and check each time that it's still so.
:::

@chapter dom When the page answers
> The page and the program have to come together: the script reaches into the tree, and the tree calls the script.

## Reaching in

For the script, the tree from {page:html} looks like a collection of objects. With `document.querySelector("h1")` it gets the heading, with `.textContent = "Moon"` it changes the text. Behind that stand the *bindings*, more than 7,000 lines of go-betweens: they take JavaScript values, check them, do something in the tree, and note what has become out of date: "the style of this one must be worked out again, the layout as well."

The working out isn't done at once. If a script changes a thousand things in a row, it's done once at the end, before the next painting. Unless the script asks in between: "how wide is this now?" Then Moth has to calculate quickly.

## Calling

```js
button.addEventListener("click", function () { counter.textContent++; });
```

"If somebody clicks here, call this function." When it happens, the **event** travels through the tree: first from the top down to the button, then back up. Every element on the way may react. So a list with a thousand entries needs only one single listener, at the top, which sees all the clicks go by.

![art:bubble w=80](A click on the bold word travels down to it and up again. Each element on the way may listen.)

## Only one thing at a time

A script runs to the end, always. Nothing gets in between. Whatever takes longer ("fetch this file", "wake me in two seconds") is handed over with a function to call when it's done, and the script goes on. Finished matters queue up, and when nothing is running the next one gets its turn. It's the kernel's endless loop again, this time inside a web page.

What if a script never ends? After some seconds Moth asks whether it should be stopped. For that there's the order `Loop` in the bytecode on {page:flit}: a tiny glance at the clock in each round.

## Movement

If something slides or fades, the page says only the beginning, the end, and the duration. Moth works out the states in between, up to sixty times a second. When nothing moves, nothing is calculated.

::: try Try it
Open `playground.example` in Moth: a clock, a typing race, drawing paper, bouncing balls, a maze. All of them are little scripts, and with Ctrl+U you can read them.
:::

::: word In one sentence
Scripts change the tree, events call scripts, and everything that takes time waits in a queue until it's its turn.
:::

@chapter safety Strangers in the house
> Every web page is a program by somebody you don't know, and it runs on your computer. Why does that work out at all?

## The most important rule on the web

You have a tab with your bank and one with a game. Both run in the same browser. Why can't the game read your account balance?

Because of a rule called **same origin**. The origin is the front part of the address: how, with whom, through which door. `https://bank.example` and `https://game.example` are different origins. A script may only reach into pages of its own origin, only read answers from its own origin, only see its own cookies. For everything else, the other side has to say explicitly: "this one may read it."

It's one rule. But it must be checked in a hundred places, and forgetting one is enough. The review went looking for exactly that:

| What a page could do | Why that was bad |
|---|---|
| Draw a foreign picture onto a canvas and read the dots | Pictures can be private too |
| Read an error message about a foreign address | The difference between "refused" and "doesn't exist" told it which devices there are at home |
| Send a request with your cookies to another site | That site would think it was you |
| Send another page a forged message | And make it call a function there |

All of them are closed, and for each there's a test page that tries it again each time.

## Not trusting, in practice

Beyond that, the browser assumes the worst at every step. A page may claim an answer is 60 megabytes long; the memory is taken only when the bytes really arrive. A file of 200 kilobytes can unpack to 200 megabytes of zeros; so unpacking goes in steps, with a limit. A page can open a question again and again until you give up; so from the third one on the window has a box "No more of these from this page". A page can add elements until the memory is full; then it's replaced by a kind message, and your other tabs live on.

![art:layersafe w=86](Walls behind walls. A mistake in one of them doesn't yet mean that somebody is through.)

## And still

Real browsers have hundreds of people who do nothing but this, and still holes are found every month. Moth was tested hard for a day. **Don't type any passwords into it.** Look at things with it, that's what it's for.

::: word In one sentence
A page may only touch what comes from the same place as itself, and everything it sends is treated as if it wanted to do harm.
:::

@part 6:meadow The computer in the computer
> Everything is ready now for the experiment this was all built for.

@chapter finale Switch on the one inside
> Lantern is a web page. Lantern has a web browser. So ...

![finale w=86](Lantern, running in Moth, which runs in Lantern, which runs in your browser.)

Go to `lantern.example` in Moth and press the button. For some seconds nothing much happens. Then the evening sky appears once more, *inside* the browser window, with a second desktop, a second clock, and a second greeting. It isn't a picture. You can open the terminal in there and type.

## What exactly is happening

Moth asks `lantern.example` for the page `computer.html`. What it gets is the very file you opened at the beginning, all eleven and a half megabytes. Lantern hands out its own source text.

Moth reads it like any other page. It finds a drawing surface and a long script. The script is Lantern's processor, the 360 lines from Part 2. Flit takes the script and runs it. The script unpacks the kernel, puts it into a block of 128 megabytes, and moves the finger to the first order. Hearth starts. Hearth starts the desktop. The desktop paints a sky.

![art:nesting w=94](Read it from the outside in. Each frame is a complete computer or a program that runs one.)

Now count what happens so that in the inner Lantern two numbers are added. The inner Wick fetches the order. That's a step in a JavaScript program. Flit runs this as translated Wick orders. The outer Wick turns these into WebAssembly. Your browser turns that into orders for your chip. And the chip adds, with switches that work switches.

Every single layer of this book is in use, and all but the lowest are in use *twice*.

## Why bother?

Because it's the hardest exam there is. The inner Lantern will only start if the outer browser gets everything right: the page of more than nine megabytes, the script, the arithmetic with whole numbers, the typed arrays, the drawing. If a single one of hundreds of millions of steps went wrong, the kernel in there would crash. It doesn't crash.

And it was the reason for many decisions. The engine of the processor is written in very simple JavaScript *because* one day it was to run in Moth. The translator in Flit was built *because* the inner machine was too slow without it. In the first version the inner machine managed about 11 million orders a second, afterwards about 34 million. That's like a personal computer from the early nineties. Enough for a desktop, a terminal, and a bit of pride.

Could you open Moth in the inner Lantern, go to `lantern.example`, and press the button again? In principle, yes. I'd bring a book.

::: story What went wrong
On the first attempt the browser ran out of memory. The page contains a script of several megabytes in one piece, and the HTML reader copied everything that was still unread each time a new piece arrived. With small pages nobody had ever noticed. Now it takes memory twice as large each time it's full, the trick of the growing list on {page:grow}.
:::

::: word In one sentence
If you build a computer completely enough, it can run itself.
:::

@chapter porthole A window to the outside
> The last thing that was built is a window that shows something Lantern can't do at all.

You wanted to play a real, big game in Lantern, one that you own. Lantern can't run it, and never will. Such a game wants a graphics card and a chip a hundred times as fast. But your normal browser can run such games. So the question became: can Lantern *show* it?

![art:porthole](How the program Porthole works. The game isn't in Lantern; it lies exactly over the window.)

It's a trick with a clean conscience. The program **Porthole** opens a normal Lantern window and tells the kernel: "This rectangle is a hole." The window manager works out which parts of it are visible, if another window lies in front, for example, and tells the page. The page puts a frame with the game exactly over that place and cuts it to shape. When you move the window, the game moves along.

The game's files stay in a folder on your computer. The helper from {page:relay} gives them out, on a separate door, only to your own computer, and only to read. For the browser the game is another *origin*. So it can't touch Lantern or your files in it, thanks to the rule from the last chapter.

Mouse and keyboard were the hard part. As soon as you click into the game, your browser sends all keys there, and Lantern doesn't see them any more. How do you get back? Around the game lies a tiny page of ours that listens for one key combination, Ctrl+Alt+L, and then hands everything back.

No game comes with Lantern. The window is empty until you bring something.

::: word In one sentence
What you can't build, you can sometimes let in through a well-guarded window.
:::
