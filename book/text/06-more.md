@part 7:dusk More ideas
> The computer was finished. Then came the question that always comes: what else could it do?

@chapter link A program in a link
> You can send somebody a whole program without a server, an account or an upload. It travels inside the address.

Say you've written a small program and want to show it to a friend. Normally you'd put it somewhere: a shop for apps, a cloud, a server that costs money and knows who you are. Lantern has none of these. But it has something every web page has, an address.

An address may end in a `#` and something behind it. That was once meant for jumping to a chapter of a long page, and it has a lovely property: **browsers never send that part.** They ask the server for the page and keep the rest to themselves. So whatever stands behind the `#` reaches the page on your friend's computer, and the server never sees it. Only whoever carries your message could read it, as with any mail.

![art:link](A whole program as an address. The server only ever sees the grey part.)

So Lantern puts the entire file there. In four steps:

1. The name and the text go into one row of bytes.
2. The row is packed, like a zip file: what repeats is said only once. The 695 bytes of `party.tlw` become 387.
3. A check sum is worked out over all of it, a number that changes if a single letter changes.
4. The bytes are written with 64 harmless characters: A to Z, a to z, 0 to 9, `-` and `_`. Six bits fit into each. Now it's text, and text can be sent anywhere.

In front of it stands the address of Lantern's own page on the web, also if you opened Lantern as a file. So your friend needs nothing but a browser. The result has 567 letters. That's one long line in a mail. It holds the program, all of it, and as long as somebody keeps that line, the program exists.

::: try Try it
In the terminal: `tlw new party`, then `share party.tlw`. The link is on your clipboard. Send it to yourself and open it, on another computer if you have one.
:::

## The stranger's parcel

And now turn it around. Somebody sends *you* such a link. You click. It would be easy to let the program start in your Lantern, right beside your files. And it would be stupid.

Remember the confession on {page:pages}: the programs of Lantern share one memory and trust each other. That's fine for programs that you made or that came with it. It isn't fine for something out of an e-mail. Such a program could read your diary, or delete it.

There are two ways out. You could teach the machine to lock up a single program. That means rebuilding the foundation of a finished house. Or you give the stranger a house of their own.

![visit w=80](Somebody has sent a program. The strip at the top doesn't belong to Lantern, but to the page around it.)

If the address holds a file, the page starts a *different* Lantern: an empty one. Its disk is empty and is never saved; what your browser has stored isn't even opened. It has no helper, no other pages, no wire to anybody. A program in there may rage as it likes. It owns everything, and there's nothing.

Notice the strip at the top. It is painted by the page, not by the machine, and the machine can't reach it. That matters, because of the button on it: *Keep the file*. If that button were a window in Lantern, the stranger's program could press it by itself. So it lies outside, and only a real click counts, one made by you. And even then the visited machine doesn't hand over a file. The page takes the text of the link once more, the very letters that you clicked, and gives those to your own Lantern. Whatever happened during the visit stays there, with one exception: like every web page, it may put a text on your clipboard when you click.

In your own Lantern the file then lies in Downloads. It isn't started. Before you do that, read it. You can, now.

::: code In the real code
`lib/link.tlw` packs, `host/link.js` unpacks and trusts nothing. `host/visit.js` is the strip. The test `tests/host/visit.test.js` lets a hostile program try every door of the machine, over and over, with values made up at random.
:::

::: word In one sentence
The safest thing to do with a stranger's program isn't to check it but to give it a world in which there is nothing to break.
:::

@chapter wire Two tins and a string
> Lanterns can talk to each other, straight from browser to browser. The hard part is saying hello.

![tincan w=62](The program Tin Can, with four people in it.)

Children tie a string between two tins and whisper into them. That's how the program **Tin Can** works. You write to friends, send files, draw on one sheet, and play against each other, and all of it goes straight from one browser to the other.

Browsers can do that. The technique is called *WebRTC*, and it's what video calls use. It has one catch.

## How do you find somebody who has no address?

Your computer at home isn't in any phone book. It sits behind a router, together with the television and the phones, and the router lets nobody in who wasn't asked for. Your friend's computer sits behind another one. Each could write to the other if it knew the way. But for telling each other the way, they'd have to be able to write to each other.

Usually a server solves this: both report to it, and it introduces them. Lantern has no such server. But it has you.

![art:wire](The two texts travel by mail or chat, carried by people. After that the two browsers talk without help.)

Open Tin Can from the launcher. It asks where your friend is: in the same house, or somewhere else. You choose, and your browser writes down how it can be found: some addresses, a password for knocking, and a mark by which the other browser can be sure that it's really yours. (What the two say later is encrypted, as on {page:network}.) Tin Can makes a link out of it. You send that to your friend, any way you like. Your friend's browser does the same and makes a code. It comes back to you the same way, you paste it, and at that moment each of the two knows where the other is. They knock at the same time, from inside, and both routers let the answer through, because somebody in the house was expecting one.

One thing your browser can't know by itself: what your address looks like from outside, in front of the router. So if your friend lives somewhere else, it asks two public servers, one of Google and one of Cloudflare. They see your address, and nothing of what you write. In the same house, nobody is asked.

What browsers write about themselves for this is some twenty lines of signs and numbers. Nobody wants that in a chat. But nearly all of it is the same every time. If you leave out everything that the other side can add by itself, 80 to 100 bytes remain: a link of about 150 letters and a code of about 120.

## Only the keys

And how do you play together? The obvious way: one of the two computers runs the game and sends the picture sixty times a second. That's a lot of data, and the other one always sees the past.

There's a better way, and it rests on a simple fact. A program that starts with the same numbers and gets the same input does *exactly* the same. So Bluster runs in both Lanterns, complete. Both begin with the same number, the *seed*, from which all chance in the game is calculated. Over the string go only the keys: "in step 412 my left arrow was down." The keys of one step fit into a single byte. Both machines work out the same wind, the same boats, the same score.

It has a price. A step may only happen when the keys of *both* are known. So each of your keys counts a few steps later than you press it, just long enough to be over there in time. If the line stutters, both wait. And once a second the two compare a sum of everything, positions, speeds, points. If it ever differed, one of the two would be seeing a different game, and they'd stop and say so.

![wire2 w=100](One match in two browsers. Each worked out its own picture; only keys travelled between them.)

## Three, four, six

Two tins need one string. How many do six people need, if everybody wants to talk to everybody? The first has five strings to the others, the second four more, then three, two, one: fifteen. And each of them would have to be tied by hand, with a link one way and a code back.

Tin Can takes a shortcut. Whoever invites is in the middle and has a string to each of the others: five are enough. If Jonas writes to Lea, his browser gives the message to Mira, who's in the middle, with a note on it: "for number 3". Mira's browser passes it on without a word. Neither the chat program nor a game notices any of this. For them, five people are there, and each has a line of their own.

A shortcut has a price, and it's fair to name it. Everything goes through Mira's browser, so Mira could read it, if she built herself a Lantern that does so. And when Mira hangs up, it's over for all.

## Who was first?

![sheet w=74](One sheet, drawn on by three. The little flags show where the others' pens are.)

Tin Can also has a sheet of paper that everybody draws on at once. That sounds simple: whoever draws a stroke sends it to the others. But say you draw a red line and Lea, in the same moment, a blue one across it. Your browser knows of your red one first, and paints the blue one over it. For Lea it's the other way round. Now each of you sees a different picture, and it stays that way.

Clocks don't help, since no two computers agree on the time. But nobody needs to know which was *really* first. It's enough that all agree. So the sheet counts: each stroke gets a number that is one higher than the highest its maker has seen so far. If two have the same number, a second one decides, which each program drew at random when it started. Everybody sorts the strokes by these numbers and paints them in that order. If a stroke comes late, it is slid in underneath, and that part of the sheet is painted again.

The trick is old and famous, and big companies use it to keep computers on three continents in agreement. It's called a *logical clock*: a clock that doesn't know what time it is, only what came after what.

## Six on one mountain

![coldfire w=74](Cold Fire, one of the twelve roads in Switchback.)

Bluster, the duel, sends only the keys, and each side waits until it knows the other's. With two that's fine. With six, everybody would wait for the slowest line of all, sixty times a second, and the race would stutter for all as soon as somebody's Wi-Fi hiccups.

So in Switchback nobody waits. Each Lantern works out the whole race, with all the carts, but only one of them counts: your own. Where *you* are, your computer decides. Fifteen times a second it tells the others in thirty bytes: here I am, this fast, and these keys are down.

When this note arrives, it's already old, by a tenth of a second perhaps. At 60 kilometres an hour, Lea's cart has gone nearly two metres since then. So your Lantern doesn't put her where the note says. It puts her there in its thoughts, presses her keys for her, and drives her on to *now*. If she keeps steering as before, that's exactly right. If she has just braked, it's wrong by a hand's breadth, and the next note corrects it, gently enough that you don't see it.

That means there are six slightly different races at the same time, and in each of them somebody is quite sure of having been first. That's why the time at the gate counts, and each measures their own. It isn't perfect. Every fast game that you can play over the internet lives with this, and hides it as well as it can.

## A voice, and who may open it

Since version 1.4 you can also talk. Press *Talk*, and your friends hear you. For the sound itself Lantern does nothing at all: every browser has machinery for voices, made by people who have worked on nothing else for years.

What Lantern does have to think about is something else. A microphone is an ear in your room. So the page asks for it at one single place, and only if you've pressed something yourself less than five seconds ago. No packet from outside leads there. If your friend's Lantern says "please switch yours on", it lights a sign on your screen, and that's all it can do. And when you leave the talk, the ear isn't covered but taken away: the browser's own red dot goes out.

With six people somebody has to mix. That's the browser in the middle again. It gives Lea everybody's voices in one stream, except her own, because nobody wants to hear themselves a tenth of a second late.

## Come and have a look

![shoulder w=80](Mira's screen. Jonas has just opened the calculator for her: the hand with his name shows where he is, and the strip at the top says what he may do.)

*Show…* lets a friend see your screen. A screen has nearly a million points, sixty times a second. That can't go over a string. But most of the time nearly all of it stays the same.

So the screen is cut into tiles, 32 points wide and high, and only tiles that have changed are sent. A tile of one colour is three bytes. In a tile with letters, each point is described by a question: is it the same as the one to the left? As the one above? Mostly the answer is yes, and answers that are expected cost next to nothing: the packer learns how likely each answer is, and spends a small part of a bit on the likely ones. The whole desktop then takes about 45 KB, and a letter that you type about 100 bytes.

Pictures and games would be too much, done exactly. They're sent roughly at first, as gentle waves, the way photos are stored. When they've stood still for a good half second, the exact version follows. If you watch closely you can see it happen: blurred, and then, with a tiny jerk, sharp.

## "May I?"

And then there's the thing for which people drive to their parents on Sundays. *May I use your mouse?*

Say yes, and your friend's hand appears on your screen, with their name on it. They can click and type as if they sat beside you. It's very practical, and it's the most dangerous button in this whole computer. So a few things are nailed down:

- The question and the strip with "Stop" are drawn by the page, not by the machine. Nothing inside can press them, and neither can your friend, who's inside.
- Your own hand always wins. Move your mouse, and theirs lets go. *Escape* ends it at once.
- As long as somebody helps, the machine's doors to the outside are shut: no files from your real computer, nothing onto its clipboard, no internet, no microphone, no inviting others.

::: story What went wrong
The microphone opens only if somebody pressed something in the last five seconds. That sounded safe. Then I imagined this: a friend helps you, and leaves a little program behind that waits. You press *Escape* to end the helping. And that's a press, a real one, by you. The program could have used it to open your microphone, a second after your friend was gone. So now the press that ends the helping counts for nothing, and only one program of all may ask for the microphone.

It's always like that with doors. The lock is fine, and somebody comes in while you're locking up.
:::

## The other end is a stranger too

Over the string comes what the other side sends, and the other side could be anybody, with a Lantern they've changed. So everything that arrives is treated the way Moth treats web pages. Is the message as long as it says? Does it name a channel that exists? Is it more than we allowed? A text is freed of letters that can't be seen or that reverse the direction of writing. A file name can't contain a path. A file is written only after you've said "Take", and is never opened. Whoever breaks the rules is cut off.

::: story What went wrong
Your friend's browser starts looking as soon as the code is made. But you haven't pasted the code yet; you're still looking for the window with the chat. Browsers aren't patient: after some seconds without an answer they give up. So Tin Can keeps the friend's browser awake by telling it again and again about an address it might try, each time a slightly different one, for up to a quarter of an hour. If a browser gives up all the same, there's a fresh code, and your friend has to send you that one.
:::

Not every pair of networks can be joined. In offices and on mobile phones, routers are often so strict that only a server in the middle would help. Lantern has none, so after forty seconds it says that it didn't work, and what the reason may be.

::: word In one sentence
Computers can talk directly; they only need two people to introduce them, and to agree on an order they don't need a clock, only a way of counting.
:::

@chapter road Draw a mountain
> Twelve roads are in Switchback, and somebody had to build them. This time it's you, and it takes one line.

You press on an empty map, and pull a line from the top to the bottom, with a few bends. You let go. A few seconds later there are hills around the line, with trees, lamps, houses and a windmill, and a button: *Ride*.

![workshop w=88](The workshop. The road crosses itself twice, on bridges. Below: how steep it is. On the right: what it will look like.)

It feels like a trick. So where does the mountain come from?

## The road was there first

In the real world there's a mountain, and somebody lays a road on it. Here it's the other way round. The road comes first, and then the land is grown around it. Close to the road the ground has to be as high as the road; further away it may do as it likes, and there the same rules of chance take over that make the hills in the twelve built-in roads.

Your line itself is kept as a handful of points, twenty or thirty. Between them the computer draws a curve that goes through every point and has no corner anywhere. That's an old and lovely piece of mathematics; whole cars have been designed with it. Pull a point, and the curve follows. Pull it up in the lower picture, and the road rises, with the hill below it.

## Can anybody get down there?

Not every line is a road. A bend can be so tight that no cart gets round. A slope can go up where it should go down. And if the line crosses itself, there has to be a bridge, high enough for the carts below with their lamps.

All of that can be measured, and the bottom line says it in plain words: *Too tight after 340 m.* With a button that smooths it. But a road can obey every rule and still be impossible, because one thing comes to another. How do you find out? You let somebody try.

The game has drivers of its own; they race against you. So while you're still pulling points, some of them come down your road, thousands of steps in the blink of an eye, without a picture. If none of them reaches the gate, it isn't a road yet, and you're told where they got stuck. If they do, you know something else, too: how long it takes. That's where the times for the three medals come from. Nobody has to think them up, and nobody can cheat with them. A road from a friend brings no times along; your own drivers go down it first.

![ownride w=80](Shoelace, one of three examples. In the corner: the line it was made from.)

## A mountain in a message

A finished road, with its land and sky, takes a few hundred bytes. The largest of the three examples has 681. That's less than half a page of this book.

It works because the mountain isn't in there, only what it's made from: the points, a few choices like *pines* and *snow*, and one number from which chance begins. Whoever has the same number gets the same hills, down to the last tree. You know this from {page:link}: a whole road fits into a link. The link to the first one I drew with the mouse has 269 letters.

And you know from {page:wire} what else fits. If you invite friends to a race, you can choose your own road. It's sent ahead, each Lantern grows the mountain by itself, all six compare a check sum, and only then the lights go on. Afterwards there's a button for your friends: *Keep the road*.

::: story What went wrong
Three examples come with the workshop, to show what's possible. The first was called The Snail: twice round a hill with a village on it, and out again. It looked beautiful on the map. Then the checker looked at it, the same one that looks at yours, and refused. The road ran into itself in two places, and there was no bridge at either. It was pulled about for a while, and what came out had two loops and looked like something else. So it's called Shoelace.

And one more. When two Lanterns raced on a busy computer, the test sometimes failed, and sometimes not. That's the worst kind. In the end I slowed the whole machine down to an eighth, on purpose. Now it failed every time, and the reason was plain: while a mountain was growing in the background, the page with the roads lost every key you pressed. That mistake was older than the workshop. It had been in the game since the roads had a page, and on a fast computer nobody had time to see it.
:::

::: try Try it
*Switchback*, *Build your own road*, and draw your way to school or to work. Then press *Land* and choose snow.
:::

::: word In one sentence
Don't send the mountain; send what it grows from.
:::

@chapter freeze A computer in a file
> What is a running computer? If you can answer that exactly, you can put it into your pocket.

You're writing something at your desk. Four windows are open, and one sentence is half finished. Then you have to go. Wouldn't it be good to press one button, and find everything on your phone just as it was, with the sentence still half finished and the cursor blinking behind it?

With a normal computer that's hard. Where would you even begin? In Lantern it's almost easy, because this whole book has been about the answer. A running computer is numbers, and you know where they are:

- its memory, 256 megabytes of it
- the finger, which says what comes next
- a handful of notes in the devices: what the timer is set to, which keys are down
- the disk

That's all. There is nothing else. The windows are in there, since a window is a list of numbers in memory. So is the half-finished sentence. Write these numbers into a file, put them into another Lantern, and it does the only thing it can do: go on with the next order. It has no way of noticing that a day has passed, or that it's in another country.

![frozen w=66](Frozen. The card shows the moment that went into the file.)

## Making it fit

256 megabytes would be a heavy parcel. But most of the memory is free, and the system knows which part, because it keeps a list. Free pages stay behind. (For another reason, too: they may hold what somebody deleted, and that's nobody's business.) Then the rest is packed, and a whole running computer is a file of nine megabytes.

If you send it to a friend through Tin Can, it's even less. The two Lanterns first compare what they have in common, the disk with all the programs. If that's the same, it isn't sent. What remains is about one megabyte: your computer, minus everything that all Lanterns have. It's there before you've said "it's coming".

## What can't come along

Some things aren't inside the computer. A line to a web site ends at *this* browser. A string to a friend is tied to *this* tin. These are cut, and every program is told exactly what it would be told if the line had just gone dead. They know that case; it happens every day.

And one thing has to change on arrival: the clock. It would be a pity if the computer went on living in last Tuesday.

## The stranger's computer

A file like that can come from anybody, and there's a whole computer in it, with programs of its own, perhaps with another operating system. You know the answer already from {page:link}: it gets a house of its own. The frozen computer goes on as a *visit*. Your own one is frozen meanwhile, in the memory of the page, and not a byte of it changes. The visitor has no wire, no helper and no way to your files. When you press *Back to my own*, it's gone.

If it's your own computer that you brought along, you'll want to keep it. *Make it mine…* does that, with a question that only you can answer. The computer that was here before is put on a shelf first, all of it. Only when it's lying there safely does the new one take its place, and there's a button to change them back.

## Turning back time

And now comes the best part, and it cost very little, because everything was already there.

If you can freeze a computer once, you can do it every two seconds. Then you have not one moment but a whole row of them. And if something has gone wrong, the text deleted, the game lost, the wrong folder emptied, you take one of the earlier moments and go on from there.

![rewind w=74](Hold Ctrl+Alt+Z. Each little picture is a moment of the whole computer.)

Hold Ctrl+Alt+Z, and the last minutes go past as pictures. Let go, and it's then. Not only the text is back, as with *undo*: everything is. All windows, all files, the game with the ball in the air.

Two seconds, 256 megabytes, that would be 128 megabytes a second, though. It works because so little happens. Memory is divided into pages of 4,096 bytes, 66,000 of them. In two seconds of writing about 150 change, and in two seconds of thinking a single one. So for every page a sum is worked out, one number that says: this is how it looks. Only if the sum is a different one is the page copied. All the others are shared: ten moments, one page, ten fingers pointing at it. While you sit there and think, a moment costs next to nothing.

::: story What went wrong
Everything rests on that sum. If two different pages had the same one, a change would go unseen, and the computer would come back slightly wrong, which is worse than not at all.

The first sum took eight bytes at a time and multiplied them by a large odd number. That's a good, quick way. But whoever looks for trouble finds it: change two particular bits at the same time, in the right places, and the second undoes in the sum what the first one did. Two changes, and the sum says "nothing happened". Now each step also turns the number around, like stirring instead of only pouring, and multiplies once more. Each bit reaches all the others before the next ones arrive.
:::

## What stays

There's a rule here that no computer can break. If you've sent a letter and then turn back time, you haven't written it any more, but your friend still has it. What has left the machine has left it. Lantern says so each time.

And turning back is itself something you may regret. So the moment you left is kept, too, for ten minutes, with a button *Undo*. You can go back to the future.

::: try Try it
Open the editor and write a line. Wait a few seconds, then delete everything. Hold Ctrl+Alt+Z, look for the picture in which the line is still there, and let go.
:::

::: code In the real code
`host/freeze.js` takes a machine apart and puts it together. `host/rewind.js` keeps the moments; the sum is a small piece of WebAssembly, written byte by byte. The test lets a machine work, freezes and thaws it again and again in the middle of that, and compares what comes out with a machine that was left alone.
:::

::: word In one sentence
A running computer is a large number; and what is a number can be copied, sent, kept and taken up again.
:::

@chapter look Stop, and let me see
> A program does something wrong. It's no use staring at the text. You'd have to be able to stop it, and look inside.

Every program is wrong at first. You've met that yourself by now. And when it's wrong, everybody does the same: they write `print` in five places, run it again, look at the numbers, and move the `print`s somewhere else. It works. It's like finding a leak by drilling holes.

A better tool is called a *debugger*. You click beside a line, a red dot appears, and you press F5. The program runs, and when it arrives at that line, it stops. Not ended: stopped, in the middle of what it was doing, its window still open. Beside your text stand all its variables, with their values at this moment.

![look w=92](Paused before line 24. On the right: what every variable holds. What has just changed is marked.)

Then you press F7, and it does one line. A value changes and turns yellow. Another line. You watch the program think. And at some point you see it do something that you never meant.

## How do you stop a program?

You might expect a sentry that checks before each order whether there's a red dot. That would be awfully slow. The trick is much cheekier.

A program is numbers in memory, and the debugger may write into memory. So it takes the order at that line, remembers it, and puts another one in its place: one that means "something is wrong here". There has been such an order since {page:traps}. The program runs at full speed, without a clue, until it steps on it. A trap. The kernel wakes up, looks who it was, sees that somebody is interested in this program, and doesn't end it but holds it.

And going on? The real order has to be done now, but the trap is standing in its place. So: put the real order back, set a second trap directly behind it, let the program do one single step, and put the first trap back. All of that happens in some millionths of a second. If you know it from films: it's how you change the painting for a copy while the guard looks the other way. (At a red dot it's easier still. There the compiler has left an order that does nothing, and nobody misses that one.)

## Whose number is that?

Memory holds `31`, at a place with a seven-digit number. How does the debugger know that this is `here`, and that it's a number of pebbles?

It can't know. The compiler threw the names away long ago; the machine doesn't need them. So the compiler has to write them down while it still knows, in a book beside the program: *line 24 begins at this order. `best` lies on the stack, eight bytes up. A `Jar` is a name, a number and a colour, in this order.* For the small program with the jars that's a few pages. The debugger reads this book backwards, from the numbers to the names.

For that, it has to give up a habit. Usually it saves work: it keeps several things in the same pocket, one after the other, and throws each away as soon as nobody needs it. The honest answer would often be "not here any more". So a program that somebody wants to look into is translated differently. Every variable gets a place of its own and stays there. That's slower, but nothing is missing.

## When it falls

The nicest use needs no dot at all. If a program runs into something impossible, a tenth element where there are only nine, it used to be ended, with a message. Now, if you've started it in the editor, it's held at that very moment. You see the line, and why: *index 5 out of bounds, length 5. The last element has number 4, because they are counted from 0.* And beside it `i = 5`, and how it came here. The scene of the accident, with everything still lying where it fell.

::: story What went wrong
On its first C program, the debugger itself crashed. The report said where: in a piece of code that puts letters together. But there was nothing wrong there. The names in the report had come from another build of the editor, in which something else stood at that address: the right number, looked up in the wrong book.

The debugger's own book had the right place. The editor had just thrown away what the compiler had printed, and its cursor still stood somewhere in the text that was gone.
:::

## Both together

Turning back time and looking inside were built side by side, by two of my helpers who didn't know each other's work. When both were finished, I paused a program at a red dot, let it run on, turned the whole computer back by eleven seconds, and looked. It stood at the dot again. Press F7, and it goes on from there, a second time.

Nobody had written a single line for that. It simply has to be so. The program that stands still, the red dot, the trap in its place, the list of variables: all of it is numbers in memory. And you know what can be done with those.

::: try Try it
Open `/sys/share/tallow/examples/jars.tlw` in the editor. The program has two mistakes in it, on purpose, and says at the top how to look for them.
:::

::: word In one sentence
A debugger stops time for one program, and reads the book that the compiler has left behind, backwards.
:::

@chapter store A shelf for everybody
> A computer on which only its maker's programs run is a toy. So it needs a place where others can put theirs. And then a question comes up that nobody has solved yet: whom do you trust?

![shelf w=80](The Store. Each program was read before it came on the list.)

You open the Store, press *Get*, and two seconds later there's a new program in the start menu. Let's look at what happens in these two seconds, for it isn't what you'd expect.

## Programs that can be read

Usually a store hands out *finished* programs: long rows of orders that no human being can read. You have to believe what the box says.

Lantern's Store refuses those. A package holds the **text** of the program, just as somebody wrote it, and perhaps pictures and tunes. It's your own Lantern that makes a program out of it, with the compiler that sits inside anyway. *Get* means: fetch 15 kilobytes of text, translate them, done. So what runs is always what can be read, and *Read its text* is a button like any other.

The Store itself is allowed two sentences. "Give me the list" and "Give me the package Anthill, version 1". It can't say an address, and it says nothing about you. The first sentence is only said when you open the Store, the second only when you press *Get*.

## Half a program

What if the power goes in the middle of it?

Then there might be half a program lying around. So the new one is put together *beside* the old one, under a name that nobody looks at. Only when all of it is there, the two change places. If the power fails before, Lantern sweeps up at the next start and the old one is still there. If it fails after, it's the new one. The test pulls the plug at every single write to the disk, one after the other, and looks at what's left. There's never a half one.

## From a friend, or from somebody who says so

A package is a file. Anybody can make one (*Make a package* is in the Editor's menu), and send it to you. It didn't come from the Store's list, so nobody looked at it. What now?

![tried w=80](Anthill, on trial. The strip at the top belongs to the page, no program can paint over it.)

You can read it. Or you press *Try it in a visit*, and that is my favourite button in all of Lantern. Remember {page:freeze}: a running computer can be frozen. So your own computer is laid to rest, with all windows and the half-written letter, and beside it a second, empty one is switched on. The strange program is let loose in there. It may do what it likes: read all files (there are none), delete the disk (it's empty), look for the internet (there is no wire). You watch it for a while. Then you press *Back to my own*, the empty computer is thrown away with everything in it, and yours goes on in the middle of the sentence.

If you like the program, you say *Keep it*. And here the comfortable part ends.

## What nobody can promise

Once a program is really yours, it can do what every program in Lantern can: read and change all your files. There are no walls inside. The trial shows what it does today, not what it does on the first of April.

Telephones have walls between their programs, and that is better. Lantern doesn't, and the Store says so on its front page, in the first lines, not in the small print. What stands between you and a bad program is people: somebody reads each one before it goes on the list.

::: story What went wrong
Night sky had passed all its tests. Its picture had been taken. And it would have failed for everybody who pressed *Get*. It asked for its second file under the name `store/stars/sky.tlw`, and no Lantern has such a folder. The tests did, for they had been run in the workshop. Since then every program is also built once the way you get it: out of its package, with nothing beside it.

Then I read all ten programs, because the front page says that somebody has. Night sky opens with a box: *Where are you?* You could move its sliders and press *Good*, and nothing happened, unless you knew that the Enter key does it, too. The box lay on the map of the stars, and the map had taken every click for itself. All tests had pressed Enter.
:::

## Ten to begin with

There's an anthill in which nobody is in charge and roads appear all the same. A candle that burns while you work. A metronome that counts in samples of sound, because a clock would stumble. Cards for learning, which come back shortly before you forget them. The stars above your house. A garden of ferns that grow out of a single line of signs. The shortest has eighty lines, the longest three hundred, and every one can be read, changed, and made into a package of your own.

::: try Try it
Get *Anthill*, press *Read its text*, and look for the function `step_ant`. That's all an ant knows. Then change a number in it, press F5, and see what becomes of the roads. It's a copy, so nothing can break.
:::

::: word In one sentence
Trust begins with being able to look, and a trial costs nothing if you can throw the whole computer away afterwards.
:::

@chapter write A sheet of paper
> A word processor looks like the most boring program there is. It's one of the hardest.

Writer is for letters, reports and invitations. You type, and it stands on a page. Bold, a list, a picture, a table; it saves, and it makes a PDF. You've known that all your life. So what's hard about it?

![paper w=72](Writer, with one of the four texts that are begun already.)

## Everything hangs on everything

Put a word into the first line of a long report. The first line is now too long, so its last word moves to the second. Perhaps the second pushes one into the third. The paragraph gets a line longer. Everything below moves down, and at the foot of page one a line no longer fits. It goes to page two. There a heading now stands at the very bottom, all alone, with its text on page three; that's ugly, so it goes along. On page nine a footnote has to follow the word it belongs to. And in the table of contents the numbers are wrong.

All of that, for one word. And it has to happen before the next key comes, or it feels like writing in honey.

The answer is the one you've met in this book again and again: remember what you've already worked out. Each paragraph keeps its lines. If you change one, only that one is broken into lines anew. The others are merely put in their new places, and moving is cheap. In a text of two hundred pages, a key takes less than two thousandths of a second.

## The same line, everywhere

There's a rule that you never notice until somebody breaks it: a line has to end at the same word on the screen, in the PDF and on paper. If it doesn't, the report that had two pages at home has three at the printer's, and the last one holds a single word.

So Writer doesn't measure in pixels. It measures in hundredths of a point, which is about four thousandths of a millimetre, and always in whole numbers. Whether you see the page large or small on a phone, the lines are worked out for the same sheet of A4. Only then is it drawn, at whatever size.

The letters go into the PDF the way they're made in Lantern: as strokes of a round pen. Each one is a small drawing. But a drawing can't be searched, so each drawing also carries a note, *I'm an e*. You can look for a word in the PDF, and copy it.

## In a stranger's language

Others have to be able to read what you've written, and most of them don't own a Lantern. So Writer also speaks *.docx*, the language of the best-known word processor in the world. The description of that format has several thousand pages. Writer knows the part that letters and reports are made of, and what it can't take over, it says.

![invite w=72](The invitation. The lamps are a picture; the rest is text.)

When everything was finished, I opened the four texts in the real program, invisibly, and had it make a picture of each. It was the first time that this program saw anything from Lantern. All was there: the heading, the numbers of the pages, the footnote, the lamps. Only the numbers in the table stuck to the lines, because nobody had told it how much air there should be. One line later there was air.

## If the light goes out

While you write, a copy of your text lies beside it, a few seconds old. You never see it. It's thrown away when you save. But if the computer goes off in the middle of a sentence, then the next time you open Writer it says: *There is a rescued text. Go on with it?*

I tried that the rude way. I wrote a letter, added *P.S. This line was never saved*, and closed the page of the browser. Then I opened it again. The line was there.

::: story What went wrong
Thirty-nine checks had pressed every button in Writer with the mouse, and all had passed. Then a small test for phones asked which shape the pointer had. The answer was: an arrow. Over a text it should be the thin sign for writing.

Lantern tells a program that the mouse has moved only when it reaches another button; everything else would be a waste of work. And for Lantern, the whole sheet of paper was one single button. So the little hand over a link, the arrows at the edge of a column: all of it had been written, and nobody had ever seen it. Every button had been pressed. Nobody had looked at the pointer.

So now there's a test that does nothing but look. In 21 programs it walks across the window with the mouse, step by step, and at each place it asks: does it look just as if the mouse had jumped here? On its first day it found the same thing in two other programs. And it found something else, a relative of that light in the start menu ({page:diary}). If you left the word *File* at the top through the title of the window, it stayed lit. In three programs, since the first day. No crash, no wrong number. Just a small lamp that somebody forgot to switch off.
:::

::: try Try it
Start *Writer*, press Alt+N and choose the invitation. Change it for somebody you'd like to see. Then *Save as PDF* in the menu *File*, and give it to your computer.
:::

::: word In one sentence
A word processor is a machine that keeps a thousand small promises at once, and has two thousandths of a second for it.
:::

@chapter cc The other language
> Most of the world's programs were never written for Lantern, and never will be. But a great many are written in C.

C is from 1972, and it's the Latin of computers. Windows, Linux, the inside of your phone, the browsers, the program inside your washing machine: C, or children of C. Its rules are old and full of corners. If Lantern understood C, it could run programs that were written before anybody thought of it.

So there's a second compiler on Lantern. Or rather, a second *half*.

## One and a half compilers

Remember the seven steps that begin on {page:compiler}. Words, grammar and meaning come first, and they depend on the language. Then come orders with too many pockets, tidying up, dealing out the pockets, putting it together. *These* steps no longer know what language the program was written in. They only see `v6 = v1 + v5`.

![art:twofronts](Two languages, one workshop. Only the left part was new.)

So only the front half had to be written. Look at what becomes of the same little function:

```c
int area(int a, int b, int c) { return a + b * 2 + c; }
```

(`int` is C's word for `i32`.) It becomes this:

```plain
shli  t0, a1, 1
add   t0, a0, t0
add   a0, t0, a2
ret
```

Those are, letter by letter, the four orders that came from Tallow on {page:codegen}. This is why most large compilers are built from halves. If you have five languages and four kinds of processor, you don't need twenty compilers but nine halves.

## What's hard about C

It looks like Tallow, or rather the other way round. The trouble is in the corners. Three of them:

**The text is changed before it's read.** A line like `#define TWICE(x) x + x` says: wherever `TWICE(…)` stands from now on, put this text there. Only then does the compiler begin. But `TWICE(3) * 2` then means `3 + 3 * 2`, and that's 9 and not 12. Programs from forty years rely on every quirk of this, so every quirk has to be right.

**You read it from the inside out.** What is `int (*f[3])(char *)`? Start at the name: `f` is a list (C says *array*) of 3 pointers to functions that take a pointer to letters and return a whole number. The rule is elegant. The people who use it aren't always happy.

**Much is "undefined".** The rules of C say for many things: whatever happens then is fine. Reading beyond the end of an array, for example. Good programs don't do it. Real programs do, by mistake, and for thirty years nobody notices, because on the computers of that time nothing bad came of it.

And a language isn't enough. Every C program expects a few hundred little helpers to be there: `printf` for printing, `malloc` for memory, `sin` and `cos`. That's the *library*, and it had to be written as well, in C, as it should be: about 450 names.

::: try Try it
`cc run /sys/share/c/examples/pond.c` in the terminal. Pull the mouse over the water, click, press R for rain. The file is 129 lines long, and you can open it in the editor and start it with F5, as you do with Tallow.
:::

![pond w=42](The pond. A wave is a number for the height of each point; every point is pulled towards the middle of its four neighbours.)

::: word In one sentence
A new language only needs a new front half; whoever keeps the halves apart gets the rest for nothing.
:::

@chapter doom The traditional test
> There's a custom among people who build computers. Once it can add and show a picture, somebody asks: does it run Doom?

In 1993 a handful of people in Texas made a game in which you run through dark halls and shoot at demons. Few people had seen anything like it on an ordinary computer. It was called *Doom*. A few years later they gave its text away for everybody to read. Since then it has been a sport to bring it to everything that has a screen: cash machines, cameras, a tractor. It's a good test, too. 57,000 lines of C that other people wrote, over twenty years, for other machines. Nothing in it is polite to a young compiler.

![doom w=72](Doom, compiled by Lantern's compiler, on Lantern's processor, in a Lantern window. The levels and pictures are from Freedoom, a free set made by volunteers.)

## What it takes

Very little, because others have done the hard part. Doom's authors kept the game apart from the machine it ran on. Later somebody made a version of it, *doomgeneric*, that asks for only five things from outside: show this picture, what time is it, wait a moment, was a key pressed, what's the title. If you can answer these five questions, you have Doom. The answers for Lantern fit into 375 lines.

Sound took longer. Lantern's four voices are enough for a tune but not for a growl. For that, you need the real thing: a recorded sound, eleven thousand numbers or more for each second. So the machine got a new device, sixteen queues into which a program pours such numbers. And the music isn't recorded at all. Doom's songs are lists of notes for a chip that sat in the sound cards of 1993. It made its tones by letting one wave shake another. The chip no longer exists here, so there's a program that calculates what it would have done.

## How do you know that it's right?

You could play and see whether anything looks odd. But there's something much better, and once again it's the trick of {page:wire}.

Doom can record a game, and not as a film. It only writes down what the player did in each step: forwards, turn, shoot. To play it back, it runs the *real* game again and does the same. In four such recordings, one and a half to three and a half minutes long, monsters are met, doors opened, shots fired, dice rolled. If a single calculation is off by a hair, a shot misses that should have hit. The monster lives, and turns the corner, and from there on everything is different. After a minute it's another game.

So the same text was compiled twice, once by Lantern's compiler and once by a famous one that hundreds of people have worked on for almost twenty years. Both played all four recordings without a window. After every hundred pictures, each printed one sum over all the dots so far, and one over the place, the speed and the health of everything that lives there.

| Recording | Steps of the game | Times compared | Different |
|---|---|---|---|
| 1 | 7,117 | 71 | 0 |
| 2 | 7,089 | 71 | 0 |
| 3 | 6,042 | 60 | 0 |
| 4 | 3,136 | 31 | 0 |

Twenty-three thousand steps, more than a billion dots, and not one of them different.

::: story What went wrong
On the first attempt the *games* were the same, but in some pictures a few dots had another colour. A mistake in our compiler? The search led to Doom itself. Now and then it reads a little way past the end of a wall picture. That's one of those "undefined" things. What it finds there depends on what happens to lie behind it in memory. With another compiler, something else lies there. Most players never notice, since it's one dot, for a moment. For the comparison both versions now get their memory in exactly the same places. Then even the wrong dots are the same.
:::

It runs at 35 pictures a second, on the whole screen as well. That's the speed the makers intended. And Lantern can do it alone: give it the folder with Doom's text, type one line, and less than a second later the game is there, compiled on the machine it runs on.

Doom isn't part of Lantern. It belongs to others and has its own licence. To get it, you type in the terminal of your real computer this time, not in Lantern's. You need the project's folder and a free program called Node.js. Then `node tools/doom.js --fetch` gets the text of the game and a free set of levels, and makes two files that you drop onto the page. `doom/README.md` shows how, step by step.

::: word In one sentence
The best test for something new is something old that never heard of it.
:::

@chapter gl A card that isn't there
> Big web pages bring real programs along, and some of them draw in three dimensions. For that, other computers have a graphics card. This one has a processor that somebody made up.

A web page can hold a program in JavaScript. You know what that costs: each line is read, turned into orders, watched while it runs, and turned into better orders. For most pages that's fine. But somebody who has written a big program in C, a photo editor for example, doesn't want to write it again in JavaScript.

So browsers agreed on a second language. No human being writes in it. It's made by compilers, and it looks almost like the orders of a processor: take this number, take that number, add. It's called **WebAssembly**, and you've met it already: Lantern itself runs on it in your browser. Now Moth understands it as well.

## Trust nobody

Orders that come from a stranger, and run at nearly full speed. That sounds like a bad idea. What makes it a good one is that every program is checked *before* it runs, all of it:

- Does each order get the kind of number it expects?
- Does each jump land at a place where one may land?
- Does it only call what it said it would call?

One mistake, and nothing of it runs. What remains is the memory. The program gets a piece of its own, and at each access one comparison asks: is that still inside? If not, it's stopped. It costs a few orders each time. It's worth them.

![race w=78](The same sum twice, for each point of a picture. Left in JavaScript, right in WebAssembly.)

Go to `playground.example` and open *A race*. Both sides get the same few milliseconds in turn, and at the end both have the same picture. The right one is there about four times as fast.

## Every pixel by hand

The second thing big pages want is a graphics card. That's a second computer inside a computer, with thousands of small processors that can only do one thing: work out what colour a point has, all points at once. A page talks to it through **WebGL**. It sends triangles, and two little programs called *shaders*. The first says where the corners of a triangle are. The second is asked for each single point: what colour are you?

Lantern has no such card. So Moth does what a card does, one point after the other. You know how from {page:games}: which points lie in the triangle, and which triangle is in front.

![glow w=78](A paper lantern, 3,120 triangles. Take it with the mouse and turn it.)

The new thing is the shaders, for they are programs from a stranger, in a language of their own. And here the two halves of this chapter meet. Moth translates a shader into WebAssembly. Then it's simply one more strange program: it's checked, it gets its own memory, and it can't get out. Nobody had to build a second lock.

After that the way goes on as always. WebAssembly becomes orders for Wick, and those become WebAssembly once more, this time for the real browser outside. A sine in the glow of the paper lantern is translated three times before it lights a point.

::: story What went wrong
A script that never ends has to be stopped. For that, the engine counts what a script does, and looks at the clock every thousand steps. One script did nothing but make lists with a million places, again and again. For the counter that was *one* step. So hundreds of such lists were made before anybody looked at the clock, and the stop came a second late. I found it because a test failed on a busy day, and I nearly said "well, the computer was busy".

Now a list costs as much as it is long.
:::

## How good is it?

A small scene, a cube with a picture on it, can be drawn up to three hundred times a second. The paper lantern takes about fifteen milliseconds for a picture. A big game that was made for a graphics card would show you one picture, and then you could go and make tea.

::: word In one sentence
A strange program may run fast if it's checked before, and may only touch what is its own.
:::

@chapter python The friendly language
> Ask a teacher which language to begin with, and you'll probably hear "Python". So Lantern should have it.

In the Christmas holidays of 1989 a Dutch programmer was bored and began to write a language. He wanted one that reads almost like a sentence. He named it after *Monty Python*, a group of English comedians, not after the snake. Nobody remembers that, and everybody draws a snake. Lantern does, too.

Open **Python** from the start menu and type:

```python
>>> 6 * 7
42
>>> for word in ["moth", "lamp"]:
...     print(word, len(word))
...
moth 4
lamp 4
```

There's no `fn main`, no `i32`, no curly bracket. What belongs together is moved in by four spaces, and that's all. In Tallow you tell the machine exactly what you mean. In Python you say it roughly, and somebody else works out the rest. This chapter is about that somebody.

## Drawers and labels

In Tallow, `var x: i32` is a drawer with a certain shape: 32 switches, a whole number, for ever. In Python `x = 5` ties a label to a five. One line later you may write `x = "five"`. Then the label hangs on a text, and nobody complains. So the label doesn't know what it hangs on. The *thing* has to know.

That also explains what every beginner stumbles over once:

```python
>>> a = [1, 2]
>>> b = a
>>> b.append(3)
>>> a
[1, 2, 3]
```

`b = a` doesn't make a second list. It ties a second label to the same one.

It isn't free. For a simple `a + b`, Tallow writes one order, `add`. Python must first look what hangs there. Two numbers? Add them. Two texts? Join them. A number and a text? Then it's a mistake, and the program must be told so politely. If every little number were a thing in memory with a tag on it, all counting would crawl.

So there's a trick, and it's an old one. A value is a single word of 32 switches. Things in memory always begin at an address that can be divided by four, so the last switch of an address is always 0. That switch is free, and it becomes a sign. If it's 1, the word isn't an address at all. It *is* the number, in the other 31.

![art:tagged](Two words. The last switch says how to read the rest.)

Now adding is quick again. Look at two switches, and if both are 1, add. Nothing has to be fetched from memory.

## Numbers that don't end

31 switches reach to about a thousand million. What if a number gets larger? In Tallow it starts again from the other end ({page:numbers}). Python promises that this never happens:

```python
>>> 2 ** 100
1267650600228229401496703205376
```

When a number no longer fits, it becomes a thing in memory after all: a row of "digits" that don't go from 0 to 9 but from 0 to 4,294,967,295. They're added and multiplied as you learned it at school, from right to left, carry one.

For very long numbers school is too slow. Twice as many digits mean four times the work. For thousands of years everybody took it for granted that there's no better way. In 1960 a famous mathematician said so in his seminar in Moscow, and a week later a student of 23 came back with a better one. You cut both numbers in half. That would normally give four smaller multiplications, but with some adding and taking away, three are enough. Lantern's Python does the same as soon as both numbers have more than 40 of those large digits.

## One loop does it all

Your program becomes a tree first, as on {page:compiler}, and then a list of orders. But they aren't for Wick. They're for a machine that exists nowhere, with about 130 orders that are just right for Python: "add these two, whatever they are", "make a list of the next five", "fetch the attribute called *colour*". A loop written in Tallow goes through that list, looks at each order and does it. This kind of program is called an **interpreter**.

Here is what came out, in thousandths of a second. The other Python is the usual one, version 3.12, and it runs directly on the same laptop. Lantern's runs on a processor that is itself only pretended.

| | On Lantern | The usual Python |
|---|---|---|
| a function that calls itself 2.7 million times | 131 | 141 |
| adding in a loop, 3 million times | 43 | 151 |
| making 500,000 small objects | 142 | 124 |
| counting 300,000 words | 279 | 88 |
| 200,000 mistakes, raised and caught | 249 | 59 |
| sums with numbers of 60,000 digits | 375 | 19 |

I didn't expect the first two lines. The loop is written so that the page's translator ({page:fast}) can take the most common orders in one piece, and what is rare stands somewhere else. In the last lines, thirty years of polishing win, as they should.

## Mistakes that explain themselves

Good languages are recognised by what they say when you're wrong.

```plain
Traceback (most recent call last):
  File "lamp.py", line 8, in <module>
    Lamp("green").shine()
  File "lamp.py", line 6, in shine
    print("It shines", self.color)
                       ^^^^^^^^^^
AttributeError: 'Lamp' object has no attribute 'color'.
Did you mean: 'colour'?
```

You read it from the bottom. What's wrong, in which line, in which place of the line, and who had called that. For the last question the interpreter compares the name with all names that the thing has, and counts how many letters you would have to change. In the editor, F5 runs the program, and after a mistake the cursor already stands in the right line.

## A turtle

In the sixties, a mathematician in America wanted children to discover geometry for themselves. He gave them a turtle, a small robot on the floor with a pen in its belly. "Forward 100. Right 90." If you say that four times, you have a square, and you've understood something about corners. The robot became a picture on the screen, and today it's part of every Python.

```python
from turtle import *
for i in range(36):
    circle(80)
    left(10)
```

![python w=78](The four lines, typed into the prompt, and what the turtle made of them.)

## How do you know that it's right?

There's a judge: the real Python. Fifty programs were run there once, and every line they print is stored, more than five thousand. Lantern's Python must print the same, letter by letter. So must 554 small programs with a mistake in them, because the explanation counts as well. And since nobody thinks of everything, another program invents programs, thousands of senseless ones, and both have to agree about the nonsense.

::: story What went wrong
All those programs passed. Then somebody wrote one more, quite an ordinary one: an object that remembers a function, and calls it. The first call was fine. The second one crashed. The reason was a note. To be quick, the interpreter writes down beside each order where it found a name last time, the trick from {page:objects}. When it fetches something to *call*, the note must say something different from when it only fetches it. In this one case the first call left the wrong kind of note, and the second one believed it. None of the stored programs had called such a function twice from the same line. Now one does. (On the last evening I wrote eight more programs, of the kind people write at school and at work. They found four more gaps, all small, and one that wasn't: a well-known recipe for a memory with a limited size went round in circles.)
:::

It isn't all of Python. There are no complex numbers, no `async`, no threads, and of the hundreds of modules only the forty or so that beginners meet. `spec/python.md` has the list.

::: try Try it
Open Python and type `import turtle`, then `turtle.forward(100)`. Then leave Python with `exit()` and type `cp /sys/share/python/examples/spiral.py .` and `editor spiral.py`. Press F5. Change the 59 in it to 61, 89, 119 or 144 and press F5 again. It's only one number, and each time it's another pattern.
:::

::: word In one sentence
A language is friendly to people when somebody else does the bookkeeping, and quick when that somebody writes good notes.
:::

@chapter linux A guest from the real world
> Hearth is Lantern's own system. But could somebody else's system live here, one that millions of computers use?

**Linux** began in 1991, when a student in Helsinki wrote a small system for his own computer and gave it away. Today it's in most phones, in most computers that send you web pages, in television sets and in routers. Thousands of people have written it together. It would be nice to have it as a guest.

There's only one difficulty. Linux doesn't speak Wick. Every kernel is made for certain processors, and nobody on earth has made one for ours.

So the guest gets a computer of its own. The program **Burrow** pretends to be one, just as the page pretends to be Lantern. Inside it is a processor called **RISC-V** (say "risk five"). It comes from a university in California, and what's special about it is that its orders belong to nobody: they stand in a document that everybody may read and use. There are real chips of it, and there's a Linux for them.

![burrow w=74](Burrow. Linux says what it is, and what it thinks it's running on.)

## What a kernel needs to be happy

Surprisingly little. About seventy different orders. 64 megabytes of memory. A clock that knocks a hundred times a second. And a line over which letters come and go, one after the other, as with the machines of the seventies that were a typewriter at the end of a cable. This Linux has no picture, no mouse and no disk, only that line. Burrow puts a terminal at its end.

But how does the guest know what's in the room? When you switch the light on in a hotel room, you look around. A kernel can't do that. If it touched every address to find out what is there, it might switch something off by mistake. So the machine writes it a letter: "You have 64 megabytes, they begin here. The clock is there. If a letter comes in, I'll ring bell number ten." The kernel reads it first thing. This is called a *device tree*, and most phones have one.

Then it runs, and prints line after line about what it has found. After 44 million orders, about a second, it asks who you are. Burrow types `root` by itself, and there it is: a shell that isn't ours, with programs that never heard of Lantern.

## Four computers in a row

Now count. The processor in your laptop is real. On it runs the browser, which runs Wick. On Wick runs Burrow, which pretends to be a RISC-V. And on that runs Linux with its programs. If you start `vi` there and press a key, that key goes down through four floors and up again.

Each floor costs time. The simple way, "read an order, see what it is, do it", costs many of our orders for one of theirs. About a hundred million a second is all that comes out. So Burrow does what the page does ({page:fast}): it counts, and what has been needed two thousand times it translates into Wick orders. The page notices those, because they're needed often, and translates them for the browser. The browser translates them once more, for the real processor. Three translators who know nothing of each other, one behind the other, and at the end up to a thousand million orders a second come out in Chrome.

::: story What went wrong
You could write a text in `vi`, save it, and then the file had four gigabytes. On a machine with 64 megabytes. The search began where it always begins, with our own mistakes: is an order wrong? But the processor was compared with two others, order by order, over a million and a half of them, and it was right. The mistake is in that Linux itself. Its programs hand over the length of a file in two halves, and its kernel looks for them one pocket further on. It happens on every machine with this Linux. Burrow doesn't change the guest. But when that call comes by, it moves the number to where the kernel looks for it, like a porter who knows that this guest always reads the room number upside down.
:::

Linux isn't part of Lantern, for the same reason as Doom: it belongs to others. The first time you open Burrow, it tells you an address. You fetch one small file, 1.5 megabytes, drop it on the window, and Burrow checks that it's the right one and keeps it. What you do in Linux is gone when you switch it off, since it has no disk. But when you close the window, it can *sleep*: everything it is at that moment, its memory, its registers, the half-finished line, goes into a file of three megabytes. Next week you open Burrow, and the cursor stands where you left it.

::: try Try it
Type `cat /proc/cpuinfo` in Linux, and see what it takes itself for. Then type `top` and look who else is there. Or stay in Lantern's own terminal and type `linux 'uname -a'`.
:::

::: word In one sentence
A system doesn't notice what it runs on, as long as every order does what the document says.
:::

@chapter app An app without a factory
> Lantern is a page. A phone wants apps, with an icon, in the whole screen, without the internet. What's an app, really?

There are two ways to become one, and Lantern goes both.

The first is short. A web site may say: "I'd like to live on your phone." For that it needs a note with its name, its colours and its picture, and a small helper called a *service worker*. The browser keeps this helper even when the page is closed. It sits at the door, and when somebody asks for the page, it hands out the copy it has kept, without asking the internet. On an iPhone this is the only way, since Apple allows no other.

Such a helper has one great danger. If it ever keeps a broken page, it hands out the broken page for ever, and nobody can get past it. So ours carries the *check sum* of its page, a number that comes out differently if only one letter is different. What doesn't match is never put on the shelf.

The second way is a file that you can give to somebody: an **APK**, an app for Android.

## What's in the box

Take any app for Android, change the end of its name to `.zip`, and open it. An APK is a box with a few things in it: a list that says what the app is called and what it may do, the pictures, and the program. In our box lies the whole page as well.

Usually such boxes come out of a factory. You load a few gigabytes of tools from Google, write the program in Kotlin or Java, and out comes the file. But the rule in this house is: from nothing. So what does the factory do? It writes bytes into a file, and which ones is written down for everybody to read.

The program inside is for a machine that doesn't exist, just like Wick. It's called *Dalvik*, it has registers and jumps, and every Android phone pretends to be one. Whoever has read {page:instructions} will recognize most of this:

```plain
const-string v0, "back"
invoke-virtual {p0, v0}, Lio/github/cla5hr/lantern/Main;->post(Ljava/lang/String;)V
return-void
```

Put a text into pocket 0. Call `post` with it. Go home. That's the back button of the phone, which tells Lantern that it was pressed. Lantern takes it for the Escape key.

There are 1,800 such lines. They open a window with a web page in it and hand out the page from the box. When Lantern wants to save a file, they ask where. And when Moth wants to see a real web site, they fetch it, which no page may do by itself; more than half of them are for that. More isn't needed, because everything else is in the page already. An assembler of ours makes a program out of them, another 170 lines make the box, and it weighs less than nine megabytes.

## A seal, and why it matters

Before a phone takes the box, it looks at the seal. Every app is *signed*. For that there are two keys that belong together, two very long numbers. With the first, the secret one, you can make a seal. With the second, which lies in the box for everybody to see, anyone can check it, but nobody can make one. And the seal fits only this box: change one byte, and it breaks.

The seal doesn't say that the app is good. It says only: *this comes from the same person as the last one.* If you have Lantern on your phone and somebody sends you a "newer" one with a different seal, the phone refuses it.

So the secret key is the most valuable part of an app, and it isn't in the project. If it's lost, nobody who has the app will ever get a newer one. If it's stolen, somebody else can make boxes that pass for yours.

And because the box doesn't come from Google's shop, Android warns you when you open it. It's right to do that. It can't know who we are.

::: story How do you test an app without a phone?
By pretending, once again. First, a second program takes the finished box apart, written without a look at the one that makes it. Then it walks through the 1,800 lines and asks at each one what Android asks before it starts a program: is there really a text in pocket 0, does this call exist, and did it exist already in the oldest Android that we promise? Each call was compared with Google's own list, and one of them was younger than we thought. To see whether the examiner itself is awake, 29 mistakes were built in on purpose. It found all of them.

Then the program runs, and around it stands a theatre: a phone made of cardboard that says "back was pressed", "the file can't be saved there", "your memory is needed, goodbye".

It's a good theatre. But it's no phone, and whether everything fits on a real one, only a real one can say.
:::

::: try Try it
Open Lantern's web site in Chrome, then in Lantern the *Settings*, *Storage*, and click *Install*. Then pull out the network cable, or switch the wireless off, and start it from its new icon. For the other way, the guide `docs/phone.md` says how.
:::

::: word In one sentence
An app is a box with a list, a program and a seal, and everything a factory puts in it can also be written by hand.
:::

@chapter chip A processor made of wires
> Everything so far was a program that pretends to be a processor. Can Wick become a real one?

In Part 1 you met switches that work switches, and an adder made of them. Then the book took a short cut. Wick, it turned out, is a program: 360 lines of JavaScript that read an order, look up what to do, and do it. Nobody ever soldered anything.

So here comes the other way. In the folder `chip`, Wick is described once more, and this time not as a list of steps. It is described as a *thing*: these wires, those switches, here a row of memory cells.

## A chip you can fill in

Having a chip of your own made in a factory usually costs more than a house. But there are chips that aren't anything yet. An **FPGA** contains many thousand tiny tables of the kind you know from {page:switches}: "if these four wires are like this, the fifth is 1." Between them lies a net of wires with switches at every crossing. A file tells each table what it should say, and each switch how it should stand. Load the file, and the chip *is* a processor. Load another, and it is a clock.

Nobody writes such a file by hand. You describe what you want in a language made for it, called Verilog, and other programs turn it into tables. This is a counter:

```plain
always @(posedge clk)
    if (reset) n <= 0;
    else       n <= n + 1;
```

It looks like a program, but nothing here happens one after the other. It says: there's an adder, it always adds 1 to `n`, and at every tick of the clock the memory cells called `n` take over what the adder shows. A thousand such sentences in one file are a thousand things that all work at the same moment.

## Five rooms

An order takes a while: it has to be fetched, understood, worked out, perhaps memory is needed, and in the end the result must be put away. If the clock waited for all that, it would have to tick slowly. So the way is cut into five rooms, with one tick in each. And as soon as an order leaves the first room, the next one enters.

![art:rooms](Five orders on their way. Each takes five ticks, and yet one is finished at every tick.)

It's how laundry works. While the first load is in the dryer, the second is already in the machine.

But orders aren't laundry. If the second needs the result of the first, that result isn't put away yet. So there are wires that carry it back directly from a later room. And after a jump, the orders that followed it have already come in through the door, and they are the wrong ones. They have to be thrown out before they do any harm. That's where nearly all the work went. The adder is one line.

In practice Wick needs 2.6 ticks for each order on average. The rest is waiting: for memory, for the right order after a jump, and for slow work such as dividing.

## Did it work?

A wrong chip can't be searched for mistakes with `println`. So it's tried out before it exists: a program calculates for every tick what each wire would do. That's called a *simulation*, and since nothing in Lantern comes from outside, the simulator is written for it as well.

Beside the chip runs the old Wick, the one from {page:instructions}. After *every single order*, the two are compared. Did both write the same number into the same pocket? Are they at the same place? Real programs were run like that, and thousands of random ones, with interrupts at the worst moments and a memory that answers sometimes at once and sometimes after twenty ticks.

And in the end came the real thing. A card with Hearth on it, the chip, a screen that exists only as a list of numbers. Switch on.

![chipdesk w=62](This picture went through the wires. Every dot was calculated, stored and sent to the screen by the simulated chip.)

It took 147 million ticks until the picture was complete. The simulation needs two to three minutes for that. A real chip with 40 million ticks a second would need less than four seconds.

::: story What went wrong
The first version was correct and too slow. The programs that lay out the chip also measure how long the slowest signal is on its way, and it was too long for 40 million ticks a second. The culprit: whether the first room may take in a new order depended on whether the *second* had a place, which depended on the third, which depended on whether the memory had an answer. One question had to run through the whole house and back within one tick.

The solution was a chair. Between the first room and the second there's now a place where exactly one order can wait. The first room doesn't have to ask any more. It just puts the order on the chair.
:::

## What it isn't

It's not a chip yet. Nobody has loaded it into a real one. The programs that would do that have accepted it, found a place for everything, and say that it is fast enough and fills not quite a quarter of a chip that can be bought on a board for hobbyists. The parts that speak to that board's memory, card and screen were written from the rules for those parts, but tried only against imitations. If a rule was misunderstood, the imitation misunderstands it in the same way.

There's an old saying among people who make hardware: it works in simulation. It is never meant as praise. But it's as far as one can get without a soldering iron, and `chip/README.md` says what one would have to buy to go further.

::: code In the real code
`chip/wick.v` is the processor, and its first lines describe the five rooms. `alu.v` adds, `float.v` handles numbers with a point, `cache.v` keeps quick copies of the memory, `system.v` is the computer around it. Start it with `node chip/boot.js --ms 5000 --shot desk.png`, and be a little patient.
:::

::: word In one sentence
A chip isn't told what to do; it's told what it is, and then everything in it happens at once.
:::
