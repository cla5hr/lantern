"""Colours as red, green and blue, or as hue, saturation and brightness; all from 0 to 1"""
__all__ = ["rgb_to_yiq", "yiq_to_rgb", "rgb_to_hls", "hls_to_rgb", "rgb_to_hsv", "hsv_to_rgb"]
def _hue(r, g, b, top, span):
    if r == top:
        h = (g - b) / span
    elif g == top:
        h = 2.0 + (b - r) / span
    else:
        h = 4.0 + (r - g) / span
    return h / 6.0 % 1.0
def rgb_to_hsv(r, g, b):
    top, low = max(r, g, b), min(r, g, b)
    if top == low:
        return 0.0, 0.0, top
    return _hue(r, g, b, top, top - low), (top - low) / top, top
def hsv_to_rgb(h, s, v):
    if s == 0.0:
        return v, v, v
    i = int(h * 6.0)
    f = h * 6.0 - i
    p, q, t = v * (1.0 - s), v * (1.0 - s * f), v * (1.0 - s * (1.0 - f))
    return ((v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q))[i % 6]
def rgb_to_hls(r, g, b):
    top, low = max(r, g, b), min(r, g, b)
    l = (top + low) / 2.0
    if top == low:
        return 0.0, l, 0.0
    s = (top - low) / (top + low) if l <= 0.5 else (top - low) / (2.0 - top - low)
    return _hue(r, g, b, top, top - low), l, s
def hls_to_rgb(h, l, s):
    if s == 0.0:
        return l, l, l
    b = l * (1.0 + s) if l <= 0.5 else l + s - l * s
    a = 2.0 * l - b
    def part(h):
        h %= 1.0
        if h < 1 / 6:
            return a + (b - a) * h * 6.0
        if h < 0.5:
            return b
        if h < 2 / 3:
            return a + (b - a) * (2 / 3 - h) * 6.0
        return a
    return part(h + 1 / 3), part(h), part(h - 1 / 3)
def rgb_to_yiq(r, g, b):
    y = 0.30 * r + 0.59 * g + 0.11 * b
    return y, 0.74 * (r - y) - 0.27 * (b - y), 0.48 * (r - y) + 0.41 * (b - y)
def yiq_to_rgb(y, i, q):
    r = y + 0.9468822170900693 * i + 0.6235565819861433 * q
    g = y - 0.27478764629897834 * i - 0.6356910791873801 * q
    b = y - 1.1085450346420322 * i + 1.7090069284064666 * q
    return tuple(min(1.0, max(0.0, x)) for x in (r, g, b))
