"""Numbers as fractions"""
from math import gcd as _gcd
import re as _re
_FORM = _re.compile(r"\s*([-+]?)(\d[\d_]*)?(?:/(\d[\d_]*)|(?:\.(\d*))?(?:[eE]([-+]?\d+))?)\s*\Z")
class Fraction:
    __slots__ = ("_n", "_d")
    def __new__(cls, numerator=0, denominator=None):
        o = object.__new__(cls)
        n, d = numerator, 1 if denominator is None else denominator
        if isinstance(n, str) and denominator is None:
            m = _FORM.match(n)
            if m is None or m[2] is None and not m[4]: raise ValueError(f"Invalid literal for Fraction: {n!r}")
            v = int(m[2] or 0)
            if m[3]: d = int(m[3])
            else:
                f = m[4] or ""
                v = v * 10 ** len(f) + int(f or 0)
                d = 10 ** len(f)
                e = int(m[5] or 0)
                if e >= 0: v *= 10 ** e
                else: d *= 10 ** -e
            n = -v if m[1] == "-" else v
        elif isinstance(n, float) and denominator is None: n, d = n.as_integer_ratio()
        elif isinstance(n, (int, Fraction)) and isinstance(d, (int, Fraction)):
            a, b, x, y = n.numerator, n.denominator, d.numerator, d.denominator
            n, d = a * y, b * x
        elif denominator is None: raise TypeError("argument should be a string or a Rational instance")
        else: raise TypeError("both arguments should be Rational instances")
        if d == 0: raise ZeroDivisionError(f"Fraction({n}, 0)")
        g = _gcd(n, d)
        if d < 0: g = -g
        o._n, o._d = n // g, d // g
        return o
    @classmethod
    def from_float(cls, f): return cls(f)
    numerator = property(lambda s: s._n)
    denominator = property(lambda s: s._d)
    def as_integer_ratio(self): return self._n, self._d
    def is_integer(self): return self._d == 1
    def limit_denominator(self, most=1000000):
        if most < 1: raise ValueError("max_denominator should be at least 1")
        if self._d <= most: return Fraction(self)
        a, b, c, e = 0, 1, 1, 0
        n, d = self._n, self._d
        while True:
            q = n // d
            g = a + q * c
            h = b + q * e
            if h > most: break
            a, b, c, e = c, e, g, h
            n, d = d, n - q * d
        k = (most - b) // e
        x, y = Fraction(a + k * c, b + k * e), Fraction(c, e)
        return y if abs(y - self) <= abs(x - self) else x
    def __repr__(self): return f"{self.__class__.__name__}({self._n}, {self._d})"
    def __str__(self): return str(self._n) if self._d == 1 else f"{self._n}/{self._d}"
    def __format__(self, spec): return format(str(self) if not spec or spec[-1] not in "feg%FEG" else float(self), spec)
    def _do(self, o, f, g, back=False):
        if isinstance(o, int): o = Fraction(o)
        if isinstance(o, Fraction): return f(o, self) if back else f(self, o)
        if isinstance(o, float): return g(o, float(self)) if back else g(float(self), o)
        return NotImplemented
    def __add__(self, o, back=False): return self._do(o, lambda a, b: Fraction(a._n * b._d + b._n * a._d, a._d * b._d), lambda a, b: a + b, back)
    __radd__ = __add__
    def __sub__(self, o, back=False): return self._do(o, lambda a, b: Fraction(a._n * b._d - b._n * a._d, a._d * b._d), lambda a, b: a - b, back)
    def __rsub__(self, o): return self.__sub__(o, True)
    def __mul__(self, o): return self._do(o, lambda a, b: Fraction(a._n * b._n, a._d * b._d), lambda a, b: a * b)
    __rmul__ = __mul__
    def __truediv__(self, o, back=False): return self._do(o, lambda a, b: Fraction(a._n * b._d, a._d * b._n), lambda a, b: a / b, back)
    def __rtruediv__(self, o): return self.__truediv__(o, True)
    def __floordiv__(self, o, back=False): return self._do(o, lambda a, b: a._n * b._d // (a._d * b._n), lambda a, b: a // b, back)
    def __rfloordiv__(self, o): return self.__floordiv__(o, True)
    def __mod__(self, o, back=False): return self._do(o, lambda a, b: Fraction(a._n * b._d % (b._n * a._d), a._d * b._d), lambda a, b: a % b, back)
    def __rmod__(self, o): return self.__mod__(o, True)
    def __divmod__(self, o): return self // o, self % o
    def __pow__(self, o):
        if isinstance(o, Fraction) and o._d == 1: o = o._n
        if isinstance(o, int):
            if o >= 0: return Fraction(self._n ** o, self._d ** o)
            if self._n == 0: raise ZeroDivisionError(f"Fraction({self._d ** -o}, 0)")
            return Fraction(self._d ** -o, self._n ** -o)
        return float(self) ** float(o)
    def __rpow__(self, o): return o ** self._n if self._d == 1 and self._n >= 0 else float(o) ** float(self)
    def __neg__(self): return Fraction(-self._n, self._d)
    def __pos__(self): return Fraction(self._n, self._d)
    def __abs__(self): return Fraction(abs(self._n), self._d)
    def __float__(self): return self._n / self._d
    def __int__(self): return -(-self._n // self._d) if self._n < 0 else self._n // self._d
    __trunc__ = __int__
    def __floor__(self): return self._n // self._d
    def __ceil__(self): return -(-self._n // self._d)
    def __round__(self, k=None):
        if k is None:
            q, r = divmod(self._n, self._d)
            return q + (r * 2 > self._d or r * 2 == self._d and q % 2)
        s = 10 ** abs(k)
        return Fraction(round(self * s), s) if k > 0 else Fraction(round(self / s) * s)
    def __bool__(self): return self._n != 0
    def __hash__(self): return hash(self._n) if self._d == 1 else hash(float(self)) if Fraction(float(self)) == self else hash((self._n, self._d))
    def __eq__(self, o):
        if isinstance(o, int): return self._d == 1 and self._n == o
        if isinstance(o, Fraction): return self._n == o._n and self._d == o._d
        return float(self) == o if isinstance(o, float) else NotImplemented
    def _cmp(self, o, f):
        if isinstance(o, int): o = Fraction(o)
        if isinstance(o, float): return f(float(self), o)
        return f(self._n * o._d, o._n * self._d) if isinstance(o, Fraction) else NotImplemented
    def __lt__(self, o): return self._cmp(o, lambda a, b: a < b)
    def __le__(self, o): return self._cmp(o, lambda a, b: a <= b)
    def __gt__(self, o): return self._cmp(o, lambda a, b: a > b)
    def __ge__(self, o): return self._cmp(o, lambda a, b: a >= b)
    def __copy__(self): return self
    def __deepcopy__(self, memo): return self
