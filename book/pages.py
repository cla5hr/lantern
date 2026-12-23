# On which page does each link of the PDF end?  python book/pages.py FILE.pdf -> {"id": page, ..., "_count": pages, "_fill": [...]}
import json, sys, re
import pymupdf
d = pymupdf.open(sys.argv[1]); out = {'_count': len(d)}
names = d.resolve_names()
for k, v in names.items():
    if v.get('page', -1) >= 0: out[k.lstrip('#')] = v['page'] + 1
# how far down each page is filled, 0 to 1 (the footer does not count)
top, end = 24 * 72 / 25.4, 272 * 72 / 25.4
out['_fill'] = [round(max([0] + [(b[3] - top) / (end - top) for b in p.get_text('blocks') if b[3] < end + 2]), 2) for p in d]
print(json.dumps(out))
