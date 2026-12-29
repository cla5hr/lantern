for src in ("b[1:2] = b'xyz'", "b[:] = [1,2]", "b[::2] = b'zz'", "b[::2] = b'zzz'", "b[1:3] = 'ab'", "b[1:3] = [300]", "b[1:3]=['a']", "b[5:9]=b'!'", "b[2:1]=b'!'", "b[1:3]=b", "del b[1:3]", "del b[::2]", "del b[0]", "del b[9]", "b[0] = 300", "b[9]=1", "b['a']=1", "b[0]='a'", "del b['a']", "b[1:2]=(5,6)", "b[::-1]=b'wxyz'", "del b[:]", "b += b'q'", "b *= 2", "b[::2]=5", "b[::2]='ab'"):
    b = bytearray(b'abcd')
    try: exec(src); print(src, b)
    except Exception as e: print(src, type(e).__name__, e)
b = bytearray(b'hello'); b.append(33); b.extend(b'??'); b.extend([1]); print(b, b.pop(), b.pop(0), b); b.insert(1, 65); b.reverse(); print(b); b.remove(65); print(b, b.copy() == b); b.clear(); print(b)
for f in (lambda: bytearray().pop(), lambda: bytearray(b'a').pop(5), lambda: bytearray(b'a').remove(5), lambda: bytearray(b'a').append(256), lambda: bytearray(b'a').append('a'), lambda: bytearray(b'a').extend('a'), lambda: bytearray(b'a').extend(5), lambda: b'abc'.__setitem__):
    try: print(f())
    except Exception as e: print(type(e).__name__, e)
b = bytearray(b'ab'); c = b; b += bytes(b); b += b""; b *= 3; c *= 0; print(b, c, b is c); b += b'x'; print(b * 3, 2 * b, b * 0, b); b = bytearray(b'ab'); b *= 1; b[0] = 65; print(b)
b = bytearray()
for i in range(100000): b.append(i & 255)
print(len(b), sum(b), b[:5], b[-3:], b == bytes(b)); 
for i in range(1000): b.pop(0)
print(b[:3], len(b)); b[2:4] = b[:]; print(len(b)); x = bytearray(b'q'); print(b.count(b'\x05'), x in [b'q'], x == b'q'); x[0] = 114; print(x == b'q', x in {b'r': 1} if 0 else 0)
for b in ([1,2,3], [], bytearray(b'abc')):
    for f in ("b[:1] = True", "b[::1] = 5", "b[::2]=5", "b[0:0]=None", "b[5:]=3"):
        try: exec(f)
        except Exception as e: print(f, type(b), e)
class L(list): pass
b=L([1])
try: b[:1] = True
except Exception as e: print(e)
