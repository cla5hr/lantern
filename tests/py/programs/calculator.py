# a small language: tokenizer, parser, evaluator; and a matrix class, iterators, slots, operators
import re, operator as op, abc, typing, collections.abc as cabc
TOK = re.compile(r"\s*(?:(?P<num>\d+\.?\d*)|(?P<name>[A-Za-z_]\w*)|(?P<op>\*\*|[-+*/()=,<>]))")
class Err(SyntaxError): ...
def tokens(s):
    i = 0
    while i < len(s.rstrip()):
        m = TOK.match(s, i)
        if not m: raise Err(f"bad character {s[i:].lstrip()[0]!r} at {i}")
        yield m.lastgroup, m[m.lastgroup]; i = m.end()
    yield "end", None
class Node(abc.ABC):
    __slots__ = ()
    @abc.abstractmethod
    def ev(self, env): ...
class Num(Node):
    __slots__ = "v",
    def __init__(self, v): self.v = v
    def ev(self, env): return self.v
class Var(Node):
    __slots__ = "n",
    def __init__(self, n): self.n = n
    def ev(self, env):
        try: return env[self.n]
        except KeyError: raise NameError(f"no {self.n}") from None
class Bin(Node):
    __slots__ = "o", "a", "b"
    OPS = {"+": op.add, "-": op.sub, "*": op.mul, "/": op.truediv, "**": op.pow, "<": op.lt, ">": op.gt}
    def __init__(self, o, a, b): self.o, self.a, self.b = o, a, b
    def ev(self, env): return self.OPS[self.o](self.a.ev(env), self.b.ev(env))
class Call(Node):
    __slots__ = "f", "args"
    def __init__(self, f, args): self.f, self.args = f, args
    def ev(self, env): return self.f.ev(env)(*(a.ev(env) for a in self.args))
class Parser:
    PREC = {"<": 1, ">": 1, "+": 2, "-": 2, "*": 3, "/": 3, "**": 5}
    def __init__(self, s): self.t = list(tokens(s)); self.i = 0
    def next(self): self.i += 1; return self.t[self.i - 1]
    @property
    def cur(self): return self.t[self.i]
    def atom(self):
        k, v = self.next()
        if k == "num": return Num(float(v) if "." in v else int(v))
        if k == "name": n = Var(v)
        elif v == "(": n = self.expr(0); assert self.next()[1] == ")", "missing )"
        elif v == "-": return Bin("-", Num(0), self.expr(4))
        else: raise Err(f"unexpected {v!r}")
        while self.cur[1] == "(":
            self.next(); args = []
            while self.cur[1] != ")":
                args.append(self.expr(0))
                if self.cur[1] == ",": self.next()
            self.next(); n = Call(n, args)
        return n
    def expr(self, p):
        a = self.atom()
        while (o := self.cur[1]) in self.PREC and self.PREC[o] > p: self.next(); a = Bin(o, a, self.expr(self.PREC[o] - (o == "**")))
        return a
import math
env = {"pi": math.pi, "sqrt": math.sqrt, "max": max, "x": 7}
for s in ["1 + 2 * 3", "2 ** 3 ** 2", "-(4 - 6) * 2.5", "sqrt(16) + max(x, 3, 2*x)", "10 / 4 < x", "1 +", "3 $ 4", "y * 2", "(1", "1/0", "8 - 3 - 2"]:
    try: r = Parser(s).expr(0).ev(env); print(f"{s:28} = {r!r}")
    except (Err, NameError, AssertionError, ZeroDivisionError) as e: print(f"{s:28} ! {type(e).__name__}: {e}")
try: Node()
except TypeError as e: print(e)
try: Num(1).zzz = 2
except AttributeError as e: print(e)
class M:
    def __init__(s, r): s.r = [list(x) for x in r]
    def __matmul__(s, o): return M([[sum(a * b for a, b in zip(r, c)) for c in zip(*o.r)] for r in s.r])
    def __getitem__(s, k): return s.r[k[0]][k[1]] if isinstance(k, tuple) else s.r[k]
    def __mul__(s, k): return M([[v * k for v in r] for r in s.r]) if isinstance(k, (int, float)) else NotImplemented
    __rmul__ = __mul__
    def __iter__(s): return (v for r in s.r for v in r)
    def __len__(s): return len(s.r)
    def __contains__(s, v): return any(v in r for r in s.r)
    def __neg__(s): return -1 * s
    def __bool__(s): return any(s)
    def __call__(s, *a, **k): return a, k
    def __format__(s, f): return "[" + "; ".join(" ".join(format(v, f) for v in r) for r in s.r) + "]"
    def __str__(s): return format(s, "")
m = M([[1, 2], [3, 4]]); print(m @ m, 2 * m, m * 1.5, -m, m[1, 0], m[0], list(m), len(m), 4 in m, bool(M([[0]])), f"{m:6.2f}", m(1, a=2), max(m), sum(m), [*m, *m][:3])
try: m * "a"
except TypeError as e: print(e)
class It:
    def __init__(s, n): s.n = n
    def __iter__(s): return s
    def __next__(s):
        if s.n <= 0: raise StopIteration
        s.n -= 1; return s.n
print(list(It(4)), 2 in It(5), dict.fromkeys(It(3), "v"), isinstance(It(1), cabc.Iterator), isinstance([], cabc.Sequence), sorted(It(4)), tuple(It(2)), *It(2))
class Meta(type):
    reg = {}
    def __new__(m, n, b, d, **k): c = super().__new__(m, n, b, d); m.reg[n] = k; return c
    def __init__(c, n, b, d, **k): super().__init__(n, b, d)
    def __len__(c): return 42
class A(metaclass=Meta, colour="red"):
    def __init_subclass__(cls, /, size=0, **k): super().__init_subclass__(**k); cls.size = size
    def __getattr__(s, n): return f"no {n}" if not n.startswith("__") else object.__getattribute__(s, n)
    def __set_name__(s, o, n): s.where = o.__name__ + "." + n
class B(A, size=3): thing = A()
print(Meta.reg, len(A), B.size, B().hello, B.thing.where, type(B).__name__, B.__bases__[0].__name__)
def outer():
    n = 0
    def inc(by=1, *, twice=False): nonlocal n; n += by * (2 if twice else 1); return n
    return inc
i = outer(); i(); i(5); print(i(twice=True), i.__closure__[0].cell_contents, i.__kwdefaults__, i.__defaults__, (lambda *a, **k: (a, k))(1, *[2, 3], x=1, **{"y": 2}))
a, (b, *c), *d = 1, (2, 3, 4), 5, 6; print(a, b, c, d); x = [0] * 3; x[1:1] = [7, 8]; x[::2] = "abc"; del x[-1]; print(x, x[::-1], x[5:], "abcdef"[-2:1:-1])
print({**{"a": 1}, "b": 2} | {"a": 3}, {1, 2} ^ {2, 3}, {1} <= {1, 2}, frozenset([1]) | {2}, [[]] * 2, (1,) * 2 + (3,), [i for i in range(3) for j in range(i)], {k: v for k, v in zip("ab", "cd")}, sorted({x % 3 for x in range(10)}))
