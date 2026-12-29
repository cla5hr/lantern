# random programs: every line prints one result or the exception
import random, sys
seed, n = int(sys.argv[1]), int(sys.argv[2])
R = random.Random(seed); c = R.choice
INTS = ['0','1','-1','2','3','5','7','10','-7','255','-256','1000','2**31','-2**31','2**32','2**63-1','-2**64','10**20','-10**20','3**50','7**77','10**40+7','-(3**80)','12345678901234567890','2**200','True','False', '65','97','128512']
FLTS = ['0.0','-0.0','1.0','0.1','-0.5','1.5','2.5','3.14159','1e10','1e16','1e17','1e22','1e23','1e-5','1e-4','1.7976931348623157e308','5e-324','float("inf")','float("-inf")','float("nan")','123456.789','-9.99','1e100','0.30000000000000004','2.675','1234567.0']
STRS = ["''","'a'","'abc'","'Hello World'","'hello world foo'","'  pad  '","'a,b,,c'","'AbC'","'123'","'-12'","'12.5'","'\\n'","'a\\tb\\nc'","'é'","'ß'","'ÀÉ'","'日本語'","'😀x'","'xxxyxxx'","'title case'","\"it's\"","'\"q\"'","'\\x00\\x7f'","'aaa'","'abcabcabc'","'%d %s'","'{} {}'","'0x1F'","'_a1'","'ǆ'","'İ'","'\\u200b'","'a b\\tc\\n'","'١٢'","'½'"]
BYTS = ["b''","b'a'","b'abc'","b'a,b'","b'\\x00\\xff'","b' x '","bytes(3)","bytes([65,66])", "bytearray(b'xy')"]
def ident(): return c('abcxyz')
def I(d): 
    if d <= 0 or R.random() < .4: return c(INTS)
    k = R.randrange(12)
    if k < 6: return f"({I(d-1)} {c(['+','-','*','//','%','&','|','^'])} {I(d-1)})"
    if k == 6: return f"({I(d-1)} {c(['<<','>>'])} {R.randrange(0, 90)})"
    if k == 7: return f"({c(['-','~','+'])}{I(d-1)})"
    if k == 8: return f"(({I(d-1)}) ** {R.randrange(0, 12)})"
    if k == 9: return f"{c(['abs','int','bin','hex','oct','len','hash','str','repr','bool','float'])}({I(d-1)})"
    if k == 10: return f"pow({I(d-1)}, {R.randrange(0,50)}, {I(d-1)})"
    return f"divmod({I(d-1)}, {I(d-1)})[{R.randrange(2)}]"
def F(d):
    if d <= 0 or R.random() < .4: return c(FLTS)
    k = R.randrange(8)
    if k < 4: return f"({c([F,I,F])(d-1)} {c(['+','-','*','/','//','%'])} {F(d-1)})"
    if k == 4: return f"({I(d-1)} / {I(d-1)})"
    if k == 5: return f"round({F(d-1)}{c(['', ', 2', ', 0', ', -1', ', 5'])})"
    if k == 6: return f"{c(['abs','float','int','repr','str'])}({F(d-1)})"
    return f"({F(d-1)}).{c(['is_integer()','as_integer_ratio()','hex()','conjugate()','real','__floor__()'])}"
def small(): return c(['0','1','2','3','-1','-2','5','10','-10','None'])
def sl(): return c([f"[{small()}]", f"[{small()}:]", f"[:{small()}]", f"[{small()}:{small()}]", f"[{small()}:{small()}:{small()}]", f"[::{small()}]"])
def S(d):
    if d <= 0 or R.random() < .3: return c(STRS)
    k = R.randrange(14)
    if k == 0: return f"({S(d-1)} + {S(d-1)})"
    if k == 1: return f"({S(d-1)} * {R.randrange(-1,5)})"
    if k == 2: return S(d-1) + sl()
    if k < 9:
        m = c(['upper()','lower()','title()','capitalize()','swapcase()','casefold()','strip()','lstrip()','rstrip()','split()','rsplit()','splitlines()','splitlines(True)','isalpha()','isdigit()','isalnum()','isspace()','isupper()','islower()','istitle()','isidentifier()','isnumeric()','isdecimal()','isprintable()','isascii()','encode()','__len__()','expandtabs()','expandtabs(4)',
          f"strip({c(STRS)})", f"split({c(STRS)})", f"split({c(STRS)}, {R.randrange(-1,3)})", f"rsplit({c(STRS)}, {R.randrange(-1,3)})", f"partition({c(STRS)})", f"rpartition({c(STRS)})", f"replace({c(STRS)}, {c(STRS)})", f"replace({c(STRS)}, {c(STRS)}, {R.randrange(-1,3)})", f"find({c(STRS)})", f"rfind({c(STRS)}, {small()})", f"index({c(STRS)})", f"count({c(STRS)})", f"count({c(STRS)}, {small()}, {small()})", f"startswith({c(STRS)})", f"endswith({c(STRS)})", f"startswith(({c(STRS)}, {c(STRS)}), {small()})",
          f"center({R.randrange(0,20)})", f"center({R.randrange(0,20)}, '*')", f"ljust({R.randrange(0,20)}, {c(STRS)})", f"rjust({R.randrange(0,20)})", f"zfill({R.randrange(0,12)})", f"join({L(1)})", f"removeprefix({c(STRS)})", f"removesuffix({c(STRS)})", "encode('latin-1')", "encode('ascii', 'replace')", f"translate(str.maketrans('abc', 'xyz'))", f"format({V(1)}, {V(1)})", "foo()", "upper(1)", "split(sep=',')", "splitlines(keepends=True)"])
        return f"{S(d-1)}.{m}"
    if k == 9: return f"{c(['repr','ascii','len','str','sorted','list','set','ord','int','float','hash and bool','reversed and list','tuple'])}({S(d-1)})"
    if k == 10: return f"format({V(1)}, {spec()!r})"
    if k == 11: return f"({pct()!r} % {c([V(1), '(' + V(1) + ',)', '(' + V(1) + ', ' + V(1) + ')'])})"
    if k == 12: return "f'" + c(['', 'a', '{{']) + "{" + V(0).replace("''", "0").replace("'", "\"").replace("\\","") + c(['', '!r', '!s', '!a']) + ":" + spec().replace("'", '').replace('{', '{{').replace('}','}}') + "}'"
    return f"({S(d-1)} {c(['<','==','in','not in','!=','>='])} {S(d-1)})"
def spec():
    s = ''
    if R.random() < .3: s += c(['*','0','x','é','_',''])
    if s or R.random() < .3: s += c('<>^=')
    if R.random() < .3: s += c('+- ')
    if R.random() < .05: s += 'z'
    if R.random() < .15: s += '#'
    if R.random() < .15: s += '0'
    if R.random() < .5: s += str(R.randrange(1, 25))
    if R.random() < .2: s += c(',_')
    if R.random() < .4: s += '.' + str(R.randrange(0, 20))
    if R.random() < .7: s += c(['d','f','g','e','s','x','X','b','o','n','%','G','E','F','c','r'])
    return s
def pct():
    s = ''
    for i in range(R.randrange(1, 3)):
        s += c(['', 'v=', '%% ']) + '%' + c(['', '', '-', '0', '+', ' ', '#', '-0']) + c(['', '', '5', '12', '*']) + c(['', '', '.2', '.0', '.10']) + c('dsrfgexXoicGEa%qu')
    return s
def L(d):
    if d <= 0 or R.random() < .4: return c(['[]','[1, 2, 3]',"['a', 'b']",'[3, 1, 2]','[1, 2.5, True]','list(range(10))','[[1], [2]]',"['x', 1]",'(1, 2)','(5,)','()','range(5)','range(10, 0, -3)',"{1, 2}","{'k': 1}", "{'a': 1, 'b': [2]}", '[None]', "'str'", 'set()', 'frozenset([1])', "[float('nan')]", '{1: 2, 3: 4}'])
    k = R.randrange(12)
    if k == 0: return f"({L(d-1)} + {L(d-1)})"
    if k == 1: return f"({L(d-1)} * {R.randrange(-1,4)})"
    if k == 2: return L(d-1) + sl()
    if k == 3: return f"{c(['sorted','list','tuple','set','sum','max','min','len','any','all','dict','frozenset','enumerate and list','reversed and list','repr','str','bool','iter and list'])}({L(d-1)})"
    if k == 4: return f"[{V(d-1)} for x in {L(d-1)}]"
    if k == 5: return f"sorted({L(d-1)}, reverse=True)"
    if k == 6: return f"({V(d-1)} in {L(d-1)})"
    if k == 7: return f"({L(d-1)} {c(['==','<','!=','>','&','|','-','^','is'])} {L(d-1)})"
    if k == 8: return f"list(zip({L(d-1)}, {L(d-1)}))"
    if k == 9: return f"{{{V(d-1)}: {V(d-1)} for x in {L(d-1)}}}"
    if k == 10: return f"{L(d-1)}.{c(['index(1)','count(1)','copy()','keys()','items()','values()','get(1)','pop()','union([1])','issubset({1,2,3})','append(1)','start','sort()','nope'])}"
    return f"[{V(d-1)}, *{L(d-1)}]"
def B(d):
    if d <= 0 or R.random() < .4: return c(BYTS)
    k = R.randrange(6)
    if k == 0: return f"({B(d-1)} + {B(d-1)})"
    if k == 1: return B(d-1) + sl()
    if k == 2: return f"{B(d-1)}.{c(['decode()','hex()','upper()','split()','strip()','find(b\"a\")','replace(b\"a\", b\"zz\")','startswith(b\"a\")','isalpha()','count(97)','join([b\"1\", b\"2\"])','center(9)','title()','splitlines()'])}"
    if k == 3: return f"{c(['list','len','bytes','repr','sorted','sum','bytearray','str','hash and bool'])}({B(d-1)})"
    if k == 4: return f"({B(d-1)} {c(['==','<','in'])} {B(d-1)})"
    return f"int.from_bytes({B(d-1)}, {c(['\"big\"','\"little\"'])})"
def V(d): return c([I, I, F, S, S, L, B, lambda d: c(['None', 'True', '...', 'int', 'len', 'NotImplemented'])])(d)
def E(d):
    k = R.randrange(24)
    if k < 5: return I(d)
    if k < 8: return F(d)
    if k < 14: return S(d)
    if k < 18: return L(d)
    if k < 20: return B(d)
    if k == 20: return f"({V(d-1)} {c(['+','-','*','/','%','//','+','&','<','==','@','and','or','<=','is not'])} {V(d-1)})"
    if k == 21: return f"{c(['int','float','str','bool','repr','abs','round','hash and repr','type','len','list','tuple','ord','chr','bin','hex','iter and type','sum','max','min','any','bytes','format','divmod','callable','range','sorted','isinstance','all'])}({c([V(d-1), V(d-1) + ', ' + V(d-1)])})"
    if k == 22: return f"({V(d-1)} if {V(d-1)} else {V(d-1)})"
    return f"({V(d-1)} {c(['<','==','>='])} {V(d-1)} {c(['<','!=','<='])} {V(d-1)})"
print("import warnings; warnings.simplefilter('ignore')\nx = 3\ndef t(f):\n    try:\n        r = f()\n        r = repr(sorted(r, key=repr) if type(r) in (set, frozenset) else r)\n    except Exception as e: r = type(e).__name__ + ': ' + str(e)\n    print(ascii(r[:300]))")
def ok(e):
    try: compile(e, "x", "eval"); return True
    except SyntaxError: return False
import warnings; warnings.simplefilter("ignore")
i = 0
while i < n:
    e = E(3)
    if ok(e): print(f"t(lambda: {e})"); i += 1
