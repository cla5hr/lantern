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
def f0(x=1):
    a, b, c = 3, {1: 2}, 1.5
    global u
    try:
        a[0] *= f'{b}-{a!r:>6}'
        a = c = (lambda **q: (True and True))(q=3)
    except TypeError as e:
        a -= ('ab' ^ True)
    except Exception as z:
        show(type(z).__name__, z)
    with M(True) as a:
        return (True // (not 'x'))
    try:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            a = ({1}[:2] ^ a)
        c = []
        b = ('foo' & a[1:])
    except ValueError as e:
        [b, (c, e)] = (1.5 // ('x' & 'x'))
        show(C0([11 for k in range(1)]) + 1, c)
    except Exception as z:
        show(type(z).__name__, z)
    raise TypeError([None for j in range(3) if (lambda q=1: a)(1, 2)]) from OSError(1)
    return (True % (True is not {1}))
def f1(x, y=2):
    a, b, c = 18, [1, 2, 3], x
    global u
    c = (({'k': 1} | 'ab') + ([1, 2] != 15))
    with M(([1, 2] | c)) as b:
        with M(set({1})) as a:
            c.v = ((a - True) + 1.5)
        c.v = b
    b = ((lambda **q: a)(1) != ([] ^ a))
    show((([] | a)).extend([7]), (a & [1, 2]))
    return ('foo' ^ ({1} < 19))
def f2(*, x=5):
    a, b, c = -4, [1, 2, 3], x
    for b in g0(3):
        b //= ({'k': 1} != c)
        assert (f'{c}-{a!r:>7}' * ('ab' % {1})), (1.5 % [])
    else:
        return (lambda q=1: 1.5)()
    c = (1, 2)
    b = (b if c else {'k': 1})[1:]
    c |= (w := a)
    return 'foo'
def g0(x=2):
    a, b, c = x, [1], 'g'
    a = 'ab'
    e = (lambda q: ({'k': 1} if 1.5 else 1.5))(*[1, 2])
    for i in zip([1, 2], 'ab'):
        b = f1(y=1, x=2)
    yield a
    b = (None == {True: [1, 2], **dict(z=1)})
    a = {[]: f'{a}-{a!r:>3}', **'foo'}
class C0(list):
    a, b, c = 10, 18, [3]
    try: w = (1.5 - None)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return f'{b}-{a!r:>3}'
    @property
    def p(self): a = b = c = self.v; return ((4 if c else {1})).pop()
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    def __add__(self, o): return self.v + o
    def __getitem__(self, o): return [1, 2, 3][o]
def g1(x=2):
    a, b, c = x, [1], 'g'
    if (a and (1, 2)):
        yield from [1, 2]
        try:
            e = (1, 2)
            b, *c = C1((lambda q, w=2: True)()).s()
            d = (w := 12[-5])
        finally:
            e = (lambda **q: (1.5 <= (1, 2)))(1, 2)
    for i in ((lambda q, w=2: (1, 2))(q=3) or ({'k': 1} if 1.5 else [])):
        c |= (True * {1})
        for b in enumerate([5, 6]):
            e = ((a // 17)).real
            a.v = ((None + c) if (v := 1) else (w := 1.5))
            d = ((None is a)).append(1)
        yield from [1, 2]
    else:
        a[0] //= a[:2]
        for a in g1():
            d = (({1} not in (1, 2)) ^ f2(y=1, x=2))
        else:
            c = []
        b -= ((1, 2) & None)
    if (None and (1, 2)):
        b = d = ([[1, 2] for i in range(1)]).upper()
    elif [1, 2]:
        e = (u := f2(16, True))
        try:
            b, c = a
        except ZeroDivisionError:
            a, *c = []
            [a, (d, e)] = -2
            a, *d = (('foo' > (1, 2)) + {True: 'ab', **dict(z=1)})
        else:
            a['k'] = (u := ({'k': 1} and c))
    yield a
    a //= {None: 2, **[]}
    n1 = 2
    while n1 > 0:
        n1 -= 1
        a['k'] = ((lambda q, w=2: 'ab')(1, 2) if ([1, 2] + 15) else (None * True))
        b = c = b
        e = a
class C1(C0):
    a, b, c = -1, 16, [3]
    try: w = ('ab' // 1.5)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((6 * {1}) * ([] & 3))
    @property
    def p(self): a = b = c = self.v; return (({1} & 13) | (lambda **q: 1.5)(1))
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 11, [4, 5, 6], 'txt'
    try:
        with M(any(4)) as a:
            if {'k': 1}:
                for i in g0(3):
                    a = d = (u := {a: {1}, **{}})
                    a.v = (('x' // {'k': 1}) + None[:2])
                    [b, (d, e)] = 'ab'
            if repr((c // (1, 2))):
                a %= ([1, 2]).update({3: 4})
                c *= (None == {'k': 1})
    except Exception as err: tb()
    try:
        try:
            c[1] = b
            a = d = a
        except TypeError as e:
            b = ([b for k in range(2)] if C1([1, 2]).w else (w := {'k': 1}))
            show(f1(x=(1, 2)), (None ^ 10))
    except Exception as err: tb()
    try:
        a += 16
    except Exception as err: tb()
    try:
        e = int(f2(y=1, x=2))
    except Exception as err: tb()
    try:
        if (f1() | {1}):
            c = [2 for k in range(2) if min([1, 2])]
            if (1, 2):
                with M(f0(**[])) as a:
                    b = d = (v := (18 or -1))
                    b, c = [(a not in c), c]
                try:
                    a = []
                except ZeroDivisionError as e:
                    c = f'{a}-{a!r:>3}'
                    e = ((True < a) if ('ab' <= c) else f1(True))
                finally:
                    c['k'] = (C1() + 1 + {{'k': 1}: [], **{1}})
                    b, *d = (({1} * a) in {True: {'k': 1}, **dict(z=1)})
                    a, *c = [C1() + 1 for i in range(1) if tuple([])]
                c = ([{'k': 1} for j in range(4)] ^ (not a))
            try:
                e = [15, [1, 2]][3]
                for i, j in g0(3):
                    [b, (c, e)] = (f1(y=1, x=2) ^ f0(y=1, x=2))
                    a = (lambda **q: 'foo')(*[1, 2])
                try:
                    b = [(10 in True), ([1, 2] if [] else 13)]
                    d = (not ([1, 2] is 19))
                    c = [1, 2]
                except AttributeError as e:
                    a = [1, 2]
                    e = [[{1} for j in range(3)] for j in range(1) if [{'k': 1} for i in range(1) if (v := {'k': 1})]]
                    e = ({'k': 1}).real
            except ZeroDivisionError as e:
                b[0] = (a[10] // {{1}: [], **{'k': 1}})
                a = 1.5
            except Exception as z:
                show(type(z).__name__, z)
        elif {f'{b}-{c!r:>5}': 2, **dict(z=1)}:
            if ((lambda q=1: b)() + [18, {'k': 1}]):
                a, *d = []
                b = (([] ^ 'foo')).keys()
            else:
                n4 = 1
                while n4 > 0:
                    n4 -= 1
                    b = (not None)
                    a.v = c
                    b = ((1, 2) // 10)[-4]
            n3 = 1
            while n3 > 0:
                n3 -= 1
                for b in zip([1, 2], 'ab'):
                    c[5] = f1(**'ab')
                else:
                    c = ({b: {'k': 1}, **{}} // 'foo')
                    a = d = (C0() + 1 * (1.5 and None))
                    e = (1, 2)
                raise TypeError((True if {'k': 1} else True)) from OSError(1)
        else:
            assert (b // ([1, 2] - c)), (True * {1})
            c.v = {'k': 1}
            show(f'{b}-{a!r:>6}', (1, 2))
    except Exception as err: tb()
    try:
        b = 1.5
    except Exception as err: tb()
    try:
        if f0(*[]):
            for b in C0().v:
                a //= ([] or [])
            else:
                b = (lambda q, w=2: (b ^ (1, 2)))(q=3)
                b, *d = {([1, 2] < b): (not None), **{}}
                b = ([[] for i in range(2) if ('ab' ^ {1})]).add(5)
        else:
            if {'k': 1}:
                try:
                    [b, (c, e)] = ([19 for j in range(1)] + (a % 18))
                    b, c = (({1} + b) and [])
                    a = None
                except TypeError as e:
                    [a, (c, e)] = (a - ([1, 2] + 5))
                    [b, (c, e)] = (lambda q=1: b)(1, 2)
                    b = ([(1, 2), {'k': 1}]).extend([7])
                except Exception as z:
                    show(type(z).__name__, z)
                e = 1.5
    except Exception as err: tb()
    try:
        e = ((13 - 'x') + f1(**{1}))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(**x):
    a, b, c = 19, 'abc', 1.5
    try:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            a = f'{b}-{a!r:>7}'
            a = c = (([1, 2] & 2) > ({1} ^ (1, 2)))
            d = ((c).pop() <= {'k': 1})
        a -= f'{a}-{c!r:>1}'
        for b in enumerate([5, 6]):
            a = type(a)
            c = (15[1:] in (u := None))
    except (KeyError, IndexError):
        c = {1}
        if ([1, 2] if {1} else True)[::-1]:
            a, c = 1.5
            e = (['x', c] - [1, 2])
            a = ((not [1, 2])).copy()
        elif (([] & -1)).extend([7]):
            b = c = (('foo' & []) if (6 + b) else (a | c))
            a[0] = ((lambda q, w=2: (1, 2))(1, 2) % 'x')
        else:
            e = f'{a}-{a!r:>3}'
            a = {(lambda *q: [])(): [[] for k in range(4) if (not {'k': 1})], **True}
    else:
        assert ((1.5 is not b)).index(1), True
    finally:
        for i, j in {'k': 1}:
            c = (({'k': 1}).keys() + (lambda q, w=2: True)(q=3))
            b = d = [(a % None) for j in range(2) if f1(**1.5)]
            b = (u := True)
        return [(b * {'k': 1}), ([] % (1, 2))]
        b |= (18 & [])
    for a in g0(3):
        with M(C1().v) as a:
            [a, (c, e)] = ((lambda q, w=2: True)(q=3) % (None | (1, 2)))
            e = ((not None) if [] else [a, {1}])
            b.v = f1(y=1, x=2)
        a %= a[::-1]
        if (int([1, 2]) if (1.5 & []) else (1.5 | True)):
            b = C0([{'k': 1} for k in range(3) if ({1} ^ None)]).p
            b, d = ([] * {1})
            c = (sorted(c) + 9)
        else:
            c = {'k': 1}
    else:
        e = C1(('foo' % 'x')).k()
    try:
        assert c, (a - 12)
    finally:
        c[1] = {'k': 1}
    b //= ({'k': 1} - b)
    return ((18 + a) * (b is not {'k': 1}))
def f1(x):
    a, b, c = -1, 'abc', 1.5
    a = ('x' | (None % {1}))
    a = ([1, 2] % 'foo')[sum((1, 2))]
    try:
        for i in enumerate([5, 6]):
            b = [9 for k in range(3)]
            b, *c = c
        e = (v := a)
    except Exception as e:
        raise ValueError((a).nope) from OSError(1)
        show(1.5[1:][1], ((1, 2) - True))
    except Exception as z:
        show(type(z).__name__, z)
    finally:
        a = -1
    del b[0]
    return {1}
def f2(*, x=5):
    a, b, c = 18, 'abc', None
    if list(1.5):
        raise TypeError((1, 2)) from None
        try:
            e = ([True, 1.5] * (-1 + c))
        except TypeError:
            b, d = (([] * [])).update({3: 4})
        else:
            a.v = f'{b}-{b!r:>3}'
            a[1] = b
            b = 'ab'
    elif f0(max(-1)):
        a %= f1()
    else:
        b, d = 1.5
        a[0] *= f1()
        try:
            [a, (c, e)] = [1, 2]
        except AttributeError:
            c = ([c for j in range(4) if [10, (1, 2)]] // ([1, 2] // c))
            c = C1(({1} & 10))
            a, d = 1.5
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            b = (not type(a))
            b.v = []
    show({1}, ('x' // {'k': 1}))
    b = c = f'{a}-{c!r:>2}'
    del b[0]
    return True
def g0(x=2):
    a, b, c = x, [1], 'g'
    a %= ([1, 2] & c)
    n1 = 3
    while n1 > 0:
        n1 -= 1
        b //= ([] * 17)
        assert (('x' if -2 else {'k': 1}) % (lambda q: b)(*[1, 2])), (lambda *q: None)(1, 2)
    a = c = (f'{a}-{b!r:>8}' | ((1, 2) in {1}))
    yield a
    del a
    for i in zip([1, 2], 'ab'):
        a, *d = (not (1, 2))[:2]
        a = (None <= [None for k in range(1) if ({1} & 1.5)])
        a = (lambda **q: f1({'k': 1}, True))(*[1, 2])
class C0:
    a, b, c = 0, 17, [3]
    try: w = ((1, 2) < 12)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (True and (v := {1}))
    @property
    def p(self): a = b = c = self.v; return 1.5
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    raise ValueError(-1) from OSError(1)
    a %= ({'k': 1} & c)
    e = ((lambda q, w=2: 1.5)() == {{'k': 1}: None, **b})
    yield a
    d = [(8 == [1, 2]), c]
    [a, (d, e)] = {(lambda *q: b)(1, 2): (None if {1} else b), **None}
class C1:
    a, b, c = 6, 13, [3]
    try: w = (lambda *q: [1, 2])()
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (not ({'k': 1} > 'foo'))
    @property
    def p(self): a = b = c = self.v; return (1, 2)
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = -1, [4, 5, 6], 'txt'
    try:
        d = None
    except Exception as err: tb()
    try:
        try:
            a |= ('foo' - {1})
        except (KeyError, IndexError):
            for b in zip([1, 2], 'ab'):
                continue
                show(('ab' // 4), True)
                b, *d = (v := [1, 2])
            raise TypeError((1, 2)) from OSError(1)
        else:
            c = 14
            for i, j in (a % [1, 2]):
                raise ValueError([(1, 2) for j in range(4)]) from None
                e = []
                with M((v := b)) as b:
                    [b, (d, e)] = a
                    [b, (c, e)] = []
    except Exception as err: tb()
    try:
        b = (b % f1(*'x'))
    except Exception as err: tb()
    try:
        if (f'{c}-{c!r:>1}' ^ c):
            a %= ('x' or (1, 2))
        else:
            b, *c = ((None * {'k': 1}) % (not {'k': 1}))
            raise TypeError(True) from OSError(1)
    except Exception as err: tb()
    try:
        b = c = {['foo' for i in range(2)]: 1.5, **dict(z=1)}
    except Exception as err: tb()
    try:
        try:
            b //= str(b)
            a[0] %= [1, 2]
            b, c = True
        finally:
            a[0] *= (b ^ {1})
    except Exception as err: tb()
    try:
        with M((c <= 2)) as a:
            try:
                c += True
            except ZeroDivisionError:
                a, d = [1, 2]
                c.v = 16
            except Exception as z:
                show(type(z).__name__, z)
            finally:
                try:
                    [b, (c, e)] = [1, 2]
                    [a, (d, e)] = f'{a}-{b!r:>5}'
                    a, *c = c
                except Exception:
                    d = True
                    b, c = ((3).sort() % (lambda *q: 1.5)(1, 2))
                else:
                    a[1] = (not (True).pop())
                    [a, (d, e)] = f2(*a)[1:]
            c = {1}
            b = ((b is not None) <= f0(y=1, x=2))
    except Exception as err: tb()
    try:
        b = -3
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
