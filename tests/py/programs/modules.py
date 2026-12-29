import math, random, sys, os, json, re, time
from collections import Counter, defaultdict, deque, namedtuple, OrderedDict, ChainMap
import itertools as it, functools, operator
print(math.pi, math.sin(1), math.sqrt(2), math.floor(-2.5), math.ceil(2.1), math.factorial(20), math.gcd(12, 18), math.lcm(4, 6), math.hypot(3, 4), math.log(100, 10), math.log2(8), math.log10(1000), math.isqrt(99), math.comb(10, 3), math.perm(5, 2), math.trunc(-3.7), math.fsum([0.1] * 10), math.prod([1, 2, 3]), math.degrees(math.pi), math.radians(180), math.inf, -math.inf, math.nan, math.isclose(0.1 + 0.2, 0.3), math.copysign(1, -0.0), math.fmod(-7, 3), math.modf(3.25), math.frexp(8.0), math.ldexp(0.5, 4), math.atan2(1, 1), math.e, math.tau, math.dist((0, 0), (3, 4)), math.erf(0.5), math.gamma(5))
for f in ("math.sqrt(-1)", "math.log(0)", "math.factorial(-1)", "math.exp(1000)", "math.floor('a')", "math.sqrt('a')", "math.acos(2)", "math.gcd(1.5)"):
    try: print(eval(f))
    except Exception as e: print(type(e).__name__, e)
random.seed(42); print(random.random(), random.randint(1, 100), random.choice("abcdef"), random.sample(range(100), 5), random.uniform(1, 2), random.choices([1, 2, 3], k=4), random.gauss(0, 1), random.randrange(0, 100, 5), random.getrandbits(40))
l = list(range(10)); random.shuffle(l); print(l)
c = Counter("mississippi"); print(c, c.most_common(2), c["z"], sum(c.values()), c + Counter("ms"), c - Counter("miss"), list(c.elements())[:3], c.total()); c.update("zz"); print(c["z"])
d = defaultdict(list); d["a"].append(1); d["b"]; print(d, dict(d)); e = defaultdict(int); e["x"] += 5; print(e, e.get("q"))
q = deque([1, 2, 3], maxlen=3); q.append(4); q.appendleft(0); print(q, q.popleft(), q.pop(), list(q)); q.extend([7, 8, 9]); q.rotate(1); print(q, q[0], len(q), q.maxlen); q.clear(); print(q, deque("ab"))
Pt = namedtuple("Pt", "x y"); p = Pt(1, y=2); print(p, p.x, p[1], p._replace(x=5), p._asdict(), Pt._fields, Pt._make([3, 4]), p == (1, 2), isinstance(p, tuple)); a, b = p; print(a + b, Pt.__name__)
try: Pt(1)
except TypeError as e: print(e)
try: p.x = 3
except AttributeError as e: print(e)
o = OrderedDict(a=1, b=2, c=3); o.move_to_end("a"); print(o, list(o), o.popitem(last=False)); print(ChainMap({"a": 1}, {"a": 2, "b": 3})["b"])
print(list(it.chain([1], "ab")), list(it.islice(it.count(5, 2), 3)), list(it.combinations("abc", 2)), list(it.permutations([1, 2, 3], 2)), list(it.product("ab", [1, 2])), list(it.accumulate([1, 2, 3, 4])), list(it.accumulate([1, 2, 3], operator.mul)), list(it.zip_longest([1, 2], "a", fillvalue="-")), [(k, list(g)) for k, g in it.groupby("aabbbc")], list(it.takewhile(lambda x: x < 3, [1, 2, 3, 1])), list(it.dropwhile(lambda x: x < 3, [1, 2, 3, 1])), list(it.repeat(7, 3)), list(it.starmap(pow, [(2, 3), (3, 2)])), list(it.pairwise("abcd")), list(it.compress("abcd", [1, 0, 1, 0])), list(it.filterfalse(None, [0, 1, 2])), list(it.batched("abcde", 2)), list(it.islice(it.cycle("ab"), 5)), list(it.combinations_with_replacement("ab", 2)), list(it.chain.from_iterable([[1, 2], [3]])))
x, y = it.tee([1, 2, 3]); print(list(x), list(y))
print(functools.reduce(lambda a, b: a * b, [1, 2, 3, 4]), functools.partial(int, base=2)("101"), functools.partial(print, "x", sep="-"))
@functools.lru_cache(maxsize=None)
def fib(n): return n if n < 2 else fib(n - 1) + fib(n - 2)
print(fib(80), fib.cache_info(), fib.__name__)
def deco(f):
    @functools.wraps(f)
    def w(*a): "wdoc"; return f(*a) + 1
    return w
@deco
def ff(x): "fdoc"; return x
print(ff(1), ff.__name__, ff.__doc__)
@functools.total_ordering
class V:
    def __init__(s, v): s.v = v
    def __eq__(s, o): return s.v == o.v
    def __lt__(s, o): return s.v < o.v
print(V(1) >= V(1), V(2) > V(1), sorted([3, 1, 2], key=functools.cmp_to_key(lambda a, b: b - a)))
print(operator.itemgetter(1)([5, 6]), operator.attrgetter("v")(V(3)), operator.itemgetter(0, 2)("abc"), operator.methodcaller("upper")("x"), operator.add(1, 2))
s = json.dumps({"a": [1, 2.5, None, True, "x\n\"é"], "b": {"c": []}, "d": {}, 5: 1}); print(s, json.loads(s)); print(json.dumps([1, {"a": 2, "b": [1, 2]}], indent=2), json.dumps({"b": 1, "a": 2}, sort_keys=True, separators=(",", ":")), json.dumps("é", ensure_ascii=False))
for t in ('{"a": }', '[1, 2', '{"a" 1}', '', '[1,]', '"abc', 'nul', '{"a":1} x', "{'a': 1}", '[1 2]', '"\\q"'):
    try: print(json.loads(t))
    except json.JSONDecodeError as e: print(e, e.pos, e.lineno)
try: json.dumps({1, 2})
except TypeError as e: print(e)
print(re.findall(r"\d+", "a1b22c333"), re.sub(r"(\w)(\d)", r"\2\1", "a1 b2"), re.match(r"(\w+) (\w+)", "hello world").groups(), re.search("o", "foo"), re.split(r"[,;]\s*", "a, b;c"), re.sub("a", lambda m: m.group().upper(), "banana"), re.fullmatch("a+", "aaab"), re.compile(r"(?P<y>\d{4})-(?P<m>\d\d)", re.I), re.search(r"(?P<y>\d{4})-(?P<m>\d\d)", "on 2024-05-01").groupdict())
print(sys.version_info >= (3, 8), sys.argv[0].endswith("modules.py"), os.path.join("a", "b.txt").replace("\\", "/"), os.path.splitext("x/y.tar.gz"), os.path.basename("/a/b"), os.path.dirname("/a/b"), os.path.exists("/nope"), sys.maxsize)
