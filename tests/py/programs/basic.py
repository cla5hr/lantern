x = 5
y = 3.5
print(x * y, x // 2, x % 3, -x // 2, -x % 3, 2 ** 100, 7 / 2, x > 3 and y < 2 or "no")
s = "Hello"
print(s[1:3], s[::-1], s.upper(), len(s), s + " " + "World", s * 3, f"{s!r:>10}|{y:.3f}|{x:05d}")
l = [3, 1, 2]
l.sort(); print(l, sorted(l, reverse=True), l + [4], [i * i for i in range(10) if i % 2])
d = {"a": 1, "b": 2}
d["c"] = 3
for k, v in d.items():
    print(k, v, end="; ")
print()
def f(a, b=2, *args, c=5, **kw):
    return a, b, args, c, kw
print(f(1), f(1, 3, 4, 5, c=6, z=7), f(*[1, 2, 3], **{"q": 1}))
class A:
    n = 0
    def __init__(self, x):
        self.x = x
        A.n += 1
    def get(self): return self.x
    def __repr__(self): return f"A({self.x})"
class B(A):
    def __init__(self, x, y):
        super().__init__(x)
        self.y = y
    def get(self): return super().get() + self.y
b = B(1, 2); print(b.get(), b, A.n, isinstance(b, A), b.__class__.__name__)
def gen(n):
    for i in range(n):
        got = yield i
        if got: print("got", got)
g = gen(3); print(next(g), g.send("x"), next(g)); print(list(gen(4)))
try:
    1 / 0
except ZeroDivisionError as e:
    print("err", e)
finally:
    print("fin")
def outer():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc
i = outer(); i(); print(i())
i = 0
while True:
    i += 1
    if i == 3: continue
    if i > 5: break
else:
    print("never")
print(i)
a, *rest, z = range(6); print(a, rest, z)
print({1, 2, 3} & {2, 3, 4}, {x for x in "hello"} >= {"h"}, (1,), ())
print([1, 2, [3, 4]] == [1, 2, [3, 4]], None is None, not [])
match (1, 2):
    case (1, x): print("m", x)
    case _: print("other")
with open("build/tmp-py/t1.txt", "w") as fh:
    fh.write("one\ntwo\n")
for line in open("build/tmp-py/t1.txt"): print(line.strip())
lam = lambda q, w=3: q + w
print(lam(1), list(map(lam, [1, 2])), sum(range(101)), max([3, 9, 2]), min(4, 2), list(zip("ab", [1, 2])))
print("%5.2f|%-5s|%03d" % (3.14159, "ab", 7), "{:>8}|{:<6}|{:^7}|{0}".format if False else "{:>8}|{:<6}|{:^7}".format("a", "b", "c"))
