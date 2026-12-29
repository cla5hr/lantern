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
    a = [1, 2]
    pass
class A1(A0):
    g = classmethod(lambda k, *a: ('cls', k.__name__, len(a)))
    def __getattr__(self, n): return ('missing', n)
    pass
class A2(A1, A0):
    def __getattribute__(self, n): return object.__getattribute__(self, n)
    pass
class A3(A2, A0):
    pass
class A4(A2):
    f = [].append
    def __init__(self): self.g = Callee()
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
show(set_b, A3, (lambda *a: ('fn', len(a))))
for x in o[9:]: show(get_a, x)
for x in o[:12]: show(call_a, x)
for x in o[:1]: show(call_b, x)
for x in o[13], o[14], o[13]: show(call1_g, x, None)
show(del_a, o[0])
show(set_a, A0, 'abc'.index)
for x in o[11], o[0], o[11]: show(call1_a, x, 1)
for x in o[:10]: show(call_b, x)
show(del_g, A2)
for x in o[:3]: show(call_b, x)
for x in o[2], o[10], o[2]: show(call1_a, x, None)
show(del_b, o[0])
for x in o[10], o[14], o[10]: show(call1_b, x, 1)
show(set_b, o[4], str.upper)
show(setattr, o[5], '__class__', A4)
for x in o[5], o[5], o[9]: show(aug_g, x)
show(set_f, A3, staticmethod(lambda *a: ('st', len(a))))
for x in o[8], o[8], o[11]: show(aug_b, x)
for x in o[13:]: show(get_g, x)
show(set_g, A0, (1).__add__)
for x in o[:14]: show(call_f, x)
show(set_f, A0, 's')
for x in o[11], o[1], o[11]: show(call1_g, x, 1)
show(set_f, o[2], Getter())
show(set_g, A1, functools.partial(lambda *a: a, 7))
for x in o[1], o[10], o[1]: show(call1_f, x, 1)
show(set_g, o[6], Getter())
for x in o[5], o[10], o[5]: show(call1_g, x, o)
show(set_a, o[6], 's')
show(del_f, o[5])
show(setattr, o[3], '__class__', A1)
show(lambda: vars(o[2]).update(b='abc'.index))
for x in o[12:]: show(get_g, x)
for x in o[3:]: show(get_g, x)
for x in o[6], o[8], o[6]: show(call1_b, x, o)
show(set_g, A1, functools.partial(lambda *a: a, 7))
for x in o[:4]: show(call_b, x)
show(setattr, o[4], '__class__', A3)
for x in o[13:]: show(get_a, x)
for x in o[:9]: show(call_g, x)
for x in o[:3]: show(call_b, x)
show(set_f, o[5], None)
for x in o[14:]: show(get_b, x)
for x in o[:9]: show(call_a, x)
for x in o[:4]: show(call_b, x)
show(set_g, o[1], (lambda self=0, *a: ('m', type(self).__name__, len(a))))
show(lambda: vars(o[4]).update(f=A0))
for x in o[9:]: show(get_f, x)
show(set_f, A2, str.upper)
show(del_f, A4)
show(set_g, o[6], (1).__add__)
show(setattr, o[3], '__class__', A2)
for x in o[12:]: show(get_b, x)
show(setattr, o[2], '__class__', A2)
for x in o[4], o[4], o[4]: show(call1_a, x, 1)
show(del_a, o[4])
show(set_a, o[4], 2.5)
show(set_f, o[0], 2.5)
show(set_g, o[3], Data())
