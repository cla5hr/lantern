"""Files and folders"""
import _os
from _os import getcwd, chdir, mkdir, remove, unlink, rmdir, rename, replace, listdir, getpid, urandom, system, fspath
import _os_path as path
import sys as _s
_s.modules["os.path"] = path
name = "posix"
sep = "/"
extsep = "."
altsep = None
pathsep = ":"
linesep = "\n"
curdir = "."
pardir = ".."
devnull = "/dev/null"
error = OSError
environ = {"HOME": "/home", "PATH": "/sys/bin", "USER": "lantern", "TERM": "lantern"}
F_OK, X_OK, W_OK, R_OK = 0, 1, 2, 4
def getenv(key, default=None): return environ.get(key, default)
def getlogin(): return "lantern"
def cpu_count(): return 1
def access(p, mode): return path.exists(p)
class stat_result(tuple):
    def __new__(cls, t): return tuple.__new__(cls, (0o40755 if t[0] == 2 else 0o100644, 0, 0, 1, 0, 0, t[1], t[2], t[2], t[2]))
    st_mode = property(lambda s: s[0])
    st_size = property(lambda s: s[6])
    st_mtime = st_atime = st_ctime = property(lambda s: float(s[8]))
def stat(p, **kw): return stat_result(_os.stat_(p))
def makedirs(p, mode=511, exist_ok=False):
    p = fspath(p)
    up = path.dirname(p.rstrip("/"))
    if up and not path.exists(up):
        makedirs(up, exist_ok=True)
    try:
        mkdir(p)
    except FileExistsError:
        if not exist_ok or not path.isdir(p):
            raise
def removedirs(p):
    rmdir(p)
class DirEntry:
    def __init__(self, folder, name):
        self.name = name
        self.path = path.join(folder, name)
    def is_dir(self, **kw): return path.isdir(self.path)
    def is_file(self, **kw): return path.isfile(self.path)
    def is_symlink(self): return False
    def stat(self, **kw): return stat(self.path)
    def __fspath__(self): return self.path
    def __repr__(self): return f"<DirEntry {self.name!r}>"
class _Scan:
    def __init__(self, l): self.l = iter(l)
    def __iter__(self): return self.l
    def __next__(self): return next(self.l)
    def __enter__(self): return self
    def __exit__(self, *a): pass
    def close(self): pass
def scandir(p="."): return _Scan([DirEntry(fspath(p), n) for n in listdir(p)])
def walk(top, topdown=True, onerror=None, followlinks=False):
    top = fspath(top)
    try:
        names = listdir(top)
    except OSError as e:
        if onerror is not None:
            onerror(e)
        return
    dirs = [n for n in names if path.isdir(path.join(top, n))]
    files = [n for n in names if n not in dirs]
    if topdown:
        yield top, dirs, files
    for d in dirs:
        yield from walk(path.join(top, d), topdown, onerror)
    if not topdown:
        yield top, dirs, files
from collections import namedtuple as _nt
terminal_size = _nt("terminal_size", "columns lines")
def get_terminal_size(fd=1): return terminal_size(*_os.columns())
def _exit(n): _s.exit(n)
def cpu_times(): return (0, 0)
class PathLike: pass
