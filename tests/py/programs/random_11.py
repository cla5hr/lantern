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
    a, b, c = 7, {1: 2}, 1.5
    global u
    a, *d = ((17 > 3) & (True * c))
    a, *d = ((c is 'x') is max(c))
    try:
        for a in enumerate([5, 6]):
            b, *d = ({'k': 1} % (not [1, 2]))
            [b, (d, e)] = None
    except (KeyError, IndexError):
        c[1] = True
        for b in zip([1, 2], 'ab'):
            c['k'] = -4
        for a in enumerate([5, 6]):
            b, d = [(a < True), True[{1}]]
    finally:
        b = c = (C1().k() in (18 - [1, 2]))
    b = 8
    return (lambda q, w=2: (True is {1}))(*[1, 2])
def f1(x):
    a, b, c = 2, [1, 2, 3], None
    global u
    show(f1((w := [1, 2])), ((1, 2) or True))
    for a in enumerate([5, 6]):
        if (w := ([] and -4)):
            b, c = ([{'k': 1}, (1, 2)] * (19 ^ []))
            c = 1.5
        elif ([a, 'foo'] - type(18)):
            c.v = ((not b) // (u := a))
            e = [({'k': 1} < {'k': 1}), -3]
            c.v = [1, 2]
        else:
            a[:1] = ([{1} for k in range(3) if f0(y=1, x=2)] % (None * None))
    a = c = ((v := None)).keys()
    c.v = b
    return ([][-4] % f2(y=1, x=2))
def f2(x=1, /, y=3):
    a, b, c = 5, [1, 2, 3], None
    if (([1, 2] + None) ^ ([1, 2] or True)):
        for i in zip([1, 2], 'ab'):
            c = (f2([], (1, 2)) - (a is not 'x'))
        c = (lambda q, w=2: (8 ^ b))(1, 2)
        try:
            c[1] = all((1.5 | {1}))
            c.v = (1, 2)
            b, c = (1.5 - {1})[:2]
        except ZeroDivisionError:
            a = d = []
    show((b < {'k': 1}), (u := c))
    c -= C1()[1]
    b |= True[:2]
    return (C1().m(1) | [])
def g0(x=2):
    a, b, c = x, [1], 'g'
    assert (None not in 'x'), ({'k': 1} * True)
    a -= 5
    show({1}, (lambda q, w=2: 1.5)(1, 2))
    yield a
    try:
        b = {(lambda **q: [])(*[1, 2]): f'{c}-{c!r:>3}', **{}}
    finally:
        [a, (d, e)] = (lambda **q: {10: True, **dict(z=1)})(q=3)
        d = [{{'k': 1}: [], **(1, 2)} for i in range(2) if c[:2]]
        a, d = enumerate(None)
    if 10:
        b = str((b != 13))
    elif (f'{c}-{c!r:>1}').append(1):
        e = [([1, 2] & a) for i in range(4)]
    else:
        e = 12
class C0(list):
    a, b, c = 4, -4, [3]
    try: w = (10 - 'x')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((lambda q: (1, 2))(q=3) ^ ('x' // c))
    @property
    def p(self): a = b = c = self.v; return (1, 2)
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
    def __getitem__(self, o): return [1, 2, 3][o]
def g1(x=2):
    a, b, c = x, [1], 'g'
    raise KeyError({19: [1, 2], **dict(z=1)}) from None
    d = (type({'k': 1}) is not sum([]))
    a = 'x'
    yield a
    try:
        b.v = (1, 2)
    except ValueError as e:
        b = [1, 2]
        c.v = [([1, 2] % None), (14 + c)]
        e = c
    finally:
        a, *d = f'{a}-{c!r:>3}'
        b = c = 1.5[::-1]
        a = True
    show((None[18] ^ any(c)), [c for j in range(2) if [True for k in range(3) if (a & 10)]])
class C1:
    a, b, c = 4, -2, [3]
    try: w = -1[-4]
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return a
    @property
    def p(self): a = b = c = self.v; return []
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 0, [4, 5, 6], 'txt'
    try:
        b, *c = ({1} ^ (1, 2)[:2])
    except Exception as err: tb()
    try:
        d = ((a * 'foo') in (None - {1}))
    except Exception as err: tb()
    try:
        b = [1, 2]
    except Exception as err: tb()
    try:
        for i in g1():
            try:
                for b in range(4):
                    a = (f0(*17) | f0(x=[1, 2]))
                    a[0] = (True % (v := 19))
                for a in g1():
                    c = bool((None).add(5))
                    b, d = ({1.5: b, **{}} | True)
                    b, c = (({'k': 1} + {'k': 1}) | -5)
            except ValueError as e:
                a[0] %= [15, b]
                return (max({1})).sort()
            else:
                try:
                    a[-1] = c
                finally:
                    c = (a | ({1} - None))
                    a[-1] = 'foo'
                return ({[]: 11, **{'k': 1}} < -5)
                show(f0(f'{a}-{a!r:>2}'), f1())
            finally:
                d = [1, 2]
    except Exception as err: tb()
    try:
        c[:1] = c
    except Exception as err: tb()
    try:
        if (lambda *q: ([] is 'foo'))():
            b = {'k': 1}[1:]
        elif sum((c // 'ab')):
            [b, (d, e)] = (f0(*True) | 4[-5])
        else:
            if (min(b) if f2(a, (1, 2)) else (lambda q, w=2: c)(1, 2)):
                b = ([1, 2] // None)
                a[0] -= [1, 2]
                for i, j in {'k': 1}:
                    [a, (c, e)] = (lambda q=1: True[14])(1)
                    d = min((c < None))
    except Exception as err: tb()
    try:
        b.v = {((1, 2) or {1}): ([] + -5), **{}}
    except Exception as err: tb()
    try:
        for b in zip([1, 2], 'ab'):
            try:
                c //= (c - [])
                c = (v := (b * []))
            finally:
                c %= ([1, 2] - c)
                b.v = (u := ([] + 13))
                show({'k': 1}, f'{b}-{c!r:>2}')
            a |= (v := (1, 2))
            n3 = 4
            while n3 > 0:
                n3 -= 1
                if ({{'k': 1}: -3, **dict(z=1)} if {'k': 1} else (b // (1, 2))):
                    c = 'ab'
                    a, *d = 'x'
                else:
                    d = ([None, True] | 1.5)
                for b in zip([1, 2], 'ab'):
                    e = (not f'{b}-{c!r:>6}')
                    a, d = (u := [1, 2][11])
                    a = dict((w := 1))
                try:
                    c = f0(x=True)
                finally:
                    b = c
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x, y=2):
    a, b, c = 6, [1, 2, 3], None
    a.v = enumerate(f1(c, 'x'))
    try:
        if tuple((u := 1.5)):
            a = [len({'k': 1}) for i in range(4)]
        show(((-1 * 1.5)).count(1), (c | -1))
        a[0] *= (None == (1, 2))
    except (KeyError, IndexError):
        c -= (not [1, 2])
        b = ([[1, 2], c] or True)
    except Exception as z:
        show(type(z).__name__, z)
    try:
        if ((lambda *q: 8)() not in []):
            a, c = ((lambda q=1: {1})(1) & C1([]).m())
            c = (type(9) not in {1})
        for a in zip([1, 2], 'ab'):
            a[0] = (f1(x=-3) ^ ({1} | []))
        else:
            b = c = {'k': 1}
            b = {f2(c): ('ab' != 1.5), **1.5}
            e = (1, 2)
    except (KeyError, IndexError):
        with M((b + {'k': 1})) as b:
            a, *d = (({'k': 1} + []) > a)
        del c
        b, *c = ([1, 2] ^ {'k': 1})[1:]
    except Exception as z:
        show(type(z).__name__, z)
    try:
        b = (lambda q=1: {'foo': b, **c})(1)
        d = [(lambda q: (1, 2))(1) for j in range(1)]
        d = (a // (1, 2))
    finally:
        raise ValueError((b ^ {'k': 1})) from OSError(1)
        a //= ({1} < {'k': 1})
        d = ('x' ^ ((1, 2)).append(1))
    return ([1, 2] // {'k': 1})
def f1(x=1):
    a, b, c = 11, {1: 2}, x
    global u
    try:
        show(f1(*15), 1.5)
    except AttributeError as e:
        for a in enumerate([5, 6]):
            e = {C1().m(): (not a), **dict(z=1)}
        del c
        try:
            e = ((lambda *q: 14)(1) | C0().s())
        except ValueError:
            c = {((1, 2) in {1}): (v := c), **{}}
        except Exception as z:
            show(type(z).__name__, z)
    except Exception as z:
        show(type(z).__name__, z)
    finally:
        show(({1} + C1().m()), (1.5 // (1, 2)))
        with M(c) as b:
            e = {((1, 2) if 7 else [1, 2]): len(True), **[]}
        a, *c = f1((13 is not 1.5), -5)
    if None:
        with M(([] if {1} else None)) as b:
            c = 'ab'
            b, *c = ({'k': 1} + [])[[[] for j in range(1) if ((1, 2) and b)]]
            [a, (c, e)] = (None > f'{b}-{c!r:>8}')
    a[0] %= (not -4)
    show(((c and [1, 2]) == True[-4]), (not None))
    return f1(**True)
def f2(*x):
    a, b, c = -1, {1: 2}, None
    show(C1(({'k': 1} + 'ab')).m(1), (u := None))
    assert ((v := b) - ([1, 2] + {1})), (True and None)
    try:
        d = 7
    except (KeyError, IndexError):
        if [True, (1.5).get(1, 2)]:
            c = (u := {c: None, **{}})
            c = (not True)
        if 14:
            c = (8 * ('foo' if 7 else c))
        elif ((w := []) if True else (lambda **q: 1.5)(1, 2)):
            b = (lambda q=1: ({1} * {1}))(*[1, 2])
            [a, (d, e)] = [c[1:] for k in range(4) if (w := a)]
        a, *c = ((lambda q: 'x')(q=3) - (19 // 13))
    finally:
        if (v := c):
            b = d = ({'k': 1} % {1})
            a, *d = ((True % a) * C0().s())
            c = (lambda q=1: 'ab')()[:2]
        a += 19
    try:
        for b in range(2):
            a, *d = True
        b = ({1.5: 1.5, **{}} | (not (1, 2)))
    except AttributeError:
        if None:
            b = C0({-5: c, **dict(z=1)}).k()
        else:
            a, c = 'ab'
        a[0] %= []
        with M((1, 2)[::-1]) as b:
            b, *c = {{1}: (1, 2), **a}
            d = (('foo' or 18) if a else set([]))
    except Exception as z:
        show(type(z).__name__, z)
    return {1}
def g0(x=2):
    a, b, c = x, [1], 'g'
    c *= {[]: c, **dict(z=1)}
    yield from [1, 2]
    with M(([1, 2] - c)) as b:
        a = yield [{'k': 1} for k in range(4) if {'x': 1.5, **[1, 2]}]
        a -= [2 for k in range(1) if (a == c)]
    yield a
    if f1(**[]):
        c = type((True * c))
        a, d = {(1.5 & c): (True ^ True), **{}}
    else:
        d = []
    n1 = 4
    while n1 > 0:
        n1 -= 1
        c = (c | (w := []))
        b, c = b[4]
class C0(list):
    a, b, c = 11, 6, [3]
    try: w = c[::-1]
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (((1, 2) not in None)).count(1)
    @property
    def p(self): a = b = c = self.v; return ({a: True, **dict(z=1)} & 4[1:])
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    try:
        b, *c = 'x'
    finally:
        a.v = (lambda **q: (not -1))(q=3)
        c[0] = (1, 2)
    show(b, b)
    try:
        yield [][1:]
    finally:
        a = [1, 2]
        b = b
    yield a
    b = (u := (1, 2))
    c = C0((-3 % {1})) + 1
class C1(C0):
    a, b, c = 14, 11, [3]
    try: w = -2
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return [['foo', 1], ({'k': 1} % {1})]
    @property
    def p(self): a = b = c = self.v; return [({'k': 1} in {1}) for k in range(3)]
    @staticmethod
    def s(): return 5
def t1():
    a, b, c = 12, [4, 5, 6], 'txt'
    try:
        a = None
    except Exception as err: tb()
    try:
        if tuple([[1, 2] for j in range(1)]):
            a[0] += ('x' == {'k': 1})
            a[0] -= ('x' * (1, 2))
    except Exception as err: tb()
    try:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            if None:
                raise ValueError([1, 2][::-1]) from OSError(1)
                with M(6) as a:
                    b = (w := (None - (1, 2)))
                    b = (1, 2)
                    c = []
            elif ((1.5 - {1}) + (7 ^ {'k': 1})):
                with M((10 | [])) as b:
                    c = (1.5).append(1)
                    c = [[] for k in range(2) if (None & True)]
            else:
                try:
                    b, d = ([b for k in range(3) if f'{a}-{c!r:>4}'] % (v := 'foo'))
                except TypeError as e:
                    [a, (d, e)] = ((1.5).real & (v := {1}))
                except Exception as z:
                    show(type(z).__name__, z)
                continue
            continue
            a, *c = ({1} and [0 for i in range(4)])
    except Exception as err: tb()
    try:
        b = (u := 13)
    except Exception as err: tb()
    try:
        a[0] *= []
    except Exception as err: tb()
    try:
        e = f0(({'k': 1} if {'k': 1} else -4))
    except Exception as err: tb()
    try:
        try:
            c = -3
            try:
                for i, j in g0(3):
                    a = (abs({'k': 1}) + ([1, 2] * a))
                n4 = 1
                while n4 > 0:
                    n4 -= 1
                    a, *d = f1(y=1, x=2)
                    a = ([1, 2] or 16)[1:]
            except ZeroDivisionError:
                try:
                    b.v = ([{1}, True] // (1.5 if a else c))
                    e = ('ab' or [1, 2])
                except ValueError:
                    b, *c = (({'k': 1}).append(1) if {c: True, **b} else ([] + [1, 2]))
                except Exception as z:
                    show(type(z).__name__, z)
                try:
                    b, d = (not (1, 2))
                except TypeError:
                    a, c = tuple(('ab' % 'x'))
                else:
                    c = (C0().m() // (w := c))
                finally:
                    a = (15 % f1())
                a = (v := ({1} // a))
        except Exception:
            n3 = 4
            while n3 > 0:
                n3 -= 1
                for a in g1():
                    a['k'] = (1, 2)
                b = b
        except Exception as z:
            show(type(z).__name__, z)
    except Exception as err: tb()
    try:
        b = d = f2(*[1, 2])
    except Exception as err: tb()
    try:
        for b in ('foo' * 'ab'):
            n3 = 1
            while n3 > 0:
                n3 -= 1
                b = ('foo' ^ (b * {1}))
                try:
                    [b, (c, e)] = 10
                finally:
                    b = c = b
                    d = {([] // (1, 2)): (b or 13), **{}}
                c = -3
            a, *d = ([]).keys()[19]
    except Exception as err: tb()
    try:
        b = f0(*b)
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
