@part 3:dawn Tallow, the language
> Nobody wants to write computers full of numbers. So we invent a language for people, and a program that turns it into orders.

@chapter levels Why nobody writes numbers any more
> You could write everything in Wick's orders. You would go mad in about an afternoon.

The function that adds up a list needed ten orders. The web browser in Lantern has more than half a million of them. By hand you'd have to choose a pocket for every number, count how far every jump goes, and start again whenever something is inserted in the middle.

So programmers did what people do with boring, exact work: they let a machine do it. You write

```tallow
for x in xs { total += x; }
```

and a program, the **compiler**, works out registers, jumps and addresses. The text you write is called source code. It's meant for people. What comes out is machine code, for the processor.

## Why a new language?

There are thousands of programming languages. Lantern could have borrowed one. But the wish was "from nothing", and there's a practical reason too: a compiler has to be made for a processor, and nobody had ever made one for Wick. If you have to write a compiler anyway, you may as well choose the language.

Mine is called **Tallow**. (Tallow is the fat that candles used to be made of. The wick needs something to burn.) These were the aims:

**Close to the machine.** An operating system must be able to say "put this number at that address". Comfortable languages forbid that.

**But with a net.** Languages close to the machine are famous for silent disasters: reading behind the end of a list, using a pointer that points nowhere. In Tallow each access to a list is checked, "nobody" is noticed when you use it, and everything starts out as zero instead of as rubbish.

**Small.** I had to write the compiler, twice. Every feature costs. Tallow has what 100,000 lines of real programs turned out to need, and little else.

If you know C, Rust or Go you'll recognise bits of each. If not, that's fine: the next chapter starts at the beginning.

::: word In one sentence
A programming language is a way to say what should happen, exact enough for a program, the compiler, to work out the tiny steps.
:::

@chapter tour Tallow in an hour
> All of the language that you need to read Lantern. Type the examples; it's the only way that works.

::: try Try it
Open the **Editor** in Lantern. Type an example, press Ctrl+S and call it `try.tlw`. **F5** runs it, and the output appears below. If you mistype something, a message says where. Click on it and the cursor goes there.
:::

## Hello

```tallow
import "lib/std.tlw";

fn main(args: []str) -> i32 {
    println("Hello!");
    return 0;
}
```

`import` brings in the basic library, where things like `println` live. `fn` begins a **function**, a piece of program with a name. The program starts in the function that is called `main`. `println` prints a line. At the end, `return 0` hands back the number 0, which by old custom means "all went well". Every statement ends with a semicolon, and curly braces hold together what belongs together.

## Names for numbers

```tallow
import "lib/std.tlw";

fn main(args: []str) -> i32 {
    let candles = 3;            // a name for a value, for good
    var burning = candles * 2;  // this one may change
    burning -= 1;               // short for: burning = burning - 1
    let price: f64 = 1.25;      // a number with a fraction
    println(burning, " candles cost ", burning * price);
    println(17 / 5, " rest ", 17 % 5);
    return 0;
}
```

This prints `5 candles cost 6.25` and `3 rest 2`. Behind `//` stands a comment. The compiler skips it; it's for people.

Every name has a **type**, which says what kind of thing it is. Usually the compiler sees it from the value. The important ones:

| Type | What it is |
|---|---|
| `i32` | a whole number, plus or minus, up to about two thousand million |
| `u8` | a byte, 0 to 255 |
| `f64` | a number with a fraction |
| `bool` | `true` or `false` |
| `str` | text |

Dividing two whole numbers gives a whole number: 17 / 5 is 3. The sign `%` gives what is left over.

Types aren't bureaucracy. If you hand a text to something that wants a number, the compiler tells you before the program ever runs. The best mistakes are the ones that can't happen.

## Decisions and repetition

```tallow
import "lib/std.tlw";

fn main(args: []str) -> i32 {
    for i in 1..=15 {
        if i % 15 == 0 { println("lamp and moth"); }
        else if i % 3 == 0 { println("lamp"); }
        else if i % 5 == 0 { println("moth"); }
        else { println(i); }
    }
    var n = 27; var steps = 0;
    while n != 1 {
        if n % 2 == 0 { n /= 2; } else { n = n * 3 + 1; }
        steps++;
    }
    println("27 needs ", steps, " steps");
    return 0;
}
```

`for i in 1..=15` repeats with i = 1, 2, 3 … 15. Without the `=`, as in `0..10`, the last number is left out. `while` repeats as long as something is true. One `=` puts a value into a variable; two, `==`, ask whether things are equal. Mixing them up is the most popular mistake in the world. Tallow doesn't let you.

## Your own functions

```tallow
import "lib/std.tlw";

fn square(x: i32) -> i32 { return x * x; }

fn greet(name: str, times: i32) {
    for i in 0..times { print("Hi ", name, "! "); }
    println();
}

fn main(args: []str) -> i32 {
    greet("Moth", 3);
    println(square(12));
    return 0;
}
```

In the parentheses stand the things a function gets, each with its type. Behind the arrow stands what comes back. `greet` gives nothing back, so there is no arrow. A good function does one thing and has a name that says which.

## Many things: lists

```tallow
import "lib/std.tlw";

fn main(args: []str) -> i32 {
    let days: [3]i32 = [12, 7, 30];      // exactly three numbers
    println(days[0], " and ", days[2]);  // counting starts at 0!

    var names: Vec<str>;                 // a list that can grow
    names.push("Dusty"); names.push("Grey"); names.push("Vesper");
    for i, n in names.items() { println(i, ": ", n); }
    println(names.len, " moths");
    return 0;
}
```

Counting starts at 0 because the number really means "how many steps from the beginning". `days[3]` would be the fourth thing in a list of three. The compiler refuses it, and where it can't know beforehand, `chk` stops the program: *index 3 out of bounds, length 3*.

Between the angle brackets of `Vec<str>` stands what the list holds. The same `Vec`, written once, works for numbers, texts and everything else. Such things are called **generic**.

## Your own kinds of things

```tallow
import "lib/std.tlw";

struct Moth { name: str, wings: i32, x: f64, y: f64 }

impl Moth {
    fn fly(self, dx: f64, dy: f64) { self.x += dx; self.y += dy; }
    fn show(self) { println(self.name, " is at ", self.x, ", ", self.y); }
}

fn main(args: []str) -> i32 {
    var m = Moth { name: "Dusty", wings: 4 };   // x and y start as 0
    m.fly(3, 4.5);
    m.show();
    return 0;
}
```

A **struct** ties several values together into one thing. In memory they simply lie side by side: first the name, then the wings, then x, then y. With `impl` you give a struct its own functions; inside them `self` is the one it's about. Windows, files, web pages and the pieces of the games in Lantern are all structs.

## Pointers and nobody

```tallow
import "lib/std.tlw";

struct Lamp { room: str, next: *Lamp }

fn main(args: []str) -> i32 {
    var first: *Lamp = null;
    for r in ["attic", "hall", "cellar"] {
        first = new Lamp { room: r, next: first };
    }
    var l = first;
    while l != null { println(l.room); l = l.next; }
    return 0;
}
```

`*Lamp` is "the address of a Lamp", the pointer from {page:memory}. `new` asks for a piece of memory, puts a lamp there, and gives back its address. `null` is nobody. Each lamp here knows the next one, so they form a chain, and the loop at the end walks along it. (It prints cellar, hall, attic. Do you see why?)

If you follow `null`, the program stops at once and says so, thanks to the hole at the beginning of memory.

What was made with `new` has to be given back with `free` when it's no longer needed. That's the price of being close to the machine. For the frequent case there is a helper: `defer free(p);` means "do this when we leave here, whatever happens".

## Choosing among many

```tallow
import "lib/std.tlw";

enum Mood { Quiet, Loud, Silly }

fn say(m: Mood, what: str) {
    match m {
        Mood.Quiet => println("(", what, ")"),
        Mood.Loud => println(what, "!!!"),
        else => println("~", what, "~"),
    }
}

fn main(args: []str) -> i32 {
    say(Mood.Loud, "good evening");
    say(Mood.Silly, "good evening");
    return 0;
}
```

An `enum` is a list of names for numbers: Quiet is 0, Loud is 1. `match` picks the line that fits. With many cases the compiler builds a table of jumps, so that a match with a hundred cases is as fast as one with three.

## That's it, nearly

What is left are details: `loop` for repeating for ever, `break` and `continue`, pieces of lists (`names.items()[1..3]`), text with `format`, and orders written directly in assembly with `asm fn` for the deepest cellar of the kernel. A summary on two pages is in the appendix, {page:app-tallow}, and a longer course is on the machine itself, at `almanac.example/tutorial.html` in Moth.

::: word In one sentence
Names, decisions, repetition, functions, lists and structs: with these six you can write everything, and Lantern was written with them.
:::

@chapter compiler How a sentence becomes orders
> The compiler reads your program the way you read a sentence: letters, words, grammar, meaning. Then it writes a translation.

Let's follow one line from beginning to end. It's the function `area` from a little test program:

```tallow
fn area(a: i32, b: i32, c: i32) -> i32 { return a + b * 2 + c; }
```

![art:pipeline](The way through the compiler. Each step gets what the one before has made, in a shape that is a little closer to the machine.)

## Step 1: words

The file is a long row of bytes. The **lexer** walks along it and cuts it into words, called tokens. Spaces and comments fall out. From `return a + b * 2 + c;` it makes nine tokens:

![art:tokens](What the lexer finds, with the kind of each token.)

It's simple work: a letter begins a name, a digit begins a number, `"` begins a text that goes on until the next `"`. If a sign appears that has no business here, the lexer complains, and it knows the line and the column.

## Step 2: grammar

Now comes the **parser**. It knows the grammar of the language and finds out what belongs to what. In "a + b * 2 + c", multiplication comes before addition, everyone learned that at school. The parser expresses it as a **tree**.

![art:tree w=80](The tree of `return a + b * 2 + c`. What hangs lower is done first.)

Read it from below: first b times 2, then a plus that, then plus c. The tree contains no parentheses any more and no rules about what comes first; its shape says it all. This works for the whole program. A function is a tree with statements as branches, an `if` has three of them: the condition, the yes and the no.

Trees are the most important shape in this whole book. Compilers make them, web pages are trees, folders are trees, windows with buttons are trees. If you remember only one picture from this chapter, let it be this one.

## Step 3: meaning

A sentence can have correct grammar and still be nonsense: *the staircase drinks a Tuesday*. So the compiler walks through the tree and asks at every node: What type is this? Do the types fit? Is there a variable with that name? Here lies most of the work, and here most of the error messages come from:

```plain
try.tlw:4:18: error: expected i32, found str
    let n: i32 = "seven";
                 ^
```

A good message names the place, says what was expected and what was there. I put a lot of care into them, because the person on the other side is usually tired.

@chapter codegen From the tree to machine code
> The compiler now knows what you mean. What follows is craft: turning it into few, fast orders.

## Step 4: orders with too many pockets

Going through the tree from bottom to top, the compiler writes down simple orders. It pretends that there are as many registers as it likes, and takes a fresh one for every result:

```plain
v1 = a              (first argument)
v2 = b
v3 = c
v4 = 2
v5 = v2 * v4
v6 = v1 + v5
v7 = v6 + v3
return v7
```

This form in the middle is called intermediate code. It's good for thinking, because each line does just one thing.

## Step 5: tidying up

Now the **optimiser** goes over it, several times, with a handful of simple rules:

- Multiplying by 2 is the same as shifting all bits one place to the left, and shifting is faster. So `v2 * 2` becomes "`v2` shifted by 1".
- What is known already is calculated now. For `60 * 60 * 24` the finished program holds just 86400.
- Whose result nobody uses is dropped.
- A jump to a jump goes straight to the end.
- Short functions are copied into the place where they are called. That saves the call, and then the other rules find new work, since now they can see both sides.

None of these rules is clever by itself. Applied again and again until nothing changes any more, they have a great effect.

## Step 6: dealing out pockets

Wick doesn't have endlessly many registers but thirty-two. For each of the `v` numbers, the compiler looks at where it is born and where it's used for the last time. Two numbers that never live at the same time can share a pocket. If there still aren't enough, some must wait on the stack in between, and the compiler picks those where that costs least. This problem, who gets which register when, is one of the oldest in computer science. The perfect solution takes too long to find. A good one is found by walking through the program once from front to back.

`area` is easy. Everything has room, and this is what comes out:

```plain
shli  t0, a1, 1       t0 = b shifted by one place, so b * 2
add   t0, a0, t0      t0 = a + t0
add   a0, t0, a2      the result = t0 + c
ret
```

Four orders. The three arguments came in `a0`, `a1`, `a2`, and the result goes back in `a0`, as agreed.

## Step 7: putting it together

The last step is the **linker**. It takes the pieces of all functions, starting with the first one that runs, follows every call, and lays out what can be reached one behind the other. Functions nobody calls stay out. Only now is it known at which address each function begins, so now the calls get their distances. What comes out is a program file. Its name ends in `.lx`, and it holds a short header, then the orders, then the constant data such as texts.

The program `Moth`, the browser, is the biggest. It is made from about 60,000 lines and becomes a file of three megabytes. The compiler needs a few seconds for it.

::: code In the real code
`toolchain/`: `parse.js` (words and grammar), `lower.js` and `lowerfn.js` (meaning, and orders with too many pockets), `backend.js` (tidying, pockets, linking), `asm.js` (letters to numbers). Together 2,500 lines of JavaScript.
:::

::: story What went wrong
For one evening, reading an element through a pointer forgot the index. `lamps[3]` was `lamps[0]`, and so was every other lamp. Programs with one lamp worked perfectly, and that's why it took an evening to find.

Another time the compiler believed that a variable called `constructor` was a type. It kept its list of type names in an ordinary JavaScript object, and every JavaScript object has something called `constructor`, whether you put it there or not.
:::

::: word In one sentence
A compiler cuts text into words, builds a tree from them, checks its meaning, and writes it down again as orders, tidying up as it goes.
:::

@chapter library The toolbox
> Before you build a house you make tools: something that hands out memory, something that joins texts, something that sorts and something that finds.

A language alone can't do much. The things everybody needs again and again go into a **library**. Tallow's core library is about 800 lines, and everything in Lantern stands on it, from the kernel to the games. Four tools are worth a closer look, because they show how programmers think.

## Handing out memory

A program asks: "I need 40 bytes." Later: "Here they are again." Somebody has to keep the accounts, and that somebody is the **heap**.

Asking the kernel for every 40 bytes would be slow, and the kernel only gives whole pages of 4,096 bytes anyway. So the heap fetches a large piece, a quarter of a megabyte, and cuts it up. It has 48 drawers for different sizes. If you want 40 bytes you get a piece from the drawer for 48, the next larger size. When you give it back, it goes into that drawer, and the next one who asks gets it at once.

![art:heap](Drawers of the heap. Every piece in a drawer has the same size, so handing out and taking back is one step each.)

A little is wasted, since you get 48 bytes for 40. In return both ways take only a handful of orders. Trading a bit of memory for a lot of speed is a deal you'll see everywhere in this book.

In front of every piece the heap notes in eight bytes which drawer it belongs to. If you give the same piece back twice, a classic mistake, the note doesn't fit any more, and the program is stopped before damage is done.

## A list that grows {#grow}

`Vec` is a list you can push things onto. But a stretch of memory can't simply get longer; somebody else may live behind it. So `Vec` takes more room than it needs. When that's full, it asks for a stretch *twice* as large, copies everything over, and gives the old one back.

Copying sounds wasteful. But because the size doubles, it happens more and more rarely. For a million elements, only about twenty moves are needed. On average each element is copied about once or twice. If it grew by ten places each time instead, there would be a hundred thousand moves. The difference between those two sentences is a large part of what is taught in computer science courses.

## Finding without searching {#hash}

`Map` finds things by name: which phone number belongs to "Vesper"? You could go through the list from the front. With a million entries that takes long.

The trick is called **hashing**. Mix the letters of the name into a number, in such a way that it looks random but always comes out the same for the same name. Say 7,431,902. Divide by the number of drawers and take the rest: drawer 14. Put the entry there. Whoever looks for "Vesper" later does the same sum, gets the same drawer, and opens only that one. It doesn't matter whether there are ten entries or ten million.

![art:hash w=92](Three names find their drawers. If a drawer is taken, the next free one is used.)

If two names get the same drawer, the second goes into the next free one, and when searching you look there too. As long as the chest isn't more than half to three quarters full, that costs almost nothing.

## Sorting

`sort` puts a list in order. Take a pile of cards, divide it in two halves, sort each half, and then merge them: always take the smaller of the two top cards. And how do you sort the halves? The same way! Divide them, sort, merge. Until there are so few cards that it's quicker to insert them one by one; here the limit is eight. This is called merge sort. For a million things it needs about twenty rounds, whereas comparing each with each would take a million.

A function that solves a problem by calling itself for smaller problems is called **recursive**. It's the right tool whenever something is built from smaller things of the same kind, trees above all.

## A number that's harder than it looks

What does it take to print 0.1? The number in memory isn't 0.1, because that can't be written with two fingers ({page:numbers}). It is 0.1000000000000000055511151231257827… What people want to see is the *shortest* number that leads back to exactly the same bits. To find it you need arithmetic with numbers of several hundred digits. In Lantern that's `lib/num.tlw`, and it was tested with random numbers in both directions, 20,000 printed and 6,000 read in each test run. A single wrong last digit in there, and somewhere a web page would be off.

::: word In one sentence
Libraries are tools made once and very carefully, so that everybody after that can think about their own problem.
:::

@chapter itself The compiler that compiles itself
> The compiler was written in JavaScript. But then the machine depends on something outside. Can it make its own programs?

The first compiler, the one I described, is a JavaScript program. It runs outside of Lantern, when Lantern is built. That's fine, but it leaves a small stain: the computer can't make programs by itself. You could use it but not extend it from within.

So in the second round I wrote the compiler again, this time *in Tallow*. It's 4,800 lines, and it runs on Lantern like any other program. Its name is `tlw`. When you press F5 in the editor, that's what works for you.

## Chicken and egg

A compiler for Tallow, written in Tallow. Who compiles it? The first time, the old one in JavaScript. It takes the Tallow text of the new compiler and makes a Wick program from it. That's now a working compiler on Lantern. And then this program can compile *its own source text*. Out comes the same compiler once more.

![art:bootstrap](How a language learns to stand on its own feet. The dashed box is needed only once.)

This is called bootstrapping, from the story of the man who pulls himself out of the swamp by his own bootstraps. All serious languages did it at some point.

## How do you know it's right?

Here two compilers for the same language are a gift, just like the two engines of the processor. The rule is hard: both have to make the same program from the same text, not a similar one but the same *byte for byte*. So the test compiles everything there is, all programs, all tools, the browser with its three megabytes, programs made up at random and several hundred wrong ones, with both compilers and compares. Even the error messages must be the same.

And the compiler compiles itself, twice: the JavaScript one makes compiler A. A makes compiler B from the same text. If A and B are the same bytes, 224,940 of them, then the circle is closed.

```plain
tlw itself: 16 passed, 0 failed (224940 bytes, 538 ms; again 276 ms)
```

::: story What went wrong
The strict comparison found faults in *both* compilers. The nastiest: two files each had a private kind of thing called `_Pair`, one of 8 bytes, one of 12. The shared sorting function was made only once, for one of the sizes, and the other list was sorted with the wrong step. In the browser, that would have garbled some Arabic and Hebrew text. When I tried it later with a small test program, the old compiler printed 725230360 instead of 3120.
:::

::: try Try it
In the terminal: `tlw new party`, then `open party.tlw`, and press F5. You've just used a compiler written in Tallow, compiled by itself, on a processor that doesn't exist, to make a program with a window.
:::

::: word In one sentence
When a compiler can compile its own source text, the machine no longer needs anybody outside to make new programs.
:::
