"""Tables as text with commas"""
class Error(Exception): pass
QUOTE_MINIMAL, QUOTE_ALL, QUOTE_NONNUMERIC, QUOTE_NONE = 0, 1, 2, 3
class Dialect:
    delimiter, quotechar, doublequote, skipinitialspace, lineterminator, quoting, escapechar = ",", '"', True, False, "\r\n", QUOTE_MINIMAL, None
class excel(Dialect): pass
class excel_tab(excel): delimiter = "\t"
class unix_dialect(Dialect): quoting, lineterminator = QUOTE_ALL, "\n"
_known = {"excel": excel, "excel-tab": excel_tab, "unix": unix_dialect}
def register_dialect(name, dialect=excel, **kw): _known[name] = _dialect(dialect, kw)
def list_dialects(): return list(_known)
def get_dialect(name):
    if name not in _known: raise Error("unknown dialect")
    return _known[name]
def _dialect(d, kw):
    if isinstance(d, str): d = get_dialect(d)
    o = Dialect()
    for n in "delimiter quotechar doublequote skipinitialspace lineterminator quoting escapechar".split(): setattr(o, n, kw.pop(n) if n in kw else getattr(d, n))
    kw.pop("strict", None)
    if kw: raise TypeError(f"{next(iter(kw))!r} is an invalid keyword argument for this function")
    if not isinstance(o.delimiter, str) or len(o.delimiter) != 1: raise TypeError('"delimiter" must be a 1-character string')
    return o
class reader:
    def __init__(self, lines, dialect="excel", **kw):
        self.lines, self.dialect, self.line_num = iter(lines), _dialect(dialect, kw), 0
    def __iter__(self): return self
    def __next__(self):
        d = self.dialect
        q, sep, esc = d.quotechar if d.quoting != QUOTE_NONE else None, d.delimiter, d.escapechar
        row = []
        line = next(self.lines)
        self.line_num += 1
        if q is None or q not in line:
            if not esc:
                line = line.rstrip("\r\n")
                if not line: return row
                row = line.split(sep)
                if d.skipinitialspace: row = [f.lstrip(" ") for f in row]
                return [float(f) for f in row] if d.quoting == QUOTE_NONNUMERIC else row
        out, was, inside, i = "", False, False, 0
        def end():
            row.append(float(out) if d.quoting == QUOTE_NONNUMERIC and not was else out)
        while True:
            if i >= len(line):
                if not inside: break
                line = next(self.lines, None)
                if line is None: break
                self.line_num += 1
                i = 0
                continue
            c = line[i]
            i += 1
            if inside:
                if c == q:
                    if d.doublequote and line[i:i + 1] == q:
                        out += q
                        i += 1
                    else: inside = False
                elif c == esc:
                    out += line[i:i + 1]
                    i += 1
                else: out += c
            elif c == sep:
                end()
                out, was = "", False
            elif c in "\r\n": break
            elif c == q and not out and not was: inside = was = True
            elif c == esc:
                out += line[i:i + 1]
                i += 1
            elif c == " " and not out and d.skipinitialspace: pass
            else: out += c
        if row or out or was: end()
        return row
class _Writer:
    def __init__(self, f, dialect="excel", **kw): self.f, self.dialect = f, _dialect(dialect, kw)
    def writerow(self, row):
        d = self.dialect
        try: row = list(row)
        except TypeError: raise Error(f"iterable expected, not {type(row).__name__}") from None
        out = []
        for v in row:
            s = "" if v is None else repr(v) if isinstance(v, float) else str(v)
            q = d.quoting == QUOTE_ALL or d.quoting == QUOTE_NONNUMERIC and not isinstance(v, (int, float)) or d.quoting != QUOTE_NONE and (any(c in s for c in (d.delimiter, d.quotechar, "\r", "\n")) or not s and len(row) == 1 or s[:1] == " " and False)
            if q: s = d.quotechar + s.replace(d.quotechar, d.quotechar * 2 if d.doublequote else (d.escapechar or "") + d.quotechar) + d.quotechar
            elif d.quoting == QUOTE_NONE and d.delimiter in s:
                if not d.escapechar: raise Error("need to escape, but no escapechar set")
                s = s.replace(d.delimiter, d.escapechar + d.delimiter)
            out.append(s)
        return self.f.write(d.delimiter.join(out) + d.lineterminator)
    def writerows(self, rows):
        for r in rows: self.writerow(r)
def writer(f, dialect="excel", **kw): return _Writer(f, dialect, **kw)
class DictReader:
    def __init__(self, f, fieldnames=None, restkey=None, restval=None, dialect="excel", **kw):
        self._names, self.restkey, self.restval, self.reader = fieldnames, restkey, restval, reader(f, dialect, **kw)
    @property
    def fieldnames(self):
        if self._names is None: self._names = next(self.reader, None)
        return self._names
    @fieldnames.setter
    def fieldnames(self, v): self._names = v
    @property
    def line_num(self): return self.reader.line_num
    def __iter__(self): return self
    def __next__(self):
        names = self.fieldnames
        row = next(self.reader)
        while row == []: row = next(self.reader)
        d = dict(zip(names, row))
        if len(row) > len(names): d[self.restkey] = row[len(names):]
        for n in names[len(row):]: d[n] = self.restval
        return d
class DictWriter:
    def __init__(self, f, fieldnames, restval="", extrasaction="raise", dialect="excel", **kw):
        self.fieldnames, self.restval, self.extrasaction, self.writer = fieldnames, restval, extrasaction, writer(f, dialect, **kw)
    def writeheader(self): return self.writerow(dict(zip(self.fieldnames, self.fieldnames)))
    def writerow(self, d):
        if self.extrasaction == "raise":
            wrong = [k for k in d if k not in self.fieldnames]
            if wrong: raise ValueError("dict contains fields not in fieldnames: " + ", ".join(map(repr, wrong)))
        return self.writer.writerow([d.get(k, self.restval) for k in self.fieldnames])
    def writerows(self, rows):
        for r in rows: self.writerow(r)
