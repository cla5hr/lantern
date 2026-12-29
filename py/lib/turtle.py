"""Drawing with a turtle: it walks over a sheet of paper and its pen leaves a line"""
import _turtle as _t
from math import sin as _sin, cos as _cos, atan2 as _atan2, radians as _rad, degrees as _deg, hypot as _hypot, sqrt as _sqrt, tan as _tan, atan as _atan, pi as _pi
from collections import deque as _deque
from time import monotonic as _now

class TurtleGraphicsError(Exception):
    """Something the turtle can't do"""
class Terminator(Exception):
    """The window was closed"""

class Vec2D(tuple):
    """A place, or the way from one place to another"""
    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))
    def __add__(self, other):
        return Vec2D(self[0] + other[0], self[1] + other[1])
    def __sub__(self, other):
        return Vec2D(self[0] - other[0], self[1] - other[1])
    def __mul__(self, other):
        if isinstance(other, Vec2D):
            return self[0] * other[0] + self[1] * other[1]
        return Vec2D(self[0] * other, self[1] * other)
    def __rmul__(self, other):
        if isinstance(other, (int, float)):
            return Vec2D(self[0] * other, self[1] * other)
        return NotImplemented
    def __neg__(self):
        return Vec2D(-self[0], -self[1])
    def __abs__(self):
        return _hypot(*self)
    def rotate(self, angle):
        """turned counterclockwise by that many degrees"""
        c, s = _turned(angle)
        return Vec2D(self[0] * c - self[1] * s, self[1] * c + self[0] * s)
    def __getnewargs__(self):
        return self[0], self[1]
    def __repr__(self):
        return "(%.2f,%.2f)" % self

def _turned(degrees):
    """cosine and sine, exact for quarter turns"""
    a = degrees % 360
    if a % 90 == 0:
        return ((1.0, 0.0), (0.0, 1.0), (-1.0, 0.0), (0.0, -1.0))[int(a // 90)]
    a = _rad(a)
    return _cos(a), _sin(a)

# ---- colours ----
_names = {}
def _name_table():
    words = """aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32 canvas ffffff canvastext 000000 linktext 2458c4 visitedtext 6b3fa0 activetext c03030 buttonface efefef buttontext 000000 buttonborder 8a8a8a field ffffff fieldtext 000000 highlight b5d0f5 highlighttext 000000 selecteditem 3a6fd8 selecteditemtext ffffff mark fff2a8 marktext 000000 graytext 808080 accentcolor 3a6fd8 accentcolortext ffffff window ffffff windowtext 000000""".split()
    for i in range(0, len(words), 2):
        _names[words[i]] = int(words[i + 1], 16)
def _named(text):
    """the number of a colour with a name, None if there is no such name"""
    if not _names:
        _name_table()
    key = text.lower().replace(" ", "")
    if key in _names:
        return _names[key]
    if key[:4] in ("gray", "grey") and key[4:].isdigit() and int(key[4:]) <= 100:
        return int(int(key[4:]) * 2.55 + 0.5) * 0x10101
    if key[-1:] in "1234" and key[:-1] in _names:        # red1 to red4 are darker and darker
        k = (1, 0.932, 0.804, 0.545)[int(key[-1]) - 1]
        c = _names[key[:-1]]
        return int((c >> 16) * k + 0.5) << 16 | int((c >> 8 & 255) * k + 0.5) << 8 | int((c & 255) * k + 0.5)
    return None

# ---- shapes: across and forwards, the turtle looks up ----
class Shape:
    """How a turtle looks: a polygon, or several with colours of their own ("compound")"""
    def __init__(self, type_, data=None):
        self._type = type_
        if type_ == "polygon":
            data = tuple(data) if isinstance(data, list) else data
        elif type_ == "image":
            raise TurtleGraphicsError("pictures as shapes don't exist on a Lantern; use a polygon")
        elif type_ == "compound":
            data = []
        else:
            raise TurtleGraphicsError("There is no shape type %s" % type_)
        self._data = data
        self._made = None
    def addcomponent(self, poly, fill, outline=None):
        if self._type != "compound":
            raise TurtleGraphicsError("Cannot add component to %s Shape" % self._type)
        self._data.append((tuple(poly), fill, fill if outline is None else outline))
        self._made = None
    def _parts(self):
        """(points, fill, outline) of each piece; colours as numbers"""
        if self._type == "polygon":
            return [(self._data, None, None)]
        if self._type == "own":
            return self._data
        return [(p, _screen._number(f), _screen._number(o)) for p, f, o in self._data]
    def _id(self):
        if self._made is None:
            self._made = _t.shape([([c for p in poly for c in p], f, o) for poly, f, o in self._parts()])
        return self._made

def _round(r, n, x=0, y=0, w=1.0):
    return tuple((round(x + r * w * _sin(2 * _pi * i / n), 2), round(y + r * _cos(2 * _pi * i / n), 2)) for i in range(n))
def _both(half):
    """a shape that is the same on both sides, from its right half"""
    return tuple(half) + tuple((-x, y) for x, y in reversed(half) if x)
def _creature():
    s = Shape("polygon", ())
    s._type = "own"
    s._data = [(_both([(0, 17), (1.9, 16.5), (3, 14.6), (2.7, 12), (2.2, 9), (5.6, 7.6), (8.4, 10.7), (10.6, 10.3), (10.9, 7.9), (8.2, 4.2), (7, 0),
                       (7.2, -4.6), (9.5, -7.4), (9.2, -9.6), (7, -10), (4.4, -7.6), (1.4, -9), (0, -12.5)]), None, None),
               (_round(9.6, 20, 0, 0, 0.84), None, None), (_round(5, 6, 0, 0, 0.9), None, None)]
    return s
def _first_shapes():
    return {"arrow": Shape("polygon", ((-10, 0), (10, 0), (0, 10))), "turtle": _creature(), "circle": Shape("polygon", _round(10, 32)),
            "square": Shape("polygon", ((10, -10), (10, 10), (-10, 10), (-10, -10))), "triangle": Shape("polygon", ((10, -5.77), (0, 11.55), (-10, -5.77))),
            "classic": Shape("polygon", ((0, 0), (-5, -9), (0, -7), (5, -9))), "blank": Shape("polygon", ((0, 0), (0, 0), (0, 0)))}

_KEYS = {13: "Return", 27: "Escape", 8: "BackSpace", 9: "Tab", 127: "Delete", 32: "space"}
_SIGNS = dict(zip("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~", "exclam quotedbl numbersign dollar percent ampersand quoteright parenleft parenright asterisk plus comma minus period slash colon semicolon less equal greater question at bracketleft backslash bracketright asciicircum underscore quoteleft braceleft bar braceright asciitilde".split()))
_SPEEDS = {"fastest": 0, "fast": 10, "normal": 6, "slow": 3, "slowest": 1}

# ---- the window -------------------------------------------------------------------------------------------------------
class TurtleScreen:
    """The window with the paper. There is only one"""
    def __init__(self, cv=None, mode="standard", colormode=1.0, delay=10):
        self._title = "Python Turtle Graphics"
        self._want = 0.5, 0.75
        self._age = 0
        self._shapes = _first_shapes()
        self._linger = False
        self._fresh(mode, colormode, delay)
    def _fresh(self, mode="standard", colormode=1.0, delay=10):
        self._open = False
        self._closed = False              # by the user, and no command has noticed yet
        self._mode = mode
        self._colormode = colormode
        self._wait = delay
        self._every = 1
        self._count = 0
        self._turtles = []
        self._bg = "white"
        self._hold_keys = {}
        self._let_keys = {}
        self._any_key = None
        self._clicks = {}
        self._timers = []
        self._listens = False
        self._handling = False
        self._scale = 1.0, 1.0
        self._canvas = 400, 300
        self._again = []
    def _show(self):
        """makes sure that there is a window"""
        if self._closed:
            self._closed = False
            raise Terminator
        if not self._open:
            _t.open(self._title, *self._want)
            _t.manual(self._every == 0)
            _t.hooks(self._idle, self._stay, Terminator)
            self._open = True
    def _gone(self):
        if self._open:
            _t.close()
        ways = self._mode, self._colormode, self._wait
        self._age += 1
        for s in self._shapes.values():
            s._made = None
        self._fresh("standard" if ways[0] == "world" else ways[0], ways[1], ways[2])
        self._closed = True
    # what happened: keys, the mouse, the clock
    def _heard(self):
        """calls the functions that wait for something. Not while one of them is at work"""
        if self._handling:
            return
        self._handling = True
        try:
            while self._open:
                all = self._again or _t.did()
                self._again = []
                while all:
                    self._one(*all.pop(0))
                    if not self._open:
                        return
                now = _now()
                due = [t for t in self._timers if t[0] <= now]
                if not due:
                    return
                first = min(due, key=lambda t: t[0])
                self._timers.remove(first)
                first[1]()
        finally:
            self._handling = False
    def _one(self, kind, what, who, x, y):
        if kind <= 2:
            if not self._listens:
                return
            if isinstance(what, str) and len(what) == 1:
                what = _KEYS.get(ord(what), _SIGNS.get(what, what))
            f = (self._hold_keys if kind == 1 else self._let_keys).get(what) or (self._any_key if kind == 1 else None)
            if f:
                f()
        elif kind == 6:
            self._gone()
        else:
            if kind == 3:
                self._grabbed = None
                for t in self._turtles:
                    if t._n == who:
                        self._grabbed = t
                        for f in t._on_click.get(what, ()):
                            f(x, y)
                if self._open:
                    for f in list(self._clicks.get(what, ())):
                        f(x, y)
            else:
                t = getattr(self, "_grabbed", None)
                if t:
                    for f in (t._on_drag if kind == 4 else t._on_let).get(what, ()):
                        f(x, y)
    def _idle(self):
        """while Python waits for input: true if there is still a window"""
        if self._open:
            self._heard()
        return self._open
    def _stay(self):
        """the program is over, but what it drew can be looked at until the window is closed"""
        if self._open:
            _t.manual(False)
            self.mainloop()
    def _moved(self, share=1.0):
        """a turtle has done something: shows it, and lets a little time pass"""
        if self._every != 1:
            if self._every == 0:
                return
            self._count += 1
            if self._count % self._every:
                return
        if _t.wait(int(self._wait * share + 0.5)):
            self._heard()
    # the window
    def setup(self, width=0.5, height=0.75, startx=None, starty=None):
        self._want = width, height
        if self._open:
            _t.resize(*(int(v * m) if isinstance(v, float) and v <= 1 else int(v) for v, m in zip(self._want, _t.screen())))
        else:
            self._show()
    def title(self, titlestring):
        self._title = str(titlestring)
        self._show()
        _t.title(self._title)
    def bye(self):
        if self._open:
            self._gone()
            self._closed = False
    def exitonclick(self):
        self.onclick(lambda x, y: self.bye())
        self.mainloop()
    def mainloop(self):
        """draws and listens until the window is closed"""
        self._show()
        while self._open:
            left = min((t[0] for t in self._timers), default=None)
            _t.listen(-1 if left is None else max(0, int((left - _now()) * 1000 + 0.999)))
            self._heard()
        self._closed = False
    def window_width(self):
        self._show()
        return _t.size()[0]
    def window_height(self):
        self._show()
        return _t.size()[1]
    def screensize(self, canvwidth=None, canvheight=None, bg=None):
        if canvwidth is None and canvheight is None and bg is None:
            return self._canvas
        self._canvas = canvwidth or self._canvas[0], canvheight or self._canvas[1]
        if bg is not None:
            self.bgcolor(bg)
    def getcanvas(self):
        raise TurtleGraphicsError("a Lantern has no Tk, so there is no canvas behind the turtles")
    def setworldcoordinates(self, llx, lly, urx, ury):
        self._show()
        if self._mode != "world":
            self.mode("world")
        w, h = _t.size()
        self._scale = w / (urx - llx), h / (ury - lly)
        _t.view(*self._scale, -llx * self._scale[0], h + lly * self._scale[1])
        for t in self._turtles:
            t._shown()
        self._moved()
    def mode(self, mode=None):
        if mode is None:
            return self._mode
        mode = mode.lower()
        if mode not in ("standard", "logo", "world"):
            raise TurtleGraphicsError("No turtle-graphics-mode %s" % mode)
        self._mode = mode
        if mode != "world" and self._open:
            w, h = _t.size()
            self._scale = 1.0, 1.0
            _t.view(1.0, 1.0, w // 2 + 0.5, h // 2 + 0.5)
        self.reset()
    def tracer(self, n=None, delay=None):
        if n is None:
            return self._every
        self._every = int(n)
        self._count = 0
        if delay is not None:
            self._wait = int(delay)
        if self._open:
            _t.manual(self._every == 0)
        if self._every:
            self.update()
    def delay(self, delay=None):
        if delay is None:
            return self._wait
        self._wait = int(delay)
    def update(self):
        """shows everything now"""
        self._show()
        _t.show()
        self._heard()
    # colours and shapes
    def colormode(self, cmode=None):
        if cmode is None:
            return self._colormode
        if cmode == 1.0:
            self._colormode = 1.0
        elif cmode == 255:
            self._colormode = 255
    def _color(self, args, what=None):
        """(as it is told, as a number) from a name, "#rrggbb", three numbers or a tuple of them"""
        c = args[0] if len(args) == 1 else args
        if isinstance(c, str):
            if c == "":
                return c, None
            if c[:1] == "#" and len(c) in (4, 7, 13):
                k = len(c) // 3
                try:
                    n = [int(c[i:i + k], 16) for i in range(1, len(c), k)]
                except ValueError:
                    raise TurtleGraphicsError("bad color string: %s" % str(c)) from None
                n = [v * 17 if k == 1 else v >> 8 if k == 4 else v for v in n]
            else:
                n = _named(c)
                if n is None:
                    raise TurtleGraphicsError("bad color string: %s" % str(c))
                return c, n
        else:
            try:
                r, g, b = c
            except (TypeError, ValueError):
                raise TurtleGraphicsError("bad color arguments: %s" % str(c)) from None
            n = [round(255.0 * x) if self._colormode == 1.0 else round(x) for x in (r, g, b)]
            if not all(0 <= x <= 255 for x in n):
                raise TurtleGraphicsError("bad color sequence: %s" % str(c))
        return (tuple(float(v) for v in n) if self._colormode == 255 else tuple(v / 255.0 for v in n)), n[0] << 16 | n[1] << 8 | n[2]
    def _number(self, c):
        return None if c is None or c == "" else self._color((c,))[1]
    def bgcolor(self, *args):
        if not args:
            return self._bg
        self._show()
        self._bg, n = self._color(args)
        _t.paper(n)
        self._moved(0.2)
    def bgpic(self, picname=None):
        if picname is None:
            return "nopic"
        if picname != "nopic":
            raise TurtleGraphicsError("pictures as a background don't exist on a Lantern")
    def register_shape(self, name, shape=None):
        if shape is None:
            shape = Shape("image")
        elif isinstance(shape, (tuple, list)):
            shape = Shape("polygon", shape)
        self._shapes[name] = shape
    addshape = register_shape
    def getshapes(self):
        return sorted(self._shapes)
    def turtles(self):
        return list(self._turtles)
    # all turtles
    def clear(self):
        self._show()
        _t.erase(-1, 0, 1 << 30)
        for t in self._turtles[:]:
            t._leave()
        self._turtles = []
        self._bg = "white"
        _t.paper(0xffffff)
        self._hold_keys, self._let_keys, self._any_key, self._clicks, self._timers = {}, {}, None, {}, []
        self._moved(0.2)
    clearscreen = clear
    def reset(self):
        for t in self._turtles:
            t._begin()
        if self._open:
            self._moved(0.2)
    resetscreen = reset
    # keys, mouse, clock
    def listen(self, xdummy=None, ydummy=None):
        self._show()
        self._listens = True
    def _key(self, table, fun, key):
        if key == " ":
            key = "space"
        elif key in _SIGNS:
            key = _SIGNS[key]
        if fun is None:
            table.pop(key, None)
        else:
            table[key] = fun
    def onkeyrelease(self, fun, key):
        self._show()
        self._key(self._let_keys, fun, key)
    onkey = onkeyrelease
    def onkeypress(self, fun, key=None):
        self._show()
        if key is None:
            self._any_key = fun
        else:
            self._key(self._hold_keys, fun, key)
    def onclick(self, fun, btn=1, add=None):
        self._show()
        _wait_for(self._clicks, fun, btn, add)
    onscreenclick = onclick
    def ontimer(self, fun, t=0):
        self._show()
        self._timers.append((_now() + t / 1000, fun))
    def textinput(self, title, prompt):
        self._show()
        return _t.ask(str(title), str(prompt), "")
    def numinput(self, title, prompt, default=None, minval=None, maxval=None):
        self._show()
        ask = str(prompt)
        text = "" if default is None else str(default)
        while True:
            text = _t.ask(str(title), ask, text)
            if text is None:
                return None
            try:
                n = float(text)
            except ValueError:
                ask = "This has to be a number. " + str(prompt)
                continue
            if minval is not None and n < minval:
                ask = f"Not less than {minval}, please. {prompt}"
            elif maxval is not None and n > maxval:
                ask = f"Not more than {maxval}, please. {prompt}"
            else:
                return n
_Screen = TurtleScreen
def _wait_for(table, fun, btn, add):
    if fun is None:
        table.pop(btn, None)
    elif add:
        table.setdefault(btn, []).append(fun)
    else:
        table[btn] = [fun]
_screen = TurtleScreen()
def Screen():
    """The window; the same each time"""
    _screen._closed = False
    _screen._show()
    return _screen

# ---- the turtle ------------------------------------------------------------------------------------------------------------
class Turtle:
    """A turtle with its pen"""
    def __init__(self, shape="classic", undobuffersize=1000, visible=True):
        self._early = shape, undobuffersize, visible
        self._age = -1
        self.screen = _screen
        self._ready()
    def _ready(self):
        """the turtle steps on the paper, if it isn't there"""
        s = _screen
        if self._age == s._age and s._open:
            return
        if self._age == -3 and s._open:                         # after clearscreen()
            self._age = s._age
            s._turtles.append(self)
            self._shown()
            return
        if self._age != -1:
            if self is not _first or s._closed:
                s._closed = False
                raise Terminator
        s._show()
        self._age = s._age
        self._n = _t.sprite()
        s._turtles.append(self)
        shape, size, visible = self._early
        self._look = shape
        self._full = 360.0
        self._on_click, self._on_drag, self._on_let = {}, {}, {}
        self._past = _deque(maxlen=size or 0)
        self._items = 0
        self._begin()
        self._visible = visible
        self._shown()
        s._moved(0.2)
    def _there(self):
        """for questions: they can be asked when the window is gone, too"""
        if self._age == -1:
            self._ready()
    def _begin(self):
        """everything as in the beginning, and what it drew is gone"""
        _t.erase(self._n, 0, 1 << 30)
        self._x = self._y = 0.0
        self._h = 90.0 if _screen._mode == "logo" else 0.0      # degrees, counterclockwise from the right
        self._down = True
        self._size = 1
        self._pc, self._pn = "black", 0
        self._fc, self._fn = "black", 0
        self._speed = 3
        self._visible = True
        self._stretch = 1.0, 1.0
        self._edge = 1
        self._shear = 0.0
        self._tilt = 0.0
        self._resize = "noresize"
        self._fill = None                                       # [place, points]
        self._poly = None
        self._made_poly = None
        self._stamps = []
        self._past.clear()
        self._shown()
    def _leave(self):
        _t.set(self._n, False, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0, 0, 0, 1.0)
        self._fill, self._stamps = None, []
        self._past.clear()
        self._age = -3
    # how it looks
    def _matrix(self):
        """from the shape to the screen: across and forwards"""
        c, s = _turned(self._h + self._tilt)
        if self._resize == "noresize":
            return s, c, -c, s, 1.0
        if self._resize == "auto":
            w = l = max(1.0, self._size / 5.0)
            e = self._size
        else:
            (w, l), e = self._stretch, self._edge
        k = self._shear
        return s * w, c * l + s * w * k, -c * w, s * l - c * w * k, e
    def _shown(self):
        m = self._matrix()
        _t.set(self._n, self._visible and self._look != "blank", self._x, self._y, m[0], m[1], m[2], m[3], _screen._shapes[self._look]._id(), self._fn, self._pn, m[4])
    def _note(self):
        """at the beginning of every command: remembers how it was, for undo()"""
        if self._age != _screen._age or not _screen._open:
            self._ready()
        self._past.append((_t.mark(), self._x, self._y, self._h, self._down, self._size, self._pc, self._pn, self._fc, self._fn, self._visible, self._look, self._speed, self._fill and (self._fill, len(self._fill[1])), self._stamps))
    def _done(self, share=0.2):
        self._shown()
        _screen._moved(share if self._speed == 0 else 1.0)
    # walking
    def _walk(self, x, y, turn=0.0):
        """to x, y, with a line if the pen is down; turns a little at the end"""
        s = _screen
        x, y = float(x), float(y)
        ms = 0
        if self._speed and s._every == 1:
            far = _hypot((x - self._x) * s._scale[0], (y - self._y) * s._scale[1])
            ms = int(far / (3 * 1.1 ** self._speed * self._speed) * s._wait * 1.4)
        ink = self._pn if self._down and self._pc != "" else None
        if ink is not None or ms:
            _t.line(self._n, self._x, self._y, x, y, self._size, ink, self._n, ms)
        self._x, self._y = x, y
        if self._fill:
            self._fill[1] += x, y
        if self._poly is not None:
            self._poly.append(Vec2D(x, y))
        self._h = (self._h + turn) % 360
        self._shown()
        if ms:
            s._heard()
        else:
            s._moved(0.2)
    def _go(self, distance):
        c, s = _turned(self._h)
        self._walk(self._x + distance * c, self._y + distance * s)
    def forward(self, distance):
        self._note()
        self._go(distance)
    fd = forward
    def back(self, distance):
        self._note()
        self._go(-distance)
    backward = bk = back
    def _turn(self, degrees):
        s = _screen
        if self._speed and s._every == 1 and self._visible:
            a = self._h
            n = 1 + int(abs(degrees) / (3.0 * self._speed))
            for i in range(1, n):
                self._h = a + degrees * i / n
                self._shown()
                if _t.wait(s._wait):
                    s._heard()
                    if not s._open:
                        raise Terminator
            self._h = a
        self._h = (self._h + degrees) % 360
        self._done(0.05)
    def right(self, angle):
        self._note()
        self._turn(-angle * 360 / self._full)
    rt = right
    def left(self, angle):
        self._note()
        self._turn(angle * 360 / self._full)
    lt = left
    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._note()
        self._walk(x, y)
    setpos = setposition = goto
    def teleport(self, x=None, y=None, *, fill_gap=False):
        self._note()
        was, self._down = self._down, False
        if self._fill and not fill_gap:
            self.end_fill()
            self._fill = []
        self._walk(self._x if x is None else x, self._y if y is None else y)
        if self._fill == []:
            self._fill = [_t.hold(self._n), [self._x, self._y]]
        self._down = was
    def setx(self, x):
        self._note()
        self._walk(x, self._y)
    def sety(self, y):
        self._note()
        self._walk(self._x, y)
    def setheading(self, to_angle):
        self._note()
        a = (self._inside(to_angle) - self._h) % 360
        self._turn(a - 360 if a > 180 else a)
    seth = setheading
    def home(self):
        self.goto(0, 0)
        self.setheading(0)
    def circle(self, radius, extent=None, steps=None):
        self._note()
        turn = 360.0 if extent is None else extent * 360 / self._full
        if steps is None:
            size = abs(radius) * max(map(abs, _screen._scale))
            steps = 1 + int(min(12 + size / 3, 120) * abs(turn) / 360)
        w = turn / steps
        way = 2.0 * radius * _sin(_rad(w / 2))
        if radius < 0:
            way, w = -way, -w
        h0, x0, y0 = self._h, self._x, self._y
        self._h = h0 + w / 2
        for i in range(steps):
            self._go(way) if i < steps - 1 or turn % 360 else self._walk(x0, y0)
            self._h = h0 + w * (i + 1.5)
        self._h = (h0 + w * steps) % 360
        if abs(self._h - round(self._h, 9)) < 1e-9:
            self._h = round(self._h, 9) % 360
        self._shown()
    def speed(self, speed=None):
        self._ready()
        if speed is None:
            return self._speed
        if speed in _SPEEDS:
            speed = _SPEEDS[speed]
        elif 0.5 < speed < 10.5:
            speed = int(round(speed))
        else:
            speed = 0
        self._speed = speed
    # where it is
    def position(self):
        self._there()
        return Vec2D(self._x, self._y)
    pos = position
    def xcor(self):
        self._there()
        return self._x
    def ycor(self):
        self._there()
        return self._y
    def _place(self, x, y):
        if y is not None:
            return x, y
        if isinstance(x, Turtle):
            return x._x, x._y
        return x[0], x[1]
    def distance(self, x, y=None):
        self._there()
        x, y = self._place(x, y)
        return _hypot(x - self._x, y - self._y)
    def towards(self, x, y=None):
        self._there()
        x, y = self._place(x, y)
        return self._outside(round(_deg(_atan2(y - self._y, x - self._x)), 10))
    def _outside(self, a):
        """from degrees counterclockwise to what the program calculates with"""
        return (((90.0 - a if _screen._mode == "logo" else a) % 360.0) * self._full / 360.0) % self._full
    def _inside(self, a):
        a = a * 360 / self._full
        return 90.0 - a if _screen._mode == "logo" else a
    def heading(self):
        self._there()
        return self._outside(round(self._h, 10))
    def degrees(self, fullcircle=360.0):
        self._ready()
        self._full = float(fullcircle)
    def radians(self):
        self.degrees(2 * _pi)
    # the pen
    def pendown(self):
        self._note()
        self._down = True
    pd = down = pendown
    def penup(self):
        self._note()
        self._down = False
    pu = up = penup
    def isdown(self):
        self._there()
        return self._down
    def pensize(self, width=None):
        self._ready()
        if width is None:
            return self._size
        self._note()
        self._size = width
        self._shown()
    width = pensize
    def pencolor(self, *args):
        self._ready()
        if not args:
            return self._pc
        c = _screen._color(args)
        self._note()
        self._pc, self._pn = c
        self._done(0.05)
    def fillcolor(self, *args):
        self._ready()
        if not args:
            return self._fc
        c = _screen._color(args)
        self._note()
        self._fc, self._fn = c
        self._done(0.05)
    def color(self, *args):
        self._ready()
        if not args:
            return self._pc, self._fc
        if len(args) == 2:
            a, b = _screen._color(args[:1]), _screen._color(args[1:])
        else:
            a = b = _screen._color(args)
        self._note()
        self._pc, self._pn = a
        self._fc, self._fn = b
        self._done(0.05)
    def pen(self, pen=None, **pendict):
        self._ready()
        if pen is None and not pendict:
            return {"shown": self._visible, "pendown": self._down, "pencolor": self._pc, "fillcolor": self._fc, "pensize": self._size, "speed": self._speed,
                    "resizemode": self._resize, "stretchfactor": self._stretch, "shearfactor": self._shear, "outline": self._edge, "tilt": self._tilt * self._full / 360}
        want = dict(pen or {}, **pendict)
        self._note()
        for key, v in want.items():
            if key == "pencolor":
                self._pc, self._pn = _screen._color((v,))
            elif key == "fillcolor":
                self._fc, self._fn = _screen._color((v,))
            elif key == "speed":
                self._speed = _SPEEDS.get(v, v)
            elif key == "stretchfactor":
                self._stretch = (v, v) if isinstance(v, (int, float)) else tuple(v)
            elif key == "tilt":
                self._tilt = v * 360 / self._full
            else:
                setattr(self, {"shown": "_visible", "pendown": "_down", "pensize": "_size", "resizemode": "_resize", "shearfactor": "_shear", "outline": "_edge"}[key], v)
        self._done()
    # filling, stamps, words
    def filling(self):
        self._there()
        return self._fill is not None
    def begin_fill(self):
        self._note()
        self._fill = [_t.hold(self._n), [self._x, self._y]]
    def end_fill(self):
        self._ready()
        if self._fill:
            self._note()
            place, points = self._fill
            if len(points) > 4:
                _t.poly(self._n, points, self._fn, None, 1, place)
            self._fill = None
            _screen._moved(0.2 if self._speed == 0 else 1.0)
    def dot(self, size=None, *color):
        self._ready()
        if size is not None and not isinstance(size, (int, float)):
            size, color = None, (size,) + color
        if size is None:
            size = max(self._size + 4, self._size * 2)
        c = _screen._color(color)[1] if color else self._pn
        self._note()
        _t.dot(self._n, self._x, self._y, size, c)
        self._done()
    def stamp(self):
        self._note()
        a, b, c, d, e = self._matrix()
        sx, sy = _screen._scale
        first = _t.mark()
        if self._look != "blank":
            for poly, fill, edge in _screen._shapes[self._look]._parts():
                p = []
                for u, v in poly:
                    p += self._x + (u * a + v * b) / sx, self._y + (u * c + v * d) / sy
                _t.poly(self._n, p, self._fn if fill is None else fill, self._pn if edge is None else edge, e)
        else:
            _t.hold(self._n)
        self._stamps = self._stamps + [(first, _t.mark() - 1)]
        self._done()
        return first
    def clearstamp(self, stampid):
        self._note()
        for s in self._stamps:
            if s[0] == stampid:
                _t.erase(self._n, *s)
        self._stamps = [s for s in self._stamps if s[0] != stampid]
        self._done()
    def clearstamps(self, n=None):
        self._note()
        gone = self._stamps if n is None else self._stamps[:n] if n >= 0 else self._stamps[n:]
        for s in gone:
            _t.erase(self._n, *s)
        self._stamps = [s for s in self._stamps if s not in gone]
        self._done()
    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        self._note()
        family, size, style = (tuple(font) + (8, "normal"))[:3] if len(font) == 1 else tuple(font) + ("normal",) if len(font) == 2 else tuple(font)[:3]
        family, style = str(family).lower(), str(style).lower()
        size = int(size)
        look = ("bold" in style) | ("italic" in style) << 1 | any(w in family for w in ("cour", "mono", "consol", "fixed", "terminal")) << 2
        look |= (not look & 4 and any(w in family for w in ("times", "georgia", "serif", "garamond", "palatino", "roman")) and "sans" not in family) << 3
        id, wide = _t.text(self._n, self._x, self._y, str(arg), {"left": 0, "center": 1, "right": 2}[align.lower()], -size if size < 0 else (size * 4 + 1) // 3, look, self._pn)
        if move:
            self._walk(self._x + {"left": wide, "center": wide / 2, "right": 0}[align.lower()], self._y)
        else:
            self._done()
    def clear(self):
        self._ready()
        _t.erase(self._n, 0, 1 << 30)
        self._fill = None
        self._stamps = []
        self._past.clear()
        self._done()
    def reset(self):
        self._ready()
        self._begin()
        _screen._moved(0.2)
    # undo
    def undo(self):
        self._ready()
        if not self._past:
            return
        mark, x, y, self._h, self._down, self._size, self._pc, self._pn, self._fc, self._fn, self._visible, self._look, self._speed, fill, self._stamps = self._past.pop()
        _t.erase(self._n, mark, 1 << 30)
        self._x, self._y = x, y
        self._fill = None
        if fill:
            self._fill, n = fill
            del self._fill[1][n:]
        self._done()
    def setundobuffer(self, size):
        self._ready()
        self._past = _deque(self._past, maxlen=size or 0)
    def undobufferentries(self):
        self._ready()
        return len(self._past)
    # the shape
    def isvisible(self):
        self._there()
        return self._visible
    def showturtle(self):
        self._note()
        self._visible = True
        self._done()
    st = showturtle
    def hideturtle(self):
        self._note()
        self._visible = False
        self._done()
    ht = hideturtle
    def shape(self, name=None):
        self._ready()
        if name is None:
            return self._look
        if name not in _screen._shapes:
            raise TurtleGraphicsError("There is no shape named %s" % name)
        self._note()
        self._look = name
        self._done()
    def resizemode(self, rmode=None):
        self._ready()
        if rmode is None:
            return self._resize
        if rmode.lower() in ("auto", "user", "noresize"):
            self._resize = rmode.lower()
            self._done()
    def shapesize(self, stretch_wid=None, stretch_len=None, outline=None):
        self._ready()
        if stretch_wid is stretch_len is outline is None:
            return (*self._stretch, self._edge)
        if stretch_wid == 0 or stretch_len == 0:
            raise TurtleGraphicsError("stretch_wid/stretch_len must not be zero")
        if stretch_wid is None:
            wide = self._stretch[0], self._stretch[1] if stretch_len is None else stretch_len
        else:
            wide = stretch_wid, stretch_wid if stretch_len is None else stretch_len
        self._note()
        self._stretch, self._resize = wide, "user"
        if outline is not None:
            self._edge = outline
        self._done()
    turtlesize = shapesize
    def shearfactor(self, shear=None):
        self._ready()
        if shear is None:
            return self._shear
        self._shear, self._resize = shear, "user"
        self._done()
    def tiltangle(self, angle=None):
        self._ready()
        turn = (-1 if _screen._mode == "logo" else 1) * 360 / self._full
        if angle is None:
            return (self._tilt / turn) % self._full
        self._tilt, self._resize = (angle * turn) % 360, "user"
        self._done()
    settiltangle = tiltangle
    def tilt(self, angle):
        self.tiltangle(angle + self.tiltangle())
    def shapetransform(self, t11=None, t12=None, t21=None, t22=None):
        self._ready()
        if t11 is t12 is t21 is t22 is None:
            w, l = self._stretch
            a = _rad(self._tilt)
            c, s, k = _cos(a), _sin(a), self._shear
            return w * c, l * (k * c - s), w * s, l * (k * s + c)
        m = [o if n is None else n for n, o in zip((t11, t12, t21, t22), self.shapetransform())]
        if m[0] * m[3] - m[1] * m[2] == 0:
            raise TurtleGraphicsError("Bad shape transform matrix: must not be singular")
        a = _atan2(m[2], m[0])
        w = _hypot(m[0], m[2])
        c, s = _cos(a), _sin(a)
        l = m[3] * c - m[1] * s
        self._stretch, self._shear, self._tilt, self._resize = (w, l), (m[1] * c + m[3] * s) / l, _deg(a) % 360, "user"
        self._done()
    def get_shapepoly(self):
        self._ready()
        a, b, c, d, e = self._matrix()
        return tuple((u * a + v * b, u * c + v * d) for u, v in _screen._shapes[self._look]._parts()[0][0])
    # a polygon for a shape of one's own
    def begin_poly(self):
        self._ready()
        self._poly = [Vec2D(self._x, self._y)]
    def end_poly(self):
        self._ready()
        if self._poly is not None:
            self._made_poly = tuple(self._poly)
            self._poly = None
    def get_poly(self):
        return self._made_poly
    # the mouse
    def onclick(self, fun, btn=1, add=None):
        self._ready()
        _wait_for(self._on_click, fun, btn, add)
    def ondrag(self, fun, btn=1, add=None):
        self._ready()
        _wait_for(self._on_drag, fun, btn, add)
    def onrelease(self, fun, btn=1, add=None):
        self._ready()
        _wait_for(self._on_let, fun, btn, add)
    # relatives
    def getturtle(self):
        self._ready()
        return self
    getpen = getturtle
    def getscreen(self):
        self._ready()
        return _screen
    def clone(self):
        self._ready()
        t = type(self).__new__(type(self))
        t.__dict__.update(self.__dict__)
        t._n = _t.sprite()
        t._past = _deque(maxlen=self._past.maxlen)
        t._stamps = []
        t._fill = None
        t._on_click, t._on_drag, t._on_let = {}, {}, {}
        _screen._turtles.append(t)
        t._done()
        return t
class RawTurtle(Turtle):
    """The same; elsewhere it takes a canvas of its own"""
    def __init__(self, canvas=None, shape="classic", undobuffersize=1000, visible=True):
        Turtle.__init__(self, shape, undobuffersize, visible)
RawPen, Pen = RawTurtle, Turtle

# ---- without an object: forward(100) moves a turtle that is just there ----
_first = Turtle.__new__(Turtle)
_first._early = "classic", 1000, True
_first._age = -1
_first.screen = _screen
_SCREEN = """addshape bgcolor bgpic bye clearscreen colormode delay exitonclick getcanvas getshapes listen mainloop mode numinput onkey onkeypress onkeyrelease onscreenclick ontimer
register_shape resetscreen screensize setup setworldcoordinates textinput title tracer turtles update window_height window_width""".split()
_TURTLE = """back backward begin_fill begin_poly bk circle clear clearstamp clearstamps clone color degrees distance dot down end_fill end_poly fd fillcolor filling forward get_poly getpen getscreen
get_shapepoly getturtle goto heading hideturtle home ht isdown isvisible left lt onclick ondrag onrelease pd pen pencolor pendown pensize penup pos position pu radians right reset resizemode rt
seth setheading setpos setposition settiltangle setundobuffer setx sety shape shapesize shapetransform shearfactor showturtle speed st stamp teleport tilt tiltangle towards turtlesize undo
undobufferentries up width write xcor ycor""".split()
for _name in _SCREEN:
    globals()[_name] = getattr(_screen, _name)
for _name in _TURTLE:
    globals()[_name] = getattr(_first, _name)
done = mainloop
__all__ = ["TurtleScreen", "Screen", "RawTurtle", "Turtle", "RawPen", "Pen", "Shape", "Vec2D"] + _SCREEN + _TURTLE + ["done", "Terminator"]
