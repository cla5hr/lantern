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
    a, b, c = 14, 'abc', None
    with M((None + True)) as a:
        with M(([1, 2] + -4)) as a:
            c = (1.5 ^ [1, 2])
            c = f'{b}-{a!r:>5}'
            a = c = [('foo' if b else None), 10[-3]]
        try:
            e = ((c or [1, 2]) & ((1, 2)).copy())
            b = d = C0().v
        except Exception:
            c = ([] // 4)[-1]
            e = ([] > 'x')
            a = ((not None) if ((1, 2) & None) else ({1} if [] else {1}))
        except Exception as z:
            show(type(z).__name__, z)
    for a in C1() == 1:
        if {(1.5 != -2): ({1} % -4), **c}:
            c = (f2(y=1, x=2) ^ b)
        else:
            [a, (d, e)] = (c and (lambda q: {'k': 1})(1))
            a = c = (1, 2)
        assert f0(), [1, 2]
        a %= {1.5: {'k': 1}, **{}}
    else:
        a = {(not None): C0().m(1), **{}}
    del e
    with M((c in 6)) as a:
        b = (b + (c > {1}))
        try:
            d = ((None is not 7) and (not b))
        except ZeroDivisionError:
            b.v = (1.5 - {'k': 1})[::-1]
            b[-1] = 15
        else:
            a['k'] = f2(*7)
            [b, (c, e)] = ((None).count(1) - ((1, 2) // a))
            b, c = True
    return ([b, 'foo'] | C0().m(1))
def f1(x, y=2):
    a, b, c = 6, {1: 2}, None
    return {'k': 1}
    try:
        show((1.5[::-1]).sort(), c)
        try:
            d = {1}
            a = (None).count(1)[::-1]
        except TypeError as e:
            a = [1, 2]
            [b, (c, e)] = None
        except Exception as z:
            show(type(z).__name__, z)
        raise TypeError((u := [])) from OSError(1)
    except TypeError:
        del b[0]
        d = (('foo' or c) - (u := None))
        show(1.5, True)
    finally:
        try:
            b.v = (C0([1, 2]) and 1.5[{1}])
        except ZeroDivisionError:
            a, c = (not C0() == 1)
            a, *c = ((u := [1, 2]) or f2())
            d = a
        else:
            [b, (d, e)] = [(True * 16) for i in range(2) if (11 - 9)]
            b = c = (f0(7, 1.5)).index(1)
        try:
            a = d = (None if [[] for j in range(2) if a] else C0(None).m(1))
            b = (('ab' ^ 16)).extend([7])
            b, *c = f'{b}-{a!r:>6}'
        except ValueError as e:
            e = (v := f'{b}-{a!r:>3}')
            a = d = (('ab' in True) if (lambda q: [1, 2])(q=3) else (1, 2))
            b, *d = [(True ^ 8) for k in range(1)]
        except Exception as z:
            show(type(z).__name__, z)
        show(f0(y=1, x=2), ((1, 2) | None))
    show(f1(y=1, x=2), (u := 'x'))
    try:
        a = ((not b) - {1.5: 4, **{'k': 1}})
    except Exception:
        d = a
    else:
        try:
            e = (11 == [(1, 2) for i in range(2)])
            a = d = {1}
            b, *d = ((u := b) | True)
        except Exception as e:
            b = (((1, 2) * a) - [c, True])
            c = str({1})[::-1]
        else:
            c = ((not -3) % (u := a))
            a = (v := 3)
            e = (f1(**18) & [])
        finally:
            a = ((a < {1}) & [a, (1, 2)])
            b, *d = [('foo' ^ 'x') for i in range(4)]
    return b
def f2(x=1):
    a, b, c = 10, 'abc', None
    global u
    c *= ({'k': 1} if a else c)
    if []:
        a = {C1(1.5).p: (not 0), **{}}
    elif ((16 < c) & ({'k': 1} ^ (1, 2))):
        b = c = str(C1().k())
        if C1((lambda **q: {1})(q=3)).m():
            b = d = []
            a = ((b and None) - f'{a}-{b!r:>8}')
        for i, j in range(4):
            e = a
            a, c = C1((c | 'foo')).k()
        else:
            a[:1] = C0() == 1
            d = True
            d = (list({1}) and [b, {1}])
    else:
        a, *d = 'x'
        for i, j in range(1):
            a = (1, 2)
        else:
            b, *d = (1.5 if ({'k': 1} ^ [1, 2]) else c)
            d = abs(-1)
    c %= [{1}, 1.5]
    del b[0]
    return (c * ({1} + None))
def g0(x=2):
    a, b, c = x, [1], 'g'
    c |= ([] - None)
    a[0] %= f1({'k': 1})
    a = {'k': 1}
    yield a
    if {'k': 1}:
        c = {'k': 1}
        e = (v := ([] & [1, 2]))
    elif f'{c}-{a!r:>3}':
        b = (b & ([] & 'foo'))
    show({'k': 1}, 'ab')
class C0(list):
    a, b, c = -2, 2, [3]
    try: w = (13 % b)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return ((True).nope > {'k': 1}[:2])
    @property
    def p(self): a = b = c = self.v; return ([{1} for i in range(1) if ({1} - True)] or ['x' for k in range(2) if (None ^ c)])
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    def __add__(self, o): return self.v + o
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    a = (lambda q, w=2: ('ab' if {'k': 1} else {1}))(1, 2)
    if ((lambda q: {1})(*[1, 2]) == (None).real):
        c = ('x' % f'{b}-{b!r:>4}')
        if (((1, 2) > (1, 2)) - ('foo' + (1, 2))):
            b = ((lambda q: 1.5)(q=3) in C1(-2).m(1))
            b, *c = {[(1, 2), b]: [c, {1}], **{}}
            [a, (c, e)] = ((v := a) - (b is not 17))
        elif [(a * 'foo'), True]:
            d = ((None).sort() ^ -2)
        for i in g1():
            a, c = (lambda *q: (b > c))(q=3)
        else:
            c = ([True, c] - enumerate([1, 2]))
            a = d = (f'{c}-{a!r:>6}').nope
    else:
        c.v = []
    c -= 0
    yield a
    if (f2(x={'k': 1}) not in (u := b)):
        a.v = None
        [b, (c, e)] = ([] & [None, None])
        a = {'k': 1}
    elif (lambda *q: (c).index(1))():
        a = f0()
        b = (f'{b}-{a!r:>8}').keys()
        d = (([] * b) % ([1, 2] % True))
    show((([]).add(5) - f0([])), {'k': 1})
class C1:
    a, b, c = -1, 19, [3]
    try: w = f2(y=1, x=2)
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 'x'
    @property
    def p(self): a = b = c = self.v; return len(f'{b}-{b!r:>2}')
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = 12, [4, 5, 6], 'txt'
    try:
        try:
            a = c = (1, 2)
            c.v = (([] // a) ^ {'k': 1}[::-1])
        except AttributeError:
            try:
                b *= enumerate(c)
                c = {(w := True): 18, **{}}
            except (KeyError, IndexError) as e:
                with M(C0((1, 2)) + 1) as a:
                    c = dict((b > a))
                    b = ((1.5 & []) * C1().k())
                    a = [('ab' * {1}) for j in range(1) if ((1, 2) | 14)]
                a[0] //= 3
            else:
                show((lambda q=1: (b + {1}))(), (1.5 | 1.5))
            with M(f'{a}-{c!r:>4}') as a:
                a = d = sum('foo')
            for i, j in g0(3):
                a %= {1}
                c = True
                try:
                    c = (b > all(None))
                    a, c = ((v := a) < (b).upper())
                    b = d = ([{'k': 1} for k in range(3) if None] == (1, 2))
                except ZeroDivisionError:
                    a.v = 'foo'
                    [a, (d, e)] = C0([1, 2]).s()
                    a[1] = [(1.5 - 1.5) for i in range(3) if sorted(1.5)]
                finally:
                    e = ((lambda **q: c)(1, 2) // f'{b}-{a!r:>1}')
                    b[-1] = c
                    b.v = f2(**{'k': 1})
            else:
                b = (lambda **q: f'{a}-{a!r:>5}')(q=3)
                a |= (not [])
                show((('x' != b) * {1}), True)
    except Exception as err: tb()
    try:
        a[0] -= (1, 2)
    except Exception as err: tb()
    try:
        show(((True < c) | ('ab' | b)), {c: {'k': 1}, **dict(z=1)})
    except Exception as err: tb()
    try:
        try:
            try:
                b = (not 1.5)
            except Exception as e:
                show((0 ^ (c if b else 16)), (4 > {'k': 1}))
                a = [(b * (1, 2)), (v := 1.5)]
                if (f0(y=1, x=2) - ((1, 2) if 10 else (1, 2))):
                    [b, (c, e)] = [None, ({1} * -3)]
                    e = ('ab' * 'ab')[::-1]
        except AttributeError as e:
            b, *d = f'{a}-{b!r:>2}'
        else:
            try:
                if (v := (not 1.5)):
                    e = ((True // None) * ((1, 2)).nope)
                    d = ((1, 2) or (-3 > b))
            except Exception:
                a, *d = [[b for k in range(2)] for j in range(2)]
                b = (1, 2)
            except Exception as z:
                show(type(z).__name__, z)
            finally:
                a = ((1, 2) <= a)
                c = ({'k': 1}[0] <= (c == 19))
            a = (([1, 2] // {1}) % ((1, 2) + {'k': 1}))
            a = None
        finally:
            d = (a + b)
            b.v = (C0(1.5).m(1) if ({1} != []) else [1, 2])
    except Exception as err: tb()
    try:
        a, c = (not (1, 2))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x):
    a, b, c = 13, [1, 2, 3], 1.5
    n1 = 1
    while n1 > 0:
        n1 -= 1
        a = d = (c and (not 1.5))
        if 'x':
            [a, (d, e)] = ((True ^ [1, 2]) and f1(**{'k': 1}))
            d = ([{'k': 1} for j in range(4) if {'k': 1}] | 5)
    show(((1.5 + 1.5) or C1().w), [b, 7])
    try:
        c = None
        [b, (c, e)] = list(f'{b}-{c!r:>5}')
        try:
            b, *d = {all(True): ('foo' * {'k': 1}), **dict(z=1)}
            b, d = (({1} is 1.5) if [b, 1.5] else [])
        except ZeroDivisionError:
            c = ((17 if None else None)).append(1)
            a.v = ((not 'ab') ^ None)
            a, *d = f1()
        except Exception as z:
            show(type(z).__name__, z)
    finally:
        b = (type({'k': 1}) == ('ab' ^ a))
        try:
            [b, (d, e)] = ((v := 'ab') is {'k': 1})
        finally:
            b, d = ((a & 9) or f'{a}-{a!r:>1}')
            c = (([1, 2] * -2) | int(a))
            b, d = (11 ^ True)[1:]
    a = c = ((True ^ None) and ({1} is {'k': 1}))
    return [[c for j in range(1)], ({1} ^ [])]
def f1(x=1, /, y=3):
    a, b, c = 6, 'abc', None
    try:
        c //= C1().m(1)
        for i in g1():
            b.v = c
        e = ((True - (1, 2)) if [[] for i in range(4) if f'{b}-{b!r:>8}'] else (1.5 & []))
    finally:
        try:
            b, *c = f2(*{'k': 1})
        except ZeroDivisionError as e:
            a, d = (lambda q: (1, 2))(1)
            e = b
            [a, (d, e)] = set((1, 2))
        finally:
            a = c = ((True if True else None) == ([1, 2]).upper())
            a[-1] = f0()
        a.v = (('foo' == {'k': 1}) * C1('x') + 1)
    try:
        show(([1, 2] + {c: None, **{}}), C0(5)[1])
        raise ValueError((not (1, 2))) from OSError(1)
        a = 1.5
    except Exception as e:
        raise TypeError(f'{a}-{a!r:>8}') from OSError(1)
        show((C1(a).p % (a < {'k': 1})), (not {1}))
    finally:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            d = str((lambda **q: 1.5)(*[1, 2]))
            a.v = (-3 if ({'k': 1} * b) else (11 // [1, 2]))
        a = c = {'k': 1}
    if ((1.5).get(1, 2)).get(1, 2):
        for i in zip([1, 2], 'ab'):
            a.v = bool(c[1])
            b = d = ({'k': 1}).update({3: 4})
    else:
        if [{1}, (True ^ True)]:
            a, d = [(c % [1, 2]), a]
        else:
            b = {'k': 1}
        show(any((not [])), [{1}, c])
    show(((b & c) > 'x'), a)
    return ((v := (1, 2)) ^ f'{a}-{a!r:>2}')
def f2(x, y=2):
    a, b, c = 8, 'abc', 1.5
    global u
    with M(({'k': 1} or 1.5)) as a:
        try:
            a = c = ([(1, 2), (1, 2)] * (b or []))
            b = c = (u := (6 % 'foo'))
            [a, (c, e)] = []
        finally:
            a, *d = a
    if ((a if (1, 2) else 'foo') and ([] | c)):
        c = (None in C1() + 1)
        b, d = (v := (b > [1, 2]))
        for a in g0(3):
            a, d = f2(*[1, 2])
            b = None
    elif (lambda q=1: f0(a))(1, 2):
        n2 = 1
        while n2 > 0:
            n2 -= 1
            e = f'{b}-{a!r:>7}'
    try:
        c = (lambda **q: c)(q=3)
        if []:
            b['k'] = C0((not b)).p
            d = ((True * 1.5)).sort()
        c = c
    except Exception as e:
        try:
            b, d = True
            c = [{'k': 1} for k in range(1)]
            a, d = f1((c and 'x'))
        except (KeyError, IndexError) as e:
            e = (not (c ^ c))
        else:
            b = c = C1().w
            [b, (d, e)] = -5
            b = ((1, 2) + [{1} for k in range(1) if ([1, 2] - c)])
    else:
        c -= f0((1, 2))
        d = f'{b}-{b!r:>2}'
    a |= c
    return (({1} + {'k': 1}) & ({1} if [] else [1, 2]))
def g0(x=2):
    a, b, c = x, [1], 'g'
    return f1(x={1})
    b.v = [f2(), ([] if True else 5)]
    show(b, None)
    yield a
    for b in g0(3):
        a = ((1.5 or 7) and f2({'k': 1}))
        a = {1}
    else:
        a = C0().k()
        a = {1}
    return ([{'k': 1} for j in range(2) if (4 % 1.5)] % b)
class C0(list):
    a, b, c = 9, 16, [3]
    try: w = str('ab')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return []
    @property
    def p(self): a = b = c = self.v; return {1}
    @staticmethod
    def s(): return 5
    def __add__(self, o): return self.v + o
def g1(x=2):
    a, b, c = x, [1], 'g'
    a, *d = (not (u := b))
    [b, (c, e)] = [[13 for j in range(3)], {'k': 1}]
    e = (1.5 != True[:2])
    yield a
    try:
        c[:1] = {[1, 2]: True, **{1}}[1:]
        d = {(a + {1}): (1, 2), **{}}
    except Exception:
        [a, (d, e)] = 1.5
        [b, (c, e)] = {'k': 1}
        c = (not (not 'x'))
    else:
        b = ([c, {'k': 1}] or [14, []])
        a[-1] = (w := {0: True, **dict(z=1)})
    a *= a[0]
class C1:
    a, b, c = 13, 13, [3]
    try: w = max([1, 2])
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 'x'
    @property
    def p(self): a = b = c = self.v; return ((b | 'x') % ([1, 2] % True))
    @staticmethod
    def s(): return 5
    def __getitem__(self, o): return [1, 2, 3][o]
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = 6, [4, 5, 6], 'txt'
    try:
        c += (lambda q, w=2: None)(1, 2)
    except Exception as err: tb()
    try:
        e = {'k': 1}
    except Exception as err: tb()
    try:
        del e
    except Exception as err: tb()
    try:
        return ('foo' != {None: 'ab', **[1, 2]})
    except Exception as err: tb()
    try:
        a, c = ('x' and [{1}, {'k': 1}])
    except Exception as err: tb()
    try:
        b = True
    except Exception as err: tb()
    try:
        if ((1, 2) + (4 ^ c)):
            if (w := f2(x=a)):
                del a
            elif {'k': 1}:
                if 12:
                    c = f'{a}-{b!r:>3}'
            b, *c = 9
        elif ((v := a) and (True != {1})):
            a = ((None and True) < [1.5, a])
            n3 = 3
            while n3 > 0:
                n3 -= 1
                c = (([1, 2] <= c) + [(1, 2), None])
            for a in (f2() if ('foo' - {'k': 1}) else f0(x=[])):
                b = (b + (v := {1}))
                continue
    except Exception as err: tb()
    try:
        a.v = ({b: b, **'x'} // (not {1}))
    except Exception as err: tb()
    try:
        show((not (1.5 * (1, 2))), (True or 13))
    except Exception as err: tb()
    try:
        if (min([1, 2]) // {'k': 1}):
            if ({1} * [{'k': 1} for i in range(3)]):
                for i, j in zip([1, 2], 'ab'):
                    a = d = (type(13) | ((1, 2) - {'k': 1}))
                    e = ((a | 2) % (1, 2))
                    e = (('x' & a) | (c ^ 18))
                with M((a == 'foo')) as b:
                    e = [([] * b), (a // {'k': 1})]
                    e = ([][0] % 12)
                    [b, (d, e)] = ([][::-1] if (None + 1.5) else ({1} ^ []))
                try:
                    e = C1(((1, 2) * (1, 2))).m(1)
                except AttributeError as e:
                    a = 12
                    b = {C1().m(): (c).keys(), **{}}
                else:
                    d = c
                    b = c = [1, 2]
                finally:
                    d = (((1, 2) % c) if [{1}, []] else c)
                    c = (([1, 2] // 19) + [[], 'ab'])
                    d = f'{a}-{b!r:>2}'
            elif ((lambda *q: 3)(1) if ({'k': 1} > {'k': 1}) else [[1, 2], (1, 2)]):
                n4 = 4
                while n4 > 0:
                    n4 -= 1
                    a = {[1, 2]: (lambda q, w=2: [1, 2])(1), **{}}
                try:
                    a = d = (10 - ([] > b))
                    [a, (c, e)] = ((True > True) % (a is (1, 2)))
                finally:
                    d = C1().p
                    a, *d = (((1, 2) | []) or f'{c}-{b!r:>6}')
                with M(([] % {1})) as b:
                    c = 1.5
                    [a, (c, e)] = ((True or a) and (v := {'k': 1}))
                    [b, (c, e)] = [1, 2]
            else:
                b = ([-1, 'ab'] // (w := b))
                a = b[:2]
        else:
            d = ([b, []] & (3 and {1}))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
