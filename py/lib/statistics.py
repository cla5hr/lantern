"""Means and other numbers about data"""
from math import fsum as _fsum, sqrt as _sqrt, exp as _exp, log as _log, erf as _erf, tau as _tau, isqrt as _isqrt, hypot as _hypot
from collections import Counter as _Counter, namedtuple as _nt
class StatisticsError(ValueError): pass
def _all(data, least, text):
    l = list(data)
    if len(l) < least: raise StatisticsError(text)
    return l
def _whole(l): return all(isinstance(x, int) for x in l)
def _sum(l): return sum(l) if _whole(l) or not all(isinstance(x, (int, float)) for x in l) else _fsum(l)
def _div(a, n):
    if isinstance(a, int):
        return a // n if a % n == 0 else a / n
    return a / n
def mean(data):
    l = _all(data, 1, "mean requires at least one data point")
    return _div(_sum(l), len(l))
def fmean(data, weights=None):
    l = _all(data, 1, "fmean requires at least one data point")
    if weights is None: return _fsum(l) / len(l)
    w = list(weights)
    if len(w) != len(l): raise StatisticsError("data and weights must be the same length")
    s = _fsum(w)
    if not s: raise StatisticsError("sum of weights must be non-zero")
    return _fsum(a * b for a, b in zip(l, w)) / s
def geometric_mean(data):
    l = _all(data, 1, "Must have a non-empty dataset")
    if any(x <= 0 for x in l): raise StatisticsError("Must have a non-empty dataset containing positive numbers")
    return _exp(_fsum(map(_log, l)) / len(l))
def harmonic_mean(data, weights=None):
    l = _all(data, 1, "harmonic_mean requires at least one data point")
    if any(x < 0 for x in l): raise StatisticsError("harmonic mean does not support negative values")
    if 0 in l: return 0
    w = [1] * len(l) if weights is None else list(weights)
    return _sum(w) / _fsum(b / a for a, b in zip(l, w))
def median(data):
    l = sorted(_all(data, 1, "no median for empty data"))
    n = len(l)
    return l[n // 2] if n % 2 else (l[n // 2 - 1] + l[n // 2]) / 2
def median_low(data):
    l = sorted(_all(data, 1, "no median for empty data"))
    return l[(len(l) - 1) // 2]
def median_high(data):
    l = sorted(_all(data, 1, "no median for empty data"))
    return l[len(l) // 2]
def median_grouped(data, interval=1):
    l = sorted(_all(data, 1, "no median for empty data"))
    n = len(l)
    x = l[n // 2]
    i = l.index(x)
    f = l.count(x)
    return x - interval / 2 + interval * (n / 2 - i) / f
def mode(data):
    l = _all(data, 1, "no mode for empty data")
    return _Counter(l).most_common(1)[0][0]
def multimode(data):
    c = _Counter(data)
    m = max(c.values(), default=0)
    return [k for k, n in c.items() if n == m]
def _squares(l, m=None):
    if m is not None: return _sum([(x - m) ** 2 for x in l]), 1
    if _whole(l):
        n = len(l)
        s = sum(l)
        return n * sum(x * x for x in l) - s * s, n
    m = _sum(l) / len(l)
    return _fsum([(x - m) ** 2 for x in l]), 1
def pvariance(data, mu=None):
    l = _all(data, 1, "pvariance requires at least one data point")
    a, b = _squares(l, mu)
    return _div(a, b * len(l))
def variance(data, xbar=None):
    l = _all(data, 2, "variance requires at least two data points")
    a, b = _squares(l, xbar)
    return _div(a, b * (len(l) - 1))
def _root(a, b):
    """the root of the fraction a / b, exactly rounded when both are whole numbers"""
    if not isinstance(a, int): return _sqrt(a / b)
    if a == 0: return 0.0
    k = max(0, 2 * 60 - a.bit_length() + b.bit_length())
    k += k & 1
    q, r = divmod(a << k, b)
    s = _isqrt(q)
    if s * s != q or r: s |= 1
    return s / (1 << k // 2)
def pstdev(data, mu=None):
    l = _all(data, 1, "pstdev requires at least one data point")
    a, b = _squares(l, mu)
    return _root(a, b * len(l))
def stdev(data, xbar=None):
    l = _all(data, 2, "stdev requires at least two data points")
    a, b = _squares(l, xbar)
    return _root(a, b * (len(l) - 1))
def quantiles(data, *, n=4, method="exclusive"):
    if n < 1: raise StatisticsError("n must be at least 1")
    l = sorted(data)
    if len(l) < 2: raise StatisticsError("must have at least two data points")
    out = []
    if method == "inclusive":
        m = len(l) - 1
        for i in range(1, n):
            j, d = divmod(i * m, n)
            out.append((l[j] * (n - d) + l[j + 1] * d) / n)
        return out
    if method != "exclusive": raise ValueError(f"Unknown method: {method!r}")
    m = len(l) + 1
    for i in range(1, n):
        j = i * m // n
        j = 1 if j < 1 else len(l) - 1 if j > len(l) - 1 else j
        d = i * m - j * n
        out.append((l[j - 1] * (n - d) + l[j] * d) / n)
    return out
def covariance(x, y):
    n = len(x)
    if len(y) != n: raise StatisticsError("covariance requires that both inputs have same number of data points")
    if n < 2: raise StatisticsError("covariance requires at least two data points")
    a, b = _fsum(x) / n, _fsum(y) / n
    return _fsum((p - a) * (q - b) for p, q in zip(x, y)) / (n - 1)
def correlation(x, y, /, *, method="linear"):
    n = len(x)
    if len(y) != n: raise StatisticsError("correlation requires that both inputs have same number of data points")
    if n < 2: raise StatisticsError("correlation requires at least two data points")
    a, b = _fsum(x) / n, _fsum(y) / n
    xy = _fsum((p - a) * (q - b) for p, q in zip(x, y))
    xx, yy = _fsum((p - a) ** 2 for p in x), _fsum((q - b) ** 2 for q in y)
    if not xx * yy: raise StatisticsError("at least one of the inputs is constant")
    return xy / _sqrt(xx * yy)
LinearRegression = _nt("LinearRegression", "slope intercept", module="statistics")
def linear_regression(x, y, /, *, proportional=False):
    n = len(x)
    if len(y) != n: raise StatisticsError("linear regression requires that both inputs have same number of data points")
    if n < 2: raise StatisticsError("linear regression requires at least two data points")
    a, b = (0.0, 0.0) if proportional else (_fsum(x) / n, _fsum(y) / n)
    xx = _fsum((p - a) ** 2 for p in x)
    if not xx: raise StatisticsError("x is constant")
    s = _fsum((p - a) * (q - b) for p, q in zip(x, y)) / xx
    return LinearRegression(s, 0.0 if proportional else b - s * a)
class NormalDist:
    def __init__(self, mu=0.0, sigma=1.0):
        if sigma < 0: raise StatisticsError("sigma must be non-negative")
        self.mean, self.stdev = float(mu), float(sigma)
    @classmethod
    def from_samples(cls, data):
        l = list(data)
        return cls(fmean(l), stdev(l))
    @property
    def variance(self): return self.stdev ** 2
    @property
    def median(self): return self.mean
    mode = median
    def pdf(self, x): return _exp((x - self.mean) ** 2 / (-2 * self.variance)) / _sqrt(_tau * self.variance)
    def cdf(self, x): return 0.5 * (1.0 + _erf((x - self.mean) / (self.stdev * _sqrt(2.0))))
    def zscore(self, x): return (x - self.mean) / self.stdev
    def inv_cdf(self, p):
        if not 0 < p < 1: raise StatisticsError("p must be in the range 0.0 < p < 1.0")
        lo, hi = -40.0, 40.0
        for _ in range(200):
            m = (lo + hi) / 2
            if m in (lo, hi): break
            if 0.5 * (1.0 + _erf(m / _sqrt(2.0))) < p: lo = m
            else: hi = m
        return self.mean + self.stdev * (lo + hi) / 2
    def samples(self, n, *, seed=None):
        import random
        if seed is not None: random.seed(seed)
        return [random.gauss(self.mean, self.stdev) for _ in range(n)]
    def __add__(self, o):
        return NormalDist(self.mean + o.mean, _hypot(self.stdev, o.stdev)) if isinstance(o, NormalDist) else NormalDist(self.mean + o, self.stdev)
    def __mul__(self, k): return NormalDist(self.mean * k, self.stdev * abs(k))
    def __eq__(self, o): return (self.mean, self.stdev) == (o.mean, o.stdev) if isinstance(o, NormalDist) else NotImplemented
    def __hash__(self): return hash((self.mean, self.stdev))
    def __repr__(self): return f"NormalDist(mu={self.mean!r}, sigma={self.stdev!r})"
