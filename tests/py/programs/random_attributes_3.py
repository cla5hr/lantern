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
    b = Callee()
    def __init__(self): self.a = Data()
    pass
class A1():
    b = [].append
    pass
class A2(A1, A0):
    def __init__(self): self.a = [].append
    def __getattr__(self, n): return ('missing', n)
    pass
class A3():
    def __getattr__(self, n): return ('missing', n)
    pass
class A4():
    def __getattr__(self, n): return ('missing', n)
    def __getattribute__(self, n): return object.__getattribute__(self, n)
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
o = [new(k) for k in (A0, A1, A2, A3, A4,)] + [new(A0), new(A4)]
import math, types
o += [A0, A1, A2, math, types.SimpleNamespace(a=len, f=lambda *a: a), 5, 'text', [1]]
for x in o[:11]: show(call_a, x)
show(set_a, o[0], 's')
for x in o[:0]: show(call_b, x)
show(setattr, o[5], '__class__', A3)
for x in o[14:]: show(get_g, x)
show(set_b, o[6], 1)
for x in o[4:]: show(get_g, x)
for x in o[6:]: show(get_f, x)
show(lambda: sorted(vars(o[6])))
for x in o[:13]: show(call_a, x)
for x in o[1], o[9], o[1]: show(call1_g, x, o)
for x in o[10], o[10], o[13]: show(aug_a, x)
for x in o[9:]: show(get_f, x)
show(lambda: sorted(vars(o[6])))
show(set_f, o[5], Getter())
for x in o[:4]: show(call_b, x)
for x in o[11:]: show(get_b, x)
show(set_f, A2, A0)
show(set_f, A3, 'abc'.index)
for x in o[:5]: show(call_a, x)
for x in o[14:]: show(get_b, x)
show(lambda: vars(o[4]).update(a=None))
for x in o[:4]: show(call_b, x)
show(set_b, o[6], Data())
for x in o[10], o[10], o[3]: show(aug_a, x)
for x in o[2:]: show(get_a, x)
show(del_b, A3)
for x in o[:6]: show(call_f, x)
for x in o[10:]: show(get_g, x)
show(set_f, A0, Callee())
for x in o[9:]: show(get_f, x)
for x in o[12:]: show(get_b, x)
for x in o[7:]: show(get_g, x)
show(lambda: sorted(vars(o[5])))
for x in o[:4]: show(call_a, x)
show(set_b, o[1], 1)
for x in o[7:]: show(get_a, x)
for x in o[5], o[7], o[5]: show(call1_g, x, 1)
for x in o[10], o[10], o[5]: show(aug_a, x)
for x in o[8:]: show(get_f, x)
show(set_f, A4, A0)
for x in o[1:]: show(get_g, x)
for x in o[:6]: show(call_f, x)
show(lambda: vars(o[5]).update(g=A0))
show(set_b, o[1], str.upper)
show(set_f, o[2], None)
show(setattr, o[1], '__class__', A0)
for x in o[:12]: show(call_a, x)
show(setattr, o[6], '__class__', A1)
for x in o[13], o[0], o[13]: show(call1_f, x, o)
for x in o[5:]: show(get_a, x)
for x in o[11:]: show(get_g, x)
for x in o[1:]: show(get_a, x)
for x in o[0], o[0], o[0]: show(call1_a, x, 1)
for x in o[12], o[12], o[11]: show(aug_f, x)
for x in o[13], o[9], o[13]: show(call1_b, x, 1)
for x in o[13], o[13], o[0]: show(aug_b, x)
for x in o[:3]: show(call_b, x)
show(del_g, A4)
for x in o[:14]: show(call_a, x)
