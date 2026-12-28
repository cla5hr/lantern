/* numbers of 64 bits, and what happens between types */
#include <stdio.h>
#include <stdint.h>
#include <limits.h>
static uint64_t s = 88172645463325252ull;
static uint64_t rnd(void) { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return s; }
static int64_t slow_div(int64_t a, int64_t b, int64_t *r) { uint64_t x = a < 0 ? -(uint64_t)a : a, y = b < 0 ? -(uint64_t)b : b, q = 0, t = 0; int i; for (i = 63; i >= 0; i--) { int top = t >> 63; t = t << 1 | (x >> i & 1); if (top || t >= y) { t -= y; q |= 1ull << i; } } *r = a < 0 ? -(int64_t)t : (int64_t)t; return (a < 0) != (b < 0) ? -(int64_t)q : (int64_t)q; }
static long long conv(double d) { return (long long)d; }
int main(void)
{
    int i, bad = 0; uint64_t sum = 0; long long big = LLONG_MAX; unsigned u = 4000000000u; int n = -7; signed char c = -100; unsigned char uc = 200; short sh = -30000; unsigned short us = 60000; float f = 16777217; double d;
    for (i = 0; i < 30000; i++) { int64_t a = (int64_t)rnd() >> rnd() % 64, b = (int64_t)rnd() >> rnd() % 64, r, q; if (!b || b == -1) continue; q = slow_div(a, b, &r); if (a / b != q || a % b != r) { if (!bad++) printf("%lld / %lld\n", (long long)a, (long long)b); }
        { uint64_t x = a, y = b, h = (x >> 32) * (uint32_t)y + (uint32_t)x * (y >> 32), l = (uint32_t)x * (uint64_t)(uint32_t)y; if (x * y != l + (h << 32)) bad++; if ((x / y) * y + x % y != x || x % y >= y) bad++; }
        d = (double)a; if ((int64_t)d != a && (a < 1ll << 53 && a > -(1ll << 53))) bad++; sum = sum * 31 + (a < b) + (a <= b) * 2 + ((uint64_t)a > (uint64_t)b) * 4 + (a >> (b & 63)) + (a << (b & 63)) + ((uint64_t)a >> (b & 63)) + (uint32_t)(float)a % 1000; }
    printf("%d bad %llu\n", bad, (unsigned long long)sum);
    printf("%lld %llu %lld\n", big, (unsigned long long)big + 1, -big - 1); printf("%d %d %d\n", n / 2, n % 2, n >> 1); printf("%u %u %lld %lld\n", n / 2u, u + n, (long long)u + n, (long long)n + u); printf("%d %d %d\n", -1 < 0u, -1 < 0ll, (unsigned char)-1 > 0);
    printf("%d %d %d %d %d\n", c + uc, sh * us, c << 2, uc << 24, (us << 16) >> 16); printf("%d %d %d %d\n", (signed char)200, (short)70000, (unsigned char)-1, (int)4000000000u); printf("%d %d %d\n", ~uc, -c, !sh); c += 200; uc *= 2; sh -= 10000; us++; printf("%d %d %d %d\n", c, uc, sh, us);
    printf("%.1f %.1f %g %g\n", f, (float)u, (double)(float)0.1, (float)1e10 / 3); printf("%d %d %u %lld %lld %llu\n", (int)3.99, (int)-3.99, (unsigned)3e9, conv(1e15 + 0.7), conv(-1e18), (unsigned long long)1.5e19); printf("%.17g %.17g %.17g\n", (double)LLONG_MAX, (double)ULLONG_MAX, (double)(1ll << 53) + 1); printf("%.9g %.9g %.9g\n", (float)16777219ll, (float)0x7FFFFFBFFFFFFFFFll, (float)0xFFFFFF7FFFFFFFFFull);
    printf("%lld %lld %llx\n", 1ll << 40, -1ll >> 63, 0xFFull << 56); printf("%zu %zu %zu %zu\n", sizeof(1 ? c : sh), sizeof(c + 1ll), sizeof(1.0f * 2), sizeof('a')); printf("%lld\n", (long long)INT_MIN * INT_MIN); printf("%lld %llu\n", (long long)n * u, (unsigned long long)n * u); printf("%x %llx\n", 0x80000000 >> 4, (long long)(int)0x80000000 >> 4); i = 5; big = i; big += 0.5; big -= 1u; printf("%lld\n", big); i *= 2.6; printf("%d\n", i); u = 5; u -= 6; printf("%u %d\n", u, u > 0); printf("%d %d\n", (int)(char)0x1FF, 'a' - 'b' < 0u);
    return 0;
}
