"""Random numbers. A whole number as the seed gives the same numbers as elsewhere"""
from _random import random, getrandbits, below as _below, seed as _seed, getstate, setstate
from math import log as _log, sqrt as _sqrt, cos as _cos, sin as _sin, pi as _pi, exp as _exp, floor as _floor
_next = None
def seed(a=None, version=2):
    global _next
    _next = None
    if isinstance(a, float):
        a = hash(a)
    elif isinstance(a, (str, bytes)):
        n = 0
        for c in a if isinstance(a, bytes) else a.encode():
            n = n * 257 + c + 1
        a = n
    elif a is not None and not isinstance(a, int):
        raise TypeError("The only supported seed types are: None,\nint, float, str, bytes, and bytearray.")
    _seed(a)
def randrange(start, stop=None, step=1):
    from operator import index
    start = index(start)
    if stop is None:
        if start > 0:
            return _below(start)
        raise ValueError("empty range for randrange()")
    stop, step = index(stop), index(step)
    width = stop - start
    if step == 1:
        if width > 0:
            return start + _below(width)
        raise ValueError(f"empty range in randrange({start}, {stop})")
    if step == 0:
        raise ValueError("zero step for randrange()")
    n = (width + step - 1) // step if step > 0 else (width + step + 1) // step
    if n <= 0:
        raise ValueError(f"empty range in randrange({start}, {stop}, {step})")
    return start + step * _below(n)
def randint(a, b):
    return randrange(a, b + 1)
def randbytes(n):
    return getrandbits(n * 8).to_bytes(n, "little")
def choice(seq):
    if not len(seq):
        raise IndexError("Cannot choose from an empty sequence")
    return seq[_below(len(seq))]
def shuffle(x):
    for i in range(len(x) - 1, 0, -1):
        j = _below(i + 1)
        x[i], x[j] = x[j], x[i]
def sample(population, k, *, counts=None):
    if not hasattr(population, "__getitem__") or isinstance(population, dict):
        raise TypeError("Population must be a sequence.  For dicts or sets, use sorted(d).")
    if counts is not None:
        population = [x for x, n in zip(population, counts) for _ in range(n)]
    n = len(population)
    if not 0 <= k <= n:
        raise ValueError("Sample larger than population or is negative")
    out = [None] * k
    # small ones: the last of the pool takes the place of the one that was drawn; else a set of the places drawn
    size = 21
    if k > 5:
        p = 1
        while p < k * 3:
            p *= 4
        size += p
    if n <= size:
        pool = list(population)
        for i in range(k):
            j = _below(n - i)
            out[i] = pool[j]
            pool[j] = pool[n - i - 1]
    else:
        seen = set()
        for i in range(k):
            j = _below(n)
            while j in seen:
                j = _below(n)
            seen.add(j)
            out[i] = population[j]
    return out
def choices(population, weights=None, *, cum_weights=None, k=1):
    n = len(population)
    if cum_weights is None:
        if weights is None:
            if not n:
                raise IndexError("Cannot choose from an empty sequence")
            return [population[_floor(random() * n)] for _ in range(k)]
        from itertools import accumulate
        cum_weights = list(accumulate(weights))
    elif weights is not None:
        raise TypeError("Cannot specify both weights and cumulative weights")
    if len(cum_weights) != n:
        raise ValueError("The number of weights does not match the population")
    total = cum_weights[-1] + 0.0
    if total <= 0.0:
        raise ValueError("Total of weights must be greater than zero")
    from bisect import bisect
    return [population[bisect(cum_weights, random() * total, 0, n - 1)] for _ in range(k)]
def uniform(a, b):
    return a + (b - a) * random()
def triangular(low=0.0, high=1.0, mode=None):
    u = random()
    c = 0.5 if mode is None else (mode - low) / (high - low) if high != low else 0.5
    if u > c:
        u, c, low, high = 1.0 - u, 1.0 - c, high, low
    return low + (high - low) * _sqrt(u * c)
def gauss(mu=0.0, sigma=1.0):
    global _next
    z, _next = _next, None
    if z is None:
        a = random() * 2 * _pi
        r = _sqrt(-2.0 * _log(1.0 - random()))
        z = _cos(a) * r
        _next = _sin(a) * r
    return mu + z * sigma
def normalvariate(mu=0.0, sigma=1.0):
    c = 4 * _exp(-0.5) / _sqrt(2.0)
    while True:
        u = random()
        v = 1.0 - random()
        z = c * (u - 0.5) / v
        if z * z / 4.0 <= -_log(v):
            return mu + z * sigma
def lognormvariate(mu=0.0, sigma=1.0):
    return _exp(normalvariate(mu, sigma))
def expovariate(lambd=1.0):
    return -_log(1.0 - random()) / lambd
def paretovariate(alpha):
    return (1.0 - random()) ** (-1.0 / alpha)
def weibullvariate(alpha, beta):
    return alpha * (-_log(1.0 - random())) ** (1.0 / beta)
def betavariate(alpha, beta):
    y = gammavariate(alpha, 1.0)
    return y / (y + gammavariate(beta, 1.0)) if y else 0.0
def gammavariate(alpha, beta):
    if alpha <= 0.0 or beta <= 0.0:
        raise ValueError("gammavariate: alpha and beta must be > 0.0")
    if alpha < 1.0:
        return gammavariate(alpha + 1.0, beta) * (1.0 - random()) ** (1.0 / alpha)
    d = alpha - 1.0 / 3.0
    c = 1.0 / _sqrt(9.0 * d)
    while True:
        x = gauss()
        v = (1.0 + c * x) ** 3
        if v > 0 and _log(1.0 - random()) < 0.5 * x * x + d - d * v + d * _log(v):
            return d * v * beta
class Random:
    """There is only one source of numbers here: all objects of this class share it"""
    def __init__(self, x=None):
        if x is not None: seed(x)
for _n in "random seed getstate setstate randrange randint choice shuffle sample choices uniform triangular gauss normalvariate expovariate getrandbits randbytes betavariate gammavariate lognormvariate paretovariate weibullvariate".split():
    setattr(Random, _n, staticmethod(globals()[_n]))
SystemRandom = Random
