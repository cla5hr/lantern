"""Files as objects"""
import os as _os
_p = _os.path
class PurePath:
    def __new__(cls, *a):
        o = object.__new__(cls)
        s = _p.join(*[_os.fspath(x) for x in a]) if a else ""
        root = s.startswith("/")
        s = "/".join(x for x in s.split("/") if x and x != ".")
        o._s = "/" + s if root else s or "."
        return o
    def __init__(self, *a): pass
    def __str__(self): return self._s
    def __fspath__(self): return self._s
    def as_posix(self): return self._s
    def __repr__(self): return f"{self.__class__.__name__}({self._s!r})"
    def __truediv__(self, o): return self.__class__(self, o)
    def __rtruediv__(self, o): return self.__class__(o, self)
    def __eq__(self, o): return self._s == o._s if isinstance(o, PurePath) else NotImplemented
    def __lt__(self, o): return self.parts < o.parts
    def __le__(self, o): return self.parts <= o.parts
    def __gt__(self, o): return self.parts > o.parts
    def __ge__(self, o): return self.parts >= o.parts
    def __hash__(self): return hash(self._s)
    @property
    def parts(self):
        l = [x for x in self._s.split("/") if x and self._s != "."]
        return tuple((["/"] if self._s.startswith("/") else []) + l)
    @property
    def name(self): return "" if self._s in (".", "/") else _p.basename(self._s)
    @property
    def suffix(self):
        i = self.name.rfind(".")
        return self.name[i:] if 0 < i < len(self.name) - 1 else ""
    @property
    def suffixes(self): return ["." + x for x in self.name.lstrip(".").split(".")[1:]] if not self.name.endswith(".") else []
    @property
    def stem(self):
        i = self.name.rfind(".")
        return self.name[:i] if 0 < i < len(self.name) - 1 else self.name
    @property
    def parent(self): return self.__class__(_p.dirname(self._s) or ".") if self._s != "/" else self
    @property
    def parents(self):
        l = []
        p = self
        while p.parent != p:
            p = p.parent
            l.append(p)
        return tuple(l)
    @property
    def anchor(self): return "/" if self._s.startswith("/") else ""
    root = anchor
    drive = ""
    def joinpath(self, *a): return self.__class__(self, *a)
    def is_absolute(self): return self._s.startswith("/")
    def with_name(self, n):
        if not self.name: raise ValueError(f"{self!r} has an empty name")
        return self.parent / n
    def with_suffix(self, s):
        if s and (not s.startswith(".") or s == "."): raise ValueError(f"Invalid suffix {s!r}")
        return self.with_name(self.stem + s)
    def with_stem(self, s): return self.with_name(s + self.suffix)
    def relative_to(self, o, *more, walk_up=False):
        o = self.__class__(o, *more)
        if self.parts[:len(o.parts)] != o.parts: raise ValueError(f"{str(self)!r} is not in the subpath of {str(o)!r}")
        return self.__class__(*self.parts[len(o.parts):])
    def is_relative_to(self, o): return self.parts[:len(self.__class__(o).parts)] == self.__class__(o).parts
    def match(self, pattern):
        import fnmatch
        a, b = self.parts, [x for x in pattern.split("/") if x]
        if pattern.startswith("/") and (len(a) != len(b) + 1 or not self.is_absolute()): return False
        return len(b) <= len(a) and all(fnmatch.fnmatchcase(x, y) for x, y in zip(a[len(a) - len(b):], b))
PurePosixPath = PurePath
class Path(PurePath):
    @classmethod
    def cwd(cls): return cls(_os.getcwd())
    @classmethod
    def home(cls): return cls("/home")
    def exists(self): return _p.exists(self._s)
    def is_file(self): return _p.isfile(self._s)
    def is_dir(self): return _p.isdir(self._s)
    def is_symlink(self): return False
    def stat(self): return _os.stat(self._s)
    def absolute(self): return self.__class__(_p.join(_os.getcwd(), self._s))
    def resolve(self, strict=False): return self.__class__(_p.abspath(self._s))
    def expanduser(self): return self.__class__(_p.expanduser(self._s))
    def open(self, mode="r", *a, **k): return open(self._s, mode, *a, **k)
    def read_text(self, encoding=None, errors=None):
        with open(self._s, encoding=encoding, errors=errors) as f: return f.read()
    def read_bytes(self):
        with open(self._s, "rb") as f: return f.read()
    def write_text(self, s, encoding=None, errors=None, newline=None):
        if not isinstance(s, str): raise TypeError(f"data must be str, not {type(s).__name__}")
        with open(self._s, "w", encoding=encoding, errors=errors) as f: return f.write(s)
    def write_bytes(self, b):
        with open(self._s, "wb") as f: return f.write(b)
    def touch(self, mode=438, exist_ok=True):
        if self.exists():
            if not exist_ok: raise FileExistsError(17, "File exists", self._s)
            return
        open(self._s, "a").close()
    def mkdir(self, mode=511, parents=False, exist_ok=False):
        try: _os.makedirs(self._s, exist_ok=exist_ok) if parents else _os.mkdir(self._s)
        except FileExistsError:
            if not exist_ok or not self.is_dir(): raise
    def rmdir(self): _os.rmdir(self._s)
    def unlink(self, missing_ok=False):
        try: _os.remove(self._s)
        except FileNotFoundError:
            if not missing_ok: raise
    def rename(self, o):
        _os.rename(self._s, o)
        return self.__class__(o)
    replace = rename
    def iterdir(self): return iter([self / n for n in _os.listdir(self._s)])
    def glob(self, pattern):
        import glob
        return (self / n for n in glob.iglob(pattern, root_dir=self._s, recursive=True))
    def rglob(self, pattern): return self.glob("**/" + pattern)
    def samefile(self, o): return _p.samefile(self._s, _os.fspath(o))
    def walk(self):
        for a, b, c in _os.walk(self._s): yield self.__class__(a), b, c
PosixPath = Path
