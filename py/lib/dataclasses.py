"""Classes that are mostly data"""
from types import MappingProxyType as _P
class _Missing:
    def __repr__(self): return "<dataclasses._MISSING_TYPE object>"
MISSING = _Missing()
class _KwOnly: pass
KW_ONLY = _KwOnly()
class FrozenInstanceError(AttributeError): pass
class Field:
    def __init__(self, default, default_factory, init, repr, hash, compare, metadata, kw_only):
        self.name = self.type = None
        self.default, self.default_factory, self.init, self.repr, self.hash, self.compare, self.kw_only = default, default_factory, init, repr, hash, compare, kw_only
        self.metadata = _P(metadata or {})
    def __repr__(self): return f"Field(name={self.name!r},type={self.type!r},default={self.default!r},default_factory={self.default_factory!r},init={self.init},repr={self.repr},hash={self.hash},compare={self.compare},metadata={self.metadata},kw_only={self.kw_only})"
def field(*, default=MISSING, default_factory=MISSING, init=True, repr=True, hash=None, compare=True, metadata=None, kw_only=MISSING):
    if default is not MISSING and default_factory is not MISSING: raise ValueError("cannot specify both default and default_factory")
    return Field(default, default_factory, init, repr, hash, compare, metadata, kw_only)
class InitVar:
    def __init__(self, type): self.type = type
    def __class_getitem__(cls, t): return cls(t)
def _is_kind(t, name): return t is name or isinstance(t, str) and (name in t)
def dataclass(cls=None, /, *, init=True, repr=True, eq=True, order=False, unsafe_hash=False, frozen=False, match_args=True, kw_only=False, slots=False, weakref_slot=False):
    if cls is None: return lambda c: _make(c, init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots)
    return _make(cls, init, repr, eq, order, unsafe_hash, frozen, match_args, kw_only, slots)
def _make(cls, init, rep, eq, order, unsafe_hash, frozen, match_args, kw_only, slots):
    fields = {}
    extra = {}
    old_frozen = None
    for b in cls.__mro__[-1:0:-1]:
        f = b.__dict__.get("__dataclass_fields__")
        if f:
            fields.update(f)
            extra.update(b.__dict__.get("__dataclass_extra__", {}))
            old_frozen = b.__dict__["__dataclass_params__"][5]
    if old_frozen is True and not frozen: raise TypeError("cannot inherit non-frozen dataclass from a frozen one")
    if old_frozen is False and frozen: raise TypeError("cannot inherit frozen dataclass from a non-frozen one")
    kw = kw_only
    notes = cls.__dict__.get("__annotations__", {})
    order_of = list(fields) + [n for n in extra if n not in fields]
    for n, t in notes.items():
        if t is KW_ONLY or t == "KW_ONLY":
            kw = True
            continue
        if getattr(t, "__origin__", None) is _classvar() or t is _classvar() or isinstance(t, str) and t.startswith(("ClassVar", "typing.ClassVar")): continue
        d = cls.__dict__.get(n, MISSING)
        f = d if isinstance(d, Field) else Field(d, MISSING, True, True, None, True, None, MISSING)
        f.name, f.type = n, t
        if f.kw_only is MISSING: f.kw_only = kw
        if isinstance(f.default, (list, dict, set)): raise ValueError(f"mutable default {type(f.default)} for field {n} is not allowed: use default_factory")
        if isinstance(d, Field):
            if f.default is MISSING: delattr(cls, n)
            else: setattr(cls, n, f.default)
        if n not in order_of: order_of.append(n)
        if isinstance(t, InitVar) or t is InitVar:
            extra[n] = f
        else: fields[n] = f
    for n, v in list(cls.__dict__.items()):
        if isinstance(v, Field) and n not in notes: raise TypeError(f"{n!r} is a field but has no type annotation")
    cls.__dataclass_fields__ = fields
    cls.__dataclass_extra__ = extra
    cls.__dataclass_params__ = (init, rep, eq, order, unsafe_hash, frozen)
    allf = [extra.get(n) or fields[n] for n in order_of]
    def put(name, args, body, space):
        exec(f"def {name}({args}):\n" + "\n".join("    " + l for l in body), space)
        g = space[name]
        g.__qualname__ = f"{cls.__qualname__}.{name}"
        g.__module__ = cls.__module__
        setattr(cls, name, g)
    if init:
        space = {"_S": object.__setattr__, "_M": MISSING}
        first, later, body = ["self"], [], []
        had = None
        for f in allf:
            n = f.name
            if f.init:
                text = n
                if f.default is not MISSING:
                    space["_d_" + n] = f.default
                    text += f"=_d_{n}"
                elif f.default_factory is not MISSING: text += "=_M"
                elif had and not f.kw_only: raise TypeError(f"non-default argument {n!r} follows default argument {had!r}" if True else "")
                if "=" in text and not f.kw_only: had = had or n
                (later if f.kw_only else first).append(text)
            if n in extra: continue
            v = n if f.init else None
            if f.default_factory is not MISSING:
                space["_f_" + n] = f.default_factory
                v = f"_f_{n}() if {n} is _M else {n}" if f.init else f"_f_{n}()"
            if v is not None: body.append(f"_S(self, {n!r}, {v})" if frozen else f"self.{n} = {v}")
        if hasattr(cls, "__post_init__"): body.append("self.__post_init__(" + ", ".join(n for n in order_of if n in extra) + ")")
        put("__init__", ", ".join(first + (["*"] + later if later else [])), body or ["pass"], space)
        cls.__init__.__annotations__ = {**{f.name: f.type for f in allf if f.init}, "return": None}
    shown = [f.name for f in fields.values() if f.repr]
    if rep and "__repr__" not in cls.__dict__:
        busy = set()
        def __repr__(self):
            if id(self) in busy: return "..."
            busy.add(id(self))
            try: return self.__class__.__qualname__ + "(" + ", ".join(f"{n}={getattr(self, n)!r}" for n in shown) + ")"
            finally: busy.discard(id(self))
        __repr__.__qualname__ = f"{cls.__qualname__}.__repr__"
        cls.__repr__ = __repr__
    same = [f.name for f in fields.values() if f.compare]
    key = "(" + "".join(f"{{0}}.{n}, " for n in same) + ")"
    if eq and "__eq__" not in cls.__dict__:
        put("__eq__", "self, other", ["if other.__class__ is self.__class__: return " + key.replace("{0}", "self") + " == " + key.replace("{0}", "other"), "return NotImplemented"], {})
    if order:
        if not eq: raise ValueError("eq must be true if order is true")
        for n, s in (("__lt__", "<"), ("__le__", "<="), ("__gt__", ">"), ("__ge__", ">=")):
            if n in cls.__dict__: raise TypeError(f"Cannot overwrite attribute {n} in class {cls.__name__}. Consider using functools.total_ordering")
            put(n, "self, other", [f"if other.__class__ is self.__class__: return " + key.replace("{0}", "self") + f" {s} " + key.replace("{0}", "other"), "return NotImplemented"], {})
    if unsafe_hash or eq and frozen:
        if "__hash__" not in cls.__dict__ or cls.__dict__["__hash__"] is None:
            put("__hash__", "self", ["return hash((" + "".join(f"self.{f.name}, " for f in fields.values() if (f.compare if f.hash is None else f.hash)) + "))"], {})
    elif eq and "__hash__" not in cls.__dict__: cls.__hash__ = None
    if frozen:
        def __setattr__(self, n, v): raise FrozenInstanceError(f"cannot assign to field {n!r}")
        def __delattr__(self, n): raise FrozenInstanceError(f"cannot delete field {n!r}")
        cls.__setattr__, cls.__delattr__ = __setattr__, __delattr__
    if match_args and "__match_args__" not in cls.__dict__: cls.__match_args__ = tuple(f.name for f in allf if f.init and not f.kw_only)
    if cls.__doc__ is None:
        cls.__doc__ = cls.__name__ + "(" + ", ".join(f"{f.name}: {getattr(f.type, '__name__', f.type)}" + ("" if f.default is MISSING else f" = {f.default!r}") for f in allf if f.init) + ")"
    if slots:
        ns = {k: v for k, v in cls.__dict__.items() if k not in fields and k not in ("__dict__", "__weakref__")}
        ns["__slots__"] = tuple(n for n in fields if not any(n in b.__dict__.get("__slots__", ()) for b in cls.__mro__[1:]))
        q = cls.__qualname__
        cls = type(cls)(cls.__name__, cls.__bases__, ns)
        cls.__qualname__ = q
    def __replace__(self, /, **kw): return replace(self, **kw)
    cls.__replace__ = __replace__
    return cls
def _classvar():
    import sys
    t = sys.modules.get("typing")
    return t.ClassVar if t else _KwOnly
def fields(c):
    f = getattr(c, "__dataclass_fields__", None)
    if f is None: raise TypeError("must be called with a dataclass type or instance")
    return tuple(f.values())
def is_dataclass(o): return hasattr(o if isinstance(o, type) else type(o), "__dataclass_fields__")
def _in(v, f):
    if is_dataclass(v) and not isinstance(v, type): return f(v)
    if isinstance(v, tuple) and hasattr(v, "_fields"): return type(v)(*[_in(x, f) for x in v])
    if isinstance(v, (list, tuple)): return type(v)(_in(x, f) for x in v)
    if isinstance(v, dict): return type(v)((_in(k, f), _in(x, f)) for k, x in v.items())
    import copy
    return copy.deepcopy(v)
def asdict(o, *, dict_factory=dict):
    if not is_dataclass(o) or isinstance(o, type): raise TypeError("asdict() should be called on dataclass instances")
    def go(o): return dict_factory([(f.name, _in(getattr(o, f.name), go)) for f in fields(o)])
    return go(o)
def astuple(o, *, tuple_factory=tuple):
    if not is_dataclass(o) or isinstance(o, type): raise TypeError("astuple() should be called on dataclass instances")
    def go(o): return tuple_factory([_in(getattr(o, f.name), go) for f in fields(o)])
    return go(o)
def replace(o, /, **kw):
    if not is_dataclass(o) or isinstance(o, type): raise TypeError("replace() should be called on dataclass instances")
    for f in fields(o):
        if not f.init:
            if f.name in kw: raise ValueError(f"field {f.name} is declared with init=False, it cannot be specified with replace()")
            continue
        if f.name not in kw: kw[f.name] = getattr(o, f.name)
    return o.__class__(**kw)
def make_dataclass(name, flds, *, bases=(), namespace=None, **kw):
    ns = dict(namespace or {})
    notes = {}
    for f in flds:
        if isinstance(f, str): notes[f] = "typing.Any"
        else:
            notes[f[0]] = f[1]
            if len(f) == 3: ns[f[0]] = f[2]
    ns["__annotations__"] = notes
    return dataclass(type(name, bases, ns), **kw)
