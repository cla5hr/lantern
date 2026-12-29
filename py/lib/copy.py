"""Copies"""
class Error(Exception): pass
error = Error
import types as _t
_same = (type(None), type(...), type(NotImplemented), int, float, bool, str, bytes, type, range, _t.FunctionType, _t.BuiltinFunctionType, _t.ModuleType)
def copy(x):
    t = type(x)
    if t in _same or isinstance(x, type) or t in (tuple, frozenset): return x
    if t in (list, dict, set, bytearray): return x.copy()
    f = getattr(t, "__copy__", None)
    if f is not None: return f(x)
    return _again(x, lambda v: v)
def _again(x, part, memo=None):
    t = type(x)
    if isinstance(x, _t.GeneratorType): raise TypeError("cannot pickle 'generator' object")
    if isinstance(x, tuple): y = tuple.__new__(t, [part(v) for v in x])
    elif isinstance(x, frozenset): y = frozenset.__new__(t, [part(v) for v in x])
    elif isinstance(x, (str, int, float, bytes)): y = t.__new__(t, x)
    else: y = t.__new__(t)
    if memo is not None: memo[id(x)] = y
    if isinstance(x, BaseException): y.args = tuple(part(v) for v in x.args)
    if isinstance(x, list): list.extend(y, [part(v) for v in x])
    elif isinstance(x, dict):
        if hasattr(x, "default_factory"): y.default_factory = x.default_factory
        for k, v in dict.items(x): dict.__setitem__(y, part(k), part(v))
    elif isinstance(x, set): set.update(y, [part(v) for v in x])
    elif hasattr(x, "maxlen") and hasattr(x, "appendleft"):
        y = t([part(v) for v in x], x.maxlen)
        if memo is not None: memo[id(x)] = y
    d = getattr(x, "__dict__", None)
    if d:
        for k, v in list(d.items()): y.__dict__[k] = part(v)
    for c in t.__mro__:
        names = c.__dict__.get("__slots__", ())
        for n in (names,) if isinstance(names, str) else names:
            if n not in ("__dict__", "__weakref__") and hasattr(x, n): object.__setattr__(y, n, part(getattr(x, n)))
    return y
def deepcopy(x, memo=None):
    t = type(x)
    if t in _same or isinstance(x, type): return x
    if memo is None: memo = {}
    i = id(x)
    if i in memo: return memo[i]
    f = getattr(t, "__deepcopy__", None)
    if f is not None: y = f(x, memo)
    elif t is list:
        y = memo[i] = []
        for v in x: y.append(deepcopy(v, memo))
    elif t is dict:
        y = memo[i] = {}
        for k, v in x.items(): y[deepcopy(k, memo)] = deepcopy(v, memo)
    elif t is tuple:
        y = tuple([deepcopy(v, memo) for v in x])
        if i in memo: return memo[i]
        if all(a is b for a, b in zip(x, y)): y = x
    elif t in (_t.MethodType,): y = x
    else: y = _again(x, lambda v: deepcopy(v, memo), memo)
    memo[i] = y
    memo.setdefault("keep", []).append(x)
    return y
def replace(x, /, **kw): return x.__replace__(**kw)
