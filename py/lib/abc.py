"""Abstract base classes"""
from _abc import mark as _mark
def abstractmethod(f):
    f.__isabstractmethod__ = True
    return f
class ABCMeta(type):
    def __new__(m, name, bases, ns, **kw):
        c = super().__new__(m, name, bases, ns, **kw)
        _mark(c)
        return c
    @property
    def __abstractmethods__(cls):
        return frozenset(n for k in cls.__mro__ for n, f in k.__dict__.items() if getattr(f, "__isabstractmethod__", False) and getattr(cls, n, None) is getattr(k, n, None))
    def register(cls, sub):
        cls._needs_ = (sub,) + tuple(x for x in cls.__dict__.get("_needs_", ()) if x != "*") + ("*",)
        return sub
class ABC(metaclass=ABCMeta):
    __slots__ = ()
class abstractproperty(property):
    __isabstractmethod__ = True
