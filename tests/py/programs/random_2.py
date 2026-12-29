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
def f0(*x):
    a, b, c = 15, {1: 2}, 1.5
    for a in enumerate([5, 6]):
        n2 = 4
        while n2 > 0:
            n2 -= 1
            a, *c = [(True == b) for k in range(2)]
            b = {(1, 2): None, **{}}[17]
        d = ((-3 ^ {'k': 1}) ^ {'k': 1}[:2])
        try:
            e = c
            b, *d = [[[1, 2] for k in range(4) if ([1, 2] % a)], [18, {1}]]
        except ValueError:
            d = ((16 if 'ab' else b) < C1(None).w)
        else:
            e = (f'{c}-{a!r:>4}' - {17: 'x', **{}})
    a %= (3).extend([7])
    b = (v := 15)
    c = 1.5
    return all(bool((1, 2)))
def f1(**x):
    a, b, c = 1, [1, 2, 3], 1.5
    global u
    for i, j in range(5):
        b %= a
        a, *d = dict(True)
        b //= len('ab')
    else:
        try:
            c = (not ({1} if 11 else a))
            a = (1, 2)
        except (KeyError, IndexError):
            [a, (d, e)] = c
        except Exception as z:
            show(type(z).__name__, z)
    a = ({'k': 1} - b)[-4]
    show((('ab' and c)).real, 3)
    assert {'k': 1}, ({1}).copy()
    return ((c in []) - (None if a else None))
def f2(*, x=5):
    a, b, c = 8, {1: 2}, None
    b //= b
    show(([2 for k in range(4)] | (not 12)), C1(a).m(1))
    c = (f'{b}-{b!r:>8}' * f'{a}-{a!r:>1}')
    e = C1().k()
    return (('ab' & None) is not (u := [1, 2]))
def g0(x=2):
    a, b, c = x, [1], 'g'
    with M(c) as a:
        show(((u := {'k': 1}) * {None: [1, 2], **{}}), f0(x=[]))
        if ['foo', b]:
            c = ([{1}, True] & [])
            a.v = [1, 2]
            b, *c = True
        else:
            e = (1, 2)
            a = (v := repr(a))
        del b[0]
    b[:1] = (((1, 2) != 1.5) & 18)
    a[0] -= ([1, 2] or (1, 2))
    yield a
    show((13[None] <= [1.5 for j in range(4)]), True[1:])
    try:
        b.v = (({'k': 1} if 'foo' else 10) & ([1, 2] > [1, 2]))
    except (KeyError, IndexError) as e:
        b, d = ([9 for j in range(3)] - ({'k': 1} % 2))
    finally:
        e = {{(1, 2): 1.5, **dict(z=1)}: {1}, **{1}}
        c = 'foo'
        e = f'{c}-{a!r:>1}'
class C0:
    a, b, c = 2, 2, [3]
    try: w = {b: 3, **dict(z=1)}
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return b
    @property
    def p(self): a = b = c = self.v; return c
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    show(b, f1(x=2))
    if {'k': 1}:
        for i, j in g1():
            b, c = None
    b |= [1.5, None]
    yield a
    c = (([1, 2] & []) or -2)
    e = 1.5
class C1:
    a, b, c = 10, 1, [3]
    try: w = all(b)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return True
    @property
    def p(self): a = b = c = self.v; return ((b | 1.5)).copy()
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
def t0():
    a, b, c = 16, [4, 5, 6], 'txt'
    try:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            d = (None != (1, 2))[::-1]
    except Exception as err: tb()
    try:
        return (f'{b}-{b!r:>3}' == [[], None])
    except Exception as err: tb()
    try:
        b, d = [(1, 2) for i in range(4) if (not None)]
    except Exception as err: tb()
    try:
        b = ({'k': 1} - ([] not in []))
    except Exception as err: tb()
    try:
        return (c and [1, 2])
    except Exception as err: tb()
    try:
        try:
            b = [[True for k in range(4) if [{'k': 1} for j in range(4)]], (None // None)]
            if (([]).copy() - (1.5 * 'foo')):
                a[0] = f1(*[])
                try:
                    [b, (d, e)] = (1, 2)
                finally:
                    e = [1, 2]
                    c.v = f2(**4)
                c -= ('x' - a)
            elif ([1, 2] == f2(y=1, x=2)):
                for i, j in range(4):
                    c = b
                    b = ((b - 15) is not min(a))
                    c[1] = (1, 2)
                del a
                c = True
            b = (((1, 2) // c) | (-1 - True))
        except Exception as e:
            a[0] %= {1}
            raise ValueError(1.5)
        else:
            try:
                del e
                with M('x') as a:
                    a.v = ((c is 'ab') not in f'{a}-{b!r:>7}')
                a = (u := any(True))
            except TypeError as e:
                c.v = f'{b}-{a!r:>8}'
                assert ((True * b) % None), None
                a = (not (-4 | []))
            a = repr(([1, 2] % 'foo'))
    except Exception as err: tb()
    try:
        b = []
    except Exception as err: tb()
    try:
        try:
            try:
                b = (not (lambda q, w=2: a)(*[1, 2]))
                for i in range(2):
                    [b, (c, e)] = (b // {1}[13])
                    a = (u := max(19))
                    b = ({[1, 2]: 'x', **{}} is not (not None))
                else:
                    a = c = C1().k()
                    c.v = None
                e = 10
            except AttributeError:
                e = (('ab' in b) in f'{c}-{b!r:>2}')
                b = None
                for b in zip([1, 2], 'ab'):
                    [b, (c, e)] = ((1.5 if {'k': 1} else []) or [])
            finally:
                a -= {a: [1, 2], **{}}
                try:
                    e = ([None, 'ab'] % ([]).count(1))
                    c = 'ab'
                    b = C0().w
                except ValueError as e:
                    c = ((-3).upper() - (b | (1, 2)))
                    a = any((w := 5))
                except Exception as z:
                    show(type(z).__name__, z)
                finally:
                    c = (not 19[::-1])
                [a, (d, e)] = c
        except ZeroDivisionError as e:
            for i in enumerate([5, 6]):
                for a in zip([1, 2], 'ab'):
                    b = c = (lambda q: True)(*[1, 2])[-1]
                else:
                    a, *d = ((v := b) + c)
                    c = (b > ([1, 2] - b))
            b = (not ((1, 2) * 1.5))
            try:
                n4 = 4
                while n4 > 0:
                    n4 -= 1
                    c = (([] - {'k': 1}) % (None if b else None))
                    a, *c = ((a in [1, 2])).real
                c.v = [(b | 'x') for i in range(4) if (w := {1})]
            except ValueError as e:
                b[:1] = (1, 2)
                assert {[]: 1, **{'k': 1}}, (c and True)
        else:
            try:
                a %= repr(c)
            except ZeroDivisionError as e:
                if 3:
                    d = ([1, 2]).pop()
                    b = (1, 2)
                    d = {[c, b]: True, **1.5}
                elif {'k': 1}:
                    a, *d = (({1} % []) or c)
                    b, *c = (w := {c: {'k': 1}, **a})
                else:
                    c[:1] = ((5 if c else 1.5) > {1})
                    b.v = (not ((1, 2) * c))
                    [b, (d, e)] = ([{'k': 1} for i in range(1) if ([1, 2]).index(1)] - ((1, 2) and []))
                b %= [[], True]
            else:
                return ['foo' for j in range(2) if (w := [])]
                b %= 'ab'
                if 'ab':
                    c[1] = ({'k': 1} in (True).count(1))
                else:
                    a, *d = (b * (1, 2)[::-1])
                    d = {1}
            finally:
                for a in g1():
                    c.v = (w := 1.5)
                    b = (not (14 in (1, 2)))
                    [b, (d, e)] = f'{a}-{b!r:>5}'
                [a, (d, e)] = (lambda *q: ((1, 2) if 5 else -1))()
            if ((1, 2) + f2(b)):
                n4 = 1
                while n4 > 0:
                    n4 -= 1
                    b = (1, 2)
                    b.v = None
                a //= (5 % 8)
                try:
                    a, *c = ((3 + None) > 9[4])
                    b, *c = (f2(1.5) % True[:2])
                    b, d = ((None & {1}) > ([] & a))
                except Exception:
                    c[-1] = {(1.5 is 13): [1, 2], **dict(z=1)}
                    a = d = 0
                except Exception as z:
                    show(type(z).__name__, z)
            elif b:
                [a, (d, e)] = [{1}, {1}]
                a = (C1(a) + 1 % (True // a))
                a, c = 12
            else:
                c = True
                [b, (d, e)] = f'{c}-{c!r:>1}'
                c = ((1, 2) % (True * a))
    except Exception as err: tb()
    try:
        e = (f'{c}-{c!r:>8}' > ([] // 16))
    except Exception as err: tb()
    try:
        e = ((a * True) & b[::-1])
    except Exception as err: tb()
    try:
        c = [((1, 2) | []), None]
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(*, x=5):
    a, b, c = 16, 'abc', 1.5
    try:
        del e
        [b, (c, e)] = b
        show(((8 // [1, 2]) | (True if True else 1.5)), (b * [1, 2]))
    except ValueError as e:
        a[0] += (lambda q=1: [1, 2])(*[1, 2])
    return None
    return (lambda q=1: (1.5 // True))(*[1, 2])
    try:
        with M(11) as a:
            b = [1, 2]
        a, d = (u := (1, 2))
        del c
    except ZeroDivisionError as e:
        for a in range(1):
            c = {([1, 2] % b): ([1, 2] if {1} else {1}), **dict(z=1)}
            a = (True[::-1] % ([1, 2] // (1, 2)))
            b.v = ({1}).get(1, 2)
        if (f'{a}-{b!r:>7}' < f'{a}-{c!r:>4}'):
            a = ((1.5 | a) if [] else (c if 7 else {1}))
            e = (lambda *q: ('x' + 3))()
    except Exception as z:
        show(type(z).__name__, z)
    return 'x'
def f1(x):
    a, b, c = -3, 'abc', x
    assert (({1} | (1, 2)) <= [True, {'k': 1}]), ({'k': 1} != c)
    try:
        b.v = [1, 2]
        b = c = []
    except (KeyError, IndexError):
        b = []
    except Exception as z:
        show(type(z).__name__, z)
    a = (1, 2)
    for i, j in enumerate([5, 6]):
        for i in g0(3):
            b = d = [1, 2]
            d = [f'{a}-{a!r:>5}' for k in range(2) if (a // c)]
        try:
            a = ((4 * {1}) - (12 == b))
            a = c = (1.5 - b)
        finally:
            e = ((None * c) ^ (-3 in True))
            c['k'] = ([1, 2] & (True * {'k': 1}))
    else:
        try:
            b = 0
            c[0] = ({'k': 1} < [])[19]
            b[0] = (('x' or {1}) - 1.5)
        except AttributeError as e:
            c.v = (C0((1, 2)) == 1 if (c // 12) else {1})
            c[5] = [1, 2]
        else:
            a = f1(((1, 2) if b else {1}), a)
            a, d = (2).add(5)[1:]
        finally:
            c[1] = [(b // a) for k in range(3)]
            b, *c = ((5 & [1, 2]) ^ type(b))
        with M([True for k in range(2)]) as b:
            a.v = [(a ^ True), ((1, 2)).copy()]
            b = 'ab'
            b['k'] = {(lambda q=1: c)(1): None, **{1}}
        for b in c:
            b = b
            a['k'] = (([] or {1}) ^ ({1} & None))
    return (not [a for i in range(1) if C0().s()])
def f2(x):
    a, b, c = 15, {1: 2}, None
    n1 = 1
    while n1 > 0:
        n1 -= 1
        a = {{1}: c, **{}}[{a: 'ab', **{}}]
        try:
            [b, (c, e)] = (lambda **q: c)(*[1, 2])
        except ZeroDivisionError as e:
            e = b
            c = (not ({1}).copy())
        finally:
            a = ((c + 1.5) if (1.5).update({3: 4}) else bool({'k': 1}))
            b = ((None > (1, 2)) not in (5 // True))
            a = (f'{c}-{b!r:>4}' % {1})
        assert {True: (lambda q=1: 1.5)(1, 2), **'foo'}, C0(True).p
    c = ((19 - -3) or f2(*{1}))
    b = ((lambda **q: a)(q=3) & ({'k': 1} % [1, 2]))
    b //= (v := 10)
    return [('ab' ^ c), (True % {1})]
def g0(x=2):
    a, b, c = x, [1], 'g'
    d = True
    show(((True % 8) == 1.5), {1})
    try:
        with M((c if True else a)) as a:
            b[5] = [1, 2]
            e = (((1, 2)).keys() if ('x' + c) else {a: (1, 2), **{}})
            a = {1}
        for b in range(4):
            e = (C0(1.5).k()).index(1)
        c += (lambda *q: c)(*[1, 2])
    except ZeroDivisionError:
        b += (b // {'k': 1})
    else:
        c[5] = 12
    yield a
    yield f0(*{1})
    a = (1.5 is not type(12))
class C0(list):
    a, b, c = -4, 5, [3]
    try: w = ({1} - {1})
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return [(a ^ 16) for i in range(2) if c]
    @property
    def p(self): a = b = c = self.v; return (not sum(True))
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    if (not 1.5[::-1]):
        [b, (c, e)] = (1, 2)
        d = f'{a}-{b!r:>4}'
        c.v = ((True | True) in (None > (1, 2)))
    else:
        for b in [{'x': 6, **{}} for j in range(1)]:
            b = f'{b}-{a!r:>3}'
    try:
        c //= 'ab'
    except (KeyError, IndexError) as e:
        del c
    except Exception as z:
        show(type(z).__name__, z)
    a, d = C1(([]).index(1)) + 1
    yield a
    show((C0(c).w < ({1} % None)), (-4 ^ (1, 2)))
    if 12:
        a.v = (not (b if {1} else b))
        [a, (c, e)] = (C1() == 1).nope
        c['k'] = (not {1.5: a, **dict(z=1)})
    else:
        [b, (d, e)] = (lambda q=1: {'k': 1})(1, 2)
        e = (not (True if c else 1.5))
        b.v = f'{b}-{c!r:>8}'
class C1:
    a, b, c = 9, 19, [3]
    try: w = f0('ab', 5)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (w := (c and None))
    @property
    def p(self): a = b = c = self.v; return (not C1((1, 2)).w)
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = -1, [4, 5, 6], 'txt'
    try:
        try:
            if C1()[1]:
                for b in (u := b):
                    a = c = (True - ((1, 2)).update({3: 4}))
                    c = ((None - -4) | [[], {'k': 1}])
                    a, c = (sorted(c) and {1.5: a, **dict(z=1)})
            else:
                a = ((a - True)).upper()
                a = d = (-2 & (not {'k': 1}))
                try:
                    a.v = c
                    a.v = (sum(None) + (lambda q=1: c)())
                except TypeError:
                    d = any(f1(a, a))
                    e = True
                except Exception as z:
                    show(type(z).__name__, z)
        except AttributeError as e:
            del b[0]
            del b[0]
        finally:
            if type({c: [], **{1}}):
                if (((1, 2) ^ {'k': 1})).upper():
                    b[5] = (c < (10 - -2))
                else:
                    b = (f'{b}-{a!r:>7}' & (c).index(1))
                    d = [[(1, 2) for k in range(3) if 6], (1.5 or (1, 2))]
                assert (type('x') or 1.5[1:]), (not (1, 2))
                n4 = 4
                while n4 > 0:
                    n4 -= 1
                    a, c = ((5 == {1}) * {5: (1, 2), **{}})
                    b[5] = f2(*b)
            b, c = []
            if (True * [1, 2]):
                del e
                c = (enumerate(c) & b[c])
            else:
                raise TypeError(([] if a else 1.5)) from None
                b = (([1, 2] != 'foo') + ({1} // 10))
    except Exception as err: tb()
    try:
        b = ((c).count(1) | (10 | a))
    except Exception as err: tb()
    try:
        if [(True - (1, 2)) for i in range(3)]:
            try:
                b = ({'k': 1} if [c for k in range(4) if (not [])] else {1})
            except ZeroDivisionError:
                if a:
                    a[:1] = repr((1, 2))
                else:
                    a = max(True)
                    b = c = C0().p
                    e = (not 18)
                for i in g0(3):
                    a = (C0(b) == 1 - 'foo')
                    e = c
            else:
                b = c = (({'k': 1} - {'k': 1}) if (a + []) else [])
            finally:
                a[0] %= C1().s()
        elif ([2 for j in range(4) if {'k': 1}] % 18):
            b, c = [(not {'k': 1}), [][1:]]
            return ((lambda **q: None)() is C1().w)
            [b, (c, e)] = 8
    except Exception as err: tb()
    try:
        b = d = 15
    except Exception as err: tb()
    try:
        a.v = f2(*(1, 2))
    except Exception as err: tb()
    try:
        try:
            [b, (c, e)] = (([1, 2] < None) > (1.5 & True))
        except TypeError:
            if C0()[1]:
                c = C0((u := 1.5)).m()
                a[:1] = f0(y=1, x=2)
                b = (lambda q=1: ([1, 2] or True))(1, 2)
            else:
                for i, j in g1():
                    d = ((1.5 not in 1) <= ('x' | 'x'))
                    a['k'] = (u := a)[3]
                    a.v = (C1(None)[1] > (-1 // []))
                else:
                    b, d = ['foo' for k in range(2) if (-3 & True)]
                    a = c = f'{a}-{c!r:>6}'
                    e = (c in {5: 5, **{}})
                if []:
                    a = d = ([] if b else (1.5 + a))
                elif ((1, 2) or (True and c)):
                    a.v = ((lambda q: None)() if ({1} | 1.5) else 13)
                b = d = ((u := None) ^ {b: c, **{}})
            a, *d = (type({'k': 1}) + [1, 2])
        finally:
            b = (1.5 - ('ab' == -1))
            b, *c = ((not [1, 2])).copy()
            c = b[::-1]
    except Exception as err: tb()
    try:
        d = (('foo' * None) & (None + c))
    except Exception as err: tb()
    try:
        b, *d = b
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
