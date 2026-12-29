"""Helpers for the with statement"""
from functools import wraps as _wraps
class AbstractContextManager:
    def __enter__(self): return self
    def __exit__(self, t, v, tb): return None
class ContextDecorator:
    def __call__(self, f):
        @_wraps(f)
        def g(*a, **k):
            with self._again() if hasattr(self, "_again") else self:
                return f(*a, **k)
        return g
class _Gen(ContextDecorator, AbstractContextManager):
    def __init__(self, f, a, k):
        self.f, self.a, self.k = f, a, k
        self.gen = f(*a, **k)
        self.__doc__ = f.__doc__
    def _again(self): return self.__class__(self.f, self.a, self.k)
    def __enter__(self):
        try: return next(self.gen)
        except StopIteration: raise RuntimeError("generator didn't yield") from None
    def __exit__(self, t, v, tb):
        if t is None:
            try: next(self.gen)
            except StopIteration: return False
            try: raise RuntimeError("generator didn't stop")
            finally: self.gen.close()
        if v is None: v = t()
        try: self.gen.throw(v)
        except StopIteration as e: return e is not v
        except RuntimeError as e:
            if e is v: return False
            if isinstance(v, StopIteration) and e.__cause__ is v: return False
            raise
        except BaseException as e:
            if e is not v: raise
            return False
        try: raise RuntimeError("generator didn't stop after throw()")
        finally: self.gen.close()
def contextmanager(f):
    @_wraps(f)
    def g(*a, **k): return _Gen(f, a, k)
    return g
class closing(AbstractContextManager):
    def __init__(self, thing): self.thing = thing
    def __enter__(self): return self.thing
    def __exit__(self, *a): self.thing.close()
class suppress(AbstractContextManager):
    def __init__(self, *kinds): self.kinds = kinds
    def __enter__(self): pass
    def __exit__(self, t, v, tb): return t is not None and issubclass(t, self.kinds)
class nullcontext(AbstractContextManager):
    def __init__(self, result=None): self.result = result
    def __enter__(self): return self.result
class _Redirect(AbstractContextManager):
    def __init__(self, new):
        self.new = new
        self.old = []
    def __enter__(self):
        import sys
        self.old.append(getattr(sys, self.which))
        setattr(sys, self.which, self.new)
        return self.new
    def __exit__(self, *a):
        import sys
        setattr(sys, self.which, self.old.pop())
class redirect_stdout(_Redirect): which = "stdout"
class redirect_stderr(_Redirect): which = "stderr"
class ExitStack(AbstractContextManager):
    def __init__(self): self.todo = []
    def push(self, f):
        self.todo.append(f.__exit__ if hasattr(f, "__exit__") else f)
        return f
    def callback(self, f, /, *a, **k):
        self.todo.append(lambda *e: f(*a, **k) and None)
        return f
    def enter_context(self, cm):
        r = cm.__enter__()
        self.todo.append(cm.__exit__)
        return r
    def pop_all(self):
        n = type(self)()
        n.todo, self.todo = self.todo, []
        return n
    def close(self): self.__exit__(None, None, None)
    def __exit__(self, t, v, tb):
        first = v
        while self.todo:
            f = self.todo.pop()
            try:
                if f(type(v) if v is not None else None, v, tb): v = None
            except BaseException as e: v = e
        if v is not None and v is not first: raise v
        return first is not None and v is None
