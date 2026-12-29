"""Time"""
from _time import *
from _time import zone as _zone
import _time
from collections import namedtuple as _nt
_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
timezone = altzone = -_zone()
daylight = 0
tzname = ("UTC", "UTC")
class struct_time(_nt("struct_time", "tm_year tm_mon tm_mday tm_hour tm_min tm_sec tm_wday tm_yday tm_isdst")):
    def __new__(cls, t): return tuple.__new__(cls, tuple(t)[:9])
    def __repr__(self): return "time.struct_time(" + ", ".join(f"{n}={v}" for n, v in zip(self._fields, self)) + ")"
struct_time.__qualname__ = "struct_time"
def _days(y, m, d):
    """days since the first of January 1970"""
    y -= m <= 2
    e = y // 400
    q = y - e * 400
    n = (153 * (m + (-3 if m > 2 else 9)) + 2) // 5 + d - 1
    return e * 146097 + q * 365 + q // 4 - q // 100 + n - 719468
def _date(z):
    z += 719468
    e = z // 146097
    d = z - e * 146097
    q = (d - d // 1460 + d // 36524 - d // 146096) // 365
    n = d - (365 * q + q // 4 - q // 100)
    k = (5 * n + 2) // 153
    m = k + (3 if k < 10 else -9)
    return q + e * 400 + (m <= 2), m, n - (153 * k + 2) // 5 + 1
def gmtime(secs=None):
    s = int((time() if secs is None else secs) // 1)
    z, r = divmod(s, 86400)
    y, m, d = _date(z)
    return struct_time((y, m, d, r // 3600, r // 60 % 60, r % 60, (z + 3) % 7, z - _days(y, 1, 1) + 1, 0))
def localtime(secs=None):
    return gmtime((time() if secs is None else secs) + _zone())
def mktime(t):
    return float(_days(t[0], t[1], t[2]) * 86400 + t[3] * 3600 + t[4] * 60 + t[5] - _zone())
def strftime(format, t=None):
    t = localtime() if t is None else t
    y, mo, d, h, mi, s, w, yd = tuple(t)[:8]
    def zone():
        z = _zone() // 60
        return f"{'-' if z < 0 else '+'}{abs(z) // 60:02d}{abs(z) % 60:02d}"
    def week(first):
        return (yd + 6 - (w - first) % 7) // 7
    out = []
    i = 0
    n = len(format)
    while i < n:
        c = format[i]
        i += 1
        if c != "%" or i >= n:
            out.append(c)
            continue
        c = format[i]
        i += 1
        if c in "-#" and i < n:
            out.append(strftime("%" + format[i], t).lstrip("0") or "0")
            i += 1
            continue
        if c == "Y": out.append(str(y))
        elif c == "m": out.append(f"{mo:02d}")
        elif c == "d": out.append(f"{d:02d}")
        elif c == "e": out.append(f"{d:2d}")
        elif c == "H": out.append(f"{h:02d}")
        elif c == "I": out.append(f"{(h + 11) % 12 + 1:02d}")
        elif c == "M": out.append(f"{mi:02d}")
        elif c == "S": out.append(f"{s:02d}")
        elif c == "y": out.append(f"{y % 100:02d}")
        elif c == "B": out.append(_MONTHS[mo - 1])
        elif c in "bh": out.append(_MONTHS[mo - 1][:3])
        elif c == "A": out.append(_DAYS[w])
        elif c == "a": out.append(_DAYS[w][:3])
        elif c == "p": out.append("AM" if h < 12 else "PM")
        elif c == "j": out.append(f"{yd:03d}")
        elif c == "w": out.append(str((w + 1) % 7))
        elif c == "u": out.append(str(w + 1))
        elif c == "U": out.append(f"{week(6):02d}")
        elif c == "W": out.append(f"{week(0):02d}")
        elif c == "c": out.append(strftime("%a %b %e %H:%M:%S %Y", t))
        elif c in "xD": out.append(strftime("%m/%d/%y", t))
        elif c in "XT": out.append(strftime("%H:%M:%S", t))
        elif c == "R": out.append(strftime("%H:%M", t))
        elif c == "r": out.append(strftime("%I:%M:%S %p", t))
        elif c == "F": out.append(strftime("%Y-%m-%d", t))
        elif c == "f": out.append(f"{getattr(t, 'microsecond', 0):06d}")
        elif c == "z": out.append(zone())
        elif c == "Z": out.append("UTC")
        elif c == "n": out.append("\n")
        elif c == "t": out.append("\t")
        elif c == "%": out.append("%")
        else: out.append("%" + c)
    return "".join(out)
def _parse(text, format):
    """-> a dictionary: letter -> number"""
    got = {}
    i = 0
    n = len(text)
    k = 0
    def bad():
        raise ValueError(f"time data {text!r} does not match format {format!r}")
    def number(most):
        nonlocal i
        j = i
        while j < n and j - i < most and text[j].isdigit():
            j += 1
        if j == i:
            bad()
        v = int(text[i:j])
        i = j
        return v
    def word(names):
        nonlocal i
        best = -1
        for x, w in enumerate(names):
            if text[i:i + len(w)].lower() == w.lower() and (best < 0 or len(w) > len(names[best])):
                best = x
        if best < 0:
            bad()
        i += len(names[best])
        return best
    while k < len(format):
        c = format[k]
        k += 1
        if c.isspace():
            while i < n and text[i].isspace(): i += 1
            continue
        if c != "%":
            if i >= n or text[i] != c: bad()
            i += 1
            continue
        c = format[k:k + 1]
        k += 1
        if c in ("-", "#"):
            c = format[k:k + 1]
            k += 1
        if c == "Y": got["Y"] = number(4)
        elif c == "y":
            y = number(2)
            got["Y"] = y + (1900 if y > 68 else 2000)
        elif c in "mdHMSj": got[c] = number(3 if c == "j" else 2)
        elif c == "I": got["I"] = number(2)
        elif c == "p": got["p"] = word(["AM", "PM"])
        elif c == "f":
            j = i
            v = number(6)
            got["f"] = v * 10 ** (6 - (i - j))
        elif c in "bB": got["m"] = word(_MONTHS if c == "B" else [x[:3] for x in _MONTHS]) + 1
        elif c in "aA": got["a"] = word(_DAYS if c == "A" else [x[:3] for x in _DAYS])
        elif c in "TX": format = format[:k] + "%H:%M:%S" + format[k:]
        elif c in "xD": format = format[:k] + "%m/%d/%y" + format[k:]
        elif c == "F": format = format[:k] + "%Y-%m-%d" + format[k:]
        elif c == "R": format = format[:k] + "%H:%M" + format[k:]
        elif c == "z":
            sign = text[i:i + 1]
            if sign == "Z":
                i += 1
                got["z"] = 0
            else:
                if sign not in ("+", "-"): bad()
                i += 1
                h = number(2)
                if text[i:i + 1] == ":": i += 1
                got["z"] = (h * 60 + number(2)) * (-1 if sign == "-" else 1)
        elif c == "%":
            if text[i:i + 1] != "%": bad()
            i += 1
        else:
            raise ValueError(f"{c!r} is a bad directive in format {format!r}")
    if i < n:
        raise ValueError(f"unconverted data remains: {text[i:]}")
    if "I" in got:
        got["H"] = got["I"] % 12 + 12 * got.get("p", 0)
    return got
def strptime(text, format="%a %b %d %H:%M:%S %Y"):
    g = _parse(text, format)
    y, m, d = g.get("Y", 1900), g.get("m", 1), g.get("d", 1)
    z = _days(y, m, d)
    return struct_time((y, m, d, g.get("H", 0), g.get("M", 0), g.get("S", 0), (z + 3) % 7, z - _days(y, 1, 1) + 1, -1))
def asctime(t=None):
    return strftime("%a %b %e %H:%M:%S %Y", t)
def ctime(secs=None):
    return asctime(localtime(secs))
