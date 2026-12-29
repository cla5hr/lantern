"""Random things nobody should guess"""
from random import choice, randrange as _r, getrandbits as randbits
from os import urandom as _u
def randbelow(n):
    if n <= 0: raise ValueError("Upper bound must be positive.")
    return int.from_bytes(_u(n.bit_length() // 8 + 8), "big") % n
def token_bytes(n=None): return _u(32 if n is None else n)
def token_hex(n=None): return token_bytes(n).hex()
def token_urlsafe(n=None):
    a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    b = token_bytes(n)
    v = int.from_bytes(b, "big") << (-len(b) * 8 % 6)
    k = (len(b) * 8 + 5) // 6
    return "".join(a[v >> 6 * i & 63] for i in range(k - 1, -1, -1))
def compare_digest(a, b): return a == b
