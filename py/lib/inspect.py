"""Looks at functions and classes: which parameters, what is written about them"""
import types as _types
from enum import IntEnum as _IntEnum
class _Empty:
    pass
class _Kind(_IntEnum):
    POSITIONAL_ONLY, POSITIONAL_OR_KEYWORD, VAR_POSITIONAL, KEYWORD_ONLY, VAR_KEYWORD = range(5)
    def __str__(self): return self.name
_Kind.__name__ = _Kind.__qualname__ = "_ParameterKind"
class Parameter:
    empty = _Empty
    POSITIONAL_ONLY, POSITIONAL_OR_KEYWORD, VAR_POSITIONAL, KEYWORD_ONLY, VAR_KEYWORD = _Kind
    def __init__(self, name, kind, *, default=_Empty, annotation=_Empty):
        self.name, self.kind, self.default, self.annotation = name, _Kind(kind), default, annotation
    def __str__(self):
        s = ("", "", "*", "", "**")[self.kind] + self.name
        if self.annotation is not _Empty:
            s += ": " + _type_name(self.annotation)
        if self.default is not _Empty:
            s += (" = " if self.annotation is not _Empty else "=") + repr(self.default)
        return s
    def __repr__(self):
        return f'<Parameter "{self}">'
    def __eq__(self, other):
        return isinstance(other, Parameter) and str(self) == str(other) and self.kind == other.kind
def _type_name(t):
    if isinstance(t, type) and type(t) is not types_alias:
        return t.__qualname__ if t.__module__ in ("builtins", None) else t.__module__ + "." + t.__qualname__
    return repr(t)
types_alias = type(list[int])
class Signature:
    empty = _Empty
    def __init__(self, parameters=None, *, return_annotation=_Empty):
        self.parameters = {p.name: p for p in parameters or ()}
        self.return_annotation = return_annotation
    def __str__(self):
        out, star, only = [], False, False
        for p in self.parameters.values():
            if only and p.kind != 0:
                out.append("/")
            only = p.kind == 0
            if p.kind == 2:
                star = True
            elif p.kind == 3 and not star:
                out.append("*")
                star = True
            out.append(str(p))
        if only:
            out.append("/")
        s = "(" + ", ".join(out) + ")"
        if self.return_annotation is not _Empty:
            s += " -> " + _type_name(self.return_annotation)
        return s
    def __repr__(self):
        return f"<Signature {self}>"
def _of(f):
    code, notes = f.__code__, f.__annotations__
    names, n, k = code.co_varnames, code.co_argcount, code.co_kwonlyargcount
    defaults = f.__defaults__ or ()
    out = []
    for i in range(n):
        d = defaults[i - n + len(defaults)] if i >= n - len(defaults) else _Empty
        out.append(Parameter(names[i], 0 if i < code.co_posonlyargcount else 1, default=d, annotation=notes.get(names[i], _Empty)))
    at = n + k
    if code.co_flags & 4:
        out.append(Parameter(names[at], 2, annotation=notes.get(names[at], _Empty)))
        at += 1
    for name in names[n:n + k]:
        out.append(Parameter(name, 3, default=(f.__kwdefaults__ or {}).get(name, _Empty), annotation=notes.get(name, _Empty)))
    if code.co_flags & 8:
        out.append(Parameter(names[at], 4, annotation=notes.get(names[at], _Empty)))
    return Signature(out, return_annotation=notes.get("return", _Empty))
def signature(f):
    while hasattr(f, "__wrapped__"):
        f = f.__wrapped__
    if isinstance(f, _types.FunctionType):
        return _of(f)
    if isinstance(f, _types.MethodType) and isinstance(f.__func__, _types.FunctionType):
        s = _of(f.__func__)
        s.parameters = dict(list(s.parameters.items())[1:])
        return s
    if isinstance(f, type):
        for m in (f.__init__, f.__new__):
            if isinstance(m, _types.FunctionType):
                s = _of(m)
                s.parameters = dict(list(s.parameters.items())[1:])
                return s
    text = getattr(f, "__text_signature__", None)
    if text is None:
        if callable(f) and not isinstance(f, (type, types_builtin)) and isinstance(getattr(type(f), "__call__", None), _types.FunctionType):
            s = _of(type(f).__call__)
            s.parameters = dict(list(s.parameters.items())[1:])
            return s
        raise ValueError(f"no signature found for builtin {f!r}") if callable(f) else TypeError(f"{f!r} is not a callable object")
    s = Signature()
    kind = 1
    for w in text[1:-1].split(", "):
        if w == "*":
            kind = 3
        elif w[:2] == "**":
            s.parameters[w[2:]] = Parameter(w[2:], 4)
        elif w[:1] == "*":
            s.parameters[w[1:]] = Parameter(w[1:], 2)
            kind = 3
        elif w:
            name, _, d = w.partition("=")
            s.parameters[name] = Parameter(name, kind, default=None if d else _Empty)
    return s
types_builtin = type(len)
def cleandoc(doc):
    lines = doc.expandtabs().split("\n")
    rest = [len(l) - len(l.lstrip()) for l in lines[1:] if l.strip()]
    n = min(rest, default=0)
    lines = [lines[0].lstrip()] + [l[n:] for l in lines[1:]]
    while lines and not lines[-1]:
        lines.pop()
    while lines and not lines[0]:
        del lines[0]
    return "\n".join(lines)
def getdoc(object):
    doc = getattr(object, "__doc__", None)
    return cleandoc(doc) if isinstance(doc, str) else None
def ismodule(object):
    return isinstance(object, _types.ModuleType)
def isclass(object):
    return isinstance(object, type)
def isfunction(object):
    return isinstance(object, _types.FunctionType)
def ismethod(object):
    return isinstance(object, _types.MethodType)
def isbuiltin(object):
    return isinstance(object, types_builtin)
def isroutine(object):
    return isfunction(object) or ismethod(object) or isbuiltin(object) or isinstance(object, type(str.upper))
def isgenerator(object):
    return isinstance(object, _types.GeneratorType)
def isgeneratorfunction(object):
    f = getattr(object, "__func__", object)
    return isfunction(f) and f.__code__.co_flags & 32 != 0
def getmembers(object, predicate=None):
    out = []
    for name in dir(object):
        try:
            v = getattr(object, name)
        except AttributeError:
            continue
        if predicate is None or predicate(v):
            out.append((name, v))
    return out
def getmro(cls):
    return cls.__mro__
def getmodule(object):
    import sys
    return object if ismodule(object) else sys.modules.get(getattr(object, "__module__", None))
