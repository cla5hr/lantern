/* text to numbers, all the ways */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <errno.h>
#include <limits.h>
#include <math.h>

static uint32_t s = 99;
static uint32_t rnd(void) { s = s * 1664525u + 1013904223u; return s >> 3 ^ s << 7; }
static void d(const char *t) { char *e; double v; errno = 0; v = strtod(t, &e); printf("%s -> %.17g %d %d\n", t, v, (int)(e - t), errno == ERANGE); }
static void l(const char *t, int base) { char *e; long v; long long w; unsigned long u; errno = 0; v = strtol(t, &e, base); printf("%s/%d -> %ld %d %d", t, base, v, (int)(e - t), errno == ERANGE); errno = 0; u = strtoul(t, NULL, base); printf(" %lu %d", u, errno == ERANGE); errno = 0; w = strtoll(t, NULL, base); printf(" %lld %d\n", w, errno == ERANGE); }

int main(void)
{
    int a, b, c, n, i, bad = 0;
    float f;
    double x, y;
    char t[100], u[100];
    long long q;
    unsigned h;
    short sh;
    signed char ch;
    d("0"); d("1"); d("-1.5"); d("  3.25e2x"); d("1e400"); d("-1e400"); d("1e-400"); d("4.9e-324"); d("2.4e-324"); d("2.5e-324"); d("2.2250738585072014e-308");
    d("1.7976931348623157e308"); d("1.7976931348623159e308"); d("9007199254740993"); d("9007199254740992.99999999999999999999999"); d("9007199254740993.00000000000000000000001"); d(".5"); d("5."); d("."); d("e5"); d("1e"); d("1e+"); d("0x1.8p1"); d("0x"); d("0x.8"); d("0x1p-1074"); d("0x1p-1075"); d("0x1.fffffffffffff8p0"); d("inf"); d("-Infinity"); d("infx"); d("0.1e1"); d("123456789012345678901234567890"); d("0.000000000000000000000000000001234567890123456789012345678901234567890");
    d("179769313486231580793728971405303415079934132710037826936173778980444968292764750946649017977587207096330286416692887910946555547851940402630657488671505820681908902000708383676273854845817711531764475730270069855571366959622842914819860834936475292719074168444365510704342711559699508093042880");
    for (i = 0; i < 20000; i++) {
        union { uint64_t i; double d; float f[2]; uint32_t w[2]; } r, z;
        r.i = (uint64_t)rnd() << 32 | rnd();
        if (r.d != r.d || r.d - r.d != 0) continue;
        sprintf(t, i & 1 ? "%.17g" : "%.16e", r.d);
        z.d = strtod(t, NULL);
        if (z.i != r.i) { if (!bad++) printf("bad %s\n", t); }
        if (r.f[0] == r.f[0] && r.f[0] - r.f[0] == 0) { sprintf(t, "%.9g", r.f[0]); z.f[1] = strtof(t, NULL); if (z.w[1] != r.w[0] && r.f[0] != 0) { if (!bad++) printf("bad float %s\n", t); } }
    }
    printf("%d bad\n", bad);
    l("0", 10); l("123", 10); l("-123abc", 10); l("0x1F", 16); l("0x1F", 0); l("017", 0); l("zz", 36); l("2147483647", 10); l("2147483648", 10); l("-2147483648", 10); l("-2147483649", 10); l("99999999999999999999", 10); l("-99999999999999999999", 10); l("", 10); l("+", 10); l("0x", 16); l("0xg", 0); l("  -7", 0); l("1010", 2); l("4294967295", 10); l("9223372036854775807", 10);
    printf("%d %ld %lld %g\n", atoi("  42x"), atol("-7"), atoll("123456789012345"), atof("1.25e1"));

    n = sscanf("12 34,56 7.5 abc def", "%d %d,%d %f %s", &a, &b, &c, &f, t); printf("%d: %d %d %d %g %s\n", n, a, b, c, f, t);
    n = sscanf("0x1f 017 9", "%i %i %i", &a, &b, &c); printf("%d: %d %d %d\n", n, a, b, c);
    n = sscanf("ff 77 4000000000", "%x %o %u", &h, &a, &b); printf("%d: %u %d %u\n", n, h, a, b);
    n = sscanf("key = value with spaces\n", "%[a-z] = %[^\n]", t, u); printf("%d: %s|%s\n", n, t, u);
    n = sscanf("abcdef", "%3c%n%s", t, &a, u); t[3] = 0; printf("%d: %s %d %s\n", n, t, a, u);
    n = sscanf("12345", "%2d%3d", &a, &b); printf("%d: %d %d\n", n, a, b);
    n = sscanf("1.5e3 -2.25", "%lf %lf", &x, &y); printf("%d: %g %g\n", n, x, y);
    n = sscanf("-123456789012 70000 300", "%lld %hd %hhd", &q, &sh, &ch); printf("%d: %lld %d %d\n", n, q, sh, ch);
    n = sscanf("5 apples", "%d %*s %d", &a, &b); printf("%d: %d\n", n, a);
    n = sscanf("", "%d", &a); printf("%d\n", n);
    n = sscanf("x", "%d", &a); printf("%d\n", n);
    n = sscanf("10%", "%d%%%n", &a, &b); printf("%d: %d %d\n", n, a, b);
    n = sscanf("1-2-3", "%d-%d-%d", &a, &b, &c); printf("%d: %d %d %d\n", n, a, b, c);
    n = sscanf("  x y", " %c %c", t, u); printf("%d: %c%c\n", n, t[0], u[0]);
    n = sscanf("]a-z]", "%[]a]%s", t, u); printf("%d: %s %s\n", n, t, u);
    return 0;
}
