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
    z = 1
    b = 's'
    f = len
    def a(self, *a): return ('a0', type(self).__name__, len(a))
    def __init__(self): self.a = object()
    def __getattribute__(self, n): return object.__getattribute__(self, n)
    pass
class A1(A0):
    def b(self, *a): return ('b1', type(self).__name__, len(a))
    g = (lambda self=0, *a: ('m', type(self).__name__, len(a)))
    a = classmethod(lambda k, *a: ('cls', k.__name__, len(a)))
    pass
class A2():
    def b(self, *a): return ('b2', type(self).__name__, len(a))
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
o = [new(k) for k in (A0, A1, A2,)] + [new(A0), new(A2)]
import math, types
o += [A0, A1, A2, math, types.SimpleNamespace(a=len, f=lambda *a: a), 5, 'text', [1]]
show(lambda: vars(o[1]).update(a=Getter()))
for x in o[:3]: show(call_g, x)
show(set_f, o[2], (lambda *a: ('fn', len(a))))
show(setattr, o[4], '__class__', A0)
show(del_g, A1)
for x in o[2:]: show(get_g, x)
show(del_g, o[4])
show(del_g, o[2])
for x in o[8:]: show(get_f, x)
for x in o[0:]: show(get_a, x)
show(del_g, A2)
for x in o[8], o[7], o[8]: show(call1_a, x, o)
show(set_f, A2, object())
show(set_a, A0, [].append)
for x in o[:8]: show(call_a, x)
for x in o[:9]: show(call_g, x)
show(set_a, o[0], object())
for x in o[3], o[3], o[10]: show(aug_a, x)
for x in o[6:]: show(get_a, x)
for x in o[1:]: show(get_a, x)
show(del_b, A0)
for x in o[:5]: show(call_a, x)
show(set_a, o[0], None)
for x in o[:12]: show(call_a, x)
for x in o[2:]: show(get_f, x)
for x in o[9], o[0], o[9]: show(call1_f, x, 1)
for x in o[:5]: show(call_g, x)
show(set_f, o[3], 1)
for x in o[:0]: show(call_g, x)
for x in o[9], o[5], o[9]: show(call1_g, x, o)
show(set_a, o[4], (lambda *a: ('fn', len(a))))
for x in o[:6]: show(call_a, x)
show(del_b, o[3])
for x in o[12:]: show(get_g, x)
show(set_b, o[3], (lambda self=0, *a: ('m', type(self).__name__, len(a))))
show(set_a, A0, 1)
for x in o[:7]: show(call_b, x)
for x in o[2], o[6], o[2]: show(call1_g, x, o)
for x in o[:10]: show(call_b, x)
show(set_g, A2, (lambda self=0, *a: ('m', type(self).__name__, len(a))))
for x in o[5:]: show(get_g, x)
for x in o[:12]: show(call_b, x)
for x in o[4:]: show(get_f, x)
show(del_f, o[2])
for x in o[3:]: show(get_a, x)
show(del_g, A2)
show(setattr, o[3], '__class__', A1)
show(lambda: vars(o[1]).update(g='abc'.index))
show(lambda: vars(o[0]).update(f=Getter()))
for x in o[2], o[1], o[2]: show(call1_f, x, o)
for x in o[12], o[3], o[12]: show(call1_a, x, None)
for x in o[3:]: show(get_f, x)
show(set_f, o[0], object())
for x in o[7:]: show(get_f, x)
for x in o[:0]: show(call_f, x)
for x in o[1], o[3], o[1]: show(call1_f, x, None)
for x in o[2], o[2], o[10]: show(aug_a, x)
for x in o[7:]: show(get_g, x)
for x in o[8:]: show(get_f, x)
for x in o[1:]: show(get_a, x)
