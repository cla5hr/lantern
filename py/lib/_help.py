"""What help() tells"""
import inspect as _i
_SHORT = """abs the number without its sign
all True if everything in it counts as true
any True if something in it counts as true
ascii like repr(), with \\x, \\u and \\U for everything that isn't ASCII
bin a whole number in binary: bin(5) is '0b101'
bool True or False: whether something counts as true. Empty things, 0 and None don't
bytes numbers from 0 to 255 in a row, unchangeable
bytearray numbers from 0 to 255 in a row, changeable
callable can it be called, like a function?
chr the character with this number: chr(65) is 'A'
classmethod a method that belongs to the class and gets it as its first argument
delattr delattr(x, 'y') does the same as: del x.y
dict a dictionary: finds values by their keys, {'one': 1, 'two': 2}
dir the names that something has, or that are known here
divmod quotient and remainder in one go: divmod(17, 5) is (3, 2)
enumerate numbers what comes: for i, x in enumerate(things):
eval calculates an expression given as text
exec runs a program given as text
exit ends the program, or this prompt
filter only what the function says True to
float a number with a point; float('1.5') reads it from text
format a value as text in a certain form: format(3.14159, '.2f') is '3.14'
frozenset a set that can't be changed
getattr getattr(x, 'y') is x.y; with a third argument for the case that there is none
globals the dictionary with the names of this module
hasattr is there an x.y?
hash a number for something that can be the key of a dictionary
help this
hex a whole number in hexadecimal: hex(255) is '0xff'
id a number that nothing else has at the same time
input shows a text, waits for a line and returns it as text. For a number: int(input('How many? '))
int a whole number, as large as you like; int('12') reads it from text, int('ff', 16) in another base
isinstance is it a thing of this class?
issubclass does the class come from the other one?
iter the iterator that a for loop uses
len how many things are in it: len('abc') is 3
list a row of things that can be changed: [1, 2, 3]
locals the names inside the running function
map calls the function for everything that comes: list(map(str, [1, 2])) is ['1', '2']
max the largest one; key=function says what is compared
min the smallest one; key=function says what is compared
next what an iterator gives next
object the class that all others come from
oct a whole number in octal
open opens a file: with open('note.txt') as f: text = f.read(). Mode 'w' writes, 'a' appends, 'b' is for bytes
ord the number of a character: ord('A') is 65
pow pow(2, 10) is 2 ** 10; with a third argument the remainder of it
print shows things, with a space between them (sep) and a new line behind them (end)
property a method that is read like a value
quit ends the program, or this prompt
range whole numbers one after the other: range(5) are 0 to 4, range(2, 10, 3) are 2, 5, 8
repr a text that shows exactly what something is
reversed the same from the end to the beginning
round to the nearest whole number, or to so many places: round(2.567, 2) is 2.57
set a set: everything in it only once, in no particular order: {1, 2, 3}
setattr setattr(x, 'y', v) does the same as: x.y = v
slice what x[1:5:2] hands on
sorted a new list in order; reverse=True from large to small, key=function says what is compared
staticmethod a function that only lives in a class
str text; str(x) makes text of anything
sum adds up numbers
super the same object, seen as its parent class: super().__init__()
tuple a row of things that can't be changed: (1, 2, 3)
type the class of something
vars the attributes of something as a dictionary
zip goes through several rows at once: for a, b in zip(names, ages):
str.capitalize the first letter large, the others small
str.casefold small letters, for comparing
str.center in the middle of so many places
str.count how often a text occurs in it
str.encode the bytes for it, UTF-8
str.endswith does it end like this?
str.find where a text begins in it, -1 if it isn't there
str.format fills in the places in { }
str.index like find, but an error if it isn't there
str.isalpha are they all letters?
str.isdigit are they all digits?
str.islower no large letters?
str.isspace only spaces?
str.isupper no small letters?
str.join puts the texts of a list together with this one between them: ', '.join(['a', 'b']) is 'a, b'
str.ljust fills up on the right to so many places
str.lower in small letters
str.lstrip without spaces at the beginning
str.partition what stands before a text, the text, what stands behind it
str.removeprefix without this beginning
str.removesuffix without this end
str.replace puts a text in the place of another one
str.rfind where a text begins in it, searched from the end
str.rjust fills up on the left to so many places
str.rstrip without spaces at the end
str.split cuts it into a list, at spaces or at the text given
str.splitlines a list of its lines
str.startswith does it begin like this?
str.strip without spaces at both ends
str.swapcase large letters small and small ones large
str.title Every Word With A Large Letter
str.upper in LARGE letters
str.zfill zeros on the left up to so many places
list.append adds one thing at the end
list.clear takes everything out
list.copy another list with the same things
list.count how often something is in it
list.extend adds everything from another row at the end
list.index the place of something; an error if it isn't there
list.insert puts something in at a place
list.pop takes the last one out, or the one at a place, and returns it
list.remove takes out the first one that is equal
list.reverse turns the order around
list.sort puts it in order; key and reverse as for sorted()
dict.clear takes everything out
dict.copy another dictionary with the same things
dict.get the value for a key, or something else (None) if it isn't there
dict.items pairs of key and value
dict.keys the keys
dict.pop takes a key out and returns its value
dict.popitem takes the last pair out
dict.setdefault the value for a key; if it isn't there, it is put in
dict.update takes over the pairs of another dictionary
dict.values the values
set.add puts something in
set.difference what is only in this one
set.discard takes something out if it is there
set.intersection what is in both
set.issubset is everything of it in the other one?
set.remove takes something out
set.union what is in one of them
set.update puts everything from another one in
"""
_WORDS = r"""and True if both sides count as true|if age > 5 and age < 10:
assert stops the program if something isn't as it has to be|assert n > 0, "n is too small"
break leaves the loop|while True:\n    if input() == "stop":\n        break
class describes a kind of thing: what it knows and what it can do|class Dog:\n    def __init__(self, name):\n        self.name = name\n    def bark(self):\n        print(self.name, "says woof")\n\nDog("Rex").bark()
continue goes on with the next turn of the loop|for n in range(10):\n    if n % 2:\n        continue\n    print(n)
def makes a function: a piece of program with a name|def greet(name, times=1):\n    for i in range(times):\n        print("Hello", name)\n\ngreet("Ann", 3)
del removes a name, or something from a list or dictionary|del scores["Ann"]
elif another question if the first answer was no|if n < 0:\n    print("small")\nelif n == 0:\n    print("nothing")\nelse:\n    print("large")
else what happens otherwise|if rain:\n    print("umbrella")\nelse:\n    print("sunglasses")
except what happens if something goes wrong|try:\n    n = int(input("A number: "))\nexcept ValueError:\n    print("That was no number")
finally happens in any case, with an error or without|try:\n    work()\nfinally:\n    print("done")
for goes through things one after the other|for name in ["Ann", "Ben"]:\n    print("Hello", name)\n\nfor i in range(5):\n    print(i)
from takes something out of a module|from random import randint\nprint(randint(1, 6))
global a name of the module that a function wants to change|def count():\n    global n\n    n = n + 1
if asks a question|if age >= 18:\n    print("grown up")
import brings in a module|import math\nprint(math.sqrt(2))
in is something in there?|if "a" in "banana":
is the very same thing? For None and the like; use == to compare values|if answer is None:
lambda a small function without a name|names.sort(key=lambda name: len(name))
match compares with several patterns|match command.split():\n    case ["go", where]:\n        print("You go", where)\n    case ["quit"]:\n        print("Bye")\n    case _:\n        print("What?")
nonlocal a name of the function around that this one wants to change|nonlocal n
not turns true and false around|if not found:
or True if one of the sides counts as true|if day == "Sat" or day == "Sun":
pass does nothing; it stands where something has to stand|def later():\n    pass
raise reports an error|raise ValueError("the number has to be positive")
return ends a function and gives a value back|def double(x):\n    return 2 * x
try something may go wrong here; see except|try:\n    f = open("note.txt")\nexcept FileNotFoundError:\n    print("There is no such file")
while repeats as long as something is true|n = 10\nwhile n > 0:\n    print(n)\n    n = n - 1
with closes what was opened, whatever happens|with open("note.txt", "w") as f:\n    f.write("Hello")
yield gives a value and waits until somebody wants the next one|def squares(n):\n    for i in range(n):\n        yield i * i\n\nprint(list(squares(5)))
"""
def _table(text):
    return {l.partition(" ")[0]: l.partition(" ")[2] for l in text.split("\n") if l}
def _name(x):
    return getattr(x, "__name__", None) or type(x).__name__
def _sig(f):
    try:
        return str(_i.signature(f))
    except (ValueError, TypeError, AttributeError):
        return "(...)"
def _about(x, owner=None):
    """a line or more about a function or a class"""
    doc = _i.getdoc(x)
    if not doc and (isinstance(x, (type, _i.types_builtin, type(str.upper)))):
        name = _name(x)
        doc = _short.get((owner + "." if owner else "") + name)
    return doc or ""
def _in(text, by=4):
    return "\n".join(" " * by + l if l else "" for l in text.split("\n"))
def _class(c, out):
    bases = ", ".join(b.__name__ for b in c.__bases__ if b is not object)
    out.append("class " + c.__name__ + ("(" + bases + ")" if bases else "") + (_sig(c) if "__init__" in c.__dict__ and _i.isfunction(c.__init__) else ""))
    if _about(c):
        out.append(_in(_about(c)) + "\n")
    rest = []
    for name in sorted(c.__dict__):
        v = c.__dict__[name]
        f = v.__func__ if isinstance(v, (staticmethod, classmethod)) else v
        if name[:1] == "_" and not (name == "__init__" and _i.isfunction(f)):
            continue
        if callable(f) and not isinstance(f, type):
            text = _about(f, c.__name__)
            out.append("    " + name + _sig(f) + ("\n" + _in(text, 8) if text else ""))
        else:
            rest.append("    " + name + (("\n" + _in(_i.getdoc(v), 8)) if isinstance(v, property) and _i.getdoc(v) else "" if isinstance(v, property) or c.__module__ == "builtins" else " = " + repr(v)))
    out += rest
def _module(m, out):
    out.append("module " + m.__name__ + ("\n" + _in(_i.getdoc(m)) if _i.getdoc(m) else "") + "\n")
    names = [n for n in getattr(m, "__all__", None) or dir(m) if n[:1] != "_"]
    kinds = [], [], []
    for n in names:
        v = getattr(m, n, None)
        if _i.ismodule(v):
            continue
        doc = (_i.getdoc(v) or "").split("\n")[0] if callable(v) else ""
        kinds[0 if isinstance(v, type) else 1 if callable(v) else 2].append("    " + n + (_sig(v) if callable(v) and not isinstance(v, type) else "" if callable(v) else " = " + repr(v)[:60]) + (" - " + doc if doc else ""))
    for title, lines in zip(("Classes", "Functions", "Values"), kinds):
        if lines:
            out.append(title + "\n" + "\n".join(lines) + "\n")
_short = {}
def help(*what):
    """tells about a function, a class, a module, or a word of the language"""
    if not _short:
        _short.update(_table(_SHORT))
    if not what:
        print("""Type help(something) to read about it, for example
    help(print)       a function
    help(str)         a type, with all its methods
    help("for")       a word of the language; help("words") lists them
    help("random")    a module; help("modules") lists them
    dir(something)    only the names
More: /sys/share/python/examples has programs to read, change and run.""")
        return
    x = what[0]
    out = []
    if isinstance(x, str):
        words = {k: v for k, v in _table(_WORDS).items()}
        if x in words:
            short, _, example = words[x].partition("|")
            print(x + ": " + short + "\n\n" + _in(example.replace("\\n", "\n")) + "\n")
            return
        if x in ("words", "keywords"):
            import keyword
            print(" ".join(keyword.kwlist) + "\nhelp(\"for\") tells more about one of them")
            return
        if x == "modules":
            import sys
            print("\n".join(__import__("textwrap").wrap(" ".join(sys._names()), 76)) + "\nhelp(\"random\") tells more about one of them")
            return
        import builtins
        if hasattr(builtins, x.partition(".")[0]):
            x, *rest = [getattr(builtins, x.partition(".")[0])] + x.split(".")[1:]
            for n in rest:
                x = getattr(x, n, None)
        else:
            try:
                x = __import__(x)
            except ImportError:
                print(f"There is nothing here about {x!r}. help() says what can be asked.")
                return
    if _i.ismodule(x):
        _module(x, out)
    elif isinstance(x, type):
        _class(x, out)
    elif callable(x) and hasattr(x, "__name__"):
        owner = None
        if not _i.isfunction(x):
            me = getattr(x, "__self__", None)
            owner = getattr(getattr(x, "__objclass__", None), "__name__", None) or (None if me is None or _i.ismodule(me) else (me if isinstance(me, type) else type(me)).__name__)
        text = _about(x, owner)
        out.append(x.__name__ + _sig(x) + ("\n" + _in(text) if text else ""))
    else:
        out.append(repr(x)[:200] + " is " + ("an " if type(x).__name__[0] in "aeiouAEIOU" else "a ") + type(x).__name__ + "\n")
        _class(type(x), out)
    print("\n".join(out).rstrip("\n") + "\n")
