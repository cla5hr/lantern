"""Data as text, the way JavaScript writes it"""
from _json import loads as _loads, dumps as _dumps, JSONDecodeError
def dumps(obj, *, skipkeys=False, ensure_ascii=True, check_circular=True, allow_nan=True, cls=None, indent=None, separators=None, default=None, sort_keys=False, **kw):
    if cls is not None and cls is not JSONEncoder:
        return cls(skipkeys=skipkeys, ensure_ascii=ensure_ascii, allow_nan=allow_nan, indent=indent, separators=separators, default=default, sort_keys=sort_keys, **kw).encode(obj)
    if isinstance(indent, int): indent = " " * indent
    item, key = separators or ("," if indent is not None else ", ", ": ")
    return _dumps(obj, skipkeys, ensure_ascii, allow_nan, indent, item, key, default, sort_keys)
def dump(obj, fp, **kw): fp.write(dumps(obj, **kw))
def loads(s, *, cls=None, object_hook=None, parse_float=None, parse_int=None, parse_constant=None, object_pairs_hook=None, strict=True, **kw):
    if isinstance(s, (bytes, bytearray)): s = s.decode("utf-8-sig")
    elif not isinstance(s, str): raise TypeError(f"the JSON object must be str, bytes or bytearray, not {s.__class__.__name__}")
    if cls is not None: return cls(**kw).decode(s)
    return _loads(s, object_hook, object_pairs_hook, parse_float, parse_int, parse_constant, strict)
def load(fp, **kw): return loads(fp.read(), **kw)
class JSONEncoder:
    item_separator, key_separator = ", ", ": "
    def __init__(self, *, skipkeys=False, ensure_ascii=True, check_circular=True, allow_nan=True, sort_keys=False, indent=None, separators=None, default=None):
        self.skipkeys, self.ensure_ascii, self.allow_nan, self.sort_keys, self.indent, self.separators = skipkeys, ensure_ascii, allow_nan, sort_keys, indent, separators
        if default is not None: self.default = default
    def default(self, o): raise TypeError(f"Object of type {o.__class__.__name__} is not JSON serializable")
    def encode(self, o): return dumps(o, skipkeys=self.skipkeys, ensure_ascii=self.ensure_ascii, allow_nan=self.allow_nan, sort_keys=self.sort_keys, indent=self.indent, separators=self.separators, default=self.default)
    def iterencode(self, o): yield self.encode(o)
class JSONDecoder:
    def __init__(self, **kw): self.kw = kw
    def decode(self, s): return loads(s, **self.kw)
