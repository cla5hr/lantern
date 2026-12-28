/* math.h: identities and known values; what depends on the last digit is only compared within a few of them */
#include <stdio.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
static int bad;
static double ulps(double a, double b) { int e; if (a == b || a != a && b != b) return 0; if (a - a != 0 || b - b != 0) return 1e9; frexp(b, &e); return fabs(a - b) / ldexp(1, (e < -1021 ? -1021 : e) - 53); }
static void near(const char *what, double x, double got, double want, double most) { double u = ulps(got, want); if (u > most) { bad++; printf("%s(%.17g) = %.17g, not %.17g: %g off\n", what, x, got, want, u); } }
#define T(f, x, want) near(#f, x, f(x), want, 1)
int main(void)
{
    int i, e, q;
    double w;
    T(sin, 1, 0.8414709848078965); T(sin, 1e22, -0.8522008497671888); T(sin, 3.14159265358979, 3.2310891488651735e-15); T(cos, 1, 0.5403023058681398); T(cos, 1.5707963267948966, 6.123233995736766e-17); T(tan, 1, 1.5574077246549023); T(cos, 1e300, -0.5753861119575491);
    T(asin, 0.5, 0.5235987755982989); T(acos, 0.5, 1.0471975511965979); T(acos, -1, 3.141592653589793); T(atan, 1, 0.7853981633974483); T(atan, 1e10, 1.5707963266948966);
    T(exp, 1, 2.718281828459045); T(exp, -700, 9.85967654375977e-305); T(exp, 709, 8.218407461554972e+307); T(exp, 1e-10, 1.0000000001); T(expm1, 1e-10, 1.00000000005e-10); T(log, 2, 0.6931471805599453); T(log, 1e-300, -690.7755278982137); T(log10, 1000, 3); T(log2, 8, 3); T(log2, 0.1, -3.321928094887362); T(log1p, 1e-10, 9.9999999995e-11);
    T(sinh, 1, 1.1752011936438014); T(cosh, 1, 1.543080634815244); T(tanh, 0.5, 0.46211715726000973); T(asinh, 1, 0.881373587019543); T(acosh, 2, 1.3169578969248166); T(atanh, 0.5, 0.5493061443340549); T(cbrt, 27, 3); T(cbrt, -2, -1.2599210498948732); T(sqrt, 2, 1.4142135623730951);
    near("pow", 2, pow(2, 0.5), 1.4142135623730951, 1); near("pow", 10, pow(10, 308), 1e308, 1); near("pow", -3, pow(-3, 3), -27, 0); near("pow", 2, pow(2, -1074), 5e-324, 0); near("pow", 1.0000001, pow(1.0000001, 1e9), 2.6881038582144647e43, 1e6);
    near("atan2", 1, atan2(1, -1), 2.356194490192345, 1); near("atan2", -1, atan2(-1, -1), -2.356194490192345, 1); near("atan2", 0, atan2(-0.0, -1), -3.141592653589793, 0); near("hypot", 3, hypot(3, 4), 5, 0); near("hypot", 1e300, hypot(1e300, 1e300), 1.4142135623730952e300, 1);
    near("erf", 0.5, erf(0.5), 0.5204998778130465, 3); near("erf", 2, erf(2), 0.9953222650189527, 2); near("erfc", 1, erfc(1), 0.15729920705028513, 6); near("erfc", 3, erfc(3), 2.209049699858544e-05, 8); near("erfc", 0.1, erfc(0.1), 0.8875370839817152, 2); near("erfc", 20, erfc(20), 5.395865611607901e-176, 30);
    near("tgamma", 5, tgamma(5), 24, 0); near("tgamma", 0.5, tgamma(0.5), 1.772453850905516, 8); near("tgamma", 10.5, tgamma(10.5), 1133278.3889487855, 12); near("tgamma", 171, tgamma(171), 7.257415615307994e306, 200); near("tgamma", -1.5, tgamma(-1.5), 2.3632718012073544, 10); near("lgamma", 100, lgamma(100), 359.1342053695754, 3); near("lgamma", 0.5, lgamma(0.5), 0.5723649429247001, 8); near("lgamma", 1e6, lgamma(1e6), 12815504.569147611, 2);
    for (i = 1; i < 4000; i++) {
        double x = i * 0.0137, y = (i * 7919 % 4001 - 2000) * 0.031;
        near("sin2+cos2", x, sin(x) * sin(x) + cos(x) * cos(x), 1, 3); near("exp(log)", x, exp(log(x)), x, 6); near("tan(atan)", y, tan(atan(y)), y, 200); near("square", x, pow(x, 2), x * x, 0); near("cube", x, pow(x, 3), x * x * x, 2); near("1/x", x, pow(x, -1), 1 / x, 1);
        near("log2", x, log2(ldexp(1, i % 900)), i % 900, 0); near("sinh", y / 5, asinh(sinh(y / 5)), y / 5, 6); near("rem", y, fmod(y, 0.7) + 0.7 * trunc(y / 0.7), y, 300); near("fma", y, fma(x, y, 1), x * y + 1, 400);
    }
    printf("%d wrong\n", bad);
    printf("%g %g %g %g %g %g\n", floor(-1.5), ceil(-1.5), trunc(-1.5), round(-1.5), rint(-1.5), rint(2.5));
    printf("%g %g %g %g %ld %lld %ld\n", round(0.49999999999999994), round(2.5), round(-0.4), round(4503599627370497.0), lround(-2.5), llround(1e15 + 0.5), lrint(3.5));
    printf("%g %g %g %g\n", fmod(5.3, 2) , fmod(-5.3, 2), fmod(1e300, 7), fmod(5, INFINITY)); printf("%g %g ", remainder(5, 3), remainder(-7, 2)); w = remquo(29, 3, &q); printf("%g %d\n", w, q);
    w = frexp(10, &e); printf("%g %d ", w, e); w = frexp(5e-324, &e); printf("%g %d ", w, e); printf("%g %g %g\n", ldexp(1, -1074), ldexp(3, 1000), ldexp(1.5, -1074)); w = modf(-3.25, &w); printf("%g ", w); modf(-3.25, &w); printf("%g\n", w);
    printf("%d %d %g %g\n", ilogb(10), ilogb(0.1), logb(1e-310), copysign(3, -0.0)); printf("%g %g %g\n", nextafter(0, 1), nextafter(1, 2) - 1, nextafter(1, 0) - 1);
    printf("%g %g %g %g %g\n", fmax(NAN, 1), fmin(1, NAN), fmax(-1, 2), fdim(3, 5), fdim(5, 3)); printf("%d %d %d %d %d\n", isnan(NAN) != 0, isinf(-INFINITY) != 0, isfinite(1.0) != 0, signbit(-0.0) != 0, isnormal(1e-310) != 0);
    printf("%g %g %g %g %g %g\n", sqrt(-1) != sqrt(-1) ? 1. : 0., log(0), pow(0, -1), exp(-1000), exp(1000), atan(INFINITY)); printf("%g %g %g %g\n", pow(-1, INFINITY), pow(-8, 1.0 / 3) != pow(-8, 1.0 / 3) ? 1. : 0., pow(1, NAN), pow(NAN, 0));
    printf("%.8g %.8g %.8g %.8g %.8g\n", sinf(1), powf(2, 0.5f), sqrtf(2), floorf(-2.5f), fmodf(7.5f, 2)); printf("%.17g %.17g\n", fma(0.1, 10, -1), fma(1e308, 10, -INFINITY));
    return bad != 0;
}
