"""Warnings"""
import sys as _s
from _traceback import quiet as _quiet
from linecache import getline as _line
filters = []
_seen = set()
_log = None
def simplefilter(action, category=Warning, lineno=0, append=False): _add((action, None, category, None, lineno), append)
def filterwarnings(action, message="", category=Warning, module="", lineno=0, append=False):
    import re
    _add((action, re.compile(message, re.I) if message else None, category, re.compile(module) if module else None, lineno), append)
def _add(f, append):
    if f[0] not in ("error", "ignore", "always", "default", "module", "once"): raise ValueError(f"invalid action: {f[0]!r}")
    if f in filters: filters.remove(f)
    filters.append(f) if append else filters.insert(0, f)
    _seen.clear()
    _quiet(any(f[0] == "ignore" and f[2] in (Warning, SyntaxWarning) and f[1] is None for f in filters[:1]))
def resetwarnings():
    filters.clear()
    _quiet(False)
def formatwarning(message, category, filename, lineno, line=None):
    line = (_line(filename, lineno) if line is None else line).strip()
    return f"{filename}:{lineno}: {category.__name__}: {message}\n" + (f"  {line}\n" if line else "")
def showwarning(message, category, filename, lineno, file=None, line=None): print(formatwarning(message, category, filename, lineno, line), end="", file=file or _s.stderr)
class WarningMessage:
    def __init__(self, message, category, filename, lineno, file=None, line=None, source=None): self.message, self.category, self.filename, self.lineno, self.file, self.line, self.source = message, category, filename, lineno, file, line, source
    def __str__(self): return f"{{message : {self.message!r}, category : {self.category.__name__!r}, filename : {self.filename!r}, lineno : {self.lineno}, line : {self.line!r}}}"
def warn(message, category=None, stacklevel=1, source=None):
    if isinstance(message, Warning): category = type(message)
    elif category is None: category = UserWarning
    elif not (isinstance(category, type) and issubclass(category, Warning)): raise TypeError(f"category must be a Warning subclass, not '{type(category).__name__}'")
    try: f = _s._getframe(max(stacklevel, 1))
    except ValueError: f = _s._getframe(1)
    warn_explicit(message, category, f.f_code.co_filename, f.f_lineno, f.f_globals.get("__name__", ""))
def warn_explicit(message, category, filename, lineno, module=None, registry=None, module_globals=None, source=None):
    text = str(message)
    if not isinstance(message, Warning): message = category(message)
    for action, m, c, mo, n in filters:
        if (m is None or m.match(text)) and issubclass(category, c) and (mo is None or mo.match(module or "")) and n in (0, lineno): break
    else: action = "ignore" if issubclass(category, (PendingDeprecationWarning, ImportWarning, ResourceWarning)) or category is DeprecationWarning and module != "__main__" else "default"
    if action == "ignore": return
    if action == "error": raise message
    key = (text, category) if action == "once" else (text, category, filename) if action == "module" else (text, category, filename, lineno)
    if action != "always":
        if key in _seen: return
        _seen.add(key)
    if _log is not None: _log.append(WarningMessage(message, category, filename, lineno))
    else: showwarning(message, category, filename, lineno)
class catch_warnings:
    def __init__(self, *, record=False, module=None, action=None, category=Warning, lineno=0, append=False): self.record, self.args = record, action and (action, category, lineno, append)
    def __enter__(self):
        global _log
        self.old = filters[:], _log
        if self.record: _log = []
        if self.args: simplefilter(*self.args)
        _seen.clear()
        return _log if self.record else None
    def __exit__(self, *a):
        global _log
        filters[:], _log = self.old
def deprecated(text, /, *, category=DeprecationWarning, stacklevel=1):
    def deco(f):
        from functools import wraps
        @wraps(f)
        def g(*a, **k):
            warn(text, category, stacklevel + 1)
            return f(*a, **k)
        return g
    return deco
for _w in getattr(_s, "warnoptions", ()):
    _p = _w.split(":")
    if _p[0] in ("error", "ignore", "always", "default", "module", "once"): simplefilter(_p[0], getattr(__import__("builtins"), _p[2], Warning) if len(_p) > 2 and _p[2] else Warning)
