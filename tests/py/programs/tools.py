import itertools as it, functools as ft, collections as c, random, math, time, os, sys, json, io
print(list(it.count(5, 2).__class__.__mro__)[-1], list(it.islice(it.count(5, 2), 4)), list(it.islice(it.cycle('ab'), 5)), list(it.repeat(1, 3)), list(it.accumulate([1,2,3])), list(it.accumulate([1,2,3], lambda a, b: a * b, initial=2)), list(it.chain('ab', [1])), list(it.chain.from_iterable(['ab', 'cd'])), list(it.compress('abcd', [1,0,1,0])))
print(list(it.dropwhile(lambda x: x < 3, [1,4,2])), list(it.takewhile(lambda x: x < 3, [1,4,2])), list(it.filterfalse(lambda x: x % 2, range(5))), [(k, list(g)) for k, g in it.groupby('aabbbc')], [(k, list(g)) for k, g in it.groupby([1, 3, 2, 4], key=lambda x: x % 2)], list(it.starmap(pow, [(2, 3), (3, 2)])), list(it.pairwise('abc')), list(it.batched('abcde', 2)))
print(list(it.product('ab', [1, 2])), list(it.product([0, 1], repeat=2)), list(it.permutations('abc', 2)), list(it.combinations('abcd', 2)), list(it.combinations_with_replacement('ab', 2)), list(it.zip_longest('ab', [1], fillvalue='-')), [list(x) for x in it.tee([1, 2])], len(list(it.permutations(range(5)))))
@ft.lru_cache(maxsize=None)
def fib(n): return n if n < 2 else fib(n - 1) + fib(n - 2)
print(fib(80), fib.cache_info()); fib.cache_clear(); print(fib.cache_info(), fib.__name__, fib.__wrapped__)if False else None
@ft.lru_cache(maxsize=2)
def sq(x): return x * x
[sq(i) for i in (1, 2, 1, 3, 2)]; print(sq.cache_info())
@ft.cache
def g(a, b=1): return a + b
print(g(1), g(1, b=2), g.cache_info())
print(ft.reduce(lambda a, b: a + b, [1, 2, 3]), ft.reduce(lambda a, b: a + b, [], 5), ft.partial(int, base=2)('101'), ft.partial(print, 'a', sep='-'))if False else None
@ft.total_ordering
class T:
    def __init__(s, v): s.v = v
    def __eq__(s, o): return s.v == o.v
    def __lt__(s, o): return s.v < o.v
print(T(1) <= T(2), T(1) >= T(2), T(1) > T(0), sorted([3, 1, 2], key=ft.cmp_to_key(lambda a, b: b - a)))
def deco(f):
    @ft.wraps(f)
    def w(*a, **k): "inner"; return f(*a, **k)
    return w
@deco
def hello(): "doc of hello"
print(hello.__name__, hello.__doc__, hello.__wrapped__ is not None)
@ft.singledispatch
def show(x): return 'obj'
@show.register
def _(x: int): return 'int'
@show.register(list)
def _(x): return 'list'
print(show(5), show([]), show('x'), show(True))
class CP:
    n = 0
    @ft.cached_property
    def v(self): CP.n += 1; return 42
x = CP(); print(x.v, x.v, CP.n)
C = c.Counter('abracadabra'); print(C, C.most_common(2), C['z'], sum(C.values()), C + c.Counter('aab'), C - c.Counter('aab'), C & c.Counter('aab'), list(C.elements())[:4], c.Counter(a=1, b=2), C.total()); C.update('zz'); C.subtract({'a': 1}); print(C, dict(C), c.Counter([1, 1]) == {1: 2})
D = c.deque([1, 2, 3], maxlen=3); D.append(4); D.appendleft(0); print(D, D[0], D[-1], len(D), list(reversed(D))); D.rotate(1); print(D, D.count(3), 3 in D, D.maxlen); D.extend([7, 8]); D.extendleft([9]); print(D, D.popleft(), D.pop(), D); D.clear(); print(D, bool(D))
try: D.pop()
except IndexError as e: print(e)
dd = c.defaultdict(list); dd['a'].append(1); print(dd, dd['b'], len(dd), dict(dd)); di = c.defaultdict(int); di['x'] += 1; print(di, c.defaultdict(lambda: 5)['q'])
Pt = c.namedtuple('Pt', 'x y'); p = Pt(1, y=2); print(p, p.x, p[1], p._asdict(), p._replace(x=5), Pt._make([7, 8]), Pt._fields, p == (1, 2), p + (3,)); print(c.namedtuple('Q', ['a', 'b'], defaults=[5])(1))
for f in [lambda: Pt(1), lambda: Pt(1, 2, 3), lambda: c.namedtuple('A', 'class'), lambda: c.namedtuple('A', 'a a')]:
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
od = c.OrderedDict([('a', 1), ('b', 2)]); od.move_to_end('a'); print(od, od.popitem(last=False), od, od == {'a': 1}); cm = c.ChainMap({'a': 1}, {'a': 2, 'b': 3}); print(cm['a'], cm['b'], dict(cm), cm)
random.seed(42); print(random.random(), random.randint(1, 100), random.choice('abc'), random.sample(range(100), 5), random.uniform(1, 2), random.gauss(0, 1), random.choices([1, 2, 3], k=4), random.choices('ab', weights=[1, 9], k=5), random.randrange(0, 100, 5), random.getrandbits(40), random.triangular(0, 1), random.expovariate(1), random.normalvariate()); l = list(range(10)); random.shuffle(l); print(l)
r = random.Random(7); print(r.random(), r.randint(1, 6)); s = random.getstate(); a = random.random(); random.setstate(s); print(a == random.random())
print(math.pi, math.e, math.inf, math.nan, math.sqrt(2), math.floor(-1.5), math.ceil(1.2), math.gcd(12, 18, 4), math.lcm(4, 6), math.factorial(20), math.comb(5, 2), math.perm(5, 2), math.isclose(0.1 + 0.2, 0.3), math.hypot(3, 4), math.log(8, 2), math.log2(8), math.log10(1000), math.exp(1), math.degrees(math.pi), math.radians(180), math.prod([1, 2, 3]), math.isqrt(17), math.fsum([.1] * 10), math.trunc(-2.5), math.copysign(1, -0.0), math.modf(1.25), math.frexp(8), math.dist([0, 0], [3, 4]), math.cbrt(27), math.sumprod([1,2],[3,4]))
for f in [lambda: math.sqrt(-1), lambda: math.log(0), lambda: math.factorial(-1), lambda: math.factorial(1.5), lambda: math.floor('x'), lambda: math.exp(1000), lambda: math.acos(2), lambda: math.sqrt('a')]:
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
print(json.dumps({'a': [1, 2.5, None, True, 'é"\n'], 'b': {}, 1: (1, 2), None: 3}), json.dumps([1, {'b': 1, 'a': 2}], indent=2, sort_keys=True), json.dumps('é', ensure_ascii=False), json.dumps([1, 2], separators=(',', ':')), json.loads('{"a": [1, 2.0, null, true, "x\\u00e9\\n"], "b": {"c": -1e3}}'), json.dumps(float('nan')), json.dumps([], indent=2), json.dumps({}, indent=4), json.loads(' [] '), json.dumps({'a': []}, indent='\t'))
for t in ['', '{', '[1,]', '{"a" 1}', '{"a": }', 'nul', '[1 2]', '"abc', '"\\x"', '1 2', "{'a': 1}", '{"a": 1,}', '[', '"a\nb"', '{1: 2}']:
    try: print(json.loads(t))
    except json.JSONDecodeError as e: print(repr(t), e, e.pos, e.lineno, e.colno)
try: json.dumps({1, 2})
except TypeError as e: print(e)
try: json.dumps({(1, 2): 3})
except TypeError as e: print(e)
class E(json.JSONEncoder):
    def default(self, o): return list(o) if isinstance(o, set) else super().default(o)
print(json.dumps({'s': {5}}, cls=E), json.dumps({1, 2}, default=sorted), json.loads('{"a": 1}', object_hook=lambda d: list(d)))
