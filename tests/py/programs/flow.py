def f(n):
    try:
        if n == 0: return "ret"
        if n == 1: raise ValueError("v")
        if n == 2: raise KeyError("k")
        for i in range(3):
            try:
                if i == 1: continue
                if i == 2: break
            finally:
                print("f", i, end=" ")
        return "end"
    except ValueError as e:
        return "caught " + str(e)
    else:
        return "else"
    finally:
        print("finally", n)
for n in range(4):
    try: print(f(n))
    except KeyError as e: print("outer", e)
def g():
    for x in range(10):
        try:
            yield x
        except GeneratorExit:
            print("closed"); raise
        except ValueError as e:
            print("thrown", e); yield "after"
it = g(); print(next(it), next(it), it.throw(ValueError("q")), next(it)); it.close()
def h():
    r = yield from (i for i in range(2))
    print("r", r)
    def inner():
        a = yield 5
        print("a", a)
        return "result"
    r = yield from inner()
    print("r", r)
    return 9
k = h(); print(next(k), next(k), next(k))
try: k.send("sent")
except StopIteration as e: print("stop", e.value)
try:
    try: 1 / 0
    except ZeroDivisionError as e: raise ValueError("second") from e
except ValueError as e: print(repr(e.__cause__), e.__context__ is e.__cause__)
try:
    try: 1 / 0
    except ZeroDivisionError: raise ValueError("second")
except ValueError as e: print(repr(e.__cause__), repr(e.__context__))
x = 10
def scope():
    global x
    x = 20
    y = 1
    def a():
        nonlocal y
        y += 1
        def b():
            nonlocal y
            y += 10
            return y
        return b()
    return a(), y
print(scope(), x)
def unb():
    try: print(zz)
    except UnboundLocalError as e: print(e)
    zz = 1
unb()
print([(a, b) for a in range(3) for b in range(a) if a + b != 2], {k: v for k, v in zip("abc", range(3))}, {i % 3 for i in range(9)})
print(sum(i * i for i in range(10)), list(x for x in "abc"))
fs = [lambda i=i: i * 10 for i in range(3)]; print([f() for f in fs])
fs = [lambda: i for i in range(3)]; print([f() for f in fs])
if (n := len("hello")) > 3: print(n)
print([y := 5, y ** 2], y)
print(1 < 2 < 3, 1 < 2 > 5, 3 > 2 != 1)
a = b = [1]; b.append(2); print(a)
a, b = 1, 2; a, b = b, a; print(a, b)
(a, b), c = [1, 2], 3; print(a, b, c)
*a, b = "xyz"; print(a, b)
for i, (p, q) in enumerate([(1, 2), (3, 4)]): print(i, p, q)
for i in range(3): pass
else: print("else", i)
while n: n -= 1
else: print("welse")
def m(v):
    match v:
        case 0 | 1: return "small"
        case int(n) if n > 100: return f"big {n}"
        case int() | float(): return "num"
        case "a" | "b" as s: return "s" + s
        case str(): return "str"
        case [x]: return f"one {x}"
        case [x, y, *r]: return f"many {x} {y} {r}"
        case {"k": k, **rest}: return f"map {k} {rest}"
        case None: return "none"
        case _: return "other"
print([m(v) for v in (0, 500, 5, 2.5, "a", "zz", [1], (1, 2, 3, 4), {"k": 1, "z": 2}, None, {}, True)])
class Pt:
    __match_args__ = ("x", "y")
    def __init__(s, x, y): s.x = x; s.y = y
def m2(p):
    match p:
        case Pt(0, y): return ("y", y)
        case Pt(x=x, y=0): return ("x", x)
        case Pt(): return "pt"
print(m2(Pt(0, 5)), m2(Pt(5, 0)), m2(Pt(1, 1)), m2(3))
def pos(a, b, /, c, *, d, e=5): return a, b, c, d, e
print(pos(1, 2, 3, d=4), pos(1, 2, c=3, d=4, e=6))
def annotated(a: int, b: "str" = "x") -> list: return [a, b]
print(annotated(1), annotated.__annotations__)
z: int = 5; print(z, __annotations__)
assert True, "no"
try: assert 1 == 2, "msg"
except AssertionError as e: print("AE", e)
print(*[1, 2], *(3, 4), sep="-", end="!\n")
print({**{"a": 1}, "b": 2, **{"a": 3}}, [*range(3), *"ab"], (*[1], 2), {*[1, 1], 2})
i = 5; i += 1; i -= 2; i *= 3; i //= 2; i **= 2; i %= 7; i <<= 3; i |= 1; i ^= 3; i &= 0xff; i >>= 1; print(i)
l = [1, 2, 3]; l += (4,); l[1:2] = [9, 9]; del l[0]; print(l); l[::2] = [0, 0]; print(l)
s = "abc"; s += "d"; s *= 2; print(s)
print("""multi
line""", 'it''s', r"\n", b"by\x00tes", "\u00e9\t|", "\N{BULLET}" if True else "")
print(0x1F, 0b101, 0o17, 1_000_000, 1e3, .5, 5., 1e-7, 1E20, 1e16, 123456789012345678, 1.5e300 * 1e10)
if 1: print("one-line"); print("two")
exec("q = 5\nprint(q + 1)"); print(eval("q * 2 + x"))
