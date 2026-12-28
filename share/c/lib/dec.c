/* Between binary and decimal, always exact. */
#include <string.h>
#include <math.h>
#include "dec.h"

static void trim(struct dec *n)
{
    while (n->lo < n->hi && n->d[n->lo] == 0) n->lo++;
    while (n->hi > n->lo && n->d[n->hi - 1] == 0) n->hi--;
}
void __dec_shift(struct dec *n, int k)
{
    uint32_t t, more = 0;
    int i, s;
    while (k > 0 && n->lo < n->hi) {
        s = k < 16 ? k : 16;
        for (i = n->hi - 1; i >= n->lo; i--) { t = (n->d[i] << s) + more; more = t / 10000; n->d[i] = t - more * 10000; }
        while (more && n->lo > 0) { n->d[--n->lo] = more % 10000; more /= 10000; }
        trim(n);
        k -= s;
    }
    while (k < 0 && n->lo < n->hi) {
        s = -k < 16 ? -k : 16;
        more = 0;
        for (i = n->lo; i < n->hi; i++) { t = more * 10000 + n->d[i]; n->d[i] = t >> s; more = t & ((1u << s) - 1); }
        while (more && n->hi < DEC_SIZE) { t = more * 10000; n->d[n->hi++] = t >> s; more = t & ((1u << s) - 1); }
        if (more) n->d[DEC_SIZE - 1] |= 1;           /* too far behind to count, but not nothing */
        trim(n);
        k += s;
    }
}
void __dec_set(struct dec *n, double v)
{
    uint32_t hi = __f64_hi(v), a, b;
    int e = hi >> 20 & 0x7FF;
    double m = __f64_make(__f64_lo(v), e ? (hi & 0xFFFFF) | 0x43300000 : hi & 0xFFFFF), q;       /* 2^52 + the bits */
    if (!e) { m = __f64_make(__f64_lo(v), (hi & 0xFFFFF) | 0x43300000) - 0x1p52; e = 1; }
    memset(n, 0, sizeof *n);
    q = floor(m / 1e8);
    if (q * 1e8 > m) q--;
    a = (uint32_t)q;
    b = (uint32_t)(m - q * 1e8);
    n->lo = DEC_POINT - 4;
    n->hi = DEC_POINT;
    n->d[n->lo] = a / 10000; n->d[n->lo + 1] = a % 10000; n->d[n->lo + 2] = b / 10000; n->d[n->lo + 3] = b % 10000;
    trim(n);
    __dec_shift(n, e - 1075);
}
static const uint32_t tens[4] = { 1, 10, 100, 1000 };
int __dec_top(const struct dec *n)
{
    uint32_t v;
    int k;
    if (n->lo == n->hi) return 0;
    v = n->d[n->lo];
    k = v >= 1000 ? 3 : v >= 100 ? 2 : v >= 10 ? 1 : 0;
    return (DEC_POINT - 1 - n->lo) * 4 + k;
}
int __dec_digit(const struct dec *n, int power)
{
    int i = DEC_POINT - 1 - (power >> 2);
    return i < n->lo || i >= n->hi ? 0 : n->d[i] / tens[power & 3] % 10;
}
void __dec_round(struct dec *n, int places)
{
    int i = DEC_POINT + (places >> 2), r = places & 3, j, odd, up;
    uint32_t unit = r ? tens[4 - r] : 10000, low;
    if (i >= n->hi) return;
    if (i < n->lo - 1 || i < 1) { n->lo = n->hi = DEC_POINT; return; }
    low = i < n->lo ? 0 : n->d[i] % unit;
    odd = r ? i >= n->lo && n->d[i] / unit & 1 : i > n->lo && n->d[i - 1] & 1;
    up = low > unit / 2 || low == unit / 2 && (odd || i + 1 < n->hi);
    for (j = i + 1; j < n->hi; j++) n->d[j] = 0;
    if (i < n->lo) n->d[i] = 0;
    n->d[i] -= low;
    n->hi = i + 1;
    if (n->lo > i) n->lo = i;
    if (up) {
        n->d[i] += unit;
        for (j = i; j > 0 && n->d[j] >= 10000; j--) { n->d[j] -= 10000; if (j == n->lo) n->d[--n->lo] = 0; n->d[j - 1]++; }
    }
    trim(n);
}
double __dec_double(struct dec *n, int bits, int least)
{
    int e = 0, k, i;
    double m = 0;
    if (n->lo == n->hi) return 0;
    /* bring it to a whole number of `bits` bits, or fewer if it is so small */
    for (;;) {
        k = (__dec_top(n) * 3402 >> 10) + 1;         /* about its number of bits before the point, off by one or two */
        k = bits - k;
        if (e - k < least) k = e - least;
        if (k >= -1 && k <= 1) break;
        __dec_shift(n, k);
        e -= k;
        if (n->lo == n->hi) return 0;
    }
    for (;;) {                                       /* and now exactly */
        for (m = 0, i = n->lo; i < DEC_POINT; i++) m = m * 10000 + n->d[i];
        if (m >= ldexp(1, bits)) { __dec_shift(n, -1); e++; }
        else if (m < ldexp(1, bits - 1) && e > least) { __dec_shift(n, 1); e--; }
        else break;
    }
    __dec_round(n, 0);
    for (m = 0, i = n->lo; i < DEC_POINT; i++) m = m * 10000 + n->d[i];
    return ldexp(m, e);
}
