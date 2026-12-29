import re, warnings
warnings.simplefilter('ignore')
def clean(s): return re.sub(r'0x[0-9a-fA-F]+', '0x', s)
def show(*q): print(ascii(clean(' '.join(map(repr, q))))[:300])
def tb():
    import traceback; T = re.sub(r'~\^+~', '~^~', traceback.format_exc()); print(ascii(clean(re.sub(r'File ".*?([^\\/"]*)"', r'', T))))
class M:
    def __init__(self, v): self.v = v
    def __enter__(self): show('in', self.v); return self.v
    def __exit__(self, t, v, tb): show('out', t); return t is KeyError
def f0(**x):
    a, b, c = 7, [1, 2, 3], x
    if a:
        c[0] = a
    elif ((a).index(1) // (3 != 1.5)):
        show(a, f'{a}-{c!r:>4}')
    else:
        a.v = (v := ([1, 2]).get(1, 2))
        a = 'ab'
    b[0] = -2
    b = ('foo' if (16 - {1}) else ({'k': 1} - None))
    c = ({1} // sum(16))
    return (({1} | b) // f'{b}-{a!r:>7}')
def f1(x, y=2):
    a, b, c = -3, 'abc', 1.5
    e = ({c: 1.5, **dict(z=1)} % (b or (1, 2)))
    with M(f0(**{'k': 1})) as b:
        for a in ((True // 'foo') % any(True)):
            e = (C0() + 1 > [1, 2])
            d = {'k': 1}
        d = [((1, 2) < c), None]
    if (({'k': 1} ^ c) in (None | {'k': 1})):
        n2 = 4
        while n2 > 0:
            n2 -= 1
            a, d = c
            c = ([True, 1.5] if 16 else (1, 2))
            [b, (c, e)] = {{'k': 1}: type(a), **dict(z=1)}
    else:
        show(a, a[:2])
        try:
            a, c = sorted(b)
            b = ((c if {1} else b) - ({'k': 1} + c))
            b.v = ('x' - (c // {1}))
        finally:
            a = (u := ({1} or None))
            b, d = 1.5
            c = repr({'k': 1})
        c.v = ([] ^ [{'k': 1}, []])
    try:
        if (lambda q, w=2: (1.5 // [1, 2]))(1):
            a, *d = {1}[::-1]
            b[:1] = f'{c}-{c!r:>6}'
        else:
            e = 1.5[1:]
            d = (lambda **q: {'k': 1}[-1])(*[1, 2])
    except TypeError:
        if ((1.5 and -5)).upper():
            e = C1().m()
            b = c = [(b | True), (10 if c else [1, 2])]
        else:
            a, *d = {1}
            d = ((u := [1, 2]) // [b for i in range(2) if b])
            b.v = ((not {1}) | f0(a))
        c = ((b * c) is not enumerate(True))
        d = [(1.5).add(5), 'x'[1:]]
    else:
        b = b
        n2 = 4
        while n2 > 0:
            n2 -= 1
            a[:1] = f'{c}-{b!r:>3}'
            c = [-4, [[1, 2], {'k': 1}]]
        show(c, (lambda q, w=2: True)(1))
    return [C1(11).m(), (c if {1} else 'x')]
def f2(*, x=5):
    a, b, c = -2, [1, 2, 3], 1.5
    b |= [a, []]
    a = c = {1}
    return ([[1, 2], [1, 2]] % (4).update({3: 4}))
    for b in zip([1, 2], 'ab'):
        for i, j in []:
            b.v = [1, 2]
            d = [C1([1, 2]).m(1), (True + {1})]
    return {{'k': 1}[1:]: (a + a), **{}}
def g0(x=2):
    a, b, c = x, [1], 'g'
    with M(([1, 2] & a)) as b:
        try:
            b, c = (b % None)[:2]
            b = (({1} and c) - 1.5)
        finally:
            b = d = ({1} + C0().w)
            a = ({-5: {1}, **{}} != (1, 2))
            b = d = ({1} * (not {1}))
    if C0((not [1, 2])).m(1):
        try:
            b, *c = ((u := 1.5) != ((1, 2) * 'x'))
            c = ((u := a)).extend([7])
            e = (1.5).nope
        finally:
            b.v = ((None & {1})).nope
            a = c = (1.5 if f'{a}-{b!r:>2}' else f'{b}-{b!r:>3}')
        if ((a < {1}) and (1.5 * {'k': 1})):
            a = b
            a, *c = (f'{c}-{b!r:>5}' if (v := c) else ([]).index(1))
    elif (lambda **q: f0([1, 2], a))(q=3):
        show(None, [{'k': 1} for k in range(4)])
        a = (not [])
    if {1}:
        a[0] -= ((1, 2) & {1})
        a.v = []
        raise KeyError((11 + 6))
    yield a
    a = (v := ([1, 2] if 'ab' else 1.5))
    b = []
class C0(list):
    a, b, c = 0, 18, [3]
    try: w = (a or None)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (-2 % list([1, 2]))
    @property
    def p(self): a = b = c = self.v; return ([[1, 2] for k in range(2) if [[1, 2], {'k': 1}]]).keys()
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    def __getitem__(self, o): return [1, 2, 3][o]
def g1(x=2):
    a, b, c = x, [1], 'g'
    e = 'x'
    return int(({1} % {1}))
    a = d = ((not True)).keys()
    yield a
    for i, j in range(3):
        b, d = True
    if enumerate((1, 2))[(1.5).update({3: 4})]:
        b[:1] = ((not {1}) % 2)
        a = [f0(1.5) for i in range(2) if ({'k': 1} ^ a)]
    elif {((1, 2) * {'k': 1}): (b | a), **b}:
        a, *c = (([] > {1}) if type(b) else ('x' or []))
        e = a
    else:
        a = ((lambda q, w=2: None)(1) if (True * [1, 2]) else f'{c}-{c!r:>5}')
        b, c = c
class C1(C0):
    a, b, c = 4, 9, [3]
    try: w = (True | 7)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 1.5
    @property
    def p(self): a = b = c = self.v; return {(not [1, 2]): {'k': 1}[:2], **dict(z=1)}
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
def t0():
    a, b, c = 8, [4, 5, 6], 'txt'
    try:
        a[0] += {a: c, **{}}
    except Exception as err: tb()
    try:
        [a, (d, e)] = (([] is a) if 1.5 else tuple(b))
    except Exception as err: tb()
    try:
        with M(f'{b}-{a!r:>8}') as a:
            try:
                c = f'{b}-{c!r:>6}'
                if ([1.5, (1, 2)] if (u := True) else ({1} != 1.5)):
                    b, *c = {1}
                for i, j in g0(3):
                    a, *d = ((b - [1, 2]) or (a).extend([7]))
                    [b, (c, e)] = all([])
                    c = f0(**1.5)
            finally:
                a, c = (w := str('foo'))
                for a in f0(('x' != {1})):
                    a = type((None ^ 'foo'))
                    e = type(b)
                if ([18 for k in range(2) if 1.5] ^ (c).nope):
                    c = 'ab'
                else:
                    c = None
                    a.v = 'foo'
                    a, *c = (f0(c, c) + 15)
            c = []
    except Exception as err: tb()
    try:
        a, *d = f1(y=1, x=2)
    except Exception as err: tb()
    try:
        return C1().v
    except Exception as err: tb()
    try:
        a //= (None == (1, 2))
    except Exception as err: tb()
    try:
        if (f1('ab') ^ f0([])):
            b = f0()
            c = (lambda q: f2(x=-2))()
        else:
            b = (True not in f'{c}-{b!r:>6}')
    except Exception as err: tb()
    try:
        n2 = 1
        while n2 > 0:
            n2 -= 1
            a, *d = {(True < 'foo'): ((1, 2) & a), **dict(z=1)}
    except Exception as err: tb()
    try:
        e = f'{c}-{c!r:>2}'
    except Exception as err: tb()
    try:
        b //= -5
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x, y=2):
    a, b, c = 0, [1, 2, 3], 1.5
    global u
    show(1, ((1, 2) * a))
    a[:1] = ((c if c else 1) if b else ({'k': 1} - {1}))
    a //= 'foo'
    show(1.5, a)
    return f2(x=True)
def f1(x=1, /, y=3):
    a, b, c = 18, {1: 2}, 1.5
    if f1(**[]):
        return 6
        e = 4
        d = ({-2: c, **{}}).append(1)
    else:
        for i, j in [('ab' and None), [1, 2]]:
            e = ((lambda *q: 1.5)(q=3) > c)
    if ((lambda **q: [1, 2])(*[1, 2]) in True):
        e = (v := (True // {'k': 1}))
    a, *c = ({[]: True, **{}} and ({'k': 1} % None))
    try:
        if 'x':
            a.v = [({1} | None), {'k': 1}]
            e = (True if a[0] else (None).copy())
        if (v := [[], c]):
            a, *d = [a for k in range(2)]
            e = {(a % {'k': 1}): f'{c}-{a!r:>4}', **dict(z=1)}
        elif (u := (a <= {1})):
            a = (a | (1, 2))
            [b, (d, e)] = b
            c[0] = f1(y=1, x=2)
    except AttributeError:
        return all((1.5 // [1, 2]))
        d = (v := (None != a))
    return (lambda q=1: (None & [1, 2]))(1)
def f2(*x):
    a, b, c = 14, 'abc', x
    [a, (c, e)] = 1.5
    b %= {b: a, **{}}
    b[0] = 13
    a[0] += [b, []]
    return ((18 == 1.5) % ((1, 2) if {'k': 1} else 13))
def g0(x=2):
    a, b, c = x, [1], 'g'
    show((u := (None % None)), None)
    a, c = ((a % a) ^ -5)
    c[5] = [True, (None & True)]
    yield a
    c |= []
    c %= (True - {1})
class C0(list):
    a, b, c = 18, -3, [3]
    try: w = (lambda **q: {'k': 1})(1, 2)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((True // {'k': 1}) <= (a | -1))
    @property
    def p(self): a = b = c = self.v; return (max('x') == f1(y=1, x=2))
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    def __add__(self, o): return self.v + o
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    n1 = 1
    while n1 > 0:
        n1 -= 1
        try:
            a = (lambda *q: [1, 2])(1)
            a.v = ((c * []) > (15 if None else True))
            b.v = []
        except TypeError as e:
            a = C0().m(1)
            b, *c = (1.5 if 1.5 else 1.5)[:2]
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            b = -2
            b, c = (True & ((1, 2) ^ 2))
            b.v = (not f1((1, 2)))
    for a in range(1):
        show(True, ({1}).extend([7]))
        a[0] -= (b if True else 1.5)
        a = yield {1.5: 'x', **{}}
    else:
        if (1, 2):
            a.v = (b if {'k': 1} else (v := -4))
            a = (not C0().p)
        elif 11:
            a = d = {1}
            a = d = sorted((10 if 'foo' else (1, 2)))
        c = ([16 for k in range(4) if (1.5 or None)] if (1.5 & (1, 2)) else {True: 13, **-4})
    if {{[1, 2]: 'x', **a}: (c // {1}), **(1, 2)}:
        c += (not 'foo')
        e = C0() == 1
    else:
        try:
            e = ((a | True)).nope
            b = c = ((c not in b) * [][1:])
            b, c = ((a ^ {1}) ^ (c | c))
        except Exception:
            b = [(1.5 not in c), [16 for k in range(4)]]
            b = ((lambda q, w=2: True)(q=3) ^ ({'k': 1} & c))
        if f'{c}-{a!r:>5}'[5]:
            b, *d = [True, True]
            b, d = f1(**c)
            b = d = 'x'
        else:
            a[5] = a
            [a, (c, e)] = (w := f0(1.5))
    yield a
    c = []
    for a in zip([1, 2], 'ab'):
        a = -5
        a[0] = ((None & {1}) <= a)
class C1:
    a, b, c = 3, 6, [3]
    try: w = True
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 16
    @property
    def p(self): a = b = c = self.v; return ((u := None) and C0().m())
    @staticmethod
    def s(): return 5
def t1():
    a, b, c = -4, [4, 5, 6], 'txt'
    try:
        del c
    except Exception as err: tb()
    try:
        show(min(1.5), (c & []))
    except Exception as err: tb()
    try:
        try:
            try:
                [b, (c, e)] = ({1} > ('ab' and 'x'))
                assert True, {c: b, **{}}
                d = (set(None) if None else f2(y=1, x=2))
            except ValueError as e:
                n4 = 2
                while n4 > 0:
                    n4 -= 1
                    b, *d = {'k': 1}
                try:
                    a[-1] = (((1, 2)).update({3: 4}) not in b)
                finally:
                    b[-1] = a
                    a, *d = ((b if [] else []) - [{1}, 'foo'])
            else:
                n4 = 3
                while n4 > 0:
                    n4 -= 1
                    b, *c = {7: 'foo', **dict(z=1)}
                b = c = ((b + -4) & [[] for k in range(3) if {3: True, **{}}])
                try:
                    b = (C1(True).m(1) if [1, 2] else ({'k': 1} // {1}))
                    a.v = (f0(x=[]) <= (b or True))
                finally:
                    a, *d = (f2(y=1, x=2) - abs(13))
                    c = ((15 and []) + (None in {1}))
            finally:
                for a in zip([1, 2], 'ab'):
                    d = None
                    a = ((7).keys() if (-4 // 8) else (lambda q, w=2: True)(*[1, 2]))
                else:
                    a = ((a & 6)).sort()
                    a.v = (({1} * c) + list(b))
                    a, d = 1.5
                try:
                    d = ({1} != {1})[1:]
                finally:
                    d = ((1.5 ^ (1, 2)) | b)
                    d = [None for k in range(1) if [b, b]][-1]
        except Exception as e:
            b |= (c == [1, 2])
            a, d = (w := None)
            if [(-2 + a), 'ab']:
                c -= (1.5 | a)
                b |= 1.5
            else:
                b, *d = f'{c}-{a!r:>7}'
    except Exception as err: tb()
    try:
        d = sum(f'{a}-{a!r:>2}')
    except Exception as err: tb()
    try:
        show(((a or 18)).sort(), (not 12))
    except Exception as err: tb()
    try:
        if c:
            assert ((lambda q=1: (1, 2))() is ('x' | b)), (lambda *q: a)(q=3)
            a = (([] & 'x') and ([1, 2] or {'k': 1}))
            assert C1() + 1, a
    except Exception as err: tb()
    try:
        b //= {{1}: [], **{}}
    except Exception as err: tb()
    try:
        del c
    except Exception as err: tb()
    try:
        b |= c
    except Exception as err: tb()
    try:
        if [10 for j in range(3)]:
            n3 = 3
            while n3 > 0:
                n3 -= 1
                for i in g1():
                    a = sorted(([1, 2] % (1, 2)))
                    e = list([1, 2])
                    c[-1] = ['x', {1.5: [], **{}}]
                for a in enumerate([5, 6]):
                    b = c = C0([0, [1, 2]]).p
        else:
            raise TypeError([])
            a = 17
            n3 = 1
            while n3 > 0:
                n3 -= 1
                b.v = (1, 2)
                b = (1, 2)
                if type(({'k': 1} and b)):
                    a = d = C0().s()[2]
                elif f'{a}-{a!r:>3}':
                    a, c = 1.5
    except Exception as err: tb()
    try:
        with M(10) as a:
            show((C1().s() and -1), (w := [1, 2]))
            b, *d = ((10 - True) > f1({'k': 1}, {1}))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
