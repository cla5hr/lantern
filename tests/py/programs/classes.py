class P:
    """doc of P"""
    count = 0
    def __init__(self, x=0, y=0):
        self.x, self.y = x, y
    def __add__(self, o): return P(self.x + o.x, self.y + o.y)
    def __radd__(self, o): return ("radd", o)
    def __eq__(self, o): return isinstance(o, P) and (self.x, self.y) == (o.x, o.y)
    def __hash__(self): return hash((self.x, self.y))
    def __repr__(self): return f"P({self.x}, {self.y})"
    def __len__(self): return 2
    def __getitem__(self, i): return (self.x, self.y)[i]
    def __setitem__(self, i, v):
        if i == 0: self.x = v
        else: self.y = v
    def __contains__(self, v): return v in (self.x, self.y)
    def __call__(self, *a, **k): return ("call", a, k)
    def __iter__(self): yield self.x; yield self.y
    def __bool__(self): return bool(self.x or self.y)
    def __neg__(self): return P(-self.x, -self.y)
    def __lt__(self, o): return self.x < o.x
    def __iadd__(self, o): self.x += o.x; return self
    @property
    def norm(self): return (self.x ** 2 + self.y ** 2) ** 0.5
    @norm.setter
    def norm(self, v): self.x = v; self.y = 0
    @staticmethod
    def make(a): return P(a, a)
    @classmethod
    def cm(cls, a): return cls(a, a + 1), cls.__name__
    def __getattr__(self, n):
        if n.startswith("dyn"): return n * 2
        raise AttributeError(f"no {n}")
p = P(3, 4)
print(p + P(1, 1), 5 + p, p == P(3, 4), p != P(3, 4), hash(p) == hash(P(3, 4)), len(p), p[1], 4 in p, 9 in p)
p[0] = 6; print(p, p(1, 2, k=3), list(p), bool(P()), -p, p < P(9, 9), max(P(1, 2), P(5, 0)))
p += P(1, 1); print(p, p.norm); p.norm = 9; print(p, P.make(2), P.cm(7), p.dynx, P.__doc__, p.__doc__)
try: p.zzz
except AttributeError as e: print("AE", e)
del p.x
try: print(p.x)
except AttributeError as e: print("AE", e)
class A:
    def who(self): return "A"
class B(A):
    def who(self): return "B" + super().who()
class C(A):
    def who(self): return "C" + super().who()
class D(B, C):
    def who(self): return "D" + super().who()
print(D().who(), [c.__name__ for c in D.__mro__], D.__bases__, issubclass(D, A), D.mro()[0])
class Meta(type):
    def __new__(m, name, bases, ns, **kw):
        ns["added"] = name.lower()
        return super().__new__(m, name, bases, ns)
    def __call__(cls, *a):
        print("making", cls.__name__, a)
        return super().__call__(*a)
class M(metaclass=Meta):
    def __init__(self, v): self.v = v
m = M(5); print(m.v, M.added, type(M), type(type(M)))
class Desc:
    def __set_name__(self, owner, name): self.name = "_" + name
    def __get__(self, o, t=None):
        if o is None: return self
        return getattr(o, self.name, "unset")
    def __set__(self, o, v): setattr(o, self.name, v * 2)
class H:
    a = Desc()
    def __init__(self): print(self.a); self.a = 4; print(self.a)
h = H(); print(h.__dict__, vars(h))
class S:
    __slots__ = ("a", "b")
    def __init__(self): self.a = 1
s = S(); s.b = 3
try: s.c = 1
except AttributeError as e: print(e)
class MyList(list):
    def __init__(self, *a): super().__init__(a); self.tag = "t"
    def append(self, x): super().append(x * 2)
l = MyList(1, 2); l.append(5); print(l, l.tag, len(l), isinstance(l, list), l[0:2], type(l[0:2]).__name__)
class MyDict(dict):
    def __missing__(self, k): return k + "!"
    def __setitem__(self, k, v): super().__setitem__(k, v + 1)
d = MyDict(a=1); d["b"] = 5; print(d["zz"], d, d.get("q"), type(d))
class MyInt(int):
    def __add__(self, o): return MyInt(int(self) + int(o) + 100)
    def __repr__(self): return "MyInt(%d)" % int(self)
print(MyInt(5) + 3, MyInt(4) * 2, [MyInt(3)])
class MyStr(str):
    def shout(self): return self.upper() + "!"
print(MyStr("abc").shout(), MyStr("x") + "y", type(MyStr("x") + "y"))
class E1(Exception):
    def __init__(self, msg, code): super().__init__(msg); self.code = code
try: raise E1("bad", 7)
except E1 as e: print(e, e.code, e.args, repr(e))
class CM:
    def __enter__(self): print("in"); return "val"
    def __exit__(self, t, v, tb): print("out", t.__name__ if t else None, v); return t is ValueError
with CM() as c: print(c)
with CM() as c: raise ValueError("swallowed")
try:
    with CM(): raise KeyError("k")
except KeyError as e: print("got", e)
class Sub:
    def __init_subclass__(cls, tag=None, **kw): super().__init_subclass__(**kw); cls.tag = tag; print("sub", cls.__name__, tag)
class S2(Sub, tag="hi"): pass
print(S2.tag, type("Dyn", (A,), {"z": 5})().z)
class Cnt:
    def __init__(self, n): self.n = n
    def __iter__(self): return self
    def __next__(self):
        if self.n == 0: raise StopIteration
        self.n -= 1; return self.n
print(list(Cnt(4)), sum(Cnt(5)), [a + b for a, b in zip(Cnt(3), Cnt(9))])
print(P.norm, type(P.make), type(p.cm), A.who)if False else None
class Outer:
    class Inner:
        def f(self): return "inner"
    x = [i * 2 for i in range(3)]
    y = Inner().f()
print(Outer.Inner().f(), Outer.x, Outer.y, Outer.Inner.__qualname__, Outer.Inner)
def deco(f):
    def w(*a, **k):
        r = f(*a, **k); return ("w", r)
    return w
def deco2(n):
    def d(f):
        return lambda *a: (n, f(*a))
    return d
@deco
@deco2(3)
def fn(a): return a * 2
print(fn(4))
