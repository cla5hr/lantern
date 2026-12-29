"""How long small pieces of a program take"""
from time import perf_counter as default_timer
default_number, default_repeat = 1000000, 5
class Timer:
    def __init__(self, stmt="pass", setup="pass", timer=default_timer, globals=None):
        self.timer, self._names = timer, {} if globals is None else globals
        self._run, self._setup = self._made(stmt), self._made(setup)
    def _made(self, what):
        if callable(what):
            return what
        if not isinstance(what, str):
            raise ValueError("stmt is neither a string nor callable")
        code = compile(what, "<timeit-src>", "exec")
        return lambda: exec(code, self._names)
    def timeit(self, number=default_number):
        self._setup()
        run, turns, start = self._run, range(number), self.timer()
        for i in turns:
            run()
        return self.timer() - start
    def repeat(self, repeat=default_repeat, number=default_number): return [self.timeit(number) for i in range(repeat)]
    def autorange(self, callback=None):
        n = 1
        while True:
            for k in 1, 2, 5:
                t = self.timeit(n * k)
                if callback:
                    callback(n * k, t)
                if t >= 0.2:
                    return n * k, t
            n *= 10
def timeit(stmt="pass", setup="pass", timer=default_timer, number=default_number, globals=None): return Timer(stmt, setup, timer, globals).timeit(number)
def repeat(stmt="pass", setup="pass", timer=default_timer, repeat=default_repeat, number=default_number, globals=None): return Timer(stmt, setup, timer, globals).repeat(repeat, number)
__all__ = ["Timer", "timeit", "repeat", "default_timer"]
