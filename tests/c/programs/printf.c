/* every conversion with every flag, and doubles from one end to the other */
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <float.h>
#include <limits.h>
#include <inttypes.h>

static uint32_t s = 12345;
static uint32_t rnd(void) { s = s * 1664525u + 1013904223u; return s >> 3 ^ s << 7; }
static double any(void) { union { uint64_t i; double d; } u; do u.i = (uint64_t)rnd() << 32 | rnd(); while (u.d != u.d || u.d - u.d != 0); return u.d; }
static unsigned long long sum;
static void eat(const char *p) { while (*p) sum = (sum ^ (unsigned char)*p++) * 1099511628211ull; }

int main(void)
{
    static const char *flags[] = { "", "-", "+", " ", "#", "0", "-+", "+0", " 0", "#0", "-#", "+#" };
    static const char *sizes[] = { "", "1", "8", "20", ".0", ".1", ".5", "10.3", "3.10", "25.15" };
    char f[32], b[1200];
    int i, j, k, n = 0;
    for (i = 0; i < 12; i++) for (j = 0; j < 10; j++) {
        static const int ints[] = { 0, 1, -1, 42, -12345, INT_MAX, INT_MIN };
        static const double reals[] = { 0, 1, -1, 0.5, 1.5, 2.5, 123.456, -0.0001, 1e10, 9.9999999, 99999.95, 1e-7, 1e100, 0.1 };
        for (k = 0; k < 7; k++) {
            sprintf(f, "%%%s%sd|", flags[i], sizes[j]);
            if (i != 4 && i < 9) { n += sprintf(b, f, ints[k]); eat(b); }
            if (k == 3 && j < 4 && i < 6 && i != 4) printf(f, ints[k]);
            if (i == 0 || i == 1 || i == 4 || i == 5 || i > 8) { sprintf(f, "%%%s%sx|", i == 11 ? "#" : flags[i], sizes[j]); n += sprintf(b, f, ints[k]); eat(b); sprintf(f, "%%%s%so|", i == 11 ? "#" : flags[i], sizes[j]); n += sprintf(b, f, ints[k]); eat(b); }
        }
        for (k = 0; k < 14; k++) {
            const char *c;
            for (c = "feEgGaA"; *c; c++) { if (*c == 'a' || *c == 'A') if (strchr(sizes[j], '.') == NULL) continue; sprintf(f, "%%%s%s%c|", flags[i], sizes[j], *c); n += sprintf(b, f, reals[k]); eat(b); if (k == 6 && i < 3 && j % 3 == 2) printf("%s", b); }
        }
        puts("");
    }
    printf("%d %016llx\n", n, sum);
    for (i = 0; i < 3000; i++) { double d = any(); n = sprintf(b, "%.17g %.3g %e %.20e %g", d, d, d, d, (double)(float)i / 7); eat(b); if (i < 8) puts(b); if (fabs(d) < 1e30) { sprintf(b, "%f %.0f %.12f", d, d, d); eat(b); if (i < 40) puts(b); } }
    printf("%016llx\n", sum);
    printf("%.0f %.0f %.0f %.0f %.1f %.1f %.2f\n", 0.5, 1.5, 2.5, 3.5, 0.25, 0.35, 1.005);
    printf("%.30f\n%.60e\n%.1074f\n", 0.1, DBL_MAX, 5e-324);
    printf("%g %G %e %f %F %5f|%-6f|%06f\n", INFINITY, -INFINITY, INFINITY, -INFINITY, INFINITY, INFINITY, INFINITY, INFINITY);
    printf("%hhd %hhu %hd %hu %ld %lu %lld %llu %zu %td %jd\n", 300, 300, 70000, 70000, -5L, 5UL, LLONG_MIN, ULLONG_MAX, sizeof(int), (ptrdiff_t)-3, (intmax_t)9);
    printf("%s|%10s|%-10s|%.2s|%10.1s|%c%c|%5c|%-5c|%%\n", "abc", "abc", "abc", "abc", "abc", 'x', 'y', 'z', 'w');
    printf("%*d|%-*d|%.*f|%*.*f|%.*s\n", 6, 42, 6, 42, 2, 3.14159, 8, 3, 2.71828, 2, "xyz");
    printf("%#x %#X %#o %#x %#.3x %#llx\n", 255, 255, 8, 0, 1, 1ull << 40);
    printf("%" PRId64 " %" PRIu32 " %" PRIx8 "\n", (int64_t)-1234567890123, (uint32_t)4000000000u, (uint8_t)200);
    n = snprintf(b, 5, "%s", "too long");
    printf("%d %s %d\n", n, b, snprintf(NULL, 0, "%d", 12345));
    printf("abc%nxyz", &n); printf(" %d\n", n);
    printf("%a %a %.3a %A\n", 1.0, 0.1, 1.999, -3.5);
    return 0;
}
