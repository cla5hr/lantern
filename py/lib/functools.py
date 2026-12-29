"""Tools for functions"""
from _functools import reduce, partial, cached as _cached
from collections import namedtuple as _nt
_CacheInfo = _nt("CacheInfo", "hits misses maxsize currsize", module="functools")
WRAPPER_ASSIGNMENTS = ("__module__", "__name__", "__qualname__", "__doc__", "__annotations__")
WRAPPER_UPDATES = ("__dict__",)

def update_wrapper(wrapper, wrapped, assigned=WRAPPER_ASSIGNMENTS, updated=WRAPPER_UPDATES):
    for n in assigned:
        try:
            v = getattr(wrapped, n)
        except AttributeError:
            continue
        setattr(wrapper, n, v)
    for n in updated:
        getattr(wrapper, n).update(getattr(wrapped, n, {}))
    wrapper.__wrapped__ = wrapped
    return wrapper
def wraps(wrapped, assigned=WRAPPER_ASSIGNMENTS, updated=WRAPPER_UPDATES):
    return lambda f: update_wrapper(f, wrapped, assigned, updated)

def lru_cache(maxsize=128, typed=False):
    if callable(maxsize):
        return _cached(maxsize, 128)
    if maxsize is not None and not isinstance(maxsize, int):
        raise TypeError("Expected first argument to be an integer, a callable, or None")
    return lambda f: _cached(f, None if maxsize is None else max(0, maxsize))
def cache(f):
    return _cached(f, None)

class cached_property:
    def __init__(self, func):
        self.func = func
        self.attrname = None
        self.__doc__ = func.__doc__
    def __set_name__(self, owner, name):
        self.attrname = name
    def __get__(self, obj, owner=None):
        if obj is None:
            return self
        d = obj.__dict__
        if self.attrname not in d:
            d[self.attrname] = self.func(obj)
        return d[self.attrname]

def cmp_to_key(mycmp):
    class K:
        __slots__ = ["obj"]
        def __init__(self, obj): self.obj = obj
        def __lt__(self, o): return mycmp(self.obj, o.obj) < 0
        def __gt__(self, o): return mycmp(self.obj, o.obj) > 0
        def __eq__(self, o): return mycmp(self.obj, o.obj) == 0
        def __le__(self, o): return mycmp(self.obj, o.obj) <= 0
        def __ge__(self, o): return mycmp(self.obj, o.obj) >= 0
        __hash__ = None
    return K

def total_ordering(cls):
    have = [n for n in ("__lt__", "__le__", "__gt__", "__ge__") if n in cls.__dict__]
    if not have:
        raise ValueError("must define at least one ordering operation: < > <= >=")
    root = have[0]
    def ask(self, o): return getattr(type(self), root)(self, o)
    def flip(f):
        def g(self, o):
            r = ask(self, o)
            return r if r is NotImplemented else f(r, self, o)
        return g
    table = {
        "__lt__": {"__gt__": lambda r, a, b: not r and a != b, "__le__": lambda r, a, b: r or a == b, "__ge__": lambda r, a, b: not r},
        "__le__": {"__ge__": lambda r, a, b: not r or a == b, "__lt__": lambda r, a, b: r and a != b, "__gt__": lambda r, a, b: not r},
        "__gt__": {"__lt__": lambda r, a, b: not (r or a == b), "__ge__": lambda r, a, b: r or a == b, "__le__": lambda r, a, b: not r},
        "__ge__": {"__le__": lambda r, a, b: not r or a == b, "__gt__": lambda r, a, b: r and a != b, "__lt__": lambda r, a, b: not r},
    }[root]
    for n, f in table.items():
        if n not in cls.__dict__:
            g = flip(f)
            g.__name__ = n
            setattr(cls, n, g)
    return cls

def singledispatch(func):
    table = {object: func}
    def dispatch(c):
        for t in c.__mro__:
            if t in table:
                return table[t]
        for t in table:
            if issubclass(c, t):
                return table[t]
        return func
    def register(c, f=None):
        if f is None:
            if isinstance(c, type):
                return lambda f: register(c, f)
            f = c
            c = next(v for k, v in f.__annotations__.items() if k != "return")
        table[c] = f
        return f
    def wrapper(*a, **kw):
        if not a:
            raise TypeError(f"{func.__name__} requires at least 1 positional argument")
        return dispatch(a[0].__class__)(*a, **kw)
    wrapper.register = register
    wrapper.dispatch = dispatch
    wrapper.registry = table
    return update_wrapper(wrapper, func)
class partialmethod:
    def __init__(self, func, /, *a, **kw): self.func, self.args, self.keywords = func, a, kw
    def __get__(self, obj, cls=None):
        return partial(self.func.__get__(obj, cls) if hasattr(self.func, "__get__") else partial(self.func, obj), *self.args, **self.keywords)
