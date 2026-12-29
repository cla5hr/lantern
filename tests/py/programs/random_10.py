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
    a, b, c = 14, 'abc', None
    global u
    try:
        a %= {0: b, **dict(z=1)}
        try:
            [a, (d, e)] = (not ([] + b))
            a, *c = {True: (None or 2), **dict(z=1)}
            a, c = C1(C0(a) == 1).k()
        except TypeError:
            e = [((1, 2) + {'k': 1}), all(a)]
            d = (C1() + 1 <= 5)
        except Exception as z:
            show(type(z).__name__, z)
    except AttributeError:
        a = set((c & c))
    else:
        for a in g1():
            c.v = (a if list(c) else [{'k': 1}, 'ab'])
            [a, (d, e)] = ({'k': 1} or [(1, 2) for i in range(1) if (True ^ a)])
            a, d = ({'k': 1}).sort()
        else:
            b = (1.5 + ('foo' % c))
        try:
            a, d = ((c | (1, 2)) // (1, 2))
            d = [1, 2]
        except (KeyError, IndexError) as e:
            b = (1, 2)
            [a, (c, e)] = c
            b = [([1, 2] ^ None) for j in range(4) if ('x' | 1.5)]
        except Exception as z:
            show(type(z).__name__, z)
    finally:
        del e
    c = ((u := {'k': 1}) or [(1, 2), 'foo'])
    if [([] <= {'k': 1}) for j in range(3) if []]:
        try:
            c[-1] = (([] & {'k': 1}) if {1} else ({1} if 'x' else (1, 2)))
            a = ([[], {1}] if [1.5 for i in range(2)] else (17 // True))
        except ZeroDivisionError:
            a[-1] = 8
            b, *c = ((None > {1}) or repr(c))
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            c = ((None < {'k': 1}) // ([1, 2] % 'x'))
            c = (w := (lambda *q: -1)(1))
            c = [(-1 % 1.5) for i in range(2)]
        with M(('ab' // 'ab')) as b:
            a.v = True
            a = None
            c = b
        for a in g1():
            a = {1}
        else:
            b = []
    else:
        raise KeyError(f'{a}-{c!r:>8}')
        c |= (True * {'k': 1})
        try:
            c = ({1} or -5)[10]
            c.v = ((v := 'foo') - ([]).keys())
            c[5] = [b for i in range(2)]
        except ValueError:
            [a, (c, e)] = a
            b, d = (({1}).copy() % (4 and 4))
        except Exception as z:
            show(type(z).__name__, z)
    for i, j in g1():
        del a
    return (({1} // [1, 2]) // (1.5 is {'k': 1}))
def f1(x=1):
    a, b, c = 16, {1: 2}, None
    assert f1(y=1, x=2), 2
    b, *d = ({None: c, **{}} - a)
    if b:
        c = [1, 2]
        for i, j in range(5):
            a, c = [(b != a), {1}]
        else:
            b, d = f'{c}-{a!r:>3}'
            e = (a if [] else c)[(1.5 - {'k': 1})]
    elif {sum(5): (lambda *q: True)(*[1, 2]), **{}}:
        with M((c).append(1)) as b:
            [a, (c, e)] = ((5 ^ (1, 2))).pop()
            a, *c = ((lambda q=1: {'k': 1})(q=3) * [[] for i in range(2)])
            [b, (c, e)] = f2([])
        a -= (a in b)
    a = None
    return (not {'k': 1})
def f2(x=1):
    a, b, c = -2, [1, 2, 3], None
    d = {([] if a else {'k': 1}): (1.5).real, **dict(z=1)}
    if (7 not in C0({'k': 1}).p):
        del e
    else:
        c = ((v := a) % ((1, 2) if {'k': 1} else True))
    assert ((v := {1}) < ({'k': 1} * [])), 1
    n1 = 3
    while n1 > 0:
        n1 -= 1
        if None:
            e = ([] is 1.5)[:2]
            b = c = None
            b[-1] = (lambda *q: ({1} // 1))(*[1, 2])
    return {(a).pop(): (lambda **q: b)(1, 2), **6}
def g0(x=2):
    a, b, c = x, [1], 'g'
    try:
        with M((b < None)) as b:
            a = c = [-1, 1.5]
    finally:
        a[0] |= (None | 13)
        n2 = 1
        while n2 > 0:
            n2 -= 1
            d = (lambda **q: (b // [1, 2]))(1)
            b = ((lambda q: [])(1, 2) or ({1} or a))
            c = None
        a = c = f'{b}-{a!r:>2}'
    if ((lambda **q: None)(1, 2) if [] else 'foo'):
        a = 17
        for b in g1():
            c.v = (None % {5: 13, **dict(z=1)})
        c = ([b for k in range(2)] // None)
    else:
        for i, j in range(1):
            d = {(lambda *q: b)(q=3): (True if 0 else c), **{}}
            a = [([] * b) for i in range(4) if (lambda *q: 4)(1, 2)]
        c = {'k': 1}
    if {13: (16 != a), **{}}:
        if ((b * a) != {'k': 1}):
            d = {'foo': (a | {'k': 1}), **{}}
            b = (lambda *q: (True and {1}))(*[1, 2])
            a['k'] = None
    yield a
    c = f2(*5)
    a[-1] = True
class C0:
    a, b, c = 10, 19, [3]
    try: w = {'k': 1}
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (not ([] + True))
    @property
    def p(self): a = b = c = self.v; return f0()
    @staticmethod
    def s(): return 5
    def __getitem__(self, o): return [1, 2, 3][o]
def g1(x=2):
    a, b, c = x, [1], 'g'
    b = C0([(1, 2), None]).m(1)
    show(f'{a}-{a!r:>4}', ({1} > b))
    if [1, 2]:
        show(((10 or {1}) | 1.5), ([] % []))
        for a in zip([1, 2], 'ab'):
            [a, (d, e)] = ((a - None) ^ [[] for j in range(2) if {{'k': 1}: [1, 2], **dict(z=1)}])
        else:
            a, *c = ((1, 2) or (b or []))
            a = c = f'{a}-{c!r:>1}'
        d = True
    yield a
    if (13 + None):
        c.v = (not {'k': 1})
        a = (not (1.5 - {1}))
    a, c = [((1, 2) if b else [1, 2]), ([1, 2] - True)]
class C1(C0):
    a, b, c = 3, 14, [3]
    try: w = 'foo'
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return {f2(x=[1, 2]): (u := 8), **(1, 2)}
    @property
    def p(self): a = b = c = self.v; return c
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 18, [4, 5, 6], 'txt'
    try:
        a[0] //= (1.5 and 18)
    except Exception as err: tb()
    try:
        try:
            del a
            del c
        except AttributeError as e:
            e = ((c * 6) == (True not in {1}))
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            [b, (c, e)] = (w := [[] for i in range(2) if {1}])
            c[1] = ({1} // {'k': 1})
    except Exception as err: tb()
    try:
        show((not (a // None)), ([1, 2] and -3))
    except Exception as err: tb()
    try:
        for i, j in zip([1, 2], 'ab'):
            assert a, (13 // (1, 2))
            return ((b is not True) // (1, 2))
    except Exception as err: tb()
    try:
        a, d = []
    except Exception as err: tb()
    try:
        e = ((c is 1.5) or C1(True)[1])
    except Exception as err: tb()
    try:
        raise ValueError((c % c))
    except Exception as err: tb()
    try:
        for a in range(4):
            a = ({[]: a, **10} <= (c + a))
            for a in zip([1, 2], 'ab'):
                b = b
                break
                return [len({'k': 1}) for k in range(2)]
            else:
                with M(([1, 2] // c)) as b:
                    [a, (c, e)] = C1((v := (1, 2))).k()
                    b = (a != (1.5 == 'foo'))
                    b = c = {(u := b): (lambda q, w=2: True)(*[1, 2]), **{}}
        else:
            try:
                a //= (v := 1.5)
            except Exception as e:
                d = ((b * 15) & ({'k': 1} if (1, 2) else {1}))
                b = [([1, 2] | a) for i in range(4) if (1.5 < -2)]
            else:
                try:
                    a = ([(1, 2), 'foo'] * f'{a}-{a!r:>8}')
                    a = ('ab' or sum([1, 2]))
                except (KeyError, IndexError) as e:
                    [b, (c, e)] = ((1, 2)[12] & ('ab' > [1, 2]))
                    e = ((None * c) or f0())
                    a.v = ([15, 13] < f'{b}-{a!r:>7}')
                else:
                    d = (type(10)).keys()
                    b, *c = (({'k': 1} * b) if all(16) else None)
                    a[5] = (a + (v := {'k': 1}))
                try:
                    d = f'{a}-{c!r:>4}'
                    a, c = True
                    b, d = (v := (18 not in -5))
                finally:
                    b = f'{a}-{b!r:>4}'
                raise KeyError(({'k': 1} or {1})) from None
            finally:
                e = f'{c}-{b!r:>6}'
                for i in g1():
                    c = (1, 2)
            try:
                e = (f'{b}-{b!r:>7}' == f'{c}-{b!r:>3}')
                c[:1] = a
                e = (({'k': 1} > {1}) ^ {'k': 1})
            finally:
                a = (f'{c}-{b!r:>1}' * b)
                b, d = b
    except Exception as err: tb()
    try:
        b = ((b * {'k': 1}) != {{1}: 'ab', **{}})
    except Exception as err: tb()
    try:
        b = (min({'k': 1}) or 'x')
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x):
    a, b, c = 8, [1, 2, 3], 1.5
    raise ValueError((w := 1.5)) from None
    c |= (b - None)
    with M({'k': 1}) as a:
        try:
            d = (('ab' ^ True)).upper()
            a.v = []
        except ValueError as e:
            c.v = None
        if ([(1, 2) for i in range(2)] + True):
            d = ([1, 2] ^ [])[(16 | (1, 2))]
    for b in zip([1, 2], 'ab'):
        n2 = 1
        while n2 > 0:
            n2 -= 1
            e = True
            a, d = None
    return C1((-3 & 8)).m(1)
def f1(x, y=2):
    a, b, c = 3, [1, 2, 3], x
    with M(True) as b:
        try:
            b.v = (not (0 - []))
        finally:
            b.v = set((True).upper())
        try:
            b.v = ([1.5 for i in range(2) if (b or True)] * c)
            a = d = ({1} * {-3: {'k': 1}, **{}})
            c = C0({18: None, **True}).p
        except ZeroDivisionError:
            b = ((None | None)).extend([7])
            b[:1] = (([] > []) | (u := {1}))
    for i, j in enumerate([5, 6]):
        continue
        try:
            c = (C1(None) + 1 > None)
            d = (('ab' ^ True) != (w := -5))
            [a, (d, e)] = (('ab' or a)).sort()
        except AttributeError as e:
            e = ((16 is not {1}) * ({1} is 1.5))
        else:
            a = c = (a or sum(a))
            b, d = (u := ({1} // a))
            a = (1, 2)
    else:
        if ((b | {1}) * {-3: [1, 2], **(1, 2)}):
            b = c
            e = 17
        b = ((1, 2) ^ ([1, 2] and (1, 2)))
        b = f'{b}-{a!r:>5}'
    b = f0()
    b[5] = b
    return f'{c}-{c!r:>4}'
def f2(x):
    a, b, c = 5, 'abc', None
    e = (f'{b}-{c!r:>3}' > f1())
    try:
        n2 = 3
        while n2 > 0:
            n2 -= 1
            b = ((a).append(1) % (-3 * b))
            [a, (c, e)] = (not enumerate(12))
    except Exception:
        for a in None:
            b = d = (({'k': 1} * 1.5) <= {1})
        show((w := (1.5 and [])), c)
        a = (not a)
    b, *c = (({1} - a) < ('foo' + {1}))
    if sum((not {'k': 1})):
        try:
            b = c = {(8 * 1.5): True, **True}
            [b, (c, e)] = 10
        except ZeroDivisionError as e:
            c = f1((1, 2), 1.5)
            [b, (d, e)] = f'{b}-{b!r:>2}'
        a = f'{c}-{b!r:>2}'
        del e
    return f'{a}-{c!r:>3}'
def g0(x=2):
    a, b, c = x, [1], 'g'
    for i, j in g1():
        [b, (c, e)] = f0(x=a)
        [b, (d, e)] = (f0(**True) // {1})
    if ([] > C1((1, 2)).v):
        b = d = -1
        b -= True
    else:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            b = {1}
            a = [bool((1, 2)), (1, 2)]
            d = ((1, 2) + ['x' for i in range(4) if (1, 2)])
    a[0] |= (None <= c)
    yield a
    for b in g0(3):
        a = d = ([10 for k in range(2) if len(a)] % list(b))
    a[0] -= [1, 2][-1]
class C0:
    a, b, c = 19, 0, [3]
    try: w = (12 or 1.5)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return {1}
    @property
    def p(self): a = b = c = self.v; return [({1} % [1, 2]) for j in range(3)]
    @staticmethod
    def s(): return 5
    def __getitem__(self, o): return [1, 2, 3][o]
def g1(x=2):
    a, b, c = x, [1], 'g'
    assert (([1, 2] if None else b) // ([1, 2] | 9)), (c & {1})
    b = c = (not (not c))
    a = yield ('x' | c)
    yield a
    try:
        b = 5
        e = str((True - (1, 2)))
    finally:
        e = {(1, 2): (lambda q: 1.5)(), **{}}
        b = C0((not a)) + 1
    b = dict(('x' is [1, 2]))
class C1:
    a, b, c = 2, 13, [3]
    try: w = (not (1, 2))
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (((1, 2) <= True) ^ C0()[1])
    @property
    def p(self): a = b = c = self.v; return (u := 13['ab'])
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
def t1():
    a, b, c = 1, [4, 5, 6], 'txt'
    try:
        if (b & ({'k': 1} != c)):
            a //= {1}
            try:
                return (([] + (1, 2))).append(1)
            except (KeyError, IndexError):
                return (u := [][18])
                for a in zip([1, 2], 'ab'):
                    b, d = abs((a and {'k': 1}))
                b = (None // [None, [1, 2]])
            else:
                return {True: 1.5, **dict(z=1)}
            finally:
                a = (not [19 for i in range(3)])
                for i, j in ((c & (1, 2)) if (u := b) else {1}):
                    b, *d = ([1, 2]).keys()
                    a.v = (f'{c}-{a!r:>1}' & set(1.5))
            for i in g0(3):
                return 1
                e = (not (b or True))
    except Exception as err: tb()
    try:
        e = f'{b}-{b!r:>1}'
    except Exception as err: tb()
    try:
        a %= f0((1, 2), None)
    except Exception as err: tb()
    try:
        if ((None ^ b) * (a).extend([7])):
            with M(None) as a:
                e = f'{c}-{a!r:>5}'
            a = ((1.5 & None) in a)
        elif C0().p:
            b = d = 6
            a[0] %= [{'k': 1}, (1, 2)]
        else:
            a, d = []
    except Exception as err: tb()
    try:
        a, *d = f'{c}-{a!r:>6}'
    except Exception as err: tb()
    try:
        d = (not (not True))
    except Exception as err: tb()
    try:
        try:
            b = [len(b) for i in range(4)]
            del e
            show((([1, 2] | {1}) in (1.5 if c else (1, 2))), 1.5)
        finally:
            a *= ({1} + [])
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
