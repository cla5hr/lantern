"""python -m NAME"""
def run(name):
    import sys
    m = sys.modules["__main__"].__dict__
    if name in ("json.tool", "json"):
        import json
        print(json.dumps(json.load(open(sys.argv[1]) if len(sys.argv) > 1 else sys.stdin), indent=4, ensure_ascii=False))
        return
    if name == "calendar":
        import calendar, time
        a = [int(x) for x in sys.argv[1:]]
        print(calendar.calendar(a[0] if a else time.localtime()[0]) if len(a) < 2 else calendar.month(*a), end="")
        return
    for p in sys.path:
        f = (p + "/" if p else "") + name.replace(".", "/") + ".py"
        try:
            with open(f, encoding="utf-8") as h: text = h.read()
        except OSError: continue
        sys.argv[0] = m["__file__"] = f
        exec(compile(text, f, "exec"), m)
        return
    __import__(name)
