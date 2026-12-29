"""Copying and removing files and folders"""
import os as _os
class Error(OSError): pass
class SameFileError(Error): pass
def copyfileobj(a, b, length=0): b.write(a.read())
def copyfile(a, b, **kw):
    if _os.path.samefile(a, b): raise SameFileError(f"{a!r} and {b!r} are the same file")
    with open(a, "rb") as f: data = f.read()
    with open(b, "wb") as f: f.write(data)
    return b
def copy(a, b, **kw):
    if _os.path.isdir(b): b = _os.path.join(b, _os.path.basename(a))
    return copyfile(a, b)
copy2 = copy
def copytree(a, b, dirs_exist_ok=False, ignore=None, **kw):
    _os.makedirs(b, exist_ok=dirs_exist_ok)
    names = _os.listdir(a)
    skip = ignore(a, names) if ignore else ()
    for n in names:
        if n in skip: continue
        p, q = _os.path.join(a, n), _os.path.join(b, n)
        copytree(p, q, dirs_exist_ok, ignore) if _os.path.isdir(p) else copyfile(p, q)
    return b
def rmtree(p, ignore_errors=False, onerror=None):
    try:
        for n in _os.listdir(p):
            q = _os.path.join(p, n)
            rmtree(q, ignore_errors) if _os.path.isdir(q) else _os.remove(q)
        _os.rmdir(p)
    except OSError:
        if not ignore_errors: raise
def move(a, b):
    if _os.path.isdir(b): b = _os.path.join(b, _os.path.basename(a.rstrip("/")))
    _os.rename(a, b)
    return b
def which(name):
    p = "/sys/bin/" + name + ".lx"
    return p if _os.path.isfile(p) else None
def get_terminal_size(fallback=(80, 24)): return _os.get_terminal_size()
def ignore_patterns(*ps):
    import fnmatch
    return lambda d, names: {n for p in ps for n in fnmatch.filter(names, p)}
