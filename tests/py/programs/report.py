# the kind of thing written at work: csv, json, files, reports
import csv, io, json, datetime, collections, statistics, re, os, pathlib, shutil, glob, random, math, itertools, sys
random.seed(42)
rows = [{"id": i, "day": (datetime.date(2024, 1, 1) + datetime.timedelta(days=random.randrange(90))).isoformat(), "shop": random.choice(["North", "South, old", 'The "Hut"']), "amount": round(random.uniform(1, 500), 2), "note": random.choice(["", "a\nb", "ok"])} for i in range(40)]
os.makedirs("work/sub", exist_ok=True)
with open("work/sales.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print(open("work/sales.csv", newline="").read()[:400].replace("\r\n", "\\r\\n\n"))
with open("work/sales.csv", newline="") as f: back = [dict(r, id=int(r["id"]), amount=float(r["amount"])) for r in csv.DictReader(f)]
print(back == rows, len(back))
by = collections.defaultdict(list)
for r in back: by[r["shop"], r["day"][:7]].append(r["amount"])
print(f"{'shop':<12}|{'month':^9}|{'n':>3}|{'sum':>10}|{'median':>8}"); print("-" * 47)
for (s, m), v in sorted(by.items()): print(f"{s:<12}|{m:^9}|{len(v):>3}|{math.fsum(v):>10,.2f}|{statistics.median(v):>8.2f}")
p = pathlib.Path("work"); (p / "sub" / "a.txt").write_text("höhe\n"); (p / "b.json").write_text(json.dumps({"rows": rows[:2], "x": [1.0, 1e100, None, True, "é\n\t\"\\", {}, []]}, ensure_ascii=False))
print(sorted(str(q).replace(os.sep, "/") for q in p.rglob("*")), (p / "sub/a.txt").read_text(), p.name, (p / "b.json").suffix, (p / "b.json").stem, (p / "nope").exists(), p.is_dir(), [x.name for x in sorted(p.glob("*.csv"))])
j = json.loads((p / "b.json").read_text()); print(j["x"], j["rows"][1] == rows[1]); print(json.dumps({"b": 1, "a": [1, {"z": None}]}, indent=1), json.dumps([1, 2], separators=(",", ":")), json.dumps("é"), json.dumps({1: 2, None: 3}))
for bad in ['{"a": }', '[1, 2', '{"a" 1}', 'nul', '"abc', '{"a":1,}', '[1] x', '']:
    try: json.loads(bad)
    except json.JSONDecodeError as e: print(repr(bad), e, e.pos, e.lineno)
try: json.dumps({1, 2})
except TypeError as e: print(e)
class E(json.JSONEncoder):
    def default(self, o): return sorted(o) if isinstance(o, set) else o.isoformat() if hasattr(o, "isoformat") else super().default(o)
print(json.dumps({"s": {3, 1}, "d": datetime.date(2020, 1, 2)}, cls=E), json.loads('{"a": 1.5}', parse_float=str), json.loads("[1]", object_hook=lambda d: d))
shutil.copy("work/b.json", "work/c.json"); os.rename("work/c.json", "work/d.json"); print(sorted(os.listdir("work")), os.path.getsize("work/d.json") == os.path.getsize("work/b.json"), sorted(x.replace(os.sep, "/") for x in glob.glob("work/*.json")))
for d, ds, fs in sorted(os.walk("work")): print(d.replace(os.sep, "/"), sorted(ds), sorted(fs))
shutil.rmtree("work"); print(os.path.exists("work"))
log = """2024-03-01 12:00:01 ERROR db: timeout after 30s
2024-03-01 12:00:05 INFO web: GET /index.html 200
2024-03-01 12:01:00 WARN db: slow query (1.52s)
garbage
2024-03-02 00:00:00 ERROR web: 500 on /pay?id=7&x=%20"""
P = re.compile(r"^(?P<ts>\S+ \S+) (?P<lvl>[A-Z]+) (?P<src>\w+): (?P<msg>.*)$", re.M)
for m in P.finditer(log): t = datetime.datetime.fromisoformat(m["ts"]); print(t.strftime("%d.%m. %I:%M %p"), m["lvl"].ljust(5), m["src"], re.findall(r"\d+(?:\.\d+)?", m["msg"]))
print(collections.Counter(m["lvl"] for m in P.finditer(log)), re.sub(r"(\d+)", lambda m: str(int(m[1]) * 2), "a1b22"), re.split(r"(\W)", "a,b;c"), re.search(r"(?i)ERROR (?!db)(\w+)", log)[1], re.sub(r"(?P<x>a)(?P<y>b)?", r"<\g<x>\g<y>>", "abaa"), re.escape("a.b*c"), re.findall(r"(a)(b)?", "abaa"), re.match(r"(?:(\w)\1)+", "aabbc").group(), re.findall(r"(?<=\$)\d+", "$12 $5 7"), bool(re.search(r"^\s*$", "a\n\nb", re.M)), re.compile("a|b", re.I).pattern, re.subn("a", "b", "banana", count=2))
sys.exit("bye")
