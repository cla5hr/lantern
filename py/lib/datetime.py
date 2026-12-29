"""Dates and times"""
import time as _time
from time import _days, _date, _DAYS, _MONTHS
MINYEAR, MAXYEAR = 1, 9999
def _leap(y): return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
def _month_days(y, m): return 29 if m == 2 and _leap(y) else (31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)[m - 1]
def _whole(*a):
    for v in a:
        if not isinstance(v, int): raise TypeError(f"'{type(v).__name__}' object cannot be interpreted as an integer")
def _check_date(y, m, d):
    _whole(y, m, d)
    if not 1 <= y <= 9999: raise ValueError(f"year {y} is out of range")
    if not 1 <= m <= 12: raise ValueError("month must be in 1..12")
    if not 1 <= d <= _month_days(y, m): raise ValueError("day is out of range for month")
def _check_time(h, m, s, us):
    _whole(h, m, s, us)
    if not 0 <= h <= 23: raise ValueError("hour must be in 0..23")
    if not 0 <= m <= 59: raise ValueError("minute must be in 0..59")
    if not 0 <= s <= 59: raise ValueError("second must be in 0..59")
    if not 0 <= us <= 999999: raise ValueError("microsecond must be in 0..999999")
_ONE = 719163    # the number of the first of January 1970
class timedelta:
    __slots__ = ("days", "seconds", "microseconds")
    def __new__(cls, days=0, seconds=0, microseconds=0, milliseconds=0, minutes=0, hours=0, weeks=0):
        # whole numbers stay exact; what floats leave over goes on to the next smaller unit
        d = days + weeks * 7
        s = seconds + minutes * 60 + hours * 3600
        us = microseconds + milliseconds * 1000
        if isinstance(d, float):
            whole = int(d // 1)
            s += (d - whole) * 86400
            d = whole
        if isinstance(s, float):
            whole = int(s // 1)
            us += (s - whole) * 1000000
            s = whole
        us = round(us) if isinstance(us, float) else us
        return _delta((d * 86400 + s) * 1000000 + us, cls)
    def _us(self): return (self.days * 86400 + self.seconds) * 1000000 + self.microseconds
    def total_seconds(self): return self._us() / 1000000
    def __repr__(self):
        a = [f"{n}={v}" for n, v in (("days", self.days), ("seconds", self.seconds), ("microseconds", self.microseconds)) if v]
        return f"datetime.timedelta({', '.join(a) or '0'})"
    def __str__(self):
        s = f"{self.seconds // 3600}:{self.seconds // 60 % 60:02d}:{self.seconds % 60:02d}"
        if self.days: s = f"{self.days} day{'' if abs(self.days) == 1 else 's'}, " + s
        return s + (f".{self.microseconds:06d}" if self.microseconds else "")
    def __add__(self, o): return _delta(self._us() + o._us()) if isinstance(o, timedelta) else NotImplemented
    __radd__ = __add__
    def __sub__(self, o): return _delta(self._us() - o._us()) if isinstance(o, timedelta) else NotImplemented
    def __neg__(self): return _delta(-self._us())
    def __pos__(self): return self
    def __abs__(self): return -self if self.days < 0 else self
    def __mul__(self, o):
        if isinstance(o, int): return _delta(self._us() * o)
        if isinstance(o, float):
            a, b = o.as_integer_ratio()
            return _delta(_near(self._us() * a, b))
        return NotImplemented
    __rmul__ = __mul__
    def __truediv__(self, o):
        if isinstance(o, timedelta): return self._us() / o._us()
        if isinstance(o, int): return _delta(_near(self._us(), o))
        if isinstance(o, float):
            a, b = o.as_integer_ratio()
            return _delta(_near(self._us() * b, a))
        return NotImplemented
    def __floordiv__(self, o):
        if isinstance(o, timedelta): return self._us() // o._us()
        return _delta(self._us() // o) if isinstance(o, int) else NotImplemented
    def __mod__(self, o): return _delta(self._us() % o._us()) if isinstance(o, timedelta) else NotImplemented
    def __divmod__(self, o): return self // o, self % o
    def __bool__(self): return self._us() != 0
    def __eq__(self, o): return self._us() == o._us() if isinstance(o, timedelta) else NotImplemented
    def __lt__(self, o): return self._us() < o._us() if isinstance(o, timedelta) else NotImplemented
    def __le__(self, o): return self._us() <= o._us() if isinstance(o, timedelta) else NotImplemented
    def __gt__(self, o): return self._us() > o._us() if isinstance(o, timedelta) else NotImplemented
    def __ge__(self, o): return self._us() >= o._us() if isinstance(o, timedelta) else NotImplemented
    def __hash__(self): return hash(self._us())
def _near(a, b):
    if b < 0: a, b = -a, -b
    q, r = divmod(a, b)
    return q + (r * 2 > b or r * 2 == b and q % 2)
def _delta(us, cls=timedelta):
    s, us = divmod(us, 1000000)
    d, s = divmod(s, 86400)
    if abs(d) > 999999999: raise OverflowError(f"days={d}; must have magnitude <= 999999999")
    o = object.__new__(cls)
    o.days, o.seconds, o.microseconds = d, s, us
    return o
timedelta.min, timedelta.max, timedelta.resolution = timedelta(-999999999), timedelta(days=999999999, hours=23, minutes=59, seconds=59, microseconds=999999), timedelta(microseconds=1)
class tzinfo:
    def utcoffset(self, dt): raise NotImplementedError("a tzinfo subclass must implement utcoffset()")
    def dst(self, dt): return None
    def tzname(self, dt): raise NotImplementedError("a tzinfo subclass must implement tzname()")
    def fromutc(self, dt): return dt + self.utcoffset(dt)
def _zone_text(d, sep=":"):
    if d is None: return ""
    s = "+"
    if d.days < 0: s, d = "-", -d
    n = d.seconds
    t = f"{s}{n // 3600:02d}{sep}{n // 60 % 60:02d}"
    return t + (f"{sep}{n % 60:02d}" if n % 60 else "")
class timezone(tzinfo):
    def __init__(self, offset, name=None):
        if not isinstance(offset, timedelta): raise TypeError("offset must be a timedelta")
        if not timedelta(-1) < offset < timedelta(1): raise ValueError(f"offset must be a timedelta strictly between -timedelta(hours=24) and timedelta(hours=24), not {offset!r}.")
        self._o, self._n = offset, name
    def utcoffset(self, dt): return self._o
    def tzname(self, dt): return self._n if self._n is not None else "UTC" + (_zone_text(self._o) if self._o else "")
    def __eq__(self, o): return self._o == o._o if isinstance(o, timezone) else NotImplemented
    def __hash__(self): return hash(self._o)
    def __repr__(self): return "datetime.timezone.utc" if self is timezone.utc else f"datetime.timezone({self._o!r}" + (f", {self._n!r})" if self._n is not None else ")")
    def __str__(self): return self.tzname(None)
timezone.utc = UTC = timezone(timedelta(0))
def _spec(self, spec): return self.strftime(spec) if spec else str(self)
class _Fields:
    """what time.strftime wants, with the microseconds and the zone"""
    def __init__(self, t, us, z, n): self.t, self.microsecond, self.z, self.n = t, us, z, n
    def __iter__(self): return iter(self.t)
def _strftime(format, t, us, off, name):
    out = []
    i = 0
    while i < len(format):
        c = format[i]
        if c == "%" and i + 1 < len(format):
            d = format[i + 1]
            if d == "f": out.append(f"{us:06d}")
            elif d == "z": out.append(_zone_text(off, ""))
            elif d == ":" and format[i + 2:i + 3] == "z":
                out.append(_zone_text(off))
                i += 1
            elif d == "Z": out.append((name or "").replace("%", "%%"))
            else: out.append("%" + d)
            i += 2
        else:
            out.append(c)
            i += 1
    return _time.strftime("".join(out), t)
class IsoCalendarDate(__import__("collections").namedtuple("IsoCalendarDate", "year week weekday")):
    def __repr__(self): return f"datetime.IsoCalendarDate(year={self[0]}, week={self[1]}, weekday={self[2]})"
class date:
    def __new__(cls, year, month=None, day=None):
        if day is None: raise TypeError("function missing required argument 'month' (pos 2)" if month is None else "function missing required argument 'day' (pos 3)")
        _check_date(year, month, day)
        o = object.__new__(cls)
        o._y, o._m, o._d = year, month, day
        return o
    year = property(lambda s: s._y)
    month = property(lambda s: s._m)
    day = property(lambda s: s._d)
    @classmethod
    def today(cls): return cls.fromtimestamp(_time.time())
    @classmethod
    def fromtimestamp(cls, t): return cls(*_time.localtime(t)[:3])
    @classmethod
    def fromordinal(cls, n):
        if n < 1: raise ValueError("ordinal must be >= 1")
        return cls(*_date(n - _ONE))
    @classmethod
    def fromisoformat(cls, s):
        if not isinstance(s, str): raise TypeError("fromisoformat: argument must be str")
        try:
            if len(s) == 8 and s.isdigit(): return cls(int(s[:4]), int(s[4:6]), int(s[6:]))
            if len(s) != 10 or s[4] != "-" or s[7] != "-": raise ValueError
            y, m, d = int(s[:4]), int(s[5:7]), int(s[8:])
        except ValueError: raise ValueError(f"Invalid isoformat string: {s!r}") from None
        return cls(y, m, d)
    @classmethod
    def fromisocalendar(cls, year, week, day):
        if not 1 <= week <= 53: raise ValueError(f"Invalid week: {week}")
        if not 1 <= day <= 7: raise ValueError(f"Invalid weekday: {day} (range is [1, 7])")
        first = date(year, 1, 4)
        return cls.fromordinal(first.toordinal() - first.weekday() + (week - 1) * 7 + day - 1)
    def toordinal(self): return _days(self._y, self._m, self._d) + _ONE
    def weekday(self): return (self.toordinal() + 6) % 7
    def isoweekday(self): return self.toordinal() % 7 or 7
    def isocalendar(self):
        n = self.toordinal()
        thursday = _date(n - self.weekday() + 3 - _ONE)
        return IsoCalendarDate(thursday[0], (n - self.weekday() + 3 - _days(thursday[0], 1, 1) - _ONE) // 7 + 1, self.weekday() + 1)
    def isoformat(self): return f"{self._y:04d}-{self._m:02d}-{self._d:02d}"
    __str__ = isoformat
    def __repr__(self): return f"datetime.date({self._y}, {self._m}, {self._d})"
    def ctime(self): return self.strftime("%a %b %e 00:00:00 %Y")
    def timetuple(self): return _time.struct_time((self._y, self._m, self._d, 0, 0, 0, self.weekday(), self.toordinal() - date(self._y, 1, 1).toordinal() + 1, -1))
    def strftime(self, format): return _strftime(format, self.timetuple(), 0, None, None)
    __format__ = _spec
    def replace(self, year=None, month=None, day=None): return type(self)(self._y if year is None else year, self._m if month is None else month, self._d if day is None else day)
    def __add__(self, o):
        if not isinstance(o, timedelta): return NotImplemented
        n = self.toordinal() + o.days
        if not 1 <= n <= 3652059: raise OverflowError("date value out of range")
        return type(self).fromordinal(n)
    __radd__ = __add__
    def __sub__(self, o):
        if isinstance(o, timedelta): return self + timedelta(-o.days)
        if isinstance(o, date) and not isinstance(o, datetime): return timedelta(self.toordinal() - o.toordinal())
        return NotImplemented
    def _key(self): return self._y, self._m, self._d
    def _cmp(self, o): return isinstance(o, date) and not isinstance(o, datetime)
    def __eq__(self, o): return self._key() == o._key() if self._cmp(o) else NotImplemented
    def __lt__(self, o): return self._key() < o._key() if self._cmp(o) else NotImplemented
    def __le__(self, o): return self._key() <= o._key() if self._cmp(o) else NotImplemented
    def __gt__(self, o): return self._key() > o._key() if self._cmp(o) else NotImplemented
    def __ge__(self, o): return self._key() >= o._key() if self._cmp(o) else NotImplemented
    def __hash__(self): return hash(self._key())
class time:
    def __new__(cls, hour=0, minute=0, second=0, microsecond=0, tzinfo=None, *, fold=0):
        _check_time(hour, minute, second, microsecond)
        o = object.__new__(cls)
        o.hour, o.minute, o.second, o.microsecond, o.tzinfo, o.fold = hour, minute, second, microsecond, tzinfo, fold
        return o
    def isoformat(self, timespec="auto"): return _clock(self.hour, self.minute, self.second, self.microsecond, timespec) + _zone_text(self.utcoffset())
    __str__ = isoformat
    @classmethod
    def fromisoformat(cls, s):
        try: return cls(*_read_clock(s.removeprefix("T")))
        except (ValueError, IndexError): raise ValueError(f"Invalid isoformat string: {s!r}") from None
    def utcoffset(self): return None if self.tzinfo is None else self.tzinfo.utcoffset(None)
    def tzname(self): return None if self.tzinfo is None else self.tzinfo.tzname(None)
    def dst(self): return None
    def __repr__(self): return f"datetime.time({self.hour}, {self.minute}" + (f", {self.second}" if self.second or self.microsecond else "") + (f", {self.microsecond}" if self.microsecond else "") + (f", tzinfo={self.tzinfo!r}" if self.tzinfo else "") + ")"
    def strftime(self, format): return _strftime(format, (1900, 1, 1, self.hour, self.minute, self.second, 0, 1, -1), self.microsecond, self.utcoffset(), self.tzname())
    __format__ = _spec
    def replace(self, hour=None, minute=None, second=None, microsecond=None, tzinfo=True): return type(self)(self.hour if hour is None else hour, self.minute if minute is None else minute, self.second if second is None else second, self.microsecond if microsecond is None else microsecond, self.tzinfo if tzinfo is True else tzinfo)
    def _key(self): return self.hour, self.minute, self.second, self.microsecond
    def __eq__(self, o): return self._key() == o._key() if isinstance(o, time) else NotImplemented
    def __lt__(self, o): return self._key() < o._key() if isinstance(o, time) else NotImplemented
    def __le__(self, o): return self._key() <= o._key() if isinstance(o, time) else NotImplemented
    def __gt__(self, o): return self._key() > o._key() if isinstance(o, time) else NotImplemented
    def __ge__(self, o): return self._key() >= o._key() if isinstance(o, time) else NotImplemented
    def __hash__(self): return hash(self._key())
def _clock(h, m, s, us, spec):
    if spec == "auto": spec = "microseconds" if us else "seconds"
    if spec == "hours": return f"{h:02d}"
    if spec == "minutes": return f"{h:02d}:{m:02d}"
    if spec == "seconds": return f"{h:02d}:{m:02d}:{s:02d}"
    if spec == "milliseconds": return f"{h:02d}:{m:02d}:{s:02d}.{us // 1000:03d}"
    if spec == "microseconds": return f"{h:02d}:{m:02d}:{s:02d}.{us:06d}"
    raise ValueError("Unknown timespec value")
def _read_clock(s):
    tz = None
    for i, c in enumerate(s):
        if c in "+-Z":
            z = s[i + 1:].replace(":", "")
            if c == "Z": tz = timezone.utc
            else:
                d = timedelta(hours=int(z[:2]), minutes=int(z[2:4] or 0), seconds=int(z[4:6] or 0))
                tz = timezone(-d if c == "-" else d) if d else timezone.utc
            s = s[:i]
            break
    s, dot, f = s.replace(",", ".").partition(".")
    if ":" in s:
        p = s.split(":")
        if any(len(x) != 2 for x in p): raise ValueError
    else: p = [s[i:i + 2] for i in range(0, len(s), 2)]
    p = [int(x) for x in p]
    if not 1 <= len(p) <= 3: raise ValueError
    if dot and not f.isdigit(): raise ValueError
    return p + [0] * (3 - len(p)) + [int((f + "000000")[:6]) if dot else 0, tz]
class datetime(date):
    def __new__(cls, year, month=None, day=None, hour=0, minute=0, second=0, microsecond=0, tzinfo=None, *, fold=0):
        if day is None: raise TypeError("function missing required argument 'month' (pos 2)" if month is None else "function missing required argument 'day' (pos 3)")
        _check_date(year, month, day)
        _check_time(hour, minute, second, microsecond)
        o = object.__new__(cls)
        o._y, o._m, o._d, o.hour, o.minute, o.second, o.microsecond, o.tzinfo, o.fold = year, month, day, hour, minute, second, microsecond, tzinfo, fold
        return o
    @classmethod
    def now(cls, tz=None): return cls.fromtimestamp(_time.time(), tz)
    today = classmethod(lambda cls: cls.now())
    @classmethod
    def utcnow(cls): return cls.utcfromtimestamp(_time.time())
    @classmethod
    def fromtimestamp(cls, t, tz=None):
        us = _near(*[x * y for x, y in zip(float(t).as_integer_ratio(), (1000000, 1))])
        s, us = divmod(us, 1000000)
        if tz is None: return cls(*_time.localtime(s)[:6], us)
        return (cls(*_time.gmtime(s)[:6], us, tz) + tz.utcoffset(None))
    @classmethod
    def utcfromtimestamp(cls, t):
        s, us = divmod(round(t * 1000000), 1000000)
        return cls(*_time.gmtime(s)[:6], us)
    @classmethod
    def fromordinal(cls, n): return cls(*_date(n - _ONE))
    @classmethod
    def combine(cls, d, t, tzinfo=True): return cls(d.year, d.month, d.day, t.hour, t.minute, t.second, t.microsecond, t.tzinfo if tzinfo is True else tzinfo)
    @classmethod
    def fromisoformat(cls, s):
        if not isinstance(s, str): raise TypeError("fromisoformat: argument must be str")
        try:
            k = 8 if s[:8].isdigit() else 10
            d = date.fromisoformat(s[:k])
            return cls(d.year, d.month, d.day, *(_read_clock(s[k + 1:]) if len(s) > k else ()))
        except (ValueError, IndexError) as e:
            if str(e) and "isoformat" not in str(e) and "literal" not in str(e): raise
            raise ValueError(f"Invalid isoformat string: {s!r}") from None
    @classmethod
    def strptime(cls, s, format):
        g = _time._parse(s, format)
        z = g.get("z")
        y, m, d = g.get("Y", 1900), g.get("m", 1), g.get("d", 1)
        if "j" in g and "m" not in g: y, m, d = _date(_days(y, 1, 1) + g["j"] - 1)
        return cls(y, m, d, g.get("H", 0), g.get("M", 0), g.get("S", 0), g.get("f", 0), None if z is None else timezone(timedelta(minutes=z)) if z else timezone.utc)
    def date(self): return date(self._y, self._m, self._d)
    def time(self): return time(self.hour, self.minute, self.second, self.microsecond)
    def timetz(self): return time(self.hour, self.minute, self.second, self.microsecond, self.tzinfo)
    def utcoffset(self): return None if self.tzinfo is None else self.tzinfo.utcoffset(self)
    def tzname(self): return None if self.tzinfo is None else self.tzinfo.tzname(self)
    def dst(self): return None if self.tzinfo is None else self.tzinfo.dst(self)
    def _us(self): return ((_days(self._y, self._m, self._d) * 86400 + self.hour * 3600 + self.minute * 60 + self.second) * 1000000) + self.microsecond
    def _utc(self): return self._us() - (self.utcoffset() or timedelta(0))._us()
    def timestamp(self):
        if self.tzinfo is None: return _time.mktime(self.timetuple()) + self.microsecond / 1000000
        return self._utc() / 1000000
    def timetuple(self): return _time.struct_time((self._y, self._m, self._d, self.hour, self.minute, self.second, self.weekday(), self.toordinal() - _days(self._y, 1, 1) - _ONE + 1, -1))
    def utctimetuple(self): return _time.gmtime(self._utc() // 1000000)
    def astimezone(self, tz=None):
        if tz is None: tz = timezone(timedelta(seconds=_time._zone()))
        off = self.utcoffset()
        if off is None: off = timedelta(seconds=_time._zone())
        return (self.replace(tzinfo=tz) - off + tz.utcoffset(self))
    def isoformat(self, sep="T", timespec="auto"): return date.isoformat(self) + sep + _clock(self.hour, self.minute, self.second, self.microsecond, timespec) + _zone_text(self.utcoffset())
    def __str__(self): return self.isoformat(" ")
    def ctime(self): return self.strftime("%a %b %e %H:%M:%S %Y")
    def __repr__(self):
        a = [self._y, self._m, self._d, self.hour, self.minute]
        if self.second or self.microsecond: a.append(self.second)
        if self.microsecond: a.append(self.microsecond)
        return f"datetime.datetime({', '.join(map(str, a))}" + (f", tzinfo={self.tzinfo!r})" if self.tzinfo else ")")
    def strftime(self, format): return _strftime(format, self.timetuple(), self.microsecond, self.utcoffset(), self.tzname())
    __format__ = _spec
    def replace(self, year=None, month=None, day=None, hour=None, minute=None, second=None, microsecond=None, tzinfo=True, *, fold=0):
        def pick(a, b): return b if a is None else a
        return type(self)(pick(year, self._y), pick(month, self._m), pick(day, self._d), pick(hour, self.hour), pick(minute, self.minute), pick(second, self.second), pick(microsecond, self.microsecond), self.tzinfo if tzinfo is True else tzinfo)
    def __add__(self, o):
        if not isinstance(o, timedelta): return NotImplemented
        s, us = divmod(self._us() + o._us(), 1000000)
        d, s = divmod(s, 86400)
        if not 1 <= d + _ONE <= 3652059: raise OverflowError("date value out of range")
        return type(self)(*_date(d), s // 3600, s // 60 % 60, s % 60, us, self.tzinfo)
    __radd__ = __add__
    def __sub__(self, o):
        if isinstance(o, timedelta): return self + -o
        if not isinstance(o, datetime): return NotImplemented
        self._same(o, "can't subtract offset-naive and offset-aware datetimes")
        return _delta(self._utc() - o._utc())
    def _same(self, o, text):
        if (self.utcoffset() is None) != (o.utcoffset() is None): raise TypeError(text)
    def _key(self): return self._utc()
    def _cmp(self, o):
        if not isinstance(o, datetime): return False
        self._same(o, "can't compare offset-naive and offset-aware datetimes")
        return True
    def __eq__(self, o):
        if not isinstance(o, datetime): return NotImplemented
        return (self.utcoffset() is None) == (o.utcoffset() is None) and self._utc() == o._utc()
    def __hash__(self): return hash(self._utc())
date.min, date.max, date.resolution = date(1, 1, 1), date(9999, 12, 31), timedelta(1)
time.min, time.max = time(0, 0), time(23, 59, 59, 999999)
datetime.min, datetime.max, datetime.resolution = datetime(1, 1, 1), datetime(9999, 12, 31, 23, 59, 59, 999999), timedelta(microseconds=1)
