/* The same functions for float and long double. */
#include <math.h>
#define ONE(n) float n##f(float x) { return (float)n(x); } long double n##l(long double x) { return n(x); }
#define TWO(n) float n##f(float x, float y) { return (float)n(x, y); } long double n##l(long double x, long double y) { return n(x, y); }
ONE(sin) ONE(cos) ONE(tan) ONE(asin) ONE(acos) ONE(atan) ONE(sinh) ONE(cosh) ONE(tanh) ONE(asinh) ONE(acosh) ONE(atanh)
ONE(exp) ONE(exp2) ONE(expm1) ONE(log) ONE(log2) ONE(log10) ONE(log1p) ONE(cbrt) ONE(logb) ONE(round) ONE(nearbyint)
ONE(erf) ONE(erfc) ONE(tgamma) ONE(lgamma)
TWO(atan2) TWO(pow) TWO(hypot) TWO(fmod) TWO(remainder) TWO(fdim) TWO(fmax) TWO(fmin) TWO(copysign)
#define KNOWN(n) float n##f(float x) { return __builtin_##n##f(x); } long double n##l(long double x) { return __builtin_##n(x); }
KNOWN(fabs) KNOWN(sqrt) KNOWN(floor) KNOWN(ceil) KNOWN(trunc) KNOWN(rint)
long double nextafterl(long double x, long double y) { return nextafter(x, y); }
float nextafterf(float x, float y)
{
    union { float f; int i; } u;
    if (x != x || y != y) return NAN;
    if (x == y) return y;
    if (x == 0) return copysignf(0x1p-149f, y);
    u.f = x;
    if ((x < y) == (x > 0)) u.i++; else u.i--;
    return u.f;
}
float nanf(const char *s) { return NAN; }
float frexpf(float x, int *e) { return (float)frexp(x, e); }
long double frexpl(long double x, int *e) { return frexp(x, e); }
float ldexpf(float x, int e) { return (float)ldexp(x, e); }
long double ldexpl(long double x, int e) { return ldexp(x, e); }
float scalbnf(float x, int e) { return (float)ldexp(x, e); }
float modff(float x, float *whole) { double w; float r = (float)modf(x, &w); *whole = (float)w; return r; }
long double modfl(long double x, long double *whole) { double w; x = modf(x, &w); *whole = w; return x; }
float fmaf(float a, float b, float c)
{
    double p = (double)a * b, s = p + c, t = s - p, e = (p - (s - t)) + (c - t);      /* the product is exact; what the sum loses leaves a trace */
    if (e != 0 && !(__f64_lo(s) & 1)) s = nextafter(s, e > 0 ? HUGE_VAL : -HUGE_VAL);
    return (float)s;
}
int ilogbf(float x) { return ilogb(x); }
long lroundf(float x) { return lround(x); }
long long llroundf(float x) { return llround(x); }
long lrintf(float x) { return lrint(x); }
long long llrintf(float x) { return llrint(x); }
