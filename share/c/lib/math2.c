/* The parts of math.h that need no tables: numbers taken apart and put together, rounding, remainders; and the error and gamma functions. */
#include <math.h>
#include <stdint.h>

int __isnan(double x) { return x != x; }
int __isinf(double x) { return fabs(x) == HUGE_VAL; }
int __isfinite(double x) { return fabs(x) < HUGE_VAL; }
int __signbit(double x) { return __f64_hi(x) >> 31; }
int __classify(double x) { x = fabs(x); return x != x ? FP_NAN : x == HUGE_VAL ? FP_INFINITE : x == 0 ? FP_ZERO : x < 0x1p-1022 ? FP_SUBNORMAL : FP_NORMAL; }
int __classifyf(float x) { int k = __classify(x); return k == FP_NORMAL && fabs(x) < 0x1p-126 ? FP_SUBNORMAL : k; }
double nan(const char *s) { return NAN; }

/* the compiler makes these itself; here for pointers to them */
double fabs(double x) { return __builtin_fabs(x); }
double sqrt(double x) { return __builtin_sqrt(x); }
double floor(double x) { return __builtin_floor(x); }
double ceil(double x) { return __builtin_ceil(x); }
double trunc(double x) { return __builtin_trunc(x); }
double rint(double x) { return __builtin_rint(x); }

double nearbyint(double x) { return rint(x); }
double copysign(double x, double y) { return __f64_make(__f64_lo(x), (__f64_hi(x) & 0x7FFFFFFF) | (__f64_hi(y) & 0x80000000)); }
double round(double x) { double t = trunc(x); return fabs(x - t) >= 0.5 ? t + copysign(1, x) : copysign(t, x); }
long lround(double x) { return (long)round(x); }
long long llround(double x) { return (long long)round(x); }
long lrint(double x) { return (long)rint(x); }
long long llrint(double x) { return (long long)rint(x); }
double fmax(double a, double b) { return a != a ? b : b != b ? a : __fmax(a, b); }
double fmin(double a, double b) { return a != a ? b : b != b ? a : __fmin(a, b); }
double fdim(double a, double b) { return a != a || b != b ? NAN : a > b ? a - b : 0; }

double ldexp(double x, int e)
{
    if (e > 1023) { x *= 0x1p1023; e -= 1023; if (e > 1023) { x *= 0x1p1023; e -= 1023; if (e > 1023) e = 1023; } }
    else if (e < -1022) {                            /* the last step rounds, so it has to be the one into the small numbers */
        x *= 0x1p-1022 * 0x1p53; e += 1022 - 53;
        if (e < -1022) { x *= 0x1p-1022 * 0x1p53; e += 1022 - 53; if (e < -1022) e = -1022; }
    }
    return x * __f64_make(0, (uint32_t)(e + 1023) << 20);
}
double scalbn(double x, int e) { return ldexp(x, e); }
double scalbln(double x, long e) { return ldexp(x, e); }
double frexp(double x, int *e)
{
    uint32_t hi = __f64_hi(x);
    int k = hi >> 20 & 0x7FF;
    *e = 0;
    if (k == 0x7FF || x == 0) return x;
    if (k == 0) { x *= 0x1p54; hi = __f64_hi(x); k = (int)(hi >> 20 & 0x7FF) - 54; }
    *e = k - 1022;
    return __f64_make(__f64_lo(x), (hi & 0x800FFFFF) | 0x3FE00000);
}
double modf(double x, double *whole)
{
    *whole = trunc(x);
    return fabs(x) == HUGE_VAL ? copysign(0, x) : copysign(x - *whole, x);
}
int ilogb(double x) { int e; if (x != x || x == 0) return FP_ILOGB0; if (fabs(x) == HUGE_VAL) return 2147483647; frexp(x, &e); return e - 1; }
double logb(double x) { return x == 0 ? -HUGE_VAL : !(fabs(x) < HUGE_VAL) ? x * x : ilogb(x); }
double nextafter(double x, double y)
{
    uint64_t b;
    if (x != x || y != y) return NAN;
    if (x == y) return y;
    if (x == 0) return copysign(0x1p-1074, y);
    b = (uint64_t)__f64_hi(x) << 32 | __f64_lo(x);
    if ((x < y) == (x > 0)) b++; else b--;
    return __f64_make((uint32_t)b, (uint32_t)(b >> 32));
}
double nexttoward(double x, long double y) { return nextafter(x, y); }

static uint64_t bits(double x, int *e)              /* x = result * 2^e, x > 0 */
{
    int k = __f64_hi(x) >> 20 & 0x7FF;
    uint64_t m = (uint64_t)(__f64_hi(x) & 0xFFFFF) << 32 | __f64_lo(x);
    if (k) m |= 1ull << 52; else k = 1;
    *e = k - 1075;
    return m;
}
static double rest(double a, double b, int *quot)   /* a mod b, both > 0; the last bits of the quotient */
{
    int ea, eb, d;
    uint64_t ma, mb, r;
    uint32_t q = 0;
    if (a < b) { *quot = 0; return a; }
    if (a < 0x1p31 && b >= 1 && floor(a) == a && floor(b) == b) { q = (uint32_t)a / (uint32_t)b; *quot = q; return (uint32_t)a - q * (uint32_t)b; }
    ma = bits(a, &ea); mb = bits(b, &eb);
    while (!(mb & 1) && eb < ea) { mb >>= 1; eb++; }
    r = ma % mb;
    q = (uint32_t)(ma / mb);
    for (d = ea - eb; d > 0;) {
        int s = d < 11 ? d : 11;
        r <<= s;
        q = (q << s) + (uint32_t)(r / mb);
        r %= mb;
        d -= s;
    }
    *quot = q;
    return ldexp((double)r, eb < ea ? eb : ea);
}
double fmod(double a, double b)
{
    int q;
    if (a != a || b != b || fabs(a) == HUGE_VAL || b == 0) return NAN;
    if (a == 0 || fabs(b) == HUGE_VAL) return a;
    return copysign(rest(fabs(a), fabs(b), &q), a);
}
double remquo(double a, double b, int *quot)
{
    double x = fabs(a), y = fabs(b), r;
    int q;
    *quot = 0;
    if (a != a || b != b || x == HUGE_VAL || b == 0) return NAN;
    if (a == 0 || y == HUGE_VAL) return a;
    r = rest(x, y, &q);
    if (r > y - r || r == y - r && q & 1) { r -= y; q++; }
    q &= 0x7FFFFFFF;
    *quot = (a < 0) != (b < 0) ? -q : q;
    return a < 0 ? -r : r;
}
double remainder(double a, double b) { int q; return remquo(a, b, &q); }

static void two(double a, double b, double *h, double *l) { double s = a + b, t = s - a; *l = (a - (s - t)) + (b - t); *h = s; }
double fma(double a, double b, double c)            /* a * b in two parts, then all together, rounded only at the end */
{
    double p = a * b, e, t, ah, al, bh, bl, uh, ul, vh, vl, z, r;
    if (!(fabs(p) < 0x1p1000) || !(fabs(a) < 0x1p990) || !(fabs(b) < 0x1p990) || !(fabs(c) < 0x1p1000)) return p + c;
    t = 134217729.0 * a; ah = t - (t - a); al = a - ah;
    t = 134217729.0 * b; bh = t - (t - b); bl = b - bh;
    e = ((ah * bh - p) + ah * bl + al * bh) + al * bl;
    two(c, e, &uh, &ul);
    two(p, uh, &vh, &vl);
    two(ul, vl, &z, &r);
    if (r != 0 && !(__f64_lo(z) & 1)) z = nextafter(z, r > 0 ? HUGE_VAL : -HUGE_VAL);      /* leaves a trace of what is lost */
    r = vh + z;
    return r == 0 ? p + c : r;
}

static double exp_square(double x)                  /* e^(-x*x), with x cut in two so that the square is exact */
{
    double h = __f64_make(0, __f64_hi(x));
    return exp(-h * h) * exp(-(x - h) * (x + h));
}
static double erf_series(double x)
{
    double t = x, s = x;
    int n;
    for (n = 1; t > s * 1e-17; n++) { t *= 2 * x * x / (2 * n + 1); s += t; }
    return s * exp_square(x) * M_2_SQRTPI;
}
static double erfc_fraction(double x)               /* x >= 1.5: from behind */
{
    double f = 0;
    int n;
    for (n = x < 2 ? 160 : x < 4 ? 80 : 30; n > 0; n--) f = n * 0.5 / (x + f);
    return exp_square(x) / (x + f) * (M_2_SQRTPI / 2);
}
double erf(double x)
{
    double a = fabs(x), r;
    if (x != x) return x;
    if (a < 1e-9) return x * M_2_SQRTPI;
    r = a > 6 ? 1 : a < 1.5 ? erf_series(a) : 1 - erfc_fraction(a);
    return x < 0 ? -r : r;
}
double erfc(double x)
{
    if (x != x) return x;
    if (x > 27.3) return 0;
    if (x < 0.4) return 1 - erf(x);
    if (x < 1.5) {                                   /* the difference from a point where it is known, by the series of the derivatives */
        double c = 0.9375, h = x - c, a0 = 0, a1 = 1, s = 0, t = h;
        int n;
        for (n = 0; n < 60; n++) {                   /* H(n+1) = 2c H(n) - 2n H(n-1), with signs */
            double a2;
            s += t * a1 / (n + 1);
            a2 = -2 * c * a1 - 2 * n * a0;
            a0 = a1; a1 = a2;
            t *= h / (n + 1);
        }
        return 0.1848975989656002 - s * exp(-c * c) * M_2_SQRTPI;
    }
    return erfc_fraction(x);
}
static double stirling(double x)                    /* what is missing in (x - 1/2) log x - x + log(2 pi) / 2; x >= 12 */
{
    double z = 1 / (x * x);
    return (1.0 / 12 - z * (1.0 / 360 - z * (1.0 / 1260 - z * (1.0 / 1680 - z * (1.0 / 1188 - z * (691.0 / 360360 - z / 156)))))) / x;
}
static double sin_pi(double x) { double r = fmod(x, 2); return r > 1.5 || r < -1.5 ? sin(M_PI * (r - copysign(2, r))) : r > 0.5 ? sin(M_PI * (1 - r)) : r < -0.5 ? sin(M_PI * (-1 - r)) : sin(M_PI * r); }
double tgamma(double x)
{
    double p = 1, v;
    if (x != x || x == HUGE_VAL) return x;
    if (x == 0) return 1 / x;
    if (x < 0 && x == floor(x)) return NAN;
    if (x > 171.7) return HUGE_VAL;
    if (x < 0.5) { if (x < -184) return 0 * sin_pi(x); v = tgamma(1 - x); return fabs(v) == HUGE_VAL ? M_PI / sin_pi(x) / tgamma(-x) / -x : M_PI / (sin_pi(x) * v); }
    if (x == floor(x) && x < 24) { for (v = 2; v < x; v++) p *= v; return p; }
    if (x < 13) {                                    /* near 1 to 2 all factors are exact enough */
        while (x < 12) p *= x, x++;
        return pow(x / M_E, x - 0.5) * 1.5203469010662807 * exp(stirling(x)) / p;
    }
    v = pow(x, x * 0.5 - 0.25);
    return v * exp(-x) * v * 2.5066282746310002 * (1 + expm1(stirling(x)));
}
double lgamma(double x)
{
    double p = 1;
    if (x != x) return x;
    if (fabs(x) == HUGE_VAL || x <= 0 && x == floor(x)) return HUGE_VAL;
    if (x < 0.5) return log(M_PI / fabs(sin_pi(x))) - lgamma(1 - x);
    if (x == 1 || x == 2) return 0;
    if (x < 12) { double y = x; while (y < 12) p *= y, y++; return ((y - 0.5) * log(y) - y + 0.91893853320467274178 + stirling(y)) - log(p); }
    return (x - 0.5) * (log(x) - 1) + (0.41893853320467274178 + stirling(x));
}
