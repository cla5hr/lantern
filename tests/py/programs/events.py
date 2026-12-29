# events, bank of tests, unittest-like runner, descriptors, decorators with arguments, coroutines by generators
import functools, time, inspect, traceback, sys, types, typing, warnings, heapq, collections, random, copy, pprint, operator, string, textwrap, itertools
def retry(times, exc=Exception):
    def deco(f):
        @functools.wraps(f)
        def g(*a, **k):
            for i in range(times):
                try: return f(*a, **k)
                except exc as e: g.fails += 1; last = e
            raise RuntimeError(f"{f.__name__} failed {times} times") from last
        g.fails = 0; return g
    return deco
n = 0
@retry(3, ValueError)
def shaky(x: int, y: "str" = "a") -> float:
    "sometimes fails"
    global n; n += 1
    if n % 3: raise ValueError(n)
    return x / n
print(shaky(9), shaky.fails, shaky.__doc__, inspect.signature(shaky), shaky.__annotations__, shaky.__wrapped__.__name__)
@retry(2)
def bad(): return [][1]
try: bad()
except RuntimeError as e: print(e, "|", repr(e.__cause__), "|", e.__suppress_context__); print("".join(traceback.format_exception_only(e)).strip())
class Typed:
    def __init__(self, t): self.t = t
    def __set_name__(self, o, n): self.n = "_" + n
    def __get__(self, o, t=None): return self if o is None else getattr(o, self.n, None)
    def __set__(self, o, v):
        if not isinstance(v, self.t): raise TypeError(f"{self.n[1:]} must be {self.t.__name__}, not {type(v).__name__}")
        setattr(o, self.n, v)
class Person:
    name = Typed(str); age = Typed(int)
    def __init__(self, name, age): self.name, self.age = name, age
p = Person("Eva", 5); p.age += 1; print(p.name, p.age, vars(p), type(Person.name).__name__)
try: p.age = "six"
except TypeError as e: print(e)
class Loop:
    def __init__(self): self.q = []; self.t = 0; self.c = itertools.count()
    def spawn(self, g, at=0): heapq.heappush(self.q, (self.t + at, next(self.c), g))
    def run(self):
        while self.q:
            self.t, _, g = heapq.heappop(self.q)
            try: d = g.send(None)
            except StopIteration as s: print(f"{self.t:>4} ends with {s.value}")
            else: self.spawn(g, d)
def worker(name, k, d):
    try:
        for i in range(k): print(name, i); yield d
        return name.upper()
    finally: print(name, "cleans up")
l = Loop(); l.spawn(worker("a", 3, 2)); l.spawn(worker("b", 2, 3), 1); l.run()
g = worker("c", 5, 1); next(g); g.close()
def inner(): x = yield 1; print("got", x); 
def outer():
    try: r = yield from inner(); print("inner gave", r)
    except KeyError as e: print("outer sees", e); yield "saved"
g = outer(); next(g); print(g.throw(KeyError("k"))); print(list(g))
class Bus:
    def __init__(self): self.h = collections.defaultdict(list)
    def on(self, ev):
        def d(f): self.h[ev].append(f); return f
        return d
    def emit(self, ev, *a, **k): return [f(*a, **k) for f in self.h[ev]]
bus = Bus()
@bus.on("add")
@bus.on("mul2")
def h1(a, b=1): return a + b
bus.on("add")(lambda a, b=1: a * b); print(bus.emit("add", 3, b=4), bus.emit("mul2", 1), bus.emit("none"))
data = {"name": "Lantern", "parts": [{"id": i, "tags": ["x" * i, "y"], "ok": bool(i % 2)} for i in range(4)], "deep": {"a": {"b": {"c": [1, 2, (3, 4), {5}]}}}, "none": None, "long": "word " * 20}
pprint.pprint(data, width=70); c = copy.deepcopy(data); c["deep"]["a"]["b"]["c"][0] = 99; print(data["deep"]["a"]["b"]["c"][0], copy.copy(data)["deep"] is data["deep"])
class V:
    def __init__(s, x): s.x = x
    def __repr__(s): return f"V({s.x})"
    def __add__(s, o): return V(s.x + (o.x if isinstance(o, V) else o))
    def __radd__(s, o): return V(o + s.x)
    def __iadd__(s, o): s.x += o; return s
    def __getattr__(s, n): raise AttributeError(f"V has no {n}")
    def __hash__(s): return hash(s.x)
    def __eq__(s, o): return s.x == getattr(o, "x", o)
    def __index__(s): return s.x
    def __round__(s, n=0): return "r" + str(n)
    def __divmod__(s, o): return "dm"
    def __reversed__(s): return "rev"
    def __missing__(s, k): return k
v = V(3); w = v; w += 1; print(v, v is w, 1 + v, v + 1, sum([V(1), V(2)]), {V(1): 1}.get(1), [10, 20, 30, 40, 50][v], round(v, 2), divmod(v, 1), reversed(v), range(10)[v], hex(v), hasattr(v, "q"), V(1) in [1, 2], "ab" * V(2))
print(typing.get_type_hints(shaky), typing.Optional[int], list[int], dict[str, list[int]], int | None, typing.Union[int, str])
def f(a, /, b, *, c): pass
for call in ("f(1)", "f(a=1, b=2, c=3)", "f(1, 2, 3)", "f(1, 2)", "f(1, 2, c=3, d=4)", "f(1, b=2, b=3)" ):
    try: eval(call); print("fine")
    except TypeError as e: print(e)
    except SyntaxError as e: print("syntax:", e.msg)
print(eval("[x ** 2 for x in range(3)]"), compile("a = 1", "x", "exec").co_name, callable(f), dir(type("T", (), {"zz": 1}))[-1], type("T", (V,), {"k": 5})(1).k, getattr(5, "nope", "dflt"), [*map(str.upper, "ab")], list(map(max, [1, 5], [3, 2])), any(x > 1 for x in (1, 2)), all([]), sorted("bca", reverse=True), list(enumerate("ab", 1)), "x".join("abc"), min("bca", key=ord), int.from_bytes(b"\x01\x00", "big"), (300).to_bytes(2, "little"), (5).bit_length(), 0.5.as_integer_ratio(), 3.0.is_integer(), "ß".upper(), "İ".lower() == "i̇", "ǅ".title(), "a\tb".expandtabs(4), "é".encode(), "abc".translate(str.maketrans("ab", "xy", "c")), "%s %r %5.1f" % ("a", "b", 2.25), "{0}{1}{0} {x[k]} {y.x}".format(1, 2, x={"k": 3}, y=V(7)), format(1234.5, ",.2f"), format("x", "*^5"), format(-5, "+d"), format(5, "08b"))
x = 5
def scope():
    try: print(x)
    except UnboundLocalError as e: print(e)
    x = 1
scope()
with warnings.catch_warnings(record=True) as ws: warnings.simplefilter("always"); warnings.warn("careful", UserWarning); print(len(ws), ws[0].message, ws[0].category.__name__)
print(textwrap.dedent("""
    one
      two
    """).strip(), textwrap.shorten("a long line of text here", 15), textwrap.wrap("aaa bbb ccc ddd", 7), textwrap.indent("a\nb", "> "))
