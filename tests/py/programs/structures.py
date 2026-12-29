# algorithms and data structures
import sys, functools, collections, heapq, math, random, string, itertools, fractions, bisect, copy, operator, time
class Node:
    __slots__ = ("k", "l", "r", "h")
    def __init__(s, k): s.k, s.l, s.r, s.h = k, None, None, 1
class AVL:
    def __init__(s, it=()): s.root = None; s.n = 0; [s.add(x) for x in it]
    @staticmethod
    def h(n): return n.h if n else 0
    def fix(s, n): n.h = 1 + max(s.h(n.l), s.h(n.r)); return n
    def rot(s, n, left):
        if left: m = n.r; n.r, m.l = m.l, n
        else: m = n.l; n.l, m.r = m.r, n
        s.fix(n); return s.fix(m)
    def bal(s, n):
        s.fix(n); d = s.h(n.l) - s.h(n.r)
        if d > 1: n.l = s.rot(n.l, True) if s.h(n.l.l) < s.h(n.l.r) else n.l; return s.rot(n, False)
        if d < -1: n.r = s.rot(n.r, False) if s.h(n.r.r) < s.h(n.r.l) else n.r; return s.rot(n, True)
        return n
    def add(s, k):
        def go(n):
            if n is None: s.n += 1; return Node(k)
            if k < n.k: n.l = go(n.l)
            elif k > n.k: n.r = go(n.r)
            else: return n
            return s.bal(n)
        s.root = go(s.root)
    def __iter__(s):
        def go(n):
            if n: yield from go(n.l); yield n.k; yield from go(n.r)
        return go(s.root)
    def __len__(s): return s.n
    def __contains__(s, k):
        n = s.root
        while n and n.k != k: n = n.l if k < n.k else n.r
        return n is not None
random.seed(3); xs = [random.randrange(10000) for _ in range(3000)]; t = AVL(xs); print(len(t), list(t) == sorted(set(xs)), t.h(t.root), xs[5] in t, -1 in t, list(itertools.islice(t, 5)))
def dijkstra(g, a):
    d = {a: 0}; q = [(0, a)]; prev = {}
    while q:
        c, u = heapq.heappop(q)
        if c > d[u]: continue
        for v, w in g[u].items():
            if (n := c + w) < d.get(v, math.inf): d[v] = n; prev[v] = u; heapq.heappush(q, (n, v))
    return d, prev
g = {c: {} for c in string.ascii_uppercase[:8]}
for a, b in itertools.combinations(g, 2):
    if random.random() < .45: g[a][b] = g[b][a] = random.randint(1, 20)
print(dijkstra(g, "A"))
@functools.cache
def lcs(a, b): return "" if not a or not b else a[0] + lcs(a[1:], b[1:]) if a[0] == b[0] else max(lcs(a[1:], b), lcs(a, b[1:]), key=len)
print(lcs("the quick brown fox", "a quiet broken box"))
def edit(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[-1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1]
print(edit("kitten", "sitting"), edit("", "abc"))
class Trie(dict):
    def put(s, w): functools.reduce(lambda d, c: d.setdefault(c, Trie()), w, s)["$"] = w
    def under(s): return itertools.chain.from_iterable([v] if k == "$" else v.under() for k, v in sorted(s.items()))
tr = Trie(); [tr.put(w) for w in "tea ten inn in to i a".split()]; print(list(tr.under()), tr["t"]["e"].keys(), len(tr))
def perms(l): return [l] if len(l) < 2 else [[x] + p for i, x in enumerate(l) for p in perms(l[:i] + l[i + 1:])]
print(len(perms([1, 2, 3, 4])), perms("abc"[:0]), perms([1, 2, 3])[3], list(itertools.permutations("abc", 2))[:4] )
F = fractions.Fraction; print(F(1, 3) + F(1, 6), F("0.125"), F(0.5), float(F(22, 7)), F(7, 3) // 1, F(-7, 3) % 1, round(F(7, 3), 1), F(3.14159).limit_denominator(100), sum(F(1, n) for n in range(1, 11)), F(4, 2), repr(F(4, 2)), F(1, 2) == 0.5, F(3, 4) ** 2, 2 ** F(3), max(F(1, 2), F(2, 3)))
def pi_digits(n):
    q, r, t, k, m, x = 1, 0, 1, 1, 3, 3; out = []
    while len(out) < n:
        if 4 * q + r - t < m * t: out.append(m); q, r, m = 10 * q, 10 * (r - m * t), 10 * (3 * q + r) // t - 10 * m
        else: q, r, t, k, m, x = q * k, (2 * q + r) * x, t * x, k + 1, (q * (7 * k + 2) + r * x) // (t * x), x + 2
    return "".join(map(str, out))
print(pi_digits(200)); print(pow(3, 10 ** 18, 10 ** 9 + 7), pow(7, -1, 31), math.isqrt(10 ** 40), (2 ** 521 - 1) % 1000007, len(str(math.factorial(500))), math.perm(10, 3), -17 // 5, -17 % 5, 17 % -5, -(2 ** 70) >> 3, (-5) & 0xFF, ~(1 << 65), 10 ** 30 // 7 ** 20, 1 << 100 ^ 1)
def knap(items, cap): 
    best = [0] * (cap + 1)
    for w, v in items:
        for c in range(cap, w - 1, -1): best[c] = max(best[c], best[c - w] + v)
    return best[-1]
print(knap([(random.randint(1, 30), random.randint(1, 100)) for _ in range(40)], 200))
class LRU(collections.OrderedDict):
    def __init__(s, n): super().__init__(); s.cap = n
    def __getitem__(s, k): v = super().__getitem__(k); s.move_to_end(k); return v
    def __setitem__(s, k, v): super().__setitem__(k, v); s.move_to_end(k); len(s) > s.cap and s.popitem(last=False)
l = LRU(2); l["a"] = 1; l["b"] = 2; l["a"]; l["c"] = 3; print(l, list(l), "b" in l)
m = [[random.randint(-5, 5) for _ in range(5)] for _ in range(5)]
def det(a):
    a = [[F(x) for x in r] for r in a]; n = len(a); d = F(1)
    for i in range(n):
        p = next((r for r in range(i, n) if a[r][i]), None)
        if p is None: return 0
        if p != i: a[i], a[p] = a[p], a[i]; d = -d
        d *= a[i][i]
        for r in range(i + 1, n): f = a[r][i] / a[i][i]; a[r] = [x - f * y for x, y in zip(a[r], a[i])]
    return d
print(m, det(m)); print(sorted(["b10", "a2", "b9", "a10"], key=lambda s: (s[0], int(s[1:]))), sorted([(1, "b"), (1, "a"), (0, "z")], key=operator.itemgetter(0)), "%s" % (1,), "%s %s" % ("a", (1, 2)))
def collatz(n): c = 0; \
    exec("pass"); return c
print(collatz(5), [*range(10)][-3:], [1, 2, 3][::-1], list(range(10, 0, -3)), range(0, 10, 3)[-1], len(range(5, 100, 7)), 5 in range(0, 10, 5), "abc" * 0 == "", [None] * 2, not [], [[1, 2], [3]] + [[]], "z" > "aa", (1, 2, 3).index(2), "hello world".split("o", 1), "αβγ".upper(), len("🎉x"), "🎉x"[1], ord("🎉"), "\x41", "a" "b", 'x' if 0 else 'y', 0x_ff, 1_000, 0b11, .5, 5., 1e-3)
sys.setrecursionlimit(5000)
def deep(n): return 0 if n == 0 else 1 + deep(n - 1)
print(deep(3000))
try: 
    sys.setrecursionlimit(200); deep(1000)
except RecursionError as e: print(type(e).__name__)
