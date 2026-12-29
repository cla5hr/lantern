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
    a, b, c = 16, {1: 2}, x
    a, *c = (((1, 2) or {'k': 1}) | f2(*-5))
    try:
        return f1(([1, 2] - [1, 2]), {'k': 1})
        a //= (None % [1, 2])
    except ValueError:
        with M([1.5, b]) as a:
            a = (([] * [1, 2]) % None)
        if [[], []][::-1]:
            a = b
        if (C1() + 1 ^ C1()[1]):
            a = c = type((c * {'k': 1}))
    a, *c = (1, 2)
    show(([1.5, True] and [b for i in range(1) if ([1, 2] not in b)]), (17 if {1} else {'k': 1}))
    return (('ab' == {1}) if C0('x').v else a)
def f1(x):
    a, b, c = -3, {1: 2}, 1.5
    if ((None | a)).nope:
        c = (({1} % 'ab')).extend([7])
    elif (f'{a}-{a!r:>1}' if ((1, 2) in (1, 2)) else (2).get(1, 2)):
        a *= f0(x=(1, 2))
    else:
        a = [5, C0((1, 2)).s()]
        try:
            a = c = []
            a = (None and (not []))
        except TypeError:
            b = (({'k': 1} or True) ^ C1((1, 2)).k())
            a, *c = (f0(y=1, x=2)).upper()
            [a, (c, e)] = (v := ({1} and b))
        b = (['foo', (1, 2)] | ('x' & {1}))
    c[-1] = (abs((1, 2)) is (a if 4 else [1, 2]))
    b = a
    del a
    return c
def f2(x):
    a, b, c = 3, {1: 2}, None
    b = (1, 2)
    b = {'k': 1}
    try:
        if (c).get(1, 2):
            c = ((u := c) % (18 - None))
            [a, (d, e)] = ([1.5, {'k': 1}] | (lambda q=1: 1.5)(*[1, 2]))
        b.v = [a for i in range(1) if str(a)]
    except Exception:
        [b, (c, e)] = {'k': 1}
        b.v = ((a | 'x') and f1(*c))
        a = c = None
    if ([1, 2]).count(1):
        try:
            a = (((1, 2) and None) + ([] ^ 1.5))
        finally:
            b = f0()
            d = (((1, 2) & 'ab') > (not {1}))
        c.v = 4[1:][7]
        a = c = [[1, 2] for i in range(4)]
    else:
        del b[0]
        a[0] |= ([] - None)
    return (not (a and c))
def g0(x=2):
    a, b, c = x, [1], 'g'
    b = d = [1, 2]
    if (([1, 2] if [1, 2] else 1.5) // 'ab'):
        try:
            a = d = (w := f2(y=1, x=2))
            b, d = f2()
        finally:
            a = c = True
            b = (not {1})
        return f'{c}-{b!r:>2}'[1:]
        yield min(a)
    elif 1.5:
        d = ((not 'ab') or (10 % {'k': 1}))
        show(a, (lambda *q: 'x')(1))
        a = yield ((1, 2) ^ 14)
    a[0] //= None
    yield a
    raise TypeError(-2)
    c = f'{a}-{a!r:>2}'
class C0(list):
    a, b, c = 17, 2, [3]
    try: w = ({1} % 'foo')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return [{9: 6, **{}}, C1()]
    @property
    def p(self): a = b = c = self.v; return None
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    b |= {(1, 2): True, **dict(z=1)}
    c = [1, 2][:2]
    a = a
    yield a
    b = [{(1, 2): 1.5, **{}}, {1}]
    c = ({1.5: (1, 2), **{1}} if (None not in 1.5) else (1, 2))
class C1(C0):
    a, b, c = 14, 15, [3]
    try: w = ({'k': 1}).pop()
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((19 | (1, 2)) < ([1, 2] in 'x'))
    @property
    def p(self): a = b = c = self.v; return True
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 1, [4, 5, 6], 'txt'
    try:
        c = (u := (u := None))
    except Exception as err: tb()
    try:
        a = sorted(b)[1:]
    except Exception as err: tb()
    try:
        return ((b * 1.5) - ((1, 2) | c))
    except Exception as err: tb()
    try:
        if b:
            b = C1(1.5).m(1)
    except Exception as err: tb()
    try:
        try:
            a = ([] - 'x')[1:]
        except (KeyError, IndexError) as e:
            return {1}
        else:
            for a in g1():
                if ((v := None) <= (b > (1, 2))):
                    a, d = type((10 < a))
                    b.v = [(True // (1, 2)) for k in range(4) if (1, 2)]
                else:
                    b = (((1, 2) if 1.5 else (1, 2)) & 'ab')
                    e = ((not [1, 2])).index(1)
                show((1, 2), ([1, 2] is [1, 2]))
                a, d = ((c in b) if [] else f'{a}-{a!r:>2}')
            a, c = ((not {'k': 1}) + ({'k': 1} - 1.5))
            try:
                a[0] = ((None // {'k': 1}) > ([1, 2] < None))
                a = (-1 is ([1, 2] - 'foo'))
            except AttributeError:
                try:
                    b = ([{'k': 1} for i in range(4) if (True is {1})] ^ (b < 1))
                    d = (([1, 2] if 13 else None) % 12)
                except (KeyError, IndexError):
                    a, c = (b & (a if 1.5 else True))
                try:
                    c = None
                    d = {None: type(0), **dict(z=1)}
                finally:
                    a.v = ((19).keys() and (1.5 ^ -5))
                    a.v = ((u := a) | ((1, 2)).pop())
            except Exception as z:
                show(type(z).__name__, z)
        finally:
            a.v = c
    except Exception as err: tb()
    try:
        b = (({1}).index(1)).upper()
    except Exception as err: tb()
    try:
        show(({1} and {1}), (-3 if {'k': 1} else {1}))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(*, x=5):
    a, b, c = 8, {1: 2}, x
    c = {1}
    for b in enumerate([5, 6]):
        b.v = {'k': 1}
        for a in g1():
            d = [1.5[3], 14]
            e = (({'k': 1} + a) // type(a))
            c = ((a % {1}) * ((1, 2) & 'foo'))
        else:
            a, d = (((1, 2) * 'x') * ([1, 2] // -2))
            a = (({'k': 1} or a) // [{'k': 1}, [1, 2]])
            a = (1, 2)
    show('x', [1, 2])
    c = []
    return 'foo'
def f1(*, x=5):
    a, b, c = 5, 'abc', 1.5
    c = {((1, 2) > -3): (v := None), **{}}
    if ((lambda *q: c)(*[1, 2]) == (1, 2)):
        a, *c = ([1.5, 6] & (not 'ab'))
        b //= (w := {'k': 1})
        for a in g0(3):
            c['k'] = (None and f'{b}-{c!r:>1}')
        else:
            c = (([1, 2] < None) & f'{a}-{a!r:>7}')
    elif c:
        assert 1.5, (u := True)
        for b in g1():
            e = ({[]: c, **dict(z=1)}).count(1)
            b = {c: ([] - {1}), **7}
    with M(True) as a:
        a = {'k': 1}
    if (a).update({3: 4}):
        b = f0(x=(1, 2))
    elif (w := 1.5):
        a[5] = (({1} % 1.5) | (a % {'k': 1}))
        b = 1.5
        del b[0]
    return 6
def f2(*x):
    a, b, c = 7, {1: 2}, None
    c.v = (1 ^ {'k': 1})
    b = (not (lambda q=1: a)(1, 2))
    show(((1.5 if 5 else {1}) // [b, c]), (c + 13))
    try:
        if []:
            [a, (c, e)] = (lambda *q: (b * {'k': 1}))()
            a['k'] = list({'k': 1}[1:])
    except TypeError:
        b, *d = (f1(18) * {'k': 1})
        a, *c = (u := [[1, 2], (1, 2)])
    except Exception as z:
        show(type(z).__name__, z)
    finally:
        a, *d = ((None - a) | {'foo': (1, 2), **dict(z=1)})
        a = {10: min(b), **2}
    return ([c, True] & f'{c}-{c!r:>3}')
def g0(x=2):
    a, b, c = x, [1], 'g'
    try:
        if -3:
            a = []
            a = ('ab' + (True if 8 else {1}))
        else:
            a, *d = ([c for i in range(3)] * [a, []])
            b['k'] = -2
            b = (lambda q: True)(1, 2)
        d = (({1} == 'x')).sort()
        e = [((1, 2)).extend([7]) for k in range(3) if [1, 2]]
    except ValueError:
        return (({'k': 1} // [1, 2]) * ([1, 2] == c))
        for a in range(2):
            a, *c = ((c * None) is (lambda q=1: b)(q=3))
        return ((None in 1.5) if ([]).add(5) else (-5 ^ c))
    finally:
        e = (v := ({'k': 1} and c))
    try:
        e = ([][-2] <= (lambda q: [1, 2])(1, 2))
        try:
            a = a
            c = (u := (1.5 - (1, 2)))
            b[1] = [(not b) for k in range(4)]
        except TypeError as e:
            b = (({1} if 1.5 else True) is not f2(x={1}))
            b = c = (C1({'k': 1}).k() or C1().s())
        else:
            e = f'{a}-{b!r:>3}'
        finally:
            [a, (c, e)] = (not f1(x=(1, 2)))
            b[0] = ([-2, None] & ((1, 2) | True))
            a['k'] = []
        [a, (c, e)] = (1, 2)
    except (KeyError, IndexError) as e:
        d = (True and ('foo').update({3: 4}))
    else:
        try:
            a[5] = ([1, 2] or (not []))
            e = ('ab' if [][1] else (17 if (1, 2) else []))
            e = {f'{c}-{b!r:>5}': (1.5).copy(), **{}}
        finally:
            b = ([19 for k in range(4)] * f'{a}-{a!r:>3}')
            a = (1, 2)
        for i, j in g0(3):
            a.v = (True[8]).get(1, 2)
            e = (not a)
            b, d = (not (16 % c))
        c.v = ((0 | 'foo') % (not 0))
    for a in g0(3):
        e = f0([])
        b |= C0(a).v
        try:
            [a, (c, e)] = ((11 + True) - (1.5 // 2))
        except AttributeError:
            d = (({'k': 1} if 'ab' else c) in (not 12))
            b, d = ((not 9) + {1}[-3])
        else:
            b, *c = (not (v := 'x'))
            c.v = c
    else:
        if [1, 2]:
            e = (u := ({'k': 1} and 4))
            a, *c = [(a - None) for k in range(1) if (2 ^ {'k': 1})]
            b = ((8 & b) is 7)
        elif f'{a}-{b!r:>5}':
            b[5] = C1(([1, 2] % (1, 2))).p
        else:
            b, d = (not 19)
            c.v = True
            c = (not f'{b}-{b!r:>2}')
        if 1.5:
            d = [(a % {1}) for j in range(3)]
            c.v = {C0().k(): C0([1, 2]).m(1), **True}
            [a, (c, e)] = f2(x=None)
    yield a
    c.v = (((1, 2)).keys() & [True, c])
    a, *d = f'{c}-{a!r:>1}'
class C0(list):
    a, b, c = 7, 4, [3]
    try: w = [1, 2]
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return len(C0(c).p)
    @property
    def p(self): a = b = c = self.v; return ((v := {'k': 1}) > (17).extend([7]))
    @staticmethod
    def s(): return 5
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    b //= (15 * 12)
    n1 = 2
    while n1 > 0:
        n1 -= 1
        [a, (c, e)] = None
        e = [([] + 1.5), (17 // 8)]
        if []:
            b[1] = (1, 2)
            b.v = f'{a}-{a!r:>1}'
    del e
    yield a
    return True
    assert True, f'{b}-{c!r:>6}'
class C1:
    a, b, c = -2, 2, [3]
    try: w = (1, 2)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return []
    @property
    def p(self): a = b = c = self.v; return (({'k': 1}).sort() * (1.5 * 15))
    @staticmethod
    def s(): return 5
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = 4, [4, 5, 6], 'txt'
    try:
        try:
            show([c for j in range(3) if (not {'k': 1})], (lambda **q: True)())
        except ZeroDivisionError:
            e = []
            return ((a > {'k': 1}) and (u := [1, 2]))
        else:
            del e
            with M({'k': 1}) as b:
                for i, j in zip([1, 2], 'ab'):
                    [a, (d, e)] = ((w := None) ^ (not 8))
                    b = c = [(not 'foo') for j in range(2)]
                del b[0]
                if (1, 2):
                    d = ((True & 'ab')).real
            assert ((lambda *q: {1})(q=3) is abs([])), 3[-2]
    except Exception as err: tb()
    try:
        try:
            [a, (d, e)] = 19
            raise ValueError(([] is not 1)) from OSError(1)
        finally:
            a += f'{c}-{b!r:>1}'
            try:
                assert f'{c}-{a!r:>3}', (u := True)
                a = ((not True) - int(11))
            finally:
                a = (f1(-1) + [c, {'k': 1}])
                a = (not 'foo')
            if C1((lambda q, w=2: 9)(*[1, 2])) == 1:
                a -= (True + (1, 2))
                b += abs(-2)
            else:
                if (True if {'k': 1} else (None < {1})):
                    a = (c | (True > (1, 2)))
                else:
                    c = (-4 - [])
                    b.v = True[:2]
                for a in g0(3):
                    a[:1] = c
    except Exception as err: tb()
    try:
        if (lambda q=1: (1, 2))(1, 2)[[1, 2][::-1]]:
            [b, (d, e)] = (w := (1.5 < (1, 2)))
            del c
            b.v = (a % ('ab' * None))
        elif (not f'{c}-{a!r:>8}'):
            show((lambda *q: (a if 17 else 3))(1, 2), None)
            try:
                return ((w := -4) == (b * None))
                a %= [1, 2]
            except (KeyError, IndexError):
                for a in enumerate([5, 6]):
                    b = d = C1(f'{a}-{c!r:>4}').v
                    e = {(not None): c, **4}
                    c = (((1, 2) == []) % (c * {1}))
        else:
            [b, (d, e)] = ((None * []) | True)
            return [(not None) for i in range(1)]
    except Exception as err: tb()
    try:
        for a in enumerate([5, 6]):
            try:
                a = (b[::-1]).real
                b, *d = b
            except ValueError as e:
                return f'{c}-{b!r:>3}'
                a, d = [[8, {1}], []]
                c = 'x'
            else:
                c = ((b <= b) % f0(*b))
                break
            b.v = ((15 not in b) != f'{b}-{b!r:>3}')
    except Exception as err: tb()
    try:
        try:
            d = (((1, 2) // 14) & 1.5[1.5])
        except ZeroDivisionError as e:
            d = (tuple((1, 2)) | (None % 'foo'))
            c = ((True ^ 1.5)).index(1)
        finally:
            e = None
    except Exception as err: tb()
    try:
        c[1] = (w := [1, 2])
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
