"""The abstract classes for isinstance: _needs_ names the methods that somebody has to have"""
from abc import ABCMeta as _M, abstractmethod as _am
from _collections import deque as _deque
_alias = classmethod(type(list[int]))

def _c(name, needs, *bases, **more):
    ns = {"_needs_": tuple(needs.split()), "__module__": "collections.abc", "__slots__": ()}
    if name not in ("Hashable", "Sized"): ns["__class_getitem__"] = _alias
    ns.update(more)
    t = _M(name, bases or (object,), ns)
    return t
def _never(self, *a): raise NotImplementedError
_never.__isabstractmethod__ = True

Hashable = _c("Hashable", "__hash__")
Iterable = _c("Iterable", "__iter__", __iter__=_never)
Iterator = _c("Iterator", "__iter__ __next__", Iterable, __next__=_never, __iter__=lambda self: self)
Reversible = _c("Reversible", "__iter__ __reversed__", Iterable)
Sized = _c("Sized", "__len__", __len__=_never)
Container = _c("Container", "__contains__", __contains__=_never)
Callable = _c("Callable", "__call__", __call__=_never)
Collection = _c("Collection", "__iter__ __len__ __contains__", Sized, Iterable, Container)
class Generator(Iterator):
    _needs_ = (type(_ for _ in ()), "*")
class Sequence(Collection):
    _needs_ = (list, tuple, str, range, bytes, bytearray, _deque, "*")
    @_am
    def __getitem__(self, i): raise IndexError
    def __iter__(self):
        i = 0
        try:
            while True:
                yield self[i]
                i += 1
        except IndexError:
            return
    def __contains__(self, v):
        return any(x is v or x == v for x in self)
    def __reversed__(self):
        for i in range(len(self) - 1, -1, -1): yield self[i]
    def index(self, v, start=0, stop=None):
        for i in range(start, len(self) if stop is None else stop):
            if self[i] == v: return i
        raise ValueError
    def count(self, v): return sum(1 for x in self if x == v)
class MutableSequence(Sequence):
    _needs_ = (list, bytearray, _deque, "*")
    @_am
    def __setitem__(self, i, v): raise IndexError
    @_am
    def __delitem__(self, i): raise IndexError
    @_am
    def insert(self, i, v): raise IndexError
    def append(self, v): self.insert(len(self), v)
    def extend(self, l):
        for v in list(l) if l is self else l: self.append(v)
    def pop(self, i=-1):
        v = self[i]
        del self[i]
        return v
    def remove(self, v): del self[self.index(v)]
    def clear(self):
        while len(self): self.pop()
    def reverse(self):
        n = len(self)
        for i in range(n // 2): self[i], self[n - i - 1] = self[n - i - 1], self[i]
    def __iadd__(self, l):
        self.extend(l)
        return self
class Set(Collection):
    _needs_ = (set, frozenset, type({}.keys()), type({}.items()), "*")
    def __le__(self, o): return len(self) <= len(o) and all(x in o for x in self) if isinstance(o, Set) else NotImplemented
    def __lt__(self, o): return len(self) < len(o) and self <= o if isinstance(o, Set) else NotImplemented
    def __ge__(self, o): return len(self) >= len(o) and all(x in self for x in o) if isinstance(o, Set) else NotImplemented
    def __gt__(self, o): return len(self) > len(o) and self >= o if isinstance(o, Set) else NotImplemented
    def __eq__(self, o): return len(self) == len(o) and self <= o if isinstance(o, Set) else NotImplemented
    __hash__ = None
    @classmethod
    def _from_iterable(cls, it): return cls(it)
    def __and__(self, o): return self._from_iterable(x for x in o if x in self) if isinstance(o, Iterable) else NotImplemented
    def __or__(self, o): return self._from_iterable(e for s in (self, o) for e in s) if isinstance(o, Iterable) else NotImplemented
    __rand__, __ror__ = __and__, __or__
    def __sub__(self, o):
        if not isinstance(o, Iterable): return NotImplemented
        if not isinstance(o, Set): o = self._from_iterable(o)
        return self._from_iterable(x for x in self if x not in o)
    def __rsub__(self, o): return self._from_iterable(x for x in o if x not in self) if isinstance(o, Iterable) else NotImplemented
    def __xor__(self, o):
        if not isinstance(o, Iterable): return NotImplemented
        if not isinstance(o, Set): o = self._from_iterable(o)
        return (self - o) | (o - self)
    __rxor__ = __xor__
    def isdisjoint(self, o): return not any(x in self for x in o)
class MutableSet(Set):
    _needs_ = (set, "*")
    @_am
    def add(self, value): raise NotImplementedError
    @_am
    def discard(self, value): raise NotImplementedError
    def remove(self, value):
        if value not in self: raise KeyError(value)
        self.discard(value)
    def pop(self):
        for v in self:
            self.discard(v)
            return v
        raise KeyError
    def clear(self):
        while len(self): self.pop()
    def __ior__(self, it):
        for v in it: self.add(v)
        return self
    def __iand__(self, it):
        for v in self - it: self.discard(v)
        return self
    def __isub__(self, it):
        if it is self: self.clear()
        else:
            for v in it: self.discard(v)
        return self
    def __ixor__(self, it):
        if it is self: self.clear()
        else:
            for v in it if isinstance(it, Set) else self._from_iterable(it): self.discard(v) if v in self else self.add(v)
        return self
class Mapping(Collection):
    _needs_ = (dict, "*")
    @_am
    def __getitem__(self, k): raise KeyError
    def get(self, k, default=None):
        try: return self[k]
        except KeyError: return default
    def __contains__(self, k):
        try: self[k]
        except KeyError: return False
        return True
    def keys(self): return KeysView(self)
    def values(self): return ValuesView(self)
    def items(self): return ItemsView(self)
    def __eq__(self, o): return dict(self.items()) == dict(o.items()) if isinstance(o, Mapping) else NotImplemented
class MutableMapping(Mapping):
    _needs_ = (dict, "*")
    _none = object()
    @_am
    def __setitem__(self, k, v): raise KeyError
    @_am
    def __delitem__(self, k): raise KeyError
    def pop(self, k, default=_none):
        try: v = self[k]
        except KeyError:
            if default is MutableMapping._none: raise
            return default
        del self[k]
        return v
    def popitem(self):
        for k in self:
            v = self[k]
            del self[k]
            return k, v
        raise KeyError
    def clear(self):
        while len(self): self.popitem()
    def update(self, other=(), /, **kw):
        if hasattr(other, "keys"):
            for k in other.keys(): self[k] = other[k]
        else:
            for k, v in other: self[k] = v
        for k, v in kw.items(): self[k] = v
    def setdefault(self, k, default=None):
        if k not in self: self[k] = default
        return self[k]
class MappingView(Sized):
    _needs_ = (type({}.keys()), type({}.values()), type({}.items()), "*")
    __class_getitem__ = _alias
    def __init__(self, mapping): self._mapping = mapping
    def __len__(self): return len(self._mapping)
    def __repr__(self): return f"{type(self).__name__}({self._mapping!r})"
class KeysView(MappingView, Set):
    _needs_ = (type({}.keys()), "*")
    @classmethod
    def _from_iterable(cls, it): return set(it)
    def __contains__(self, k): return k in self._mapping
    def __iter__(self): yield from self._mapping
class ItemsView(MappingView, Set):
    _needs_ = (type({}.items()), "*")
    @classmethod
    def _from_iterable(cls, it): return set(it)
    def __contains__(self, item):
        k, v = item
        try: w = self._mapping[k]
        except KeyError: return False
        return w is v or w == v
    def __iter__(self):
        for k in self._mapping: yield k, self._mapping[k]
class ValuesView(MappingView, Collection):
    _needs_ = (type({}.values()), "*")
    def __contains__(self, v): return any(w is v or w == v for w in self)
    def __iter__(self):
        for k in self._mapping: yield self._mapping[k]
ByteString = _c("ByteString", "", Sequence)
ByteString._needs_ = (bytes, bytearray, "*")
for _n, _k in list(globals().items()):
    if isinstance(_k, _M): _k.__module__ = "collections.abc"
__all__ = sorted(_n for _n, _k in globals().items() if isinstance(_k, _M))
__name__ = "collections.abc"
