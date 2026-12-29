cache = {}
def getlines(name, module_globals=None):
    if name not in cache:
        try:
            with open(name, encoding="utf-8", errors="replace") as f: cache[name] = f.readlines()
        except (OSError, ValueError): return []
    return cache[name]
def getline(name, n, module_globals=None):
    l = getlines(name)
    return l[n - 1] if 0 < n <= len(l) else ""
def clearcache(): cache.clear()
checkcache = lambda name=None: cache.pop(name, None)
