# random whole programs: statements, functions, classes, exceptions, generators. Every variable is printed at the end of each part
import random, sys
seed, n = int(sys.argv[1]), int(sys.argv[2])
R = random.Random(seed); c = R.choice; r = R.randrange
out = []
class Ctx:
    def __init__(s, fn=False, loop=0, gen=False): s.vars = ['a', 'b', 'c']; s.fn = fn; s.loop = loop; s.gen = gen
def num(): return str(r(-5, 20))
def ex(x, d=2):
    if d <= 0 or R.random() < .25: return c([num(), num(), c(x.vars), c(x.vars), c(x.vars), repr(c(['x', 'ab', 'foo'])), 'None', 'True', '1.5', '[]', '[1, 2]', '(1, 2)', "{'k': 1}", '{1}'])
    k = r(22)
    if k < 6: return f"({ex(x, d-1)} {c(['+', '-', '*', '//', '%', '&', '|', '^'])} {ex(x, d-1)})"
    if k < 8: return f"({ex(x, d-1)} {c(['<', '>', '==', '!=', '<=', 'in', 'is', 'is not', 'not in'])} {ex(x, d-1)})"
    if k == 8: return f"({ex(x, d-1)} {c(['and', 'or'])} {ex(x, d-1)})"
    if k == 9: return f"(not {ex(x, d-1)})"
    if k == 10: return f"({ex(x, d-1)} if {ex(x, d-1)} else {ex(x, d-1)})"
    if k == 11: return f"[{ex(x, d-1)}, {ex(x, d-1)}]"
    if k == 12: return f"{ex(x, d-1)}[{c([num(), num(), ':2', '1:', '::-1', ex(x, d-1)])}]"
    if k == 13: return f"[{ex(x, d-1)} for {c('ijk')} in range({r(1, 5)}){c(['', f' if {ex(x, 1)}'])}]"
    if k == 14: return f"(lambda {c(['q', 'q=1', '*q', '**q', 'q, w=2'])}: {ex(x, d-1)})({c(['', '1', '1, 2', 'q=3', '*[1, 2]'])})"
    if k == 15: return f"{c(['len', 'str', 'repr', 'int', 'bool', 'list', 'tuple', 'sum', 'max', 'min', 'sorted', 'type', 'abs', 'any', 'all', 'enumerate', 'dict', 'set'])}({ex(x, d-1)})"
    if k == 16: return f"f'{{{c(x.vars)}}}-{{{c(x.vars)}!r:>{r(1, 9)}}}'"
    if k == 17: return f"{{{ex(x, d-1)}: {ex(x, d-1)}, **{c(['{}', 'dict(z=1)', ex(x, 0)])}}}"
    if k == 18: return f"({c('uvw')} := {ex(x, d-1)})"
    if k == 19: return f"({ex(x, d-1)}).{c(['append(1)', 'upper()', 'keys()', 'count(1)', 'pop()', 'copy()', 'nope', 'real', 'extend([7])', 'get(1, 2)', 'add(5)', 'index(1)', 'sort()', 'update({3: 4})'])}"
    if k == 20: return f"f{r(3)}({c(['', ex(x, d-1), ex(x, d-1) + ', ' + ex(x, 0), 'x=' + ex(x, 0), 'y=1, x=2', '*' + ex(x, 0), '**' + ex(x, 0)])})"
    return f"C{r(2)}({c(['', ex(x, d-1)])}){c(['', '.v', '.m()', '.m(1)', '.p', '.s()', '.w', '[1]', ' + 1', ' == 1', '.k()'])}"
def tgt(x):
    k = r(12)
    if k < 6: return c('abcde')
    if k == 6: return f"{c('abc')}[{c(['0', '-1', '1', repr('k'), ':1', '5'])}]"
    if k == 7: return f"{c('ab')}, {c('cd')}"
    if k == 8: return f"{c('ab')}, *{c('cd')}"
    if k == 9: return f"[{c('ab')}, ({c('cd')}, e)]"
    if k == 10: return f"{c('abc')}.v"
    return f"{c('ab')} = {c('cd')}"
def block(x, ind, d, k=None):
    for i in range(k or r(1, 4)): stmt(x, ind, d)
def P(ind, s): out.append('    ' * ind + s)
def stmt(x, ind, d):
    k = r(30)
    if len(out) - mark > 250: k = 0
    if k < 8 or d <= 0: P(ind, f"{tgt(x)} = {ex(x)}"); return
    if k < 11: P(ind, f"{c(['a', 'b', 'c', 'a[0]'])} {c(['+=', '-=', '*=', '//=', '|=', '%='])} {ex(x, 1)}"); return
    if k < 13: P(ind, f"show({ex(x)}, {ex(x, 1)})"); return
    if k < 16:
        P(ind, f"if {ex(x)}:"); block(x, ind + 1, d - 1)
        if R.random() < .3: P(ind, f"elif {ex(x)}:"); block(x, ind + 1, d - 1)
        if R.random() < .4: P(ind, "else:"); block(x, ind + 1, d - 1)
        return
    if k < 19:
        P(ind, f"for {c(['i', 'a', 'i, j', 'b'])} in {c([f'range({r(1, 6)})', ex(x), 'enumerate([5, 6])', 'zip([1, 2], ' + repr('ab') + ')', 'g0(3)', 'g1()'])}:")
        l = x.loop; x.loop = 1; block(x, ind + 1, d - 1); x.loop = l
        if R.random() < .2: P(ind, "else:"); block(x, ind + 1, d - 1)
        return
    if k == 19:
        P(ind, f"n{ind} = {r(1, 5)}"); P(ind, f"while n{ind} > 0:"); P(ind + 1, f"n{ind} -= 1"); l = x.loop; x.loop = 1; block(x, ind + 1, d - 1); x.loop = l; return
    if k < 24:
        P(ind, "try:"); block(x, ind + 1, d - 1); h = r(4)
        if h: P(ind, f"except {c(['TypeError', 'ValueError', '(KeyError, IndexError)', 'Exception', 'AttributeError', 'ZeroDivisionError'])}{c(['', ' as e'])}:"); block(x, ind + 1, d - 1)
        if h == 2: P(ind, "except Exception as z:"); P(ind + 1, "show(type(z).__name__, z)")
        if h == 3: P(ind, "else:"); block(x, ind + 1, d - 1)
        if h == 0 or R.random() < .3: P(ind, "finally:"); l = x.loop; x.loop = 0; block(x, ind + 1, d - 1); x.loop = l
        return
    if k == 24: P(ind, f"raise {c(['ValueError', 'TypeError', 'KeyError'])}({ex(x, 1)}){c(['', ' from None', ' from OSError(1)'])}" if R.random() < .5 else f"assert {ex(x)}, {ex(x, 1)}"); return
    if k == 25 and x.loop: P(ind, c(['break', 'continue'])); return
    if k == 26 and x.fn: P(ind, f"return {ex(x)}"); return
    if k == 27 and x.gen: P(ind, c([f"yield {ex(x, 1)}", f"a = yield {ex(x, 1)}", "yield from [1, 2]"])); return
    if k == 28: P(ind, f"with M({ex(x, 1)}) as {c('ab')}:"); block(x, ind + 1, d - 1); return
    if k == 29: P(ind, f"del {c(['a', 'b[0]', 'c', 'e'])}"); return
    P(ind, f"{c('abc')} = {ex(x)}")
P(0, '''import re, warnings
warnings.simplefilter('ignore')
def clean(s): return re.sub(r'0x[0-9a-fA-F]+', '0x', s)
def show(*q): print(ascii(clean(' '.join(map(repr, q))))[:300])
def tb():
    import traceback; T = re.sub(r'~\^+~', '~^~', traceback.format_exc()); print(ascii(clean(re.sub(r'File ".*?([^\\\\/"]*)"', r'\1', T))))
class M:
    def __init__(self, v): self.v = v
    def __enter__(self): show('in', self.v); return self.v
    def __exit__(self, t, v, tb): show('out', t); return t is KeyError''')
import warnings; warnings.simplefilter('ignore')
def good(l):
    try: compile('\n'.join(l), 'x', 'exec'); return True
    except SyntaxError: return False
q = -1
while q + 1 < n:
    q += 1; mark = len(out)
    x = Ctx(True)
    for i in range(3):
        P(0, f"def f{i}({c(['x=1', 'x', '*x', 'x, y=2', '*, x=5', '**x', 'x=1, /, y=3'])}):"); P(1, f"a, b, c = {num()}, {c(['[1, 2, 3]', repr('abc'), '{1: 2}'])}, {c(['x', '1.5', 'None'])}"); y = Ctx(True); 
        if R.random() < .2: P(1, "global u")
        block(y, 1, 2, 4); P(1, f"return {ex(y)}")
    for i in range(2):
        P(0, f"def g{i}(x=2):"); P(1, "a, b, c = x, [1], 'g'"); y = Ctx(True, 0, True); block(y, 1, 2, 3); P(1, "yield a"); block(y, 1, 1, 2)
        P(0, f"class C{i}{c(['', '(C0)' if i else '(list)'])}:"); y = Ctx(); P(1, f"a, b, c = {num()}, {num()}, [3]"); P(1, f"try: w = {ex(y, 1)}\n    except Exception as e: w = type(e)"); P(1, "def __init__(self, v=0): self.v = v")
        P(1, f"def m(self, z=1): a, b, c = self.v, z, self; return {ex(x)}"); P(1, "@property"); P(1, f"def p(self): a = b = c = self.v; return {ex(x)}"); P(1, "@staticmethod"); P(1, f"def s(): return 5")
        if R.random() < .3: P(1, "def __eq__(self, o): return self.v == o")
        if R.random() < .3: P(1, "def __add__(self, o): return self.v + o")
        if R.random() < .3: P(1, "def __getitem__(self, o): return [1, 2, 3][o]")
        if R.random() < .3: P(1, "@classmethod\n    def k(cls): return cls.__name__")
    P(0, f"def t{q}():"); y = Ctx(True); P(1, f"a, b, c = {ex(y, 0) if False else num()}, [4, 5, 6], 'txt'"); 
    for i in range(r(5, 12)): P(1, "try:"); block(y, 2, 3, 1); P(1, "except Exception as err: tb()")
    P(1, "for v in 'abcdei': show(v, locals().get(v))")
    P(0, f"try: t{q}()\nexcept Exception as e: tb()")
    if not good(out[mark:]): del out[mark:]; q -= 1
print('\n'.join(out))
