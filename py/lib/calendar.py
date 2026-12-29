"""Calendars as text"""
import datetime as _dt
from time import _DAYS as day_name, _MONTHS
MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY = range(7)
month_name = [""] + _MONTHS
month_abbr = [n[:3] for n in month_name]
day_abbr = [n[:3] for n in day_name]
_first = 0
def setfirstweekday(n):
    global _first
    _first = n
def firstweekday(): return _first
def isleap(y): return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
def leapdays(a, b): return sum(isleap(y) for y in range(min(a, b), max(a, b))) * (1 if b > a else -1)
def weekday(y, m, d): return _dt.date(y, m, d).weekday()
def monthrange(y, m):
    if not 1 <= m <= 12: raise ValueError(f"bad month number {m}; must be 1-12")
    return weekday(y, m, 1), _dt._month_days(y, m)
def monthcalendar(y, m):
    w, n = monthrange(y, m)
    l = [0] * ((w - _first) % 7) + list(range(1, n + 1))
    l += [0] * (-len(l) % 7)
    return [l[i:i + 7] for i in range(0, len(l), 7)]
def weekheader(w): return " ".join((day_name[(i + _first) % 7] if w >= 9 else day_abbr[(i + _first) % 7][:w]).center(w) for i in range(7))
def month(y, m, w=0, l=0):
    w = max(2, w)
    out = [f"{month_name[m]} {y}".center(7 * (w + 1) - 1).rstrip(), weekheader(w).rstrip()]
    for week in monthcalendar(y, m): out.append(" ".join((f"{d:2d}" if d else "").center(w) for d in week).rstrip())
    return ("\n" * max(1, l)).join(out) + "\n" * max(1, l)
def prmonth(y, m, w=0, l=0): print(month(y, m, w, l), end="")
def calendar(y, w=2, l=1, c=6, m=3):
    w = max(2, w)
    wide = 7 * (w + 1) - 1
    out = [str(y).center(wide * m + c * (m - 1)).rstrip(), ""]
    for i in range(1, 13, m):
        row = range(i, min(i + m, 13))
        out += ["", (" " * c).join(month_name[k].center(wide) for k in row).rstrip(), (" " * c).join(weekheader(w) for k in row).rstrip()]
        weeks = [monthcalendar(y, k) for k in row]
        for j in range(max(map(len, weeks))):
            out.append((" " * c).join(" ".join((f"{d:2d}" if d else "").center(w) for d in (x[j] if j < len(x) else [0] * 7)) for x in weeks).rstrip())
    return "\n".join(out) + "\n"
def prcal(y, *a): print(calendar(y, *a), end="")
def timegm(t): return _dt._days(t[0], t[1], t[2]) * 86400 + t[3] * 3600 + t[4] * 60 + t[5]
class Calendar:
    def __init__(self, firstweekday=0): self.firstweekday = firstweekday
    def iterweekdays(self): return ((i + self.firstweekday) % 7 for i in range(7))
    def monthdayscalendar(self, y, m):
        global _first
        old, _first = _first, self.firstweekday
        try: return monthcalendar(y, m)
        finally: _first = old
    def itermonthdays(self, y, m): return (d for w in self.monthdayscalendar(y, m) for d in w)
class TextCalendar(Calendar):
    def formatmonth(self, y, m, w=0, l=0):
        global _first
        old, _first = _first, self.firstweekday
        try: return month(y, m, w, l)
        finally: _first = old
    def prmonth(self, y, m, w=0, l=0): print(self.formatmonth(y, m, w, l), end="")
