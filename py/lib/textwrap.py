"""Breaking text into lines"""
import re as _re
_SPLIT = _re.compile(r"(\s+)")
def _words(text, hyphens):
    """words, spaces; words with hyphens in pieces"""
    out = []
    for w in _SPLIT.split(text):
        if not w: continue
        if w.isspace() or not hyphens:
            out.append(w)
            continue
        start = 0
        i = 1
        while i < len(w) - 1:
            if w[i] == "-" and w[i + 1] == "-":
                j = i
                while j < len(w) and w[j] == "-": j += 1
                if j < len(w) and w[i - 1] not in "-":
                    if i > start: out.append(w[start:i])
                    out.append(w[i:j])
                    start = i = j
                    continue
                i = j
                continue
            if w[i] == "-" and i >= 2 and w[i - 1].isalpha() and w[i - 2].isalpha() and w[i + 1].isalpha() and w[i + 2:i + 3].replace("-", "a").isalpha():
                out.append(w[start:i + 1])
                start = i + 1
            i += 1
        out.append(w[start:])
    return out
class TextWrapper:
    def __init__(self, width=70, initial_indent="", subsequent_indent="", expand_tabs=True, replace_whitespace=True, fix_sentence_endings=False, break_long_words=True, drop_whitespace=True, break_on_hyphens=True, tabsize=8, *, max_lines=None, placeholder=" [...]"):
        self.width, self.initial_indent, self.subsequent_indent = width, initial_indent, subsequent_indent
        self.expand_tabs, self.replace_whitespace, self.fix_sentence_endings = expand_tabs, replace_whitespace, fix_sentence_endings
        self.break_long_words, self.drop_whitespace, self.break_on_hyphens = break_long_words, drop_whitespace, break_on_hyphens
        self.tabsize, self.max_lines, self.placeholder = tabsize, max_lines, placeholder
    def wrap(self, text):
        if self.width <= 0: raise ValueError(f"invalid width {self.width!r} (must be > 0)")
        if self.expand_tabs: text = text.expandtabs(self.tabsize)
        if self.replace_whitespace: text = text.translate({9: " ", 10: " ", 11: " ", 12: " ", 13: " "})
        words = _words(text, self.break_on_hyphens)
        if self.fix_sentence_endings:
            for i in range(1, len(words) - 1):
                if words[i] == " " and words[i - 1][-1:] in ".!?\"'" and words[i - 1].rstrip("\"'")[-1:] in ".!?" and words[i - 1].rstrip("\"'.!?")[-1:].islower(): words[i] = "  "
        words.reverse()
        lines = []
        while words:
            indent = self.subsequent_indent if lines else self.initial_indent
            room = self.width - len(indent)
            if self.drop_whitespace and lines and words[-1].isspace(): words.pop()
            line = []
            n = 0
            while words and n + len(words[-1]) <= room:
                n += len(words[-1])
                line.append(words.pop())
            if words and len(words[-1]) > room:
                space = max(1, room - n) if room >= 1 else 1
                if self.break_long_words:
                    w = words[-1]
                    cut = space
                    if self.break_on_hyphens and len(w) > space:
                        h = w.rfind("-", 0, space)
                        if h > 0 and any(c != "-" for c in w[:h]): cut = h + 1
                    if room - n >= 1 or not line:
                        line.append(w[:cut])
                        words[-1] = w[cut:]
                        n += cut
                elif not line: line.append(words.pop())
                n = sum(map(len, line))
            if self.drop_whitespace and line and line[-1].isspace(): n -= len(line.pop())
            if line:
                if self.max_lines is None or len(lines) + 1 < self.max_lines or (not words or self.drop_whitespace and len(words) == 1 and words[0].isspace()) and n <= room:
                    lines.append(indent + "".join(line))
                else:
                    while line:
                        if not line[-1].isspace() and n + len(self.placeholder) <= room:
                            lines.append(indent + "".join(line) + self.placeholder)
                            break
                        n -= len(line.pop())
                    else:
                        if lines and len(lines[-1].rstrip()) + len(self.placeholder) <= self.width: lines[-1] = lines[-1].rstrip() + self.placeholder
                        else: lines.append(indent + self.placeholder.lstrip())
                    break
        return lines
    def fill(self, text): return "\n".join(self.wrap(text))
def wrap(text, width=70, **kw): return TextWrapper(width=width, **kw).wrap(text)
def fill(text, width=70, **kw): return TextWrapper(width=width, **kw).fill(text)
def shorten(text, width, **kw): return TextWrapper(width=width, max_lines=1, **kw).fill(" ".join(text.strip().split()))
def dedent(text):
    lines = [("" if not l.strip(" \t") else l) for l in text.split("\n")]
    margin = None
    for l in lines:
        if not l: continue
        lead = l[:len(l) - len(l.lstrip(" \t"))]
        if margin is None: margin = lead
        else:
            i = 0
            while i < min(len(margin), len(lead)) and margin[i] == lead[i]: i += 1
            margin = margin[:i]
    return "\n".join(l[len(margin):] if l else l for l in lines) if margin else "\n".join(lines)
def indent(text, prefix, predicate=None):
    predicate = predicate or str.strip
    return "".join(prefix + l if predicate(l) else l for l in text.splitlines(True))
