import statistics as s, textwrap, copy, contextlib, pprint, fractions, calendar, string, operator, bisect, heapq, csv, io, itertools, functools, collections
d = [1, 2, 2, 3, 4, 7, 9]
print(s.mean(d), s.median(d), s.mode(d), s.stdev(d), s.variance(d), s.pstdev(d), s.pvariance(d), s.median_low(d), s.median_high(d), s.multimode([1,1,2,2]), s.fmean(d), s.geometric_mean([1,2,4]), s.harmonic_mean([1,2,4]), s.quantiles(d), s.quantiles(d, n=10))
print(s.mean([1.5, 2.5]), s.mean([1, 2]), s.median([1, 2]), s.median([3, 1]), s.stdev([1.5, 2.5, 4]), s.correlation([1,2,3],[2,4,7]), s.linear_regression([1,2,3],[2,4,7]))
for f in [lambda: s.mean([]), lambda: s.median([]), lambda: s.stdev([1]), lambda: s.mode([])]:
    try: print(f())
    except s.StatisticsError as e: print(e)
t = "The quick brown fox jumped over the lazy dog and then went home to have a nice long sleep in its bed."
print(textwrap.wrap(t, 30)); print(textwrap.fill(t, 40, initial_indent='* ', subsequent_indent='  ')); print(textwrap.shorten(t, 40), textwrap.shorten(t, 30, placeholder='...'))
print(repr(textwrap.dedent("""\
    hello
      there
    you
""")), textwrap.indent('a\nb\n\nc', '> '), textwrap.wrap('a verylongwordindeedthatdoesnotfit x', 10), textwrap.wrap('well-known hy-phen-ated words', 8), textwrap.wrap(''))
a = [1, [2, 3], {'x': [4]}]; b = copy.copy(a); c = copy.deepcopy(a); a[1].append(9); a[2]['x'].append(5); print(b, c)
class Q:
    def __init__(self): self.l = [1]; self.me = self
q = Q(); r = copy.deepcopy(q); q.l.append(2); print(r.l, r.me is r, r is not q, copy.copy(q).l is q.l)
@contextlib.contextmanager
def cm(x):
    print('in', x)
    try: yield x * 2
    except ValueError as e: print('caught', e)
    finally: print('out')
with cm(4) as y: print(y)
with cm(1): raise ValueError('boo')
with contextlib.suppress(KeyError): {}['x']
f = io.StringIO()
with contextlib.redirect_stdout(f): print('hidden')
print(repr(f.getvalue()))
with contextlib.closing(io.StringIO('x')) as g: pass
print(g.closed)
pprint.pprint({'b': [1, 2, 3], 'a': {'x': 1, 'y': [list(range(20)), list(range(20))]}}); pprint.pprint([1, 2]); pprint.pprint({'name': 'x' * 50, 'other': 'y' * 50}, width=60); print(pprint.pformat({3: 1, 1: 2}))
F = fractions.Fraction; print(F(1, 3) + F(1, 6), F('0.25'), F(0.5), F(3), repr(F(6, 4)), F(1, 3) * 3 == 1, float(F(1, 4)), F(7, 2) // 1, round(F(7, 2)), F(3.14159).limit_denominator(100), F('3/4'), -F(1,2), F(1,2) < 0.6, F(1,2) ** 2, 1 / F(1, 3), F(5,3) % 1, int(F(7,2)))
print(calendar.month(2024, 2)); print(calendar.isleap(2024), calendar.monthrange(2024, 2)[1], calendar.day_name[0], calendar.month_name[5], calendar.month_abbr[2], calendar.monthcalendar(2024, 2), calendar.leapdays(2000, 2024), calendar.weekday(2024, 1, 1))
print(calendar.calendar(2024)[:300])
print(string.ascii_letters, string.digits, string.punctuation, string.hexdigits, repr(string.whitespace), string.capwords('hello big  world'), string.Template('$who likes ${what}, $$5').substitute(who='tim', what='kung'), string.Template('$a $b').safe_substitute(a=1))
try: string.Template('$a $b').substitute(a=1)
except KeyError as e: print('KeyError', e)
l = [1, 3, 3, 5]; print(bisect.bisect(l, 3), bisect.bisect_left(l, 3), bisect.bisect_right(l, 9)); bisect.insort(l, 4); print(l)
h = [5, 1, 4, 2]; heapq.heapify(h); print(h, heapq.heappop(h), h, heapq.heappush(h, 0), h, heapq.nlargest(2, h), heapq.nsmallest(2, h), heapq.heappushpop(h, 3), heapq.heapreplace(h, 7), h, list(heapq.merge([1, 4], [2, 3])))
r = csv.reader(io.StringIO('a,b,c\n1,"x, y","he said ""hi"""\n')); print(list(r))
o = io.StringIO(); w = csv.writer(o); w.writerow(['a', 1, 'x,y', 'q"q', None, 1.5]); w.writerows([[1, 2], [3, 4]]); print(repr(o.getvalue()))
dr = csv.DictReader(io.StringIO('name,age\nBob,5\nAnn,6\n')); print(dr.fieldnames, list(dr))
o = io.StringIO(); dw = csv.DictWriter(o, fieldnames=['a', 'b']); dw.writeheader(); dw.writerow({'a': 1, 'b': 2}); print(repr(o.getvalue())); print(list(csv.reader(['a;b;c'], delimiter=';')))
print(operator.add(1, 2), operator.itemgetter(1)([5, 6]), operator.itemgetter(0, 2)('abc'), operator.attrgetter('real')(5), operator.methodcaller('upper')('x'), operator.mul(3, 4), operator.contains([1], 1), operator.neg(3), operator.truediv(1, 2))
