"""Printing data over several lines"""
def _simple(o, sort):
    if type(o) is dict:
        items = sorted(o.items(), key=_key) if sort else o.items()
        return "{" + ", ".join(f"{_simple(k, sort)}: {_simple(v, sort)}" for k, v in items) + "}"
    if type(o) is list: return "[" + ", ".join(_simple(v, sort) for v in o) + "]"
    if type(o) is tuple: return "(" + ", ".join(_simple(v, sort) for v in o) + (",)" if len(o) == 1 else ")")
    if type(o) in (set, frozenset) and o:
        s = "{" + ", ".join(_simple(v, sort) for v in _sorted(o)) + "}"
        return s if type(o) is set else f"frozenset({s})"
    return repr(o)
def _key(p):
    return _Any(p[0])
class _Any:
    def __init__(self, v): self.v = v
    def __lt__(self, o):
        try: return self.v < o.v
        except TypeError: return (str(type(self.v)), id(self.v)) < (str(type(o.v)), id(o.v))
def _sorted(o): return sorted(o, key=_Any)
class PrettyPrinter:
    def __init__(self, indent=1, width=80, depth=None, stream=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
        self.indent, self.width, self.depth, self.stream, self.compact, self.sort = indent, width, depth, stream, compact, sort_dicts
    def pformat(self, o):
        out = []
        self._put(o, out, 0, 0)
        return "".join(out)
    def pprint(self, o): print(self.pformat(o), file=self.stream)
    def _put(self, o, out, col, after):
        s = _simple(o, self.sort)
        if len(s) <= self.width - col - after or type(o) not in (dict, list, tuple, set, frozenset, str) or not o:
            out.append(s)
            return
        t = type(o)
        if t is str: return self._text(o, out, col, after)
        pad = " " * (self.indent - 1)
        inner = col + self.indent
        gap = ",\n" + " " * inner
        if t is dict:
            out.append("{" + pad)
            items = sorted(o.items(), key=_key) if self.sort else list(o.items())
            for i, (k, v) in enumerate(items):
                if i: out.append(gap)
                r = _simple(k, self.sort)
                out.append(r + ": ")
                self._put(v, out, inner + len(r) + 2, after + 1 if i == len(items) - 1 else 1)
            out.append("}")
            return
        if t in (set, frozenset):
            l = _sorted(o)
            a, b = ("{", "}") if t is set else ("frozenset({", "})")
            if t is frozenset:
                inner += 10
                gap = ",\n" + " " * inner
        else:
            l = list(o)
            a, b = ("[", "]") if t is list else ("(", ",)" if len(l) == 1 else ")")
        out.append(a + pad)
        if self.compact and t in (list, tuple):
            left = self.width - inner
            used = 0
            for i, v in enumerate(l):
                r = _simple(v, self.sort)
                more = (after + len(b)) if i == len(l) - 1 else 1
                if used and used + 2 + len(r) + more > left:
                    out.append(gap)
                    used = 0
                elif used:
                    out.append(", ")
                    used += 2
                self._put(v, out, inner + used, more)
                used += len(r)
        else:
            for i, v in enumerate(l):
                if i: out.append(gap)
                self._put(v, out, inner, after + len(b) if i == len(l) - 1 else 1)
        out.append(b)
    def _text(self, s, out, col, after):
        import re
        parts = []
        lines = s.splitlines(True)
        top = col == 0
        if top:
            col += 1
            after += 1
        room = self.width - col
        for i, line in enumerate(lines):
            if len(repr(line)) <= (room - after if i == len(lines) - 1 else room):
                parts.append(repr(line))
                continue
            cur = ""
            words = re.findall(r"\S*\s*", line)
            if not words[-1]: words.pop()
            for j, w in enumerate(words):
                r = room - after if i == len(lines) - 1 and j == len(words) - 1 else room
                if len(repr(cur + w)) > r:
                    if cur: parts.append(repr(cur))
                    cur = w
                else: cur += w
            if cur: parts.append(repr(cur))
        if len(parts) == 1: out.append(parts[0])
        else: out.append(("(" if top else "") + ("\n" + " " * col).join(parts) + (")" if top else ""))
def pformat(o, indent=1, width=80, depth=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
    return PrettyPrinter(indent, width, depth, compact=compact, sort_dicts=sort_dicts).pformat(o)
def pprint(o, stream=None, indent=1, width=80, depth=None, *, compact=False, sort_dicts=True, underscore_numbers=False):
    PrettyPrinter(indent, width, depth, stream, compact=compact, sort_dicts=sort_dicts).pprint(o)
def pp(o, *a, sort_dicts=False, **k): pprint(o, *a, sort_dicts=sort_dicts, **k)
def saferepr(o): return _simple(o, True)
