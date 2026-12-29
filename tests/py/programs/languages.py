"""Numbers, containers and languages of one's own: the second year"""
import sys, os, re, math, time, random, string, json, copy, operator, types, inspect, functools, itertools, collections, collections.abc, contextlib, enum, io, pathlib, shutil, traceback, warnings, fractions, heapq, bisect, textwrap, calendar, typing, dataclasses, pprint, glob, fnmatch
class Vector:
    __slots__ = ("x", "y")
    def __init__(self, x=0, y=0): self.x, self.y = x, y
    def __repr__(self): return f"Vector({self.x!r}, {self.y!r})"
    def __add__(self, o): return Vector(self.x + o.x, self.y + o.y) if isinstance(o, Vector) else NotImplemented
    def __sub__(self, o): return self + -o
    def __neg__(self): return Vector(-self.x, -self.y)
    def __mul__(self, k): return self.x * k.x + self.y * k.y if isinstance(k, Vector) else Vector(self.x * k, self.y * k)
    __rmul__ = __mul__
    def __matmul__(self, o): return self.x * o.y - self.y * o.x
    def __eq__(self, o): return isinstance(o, Vector) and (self.x, self.y) == (o.x, o.y)
    def __hash__(self): return hash((self.x, self.y))
    def __abs__(self): return math.hypot(self.x, self.y)
    def __bool__(self): return bool(self.x or self.y)
    def __iter__(self): yield self.x; yield self.y
    def __getitem__(self, i): return (self.x, self.y)[i]
    def __round__(self, n=0): return Vector(round(self.x, n), round(self.y, n))
    def __format__(self, spec): return "(" + ", ".join(format(c, spec or "g") for c in self) + ")"
    def __iadd__(self, o): self.x += o.x; self.y += o.y; return self
    def __divmod__(self, k): return Vector(self.x // k, self.y // k), Vector(self.x % k, self.y % k)
v, w = Vector(3, 4), Vector(1, -2); u = v; u += w
print(v, u is v, v - w, 2 * w, v * w, v @ w, abs(Vector(3, 4)), bool(Vector()), list(v), v[0], v == Vector(4, 2), len({v, Vector(4, 2), w}), f"{v:.2f} {v}", round(Vector(1.234, 5.678), 1), sum([v, w], Vector()), divmod(v, 3), -v)
for f in (lambda: v + 1, lambda: v < w, lambda: setattr(v, "z", 1), lambda: v[5], lambda: len(v), lambda: v(), lambda: v ** 2, lambda: "a" + 1, lambda: [1] + (2,), lambda: 1 + "a", lambda: {} | [], lambda: "abc" - "a", lambda: -"a", lambda: [1, 2]["a"], lambda: {}["k"], lambda: (1, 2)[9], lambda: int("z", 36) + int("9", 8), lambda: [].remove(1), lambda: {1: 2}.pop(3), lambda: next(iter([])), lambda: "x".foo, lambda: math.sqrt(-1), lambda: chr(-1), lambda: ord("ab"), lambda: "{} {}".format(1), lambda: "%d" % "a", lambda: open("/no/such"), lambda: float("1,5"), lambda: [1, 2].index(3), lambda: "a".encode("ascii2"), lambda: "é".encode("ascii"), lambda: b"\xff".decode(), lambda: sorted([1, "a"]), lambda: max([]), lambda: range(1, 2, 0), lambda: random.choice([]), lambda: round("a"), lambda: sum(["a"]), lambda: dict([1]), lambda: dict([(1, 2, 3)]), lambda: set([[]]), lambda: hash([]), lambda: isinstance(1, "int"), lambda: (lambda x: 1)(), lambda: (lambda: 1)(2), lambda: (lambda *, k: k)(), lambda: print(sep=1), lambda: input(1, 2), lambda: [*5], lambda: {**5}, lambda: (lambda a, b: 1)(1, 2, 3, c=4), lambda: abs("a"), lambda: divmod(1, 0), lambda: 5 % 0, lambda: 0.0 ** -1, lambda: 10 ** -400 / 0, lambda: int(float("inf")), lambda: int(float("nan")), lambda: "a" * -1 + "b" * 2.0, lambda: bytes([300]), lambda: "abc".index("z"), lambda: "a b".split(""), lambda: ",".join([1]), lambda: exec("x ="), lambda: eval("1 +"), lambda: __import__("nothing"), lambda: getattr(1, 2), lambda: type("X", (int, str), {}), lambda: super().x, lambda: iter(5), lambda: reversed({1}), lambda: json.loads("{"), lambda: fractions.Fraction(1, 0), lambda: re.compile("(")):
    try: r = f(); print("fine", r)
    except Exception as e: print(type(e).__name__, "|", e)
class Matrix:
    def __init__(self, rows): self.rows = [list(r) for r in rows]; assert len({len(r) for r in self.rows}) == 1, "ragged"
    @classmethod
    def identity(cls, n): return cls([[int(i == j) for j in range(n)] for i in range(n)])
    @property
    def shape(self): return len(self.rows), len(self.rows[0])
    @property
    def T(self): return type(self)(zip(*self.rows))
    def __matmul__(self, o): return Matrix([[sum(map(operator.mul, r, c)) for c in zip(*o.rows)] for r in self.rows])
    def __pow__(self, n): return functools.reduce(operator.matmul, [self] * n, Matrix.identity(len(self.rows)))
    def __getitem__(self, ij):
        i, j = ij; r = self.rows[i]; return [x[j] for x in r] if isinstance(i, slice) else r[j]
    def __str__(self): w = max(len(str(x)) for r in self.rows for x in r); return "\n".join(" ".join(f"{x:>{w}}" for x in r) for r in self.rows)
    def det(self):
        if len(self.rows) == 1: return self.rows[0][0]
        return sum((-1) ** j * x * Matrix([r[:j] + r[j + 1:] for r in self.rows[1:]]).det() for j, x in enumerate(self.rows[0]))
m = Matrix([[2, 0, 1], [1, 3, 2], [1, 1, 10]]); print(m, m.T, m ** 5, m.det(), m.shape, m[1, 2], m[0:2, 1], sep="\n---\n")
try: Matrix([[1], [1, 2]])
except AssertionError as e: print("assert:", e)
class Typed:
    def __init__(self, kind, default=None): self.kind, self.default = kind, default
    def __set_name__(self, owner, name): self.name = "_" + name
    def __get__(self, o, t=None): return self if o is None else getattr(o, self.name, self.default)
    def __set__(self, o, v):
        if not isinstance(v, self.kind): raise TypeError(f"{self.name[1:]} must be {self.kind.__name__}, not {type(v).__name__}")
        setattr(o, self.name, v)
class Registry(type):
    known = {}
    def __new__(mcs, name, bases, ns, **kw):
        c = super().__new__(mcs, name, bases, ns); mcs.known[name] = kw.get("tag", name.lower()); return c
    def __init__(cls, name, bases, ns, **kw): super().__init__(name, bases, ns)
    def __len__(cls): return len(cls.__name__)
    def __iter__(cls): return iter(cls.__name__)
class Person(metaclass=Registry, tag="human"):
    name = Typed(str, "?"); age = Typed(int, 0)
    def __init__(self, **k):
        for a, b in k.items(): setattr(self, a, b)
class Kid(Person): pass
p = Person(name="Ada", age=36); print(p.name, p.age, Kid().name, vars(p), Registry.known, len(Person), list(Kid), type(Person).__name__, isinstance(p, Person), Person.name.kind)
try: p.age = "old"
except TypeError as e: print(e)
class Plugin:
    subs = []
    def __init_subclass__(cls, /, prio=0, **k): super().__init_subclass__(**k); cls.subs.append((prio, cls.__name__))
class P1(Plugin, prio=5): pass
class P2(P1): pass
print(sorted(Plugin.subs), P2.__bases__, P2.mro()[1].__name__, issubclass(P2, Plugin))
class Money(fractions.Fraction):
    def __str__(self): return f"{float(self):.2f}€"
print(Money(7, 2), Money(1, 3) + Money(1, 6), fractions.Fraction("0.125"), fractions.Fraction(3, 4) ** 2, sum(fractions.Fraction(1, n) for n in range(1, 8)), float(fractions.Fraction(1, 3)))
def averager():
    total, n, avg = 0, 0, None
    while True:
        x = yield avg
        if x is None: break
        total += x; n += 1; avg = total / n
    return avg, n
def run(g):
    r = yield from g; print("result", r); yield "end"
g = run(averager()); next(g); print([g.send(x) for x in (10, 20, 60)]); print(next(g)); print(inspect.isgenerator(g)); g.close()
def risky():
    try: yield 1; yield 2
    except ValueError as e: print("inside", e); yield "handled"
    finally: print("cleanup")
g = risky(); print(next(g), g.throw(ValueError("boom")), list(g))
class LRU(collections.OrderedDict):
    def __init__(self, n): super().__init__(); self.n = n
    def __getitem__(self, k): v = super().__getitem__(k); self.move_to_end(k); return v
    def __setitem__(self, k, v):
        super().__setitem__(k, v)
        if len(self) > self.n: del self[next(iter(self))]
c = LRU(2); c["a"] = 1; c["b"] = 2; c["a"]; c["c"] = 3; print(list(c.items()), "b" in c)
class Bag(collections.abc.MutableSet):
    def __init__(self, it=()): self.d = list(dict.fromkeys(it))
    def __contains__(self, x): return x in self.d
    def __iter__(self): return iter(self.d)
    def __len__(self): return len(self.d)
    def add(self, x): x in self.d or self.d.append(x)
    def discard(self, x): x in self.d and self.d.remove(x)
    def __repr__(self): return f"Bag({self.d})"
b = Bag("hello"); b |= Bag("wo"); print(b, b & Bag("lx"), b - Bag("he"), b <= Bag("helowz"), b == Bag("owhel"), b.pop(), len(b), isinstance(b, collections.abc.Set))
def quick(a): return a if len(a) < 2 else quick([x for x in a[1:] if x < a[0]]) + [a[0]] + quick([x for x in a[1:] if x >= a[0]])
def merge(a):
    if len(a) < 2: return a
    m = len(a) // 2; l, r = merge(a[:m]), merge(a[m:]); out = []
    while l and r: out.append((l if l[0] <= r[0] else r).pop(0))
    return out + l + r
def bubble(a):
    a = a[:]
    for i in range(len(a)):
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]: a[j], a[j + 1] = a[j + 1], a[j]
    return a
random.seed(5); a = [random.randint(0, 999) for _ in range(60)]; print(a[:8], quick(a) == merge(a) == bubble(a) == sorted(a))
class Machine:
    """a stack machine for a tiny language"""
    def __init__(self): self.vars, self.out = {}, []
    def run(self, src):
        code, loops, stack = [], [], []
        for w in src.split():
            if w == "while": loops.append(len(code))
            elif w == "end": code.append(("jmp", loops.pop())); i = stack.pop(); code[i] = ("jz", len(code))
            elif w == "do": stack.append(len(code)); code.append(None)
            else: code.append((w, None))
        st, pc = [], 0; ops = {"+": operator.add, "-": operator.sub, "*": operator.mul, "<": operator.lt}
        while pc < len(code):
            op, arg = code[pc]; pc += 1
            match op:
                case "jmp": pc = arg
                case "jz": pc = pc if st.pop() else arg
                case "print": self.out.append(st.pop())
                case _ if op in ops: b, a = st.pop(), st.pop(); st.append(ops[op](a, b))
                case _ if op[0] == "=": self.vars[op[1:]] = st.pop()
                case _ if op.isdigit(): st.append(int(op))
                case _:
                    try: st.append(self.vars[op])
                    except KeyError as e: raise NameError(f"{op!r}?") from None
        return self.out
print(Machine().run("1 =f 1 =i while i 11 < do f i * =f i 1 + =i end f print"))
try: Machine().run("x print")
except NameError as e: print(e, e.__cause__, e.__suppress_context__)
log = "2024-01-05 ERROR disk full\n2024-01-06 INFO ok\nbad line\n2024-02-01 ERROR net down (code 7)"
pat = re.compile(r"^(?P<y>\d{4})-(?P<m>\d\d)-(\d\d)\s+(?P<level>[A-Z]+)\s+(?P<msg>.*)$", re.M)
for m in pat.finditer(log): print(m["y"], m.group("level", "msg"), m.span(), m.groupdict()["m"], end=" ; ")
print(re.sub(r"(\w+) (\w+)", r"\2 \1", "hello big world of code"), re.split(r"[,;]\s*", "a, b;c"), re.sub(r"\d+", lambda m: str(int(m[0]) * 2), "3 apples and 12 pears"), re.findall(r"(\w)(\d)", "a1 b2 c"), re.fullmatch(r"[a-z]+", "abc1"), re.escape("a.b*c"))
d = "py_big_dir"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d + "/sub"); p = pathlib.Path(d)
(p / "a.txt").write_text("one\ntwo\n\nthree"); (p / "sub" / "b.json").write_text(json.dumps({"k": [1, 2]}))
with open(p / "a.txt") as f, open(p / "copy.txt", "w") as g:
    for n, line in enumerate(f, 1): print(f"{n}: {line.rstrip()}", file=g)
print((p / "copy.txt").read_text().splitlines(), sorted(x.name for x in p.rglob("*.*")), json.load(open(p / "sub/b.json")), sorted(os.listdir(d)), (p / "sub").is_dir(), (p / "x").exists()); shutil.rmtree(d); print(os.path.exists(d))
def f(a, b=2, /, c=3, *args, d, e=5, **kw): return a, b, c, args, d, e, kw
print(f(1, d=4), f(1, 2, 3, 4, 5, d=6, z=7), inspect.signature(f), f.__defaults__, f.__kwdefaults__, f.__code__.co_varnames)
x, (y, *z), *q = 1, "abc", 4, 5; print(x, y, z, q); a = [0, 1, 2, 3, 4, 5]; a[1:3] = ["x"]; a[-2:] = []; del a[0]; print(a, a * 2); i = 0; a[i], i = 9, 2; print(a, i)
print(0.1 + 0.2, 1e16, 1.0, 1e-5, 123456789.123456789, 5 // -2, -5 % 3, 7.5 // 2, 2 ** -1, round(2.5), round(-3.5), round(1.005, 2), 0x1F, 0b101, 1_000_000, 10 / 5, 3 == 3.0, True + True, ~5, 6 & 3 | 8 ^ 1, 1 << 10, int("-0b11", 0), hex(255), oct(8), bin(-5), complex if 0 else "", (0.1).as_integer_ratio(), (255).to_bytes(2, "big"), int.from_bytes(b"\x01\x00", "little"), (10).bit_length(), 3.0.is_integer(), float("1e3"), math.isclose(0.1 + 0.2, 0.3), math.floor(-2.5), math.gcd(12, 18), math.factorial(20))
print("ß".upper(), "ǅ".lower(), "İ".lower().encode(), "straße".casefold(), "Hello World".swapcase(), "they're bill's".title(), "a\tb".expandtabs(4), "%s" % (1,), "x".center(5, "*"), "abc".partition("b"), "1,2,,3".split(","), "  a b  c ".split(), "a\nb\r\nc".splitlines(True), "x=1;y=2".replace("=", ":", 1), "éa".encode(), "\u2603\N{SNOWMAN}" if 0 else "\u2603", ascii("é☃"), repr("it's \"q\"\n\x00\x7f"), "abc" < "abd", "a" in "cat", "tacocat" == "tacocat"[::-1])
warnings.warn("careful") if 0 else None; pprint.pprint({"key%d" % i: list(range(i * 3)) for i in range(7)}, width=60); print(calendar.month(2024, 2)); print(textwrap.dedent("""\
    a
      b
    c"""), textwrap.indent("x\ny", "> "), textwrap.shorten("the quick brown fox", 12), sep="\n")
def deep(n):
    if n == 0: raise KeyError("bottom")
    try: deep(n - 1)
    except KeyError as e:
        if n == 3: raise ValueError("wrapped") from e
        raise
try: deep(4)
except ValueError: print(re.sub(r'File ".*?"', "File", traceback.format_exc()))
class Temp:
    def __enter__(self): print("in", end=" "); return self
    def __exit__(self, t, v, tb): print("out", t and t.__name__, end=" "); return t is KeyError
with Temp(): raise KeyError(1)
try:
    with Temp(): raise IndexError(2)
except IndexError as e: print(e)
def ff():
    for i in range(3):
        try:
            if i == 1: continue
            if i == 2: return "ret"
        finally: print("fin", i, end=" ")
print(ff()); [print(i, end=",") for i in range(3)]; print()
