/* Elementary functions, almost always correctly rounded: tables with extra digits, short series, and sums kept in two
   doubles (h + l) where it matters. The same way as flit/b_libm.tlw goes. */
#include <math.h>
#include <stdint.h>

typedef struct { double h, l; } dd;                 /* a number as an unevaluated sum */
extern const double __math_t[877];
extern const uint32_t __math_two_over_pi[40];
#define T __math_t
enum { T_EXP = 20, T_LOG = 148, T_TRIG = 535, T_ATAN = 747 };    /* where the tables start */

static inline dd sum(double a, double b) { dd r; double t; r.h = a + b; t = r.h - a; r.l = (a - (r.h - t)) + (b - t); return r; }      /* exact */
static inline dd norm(dd a) { dd r; r.h = a.h + a.l; r.l = (a.h - r.h) + a.l; return r; }
static double err(double a, double b, double p)     /* a * b - p exactly, p = a * b rounded */
{
    double t = 134217729.0 * a, ah = t - (t - a), al = a - ah, u = 134217729.0 * b, bh = u - (u - b), bl = b - bh;
    return ((ah * bh - p) + ah * bl + al * bh) + al * bl;
}
static dd mul(dd a, dd b) { dd r; r.h = a.h * b.h; r.l = err(a.h, b.h, r.h) + (a.h * b.l + a.l * b.h); return norm(r); }
static dd quot(dd a, dd b) { dd r; double p; r.h = a.h / b.h; p = r.h * b.h; r.l = (((a.h - p) - err(r.h, b.h, p)) + a.l - r.h * b.l) / b.h; return norm(r); }
static dd root(dd a)
{
    dd r = { 0, 0 };
    double p;
    r.h = sqrt(a.h);
    if (r.h == 0) return r;
    p = r.h * r.h;
    r.l = (((a.h - p) - err(r.h, r.h, p)) + a.l) / (2 * r.h);
    return norm(r);
}
static double pow2(int k) { return __f64_make(0, (uint32_t)(k + 1023) << 20); }        /* -1022 <= k <= 1023 */
static double scale(dd a, int k)                    /* (h + l) * 2^k, rounded once; h is about 1 */
{
    double v = a.h + a.l, c, t, s;
    if (k > 1022) return v * pow2(1022) * pow2(k - 1022 < 1000 ? k - 1022 : 1000);
    if (k > -1021) return v * pow2(k);
    if (k < -1080) return v * 0;
    c = pow2(-1022 - k) * (v < 0 ? -1 : 1);          /* the last digit of c is the last one there is room for */
    if (fabs(v) >= fabs(c) * 2) return v * pow2(k + 200) * pow2(-200);
    t = c + v;
    s = t + ((v - (t - c)) + ((a.h - v) + a.l));
    return (s - c) * pow2(k + 200) * pow2(-200);
}
static int huge(double x) { return !(fabs(x) < HUGE_VAL); }      /* infinite or NaN */

/* exponentials and logarithms */
static int exp_(double h, double l, dd *r)          /* e^(h+l) = r * 2^result, |h| < 800 */
{
    double n = rint(h * 92.33248261893598), a = h - n * T[0], b = n * T[1], x = a - b, y = ((a - x) - b) + (l - n * T[2]);
    double q = x * x * (0.5 + x * (1.0 / 6 + x * (1.0 / 24 + x * (1.0 / 120 + x * (1.0 / 720 + x / 5040))))) + y + x * y;
    int i = (int)n, j = T_EXP + (i & 63) * 2;
    double th = T[j], tl = T[j + 1], p = th * x, e = err(th, x, p);
    dd s = sum(th, p);
    s.l += tl + (th * q + (tl * x + e));
    *r = norm(s);
    return i >> 6;
}
static dd log_part(double rh, double rl, double s0, double l0)   /* s0 + l0 + log(1 + rh + rl), |rh| < 2^-7 */
{
    double p = rh * rh, e = err(rh, rh, p);
    double t = p * rh * (1.0 / 3 - rh * (0.25 - rh * (0.2 - rh * (1.0 / 6 - rh * (1.0 / 7 - rh * (0.125 - rh / 9))))));
    dd a = sum(s0, rh), b = sum(a.h, p * -0.5), r;
    r.h = b.h;
    r.l = (a.l + b.l) + (l0 + ((rl - rh * rl) - e * 0.5 + t));
    return norm(r);
}
static dd log_(double x, double tail)               /* log(x + tail), 0 < x < infinity */
{
    int e = 0, hi, k, i;
    double mh, m, c;
    dd a, s;
    if (x < 0x1p-1022) { x *= 0x1p54; tail *= 0x1p54; e = -54; }
    hi = __f64_hi(x);
    k = (hi - 0x3FE60000) >> 20;
    mh = __f64_make(0, hi - (k << 20));              /* x = m * 2^k, 0.6875 <= m < 1.375 */
    m = __f64_make(__f64_lo(x), hi - (k << 20));
    i = T_LOG + 3 * (int)((m - 0.6875) * 186.1818181818182);
    c = T[i];                                        /* near 1/m, 9 bits */
    a = sum(mh * c - 1, (m - mh) * c);
    if (tail != 0 && k < 1000) { a.l += tail * pow2(-k) * c; a = norm(a); }
    e += k;
    s = sum(e * T[15], T[i + 1]);
    return log_part(a.h, a.l, s.h, s.l + (T[i + 2] + e * T[16]));
}
static dd log1p_(double h, double l)                /* log(1 + h + l) */
{
    dd u;
    if (fabs(h) < 0x1p-9) return log_part(h, l, 0, 0);
    u = sum(1, h);
    return log_(u.h, u.l + l);
}
double exp(double x)
{
    dd r;
    int k;
    if (x != x) return x;
    if (x > 709.79) return HUGE_VAL;
    if (x < -745.2) return 0;
    k = exp_(x, 0, &r);
    return scale(r, k);
}
double exp2(double x)
{
    if (x == rint(x) && fabs(x) < 1100) return scalbn(1, (int)x);
    return pow(2, x);
}
double log(double x)
{
    if (x != x || x == HUGE_VAL) return x;
    if (x <= 0) return x == 0 ? -HUGE_VAL : NAN;
    return log_(x, 0).h;
}
static double log_by(double x, int i)
{
    dd c;
    if (x != x || x == HUGE_VAL || x <= 0) return log(x);
    c.h = T[i]; c.l = T[i + 1];
    return mul(log_(x, 0), c).h;
}
double log2(double x) { return log_by(x, 11); }
double log10(double x) { return log_by(x, 13); }
double log1p(double x)
{
    if (x != x || x == HUGE_VAL || x == 0) return x;
    if (x <= -1) return x == -1 ? -HUGE_VAL : NAN;
    if (fabs(x) < 1e-290) return x;
    return log1p_(x, 0).h;
}
double expm1(double x)
{
    dd r, s;
    int k;
    double f;
    if (x != x || x == 0) return x;
    if (x > 709.79) return HUGE_VAL;
    if (x < -60) return -1;
    if (fabs(x) < 0.03) {
        double p = x * x;
        if (fabs(x) < 1e-290) return x;
        return x + (p * 0.5 + p * x * (1.0 / 6 + x * (1.0 / 24 + x * (1.0 / 120 + x * (1.0 / 720 + x * (1.0 / 5040 + x * (1.0 / 40320 + x / 362880)))))));
    }
    k = exp_(x, 0, &r);
    if (k > 200) return scale(r, k);
    f = pow2(k);
    s = sum(r.h * f, -1);
    return s.h + (s.l + r.l * f);
}
static int exp_pair(double x, dd *a, dd *b)         /* a = e^x / 2^k, b = e^-x / 2^k */
{
    int k = exp_(x, 0, a);
    b->h = b->l = 0;
    if (k < 60) { int j = exp_(-x, 0, b); double f = pow2(j - k); b->h *= f; b->l *= f; }
    return k;
}
static double sinh_small(double x) { double z = x * x; return x * z * (1.0 / 6 + z * (1.0 / 120 + z * (1.0 / 5040 + z * (1.0 / 362880 + z / 39916800)))); }      /* sinh x - x, |x| < 1/8 */
double sinh(double x)
{
    double a = fabs(x), v;
    dd p, q, r;
    int k;
    if (huge(x) || a < 1e-9) return x;
    if (a < 0.125) return x + sinh_small(x);
    if (a > 711) return x * HUGE_VAL;
    k = exp_pair(a, &p, &q);
    r = sum(p.h, -q.h);
    r.l += p.l - q.l;
    v = scale(r, k - 1);
    return x < 0 ? -v : v;
}
double cosh(double x)
{
    double a = fabs(x);
    dd p, q, r;
    int k;
    if (huge(a)) return a;
    if (a > 711) return HUGE_VAL;
    k = exp_pair(a, &p, &q);
    r = sum(p.h, q.h);
    r.l += p.l + q.l;
    return scale(r, k - 1);
}
double tanh(double x)
{
    double a = fabs(x);
    dd p, q, s, c;
    if (x != x || a < 1e-9) return x;
    if (a > 22) return x < 0 ? -1 : 1;
    exp_pair(a, &p, &q);
    c = sum(p.h, q.h); c.l += p.l + q.l; c = norm(c);
    if (a < 0.125) {                                 /* e^x + e^-x = 2 cosh x */
        double f = pow2((int)rint(a * 92.33248261893598) >> 6);
        s.h = 2 * a; s.l = 2 * sinh_small(a);
        c.h *= f; c.l *= f;
    }
    else { s = sum(p.h, -q.h); s.l += p.l - q.l; }
    s = quot(norm(s), c);
    return x < 0 ? -s.h : s.h;
}
double asinh(double x)
{
    double a = fabs(x), p;
    dd r, s;
    if (huge(x) || a < 1e-9) return x;
    if (a > 0x1p28) { r = log_(a, 0); r.l += T[16]; s = sum(r.h, T[15]); r.h = s.h + (s.l + r.l); return x < 0 ? -r.h : r.h; }
    p = a * a;
    s = sum(p, 1); s.l += err(a, a, p);
    s = root(norm(s));
    if (a < 0.5) { r = sum(a, s.h - 1); r = log1p_(r.h, r.l + s.l); } else { r = sum(s.h, a); r = log_(r.h, r.l + s.l); }
    return x < 0 ? -r.h : r.h;
}
double acosh(double x)
{
    dd r, s;
    double t, p;
    if (x != x || x < 1) return NAN;
    if (x == HUGE_VAL) return x;
    if (x > 0x1p28) { r = log_(x, 0); r.l += T[16]; s = sum(r.h, T[15]); return s.h + (s.l + r.l); }
    t = x - 1; p = t * t;
    s = sum(2 * t, p); s.l += err(t, t, p);
    s = root(norm(s));
    r = sum(s.h, t); r.l += s.l; r = norm(r);
    return log1p_(r.h, r.l).h;
}
double atanh(double x)
{
    double a = fabs(x);
    dd n, r;
    if (x != x || a > 1) return NAN;
    if (a == 1) return x * HUGE_VAL;
    if (a < 1e-9) return x;
    n.h = 2 * a; n.l = 0;
    r = quot(n, sum(1, -a));
    r = log1p_(r.h, r.l);
    return x < 0 ? r.h * -0.5 : r.h * 0.5;
}
double cbrt(double x)
{
    dd r, s = { 1.0 / 3, 1.850371707708594e-17 };
    double v;
    int k;
    if (huge(x) || x == 0) return x;
    r = mul(log_(fabs(x), 0), s);
    k = exp_(r.h, r.l, &s);
    v = scale(s, k);
    return x < 0 ? -v : v;
}
static int odd(double y)                            /* 0 not an integer, 1 odd, 2 even */
{
    double a = fabs(y);
    if (a >= 0x1p53) return 2;
    if (floor(a) != a) return 0;
    return a - floor(a * 0.5) * 2 == 1 ? 1 : 2;
}
double pow(double x, double y)
{
    double a = fabs(x), v, p;
    int o, minus, k;
    dd r, e;
    if (y == 0 || x == 1) return 1;
    if (x != x || y != y) return NAN;
    if (huge(y)) return a == 1 ? 1 : (a > 1) == (y > 0) ? HUGE_VAL : 0;
    if (y == 1) return x;
    if (y == 2) return x * x;
    o = odd(y);
    if (a == 0 || a == HUGE_VAL) { v = (a == 0) == (y > 0) ? 0 : HUGE_VAL; return o == 1 && __f64_hi(x) >> 31 ? -v : v; }
    if (x < 0 && !o) return NAN;
    minus = x < 0 && o == 1;
    if (a == 1) return minus ? -1 : 1;
    if (fabs(y) > 1e21) { v = (a > 1) == (y > 0) ? HUGE_VAL : 0; return minus ? -v : v; }
    if (fabs(y) < 1e-21) return 1;
    r = log_(a, 0);
    p = y * r.h;
    if (p > 709.79 || p < -745.2) { v = p > 0 ? HUGE_VAL : 0; return minus ? -v : v; }
    k = exp_(p, err(y, r.h, p) + y * r.l, &e);
    v = scale(e, k);
    return minus ? -v : v;
}

/* trigonometry */
static int reduce_big(double x, dd *r)              /* multiplies with the digits of 2/pi that matter */
{
    uint32_t hx = __f64_hi(x), m[2], p[10] = { 0 }, w[6], top;
    int e = (int)(hx >> 20 & 0x7FF) - 1075, s = e - 2 > 0 ? (e - 2) >> 5 : 0, i, j, k, f, fw, fb, n, minus;       /* |x| = m * 2^e */
    double u;
    dd a, b, c;
    m[0] = __f64_lo(x); m[1] = (hx & 0xFFFFF) | 0x100000;
    for (i = 0; i < 8; i++) {                        /* m * eight words of 2/pi, the lowest first */
        uint32_t q = s + 7 - i < 40 ? __math_two_over_pi[s + 7 - i] : 0;
        for (j = 0; j < 2; j++) {
            uint64_t t = (uint64_t)m[j] * q;
            for (k = i + j; t && k < 10; k++) { t += p[k]; p[k] = (uint32_t)t; t >>= 32; }
        }
    }
    f = 32 * (s + 8) - e;                            /* the binary point is f bits from the right */
    fw = f >> 5; fb = f & 31;
    top = fb == 0 ? p[fw] : p[fw] >> fb | (fw + 1 < 10 ? p[fw + 1] << (32 - fb) : 0);
    n = top & 3;
    for (i = 0; i < 6; i++) { k = fw - 1 - i; w[i] = k < 0 ? 0 : fb == 0 ? p[k] : p[k] >> fb | p[k + 1] << (32 - fb); }      /* the fraction, the highest first */
    minus = w[0] >> 31;
    if (minus) { n++; for (i = 0; i < 6; i++) w[i] = ~w[i]; }    /* the missing 1 is far below what counts */
    for (i = 0; i < 3 && !w[i]; i++) ;
    u = pow2(-32 * (i + 1));
    a = sum(w[i] * u, w[i + 1] * u * 0x1p-32);
    b = sum(a.h, w[i + 2] * u * 0x1p-64);
    b.l += a.l;
    c.h = T[9]; c.l = T[10];
    *r = mul(norm(b), c);
    if (minus != (x < 0)) { r->h = -r->h; r->l = -r->l; }
    return x < 0 ? -n : n;
}
static int reduce(double x, dd *r)                  /* x = n * pi/2 + r, |r| <= pi/4; gives n (only its last two bits count) */
{
    double a = fabs(x), n, c;
    dd s, t;
    if (a <= 0.7853981633974483) { r->h = x; r->l = 0; return 0; }
    if (a >= 1048576) return reduce_big(x, r);
    n = rint(x * 0.6366197723675814);
    s = sum(x - n * T[3], -(n * T[4]));
    c = n * T[5];
    t = sum(s.h, -c);
    t.l += s.l - err(n, T[5], c) - n * T[6];
    *r = norm(t);
    return (int)n;
}
static dd table(dd x, int cosine)                   /* of |x| */
{
    double a = fabs(x.h), n = rint(a * 64), d = (a - n * 0.015625) + (x.h < 0 ? -x.l : x.l), z = d * d;
    double s = d + d * z * (-1.0 / 6 + z * (1.0 / 120 - z / 5040)), c = z * (-0.5 + z * (1.0 / 24 - z / 720));
    const double *t = T + T_TRIG + (int)n * 4;
    dd r;
    if (cosine) { r.h = t[2]; r.l = t[3] + (t[2] * c - t[0] * s); } else { r.h = t[0]; r.l = t[1] + (t[0] * c + t[2] * s); }
    return norm(r);
}
static dd sin_(dd x)
{
    dd r;
    if (fabs(x.h) < 0.25) {
        double z = x.h * x.h, p = z * x.h * (-1.0 / 6 + z * (1.0 / 120 + z * (-1.0 / 5040 + z * (1.0 / 362880 + z * (-1.0 / 39916800 + z / 6227020800.0)))));
        r.h = x.h; r.l = p + x.l * (1 - 0.5 * z);
        return norm(r);
    }
    r = table(x, 0);
    if (x.h < 0) { r.h = -r.h; r.l = -r.l; }
    return r;
}
static dd cos_(dd x)
{
    double z, q, p, w;
    dd r;
    if (fabs(x.h) >= 0.25) return table(x, 1);
    z = x.h * x.h; q = 0.5 * z;
    p = z * z * (1.0 / 24 + z * (-1.0 / 720 + z * (1.0 / 40320 + z * (-1.0 / 3628800 + z / 479001600))));
    w = 1 - q;
    r.h = w; r.l = ((1 - w) - q) + (p - x.h * x.l);
    return norm(r);
}
double sin(double x)
{
    dd y;
    double v;
    int n;
    if (huge(x)) return NAN;
    if (fabs(x) < 1e-9) return x;
    n = reduce(x, &y);
    v = n & 1 ? cos_(y).h : sin_(y).h;
    return n & 2 ? -v : v;
}
double cos(double x)
{
    dd y;
    double v;
    int n;
    if (huge(x)) return NAN;
    n = reduce(x, &y);
    v = n & 1 ? sin_(y).h : cos_(y).h;
    return (n + 1) & 2 ? -v : v;
}
void sincos(double x, double *s, double *c) { *s = sin(x); *c = cos(x); }
double tan(double x)
{
    dd y;
    int n;
    if (huge(x)) return NAN;
    if (fabs(x) < 1e-9) return x;
    n = reduce(x, &y);
    return n & 1 ? -quot(cos_(y), sin_(y)).h : quot(sin_(y), cos_(y)).h;
}
static dd angle(dd y, dd x)                         /* the angle of the point (x, y) in the first quarter; both of moderate size, not both 0 */
{
    double j, c, p, t, z;
    int i;
    dd r;
    if (y.h > x.h) { dd a = angle(x, y); r = sum(T[9], -a.h); r.l += T[10] - a.l; return norm(r); }
    j = rint(y.h / x.h * 64);
    if (j < 8) {
        dd q = quot(y, x);
        t = q.h; z = t * t;
        p = t * z * (-1.0 / 3 + z * (0.2 + z * (-1.0 / 7 + z * (1.0 / 9 + z * (-1.0 / 11 + z * (1.0 / 13 + z * (-1.0 / 15 + z * (1.0 / 17 - z / 19))))))));
        r.h = t; r.l = q.l * (1 - z) + p;
        return norm(r);
    }
    c = j * 0.015625;
    p = c * x.h;
    t = ((y.h - p) - err(c, x.h, p) + (y.l - c * x.l)) / (x.h + c * y.h);
    z = t * t;
    i = T_ATAN + (int)j * 2;
    r.h = T[i]; r.l = T[i + 1] + (t + t * z * (-1.0 / 3 + z * (0.2 - z / 7)));
    return norm(r);
}
double atan(double x)
{
    double a = fabs(x), v;
    dd y, one = { 1, 0 };
    if (x != x || a < 1e-9) return x;
    if (a > 1e19) return x < 0 ? -T[9] : T[9];
    y.h = a; y.l = 0;
    v = angle(y, one).h;
    return x < 0 ? -v : v;
}
static dd one_minus_square(double x) { double p = x * x; dd r = sum(1, -p); r.l -= err(x, x, p); return norm(r); }
double asin(double x)
{
    double a = fabs(x), v;
    dd y;
    if (x != x || a > 1) return NAN;
    if (a < 1e-9) return x;
    y.h = a; y.l = 0;
    v = angle(y, root(one_minus_square(a))).h;
    return x < 0 ? -v : v;
}
double acos(double x)
{
    double a = fabs(x);
    dd c, r;
    if (x != x || a > 1) return NAN;
    if (x == 1) return 0;
    c.h = a; c.l = 0;
    r = angle(root(one_minus_square(a)), c);
    if (x < 0) { c = r; r = sum(T[7], -c.h); return r.h + (r.l + (T[8] - c.l)); }
    return r.h;
}
double atan2(double y, double x)
{
    double a = fabs(y), b = fabs(x), big;
    int nx = __f64_hi(x) >> 31;
    dd r = { 0, 0 }, p, q;
    if (x != x || y != y) return NAN;
    if (a == 0) r.h = nx ? T[7] : 0;
    else if (b == 0 || a == HUGE_VAL && b != a) r.h = T[9];
    else if (a == HUGE_VAL) r.h = nx ? 2.356194490192345 : 0.7853981633974483;
    else if (b == HUGE_VAL) r.h = nx ? T[7] : 0;
    else {
        big = a > b ? a : b;
        if (big > 1e150) { a *= 1e-200; b *= 1e-200; } else if (big < 1e-150) { a *= 1e200; b *= 1e200; }     /* the angle is off by less than its last digit */
        if (!nx && (big > 1e150 && a < 1e-100 || a / b < 1e-20)) return y / x;
        p.h = a; q.h = b; p.l = q.l = 0;
        if (b / a < 1e-30) { r.h = T[9]; r.l = T[10]; } else if (!(a / b < 1e-30)) r = angle(p, q);
        if (nx) { p = r; r = sum(T[7], -p.h); r.h += r.l + (T[8] - p.l); }
    }
    return __f64_hi(y) >> 31 ? -r.h : r.h;
}
double hypot(double x, double y)
{
    double a = fabs(x), b = fabs(y), f, p, t;
    int k;
    dd s;
    if (a == HUGE_VAL || b == HUGE_VAL) return HUGE_VAL;
    if (x != x || y != y) return NAN;
    if (a < b) { t = a; a = b; b = t; }
    if (a == 0) return 0;
    k = (int)(__f64_hi(a) >> 20) - 1023;
    if (k > 1022) k = 1022;
    if (k < -1022) k = -1022;
    f = pow2(-k);
    a *= f; b *= f;
    p = a * a;
    s.h = p; s.l = err(a, a, p);
    if (b > 1e-140) { dd q; p = b * b; q = sum(s.h, p); q.l += s.l + err(b, b, p); s = q; }
    return root(norm(s)).h * pow2(k);
}
