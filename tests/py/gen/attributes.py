# random programs about attributes: the same few places in the code get, call, set and delete attributes of ever changing objects, while the
# classes change, too. What a place remembers from last time must never matter
import random, sys
seed, n = int(sys.argv[1]), int(sys.argv[2])
R = random.Random(seed); c = R.choice
names = ["a", "b", "f", "g"]
def value():
    return c(["1", "2.5", "'s'", "None", "[1, 2]", "int", "len", "str.upper", "(lambda *a: ('fn', len(a)))", "(lambda self=0, *a: ('m', type(self).__name__, len(a)))", "property(lambda self: ('prop', type(self).__name__))",
              "classmethod(lambda k, *a: ('cls', k.__name__, len(a)))", "staticmethod(lambda *a: ('st', len(a)))", "Data()", "Getter()", "Callee()", "functools.partial(lambda *a: a, 7)", "A0", "object()", "'abc'.index", "[].append", "(1).__add__"])
print("import functools")
print("""class Data:
    def __get__(self, o, t=None): return ("data", type(o).__name__)
    def __set__(self, o, v): log.append(("set", type(v).__name__))
class Getter:
    def __get__(self, o, t=None): return ("get", type(o).__name__, t.__name__)
class Callee:
    def __call__(self, *a): return ("callee", len(a))
log = []""")
k = R.randrange(3, 6)
for i in range(k):
    bases = sorted(set(R.sample(range(i), R.randrange(0, min(i, 2) + 1))), reverse=True) if i else []
    print(f"class A{i}({', '.join('A%d' % b for b in bases)}):")
    if R.random() < .12: print("    __slots__ = ('a', 'q')") if not bases and R.random() < .5 else print("    z = 1")
    for m in R.sample(names, R.randrange(0, 4)):
        if m == "a" and R.random() < .3: continue
        print(f"    {m} = {value()}") if R.random() < .6 else print(f"    def {m}(self, *a): return ('{m}{i}', type(self).__name__, len(a))")
    if R.random() < .25: print("    def __init__(self): self.%s = %s" % (c(names), value()))
    if R.random() < .1: print("    def __getattr__(self, n): return ('missing', n)")
    if R.random() < .06: print("    def __getattribute__(self, n): return object.__getattribute__(self, n)")
    if R.random() < .06: print("    def __setattr__(self, n, v): object.__setattr__(self, n, v)")
    print("    pass")
for m in names:
    print(f"def get_{m}(o): return o.{m}\ndef call_{m}(o): return o.{m}()\ndef call1_{m}(o, x): return o.{m}(x)\ndef set_{m}(o, v): o.{m} = v\ndef del_{m}(o): del o.{m}\ndef aug_{m}(o): o.{m} += 1")
print("""def show(f, *a):
    try: r = f(*a)
    except Exception as e: r = type(e).__name__, str(e).replace("types.", "")
    if type(r) is tuple or type(r) in (int, float, str, bool, type(None), list): r = repr(r)
    else: r = getattr(r, "__name__", type(r).__name__)
    print(f.__name__, r if "0x" not in r and "object at" not in r else "...", len(log))
def new(k):
    try: return k()
    except Exception as e: print(type(e).__name__); return Callee()
o = [new(k) for k in (%s)] + [new(A0), new(A%d)]""" % (", ".join("A%d" % i for i in range(k)) + ",", k - 1))
print("import math, types\no += [A0, A1, A2, math, types.SimpleNamespace(a=len, f=lambda *a: a), 5, 'text', [1]]")
total = k + 2 + 8
for i in range(n):
    m, x = c(names), R.randrange(total); q = R.random()
    if q < .2: print(f"for x in o[{R.randrange(total)}:]: show(get_{m}, x)")
    elif q < .4: print(f"for x in o[:{R.randrange(total)}]: show(call_{m}, x)")
    elif q < .5: print(f"for x in o[{x}], o[{R.randrange(total)}], o[{x}]: show(call1_{m}, x, {c(['1', 'None', 'o'])})")
    elif q < .65: print(f"show(set_{m}, o[{R.randrange(k + 2)}], {value()})")
    elif q < .72: print(f"show(set_{m}, A{R.randrange(k)}, {value()})")
    elif q < .8: print(f"show(del_{m}, o[{R.randrange(k + 2)}])")
    elif q < .84: print(f"show(del_{m}, A{R.randrange(k)})")
    elif q < .9: print(f"for x in o[{x}], o[{x}], o[{R.randrange(total)}]: show(aug_{m}, x)")
    elif q < .94: print(f"show(setattr, o[{R.randrange(k + 2)}], '__class__', A{R.randrange(k)})")
    elif q < .97: print(f"show(lambda: sorted(vars(o[{R.randrange(k + 2)}])))")
    else: print(f"show(lambda: vars(o[{R.randrange(k + 2)}]).update({m}={value()}))")
