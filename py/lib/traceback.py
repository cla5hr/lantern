"""Text of tracebacks"""
import sys as _s
from _traceback import text as _text, frames as _frames
from collections import namedtuple as _nt
_same = object()
def _exc(exc, value):
    if value is _same: return exc if isinstance(exc, BaseException) or exc is None else _s.exception()
    return value
def format_exception(exc=_same, /, value=_same, tb=_same, limit=None, chain=True):
    e = _s.exception() if exc is _same else _exc(exc, value)
    if e is None: return ["NoneType: None\n"]
    return _text(e).splitlines(True)
def format_exception_only(exc=_same, /, value=_same):
    e = _exc(exc, value)
    return _text(e, True).splitlines(True) if isinstance(e, SyntaxError) else [_text(e, True)]
def print_exception(exc=_same, /, value=_same, tb=_same, limit=None, file=None, chain=True):
    print("".join(format_exception(exc, value, tb)), file=file or _s.stderr, end="")
def print_exc(limit=None, file=None, chain=True): print("".join(format_exception()), file=file or _s.stderr, end="")
def format_exc(limit=None, chain=True): return "".join(format_exception())
class FrameSummary(_nt("FrameSummary", "filename lineno name line")):
    def __repr__(self): return f"<FrameSummary file {self.filename}, line {self.lineno} in {self.name}>"
class StackSummary(list):
    def format(self): return [f'  File "{f.filename}", line {f.lineno}, in {f.name}\n' + (f"    {f.line.strip()}\n" if f.line else "") for f in self]
def extract_tb(tb, limit=None): return StackSummary(FrameSummary(*f) for f in _frames(tb))
def format_tb(tb, limit=None): return extract_tb(tb).format()
def print_tb(tb, limit=None, file=None): print("".join(format_tb(tb)), file=file or _s.stderr, end="")
def format_list(l): return StackSummary(FrameSummary(*f) for f in l).format()
def format_stack(f=None, limit=None): return []
def print_stack(f=None, limit=None, file=None): pass
