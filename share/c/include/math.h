#ifndef _MATH_H
#define _MATH_H
#define INFINITY (1.0f / 0.0f)
#define NAN (0.0f / 0.0f)
#define HUGE_VAL (1.0 / 0.0)
#define HUGE_VALF INFINITY
#define HUGE_VALL HUGE_VAL
#define M_E 2.7182818284590452354
#define M_LOG2E 1.4426950408889634074
#define M_LOG10E 0.43429448190325182765
#define M_LN2 0.69314718055994530942
#define M_LN10 2.30258509299404568402
#define M_PI 3.14159265358979323846
#define M_PI_2 1.57079632679489661923
#define M_PI_4 0.78539816339744830962
#define M_1_PI 0.31830988618379067154
#define M_2_PI 0.63661977236758134308
#define M_2_SQRTPI 1.12837916709551257390
#define M_SQRT2 1.41421356237309504880
#define M_SQRT1_2 0.70710678118654752440
#define FP_NAN 0
#define FP_INFINITE 1
#define FP_ZERO 2
#define FP_SUBNORMAL 3
#define FP_NORMAL 4
#define FP_ILOGB0 (-2147483647 - 1)
#define FP_ILOGBNAN (-2147483647 - 1)
#define MATH_ERRNO 1
#define MATH_ERREXCEPT 2
#define math_errhandling 0
typedef double double_t;
typedef float float_t;

int __classify(double x);
int __classifyf(float x);
int __isnan(double x);
int __isinf(double x);
int __isfinite(double x);
int __signbit(double x);
#define fpclassify(x) (sizeof(x) == 4 ? __classifyf(x) : __classify(x))
#define isnormal(x) (fpclassify(x) == FP_NORMAL)
#define isnan(x) __isnan(x)
#define isinf(x) __isinf(x)
#define isfinite(x) __isfinite(x)
#define signbit(x) __signbit(x)
#define isgreater(a, b) ((a) > (b))
#define isgreaterequal(a, b) ((a) >= (b))
#define isless(a, b) ((a) < (b))
#define islessequal(a, b) ((a) <= (b))
#define islessgreater(a, b) ((a) < (b) || (a) > (b))
#define isunordered(a, b) (__isnan(a) || __isnan(b))

#define __ONE(n) double n(double); float n##f(float); long double n##l(long double);
#define __TWO(n) double n(double, double); float n##f(float, float); long double n##l(long double, long double);
__ONE(sin) __ONE(cos) __ONE(tan) __ONE(asin) __ONE(acos) __ONE(atan) __ONE(sinh) __ONE(cosh) __ONE(tanh) __ONE(asinh) __ONE(acosh) __ONE(atanh)
__ONE(exp) __ONE(exp2) __ONE(expm1) __ONE(log) __ONE(log2) __ONE(log10) __ONE(log1p) __ONE(sqrt) __ONE(cbrt) __ONE(logb)
__ONE(fabs) __ONE(floor) __ONE(ceil) __ONE(trunc) __ONE(round) __ONE(rint) __ONE(nearbyint) __ONE(erf) __ONE(erfc) __ONE(tgamma) __ONE(lgamma)
__TWO(atan2) __TWO(pow) __TWO(hypot) __TWO(fmod) __TWO(remainder) __TWO(fdim) __TWO(fmax) __TWO(fmin) __TWO(copysign) __TWO(nextafter)
#undef __ONE
#undef __TWO
double nexttoward(double, long double);
double frexp(double x, int *e);
float frexpf(float x, int *e);
long double frexpl(long double x, int *e);
double ldexp(double x, int e);
float ldexpf(float x, int e);
long double ldexpl(long double x, int e);
double scalbn(double x, int e);
float scalbnf(float x, int e);
double scalbln(double x, long e);
double modf(double x, double *whole);
float modff(float x, float *whole);
long double modfl(long double x, long double *whole);
double remquo(double a, double b, int *q);
double fma(double a, double b, double c);
float fmaf(float a, float b, float c);
int ilogb(double x);
int ilogbf(float x);
long lround(double x);
long lroundf(float x);
long long llround(double x);
long long llroundf(float x);
long lrint(double x);
long lrintf(float x);
long long llrint(double x);
long long llrintf(float x);
double nan(const char *s);
float nanf(const char *s);
void sincos(double x, double *s, double *c);
#endif
