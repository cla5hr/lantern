"""Enumerations"""
class auto:
    def __init__(self, value=None): self.value = value
class _Space(dict):
    def __init__(self, name):
        super().__init__()
        self.members = []
        self.last = []
        self.ignore = ()
        self.cls = name
    def __setitem__(self, k, v):
        if k == "_ignore_":
            self.ignore = v.replace(",", " ").split() if isinstance(v, str) else list(v)
            return
        if k[:1] == "_" and (k[-1:] == "_" or k.startswith("_" + self.cls + "__")) or k in self.ignore or isinstance(v, (type(auto.__init__), property, staticmethod, classmethod, member_no)) or hasattr(v, "__get__") and not isinstance(v, member):
            if k in self.members: raise TypeError(f"{k!r} already defined as {self[k]!r}")
            if isinstance(v, member_no): v = v.value
        else:
            if k in self.members: raise TypeError(f"{k!r} already defined as {self[k]!r}")
            if isinstance(v, member): v = v.value
            if isinstance(v, auto): v = self.next(k)
            elif isinstance(v, tuple) and any(isinstance(x, auto) for x in v): v = tuple(self.next(k) if isinstance(x, auto) else x for x in v)
            self.members.append(k)
            self.last.append(v)
        super().__setitem__(k, v)
    def next(self, name):
        f = self.get("_generate_next_value_")
        if f is None: f = self.base._generate_next_value_ if self.base is not None else None
        if isinstance(f, staticmethod): f = f.__func__
        return f(name, 1, len(self.last), self.last[:])
class member:
    def __init__(self, value): self.value = value
class member_no:
    def __init__(self, value): self.value = value
nonmember = member_no
class EnumType(type):
    @classmethod
    def __prepare__(m, name, bases, **kw):
        s = _Space(name)
        s.base = next((b for b in bases if isinstance(b, EnumType)), None)
        return s
    def __new__(m, name, bases, ns, *, boundary=None, **kw):
        names = ns.members
        values = [(n, ns[n]) for n in names]
        plain = {k: v for k, v in ns.items() if k not in names}
        for b in bases:
            if isinstance(b, EnumType) and b._member_map_: raise TypeError(f"<enum {name!r}> cannot extend {b!r}")
        make = plain.pop("__new__", None)
        if make is not None: plain["_make_"] = make
        c = super().__new__(m, name, bases, plain, **kw)
        type.__setattr__(c, "_member_map_", {})
        type.__setattr__(c, "_value2member_map_", {})
        type.__setattr__(c, "_member_names_", [])
        base = next((b for b in c.__mro__ if b in (int, str, float, tuple, bytes) or not isinstance(b, EnumType) and b is not object and "__new__" in b.__dict__), None)
        make = getattr(c, "_make_", None)
        if isinstance(make, staticmethod): make = make.__func__
        for n, v in values:
            a = v if isinstance(v, tuple) else (v,)
            if make is not None: o = make(c, *a)
            elif base is not None: o = base.__new__(c, *a)
            else: o = object.__new__(c)
            if not hasattr(o, "_value_"):
                o._value_ = v if base is None or base is tuple or make is not None else base(*a)
            old = None
            for x in c._member_map_.values():
                if x._value_ == o._value_ and type(x._value_) == type(o._value_) or x._value_ == o._value_:
                    old = x
                    break
            if old is None or getattr(c, "_flag_", False) and False:
                o._name_ = n
                o.__objclass__ = c
                o._sort_order_ = len(c._member_names_)
                i = c.__dict__.get("__init__") or next((b.__dict__["__init__"] for b in c.__mro__ if isinstance(b, EnumType) and "__init__" in b.__dict__ and b is not Enum), None) if Enum is not None else None
                if i is not None: i(o, *a)
                f = getattr(c, "_flag_", False)
                if not f or isinstance(o._value_, int) and o._value_ & (o._value_ - 1) == 0 and o._value_ != 0: c._member_names_.append(n)
                c._member_map_[n] = o
                try: c._value2member_map_[o._value_] = o
                except TypeError: pass
            else: c._member_map_[n] = o = old
            type.__setattr__(c, n, o)
        return c
    def __call__(cls, value, names=None, *more, module=None, start=1, **kw):
        if names is None and cls._member_map_ or names is None and not more and cls not in (Enum, IntEnum, Flag, IntFlag, StrEnum): return cls._find(value if not more else (value, *more))
        if names is None: raise TypeError(f"{cls.__name__}.__call__() missing 1 required positional argument: 'names'") if False else ValueError(f"{value!r} is not a valid {cls.__qualname__}")
        s = cls.__class__.__prepare__(value, (cls,))
        if isinstance(names, str): names = names.replace(",", " ").split()
        if isinstance(names, dict): names = names.items()
        for i, n in enumerate(names):
            if isinstance(n, str): s[n] = s.next(n) if start == 1 else start + i
            else: s[n[0]] = n[1]
        return cls.__class__(value, (cls,), s)
    def _find(cls, value):
        if type(value) is cls: return value
        try:
            if value in cls._value2member_map_: return cls._value2member_map_[value]
        except TypeError:
            for m in cls._member_map_.values():
                if m._value_ == value: return m
        r = cls._missing_(value)
        if isinstance(r, cls): return r
        if r is None: raise ValueError(f"{value!r} is not a valid {cls.__qualname__}")
        raise TypeError(f"error in {cls.__name__}._missing_: returned {r!r} instead of None or a valid member")
    def __iter__(cls): return (cls._member_map_[n] for n in cls._member_names_)
    def __reversed__(cls): return (cls._member_map_[n] for n in reversed(cls._member_names_))
    def __len__(cls): return len(cls._member_names_)
    def __bool__(cls): return True
    def __getitem__(cls, name): return cls._member_map_[name]
    def __contains__(cls, v):
        if isinstance(v, cls): return True
        return any(m._value_ == v for m in cls._member_map_.values())
    def __repr__(cls): return f"<flag {cls.__name__!r}>" if getattr(cls, "_flag_", False) else f"<enum {cls.__name__!r}>"
    __str__ = __repr__
    def __setattr__(cls, n, v):
        if n in cls.__dict__.get("_member_map_", {}): raise AttributeError(f"cannot reassign member {n!r}")
        super().__setattr__(n, v)
    def __delattr__(cls, n):
        if n in cls.__dict__.get("_member_map_", {}): raise AttributeError(f"{cls.__name__!r} cannot delete member {n!r}.")
        super().__delattr__(n)
    @property
    def __members__(cls): return dict(cls._member_map_)
EnumMeta = EnumType
Enum = None
class Enum(metaclass=EnumType):
    @staticmethod
    def _generate_next_value_(name, start, count, last):
        if not last: return start
        try: return max(last) + 1
        except TypeError: raise TypeError("unable to sort non-numeric values") from None
    @classmethod
    def _missing_(cls, value): return None
    @property
    def name(self): return self._name_
    @property
    def value(self): return self._value_
    def __repr__(self): return f"<{self.__class__.__name__}.{self._name_}: {self._value_!r}>"
    def __str__(self): return f"{self.__class__.__name__}.{self._name_}"
    def __format__(self, spec): return str.__format__(str(self), spec)
    def __hash__(self): return hash(self._name_)
    def __dir__(self): return ["name", "value"]
    def __reduce_ex__(self, p): return self.__class__, (self._value_,)
    def __copy__(self): return self
    def __deepcopy__(self, memo): return self
class ReprEnum(Enum): pass
class IntEnum(int, ReprEnum):
    __str__ = int.__repr__
    __format__ = int.__format__
    __hash__ = int.__hash__
class StrEnum(str, ReprEnum):
    @staticmethod
    def _generate_next_value_(name, start, count, last): return name.lower()
    __str__ = str.__str__
    __format__ = str.__format__
    __hash__ = str.__hash__
def _bits(n):
    while n:
        b = n & -n
        yield b
        n ^= b
class Flag(Enum):
    _flag_ = True
    @staticmethod
    def _generate_next_value_(name, start, count, last):
        return 1 << max(v.bit_length() for v in last) if last else start
    @classmethod
    def _missing_(cls, value):
        if not isinstance(value, int): return None
        every = 0
        for m in cls._member_map_.values(): every |= m._value_
        if value < 0: value &= every
        if value & ~every and not issubclass(cls, int):
            raise ValueError(f"{cls!r} invalid value {value}\n    given {format(value, '#b').replace('0b', '0b0 ')}\n  allowed {format(every, '#b').replace('0b', '0b0 ')}")
        o = int.__new__(cls, value) if issubclass(cls, int) else object.__new__(cls)
        o._value_ = value
        names = [m._name_ for m in cls if m._value_ & value]
        o._name_ = "|".join(names) or None
        cls._value2member_map_[value] = o
        return o
    def __or__(self, o):
        v = self._num(o)
        return NotImplemented if v is None else self.__class__(self._value_ | v)
    def __and__(self, o):
        v = self._num(o)
        return NotImplemented if v is None else self.__class__(self._value_ & v)
    def __xor__(self, o):
        v = self._num(o)
        return NotImplemented if v is None else self.__class__(self._value_ ^ v)
    __ror__, __rand__, __rxor__ = __or__, __and__, __xor__
    def _num(self, o):
        if isinstance(o, self.__class__): return o._value_
        return o if isinstance(self, int) and isinstance(o, int) else None
    def __invert__(self):
        every = 0
        for m in self.__class__._member_map_.values(): every |= m._value_
        return self.__class__(every & ~self._value_)
    def __contains__(self, o):
        if not isinstance(o, self.__class__): raise TypeError(f"unsupported operand type(s) for 'in': {type(o).__qualname__!r} and {self.__class__.__qualname__!r}")
        return o._value_ & self._value_ == o._value_
    def __iter__(self): return (m for m in self.__class__ if m._value_ & self._value_)
    def __len__(self): return self._value_.bit_count()
    def __bool__(self): return bool(self._value_)
    def __repr__(self): return f"<{self.__class__.__name__}: {self._value_}>" if self._name_ is None else f"<{self.__class__.__name__}.{self._name_}: {self._value_}>"
    def __str__(self): return f"{self.__class__.__name__}({self._value_})" if self._name_ is None else f"{self.__class__.__name__}.{self._name_}"
    def __hash__(self): return hash(self._value_)
class IntFlag(int, Flag):
    __str__ = int.__repr__
    __format__ = int.__format__
class EnumCheck(StrEnum):
    CONTINUOUS = "no skipped integer values"
    NAMED_FLAGS = "multi-flag aliases may not contain unnamed flags"
    UNIQUE = "one name per value"
CONTINUOUS, NAMED_FLAGS, UNIQUE = EnumCheck
def unique(c):
    twice = [f"{n} -> {m._name_}" for n, m in c._member_map_.items() if n != m._name_]
    if twice: raise ValueError(f"duplicate values found in {c!r}: {', '.join(twice)}")
    return c
def verify(*checks): return lambda c: unique(c) if UNIQUE in checks else c
def global_enum(c, *a): return c
property_ = property
