from dataclasses import dataclass, field, asdict, astuple, replace, fields, is_dataclass, FrozenInstanceError, KW_ONLY, InitVar, make_dataclass
from typing import List, Optional, ClassVar, Dict, Any, NamedTuple, Union, TypeVar, Generic, Callable
from enum import Enum, IntEnum, auto, Flag, IntFlag, unique, StrEnum
@dataclass
class P:
    x: int
    y: int = 0
    tags: list = field(default_factory=list)
    k: ClassVar[int] = 5
    def dist(self): return (self.x ** 2 + self.y ** 2) ** .5
a = P(3, 4); b = P(3, 4); print(a, a == b, a is b, a.dist(), a != P(1), asdict(a), astuple(a), replace(a, x=9), [f.name for f in fields(a)], is_dataclass(a), is_dataclass(P), a.tags is b.tags)
for f in [lambda: P(), lambda: P(1, 2, 3, 4), lambda: P(1, z=5), lambda: a < b, lambda: hash(a)]:
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
@dataclass(order=True, frozen=True)
class V:
    n: int
    s: str = field(default='x', compare=False)
    r: float = field(default=1.5, repr=False)
v = V(1); print(v, v < V(2), hash(v) == hash(V(1)), {v: 1}, sorted([V(3), V(1)]), V(1, 'a') == V(1, 'b'))
try: v.n = 5
except FrozenInstanceError as e: print(type(e).__name__, e)
try: del v.n
except FrozenInstanceError as e: print(type(e).__name__, e)
@dataclass
class B(P):
    z: str = 'b'
    def __post_init__(self): self.sum = self.x + self.y
print(B(1, 2), B(1, 2).sum, B.__match_args__, P.__eq__ is not B.__eq__, P(1) == B(1))
try:
    @dataclass
    class Bad:
        a: int = 0
        b: int
except TypeError as e: print(e)
try:
    @dataclass
    class Bad2:
        a: list = []
except ValueError as e: print(e)
@dataclass
class K:
    a: int
    _: KW_ONLY
    b: int = 3
print(K(1, b=5))
@dataclass
class IV:
    a: int
    b: InitVar[int] = 2
    def __post_init__(self, b): self.c = b * self.a
print(IV(3, 4), IV(3, 4).c)
@dataclass(slots=True, kw_only=True)
class S:
    a: int = 1
print(S(a=2))
match a:
    case P(x=3, y=yy): print('match', yy)
match a:
    case P(q, w): print(q, w)
print(make_dataclass('M', ['a', ('b', int)])(1, 2))
class Color(Enum):
    RED = 1
    GREEN = 2
    BLUE = 3
    CRIMSON = 1
    def nice(self): return self.name.title()
print(Color.RED, repr(Color.RED), Color(2), Color['BLUE'], Color.RED.name, Color.RED.value, list(Color), len(Color), Color.CRIMSON, Color.RED.nice(), Color.RED == 1, Color.RED is Color(1), Color.RED in Color, isinstance(Color.RED, Color), {Color.RED: 5}, Color.__members__)
for f in [lambda: Color(7), lambda: Color['X'], lambda: Color.PINK, lambda: Color.RED < Color.BLUE]:
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
try: Color.RED = 5
except AttributeError as e: print(e)
class N(IntEnum):
    A = 1
    B = auto()
print(N.A, repr(N.B), N.A < N.B, N.B + 1, f'{N.A}', '%d' % N.B, sorted([N.B, N.A]), [10, 20, 30][N.A], N(2))
class W(Enum):
    A = auto(); B = auto(); C = 'c'
print(list(W), W.B.value)
class Perm(Flag):
    R = 4; W = 2; X = 1
print(Perm.R | Perm.W, repr(Perm.R | Perm.W), Perm.R in (Perm.R | Perm.X), bool(Perm.R & Perm.W), ~Perm.R, Perm(3), list(Perm.R|Perm.X), Perm.R.value, Perm(0))
class St(StrEnum):
    A = auto(); B = 'bee'
print(St.A, St.B, St.A == 'a', repr(St.B), St.A.upper())
try:
    @unique
    class U(Enum):
        A = 1; B = 1
except ValueError as e: print(e)
class Pl(Enum):
    EARTH = (5.97, 6.37); MARS = (0.642, 3.39)
    def __init__(self, m, r): self.m = m; self.r = r
    @property
    def g(self): return round(self.m / self.r ** 2, 4)
print(Pl.EARTH, Pl.EARTH.g, Pl.MARS.value)
E2 = Enum('E2', 'A B C'); print(list(E2), E2.B.value)
class Emp(NamedTuple):
    name: str
    id: int = 3
e = Emp('Guido'); print(e, e.id, e._replace(name='x'), e._asdict(), Emp._fields, e == ('Guido', 3), e[0], len(e))
n, i = e; print(n, i, Emp.__annotations__ if False else '')
T = TypeVar('T')
class Stack(Generic[T]):
    def __init__(self) -> None: self.items: List[T] = []
    def push(self, x: T) -> None: self.items.append(x)
s = Stack[int](); s.push(1); print(s.items, List[int], Optional[int], Dict[str, int], Union[int, str], Callable[[int], str], list[int], dict[str, list[int]], int | None, Any)
