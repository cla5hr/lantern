"""Names for annotations. Nothing is checked"""
import sys
class _Name:
    def __init__(self, name, origin=None): self._name, self.__origin__ = name, origin
    def __getitem__(self, a): return _Of(self, a if isinstance(a, tuple) else (a,))
    def __call__(self, *a, **k):
        if self.__origin__ is not None: return self.__origin__(*a, **k)
        raise TypeError(f"Cannot instantiate {self!r}")
    def __repr__(self): return "typing." + self._name
    def __or__(self, o): return Union[self, o]
    def __ror__(self, o): return Union[o, self]
    def __hash__(self): return hash(self._name)
    def __eq__(self, o): return isinstance(o, _Name) and o._name == self._name
    def __mro_entries__(self, bases): return () if self.__origin__ is None else (self.__origin__,)
    def __instancecheck__(self, o):
        if self.__origin__ is not None: return isinstance(o, self.__origin__)
        raise TypeError(f"{self!r} cannot be used with isinstance()")
def _show(t):
    if isinstance(t, type) and not hasattr(t, "__args__"): return t.__qualname__ if t.__module__ == "builtins" else f"{t.__module__}.{t.__qualname__}"
    if t is ...: return "..."
    if isinstance(t, list): return "[" + ", ".join(map(_show, t)) + "]"
    return repr(t)
class _Of:
    def __init__(self, base, args): self._base, self.__args__, self.__origin__ = base, args, base.__origin__ if base.__origin__ is not None else base
    def __repr__(self): return repr(self._base) + "[" + ", ".join(map(_show, self.__args__)) + "]"
    def __call__(self, *a, **k): return self._base(*a, **k)
    def __getitem__(self, a): return _Of(self._base, a if isinstance(a, tuple) else (a,))
    def __or__(self, o): return Union[self, o]
    def __ror__(self, o): return Union[o, self]
    def __eq__(self, o): return isinstance(o, _Of) and (self._base, self.__args__) == (o._base, o.__args__)
    def __hash__(self): return hash(self.__args__)
    def __mro_entries__(self, bases): return self._base.__mro_entries__(bases)
class _Union(_Name):
    def __getitem__(self, a):
        a = a if isinstance(a, tuple) else (a,)
        flat = []
        for x in a:
            if x is None: x = type(None)
            for y in x.__args__ if isinstance(x, _Of) and x._base is Union else (x,):
                if y not in flat: flat.append(y)
        return flat[0] if len(flat) == 1 else _UnionOf(self, tuple(flat))
class _UnionOf(_Of):
    def __repr__(self):
        a = [x for x in self.__args__ if x is not type(None)]
        if len(a) == 1 and len(self.__args__) == 2: return f"typing.Optional[{_show(a[0])}]"
        return "typing.Union[" + ", ".join("NoneType" if x is type(None) else _show(x) for x in self.__args__) + "]"
class _Optional(_Name):
    def __getitem__(self, a): return Union[a, None]
Any = _Name("Any")
Union = _Union("Union")
Optional = _Optional("Optional")
for _n in "ClassVar Final Literal NoReturn Never Self Concatenate TypeAlias TypeGuard Required NotRequired Unpack LiteralString Annotated ReadOnly AnyStr".split(): globals()[_n] = _Name(_n)
import collections as _c, _abc_names as _a
List, Dict, Set, FrozenSet, Tuple, Type = _Name("List", list), _Name("Dict", dict), _Name("Set", set), _Name("FrozenSet", frozenset), _Name("Tuple", tuple), _Name("Type", type)
Deque, DefaultDict, OrderedDict, Counter, ChainMap = _Name("Deque", _c.deque), _Name("DefaultDict", _c.defaultdict), _Name("OrderedDict", _c.OrderedDict), _Name("Counter", _c.Counter), _Name("ChainMap", _c.ChainMap)
for _n in "Hashable Iterable Iterator Reversible Sized Container Callable Collection Generator Sequence MutableSequence Mapping MutableMapping MutableSet KeysView ItemsView ValuesView".split(): globals()[_n] = _Name(_n, getattr(_a, _n))
AbstractSet = _Name("AbstractSet", _a.Set)
Text = str
IO = TextIO = BinaryIO = _Name("IO")
Awaitable = Coroutine = AsyncIterator = AsyncIterable = AsyncGenerator = _Name("Awaitable")
class TypeVar:
    def __init__(self, name, *c, bound=None, covariant=False, contravariant=False): self.__name__, self.__constraints__, self.__bound__ = name, c, bound
    def __repr__(self): return "~" + self.__name__
    def __or__(self, o): return Union[self, o]
    def __ror__(self, o): return Union[o, self]
class ParamSpec(TypeVar):
    args = kwargs = None
class TypeVarTuple(TypeVar): pass
class _Class(_Name):
    def __repr__(self): return f"{self.__origin__.__module__}.{self._name}"
class Generic:
    __slots__ = ()
    def __class_getitem__(cls, a): return _Of(_Class(cls.__qualname__, cls), a if isinstance(a, tuple) else (a,)) if cls not in (Generic, Protocol) else cls
from abc import ABCMeta as _M
class Protocol(Generic): pass
class SupportsInt(Protocol): _needs_ = ("__int__",)
class SupportsFloat(Protocol): _needs_ = ("__float__",)
class SupportsAbs(Protocol): _needs_ = ("__abs__",)
class SupportsIndex(Protocol): _needs_ = ("__index__",)
class NamedTupleMeta(type):
    def __new__(m, name, bases, ns):
        if not bases: return super().__new__(m, name, bases, ns)
        notes = ns.get("__annotations__", {})
        t = _c.namedtuple(name, list(notes), defaults=[ns[n] for n in notes if n in ns], module=ns.get("__module__"))
        for k, v in ns.items():
            if k not in notes and k not in ("__qualname__", "__dict__", "__weakref__"): setattr(t, k, v)
        t.__annotations__ = notes
        return t
class NamedTuple(metaclass=NamedTupleMeta):
    def __new__(cls, name, fields=(), **kw):
        t = _c.namedtuple(name, [f[0] for f in fields] + list(kw))
        t.__annotations__ = {**dict(fields), **kw}
        return t
class TypedDictMeta(type):
    def __new__(m, name, bases, ns, total=True):
        return super().__new__(m, name, (dict,) if not bases or bases == (dict,) else bases, ns)
    def __call__(cls, *a, **k): return dict(*a, **k)
class TypedDict(metaclass=TypedDictMeta): pass
def NewType(name, t):
    def f(x): return x
    f.__name__ = f.__qualname__ = name
    f.__supertype__ = t
    return f
def cast(t, v): return v
def overload(f): return _over
def _over(*a, **k): raise NotImplementedError("You should not call an overloaded function. A series of @overload-decorated functions outside a stub module should always be followed by an implementation that is not @overload-ed.")
def final(f): return f
def override(f): return f
def no_type_check(f): return f
def runtime_checkable(c):
    c._needs_ = tuple(n for n in c.__dict__ if callable(getattr(c, n)) and n not in ("__init__", "__class_getitem__"))
    return c
def get_type_hints(o, globalns=None, localns=None, include_extras=False):
    def there(notes, names):          # a type may stand there as a text
        names = names if globalns is None else globalns
        return {k: type(None) if v is None else eval(v, names, localns) if isinstance(v, str) else v for k, v in notes.items()}
    if not isinstance(o, type):
        while hasattr(o, "__wrapped__"): o = o.__wrapped__
        return there(getattr(o, "__annotations__", {}), getattr(o, "__globals__", None) or getattr(o, "__dict__", {}))
    r = {}
    for c in reversed(o.__mro__):
        r.update(there(c.__dict__.get("__annotations__", {}), vars(sys.modules[c.__module__]) if c.__module__ in sys.modules else {}))
    return r
def get_origin(t): return getattr(t, "__origin__", None)
def get_args(t): return getattr(t, "__args__", ())
def assert_never(v): raise AssertionError(f"Expected code to be unreachable, but got: {v!r}")
def assert_type(v, t): return v
def reveal_type(v): return v
TYPE_CHECKING = False
