import sys, contextlib, functools, itertools, collections, dataclasses, typing, operator, string, heapq, datetime, time, io, copy, types, random, statistics, enum, math
from typing import NamedTuple, TypedDict, Optional, Protocol, runtime_checkable, Generic, TypeVar, Callable, Iterator, overload, cast, Final, Literal, ClassVar
class D(dict):
    def __missing__(self, k): self[k] = v = k * 2; return v
    def __getattr__(self, n):
        try: return self[n] if n in self else (_ for _ in ()).throw(AttributeError(n))
        except AttributeError: raise
d = D(a=1); print(d["zz"], d.a, d, hasattr(d, "nope"), d.get("q"), "q" in d, "%(a)d %(zz)s" % d, "{a}{b}".format_map(D()))
class P(NamedTuple):
    x: int
    y: int = 0
    def dist(self): return (self.x ** 2 + self.y ** 2) ** .5
p = P(3, 4); print(p, p.dist(), p._replace(x=6), p._asdict(), P._fields, P._field_defaults, tuple(p), p == (3, 4), p[0], *p); a, b = p; print(a, b, P(1) < P(2))
class T(TypedDict, total=False):
    name: str
    n: int
t: T = {"name": "a"}; print(t, T.__annotations__, T(name="b"))
@dataclasses.dataclass(frozen=True)
class F:
    a: int
    b: tuple = ()
    c: ClassVar[int] = 5
    d: int = dataclasses.field(init=False, repr=False, default=9)
    def __post_init__(self):
        if self.a < 0: raise ValueError("a < 0")
f = F(1, (2,)); print(f, hash(f) == hash(F(1, (2,))), dataclasses.asdict(f), dataclasses.replace(f, a=7), [x.name for x in dataclasses.fields(F)], dataclasses.astuple(f), {f: 1}[F(1, (2,))])
for g in (lambda: setattr(f, "a", 2), lambda: F(-1), lambda: F(), lambda: P(1, 2, 3), lambda: F(1, 2, 3), lambda: dataclasses.replace(f, d=1)):
    try: print(g())
    except Exception as e: print(type(e).__name__, e)
@dataclasses.dataclass
class G(F.__mro__[1]):
    l: list = dataclasses.field(default_factory=list); n: "int" = 0; _: dataclasses.KW_ONLY = None; k: int = 3
print(G(), G([1], 2, k=5), G() == G(), G() is G())
def compare(a, b): return (a > b) - (a < b)
class W:
    def __init__(self): self.log = []
    def add(self, k, v): self.log.append((k, v)); return self
    one = functools.partialmethod(add, "one")
    @functools.cached_property
    def big(self): self.log.append("computed"); return 42
w = W(); w.one(5).add("two", 6); print(w.log, w.big, w.big, w.log, sorted("bca", key=functools.cmp_to_key(compare)), functools.partial(int, base=2)("101"), functools.reduce(lambda a, b: a + b, [[1], [2]], []))
it = itertools; print(list(it.pairwise("abcd")), list(it.starmap(pow, [(2, 3), (3, 2)])), list(it.takewhile(lambda x: x < 3, [1, 2, 3, 1])), list(it.dropwhile(lambda x: x < 3, [1, 2, 3, 1])), list(it.filterfalse(None, [0, 1, ""])), list(it.compress("abcd", [1, 0, 1, 0])), list(it.batched("abcdefg", 3)), list(it.chain.from_iterable(["ab", "c"])), [list(x) for x in it.tee(range(3))], list(it.combinations_with_replacement("ab", 2)), list(it.islice(it.count(5, 5), 2, 5)), list(it.repeat("x", 3)), list(it.accumulate([3, 1, 4], max, initial=2)), [(k, len(list(g))) for k, g in it.groupby("aaabbc")])
c = collections.Counter("mississippi"); print(c, c.most_common(1), c["z"], c + collections.Counter("ms"), c - collections.Counter("iii"), c & collections.Counter("msss"), c | collections.Counter("zz"), sorted(c.elements())[:4], c.total()); c.subtract("mm"); print(c, +c); c.update({"m": 5}); print(c["m"])
q = collections.deque([1, 2, 3], maxlen=4); q.rotate(1); q.appendleft(0); q.append(9); print(q, q[0], q.popleft(), 2 in q, q.count(2), q.index(2), list(reversed(q))); q.extendleft([7, 8]); print(q); dd = collections.defaultdict(lambda: [0]); dd["a"].append(1); dd["b"]; print(dd["a"], dict(dd), len(dd)); cm = collections.ChainMap({"a": 1}, {"a": 2, "b": 3}); print(cm["a"], cm["b"], sorted(cm), cm.new_child({"b": 0})["b"], cm.maps)
h = [5, 1, 4]; heapq.heapify(h); heapq.heappush(h, 0); print(heapq.heappop(h), h, heapq.nlargest(2, [3, 9, 5]), heapq.nsmallest(2, "hello"), list(heapq.merge([1, 4], [2, 3])), heapq.heappushpop(h, 2), heapq.heapreplace(h, 8), h)
print(string.Template("$who likes $$ and ${what}s").substitute(who="Tim", what="egg"), string.Template("$a $b").safe_substitute(a=1), string.ascii_letters[:3], string.digits, string.punctuation, string.capwords("hello big  world"))
with contextlib.suppress(KeyError, IndexError): [][1]
o = io.StringIO()
with contextlib.redirect_stdout(o): print("hidden"); print(1, 2, sep="-", end="!")
print(repr(o.getvalue())); print("to err", file=sys.stderr); n = 10; s = "x"; print(f"{n=} {n = :>5} {s!r:>5} {s=!s} {n:{'>'}{6}} {'nested ' + f'{n + 1}'} {{}} {n if n > 5 else 0:03} {(lambda x: x * 2)(4)} {n:_} {1234567:_} {1234567:,} {-5:+} {5: } {0.00001234:.3} {1e100:.2f}"[:150])
it2 = iter([3, 2, 1, 0, 9]); print(list(iter(lambda: next(it2), 0)), list(enumerate("ab", 1)), dict(zip("ab", (1, 2))), [y := 5, y ** 2], [last := x for x in range(3)], last, [z for x in range(3) if (z := x * 2) > 1])
try: list(zip([1], [1, 2], strict=True))
except ValueError as e: print(e)
for i in range(5):
    if i == 9: break
else: print("no break")
try: pass
except Exception: pass
else: print("else")
finally: print("finally")
x = 5; print(1 < x < 10 <= 10 != 3, not x, x and "t", x or 1, None or "d", x if not x else -x, (x := x + 1), x // 2 % 2 * -1 ** 2, 2 ** 3 ** 2, -2 ** 2, 7 // -2 * 2 + 7 % -2)
a = [1, 2, 3, 4, 5, 6]; print(a[::-2], a[-3:], a[:-3], a[10:], a[2:2]); a[::2] = [0, 0, 0]; print(a); del a[::3]; print(a); a[1:1] = [7, 7]; print(a, a.index(7, 2), a.count(7)); a.sort(key=lambda v: -v); a.insert(-1, "e"); print(a, a.pop(), a.pop(0), a.copy() is a); s = [1, 2] * 2; s += (3,); s.extend("ab"); s.reverse(); print(s); m = [[0] * 2] * 2; m[0][0] = 1; print(m)
s, t = {1, 2, 3}, {3, 4}; print(s | t, s & t, s - t, s ^ t, s >= {1}, s.isdisjoint(t), s.issubset({1, 2, 3, 4}), frozenset(s) == s, {1} < s); s.add(9); s.discard(100); s.update([10], (11,)); s.intersection_update({1, 9, 10}); print(sorted(s), len(s)); s.clear(); print(s)
d = {"b": 1, "a": 2}; d["c"] = 3; print(d, list(d), d.items(), sorted(d.items(), key=operator.itemgetter(1), reverse=True), max(d, key=d.get), {v: k for k, v in d.items()}, d | {"a": 0}, d.setdefault("z", []), d.popitem(), list(reversed(d))); d |= {"q": 1}; del d["b"]; print(d, d.pop("nope", "def"), dict.fromkeys("ab", 0), {**d, "x": 1}, d == dict(q=1, c=3, a=2)); d.update(a=5); print(d)
try:
    for k in d: d[k + "x"] = 1
except RuntimeError as e: print(e)
now = datetime.datetime(2024, 3, 9, 14, 30); print(now.isoformat(), now.date(), now + datetime.timedelta(hours=10, minutes=45), now.strftime("%a %d %b %Y, %I:%M %p"), now.replace(year=2023), datetime.datetime.strptime("05/11/2023 08:07", "%d/%m/%Y %H:%M"), (now - datetime.datetime(2024, 1, 1)).total_seconds(), now.weekday(), now.timetuple()[:6], datetime.date.fromisoformat("2024-12-31").isocalendar(), datetime.timedelta(seconds=100000), str(datetime.time(5, 6)), time.strftime("%Y-%m-%d", time.gmtime(0)))
@runtime_checkable
class Quacks(Protocol):
    def quack(self) -> str: ...
class Duck:
    def quack(self): return "Quack"
print(isinstance(Duck(), Quacks), isinstance(5, Quacks)); V = TypeVar("V")
class Stack(Generic[V]):
    def __init__(self) -> None: self._items: list[V] = []
    def push(self, x: V) -> "Stack[V]": self._items.append(x); return self
    def pop(self) -> V: return self._items.pop()
    def __len__(self): return len(self._items)
    def __contains__(self, x): return x in self._items
st = Stack[int]().push(1).push(2); print(st.pop(), len(st), 1 in st, bool(st), Stack[int], Optional[int], dict[str, list[int]], int | None, Callable[[int], str], Literal["a"])
ns = types.SimpleNamespace(a=1, b="x"); ns.c = [1]; print(ns, ns == types.SimpleNamespace(a=1, b="x", c=[1])); exec("def dyn(x): return x + k", env := {"k": 5}); print(env["dyn"](1), eval("a * 2", {"a": 21}), eval("[x for x in range(3)]"))
random.seed(42); print(random.random(), random.randint(1, 100), random.choice("abc"), random.sample(range(100), 3), random.uniform(1, 2), random.choices([1, 2, 3], weights=[1, 0, 5], k=5), random.shuffle(l := [1, 2, 3, 4]), l, random.gauss(0, 1), random.randrange(0, 10, 3), random.getrandbits(10)); print(statistics.median([3, 1, 2]), statistics.stdev([1, 2, 3, 4]), statistics.mode("aab"), statistics.pvariance([1, 2]))
class Color(enum.Enum):
    RED = 1; GREEN = 2; ALIAS = 1
    def __str__(self): return self.name.lower()
    @classmethod
    def first(cls): return next(iter(cls))
print(Color.RED, repr(Color.GREEN), Color.ALIAS is Color.RED, Color(2), len(Color), Color.first(), Color.__members__, Color["RED"].value, {Color.RED: 1}, f"{Color.RED}", Color.RED == 1, isinstance(Color.RED, Color))
for g in (lambda: Color(9), lambda: Color["X"], lambda: setattr(Color, "RED", 5), lambda: Color.RED < Color.GREEN):
    try: print(g())
    except Exception as e: print(type(e).__name__, e)
class Res:
    def __init__(self, n): self.n = n
    def __enter__(self): print("open", self.n); return self
    def __exit__(self, *e): print("close", self.n, e[0] and e[0].__name__)
with Res(1) as a, Res(2) as b:
    print(a.n + b.n)
    with contextlib.suppress(ZeroDivisionError): 1 / 0
def gen():
    try:
        for i in it.count():
            got = yield i
            if got: print("got", got)
    except GeneratorExit: print("closing"); raise
g = gen(); print(next(g), g.send("hi"), next(g)); g.close(); print(list(g))
def tree(n, depth=0):
    yield "  " * depth + n[0]
    for k in n[1:]: yield from tree(k, depth + 1)
print("\n".join(tree(["root", ["a", ["a1"], ["a2"]], ["b"]]))); print(sum(x * x for x in range(10) if x % 2), max((len(w), w) for w in "the longest word".split()), [[r * c for c in range(1, 4)] for r in range(1, 4)], {x: {y for y in range(x)} for x in range(3)}, *(i for i in range(3)))
class Meta(type):
    def __call__(cls, *a):
        if not hasattr(cls, "_one"): cls._one = super().__call__(*a)
        return cls._one
class Single(metaclass=Meta):
    def __init__(self, v): self.v = v
print(Single(1) is Single(2), Single(3).v); print(copy.copy(ns) == ns, copy.deepcopy({"a": [1, {2}]}), operator.attrgetter("a.b")(types.SimpleNamespace(a=ns)) if 0 else operator.methodcaller("upper")("x"), callable(len), id(ns) == id(ns), type(3).__name__, type(type).__name__, __name__, [*map(type, (1, 1., "", None, [], ()))])
def outer():
    def show(): return sorted(k for k in locals()), x2
    x2 = 5; return show()
print(outer(), sorted(["b1", "a10", "a2"], key=lambda s: (s[0], int(s[1:]))), sorted([(2, "b"), (1, "z"), (2, "a")], key=lambda t: t[0]), "Z" < "a", [1, 2] < [1, 3], (1,) < (1, 0), "10" < "9", sorted([True, 0, 2.5, -1]))
print(b"abc"[0], b"abc"[1:], bytes([65, 66]), "añ".encode("utf-8"), b"\xc3\xb1".decode(), bytearray(b"ab") + b"c", b"a,b".split(b","), "€".encode("utf-16-le"), b"%d-%s" % (5, b"x"), bytes.fromhex("ff00"), b"ab".hex("-"), int("ff", 16), "%08.3f|%-6s|%+d|%e|%x|%o|%c|%%|%r" % (3.14159, "ab", 5, 12345.678, 255, 8, "z", "q"))
print(round(2.675, 2), round(1234.5678, -2), round(5), 1 / 3, 1e22, 1e21, 123456789012345678, 1.5e-7, 100000000000000000.0, float("nan") != float("nan"), float("-inf"), 0.1 * 3, 1.1 + 2.2, 5e-324, 1.7976931348623157e308, 3.0, -0.0, 2.50, math.pi, 10 ** 20, 7 / 2, 7 // 2.0, 1e3, 12.0 % 5, divmod(-7, 2), pow(2, -1), pow(3, 4, 5), abs(-3.5), min(3, 1, 2), sum([0.1] * 10), math.fsum([0.1] * 10), int(-3.9), math.ceil(3.1), math.trunc(-3.7), math.log(8, 2), math.log10(1000), math.degrees(math.pi), math.sin(1), math.hypot(3, 4), math.inf, math.isnan(math.nan), math.perm(5, 2), math.prod([1, 2, 3]), math.lcm(4, 6), math.isqrt(17), math.copysign(1, -0.0), math.modf(2.5), math.frexp(8), math.dist((0, 0), (3, 4)), math.cbrt(27), math.exp(1), math.tau)
if __name__ == "__main__": print("main", __doc__)
