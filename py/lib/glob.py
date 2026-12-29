"""Files by a pattern"""
import os as _os, fnmatch as _f
def has_magic(s): return any(c in s for c in "*?[")
def glob(pattern, *, root_dir=None, recursive=False, include_hidden=False): return list(iglob(pattern, root_dir=root_dir, recursive=recursive, include_hidden=include_hidden))
def iglob(pattern, *, root_dir=None, recursive=False, include_hidden=False):
    base = root_dir or ""
    parts = pattern.split("/")
    start = ""
    if pattern.startswith("/"):
        start = "/"
        parts = parts[1:]
    def go(at, i):
        if i == len(parts):
            yield at
            return
        p = parts[i]
        here = _os.path.join(base, at) if at else base or "."
        if p == "**" and recursive:
            yield from go(at, i + 1) if i + 1 < len(parts) else ([at + "/"] if at else [])
            try: names = sorted(_os.listdir(here))
            except OSError: return
            for n in names:
                q = _os.path.join(at, n)
                if n.startswith(".") and not include_hidden: continue
                if _os.path.isdir(_os.path.join(base, q)): yield from go(q, i)
                elif i + 1 == len(parts): yield q
            return
        if not has_magic(p):
            q = _os.path.join(at, p) if at else p
            if _os.path.exists(_os.path.join(base, q)): yield from go(q, i + 1)
            return
        try: names = _os.listdir(here)
        except OSError: return
        for n in names:
            if _f.fnmatchcase(n, p) and (not n.startswith(".") or p.startswith(".") or include_hidden):
                q = _os.path.join(at, n) if at else n
                if i + 1 == len(parts) or _os.path.isdir(_os.path.join(base, q)): yield from go(q, i + 1)
    return go(start, 0)
def escape(s): return "".join("[" + c + "]" if c in "*?[" else c for c in s)
