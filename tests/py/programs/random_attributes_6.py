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
    g = (1).__add__
    f = None
    b = property(lambda self: ('prop', type(self).__name__))
    def __getattribute__(self, n): return object.__getattribute__(self, n)
    pass
class A1():
    def __getattr__(self, n): return ('missing', n)
    pass
class A2():
    def g(self, *a): return ('g2', type(self).__name__, len(a))
    def __setattr__(self, n, v): object.__setattr__(self, n, v)
    pass
class A3(A2, A1):
    g = Getter()
    f = (lambda self=0, *a: ('m', type(self).__name__, len(a)))
    def __setattr__(self, n, v): object.__setattr__(self, n, v)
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
show(set_g, o[2], object())
show(setattr, o[4], '__class__', A1)
for x in o[0:]: show(get_a, x)
for x in o[1:]: show(get_a, x)
for x in o[7], o[3], o[7]: show(call1_b, x, None)
for x in o[10:]: show(get_b, x)
for x in o[10], o[7], o[10]: show(call1_g, x, o)
for x in o[6], o[3], o[6]: show(call1_a, x, 1)
for x in o[:13]: show(call_g, x)
show(set_b, o[5], object())
show(set_g, o[2], (1).__add__)
for x in o[9], o[9], o[6]: show(aug_a, x)
show(set_f, o[2], 1)
show(del_a, o[5])
for x in o[:10]: show(call_b, x)
for x in o[:9]: show(call_b, x)
for x in o[10], o[11], o[10]: show(call1_f, x, None)
show(del_b, o[5])
show(set_b, o[2], (lambda *a: ('fn', len(a))))
show(del_a, A2)
show(set_g, A1, 's')
for x in o[4], o[6], o[4]: show(call1_b, x, o)
for x in o[:6]: show(call_f, x)
for x in o[:3]: show(call_f, x)
show(set_g, o[0], A0)
show(set_a, A3, 2.5)
for x in o[11], o[7], o[11]: show(call1_f, x, o)
show(set_f, o[5], (lambda self=0, *a: ('m', type(self).__name__, len(a))))
show(set_a, A0, 's')
show(set_g, o[2], object())
show(set_b, o[3], functools.partial(lambda *a: a, 7))
for x in o[:8]: show(call_b, x)
for x in o[7], o[7], o[11]: show(aug_f, x)
show(setattr, o[3], '__class__', A3)
show(del_f, o[5])
show(lambda: sorted(vars(o[1])))
show(set_g, A3, A0)
for x in o[:11]: show(call_b, x)
for x in o[:7]: show(call_b, x)
for x in o[13], o[3], o[13]: show(call1_g, x, o)
for x in o[:7]: show(call_a, x)
for x in o[9:]: show(get_a, x)
show(set_b, o[1], A0)
for x in o[3:]: show(get_a, x)
for x in o[6], o[6], o[3]: show(aug_f, x)
show(set_f, A0, 2.5)
for x in o[:10]: show(call_a, x)
for x in o[8:]: show(get_a, x)
for x in o[:13]: show(call_a, x)
for x in o[0:]: show(get_b, x)
for x in o[6], o[6], o[6]: show(aug_f, x)
show(del_g, o[3])
for x in o[:4]: show(call_b, x)
for x in o[12], o[12], o[5]: show(aug_f, x)
for x in o[10:]: show(get_a, x)
for x in o[:4]: show(call_g, x)
for x in o[11:]: show(get_g, x)
for x in o[1], o[11], o[1]: show(call1_b, x, None)
show(set_f, o[2], Data())
for x in o[3], o[4], o[3]: show(call1_f, x, o)
