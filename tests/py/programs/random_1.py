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
def f0(x, y=2):
    a, b, c = 16, 'abc', x
    show(max(C1() + 1), (not 16))
    try:
        if {C1(): ((1, 2) & (1, 2)), **dict(z=1)}:
            c.v = ((True * 8) + 'ab')
            a = d = (w := [None, {1}])
    finally:
        e = None
        try:
            b[5] = type((lambda q, w=2: c)(1, 2))
            c = f0(**(1, 2))
        except TypeError as e:
            e = (w := int({'k': 1}))
            a.v = [1.5, [][11]]
            b = d = [{1} for k in range(1) if ['ab' for i in range(3)]]
        finally:
            b = [C1({'k': 1}).p, f2(a, 1.5)]
    n1 = 2
    while n1 > 0:
        n1 -= 1
        assert f'{a}-{c!r:>8}', {a: [], **{1}}
        try:
            b[:1] = C1().m(1)
            a = True
            c[1] = f0(x=None)
        except Exception as e:
            a = (f'{a}-{b!r:>6}' or (lambda **q: (1, 2))(q=3))
        finally:
            [a, (d, e)] = ((3 != 'x') // {'k': 1})
            [b, (d, e)] = None
            a = ((b is not []) if [None for j in range(1) if True] else 14)
    for i in enumerate([5, 6]):
        try:
            b, *c = (((1, 2) and a) < (w := 16))
            d = b
            [b, (d, e)] = ([]).append(1)
        finally:
            [a, (c, e)] = {1}
            [a, (d, e)] = {(True ^ [1, 2]): max({1}), **c}
            a, *d = (lambda q=1: f'{a}-{b!r:>2}')(1)
        n2 = 2
        while n2 > 0:
            n2 -= 1
            [b, (c, e)] = ((5 and True) // {1})
            b[-1] = b
            e = {(not None): {True: None, **dict(z=1)}, **dict(z=1)}
        show((a[4] | (a != None)), ({'k': 1} if [] else 7))
    return ((v := b) <= [1, 2])
def f1(**x):
    a, b, c = 8, {1: 2}, None
    d = (lambda q=1: ([] * None))(q=3)
    b, d = {(c if [] else 9): all('foo'), **dict(z=1)}
    if [(w := []) for j in range(3) if c]:
        if ((v := b) // 'x'):
            b = c = (18 * (b - 'x'))
            b = (([] if 1.5 else (1, 2)) ^ [1, 2])
        elif b:
            a = 8
            c = ([[], [1, 2]]).sort()
    if ((b if 1.5 else {'k': 1}) or (not 1.5)):
        a[0] |= C1() + 1
    else:
        e = 1.5
        del b[0]
        show((({1} % 11) > ('foo' + None)), [1, 2])
    return ((w := a) + 'ab')
def f2(x, y=2):
    a, b, c = 11, {1: 2}, 1.5
    global u
    if [{{'k': 1}: {'k': 1}, **{}}, None]:
        c %= 'x'
        assert c, (c | 1.5)
    else:
        b -= [][::-1]
    for a in enumerate([5, 6]):
        show(None, ((1, 2)).count(1))
    else:
        a = d = (f2({'k': 1}, b) if 1.5[::-1] else ({'k': 1} if b else {'k': 1}))
    a = ([(1, 2) for i in range(1) if {1}] // C1().p)
    c = f0()
    return (1.5[1:] and 14)
def g0(x=2):
    a, b, c = x, [1], 'g'
    if (not ({1} + c)):
        if dict(f0()):
            a = None
        try:
            a = c = 9
        except AttributeError:
            b = {[1.5 for k in range(1) if (lambda **q: {1})()]: None, **{}}
            a = ((None | None) | f'{b}-{c!r:>1}')
            a = {(c + 9): f'{c}-{a!r:>2}', **{'k': 1}}
        except Exception as z:
            show(type(z).__name__, z)
    elif []:
        try:
            a[1] = C1((1.5 <= b)).k()
            a, d = (({1} - 18) & f'{c}-{a!r:>2}')
            a = c
        finally:
            a = d = 9[-4]
            c = ({'foo': {'k': 1}, **{'k': 1}} != (not 10))
            e = (True not in {b: c, **4})
        d = C0() + 1
        if ((True ^ []) // ({'k': 1} // True)):
            a = c = (sorted(b) if (1, 2)['ab'] else ((1, 2) | c))
            e = (([] * 9) - [1, 2])
        elif [(b).nope for i in range(2) if (7 * (1, 2))]:
            c.v = C0().v
            d = [{[1, 2]: b, **c} for k in range(2) if (a ^ 'ab')]
            b = ((True - 6) ^ 'ab')
    b += 'ab'
    try:
        return ((lambda *q: 'ab')()).count(1)
        if (w := C0().w):
            b = [[{'k': 1} for k in range(4)] for i in range(4) if repr(None)]
        a = (not (-5 not in 4))
    finally:
        a, d = (None < (b).upper())
    yield a
    a[0] += {'k': 1}
    for b in range(5):
        b, c = (w := f2(**True))
        a = c = [C1(c).s() for k in range(1)]
        b, c = f'{c}-{a!r:>8}'
class C0:
    a, b, c = 6, 6, [3]
    try: w = ({1} if 1 else 'ab')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (not {1})
    @property
    def p(self): a = b = c = self.v; return type([c for k in range(4)])
    @staticmethod
    def s(): return 5
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    del a
    show((f'{b}-{c!r:>2}' * ((1, 2) is {1})), (1, 2))
    a[0] //= f1()
    yield a
    a = 1.5
    raise TypeError(f'{a}-{c!r:>4}')
class C1(C0):
    a, b, c = -3, -3, [3]
    try: w = (c % b)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return C1().s()
    @property
    def p(self): a = b = c = self.v; return (([1, 2] and 'x') & ((1, 2) * 11))
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
def t0():
    a, b, c = 12, [4, 5, 6], 'txt'
    try:
        try:
            b = c = (1, 2)
            n3 = 1
            while n3 > 0:
                n3 -= 1
                b %= (not None)
                show(17, (None ^ 'foo'))
                show([([] if {1} else c) for i in range(4) if f0({'k': 1})], None[13])
            for i, j in a:
                try:
                    c = abs(None)
                    b, d = C1() == 1
                    e = (([] // 18) <= (12 * None))
                except ZeroDivisionError:
                    [a, (d, e)] = [None for i in range(1)]
                show([(1.5 - 1.5) for i in range(4)], ([] | []))
        except ZeroDivisionError as e:
            b = None
            try:
                try:
                    a.v = 1.5
                    b = [(not 'ab'), (b * True)]
                finally:
                    a = c = c
                    a, *d = ['ab', [{1}, (1, 2)]]
                    c = [1, 2]
                n4 = 2
                while n4 > 0:
                    n4 -= 1
                    a = True
                    c = 7
            except TypeError:
                b['k'] = 4
                a = c = b
            if 3[6]:
                b.v = (({'k': 1} or 1.5) is c)
            else:
                for i, j in enumerate([5, 6]):
                    a = c = (1, 2)
                    e = (((1, 2) or {1}) > (w := True))
                b, c = (f'{b}-{a!r:>5}' or (b - {'k': 1}))
                try:
                    a = c = (-2 & [1, 2])
                    b = (((1, 2) | c) & [][c])
                    e = {(c if 13 else None): (c % None), **{}}
                except TypeError:
                    c['k'] = (not (lambda q: True)(q=3))
                    c = ((not 1.5)).extend([7])
                else:
                    a, *d = (([] not in (1, 2)) if {1} else ((1, 2) - {1}))
                    a, *d = {'k': 1}
                    e = (15).sort()
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            c = (('foo' < b)).count(1)
    except Exception as err: tb()
    try:
        a = [1, 2]
    except Exception as err: tb()
    try:
        c = {[{1} for j in range(4)]: (b - None), **dict(z=1)}
    except Exception as err: tb()
    try:
        try:
            b, c = (16).real[11]
            d = ((b ^ True) if 1.5 else 1.5)
            for a in g1():
                show([(1, 2), (a + 'x')], [1, 2])
        finally:
            c = min(True)
            c *= (not 17)
    except Exception as err: tb()
    try:
        try:
            c = (3 ^ 1.5)
            show(all(None), C1([]).v)
            for i, j in range(3):
                try:
                    e = [1, 2]
                finally:
                    a = 18
                    c = C0((a if a else None)) == 1
                    a, c = ((b if [] else c) if min(True) else C0().p)
                try:
                    b = [b, (None - None)]
                    e = {([1, 2] * 'x'): ((1, 2) if [1, 2] else b), **[]}
                    d = {(True < 'ab'): [], **dict(z=1)}
                finally:
                    d = []
                    a = ((1, 2)[:2] - (7 // 'foo'))
        finally:
            a = True
            try:
                e = ([15 for k in range(4) if C1({'k': 1}).p] | (c).upper())
                b, c = {c: ({'k': 1} and (1, 2)), **(1, 2)}
                b, *d = -1
            except TypeError as e:
                e = (lambda q: (b or []))(q=3)
                a = C1(({1} < (1, 2))).m(1)
            else:
                b = (w := 0)
                b = {1}
            b = d = (lambda **q: f'{a}-{c!r:>8}')(q=3)
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x, y=2):
    a, b, c = -5, {1: 2}, x
    b['k'] = ((v := (1, 2)) + None)
    a, c = (not b[::-1])
    try:
        b %= c
        show((1, 2), ({1} % 0))
        if max((None or {'k': 1})):
            c['k'] = c
            c = True
    finally:
        with M(f0(**True)) as a:
            a, c = (not (not {1}))
            [a, (d, e)] = [(8 // True) for i in range(1)]
        d = True
        for i, j in (([] % None) > ('x' | a)):
            b = c = (lambda q=1: ([1, 2] * True))(*[1, 2])
            c = 13
            d = f'{c}-{b!r:>3}'[12]
        else:
            b[1] = ((v := [1, 2]) * [b for k in range(3)])
            a, d = (1.5 and [4, 1.5])
            b, c = ((16).get(1, 2) < type((1, 2)))
    b *= []
    return (f0([], {'k': 1}) is f'{c}-{b!r:>5}')
def f1(x):
    a, b, c = 9, [1, 2, 3], 1.5
    d = f0()
    a, *d = (((1, 2) ^ None)).extend([7])
    show({1}, (1.5 - {'k': 1}))
    c += bool((1, 2))
    return ((True % {'k': 1}) & ['ab', [1, 2]])
def f2(*, x=5):
    a, b, c = 12, {1: 2}, None
    a += [b, None]
    show(bool([True for k in range(1)]), a)
    assert (b & {'k': 1}), [{1}, (1, 2)]
    b = (None[1:] <= 1.5)
    return [a, 12][18]
def g0(x=2):
    a, b, c = x, [1], 'g'
    c //= True
    for i in range(2):
        a = yield (None).index(1)
        try:
            c = any((11 ^ [1, 2]))
            b = ([[1, 2], b] or (u := {'k': 1}))
        except (KeyError, IndexError):
            c.v = True
            d = (lambda q, w=2: ('ab' // c))(q=3)
            a.v = ((c).real * (b - {'k': 1}))
        else:
            b[1] = {-3: f'{c}-{b!r:>2}', **None}
            b[1] = 8
    b %= ({1} if [1, 2] else {1})
    yield a
    if {({'k': 1} // None): (not (1, 2)), **{}}:
        b = f0([{'k': 1} for k in range(4) if ('ab' * (1, 2))])
        b = d = f1()
    else:
        b = (([1, 2] & None) not in 'ab')
        c.v = (1, 2)
    b = d = (f'{c}-{c!r:>5}' <= ({1} is not [1, 2]))
class C0:
    a, b, c = 13, 18, [3]
    try: w = ({1} % (1, 2))
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (({1} // []) > f'{c}-{b!r:>5}')
    @property
    def p(self): a = b = c = self.v; return {'k': 1}
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    a = f'{b}-{a!r:>8}'
    raise ValueError([None for k in range(2) if ('ab').add(5)]) from OSError(1)
    a %= ('x' in None)
    yield a
    d = (bool(True) == (w := {'k': 1}))
    try:
        b, c = (lambda *q: 'foo')(q=3)
        c[5] = f0()
    finally:
        e = (a[1:] > ({'k': 1} + True))
class C1:
    a, b, c = -5, 16, [3]
    try: w = b
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (f'{b}-{c!r:>1}' % {'k': 1})
    @property
    def p(self): a = b = c = self.v; return 18
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
def t1():
    a, b, c = 0, [4, 5, 6], 'txt'
    try:
        b = d = (not C1(None).m())
    except Exception as err: tb()
    try:
        e = (1, 2)
    except Exception as err: tb()
    try:
        try:
            a = min([c for k in range(1)])
            c = (b if True else None)[17]
        except ValueError as e:
            with M(f'{b}-{c!r:>5}') as b:
                if True:
                    b = f0(C1(c)[1])
                    b = d = f2(x='x')
                    a = [f'{a}-{a!r:>4}', True]
                a, d = [['ab' for k in range(2) if type(None)] for k in range(2) if {1}]
                a.v = {'k': 1}
            del a
            [a, (c, e)] = 1.5
    except Exception as err: tb()
    try:
        try:
            show((10 <= ([1, 2] is a)), (17 is c))
        except ZeroDivisionError:
            if (18 & f2(x={1})):
                try:
                    a[-1] = (([1, 2] + True) > [])
                    e = [({1} % True) for j in range(1) if f0(None, 1.5)]
                except Exception:
                    b[0] = ((16 != 1.5) % (1, 2))
                    a = [1, 2]
                else:
                    a = (14 is not (1, 2))[:2]
                    c = (a[2]).append(1)
                for i in enumerate([5, 6]):
                    e = [1, 2]
                    a = d = {None: ((1, 2) not in -1), **[1, 2]}
                else:
                    a = c = 'x'
            elif min((None).nope):
                assert f0(), ('foo' - a)
            raise KeyError(1.5)
        except Exception as z:
            show(type(z).__name__, z)
    except Exception as err: tb()
    try:
        if [[{1}, None], (c // (1, 2))]:
            a = d = (f1(y=1, x=2) % None)
            e = (c < (1, 2))[:2]
        else:
            try:
                try:
                    d = ([] if C0(-1) else (lambda *q: a)(*[1, 2]))
                    a, d = (['ab', c] is f'{a}-{c!r:>5}')
                    d = set({True: c, **{}})
                except AttributeError:
                    b.v = ((10 - c) < 'ab')
                except Exception as z:
                    show(type(z).__name__, z)
                finally:
                    b = d = (-3 ^ ('x' ^ b))
            except TypeError:
                b |= [1, 2]
                b = enumerate(c)
                if f'{c}-{b!r:>3}':
                    e = [1, 2]
                    a[-1] = (({'k': 1} < {'k': 1}) <= ['foo' for j in range(3) if (1.5 < True)])
                    a = True
            b = 1.5
            [a, (d, e)] = [({1} if a else []) for k in range(4) if ([] // None)]
    except Exception as err: tb()
    try:
        return ((a or -5) > 17)
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
