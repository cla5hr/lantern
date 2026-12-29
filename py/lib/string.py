"""Kinds of characters"""
ascii_lowercase = "abcdefghijklmnopqrstuvwxyz"
ascii_uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
ascii_letters = ascii_lowercase + ascii_uppercase
digits = "0123456789"
hexdigits = digits + "abcdef" + "ABCDEF"
octdigits = "01234567"
punctuation = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"
whitespace = " \t\n\r\v\f"
printable = digits + ascii_letters + punctuation + whitespace
def capwords(s, sep=None):
    return (sep or " ").join(map(str.capitalize, s.split(sep)))
class Template:
    delimiter = "$"
    def __init__(self, template): self.template = template
    def _parts(self):
        t = self.template
        i = 0
        while i < len(t):
            j = t.find(self.delimiter, i)
            if j < 0:
                yield t[i:], None
                return
            if j > i: yield t[i:j], None
            k = j + 1
            if t[k:k + 1] == self.delimiter:
                yield self.delimiter, None
                i = k + 1
                continue
            brace = t[k:k + 1] == "{"
            k += brace
            e = k
            while e < len(t) and (t[e] == "_" or t[e].isascii() and (t[e].isalpha() or e > k and t[e].isdigit())): e += 1
            if e == k or brace and t[e:e + 1] != "}":
                yield self.delimiter, j
                i = j + 1
                continue
            yield t[j:e + brace], t[k:e]
            i = e + brace
    def substitute(self, mapping={}, /, **kw):
        m = {**mapping, **kw}
        out = []
        for text, name in self._parts():
            if isinstance(name, int):
                line = self.template.count("\n", 0, name) + 1
                col = name - self.template.rfind("\n", 0, name)
                raise ValueError(f"Invalid placeholder in string: line {line}, col {col}")
            out.append(text if name is None else str(m[name]))
        return "".join(out)
    def safe_substitute(self, mapping={}, /, **kw):
        m = {**mapping, **kw}
        return "".join(text if name is None or isinstance(name, int) or name not in m else str(m[name]) for text, name in self._parts())
    def get_identifiers(self): return list(dict.fromkeys(n for t, n in self._parts() if isinstance(n, str)))
class Formatter:
    def format(self, s, /, *a, **k): return s.format(*a, **k)
    def vformat(self, s, a, k): return s.format(*a, **k)
