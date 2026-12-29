"""A bank, a shop and a few games: what somebody writes in the first months"""
import random, string, json, csv, io, re, sys, os, time
from datetime import date, datetime, timedelta
from collections import defaultdict, Counter, deque, namedtuple, OrderedDict, ChainMap
from dataclasses import dataclass, field
from enum import Enum, auto, IntEnum, Flag
from typing import List, Dict, Optional, Tuple, Any, Union
from functools import lru_cache, reduce, wraps, total_ordering, partial, cached_property, singledispatch
from itertools import permutations, combinations, product, groupby, count, cycle, islice, accumulate, zip_longest, chain
from abc import ABC, abstractmethod
from contextlib import contextmanager
import heapq, bisect, math, textwrap, copy, operator, statistics

class InsufficientFunds(Exception):
    def __init__(self, need, have):
        super().__init__(f"need {need:.2f}, have {have:.2f}")
        self.need, self.have = need, have

class Account:
    bank = "Lantern"
    _count = 0
    def __init__(self, owner: str, balance: float = 0.0) -> None:
        self.owner, self.__balance = owner, balance
        Account._count += 1
        self.history: List[Tuple[str, float]] = []
    @property
    def balance(self): return self.__balance
    @balance.setter
    def balance(self, v):
        if v < 0: raise ValueError("negative!")
        self.__balance = v
    def deposit(self, amount):
        if amount <= 0: raise ValueError("Deposit must be positive")
        self.__balance += amount; self.history.append(("in", amount)); return self
    def withdraw(self, amount):
        if amount > self.__balance: raise InsufficientFunds(amount, self.__balance)
        self.__balance -= amount; self.history.append(("out", amount)); return self
    def __str__(self): return f"{self.owner:<10}|{self.__balance:>12,.2f}|"
    def __repr__(self): return f"{type(self).__name__}({self.owner!r}, {self.__balance})"
    @classmethod
    def count(cls): return cls._count
class Savings(Account):
    def __init__(self, owner, balance=0, rate=0.02): super().__init__(owner, balance); self.rate = rate
    def add_interest(self): self.deposit(self.balance * self.rate)
a, b = Account("Ann", 100), Savings("Ben", 2500.5, rate=.035)
a.deposit(50).withdraw(30); b.add_interest()
for x in a, b: print(x)
for f in (lambda: a.withdraw(1000), lambda: a.deposit(-1), lambda: setattr(a, "balance", -5), lambda: a.__balance):
    try: f()
    except InsufficientFunds as e: print("poor:", e, e.need - e.have)
    except (ValueError, AttributeError) as e: print(type(e).__name__, "-", e)
print([a, b], Account.count(), isinstance(b, Account), a._Account__balance, Savings.__mro__)

class Suit(Enum):
    CLUBS = "♣"; HEARTS = "♥"
    @property
    def red(self): return self is Suit.HEARTS
class Rank(IntEnum):
    TWO = 2; ACE = auto()
class Perm(Flag): R = 4; W = 2; X = 1
print(Suit.HEARTS, Suit("♣"), Suit["HEARTS"].red, list(Suit), Rank.ACE + 1, Rank.TWO < Rank.ACE, Perm.R | Perm.X, Perm.R in (Perm.R | Perm.W), Suit.CLUBS.name, repr(Rank.TWO))
@dataclass(order=True)
class Item:
    price: float
    name: str = field(compare=False)
    tags: list = field(default_factory=list, compare=False)
    qty: int = 1
    def total(self): return self.price * self.qty
shop = [Item(2.5, "bread", ["food"]), Item(0.99, "milk", qty=4), Item(120, "lamp", ["home", "light"])]
print(sorted(shop)[0], max(shop).name, sum(i.total() for i in shop), shop[0] == Item(2.5, "x"))
print(f"{'name':^10}{'price':>8}{'n':>4}"); print("-" * 22)
for i in sorted(shop, key=lambda i: (-len(i.tags), i.name)): print(f"{i.name.title():^10}{i.price:8.2f}{i.qty:>4d}")
def life(cells, w, h):
    n = Counter((x + dx, y + dy) for x, y in cells for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy)
    return {c for c, k in n.items() if k == 3 or k == 2 and c in cells}
g = {(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)}
for _ in range(4): g = life(g, 8, 8)
print(sorted(g)); print("\n".join("".join("#" if (x, y) in g else "." for x in range(5)) for y in range(5)))
def caesar(s, k): return "".join(chr((ord(c) - (b := 65 if c.isupper() else 97) + k) % 26 + b) if c.isalpha() and c.isascii() else c for c in s)
print(caesar("Hello, World!", 3), caesar(caesar("Hello, World!", 3), -3), "hello".translate(str.maketrans("el", "ip")))
def roman(n):
    out = ""
    for v, s in zip((1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1), "M CM D CD C XC L XL X IX V IV I".split()):
        while n >= v: out += s; n -= v
    return out
print([roman(n) for n in (1, 4, 9, 14, 40, 90, 400, 1994, 2024)])
@lru_cache(maxsize=None)
def fib(n): return n if n < 2 else fib(n - 1) + fib(n - 2)
print(fib(100), fib.cache_info(), reduce(operator.mul, range(1, 21)), math.comb(50, 25), 2 ** 200 % 1000007)
def queens(n, row=0, cols=(), out=None):
    out = [] if out is None else out
    if row == n: out.append(cols); return out
    for c in range(n):
        if all(c != k and abs(c - k) != row - r for r, k in enumerate(cols)): queens(n, row + 1, cols + (c,), out)
    return out
print(len(queens(6)), queens(6)[0], ["".join(p) for p in permutations("abc")][:4], len(list(combinations(range(10), 3))), list(product([0, 1], repeat=2)))
class Node:
    __slots__ = ("key", "left", "right")
    def __init__(self, key): self.key, self.left, self.right = key, None, None
class Tree:
    def __init__(self, it=()):
        self.root = None; self.n = 0
        for k in it: self.add(k)
    def add(self, k):
        self.n += 1
        if not self.root: self.root = Node(k); return
        n = self.root
        while True:
            side = "left" if k < n.key else "right"
            if getattr(n, side) is None: setattr(n, side, Node(k)); return
            n = getattr(n, side)
    def __iter__(self):
        def walk(n):
            if n: yield from walk(n.left); yield n.key; yield from walk(n.right)
        return walk(self.root)
    def __len__(self): return self.n
    def __contains__(self, k):
        n = self.root
        while n and n.key != k: n = n.left if k < n.key else n.right
        return n is not None
t = Tree([5, 2, 8, 1, 9, 3]); print(list(t), len(t), 8 in t, 7 in t, sum(t), max(t), *t, sep="|")
maze = ["S.#.....", ".##.###.", "....#...", ".##...#E"]
def solve(m):
    s = next((x, y) for y, r in enumerate(m) for x, c in enumerate(r) if c == "S"); q = deque([(s, 0)]); seen = {s}
    while q:
        (x, y), d = q.popleft()
        if m[y][x] == "E": return d
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= ny < len(m) and 0 <= nx < len(m[0]) and m[ny][nx] != "#" and (nx, ny) not in seen: seen.add((nx, ny)); q.append(((nx, ny), d + 1))
print(solve(maze))
def dijkstra(g, s):
    d = {s: 0}; h = [(0, s)]
    while h:
        c, u = heapq.heappop(h)
        if c > d[u]: continue
        for v, w in g.get(u, {}).items():
            if c + w < d.get(v, math.inf): d[v] = c + w; heapq.heappush(h, (d[v], v))
    return d
print(dijkstra({"a": {"b": 7, "c": 3}, "c": {"b": 1, "d": 8}, "b": {"d": 2}}, "a"))
tokens = re.compile(r"\s*(?:(\d+\.?\d*)|(.))")
def calc(s):
    toks = [(float(n) if n else o) for n, o in tokens.findall(s)] + [None]; pos = 0
    def peek(): return toks[pos]
    def take():
        nonlocal pos; pos += 1; return toks[pos - 1]
    def atom():
        v = take()
        if v == "(": v = expr(); assert take() == ")", "expected )"; return v
        if v == "-": return -atom()
        if not isinstance(v, float): raise SyntaxError(f"unexpected {v!r}")
        return v
    def term():
        v = atom()
        while peek() in ("*", "/"): v = v * atom() if take() == "*" else v / atom()
        return v
    def expr():
        v = term()
        while peek() in ("+", "-"): v = v + term() if take() == "+" else v - term()
        return v
    r = expr()
    if peek() is not None: raise SyntaxError("left over")
    return r
for s in "1 + 2 * 3", "(1+2)*3 - 4/8", "-(2 + 3) * 2", "2 *", "(1", "1/0", "3 $ 4":
    try: print(s, "=", calc(s))
    except (SyntaxError, AssertionError, ZeroDivisionError) as e: print(s, "->", type(e).__name__, e)
def timed(f):
    @wraps(f)
    def w(*a, **k):
        w.calls += 1; return f(*a, **k)
    w.calls = 0; return w
@timed
def greet(name, *, loud=False):
    """says hello"""
    return f"Hello {name}{'!' if loud else ''}"
print(greet("you"), greet("you", loud=True), greet.calls, greet.__name__, greet.__doc__)
@contextmanager
def tag(name):
    print(f"<{name}>", end=""); 
    try: yield name.upper()
    except KeyError as e: print("[caught", e, end="]")
    finally: print(f"</{name}>")
with tag("b") as x, tag("i"): print(x, end="")
with tag("p"): {}["no"]
data = {"name": "Zoë", "list": [1, 2.5, None, True], "in": {"a": "q\"uote\n"}}
s = json.dumps(data, indent=2, ensure_ascii=False); print(s, json.loads(s) == data, json.dumps(data, sort_keys=True))
try: json.loads('{"a": 1,}')
except json.JSONDecodeError as e: print(e)
rows = list(csv.DictReader(io.StringIO("name,age\nAnn,30\n\"Lee, B\",25\n"))); print(rows, statistics.mean(int(r["age"]) for r in rows))
o = io.StringIO(); w = csv.writer(o); w.writerow(["a", 'b"c', 3, "x,y"]); print(repr(o.getvalue()))
text = "the quick brown fox jumps over the lazy dog the end"; print(Counter(text.split()).most_common(2), sorted({len(w) for w in text.split()}), {k: len(list(v)) for k, v in groupby(sorted(text.split(), key=len), key=len)})
print(textwrap.fill(text, 20)); print(date(2024, 2, 28) + timedelta(days=2), (date(2024, 12, 25) - date(2024, 1, 1)).days, datetime(2024, 5, 17, 9, 5).strftime("%d.%m.%Y %H:%M %A %B %j"))
def primes():
    d = {}
    for q in count(2):
        p = d.pop(q, None)
        if p is None: d[q * q] = q; yield q
        else:
            x = p + q
            while x in d: x += p
            d[x] = p
print(list(islice(primes(), 15)), list(accumulate(range(1, 8))), list(zip_longest("ab", [1, 2, 3], fillvalue="-")))
m = [[1, 2, 3], [4, 5, 6]]; print([list(r) for r in zip(*m)], [[sum(a * b for a, b in zip(r, c)) for c in zip(*[[1, 2], [3, 4], [5, 6]])] for r in m], sum(m, []))
def kind(x):
    match x:
        case int() | float() if x < 0: return "negative"
        case 0: return "zero"
        case [a]: return f"one {a}"
        case [a, *rest]: return f"{a} and {len(rest)}"
        case {"type": "circle", "r": r}: return f"circle {math.pi * r ** 2:.2f}"
        case Item(name=n, price=p): return f"{n} for {p}"
        case str() as s: return s[::-1]
        case _: return "?"
print([kind(x) for x in (-3, 0, [1], (1, 2, 3), {"type": "circle", "r": 2, "x": 1}, shop[0], "abc", None, 5)])
@singledispatch
def show(x): return "other"
@show.register
def _(x: int): return "int"
@show.register(list)
def _(x): return "list"
print(show(1), show([]), show("a"), show(True))
class Shape(ABC):
    @abstractmethod
    def area(self): ...
    def __lt__(self, o): return self.area() < o.area()
class Sq(Shape):
    def __init__(self, s): self.s = s
    def area(self): return self.s ** 2
try: Shape()
except TypeError as e: print(e)
print(min(Sq(3), Sq(2)).s); x = [3, 1, 2]; y = x; y.sort(); z = copy.deepcopy([x, x]); z[0].append(9); print(x is y, x, z, bisect.bisect(x, 2))
print("%-10s|%5.1f|%03d|%x|%s" % ("left", 3.14159, 7, 255, [1]), "{0}-{1}-{0}".format("a", "b"), "{:>{w}}".format("r", w=5), f"{1234567.891:,.1f} {0.256:.1%} {255:#b} {'x':*^7} {1e10:g} {12:e}")
try:
    try: int("x")
    except ValueError as e: raise RuntimeError("could not") from e
except RuntimeError as e: print(repr(e), repr(e.__cause__))
def outer():
    n = 0
    def inc():
        nonlocal n; n += 1; return n
    return inc
c = outer(); c(); print(c(), [f() for f in [lambda i=i: i * i for i in range(4)]], (lambda *a, **k: (a, k))(1, 2, z=3))
print(sorted("banana"), sorted(["b", "A", "c"], key=str.lower, reverse=True), list(reversed([1, 2])), list(map(int, "123")), list(filter(None, [0, 1, "", "a"])), any([]), all([]), "a-b-c".rsplit("-", 1), " x ".strip() + "|", "abc"[::-1], [1, 2, 3, 4][1:-1], [*range(3), *"ab"], {**{"a": 1}, "b": 2})
