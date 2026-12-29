# bank, exceptions, context managers, properties, inheritance
import contextlib, functools, operator, sys, io
from collections import OrderedDict, defaultdict, deque, namedtuple, ChainMap, Counter
class BankError(Exception): pass
class NotEnough(BankError):
    def __init__(self, need, have): super().__init__(f"need {need:.2f}, have {have:.2f}"); self.need, self.have = need, have
class Account:
    interest = 0.02; _next = 1000
    def __init__(self, owner, start=0): self.owner = owner; self._b = start; self.log = []; self.no = Account._next; Account._next += 1
    @property
    def balance(self): return self._b
    @balance.setter
    def balance(self, v):
        if v < 0: raise NotEnough(self._b - v, self._b)
        self.log.append(v - self._b); self._b = v
    @classmethod
    def joint(cls, *names, **kw): return cls(" & ".join(names), **kw)
    @staticmethod
    def fee(x): return round(x * 0.015, 2)
    def __repr__(self): return f"{type(self).__name__}({self.owner!r}, {self._b:,.2f})"
    def __eq__(self, o): return isinstance(o, Account) and self._b == o._b
    def __lt__(self, o): return self._b < o._b
    def __enter__(self): self._save = (self._b, self.log[:]); return self
    def __exit__(self, t, v, tb):
        if t and issubclass(t, BankError): self._b, self.log = self._save; print("rolled back:", v); return True
class Saver(Account):
    interest = 0.05
    def grow(self, years):
        for y in range(1, years + 1): self.balance *= 1 + self.interest; yield y, round(self.balance, 2)
a = Account("Mia", 100); b = Saver.joint("Tom", "Lea", start=2500.5)
with a: a.balance -= 30; a.balance -= 100
print(a, b, a.log, a == Account("X", 100), a < b, sorted([b, a]), a.no, b.no)
print(list(b.grow(3)), Account.fee(33.33), Saver.__mro__[1].__name__, vars(a).keys())
try: a.balance = -1
except NotEnough as e: print(e, e.args, e.need); err = e
try:
    try: {}["x"]
    except KeyError as e: raise BankError("lost") from e
except BankError as e: print(repr(e), repr(e.__cause__))
@contextlib.contextmanager
def tag(n):
    print(f"<{n}>")
    try: yield n.upper()
    finally: print(f"</{n}>")
with tag("b") as t, contextlib.suppress(ZeroDivisionError): print(t); 1 / 0
buf = io.StringIO()
with contextlib.redirect_stdout(buf): print("hidden", end="!")
print(buf.getvalue(), len(buf.getvalue()))
@functools.lru_cache(maxsize=None)
def ways(n, coins=(1, 2, 5, 10, 20, 50)): return 1 if n == 0 else 0 if n < 0 or not coins else ways(n - coins[-1], coins) + ways(n, coins[:-1])
print(ways(200), ways.cache_info().hits > 0, functools.reduce(operator.mul, range(1, 11)), functools.partial(pow, 2)(10))
@functools.wraps(ways)
def f(*a, sep="-", **k): return sep.join(map(str, a)) + str(k)
print(f.__name__, f(1, 2, 3, sep="/", z=1, y=[2]))
P = namedtuple("P", "x y z", defaults=[0]); q = P(1, 2); print(q, q._replace(z=5), q._asdict(), P._fields, *q, q[1:], q == (1, 2, 0))
d = defaultdict(lambda: [0, 0]); [d[w[0]].__setitem__(0, d[w[0]][0] + 1) for w in "the tall man told him to wait there".split()]; print(dict(d), "z" in d)
dq = deque(range(5), maxlen=4); dq.appendleft(9); dq.rotate(1); print(dq, dq[0], list(reversed(dq)))
c = ChainMap({"a": 1}, {"a": 2, "b": 3}); c["c"] = 4; print(c["a"], c["b"], dict(c), len(c))
k = Counter("mississippi"); k.subtract("miss"); print(k, k.most_common(1), +k, sum(k.values()), k["q"])
print(sorted("banana apple Cherry date".split(), key=lambda s: (len(s), s.lower()), reverse=True), [*zip("abc", range(3), strict=True)], dict(zip("ab", [1, 2])))
def gen():
    got = yield 1
    while got: got = yield got * 2
    return "done"
g = gen(); next(g); print(g.send(5), g.send("ab")); 
try: g.send(0)
except StopIteration as e: print(e.value)
print(f"{3.14159:.2f} {1e10:,.0f} {255:#x} {5:03} {'x':>4} {'y':^5}| {0.5:%} {1234567:_} {True} {None!s:>6} {[1,'a']!r}", f"{(lambda x: x*2)(4)=}")
sys.stderr.write(""); print(sys.maxsize > 2**31, sys.version_info[:2], isinstance(err, Exception))
