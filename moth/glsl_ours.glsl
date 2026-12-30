// Functions every shader may use: sine, powers, looking up colours in a texture. The names with _ and the operators on bits are only for this text; see moth/glsl_code.tlw
float _sin(float x) { float n = floor(x * 0.3183098861837907 + 0.5), r = (x - n * 3.140625) - n * 0.0009676535897932384, z = r * r;
 return r * (1.0 + z * (-0.16666666666666666 + z * (0.008333333333333333 + z * (-0.0001984126984126984 + z * (2.7557319223985893e-6 + z * (-2.505210838544172e-8 + z * (1.6059043836821613e-10 - z * 7.578291294860537e-13))))))) * (1.0 - 2.0 * (n - 2.0 * floor(n * 0.5))); }
float _cos(float x) { return _sin(x + 1.5707963267948966); }
float _tan(float x) { return _sin(x) / _cos(x); }
float _atan(float x) { float a = abs(x); bool v = a > 1.0; a = v ? 1.0 / a : a; bool b = a > 0.2679491924311227; a = b ? (a * 1.7320508075688772 - 1.0) / (a + 1.7320508075688772) : a; float z = a * a;
 float p = a * (1.0 + z * (-0.3333333333333333 + z * (0.2 + z * (-0.14285714285714285 + z * (0.1111111111111111 + z * (-0.09090909090909091 + z * 0.07692307692307693))))));
 p = b ? p + 0.5235987755982989 : p; p = v ? 1.5707963267948966 - p : p; return x < 0.0 ? -p : p; }
float _atan2(float y, float x) { float a = abs(x), b = abs(y); bool s = b > a; float r = s ? a / b : a == 0.0 ? 0.0 : b / a; r = _atan(r); r = s ? 1.5707963267948966 - r : r; r = x < 0.0 ? 3.141592653589793 - r : r; return y < 0.0 ? -r : r; }
float _asin(float x) { return _atan2(x, sqrt(max(1.0 - x * x, 0.0))); }
float _acos(float x) { return 1.5707963267948966 - _asin(x); }
float _exp2(float x) { float c = min(max(x, -1022.0), 1023.0), n = floor(c + 0.5), f = (c - n) * 0.6931471805599453;
 return x < -1022.0 ? 0.0 : (1.0 + f * (1.0 + f * (0.5 + f * (0.16666666666666666 + f * (0.041666666666666664 + f * (0.008333333333333333 + f * (0.001388888888888889 + f * (0.0001984126984126984 + f * 0.0000248015873015873)))))))) * _make(int(n) + 1023 << 20, 0.0); }
float _log2(float x) { int h = _high(x); float m = _make(h & 0xfffff | 0x3ff00000, x); bool b = m > 1.4142135623730951; m = b ? m * 0.5 : m; float s = (m - 1.0) / (m + 1.0), z = s * s;
 return x > 0.0 ? float((h >> 20) - (b ? 1022 : 1023)) + 2.8853900817779268 * s * (1.0 + z * (0.3333333333333333 + z * (0.2 + z * (0.14285714285714285 + z * (0.1111111111111111 + z * 0.09090909090909091))))) : -1.0 / 0.0; }
int _wrap(int i, int n, int m) { return m == 0 ? i & n - 1 : m == 1 ? (i < 0 ? 0 : i >= n ? n - 1 : i) : ((i & n) != 0 ? ~i : i) & n - 1; }
vec4 _near(int b, int w, int h, vec2 c, int m) {
 int p = _int(b + (_wrap(_whole(c.y * float(h)), h, m >> 2 & 3) * w + _wrap(_whole(c.x * float(w)), w, m & 3)) * 4);
 return vec4(float(p & 255), float(p >> 8 & 255), float(p >> 16 & 255), float(p >> 24 & 255)) * 0.00392156862745098; }
vec4 _soft(int o, int w, int h, vec2 q, int m) {
 float u = q.x * float(w) - 0.5, v = q.y * float(h) - 0.5, i = floor(u), j = floor(v); int x = int(i), y = int(j), f = int((u - i) * 256.0), g = int((v - j) * 256.0);
 int r = o + _wrap(y, h, m >> 2 & 3) * w * 4, s = o + _wrap(y + 1, h, m >> 2 & 3) * w * 4, k = _wrap(x, w, m & 3) * 4, l = _wrap(x + 1, w, m & 3) * 4;
 int a = _int(r + k), b = _int(r + l), c = _int(s + k), d = _int(s + l), z = f * g >> 8, B = f - z, C = g - z, A = 256 - f - C;
 int e = (a & 0xff00ff) * A + (b & 0xff00ff) * B + (c & 0xff00ff) * C + (d & 0xff00ff) * z, t = (a >> 8 & 0xff00ff) * A + (b >> 8 & 0xff00ff) * B + (c >> 8 & 0xff00ff) * C + (d >> 8 & 0xff00ff) * z;
 return vec4(float(e & 65535), float(t & 65535), float(e >> 16 & 65535), float(t >> 16 & 65535)) * 0.000015318627450980392; }
int _some(int n) { return n > 0 ? n : 1; }
vec4 _level(int p, int l, int face, vec2 c, int m, bool soft) { int w = _some(_int(p + 4) >> l), h = _some(_int(p + 8) >> l), b = _int(p + 16 + l * 4) + face * (w * h * 4 + 63 & -64); return soft ? _soft(b, w, h, c, m) : _near(b, w, h, c, m); }
vec4 _mips(int p, int face, vec2 c, int m, float lod) {
 float l = min(max(lod, 0.0), float(_int(p) - 1)); int a = int(l); float f = l - float(a);
 return m >> 6 == 1 ? _level(p, int(l + 0.5), face, c, m, (m & 32) != 0) : f > 0.0 ? mix(_level(p, a, face, c, m, (m & 32) != 0), _level(p, a + 1, face, c, m, (m & 32) != 0), f) : _level(p, a, face, c, m, (m & 32) != 0); }
vec4 _pick(int p, int face, vec2 c, int m, float lod) {
 return m < 0 ? vec4(0.0, 0.0, 0.0, 1.0) : m >> 6 == 0 && (m >> 4 & 3) == 0 ? _level(p, 0, face, c, m, false) : m >> 6 == 0 && (m >> 4 & 3) == 3 ? _level(p, 0, face, c, m, true)
 : lod > ((m >> 4 & 3) == 1 && m >> 6 != 0 ? 0.5 : 0.0) ? (m >> 6 == 0 ? _level(p, 0, face, c, m, (m & 32) != 0) : _mips(p, face, c, m, lod)) : _level(p, 0, face, c, m, (m & 16) != 0); }
vec4 _tex(sampler2D s, vec2 c, float lod) { return _pick(_place(s), 0, c, _mode(s), lod); }
float _span(int p, vec2 x, vec2 y) { vec2 z = vec2(float(_int(p + 4)), float(_int(p + 8))); x *= z; y *= z; return 0.5 * _log2(max(dot(x, x), dot(y, y))); }
float _lod(sampler2D s, vec2 a, vec2 b, vec2 c) { return _span(_place(s), b - a, c - a); }
vec3 _face(vec3 d) { vec3 a = abs(d); float x, y, m, f; if (a.x >= a.y && a.x >= a.z) { x = d.x > 0.0 ? -d.z : d.z; y = -d.y; m = a.x; f = d.x > 0.0 ? 0.0 : 1.0; } else if (a.y >= a.z) { x = d.x; y = d.y > 0.0 ? d.z : -d.z; m = a.y; f = d.y > 0.0 ? 2.0 : 3.0; }
 else { x = d.z > 0.0 ? d.x : -d.x; y = -d.y; m = a.z; f = d.z > 0.0 ? 4.0 : 5.0; } m = 0.5 / m; return vec3(x * m + 0.5, y * m + 0.5, f); }
vec4 _cube(samplerCube s, vec3 d, float lod) { vec3 f = _face(d); return _pick(_placeC(s), int(f.z), f.xy, _modeC(s), lod); }
float _lodC(samplerCube s, vec3 a, vec3 b, vec3 c) { vec3 f = _face(a), g = _face(b), h = _face(c); return _span(_placeC(s), g.z == f.z ? g.xy - f.xy : vec2(0.0), h.z == f.z ? h.xy - f.xy : vec2(0.0)); }
