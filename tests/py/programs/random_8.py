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
    a, b, c = -4, 'abc', x
    c %= (lambda *q: {'k': 1})(1)
    del e
    b = (b ^ (9 and True))
    c.v = (C0().m(1) if [11, {1}] else ['foo' for i in range(2)])
    return sum([None for i in range(4)])
def f1(*, x=5):
    a, b, c = 7, {1: 2}, x
    a = [-3 for j in range(2)]
    b, c = all({1})
    for i in zip([1, 2], 'ab'):
        continue
        del a
    if {1.5: [True for k in range(2)], **{}}:
        b %= (u := 1.5)
        a[0] += (12).sort()
        del b[0]
    return None
def f2(x=1):
    a, b, c = -4, {1: 2}, 1.5
    a[0] += (1, 2)[16]
    e = (b | [{1}, 'foo'])
    a, *c = f'{c}-{a!r:>4}'
    [b, (c, e)] = ((None and 1.5) ^ b)
    return {'x': (a // a), **dict(z=1)}
def g0(x=2):
    a, b, c = x, [1], 'g'
    with M(b) as a:
        a = d = (17 | [13 for k in range(1)])
        raise KeyError(({'k': 1} is not {'k': 1})) from OSError(1)
        n2 = 3
        while n2 > 0:
            n2 -= 1
            [b, (d, e)] = None
    show((tuple(True) in f'{b}-{a!r:>4}'), ([]).real)
    a = (not (-5 ^ a))
    yield a
    if [[], [{'k': 1} for j in range(2)]]:
        c.v = min((c & b))
    c = f2((-1 * {'k': 1}))
class C0:
    a, b, c = 11, 4, [3]
    try: w = (c * 'x')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 'foo'
    @property
    def p(self): a = b = c = self.v; return [('x' * {'k': 1}), [1.5, {'k': 1}]]
    @staticmethod
    def s(): return 5
    def __getitem__(self, o): return [1, 2, 3][o]
    @classmethod
    def k(cls): return cls.__name__
def g1(x=2):
    a, b, c = x, [1], 'g'
    b, *d = (u := ({1} in True))
    for i, j in c:
        [a, (d, e)] = (b | f'{c}-{c!r:>3}')
    b %= 9
    yield a
    d = {(True + c): (lambda q=1: -5)(q=3), **dict(z=1)}
    try:
        d = 'x'
        a, d = 'ab'
        e = (len({1}) and min(a))
    except (KeyError, IndexError) as e:
        c = ((lambda q=1: {1})(q=3) | [[1, 2], b])
        a = {'k': 1}
class C1:
    a, b, c = -5, 13, [3]
    try: w = c
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return 2
    @property
    def p(self): a = b = c = self.v; return ((1.5 * 2) * (True & b))
    @staticmethod
    def s(): return 5
def t0():
    a, b, c = -3, [4, 5, 6], 'txt'
    try:
        n2 = 4
        while n2 > 0:
            n2 -= 1
            for b in g0(3):
                a[0] += 15
                raise ValueError(({1} if b else a)) from OSError(1)
            a, c = {(True + (1, 2)): b, **{}}
            show((({'k': 1} | {1}) | f'{a}-{a!r:>3}'), (not 17))
    except Exception as err: tb()
    try:
        c = (C0().m(1) % (w := [1, 2]))
    except Exception as err: tb()
    try:
        a[5] = ({a: c, **(1, 2)} & 1.5)
    except Exception as err: tb()
    try:
        for i in enumerate([5, 6]):
            for b in range(2):
                continue
                if ['x' for i in range(2)]:
                    [a, (c, e)] = f'{c}-{a!r:>1}'
                else:
                    d = ((None | 'foo') == (w := b))
                    a['k'] = ((None or 1.5) in (lambda q, w=2: a)(1))
                    d = [f'{b}-{a!r:>3}', a[::-1]]
                b, *d = ([None for j in range(4) if ({'k': 1} * 14)] if list({'k': 1}) else {1})
        else:
            d = [1, 2][::-1]
            a //= ([] % True)
    except Exception as err: tb()
    try:
        try:
            show((1, 2), {'k': 1}[5])
            for i in range(3):
                b, *d = f1()
        except ZeroDivisionError:
            [b, (c, e)] = ((not 1.5) | b)
            c = ((1.5 if 1.5 else {1}) % (None | {'k': 1}))
        except Exception as z:
            show(type(z).__name__, z)
        finally:
            try:
                if ([1, 2] + None):
                    b, c = C0()[1]
                    b.v = {'k': 1}
                    b = {'k': 1}
                elif abs((True).extend([7])):
                    b = c = (not None)
                    c = (a | (c - []))
                    a, d = {(1, 2): (c or {1}), **7}
                b = d = f'{c}-{b!r:>1}'
                c = C1(f0(*b)).p
            except ZeroDivisionError:
                b = (not (1.5 ^ 'ab'))
                b[1] = (([1, 2] + True) % [1, 2])
                try:
                    c.v = [1, 2]
                except ValueError:
                    b = [f'{a}-{b!r:>1}', 'ab']
                    a = (1, 2)
                except Exception as z:
                    show(type(z).__name__, z)
            else:
                raise ValueError((c if {1} else (1, 2))) from None
                d = (((1, 2)).count(1) ^ type(None))
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t0()
except Exception as e: tb()
def f0(x=1):
    a, b, c = 0, 'abc', 1.5
    e = (w := [[] for j in range(2) if bool(1.5)])
    e = (c or a)[::-1]
    for i in g0(3):
        c = {'k': 1}
        if [([] // True), (b in {'k': 1})]:
            c.v = 1.5
            a['k'] = (True ^ ({1} * None))
        else:
            a = {'k': 1}
    else:
        n2 = 1
        while n2 > 0:
            n2 -= 1
            [b, (d, e)] = ({-5: {1}, **9}).real
            d = (v := (1.5 ^ 1.5))
    for b in g0(3):
        a.v = ([] % [True, c])
        show({1}[1:], ([1, 2] < 2))
    return (('ab' if None else a) - [1, 2][::-1])
def f1(x=1):
    a, b, c = 19, [1, 2, 3], x
    del c
    a.v = C1((not True)).w
    try:
        raise KeyError((True - -4)) from OSError(1)
        a, c = 2[2]
        a[:1] = ((b if {'k': 1} else (1, 2)) ^ C1(None).s())
    except ZeroDivisionError:
        del b[0]
    del e
    return b
def f2(x):
    a, b, c = -2, [1, 2, 3], x
    b |= (1.5 & a)
    n1 = 2
    while n1 > 0:
        n1 -= 1
        del e
        try:
            a, c = ({True: a, **None} if [1, 2] else sum(True))
        except ZeroDivisionError:
            a = ([[1, 2] for i in range(2) if ((1, 2) % {1})]).keys()
            b, *d = [(lambda *q: -4)(*[1, 2]), None[10]]
            a = f'{b}-{b!r:>2}'
    a = (([] & None)).pop()
    for b in range(3):
        del a
    else:
        a = {[]: all(None), **{}}
    return {1}
def g0(x=2):
    a, b, c = x, [1], 'g'
    if None:
        if ([{'k': 1} for i in range(2)] | {6: 1.5, **dict(z=1)}):
            c['k'] = ['foo' for j in range(4)]
    elif [['ab', c], C1().w]:
        show((a if c else ('x' * (1, 2))), (not 10))
    a -= b
    c.v = f'{c}-{c!r:>1}'
    yield a
    b |= {'k': 1}
    if {([] % b): {'k': 1}, **'x'}:
        c[:1] = ((True).nope is not (u := 11))
class C0:
    a, b, c = 5, 3, [3]
    try: w = (not 'ab')
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return b
    @property
    def p(self): a = b = c = self.v; return (f'{c}-{b!r:>5}' * (a in [1, 2]))
    @staticmethod
    def s(): return 5
def g1(x=2):
    a, b, c = x, [1], 'g'
    a = (19 and (w := True))
    if (2 if C0({1}).v else [None for k in range(1)]):
        b, c = f'{a}-{a!r:>1}'
    b *= a
    yield a
    for i, j in enumerate([5, 6]):
        a = (u := C1((1, 2)).p)
        b = d = {a: ({1} % a), **dict(z=1)}
        c.v = (-1 <= [1, 2])
    b |= int(18)
class C1:
    a, b, c = 2, 17, [3]
    try: w = (a if b else [1, 2])
    except Exception as e: w = type(e)
    def __init__(self, v=0): self.v = v
    def m(self, z=1): a, b, c = self.v, z, self; return (f'{c}-{c!r:>3}' % (b if None else 5))
    @property
    def p(self): a = b = c = self.v; return ((1.5 or c) - ({1} - 3))
    @staticmethod
    def s(): return 5
    def __eq__(self, o): return self.v == o
    @classmethod
    def k(cls): return cls.__name__
def t1():
    a, b, c = 19, [4, 5, 6], 'txt'
    try:
        [b, (c, e)] = (f'{b}-{a!r:>2}').pop()
    except Exception as err: tb()
    try:
        if []:
            b, d = (w := [a for i in range(1)])
    except Exception as err: tb()
    try:
        for b in g1():
            with M({[]: [], **'ab'}) as b:
                c = (not b)
            c = ((c // [1, 2]) * (b & True))
        else:
            b = {(True != a): [b, -4], **{}}
            a = C0(([1, 2] in c)).p
            try:
                show((f'{a}-{b!r:>8}' - [1.5 for k in range(1)]), {(1, 2): {1}, **{}})
                a = ((18).add(5) if (a + True) else {'k': 1}[::-1])
                b, c = c
            except (KeyError, IndexError) as e:
                c[5] = len((u := {1}))
    except Exception as err: tb()
    try:
        a = [None for j in range(2)]
    except Exception as err: tb()
    try:
        try:
            for i in g0(3):
                with M(C1().p) as a:
                    a = d = enumerate((not []))
                b, c = None
                if [(c if [1, 2] else {'k': 1}) for i in range(1)]:
                    [b, (d, e)] = (([1, 2] and 1.5) != C0(1.5).m())
                    a = d = (a <= 'foo')
                else:
                    d = f2(c)
                    a = ((not True) or (lambda q=1: {1})(*[1, 2]))
                    [b, (d, e)] = {'k': 1}
            assert f2(x=b), f2(x=13)
        except Exception as e:
            for a in zip([1, 2], 'ab'):
                b, *c = C0((16 | None)).v
                a = c = (not ((1, 2) + None))
                raise KeyError(([] + None)) from None
            try:
                if (('foo' % True)).real:
                    d = (min({'k': 1}) % None)
                    c.v = {'k': 1}
            except AttributeError as e:
                if f'{b}-{a!r:>5}':
                    b = (1.5 < (b - (1, 2)))
                show(({'k': 1} if [][1:] else (w := None)), True)
        else:
            a[0] %= a
            b = (u := (lambda q=1: None)(1))
            show(True, (None not in [1, 2]))
    except Exception as err: tb()
    try:
        c = [1, 2]
    except Exception as err: tb()
    for v in 'abcdei': show(v, locals().get(v))
try: t1()
except Exception as e: tb()
