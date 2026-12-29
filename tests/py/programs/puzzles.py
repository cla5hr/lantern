# games and puzzles: life, sudoku, maze, queens, words
import random, math, itertools, heapq, bisect, copy, re, time, datetime as dt, statistics as st
random.seed(7)
def life(cells): 
    n = {}
    for x, y in cells:
        for dx, dy in itertools.product((-1, 0, 1), repeat=2):
            if dx or dy: n[x + dx, y + dy] = n.get((x + dx, y + dy), 0) + 1
    return {c for c, k in n.items() if k == 3 or k == 2 and c in cells}
g = {(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)}
for i in range(12): g = life(g)
print(sorted(g)); print("\n".join("".join(".#"[(x, y) in g] for x in range(8)) for y in range(8)))
S = "530070000600195000098000060800060003400803001700020006060000280000419005000080079"
def solve(s):
    i = s.find("0")
    if i < 0: return s
    r, c = divmod(i, 9); no = {s[j] for j in range(81) if j // 9 == r or j % 9 == c or (j // 27 == i // 27 and j % 9 // 3 == c // 3)}
    for d in "123456789":
        if d not in no and (t := solve(s[:i] + d + s[i + 1:])): return t
print(*textrows, sep="\n") if (textrows := [solve(S)[k:k + 9] for k in range(0, 81, 9)]) else None
def maze(w, h):
    m = [["#"] * (2 * w + 1) for _ in range(2 * h + 1)]; st = [(0, 0)]; m[1][1] = " "
    while st:
        x, y = st[-1]; o = [(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + a < w and 0 <= y + b < h and m[2 * (y + b) + 1][2 * (x + a) + 1] == "#"]
        if not o: st.pop(); continue
        nx, ny = random.choice(o); m[y + ny + 1][x + nx + 1] = m[2 * ny + 1][2 * nx + 1] = " "; st.append((nx, ny))
    return m
m = maze(12, 5); print("\n".join(map("".join, m)))
def path(m, a, b):
    q = [(0, a, None)]; seen = {}
    while q:
        d, p, f = heapq.heappop(q)
        if p in seen: continue
        seen[p] = f
        if p == b: break
        for q2 in ((p[0] + 1, p[1]), (p[0] - 1, p[1]), (p[0], p[1] + 1), (p[0], p[1] - 1)):
            if m[q2[1]][q2[0]] == " " and q2 not in seen: heapq.heappush(q, (d + 1, q2, p))
    r = [b]
    while seen[r[-1]]: r.append(seen[r[-1]])
    return r[::-1]
w = path(m, (1, 1), (23, 9)); print(len(w), w[:4]); m2 = copy.deepcopy(m)
for x, y in w: m2[y][x] = "·"
print("\n".join("".join(r) for r in m2), sum(r.count("·") for r in m) == 0)
def queens(n, p=()): 
    if len(p) == n: yield p; return
    for c in range(n):
        if all(c != q and abs(c - q) != len(p) - i for i, q in enumerate(p)): yield from queens(n, p + (c,))
print(len(list(queens(6))), next(queens(8)))
t = "It was the best of times, it was the worst of times; it was 1859 (or so), wasn't it?"
print(re.findall(r"\b[a-z']+\b", t.lower())[:6], re.sub(r"(\w+) of (\w+)", r"\2 of \1", t), [m.span() for m in re.finditer(r"was", t)], re.split(r"[,;?]\s*", t))
mm = re.match(r"(?P<a>\w+)\s(?P<b>\w+)", t); print(mm.groupdict(), mm.group("b"), re.fullmatch(r"\d+", "12a"), re.compile(r"(\d)(\d)?").search("7").groups())
xs = [random.gauss(10, 2) for _ in range(200)]; print(round(st.mean(xs), 6), round(st.stdev(xs), 6), round(st.median(xs), 6), st.mode([1, 2, 2, 3]), st.quantiles([1, 2, 3, 4, 5], n=4))
l = [1, 3, 3, 7]; bisect.insort(l, 4); print(l, bisect.bisect_left(l, 3), bisect.bisect(l, 3), random.sample(range(100), 5), random.choices("abc", weights=[5, 1, 1], k=6), random.randint(1, 6))
d = dt.date(2024, 2, 28); print(d + dt.timedelta(days=2), d.strftime("%A %d %B %Y, week %W"), (dt.date(2025, 1, 1) - d).days, d.isoformat(), dt.datetime(2024, 5, 6, 7, 8, 9).strftime("%H:%M:%S %j"), dt.datetime.strptime("03/04/21 16:30", "%d/%m/%y %H:%M"), d.weekday(), d.isocalendar())
print(math.gcd(84, 36), math.lcm(4, 6), math.comb(10, 3), math.isclose(0.1 + 0.2, 0.3), math.hypot(3, 4), math.degrees(math.pi), math.floor(-2.5), math.ceil(-2.5), round(2.5), round(-3.5), round(2.675, 2), math.inf, -math.inf, math.nan, divmod(-7, 2), -7 // 2, -7 % 3, 7.5 // 2, 2 ** -1, 10 ** 20, int("ff", 16), int("-0b101", 0), bin(10), oct(8), float("1e3"), 1e16, 1e15, 0.1, 1 / 3, 100.0, 1e-5)
print(list(itertools.accumulate([1, 2, 3, 4])), list(itertools.combinations("abc", 2)), [(k, len(list(v))) for k, v in itertools.groupby("aaabbc")], list(itertools.islice(itertools.count(5, 5), 3)), list(itertools.chain.from_iterable([[1], [2, 3]])), list(itertools.zip_longest("ab", "c", fillvalue="-")), list(itertools.pairwise([1, 2, 3])), list(itertools.batched("abcde", 2)))
