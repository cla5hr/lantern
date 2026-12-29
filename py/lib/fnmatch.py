"""Names and patterns with * and ?"""
import re as _re
def translate(p):
    r = ""
    i = 0
    while i < len(p):
        c = p[i]
        i += 1
        if c == "*": r += ".*"
        elif c == "?": r += "."
        elif c == "[":
            j = i
            if p[j:j + 1] == "!": j += 1
            if p[j:j + 1] == "]": j += 1
            while j < len(p) and p[j] != "]": j += 1
            if j >= len(p): r += "\\["
            else:
                s = p[i:j].replace("\\", "\\\\")
                r += "[" + ("^" + s[1:] if s[0] == "!" else s) + "]"
                i = j + 1
        else: r += _re.escape(c)
    return f"(?s:{r})\\Z"
def fnmatchcase(name, p): return _re.match(translate(p), name) is not None
fnmatch = fnmatchcase
def filter(names, p):
    r = _re.compile(translate(p))
    return [n for n in names if r.match(n)]
