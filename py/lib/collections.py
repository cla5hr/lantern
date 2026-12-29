"""Counter, OrderedDict, namedtuple, ChainMap, deque, defaultdict"""
from _collections import deque, defaultdict, count as _count, front as _front, item as _item
import _abc_names as abc
import sys as _s
_s.modules["collections.abc"] = abc

class OrderedDict(dict):
    def move_to_end(self, key, last=True):
        if last:
            v = dict.pop(self, key)              # as dict: a class made from this one often calls us from its own __setitem__
            dict.__setitem__(self, key, v)
        else:
            _front(self, key)
    def popitem(self, last=True):
        if last:
            return super().popitem()
        for k in self:
            return k, dict.pop(self, k)
        raise KeyError("dictionary is empty")
    def __eq__(self, other):
        if isinstance(other, OrderedDict):
            return list(self.items()) == list(other.items())
        return dict.__eq__(self, other)
    __hash__ = None
    def copy(self):
        return self.__class__(self)
    def __repr__(self):
        return f"{type(self).__name__}({dict(self)!r})" if self else f"{type(self).__name__}()"

class Counter(dict):
    def __init__(self, iterable=None, /, **kw):
        super().__init__()
        self.update(iterable, **kw)
    def __missing__(self, key):
        return 0
    def update(self, iterable=None, /, **kw):
        if iterable is not None:
            if isinstance(iterable, dict):
                for k, n in iterable.items():
                    self[k] = self.get(k, 0) + n
            else:
                _count(self, iterable)
        if kw:
            self.update(kw)
    def subtract(self, iterable=None, /, **kw):
        if iterable is not None:
            if isinstance(iterable, dict):
                for k, n in iterable.items():
                    self[k] = self.get(k, 0) - n
            else:
                for k in iterable:
                    self[k] = self.get(k, 0) - 1
        if kw:
            self.subtract(kw)
    def most_common(self, n=None):
        l = sorted(self.items(), key=lambda p: p[1], reverse=True)
        return l if n is None else l[:n]
    def elements(self):
        for k, n in self.items():
            for _ in range(n):
                yield k
    def total(self):
        return sum(self.values())
    def copy(self):
        return self.__class__(self)
    @classmethod
    def fromkeys(cls, iterable, v=None):
        raise NotImplementedError("Counter.fromkeys() is undefined.  Use Counter(iterable) instead.")
    def __delitem__(self, key):
        if key in self:
            super().__delitem__(key)
    def __repr__(self):
        if not self:
            return f"{type(self).__name__}()"
        try:
            l = dict(self.most_common())
        except TypeError:
            l = dict(self)
        return f"{type(self).__name__}({l!r})"
    def __eq__(self, o):
        return all(self[k] == o[k] for c in (self, o) for k in c) if isinstance(o, Counter) else NotImplemented
    def __ne__(self, o):
        return not self == o if isinstance(o, Counter) else NotImplemented
    __hash__ = None
    def __le__(self, o):
        return all(self[k] <= o[k] for c in (self, o) for k in c) if isinstance(o, Counter) else NotImplemented
    def __lt__(self, o):
        return self <= o and self != o if isinstance(o, Counter) else NotImplemented
    def __ge__(self, o):
        return all(self[k] >= o[k] for c in (self, o) for k in c) if isinstance(o, Counter) else NotImplemented
    def __gt__(self, o):
        return self >= o and self != o if isinstance(o, Counter) else NotImplemented
    def _join(self, o, f):
        if not isinstance(o, Counter):
            return NotImplemented
        r = Counter()
        for k in [*self, *(k for k in o if k not in self)]:
            n = f(self[k], o[k])
            if n > 0:
                r[k] = n
        return r
    def __add__(self, o): return self._join(o, lambda a, b: a + b)
    def __sub__(self, o): return self._join(o, lambda a, b: a - b)
    def __or__(self, o): return self._join(o, lambda a, b: a if a > b else b)
    def __and__(self, o): return self._join(o, lambda a, b: a if a < b else b)
    def __pos__(self): return self._join(Counter(), lambda a, b: a)
    def __neg__(self): return Counter()._join(self, lambda a, b: a - b)
    def __iadd__(self, o):
        for k, n in o.items():
            self[k] += n
        return self._tidy()
    def __isub__(self, o):
        for k, n in o.items():
            self[k] -= n
        return self._tidy()
    def _tidy(self):
        for k in [k for k, n in self.items() if not n > 0]:
            del self[k]
        return self

def namedtuple(typename, field_names, *, rename=False, defaults=None, module=None):
    import keyword
    if isinstance(field_names, str):
        field_names = field_names.replace(",", " ").split()
    names = [str(n) for n in field_names]
    typename = str(typename)
    if rename:
        seen = set()
        for i, n in enumerate(names):
            if not n.isidentifier() or keyword.iskeyword(n) or n.startswith("_") or n in seen:
                names[i] = f"_{i}"
            seen.add(n)
    for n in [typename] + names:
        if not n.isidentifier():
            raise ValueError(f"Type names and field names must be valid identifiers: {n!r}")
        if keyword.iskeyword(n):
            raise ValueError(f"Type names and field names cannot be a keyword: {n!r}")
    seen = set()
    for n in names:
        if n.startswith("_") and not rename:
            raise ValueError(f"Field names cannot start with an underscore: {n!r}")
        if n in seen:
            raise ValueError(f"Encountered duplicate field name: {n!r}")
        seen.add(n)
    names = tuple(names)
    count = len(names)
    fallback = {}
    if defaults is not None:
        defaults = tuple(defaults)
        if len(defaults) > count:
            raise TypeError("Got more default values than field names")
        fallback = dict(zip(names[count - len(defaults):], defaults))
    make = tuple.__new__
    args = ", ".join(names)
    space = {"_make_": make}
    exec(f"def __new__(_cls, {args}): return _make_(_cls, ({args}{',' if names else ''}))", space)
    new = space["__new__"]
    new.__defaults__ = defaults
    new.__qualname__ = f"{typename}.__new__"
    def _make(cls, iterable):
        t = make(cls, iterable)
        if len(t) != count:
            raise TypeError(f"Expected {count} arguments, got {len(t)}")
        return t
    def _replace(self, /, **kw):
        t = self._make(map(kw.pop, names, self))
        if kw:
            raise ValueError(f"Got unexpected field names: {list(kw)!r}")
        return t
    form = "(" + ", ".join(n + "=%r" for n in names) + ")"
    ns = {
        "__doc__": f"{typename}({args})", "__slots__": (), "_fields": names, "_field_defaults": fallback, "__new__": new,
        "_make": classmethod(_make), "_replace": _replace, "__match_args__": names,
        "__repr__": lambda self: self.__class__.__name__ + form % tuple(self),
        "_asdict": lambda self: dict(zip(names, self)),
        "__getnewargs__": lambda self: tuple(self),
    }
    for i, n in enumerate(names):
        ns[n] = _item(i, f"Alias for field number {i}")
    t = type(typename, (tuple,), ns)
    if module is None:
        module = _s._caller() if hasattr(_s, "_caller") else "__main__"
    t.__module__ = module
    return t

class ChainMap:
    def __init__(self, *maps):
        self.maps = list(maps) or [{}]
    def __getitem__(self, k):
        for m in self.maps:
            if k in m:
                return m[k]
        return self.__missing__(k)
    def __missing__(self, k): raise KeyError(k)
    def get(self, k, default=None): return self[k] if k in self else default
    def __setitem__(self, k, v): self.maps[0][k] = v
    def __delitem__(self, k):
        if k not in self.maps[0]:
            raise KeyError(f"Key not found in the first mapping: {k!r}")
        del self.maps[0][k]
    def _all(self):
        d = {}
        for m in reversed(self.maps):
            d.update(dict.fromkeys(m))
        return d
    def __iter__(self): return iter(self._all())
    def __len__(self): return len(self._all())
    def __contains__(self, k): return any(k in m for m in self.maps)
    def __bool__(self): return any(self.maps)
    def keys(self): return self._all().keys()
    def values(self): return [self[k] for k in self]
    def items(self): return [(k, self[k]) for k in self]
    def new_child(self, m=None, **kw):
        return self.__class__({**(m or {}), **kw} if kw or m is None else m, *self.maps)
    @property
    def parents(self): return self.__class__(*self.maps[1:])
    def pop(self, k, *a): return self.maps[0].pop(k, *a)
    def __repr__(self): return f"ChainMap({', '.join(map(repr, self.maps))})"

class UserDict:
    def __init__(self, d=None, /, **kw):
        self.data = {}
        self.update(d or {}, **kw)
    def update(self, d=(), /, **kw):
        for k, v in dict(d, **kw).items(): self[k] = v
    def __len__(self): return len(self.data)
    def __getitem__(self, k):
        if k in self.data: return self.data[k]
        if hasattr(self.__class__, "__missing__"): return self.__class__.__missing__(self, k)
        raise KeyError(k)
    def __setitem__(self, k, v): self.data[k] = v
    def __delitem__(self, k): del self.data[k]
    def __iter__(self): return iter(self.data)
    def __contains__(self, k): return k in self.data
    def __repr__(self): return repr(self.data)
    def get(self, k, default=None): return self[k] if k in self else default
    def keys(self): return self.data.keys()
    def values(self): return self.data.values()
    def items(self): return self.data.items()
    def pop(self, k, *a): return self.data.pop(k, *a)
    def setdefault(self, k, v=None): return self.data.setdefault(k, v)
    def clear(self): self.data.clear()
    def copy(self): return self.__class__(self.data)

class UserList(list):
    @property
    def data(self): return self

class UserString(str):
    @property
    def data(self): return str(self)
