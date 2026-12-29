import functools
class Data:
    def __get__(self, o, t=None): return ("data", type(o).__name__)
    def __set__(self, o, v): log.append(("set", type(v).__name__))
class Getter:
    def __get__(self, o, t=None): return ("get", type(o).__name__, t.__name__)
class Callee:
    def __call__(self, *a): return ("callee", len(a))
log = []
class A0():
    def a(self, *a): return ('a0', type(self).__name__, len(a))
    def __getattribute__(self, n): return object.__getattribute__(self, n)
    pass
class A1(A0):
    z = 1
    def f(self, *a): return ('f1', type(self).__name__, len(a))
    g = classmethod(lambda k, *a: ('cls', k.__name__, len(a)))
    pass
class A2(A1, A0):
    z = 1
    pass
class A3(A2, A1):
    pass
def get_a(o): return o.a
def call_a(o): return o.a()
def call1_a(o, x): return o.a(x)
def set_a(o, v): o.a = v
def del_a(o): del o.a
def aug_a(o): o.a += 1
def get_b(o): return o.b
def call_b(o): return o.b()
def call1_b(o, x): return o.b(x)
def set_b(o, v): o.b = v
def del_b(o): del o.b
def aug_b(o): o.b += 1
def get_f(o): return o.f
def call_f(o): return o.f()
def call1_f(o, x): return o.f(x)
def set_f(o, v): o.f = v
def del_f(o): del o.f
def aug_f(o): o.f += 1
def get_g(o): return o.g
def call_g(o): return o.g()
def call1_g(o, x): return o.g(x)
def set_g(o, v): o.g = v
def del_g(o): del o.g
def aug_g(o): o.g += 1
def show(f, *a):
    try: r = f(*a)
    except Exception as e: r = type(e).__name__, str(e).replace("types.", "")
    if type(r) is tuple or type(r) in (int, float, str, bool, type(None), list): r = repr(r)
    else: r = getattr(r, "__name__", type(r).__name__)
    print(f.__name__, r if "0x" not in r and "object at" not in r else "...", len(log))
def new(k):
    try: return k()
    except Exception as e: print(type(e).__name__); return Callee()
o = [new(k) for k in (A0, A1, A2, A3,)] + [new(A0), new(A3)]
import math, types
o += [A0, A1, A2, math, types.SimpleNamespace(a=len, f=lambda *a: a), 5, 'text', [1]]
for x in o[:6]: show(call_a, x)
for x in o[12], o[1], o[12]: show(call1_g, x, o)
for x in o[4:]: show(get_f, x)
for x in o[:3]: show(call_b, x)
for x in o[2], o[1], o[2]: show(call1_g, x, o)
show(setattr, o[2], '__class__', A2)
show(set_a, A1, [].append)
show(setattr, o[5], '__class__', A0)
for x in o[11], o[11], o[10]: show(aug_f, x)
show(lambda: sorted(vars(o[3])))
show(set_b, o[3], [].append)
show(set_a, o[0], [].append)
show(lambda: vars(o[1]).update(f=None))
for x in o[:8]: show(call_f, x)
for x in o[3:]: show(get_b, x)
show(del_g, o[5])
for x in o[0:]: show(get_a, x)
show(set_g, A0, A0)
for x in o[9:]: show(get_f, x)
show(lambda: vars(o[3]).update(g=[1, 2]))
show(del_f, o[2])
for x in o[1:]: show(get_f, x)
show(set_a, A2, int)
for x in o[11], o[8], o[11]: show(call1_g, x, o)
for x in o[:0]: show(call_a, x)
show(setattr, o[3], '__class__', A1)
show(setattr, o[2], '__class__', A1)
for x in o[4], o[6], o[4]: show(call1_a, x, 1)
for x in o[9:]: show(get_b, x)
for x in o[10], o[4], o[10]: show(call1_b, x, o)
show(set_b, o[5], functools.partial(lambda *a: a, 7))
for x in o[9], o[9], o[9]: show(aug_f, x)
for x in o[:6]: show(call_f, x)
for x in o[9:]: show(get_f, x)
for x in o[:7]: show(call_g, x)
for x in o[:7]: show(call_g, x)
show(set_b, o[2], 2.5)
for x in o[10:]: show(get_g, x)
for x in o[:3]: show(call_f, x)
for x in o[3:]: show(get_b, x)
for x in o[6], o[8], o[6]: show(call1_b, x, o)
for x in o[10], o[10], o[6]: show(aug_b, x)
for x in o[:12]: show(call_g, x)
for x in o[:5]: show(call_g, x)
show(del_f, o[4])
for x in o[4:]: show(get_g, x)
for x in o[9:]: show(get_a, x)
for x in o[13], o[9], o[13]: show(call1_b, x, 1)
for x in o[12:]: show(get_g, x)
for x in o[:9]: show(call_g, x)
for x in o[8:]: show(get_f, x)
show(set_g, o[2], property(lambda self: ('prop', type(self).__name__)))
show(del_b, o[4])
show(set_a, A3, [].append)
show(set_b, o[5], classmethod(lambda k, *a: ('cls', k.__name__, len(a))))
show(del_g, A1)
for x in o[:2]: show(call_g, x)
show(set_f, o[4], str.upper)
for x in o[1], o[5], o[1]: show(call1_f, x, o)
for x in o[7], o[6], o[7]: show(call1_a, x, None)
