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
def f0(x):
    a, b, c = 16, 'abc', None
    e = [{'k': 1} for k in range(1)][::-1]
    for a in g1():
        for b in zip([1, 2], 'ab'):
            d = (True | {1})
        else:
            b = d = ([{1} for k in range(1)] % sorted([]))
        e = (f0(**c) + C1(c).v)
    else:
        c %= (a & a)
        a[0] = (([] | 'foo') if [[1, 2], 18] else (b or b))
        c |= (1.5).update({3: 4})
    [a, (c, e)] = (c - (a == True))
    [b, (c, e)] = f0(x=(1, 2))
    return (({1}).add(5) if True else {1}[-1])
def f1(x):
    a, b, c = 14, [1, 2, 3], x
    d = 1.5
    if enumerate(({'k': 1} <= -2)):
        c = 5
    c = {C0().p: 14, **{}}
    if (lambda **q: all('ab'))(q=3):
        b *= []
        a = [f'{b}-{c!r:>1}', (True - 19)]
    return ((1, 2)[1:] is not [6 for j in range(1) if C1(4).m()])
def f2(*, x=5):
    a, b, c = 15, 'abc', x
    for i, j in g0(3):
        b |= ([] is -1)
    if ['foo', (19).extend([7])]:
        c %= (12).keys()
        c[:1] = c
    else:
        del b[0]
    for i, j in g1():
        with M(((1, 2) + [])) as a:
            b = (lambda q=1: b)(1, 2)
            d = ((not True) + a[1:])
            a, *d = f2()
        show((lambda *q: (not (1, 2)))(1), c)
        a = (b).add(5)
    b = {1}
    return ([None for k in range(3) if type([1, 2])] % C1().m())
def g0(x=2):
    a, b, c = x, [1], 'g'
    return ((14 + (1, 2)) * ('ab' * c))
    c += a
    a[0] //= (None - None)
    yield a
    try:
        e = (None & 'foo')
    except (KeyError, IndexError) as e:
        a = c = [({'k': 1}).copy(), abs('ab')]
    except Exception as z:
        show(type(z).__name__, z)
    if (u := True):
        e = ((True < True) > ('ab' - {'k': 1}))
    else:
        b = c = [([] is (1, 2)), [1.5, 'foo']]
class C0(list):
    a, b, c = 11, 19, [3]
    try: w = 1.5
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return f0(('x' + True))
    @property
    def p(self): a = b = c = self.v; return f2(f1(), [1, 2])
    @staticmethod
    def s(): return 5
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    del e
    with M(f0(x={'k': 1})) as b:
        assert ([{1}, a] | c[10]), (lambda *q: [1, 2])(1)
        for i in g0(3):
            b, *c = (({'k': 1} ^ b) & (7 | c))
    yield from [1, 2]
    yield a
    b = (a <= None)
    n1 = 4
    while n1 > 0:
        n1 -= 1
        a, d = {'k': 1}
class C1:
    a, b, c = 4, -4, [3]
    try: w = str(c)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ([] > (1.5 // 1.5))
    @property
    def p(self): a = b = c = self.v; return (v := [1, 2][1:])
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t0():
    a, b, c = 9, [4, 5, 6], 'txt'
    try:
        if ((not 'ab') & b):
            del b[0]
    except Exception as err: tb()
    try:
        return 'x'
    except Exception as err: tb()
    try:
        b, d = -1
    except Exception as err: tb()
    try:
        try:
            b = (1, 2)
        except TypeError:
            a[-1] = sum(4)
            del b[0]
            n3 = 3
            while n3 > 0:
                n3 -= 1
                b, d = (not (a if b else None))
                for i, j in g0(3):
                    b = 1.5
                    b = []
                    b = f'{a}-{b!r:>8}'
        else:
            show(((True * []) | (None // [])), ((1, 2) and []))
    except Exception as err: tb()
    try:
        try:
            [b, (d, e)] = str((c | [1, 2]))
            show((10 | True[-4]), (a if (1, 2) else 'foo'))
        except ZeroDivisionError as e:
            e = {1}
        else:
            a = (((1, 2) % []) ^ ({1} < 1.5))
        finally:
            c = C0().m(1)
    except Exception as err: tb()
    try:
        b = [1, 2]
    except Exception as err: tb()
    try:
        for a in g0(3):
            c //= bool(b)
            del a
        else:
            for i, j in zip([1, 2], 'ab'):
                c.v = (not (10 | {1}))
                b = (((1, 2) * 0) if ([] if -2 else 1.5) else (1.5 | -3))
                try:
                    e = repr((not {'k': 1}))
                except TypeError:
                    b, *d = ([1, 2] and {1})[:2]
                    d = ((1, 2) // a)
                    e = [(True if (1, 2) else None), -1]
            show([], (c - None))
    except Exception as err: tb()
    try:
        assert a, f2({'k': 1}, None)
    except Exception as err: tb()
    try:
        for i in zip([1, 2], 'ab'):
            break
            try:
                d = b
                with M(([] is True)) as a:
                    a, *d = ((v := None) & a[-3])
            except (KeyError, IndexError):
                c = type({'k': 1})
                break
                show((lambda *q: 'foo')(q=3), f0(*True))
            else:
                a %= [{'k': 1}, 9]
                for b in None:
                    [b, (d, e)] = (C1().v * ([1, 2] != {1}))
                    b[0] = a
                    [a, (c, e)] = {'ab': (True is b), **1.5}
                else:
                    b[1] = {1}
                b = []
    except Exception as err: tb()
    try:
        b, *c = ((b // c) is (1.5).extend([7]))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(*, x=5):
    a, b, c = 6, [1, 2, 3], None
    for b in enumerate([5, 6]):
        for b in enumerate([5, 6]):
            a = c = (b % (not a))
            b = ((not 9) and C0()[1])
        e = (None or ({'k': 1} is not (1, 2)))
    e = abs((c if [1, 2] else 'foo'))
    b = ((b % [1, 2]) // ('x' and [1, 2]))
    return (((1, 2) is not True) % ([1, 2] ^ [1, 2]))
    return (max({'k': 1}) or {[1, 2]: True, **{}})
def f1(*x):
    a, b, c = 19, 'abc', x
    a = (u := f1(*8))
    for a in g0(3):
        if ((b).upper() - (True * b)):
            b.v = -4
            b, c = {(c // {'k': 1}): (lambda q: (1, 2))(), **{}}
            c.v = []
        elif (abs(True)).pop():
            e = (not True)
            b = C1(((1, 2) * {'k': 1})).w
            a, c = 2
        a, c = ({{'k': 1}: True, **{}} % None)
        try:
            a, d = ([{1}, (1, 2)] > any(19))
        except (KeyError, IndexError):
            [a, (c, e)] = c
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            [b, (c, e)] = [([1, 2] is not {1}) for i in range(4) if (not c)]
            [a, (d, e)] = 1.5
            a = (({'k': 1} + {'k': 1}) is not [1, 2])
    if b:
        b *= (19 % c)
        e = (lambda *q: [-1 for k in range(2)])(1)
    a = (('foo' and 'x') & (c | -1))
    return 1.5
def f2(x=1):
    a, b, c = 18, {1: 2}, None
    for i, j in zip([1, 2], 'ab'):
        try:
            c = (b[:2] % (lambda q: a)())
            [a, (c, e)] = [a[:2], (lambda q, w=2: (1, 2))()]
        except ValueError:
            d = {[None, [1, 2]]: None[1:], **dict(z=1)}
            a.v = a
        finally:
            b = (f'{b}-{b!r:>3}' != (w := [1, 2]))
        b = None
    else:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            b, *c = 1.5
            [b, (c, e)] = {f0({'k': 1}): f0(), **{}}
        n2 = 1
        while n2 > 0:
            n2 -= 1
            b = c = (({1} not in 'ab') == ('x' & 'x'))
            a = 14
            d = (([] // {'k': 1}) in ([] + None))
        c //= ('x' // 'x')
    b = (a ^ (c ^ {'k': 1}))
    c = ((None | []) if None else ('x' * 2))
    if ([[], c] * []):
        n2 = 3
        while n2 > 0:
            n2 -= 1
            c = (w := C1(b)[1])
            b = 1.5
            b, c = f0({1}, 12)
        e = [({1} % 0) for j in range(1) if [(1, 2), [1, 2]]]
        show([(11 + 17) for i in range(4) if (None == b)], [(1, 2) for j in range(3) if (not 1.5)])
    else:
        d = (f2(True, c) // f0())
        c = None
    return (C0(-4).s() not in f'{b}-{c!r:>2}')
def g0(x=2):
    a, b, c = x, [1], 'g'
    del c
    b = ([[1, 2], 1.5] | [[], 19])
    for a in zip([1, 2], 'ab'):
        continue
        b = (((1, 2) & c) < (not c))
    yield a
    a = c = ((-3 & {1}) + (1, 2))
    c = 1.5
class C0:
    a, b, c = 17, 8, [3]
    try: w = [1, 2]
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (c).pop()
    @property
    def p(self): a = b = c = self.v; return ((1, 2)).get(1, 2)
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    e = (['ab' for i in range(4) if {'k': 1}] == -5[2])
    [b, (d, e)] = (u := (c is c))
    b = ((a * 1.5) | (a & 'foo'))
    yield a
    b = d = ({'k': 1} if 17 else None)[::-1]
    try:
        c = (lambda q, w=2: [])(1)
    except ZeroDivisionError:
        a = 4
        [b, (c, e)] = C0().m(1)
    else:
        b, *c = {1}
class C1:
    a, b, c = 12, 8, [3]
    try: w = ('foo' * True)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (not ({1} and a))
    @property
    def p(self): a = b = c = self.v; return ((v := 'ab') + 'x')
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = 9, [4, 5, 6], 'txt'
    try:
        if ((c in []) or b[::-1]):
            b = ((a + 'x') ^ ({'k': 1} + 'x'))
    except Exception as err: tb()
    try:
        try:
            c = {'k': 1}
            if (({'k': 1} + {1}) & c):
                b = len(('ab' - True))
            else:
                raise TypeError({'k': 1}) from OSError(1)
            a[0] %= (w := 1.5)
        except ValueError:
            a = d = repr((b).nope)
            show(((not b) > ('ab').real), ({1}).keys())
            for i in enumerate([5, 6]):
                b %= (1.5 | [1, 2])
        finally:
            if (((1, 2) % []) != ({'k': 1} & [1, 2])):
                for b in g1():
                    e = {1}[::-1]
                a //= C0().p
                return 13
            elif b:
                if True:
                    c = ((u := (1, 2)) & (w := {1}))
                    b['k'] = (not [None, {1}])
                    c = (None - c)
                elif f0(*1.5):
                    d = {(1.5 * None): str(1.5), **dict(z=1)}
                    b, *c = [({'k': 1} + c), 'x']
                else:
                    e = ((b - None) if bool((1, 2)) else ([1, 2] + {1}))
                    b, *d = f0((b - []), 1.5)
                for i, j in range(4):
                    a = None
                    d = ((None if -3 else 1.5) & {(1, 2): 18, **dict(z=1)})
    except Exception as err: tb()
    try:
        c = c
    except Exception as err: tb()
    try:
        c -= [b, b]
    except Exception as err: tb()
    try:
        raise TypeError(10)
    except Exception as err: tb()
    try:
        for b in enumerate([5, 6]):
            del e
            b[1] = (lambda q: ({'k': 1} not in [1, 2]))(q=3)
    except Exception as err: tb()
    try:
        a = ([10 for i in range(1) if f'{a}-{a!r:>2}'] | len({'k': 1}))
    except Exception as err: tb()
    try:
        try:
            n3 = 4
            while n3 > 0:
                n3 -= 1
                try:
                    b = c = 15
                    a = None
                    e = (not (None).keys())
                except ZeroDivisionError as e:
                    b = (lambda q, w=2: C0({'k': 1}).v)()
                if f0((a not in 'foo'), c):
                    a = ((not None) & C1().v)
                    b = (19 or [5 for i in range(4)])
                    a = (not (a | {'k': 1}))
                else:
                    c = sorted([1, 2])
            if [(b // b), [][-4]]:
                for b in g0(3):
                    [b, (c, e)] = {1}
                else:
                    a = c = (not (lambda q, w=2: [1, 2])(1, 2))
                    [b, (d, e)] = ((-1).append(1) and (not (1, 2)))
                    a = (({'k': 1} * [1, 2]) & [])
                b = c = (C1(None) == 1 - 'foo')
            e = (None % True)
        except Exception:
            if b:
                c %= (True - 1.5)
            for i in f'{a}-{c!r:>7}':
                try:
                    b = ((1.5 // (1, 2)) < (lambda q=1: 1.5)(q=3))
                    [a, (c, e)] = f'{a}-{b!r:>8}'
                except AttributeError as e:
                    a = ([] > a)
                except Exception as z:
                    show(type(z).__name__, z)
                finally:
                    [b, (c, e)] = C0(f'{a}-{c!r:>4}').w
                    d = f'{c}-{c!r:>8}'
                assert (lambda q, w=2: ([1, 2] % {'k': 1}))(), ({'k': 1} or 1.5)
                if []:
                    a.v = [c[:2] for i in range(3) if (12 - None)]
                elif f1(x=19):
                    c = ([1, 2]).index(1)
                else:
                    d = (not tuple([]))
                    e = [(not 1.5) for i in range(2)]
                    a = (b[1:] <= (8 // -3))
            else:
                e = ({1} % 1.5)
                n4 = 3
                while n4 > 0:
                    n4 -= 1
                    b = []
            for b in range(3):
                e = (({'k': 1}).index(1) % {'k': 1})
        except Exception as z:
            show(type(z).__name__, z)
    except Exception as err: tb()
    try:
        b, c = (v := [a for i in range(1)])
    except Exception as err: tb()
    try:
        show(True, [])
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
