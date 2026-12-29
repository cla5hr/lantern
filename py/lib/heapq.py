"""A heap in a list: h[0] is always the smallest"""
def _up(h, i, first=0):
    v = h[i]
    while i > first:
        p = (i - 1) >> 1
        if not v < h[p]: break
        h[i] = h[p]
        i = p
    h[i] = v
def _down(h, i):
    # the smaller child goes up until the end is reached, then the value finds its place from there
    n = len(h)
    first = i
    v = h[i]
    c = 2 * i + 1
    while c < n:
        if c + 1 < n and not h[c] < h[c + 1]: c += 1
        h[i] = h[c]
        i = c
        c = 2 * i + 1
    h[i] = v
    _up(h, i, first)
def heappush(h, v):
    h.append(v)
    _up(h, len(h) - 1)
def heappop(h):
    last = h.pop()
    if not h: return last
    v = h[0]
    h[0] = last
    _down(h, 0)
    return v
def heapify(h):
    for i in reversed(range(len(h) // 2)): _down(h, i)
def heapreplace(h, v):
    r = h[0]
    h[0] = v
    _down(h, 0)
    return r
def heappushpop(h, v):
    if h and h[0] < v:
        v, h[0] = h[0], v
        _down(h, 0)
    return v
def nsmallest(n, it, key=None): return sorted(it, key=key)[:max(0, n)]
def nlargest(n, it, key=None): return sorted(it, key=key, reverse=True)[:max(0, n)]
def merge(*its, key=None, reverse=False):
    h = []
    its = [iter(i) for i in its]
    cur = []
    for i, it in enumerate(its):
        for v in it:
            cur.append((v if key is None else key(v), i, v))
            break
    while cur:
        b = 0
        for j in range(1, len(cur)):
            if (cur[b][0] < cur[j][0]) if reverse else (cur[j][0] < cur[b][0]): b = j
        k, i, v = cur[b]
        yield v
        for v in its[i]:
            cur[b] = (v if key is None else key(v), i, v)
            break
        else: del cur[b]
