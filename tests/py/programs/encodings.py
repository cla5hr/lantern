for s in "", "a€😀", "é":
    for e in "utf-16", "utf-16-le", "utf-16-be", "utf-32", "utf_32_le", "UTF-32-BE", "utf-8-sig", "utf8":
        b = s.encode(e); print(e, b, b.decode(e) == s, end="; ")
    print()
for b, e in (b"a", "utf-16"), (b"\x00\xd8", "utf-16-le"), (b"\x00\xd8a\x00", "utf-16-le"), (b"\x00\xdc", "utf-16-le"), (b"\xfe\xff\x00a", "utf-16"), (b"\xff\xff\xff\xff", "utf-32"), (b"abc", "utf-32-le"), (b"\xef\xbb\xbfhi", "utf-8-sig"), (b"hi", "utf-8-sig"), (b"\xef\xbb\xbfhi", "utf-8"):
    try: print(repr(b.decode(e)))
    except UnicodeDecodeError as x: print(x)
print(str(b"\xe9", "latin-1"), "abc".encode("ascii"), bytes("é", "utf-16-be"))
