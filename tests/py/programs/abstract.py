import collections.abc as A, collections, typing
from collections.abc import *
def f(x: A.Iterable[int], y: Callable[[int], str]) -> Mapping[str, int]: ...
print(f.__annotations__["x"], A.Sequence.__module__, A.__name__)
vals = [1, "a", b"b", bytearray(b"c"), [1], (1,), {1}, frozenset(), {}, {}.keys(), {}.values(), {}.items(), range(2), iter([]), (i for i in []), len, int, collections.deque(), collections.Counter(), object(), None, 1.5, open, print]
for n in "Hashable Iterable Iterator Reversible Sized Container Callable Collection Generator Sequence MutableSequence Set MutableSet Mapping MutableMapping MappingView KeysView ItemsView ValuesView".split():
    print(n, "".join(str(int(isinstance(v, getattr(A, n)))) for v in vals))
class M(MutableMapping):
    def __init__(self, *a, **k): self.d = {}; self.update(*a, **k)
    def __getitem__(self, k): return self.d[k.lower()]
    def __setitem__(self, k, v): self.d[k.lower()] = v
    def __delitem__(self, k): del self.d[k.lower()]
    def __iter__(self): return iter(self.d)
    def __len__(self): return len(self.d)
    def __repr__(self): return f"M({self.d})"
m = M({"A": 1}, B=2); m["C"] = 3; print(m, m["a"], "b" in m, "x" in m, m.get("X", 0), list(m.items()), list(m.values()), m.keys(), m.pop("A"), m.pop("Z", None), m.popitem(), m == {"c": 3}, m.setdefault("q", 5), dict(m), {**m}, m.keys() & {"c", "q", "r"}, ("c", 3) in m.items(), 3 in m.values(), len(m.values()), m.items())
try: m.pop("nope")
except KeyError as e: print("KeyError", e)
m.update([("y", 1)]); m.clear(); print(m, bool(m))
class L(MutableSequence):
    def __init__(self, x=()): self.l = list(x)
    def __getitem__(self, i): return self.l[i]
    def __setitem__(self, i, v): self.l[i] = v
    def __delitem__(self, i): del self.l[i]
    def __len__(self): return len(self.l)
    def insert(self, i, v): self.l.insert(i, v)
l = L([3, 1]); l.append(2); l.extend([5, 5]); l += [7]; print(l.l, l.index(5), l.count(5), 7 in l, list(reversed(l)), l.pop(), l.pop(0)); l.reverse(); l.remove(5); print(l.l); l.extend(l); print(list(l)); l.clear(); print(len(l))
class S(MutableSet):
    def __init__(self, it=()): self.d = dict.fromkeys(it)
    def __contains__(self, x): return x in self.d
    def __iter__(self): return iter(self.d)
    def __len__(self): return len(self.d)
    def add(self, x): self.d[x] = None
    def discard(self, x): self.d.pop(x, None)
s = S([1, 2, 3]); s |= {4}; s &= {2, 3, 4, 9}; s ^= {2, 8}; s -= [8]; print(list(s), s < S([3, 4, 5]), s > S([3]), s >= {3}, s == {3, 4}, list(s ^ S([3, 7])), list({3, 1} - s), list([1] | s), s.isdisjoint([1]), s.pop(), s != S([4]))
for f in (lambda: S([1]) < 5, lambda: S().pop(), lambda: S().remove(1), lambda: hash(S()), lambda: S() & 5, lambda: Sequence(), lambda: M.__abstractmethods__, lambda: Iterable()):
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
