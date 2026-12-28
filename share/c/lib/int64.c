/* What the compiler calls for numbers of 64 bits: division, and the ways to float, double and back.
   The machine divides 32 bits at once; its doubles are the faster way to more. */
#include <stdint.h>

#define HI(x) ((uint32_t)((x) >> 32))
#define JOIN(hi, lo) ((uint64_t)(hi) << 32 | (lo))
#define TWO32 4294967296.0

static uint64_t whole(double d)                     /* 0 <= d < 2^64 */
{
    uint32_t hi = (uint32_t)(d * (1 / TWO32));
    return JOIN(hi, (uint32_t)(d - hi * TWO32));
}
uint64_t __udiv64(uint64_t a, uint64_t b)
{
    uint32_t ah = HI(a), bh = HI(b);
    uint64_t q;
    if ((ah | bh) == 0) return (uint32_t)a / (uint32_t)b;
    if ((ah | bh) < 1u << 21) {                      /* both fit a double: at most one too many */
        q = whole((double)a / (double)b);
        return q * b > a ? q - 1 : q;
    }
    if (b == 0) return (uint32_t)a / (uint32_t)b;    /* stops the program */
    q = 0;
    while (a >= b) {                                 /* never too many, and all but the last 50 bits at once */
        double d = (double)a / (double)b;
        uint64_t k = d < 2 ? 1 : whole(d * (1 - 0x1p-50));
        q += k;
        a -= k * b;
    }
    return q;
}
uint64_t __urem64(uint64_t a, uint64_t b)
{
    if ((HI(a) | HI(b)) == 0) return (uint32_t)a % (uint32_t)b;
    return a - __udiv64(a, b) * b;
}
int64_t __div64(int64_t a, int64_t b)
{
    uint64_t q = __udiv64(a < 0 ? -(uint64_t)a : a, b < 0 ? -(uint64_t)b : b);
    return (a ^ b) < 0 ? -q : q;
}
int64_t __rem64(int64_t a, int64_t b)
{
    uint64_t r = __urem64(a < 0 ? -(uint64_t)a : a, b < 0 ? -(uint64_t)b : b);
    return a < 0 ? -r : r;
}
uint64_t __double_ull(double d)
{
    if (!(d > -1)) return d < 0 ? (uint64_t)-(int64_t)whole(-d < 0x1p63 ? -d : 0) : 0;
    return d < 0x1p64 ? whole(d) : UINT64_MAX;
}
int64_t __double_ll(double d)
{
    if (d >= 0x1p63) return INT64_MAX;
    if (d < 0) return d > -0x1p63 ? -(int64_t)whole(-d) : INT64_MIN;
    return d == d ? (int64_t)whole(d) : 0;
}
float __ull_float(uint64_t v)
{
    if (HI(v) >= 1u << 21 && ((uint32_t)v & 0x7FF)) v = (v & ~0x7FFull) | 0x800;      /* so that it is rounded only once */
    return (float)(double)v;
}
float __ll_float(int64_t v) { return v < 0 ? -__ull_float(-(uint64_t)v) : __ull_float(v); }
