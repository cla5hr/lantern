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
    a, b, c = 6, 'abc', None
    d = -4
    for i in enumerate([5, 6]):
        for b in g1():
            b = (('x' | (1, 2)) & (b if True else 1.5))
            c = ('foo' - (a if a else a))
            c = ({True: True, **dict(z=1)} not in C1().m(1))
        break
    else:
        for a in g1():
            a, c = C1(True)[1]
            a[0] = (f'{a}-{c!r:>6}').append(1)
        try:
            c = True
            b = ([c for j in range(3)]).append(1)
            d = (lambda q=1: [b, 'x'])(*[1, 2])
        except ValueError as e:
            a = type(f'{b}-{a!r:>6}')
            b = (((1, 2) & 1.5) * f0(y=1, x=2))
        else:
            a, d = ((b // {1}) if None else (c // a))
            b = c = C0().w
            b = ((u := {'k': 1}) % str(c))
        b -= f'{a}-{b!r:>6}'
    b = d = ((None * None) | ({1}).pop())
    show([(17 ^ (1, 2)), ([] % [])], 7[::-1])
    return f'{c}-{b!r:>2}'
def f1(x, y=2):
    a, b, c = -1, 'abc', None
    b = (([] or {'k': 1}) & (lambda q, w=2: a)(1))
    if f'{a}-{a!r:>4}':
        c = (C0().m(1) is a)
        del c
    else:
        del b[0]
    return (w := (18 ^ None))
    b = {1}
    return {[1, 2]: 'foo', **{}}[1:]
def f2(*x):
    a, b, c = -3, {1: 2}, None
    c = f0(**[1, 2])
    b += (1.5 if [] else None)
    del c
    try:
        b = (w := (True * 10))
        assert (lambda q: ({1} and {'k': 1}))(1), (lambda q: c)()
        try:
            c = 16
            e = []
            b = 'ab'
        except (KeyError, IndexError):
            a.v = ((True).real if ([]).real else b)
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            a.v = ((1.5 ^ []) % (None ^ b))
            b, *c = b
    except TypeError as e:
        return (not (17 == {1}))
        a, d = b
    except Exception as z:
        show(type(z).__name__, z)
    return (w := [b for i in range(1) if (True ^ {'k': 1})])
def g0(x=2):
    a, b, c = x, [1], 'g'
    b = c = None
    try:
        a[0] |= [0, [1, 2]]
    finally:
        a, *d = {1}[:2]
    show({'k': 1}, b)
    yield a
    show((c if (c or 7) else [None, c]), any({'k': 1}))
    a[0] //= None
class C0(list):
    a, b, c = 14, 7, [3]
    try: w = ((1, 2) or c)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return len((not (1, 2)))
    @property
    def p(self): a = b = c = self.v; return ('x' if c else b)[-2]
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
def g1(x=2):
    a, b, c = x, [1], 'g'
    if [[[1, 2] for i in range(4) if (w := None)], {1}]:
        a = (1, 2)
        if (True % ({'k': 1} // [1, 2])):
            c = (f0() ^ 'ab')
        elif ((1.5 % True) not in (15 if 17 else [])):
            b = d = {'ab': ((1, 2) | []), **b}
        for i in range(5):
            b = (C0().s() // (1, 2)[::-1])
            c.v = [([]).append(1), [-2, []]]
            d = (f'{b}-{b!r:>3}' - f'{c}-{a!r:>7}')
    elif ((a in []) % -5):
        b = ([8 for k in range(1)]).extend([7])
        if f0(*a):
            c[1] = ([(1, 2) for i in range(1)] ^ [[] for i in range(4)])
            b, *c = len(None)
        elif [1, 2]:
            d = ((not None) - {1})
            d = ((a // 7) is not {1})
            a = d = (lambda q: (4 if [] else c))(*[1, 2])
    else:
        a = C1().w
        a, *d = ((lambda *q: None)(*[1, 2]) & ([1, 2] // c))
        if (('ab' % True) ^ ('x' == 5)):
            a[:1] = 12
            a, d = sum((None is None))
            b['k'] = (c if {1} else (not {'k': 1}))
        elif [1, 2]:
            b[:1] = (1, 2)
            c = a
    a = ((b * 1.5) and {{1}: a, **{}})
    for a in g0(3):
        with M(f'{c}-{c!r:>2}') as b:
            d = c
        b = [(19).count(1) for i in range(3)]
        continue
    yield a
    for i, j in range(2):
        b = ((lambda q: None)(1, 2) ^ ([1, 2] is not 'ab'))
        a = [('x' + None) for j in range(4) if {1}]
        b, d = 1.5
    else:
        a, *d = ({1}[[1, 2]] is not 1.5)
        a[0] = (((1, 2) * (1, 2)) ^ (c * a))
    del a
class C1(C0):
    a, b, c = 9, 12, [3]
    try: w = f'{a}-{a!r:>3}'
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((w := c) if [15 for i in range(3)] else (1.5 & None))
    @property
    def p(self): a = b = c = self.v; return 'x'
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t0():
    a, b, c = 17, [4, 5, 6], 'txt'
    try:
        b = (f'{b}-{c!r:>8}' or [(1, 2), 'x'])
    except Exception as err: tb()
    try:
        c = None
    except Exception as err: tb()
    try:
        c = [C1().k() for j in range(2)]
    except Exception as err: tb()
    try:
        b = ((1, 2) < {1})
    except Exception as err: tb()
    try:
        with M(c[1:]) as a:
            e = (([] > b)).update({3: 4})
    except Exception as err: tb()
    try:
        b[:1] = [13, ((1, 2) & True)]
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x=1):
    a, b, c = -1, {1: 2}, x
    global u
    del c
    show(((1.5 if [] else 1.5) <= ({'k': 1} ^ -3)), 7)
    try:
        try:
            b, c = (f'{c}-{c!r:>2}' & (c % -2))
            a, *d = (1, 2)
        except ZeroDivisionError as e:
            c = {'k': 1}
            d = ((c + []) & ({1}).real)
            b = c = (C1().m(1) % (a != 1.5))
        else:
            a, *d = b
            a = (None // 1.5)
            d = ((True or (1, 2)) ^ [(1, 2) for j in range(2)])
        for i, j in enumerate([5, 6]):
            a = ((u := {1}) % b)
            d = (1, 2)
            b = (1.5 + 19)[::-1]
        a[0] |= repr(10)
    except Exception as e:
        for i in enumerate([5, 6]):
            a['k'] = []
            a, *d = [1, 2]
        return [any({'k': 1}) for j in range(2) if 1.5]
        show([], f2([]))
    else:
        b = set((lambda *q: 1.5)(q=3))
        b = (['foo' for i in range(2) if f'{c}-{a!r:>4}'] * {1.5: (1, 2), **'x'})
        try:
            e = -1
        except (KeyError, IndexError):
            b = {1}
            [a, (c, e)] = (not (a if 11 else 0))
            d = ({1} * [1.5, {1}])
        else:
            b, *d = sum([])[6]
        finally:
            a.v = (not ([1, 2] + 14))
            d = ((None).upper() and (c % 'x'))
            c = {(-2 | c): (True and {1}), **13}
    finally:
        b['k'] = f'{b}-{b!r:>1}'
    try:
        show([(None % 'x') for j in range(3)], (not b))
        a[0] %= f'{a}-{a!r:>3}'
    except Exception:
        b = [('foo' * (1, 2)), ((1, 2) and 1.5)]
        e = list({-5: [1, 2], **True})
        for i in range(1):
            a = [f0(**True) for j in range(2) if 'x']
            a = b
    except Exception as z:
        show(type(z).__name__, z)
    return b
def f1(x=1, /, y=3):
    a, b, c = -4, 'abc', 1.5
    show((a == enumerate(1.5)), (v := True))
    b = d = ((c and (1, 2)) // [{'k': 1}, None])
    try:
        try:
            [b, (c, e)] = 14
        except Exception:
            d = ((1.5 if 'foo' else a) + (lambda q, w=2: b)(q=3))
            d = a
        else:
            d = b
            a, *d = (({1} % {1}) % (c).extend([7]))
        try:
            e = ((u := {1}) - [1, 2])
            c = [f'{a}-{a!r:>4}', C1([1, 2])]
            a.v = (1, 2)
        except ZeroDivisionError:
            d = ((1, 2) // {1})
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            e = {1}
            b = int(a[:2])
            a = d = ((1, 2) < b)[(lambda q: 'ab')(*[1, 2])]
    except AttributeError:
        a = 'x'
        c = (c > (True - a))
    if [(c or {1}), (not 13)]:
        c += [True for j in range(3) if ((1, 2) * 'x')]
        try:
            b = 'ab'
            b.v = ([1.5 for k in range(1)] + ([] // c))
            d = ((None < -1) % ('foo' and (1, 2)))
        except ValueError as e:
            a = [1, 2]
            [a, (c, e)] = (f'{c}-{b!r:>2}' % {'k': 1})
            a, d = (([1, 2] is not [1, 2]) > f'{a}-{c!r:>4}')
        except Exception as z:
            show(type(z).__name__, z)
        a = ((not 16) | ('foo' * 'foo'))
    else:
        a *= {'k': 1}
    return (lambda *q: enumerate([]))(1)
def f2(*x):
    a, b, c = 9, [1, 2, 3], 1.5
    if ({b: [], **{'k': 1}} and ('foo' if [] else True)):
        [b, (c, e)] = ([] ^ f2())
        show(-3, b)
    if b:
        for b in [(lambda q=1: a)(*[1, 2]) for i in range(3)]:
            c = {True: f'{c}-{c!r:>6}', **{}}
            c = 9
        del a
    e = (v := (lambda q: c)())
    if ((True | c) % {{1}: (1, 2), **{}}):
        c = [((1, 2) or 17) for j in range(1) if {None: 'ab', **dict(z=1)}]
        if f'{a}-{c!r:>1}':
            [b, (d, e)] = True
            e = ((c & [1, 2]) and [a for k in range(1)])
            b = d = c
        elif (None < [17 for k in range(2) if (a > b)]):
            a = ((11 ^ {1}) - True)
        else:
            a, *c = -2
            a, *c = [((1, 2) | -5), []]
    return {1}
def g0(x=2):
    a, b, c = x, [1], 'g'
    c *= (None | True)
    n1 = 3
    while n1 > 0:
        n1 -= 1
        show(f2(x=1.5), C1().p)
    try:
        for i, j in range(2):
            b = ((10 if True else b) * {1})
            a = (12 < ({1} and c))
        n2 = 2
        while n2 > 0:
            n2 -= 1
            b[0] = (lambda q=1: C1(True) + 1)(q=3)
            e = -4
            b, d = sum(f0(x='ab'))
        if 13:
            e = [({'k': 1} - b) for j in range(3)]
            a = True
        elif ({1} % [True for i in range(4) if {'k': 1}]):
            [a, (d, e)] = ('ab' == f'{a}-{b!r:>2}')
            a = f'{c}-{a!r:>5}'
            b = c = ((lambda *q: [])(*[1, 2]) > [])
        else:
            d = C1(([] ^ b)).k()
    except TypeError as e:
        for i in 5:
            b = []
            b = {'k': 1}
        else:
            e = ({1} + ([] // a))
        a, *c = f2(*a)
    yield a
    e = 'foo'
    a, c = (None | [1, 2])
class C0:
    a, b, c = -5, -1, [3]
    try: w = ({'k': 1} is None)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (((1, 2) | {1}) + (lambda *q: 'foo')(*[1, 2]))
    @property
    def p(self): a = b = c = self.v; return 1.5
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
def g1(x=2):
    a, b, c = x, [1], 'g'
    for i in g1():
        b //= [1, 2][19]
    b = c = f'{c}-{b!r:>8}'
    try:
        for b in g1():
            a.v = ((None * b) if [1, 2] else [{1} for i in range(3) if {9: 2, **dict(z=1)}])
            b, *c = None
    except TypeError:
        b, d = 'foo'
        d = ([True, c] + b)
    except Exception as z:
        show(type(z).__name__, z)
    yield a
    try:
        a = d = C0([[1, 2] for j in range(4)]) + 1
        e = [1, 2]
    except ZeroDivisionError as e:
        b = [1, 2]
        [b, (d, e)] = True
        [a, (c, e)] = {[9 for i in range(1)]: all(c), **{}}
    a[0] = None
class C1(C0):
    a, b, c = 0, 6, [3]
    try: w = (4 & True)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 13
    @property
    def p(self): a = b = c = self.v; return ((lambda *q: None)(q=3) or (u := None))
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
def t1():
    a, b, c = 14, [4, 5, 6], 'txt'
    try:
        show(((15 is not 'x') not in b), (None and None))
    except Exception as err: tb()
    try:
        for a in enumerate([5, 6]):
            d = (({1} != (1, 2)) if [-1, a] else sorted({1}))
            show((True[-1] * (not {'k': 1})), [[], []])
    except Exception as err: tb()
    try:
        a, c = (not f'{b}-{b!r:>6}')
    except Exception as err: tb()
    try:
        c //= f'{c}-{c!r:>4}'
    except Exception as err: tb()
    try:
        c = ({{1}: {'k': 1}, **dict(z=1)} is not {c: None, **[]})
    except Exception as err: tb()
    try:
        e = (('ab' + -2) and ((1, 2) - a))
    except Exception as err: tb()
    try:
        for b in (({'k': 1} is not None) if (b + 1.5) else 15):
            return 1.5
            try:
                a |= 2
                if [1, 2]:
                    a, d = (c % ({1} if 1.5 else (1, 2)))
                show({[]: (v := {1}), **[]}, (9 & True))
            except TypeError as e:
                break
            except Exception as z:
                show(type(z).__name__, z)
            finally:
                a = {1}
                try:
                    e = f'{a}-{c!r:>7}'
                except ValueError:
                    a = ([] | [1, 2])[1:]
            for b in enumerate([5, 6]):
                for b in g0(3):
                    a, d = [][::-1]
                    a = 'foo'
                    e = (None[1:] if (None % -3) else [])
        else:
            b = ((w := 'ab') // b)
            a = c
    except Exception as err: tb()
    try:
        b = ((4 or 1.5) if (b and []) else C0().m())
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
