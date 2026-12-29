"""Names of files"""
import _os
from _os import fspath as _p, kind as _kind
sep = "/"
def join(a, *more):
    r = _p(a)
    for b in more:
        b = _p(b)
        r = b if b.startswith("/") else r + b if not r or r.endswith("/") else r + "/" + b
    return r
def split(p):
    p = _p(p)
    i = p.rfind("/") + 1
    head, tail = p[:i], p[i:]
    if head and head != "/" * len(head):
        head = head.rstrip("/")
    return head, tail
def dirname(p): return split(p)[0]
def basename(p): return split(p)[1]
def splitext(p):
    p = _p(p)
    i = p.rfind(".")
    j = p.rfind("/") + 1
    if i > j and p[j:i].strip("."):
        return p[:i], p[i:]
    return p, ""
def splitdrive(p): return "", _p(p)
def exists(p):
    try: return _kind(p) != 0
    except (ValueError, OSError): return False
lexists = exists
def isfile(p): return _kind(p) == 1
def isdir(p): return _kind(p) == 2
def islink(p): return False
def isabs(p): return _p(p).startswith("/")
def getsize(p): return _os.stat_(p)[1]
def getmtime(p): return float(_os.stat_(p)[2])
getctime = getatime = getmtime
def normpath(p):
    p = _p(p)
    if not p: return "."
    root = p.startswith("/")
    out = []
    for part in p.split("/"):
        if part in ("", "."): continue
        if part == ".." and (out and out[-1] != ".." or root):
            if out: out.pop()
        else: out.append(part)
    return ("/" if root else "") + "/".join(out) or "."
def abspath(p):
    p = _p(p)
    return normpath(p if isabs(p) else join(_os.getcwd(), p))
realpath = abspath
normcase = _p
def relpath(p, start="."):
    a, b = abspath(p).strip("/").split("/"), abspath(start).strip("/").split("/")
    a, b = [x for x in a if x], [x for x in b if x]
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
    return "/".join([".."] * (len(b) - i) + a[i:]) or "."
def expanduser(p):
    p = _p(p)
    return "/home" + p[1:] if p == "~" or p.startswith("~/") else p
def expandvars(p): return p
def samefile(a, b): return abspath(a) == abspath(b)
def commonprefix(l):
    if not l: return ""
    a, b = min(l), max(l)
    for i, c in enumerate(a):
        if c != b[i]: return a[:i]
    return a
def commonpath(l):
    parts = [abspath(p).split("/") if isabs(p) else p.split("/") for p in l]
    return "/".join(commonprefix(parts)) or "/"
