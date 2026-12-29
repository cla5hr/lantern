# functions that live in attributes, called again and again from the same place
class Box:
    kind = int
    size = len
    made = staticmethod(lambda *a: ("made", a))
    def __init__(self, f): self.f = f
    def run(self, *a): return self.f(*a)
    def go(self): return self.f()
    def own(self): return self.kind("12"), self.size.__name__, self.made(1), self.f()
class Sub(Box):
    def __init__(self, f): super().__init__(f); self.extra = 1; self.run = lambda *a: ("mine", a)
class Bare: pass
def call(t): return t.f()
def call2(t, x): return t.run(x)
def noargs(t): t.f()
a, b = Box(lambda: 5), Sub(lambda: "sub")
c = Bare(); c.f = lambda: len("abc"); c.run = [3, 1, 2].index
for i in range(4):
    print(call(a), call(b), call(c), call2(b, i), call2(c, 2), a.go(), b.go(), a.own(), b.own(), noargs(a), noargs(c))
    if i == 1: a.f = dict; c.f = Box; Box.kind = float
    if i == 2: Box.size = max; b.f = b.go.__name__.upper; Box.run = lambda self, x: ("class", x)
import math, types
def root(m, x): return m.sqrt(x)
fake = types.SimpleNamespace(sqrt=lambda x: "fake")
for m in (math, math, fake, fake, math): print(root(m, 16), end=" ")
print()
class Meta(type):
    def hello(cls): return "hello " + cls.__name__
class M(metaclass=Meta):
    x = str
    @classmethod
    def c(cls): return cls.__name__
    @property
    def p(self): return lambda: "from a property"
class N(M): pass
def h(o): return o.hello()
def k(o): return o.c()
for i in range(3): print(h(M), h(N), k(M), k(N), k(M()), k(N()), M().p(), M.x(i), M().x(i), type.mro(N)[1].__name__)
class G:
    def __getattr__(self, n): return lambda *a: (n, a)
g = G()
def dyn(o): return o.foo(1), o.bar()
for i in range(3):
    print(dyn(g))
    if i == 1: g.foo = lambda *a: "now own"; G.bar = lambda self: "now of the class"
class Counter:
    def __init__(self): self.n = 0; self.tick = self._one
    def _one(self): self.n += 1; return self.n
    def _two(self): self.n += 2; self.tick = self._one; return self.n
q = Counter()
for i in range(8):
    if i % 3 == 2: q.tick = q._two
    print(q.tick(), end=" ")
print()
class S:
    __slots__ = ("f",)
s = S(); s.f = lambda *a: a
for i in range(3): print(s.f(i), end=" ")
print([(lambda t: t.f())(x) for x in (a, b, s, s)][2:])
