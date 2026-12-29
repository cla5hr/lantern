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
def f0(*, x=5):
    a, b, c = 18, 'abc', x
    try:
        for i, j in zip([1, 2], 'ab'):
            a = c = b
            c.v = {'k': 1}
    finally:
        c |= (True - (1, 2))
    show([1, 2], min(1.5))
    raise KeyError(({'k': 1} != {1}))
    del a
    return [(lambda q: a)(q=3) for i in range(3) if (2 + 'ab')]
def f1(x=1):
    a, b, c = 5, {1: 2}, x
    b |= [1.5 for k in range(4) if f'{a}-{b!r:>8}']
    if 16:
        if ((b & 19) if [1, 2] else (5 * a)):
            a = [{{'k': 1}: [], **{}} for j in range(2) if c[8]]
        elif (([] if a else 5)).upper():
            c = (({'k': 1} ^ b) != (1, 2))
            [a, (d, e)] = (f0(*13) - (not c))
            c = 'ab'
        if ((1.5 % True) % (c + 1)):
            b.v = (all(17) // (v := [1, 2]))
        elif ((not [1, 2]) ^ (w := True)):
            d = (1, 2)
        else:
            b, d = []
            d = ((10 ^ 15) != 1.5)
    else:
        e = [(1.5 & 1.5) for i in range(3)]
        e = (1, 2)
        d = 1.5
    b = (f2() != (lambda q: True)(q=3))
    a = (c if [True, [1, 2]] else (not None))
    return ([{'k': 1} for j in range(4)] // (a - {'k': 1}))
def f2(x):
    a, b, c = 4, [1, 2, 3], None
    d = (not 1.5)
    a, *c = ((v := True) != (c <= a))
    c = c
    try:
        b = (v := (1.5 * {1}))
        with M(0) as a:
            c = (True - ({'k': 1} & None))
            b, *c = (u := (10 and {1}))
        a = c = (10 % (True > a))
    except ValueError as e:
        a, c = (None == ([] if [1, 2] else {1}))
        a[0] *= None
        show(f'{a}-{a!r:>6}', ('ab' or a))
    else:
        [b, (c, e)] = (lambda q=1: (1, 2)[8])()
    return [1, 2]
def g0(x=2):
    a, b, c = x, [1], 'g'
    try:
        a += 13
    finally:
        return {1}
        a, *d = f'{b}-{a!r:>8}'
        del b[0]
    try:
        del c
        b, d = ((1.5 * b) ^ a)
    finally:
        show((f'{b}-{b!r:>4}' != (None * 'foo')), (1.5 | None))
    try:
        a, c = f1((a and [1, 2]))
    except (KeyError, IndexError):
        try:
            b[-1] = True
        except ValueError:
            [a, (d, e)] = 'ab'
        else:
            a = d = (w := (not [1, 2]))
            a = (((1, 2) | c)).add(5)
        a.v = ((a < 1.5) or f2(*[1, 2]))
    else:
        d = f'{b}-{a!r:>2}'
        c -= 1.5
    yield a
    c = ([[] for k in range(1)] if ('ab' * []) else b)
    if 1.5:
        b, *c = ((a or (1, 2)) & C0())
    else:
        a.v = {True: {(1, 2): [1, 2], **{'k': 1}}, **dict(z=1)}
        b[:1] = f0(*c)
        e = (not C0((1, 2)) == 1)
class C0:
    a, b, c = 10, 6, [3]
    try: w = 'foo'
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (not 1.5)
    @property
    def p(self): a = b = c = self.v; return ((lambda q=1: -2)() if (1.5 is not {'k': 1}) else {'k': 1})
    @staticmethod
    def s(): return 5
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    b %= (not b)
    for a in g1():
        show((not [[] for k in range(3) if (14 - (1, 2))]), (17 if {'k': 1} else 1.5))
        b = tuple(f'{c}-{b!r:>3}')
    for b in g0(3):
        c = ['foo' for k in range(4) if [8 for k in range(1) if c]]
        e = ([{'k': 1} for j in range(4)] % (4 // 1.5))
    yield a
    yield from [1, 2]
    a, c = ({'k': 1} and 14)
class C1(C0):
    a, b, c = -2, 13, [3]
    try: w = (lambda q: [])(1)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ({'k': 1} & 0)
    @property
    def p(self): a = b = c = self.v; return b
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 7, [4, 5, 6], 'txt'
    try:
        a[0] *= (w := 1.5)
    except Exception as err: tb()
    try:
        n2 = 3
        while n2 > 0:
            n2 -= 1
            for a in range(1):
                a = (([] // None) <= [])
                for i, j in zip([1, 2], 'ab'):
                    c = c
                    a['k'] = (w := ([] and True))
                else:
                    e = (((1, 2) * c) is not f'{b}-{b!r:>7}')
                b %= ([1, 2] // {'k': 1})
    except Exception as err: tb()
    try:
        n2 = 3
        while n2 > 0:
            n2 -= 1
            break
            show(C0(({'k': 1} ^ True)).p, (18 | {1}))
            show([1, 2], ('x' & 15))
    except Exception as err: tb()
    try:
        for i in g1():
            a, c = (1.5).extend([7])
            for b in g0(3):
                for i, j in range(5):
                    a = c = (f'{c}-{a!r:>2}' % {[]: a, **None})
                    a['k'] = (((1, 2) & 19)).upper()
                    a = (not (a ^ (1, 2)))
                else:
                    b = c = (([1, 2] is (1, 2)) // ((1, 2) % []))
                if c:
                    a[-1] = [c, (1, 2)]
    except Exception as err: tb()
    try:
        a[0] //= f2(*{'k': 1})
    except Exception as err: tb()
    try:
        n2 = 2
        while n2 > 0:
            n2 -= 1
            a[5] = {b: (lambda q=1: [1, 2])(1, 2), **{}}
            del b[0]
            a -= (2 == 1.5)
    except Exception as err: tb()
    try:
        for a in g0(3):
            for i, j in []:
                [a, (c, e)] = (C1().v + (5 - True))
                for a in g0(3):
                    b = (a and (7 - {1}))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x=1, /, y=3):
    a, b, c = 15, [1, 2, 3], None
    a, *d = C0((1.5 if (1, 2) else [1, 2])).p
    b = {1}
    return ((lambda q=1: a)(1, 2) == [8, 'x'])
    c //= (w := -5)
    return (10).count(1)
def f1(x, y=2):
    a, b, c = 3, [1, 2, 3], None
    global u
    try:
        c = C1((11 | (1, 2))).m(1)
        a[1] = a
        b -= True
    except Exception:
        e = a
        del b[0]
    b, d = f'{a}-{b!r:>2}'
    a |= ({'k': 1} - c)
    show([(a ^ a), ({'k': 1} % True)], b[1:])
    return set(b)[1:]
def f2(**x):
    a, b, c = 14, [1, 2, 3], 1.5
    c = ((5 or None) ^ (lambda q: 'ab')(1))
    try:
        with M(sum({1})) as a:
            b, c = {1}
            c = ((6 and {'k': 1}) & (b).index(1))
        b, *c = (1.5 > [1.5 for i in range(1) if f0()])
        d = ((1, 2) + [c for i in range(1)])
    finally:
        for a in zip([1, 2], 'ab'):
            a['k'] = (13[13] == c)
        d = {'k': 1}
        a -= f'{a}-{a!r:>3}'
    for i, j in g0(3):
        n2 = 2
        while n2 > 0:
            n2 -= 1
            c.v = True
            c = 1.5
        for i, j in (lambda q: {1})(1):
            a, *c = (16).upper()
            a, c = (lambda q=1: ([1, 2]).real)(1)
            b, c = (lambda q=1: (None * a))()
        a %= 1.5
    for a in g1():
        a *= None[::-1]
        a, c = f'{b}-{c!r:>5}'
        if (True).keys():
            b, *c = (([1, 2] == 'foo') or {'k': 1}[2])
        else:
            [a, (d, e)] = (9[-5]).upper()
    else:
        c = (-3 ^ f'{b}-{a!r:>5}')
        if -2:
            c[5] = C0().w[2]
        for i in 12:
            e = (lambda q: f'{a}-{a!r:>7}')()
            a = ('foo' & [])[8]
            b, *c = (([] * {'k': 1}) | ([1, 2] > b))
        else:
            d = 1.5
            a, *c = [True[1:] for i in range(3) if [None, {1}]]
            b.v = enumerate(((1, 2) * [1, 2]))
    return ({c: c, **{}} + (16 + b))
def g0(x=2):
    a, b, c = x, [1], 'g'
    a = (not 3)
    del a
    assert {1}, (a if b else b)
    yield a
    try:
        b = ((not True) is 'x')
        e = f0(x=None)
        d = {'k': 1}
    except ValueError:
        a, d = (([] not in None) // ({'k': 1} if None else True))
        e = (not 2)
        a, *d = f2(y=1, x=2)
    else:
        a, c = None
    [b, (d, e)] = []
class C0(list):
    a, b, c = 7, 14, [3]
    try: w = None
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (c + (-1 ^ None))
    @property
    def p(self): a = b = c = self.v; return ([1, 2] * [])
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
def g1(x=2):
    a, b, c = x, [1], 'g'
    raise TypeError({1}) from None
    b = ((b % 17) if [1, 2] else (c - {'k': 1}))
    a %= {'k': 1}
    yield a
    c.v = (lambda q=1: ({1} // a))()
    for i in g1():
        a, *d = {4[12]: ('x' ^ None), **{}}
class C1(C0):
    a, b, c = 10, 8, [3]
    try: w = {1}[::-1]
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return int(1.5)
    @property
    def p(self): a = b = c = self.v; return (c == b)[1:]
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
    def __getitem__(self, o): return [1, 2, 3][o]
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = 13, [4, 5, 6], 'txt'
    try:
        c.v = []
    except Exception as err: tb()
    try:
        if (1, 2):
            try:
                with M((1, 2)[{'k': 1}]) as a:
                    e = 16
                if ([b, {1}] * {'k': 1}):
                    e = {(19 % None): (6 // b), **{}}
                else:
                    d = (({1} // [1, 2]) is {[]: 3, **dict(z=1)})
            except TypeError as e:
                return ((a if (1, 2) else {'k': 1}) if {[1, 2]: (1, 2), **dict(z=1)} else {c: b, **{}})
            except Exception as z:
                show(type(z).__name__, z)
            n3 = 1
            while n3 > 0:
                n3 -= 1
                c = {'k': 1}[::-1]
                c = ((None + 1.5) ^ (lambda q=1: 'foo')(1, 2))
                show(b, c[:2])
            for a in g1():
                a = (1, 2)
                show((lambda q: (1, 2))(q=3), (c is 4))
    except Exception as err: tb()
    try:
        a = ((a).copy() ^ ('x' // a))
    except Exception as err: tb()
    try:
        a //= (lambda *q: 'foo')(1)
    except Exception as err: tb()
    try:
        try:
            d = ([(1, 2), c] or 11)
            for i in g0(3):
                return ([{1}, a] + ({'k': 1}).copy())
            n3 = 2
            while n3 > 0:
                n3 -= 1
                if ((2 if None else True) % int({1})):
                    a, d = (1 | {1})
                    c.v = (u := (1, 2))
                elif ([c, a]).real:
                    c[0] = (not ([1, 2] % b))
                    c.v = ((1, 2) + (lambda q, w=2: b)(*[1, 2]))
                else:
                    b = ((not []) | f'{c}-{c!r:>2}')
                    a = 1.5
                    a, *d = b
        except (KeyError, IndexError) as e:
            c = (not (None or c))
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            try:
                e = f'{c}-{c!r:>5}'
            except Exception:
                a, d = (f'{a}-{c!r:>3}' // {a: (1, 2), **c})
                a, *d = C1([(1, 2) for k in range(3)]).v
            else:
                if (not (a if None else {1})):
                    a = (lambda q, w=2: sum(c))(*[1, 2])
                    b, d = ('foo' // ['ab', c])
                if (lambda q, w=2: ('x' - 1.5))(*[1, 2]):
                    e = ([] is ('ab' + b))
                    d = (not (c if {'k': 1} else a))
                try:
                    a = (1, 2)
                except (KeyError, IndexError):
                    c = (lambda q, w=2: (b if [1, 2] else 1.5))()
                else:
                    d = (v := [-1 for j in range(1)])
                    c.v = a
                    e = C0(('ab' or a))[1]
                finally:
                    a, *c = ([][-1]).get(1, 2)
            b = (not (not (1, 2)))
            for i in (v := {'k': 1})[::-1]:
                a %= (v := 16)
            else:
                a = (([] if [1, 2] else []) or (True - {1}))
                try:
                    b = c = [1, 2]
                except AttributeError as e:
                    e = [1, 2]
                else:
                    c = [(-5 == c) for i in range(2) if None]
                    c = (['foo', 12] % C0().w)
                b = ((True & 19) - (b - c))
    except Exception as err: tb()
    try:
        for a in zip([1, 2], 'ab'):
            del a
            with M('ab') as b:
                if (not (c & -3)):
                    c = True
                elif C1(f'{a}-{a!r:>8}')[1]:
                    a = c = {(c - None): f'{c}-{c!r:>6}', **dict(z=1)}
                raise ValueError((None ^ a)) from OSError(1)
        else:
            a = {'k': 1}
            b = d = [(u := 'x'), (not 12)]
            e = {([] // True): (1.5).real, **dict(z=1)}
    except Exception as err: tb()
    try:
        b //= (0 if True else c)
    except Exception as err: tb()
    try:
        try:
            if []:
                a = (({1}).keys() % (15 | (1, 2)))
                for i in g1():
                    b.v = (lambda *q: (18 - []))()
                    b, *d = [a, (b and a)]
            elif ((-4 and True)).upper():
                b, c = [(b % 19), (1, 2)]
                try:
                    a = (1, 2)
                    b = c = (lambda *q: (1, 2))(1)
                    a = (f'{c}-{a!r:>5}' & [c for k in range(2)])
                except ZeroDivisionError:
                    a['k'] = (not (c * {'k': 1}))
                else:
                    a = ({1} - [1, 2])[(b or [1, 2])]
                    c[:1] = ((w := True) & (b if [1, 2] else None))
                    a = int(enumerate({1}))
                finally:
                    a.v = None
                    c[5] = [([1, 2] | []), any('x')]
                    d = (f0(b, 7) or 1.5)
                for i in g1():
                    c = f2(('x' % 1.5), 12)
                    d = ((18 == []) & ([1, 2] // -3))
                    a[5] = [(b if a else {1}) for i in range(3) if (not 'foo')]
            else:
                a = (((1, 2) | 11) | None)
                e = f'{b}-{a!r:>4}'
            [a, (c, e)] = f'{a}-{b!r:>8}'
            c = ((not 12) in 11[8])
        finally:
            a = 1.5
            b = {'k': 1}
    except Exception as err: tb()
    try:
        a, *c = [][7]
    except Exception as err: tb()
    try:
        [a, (d, e)] = (not True)
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
