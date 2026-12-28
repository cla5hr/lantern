/* Text to floating point, always the nearest number. */
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <errno.h>
#include <math.h>
#include "dec.h"

static double hex(const char **from, int bits, int least)        /* behind 0x: digits with a point and p; bits beyond the last become one */
{
    const char *p = *from;
    uint64_t m = 0;
    int e = 0, point = 0, some = 0, top, drop;
    for (;; p++) {
        int c = *p, d;
        if (c == '.' && !point) { point = 1; continue; }
        if (!isxdigit((unsigned char)c)) break;
        d = c <= '9' ? c - '0' : (c | 32) - 'a' + 10;
        some = 1;
        if (m >> 59) { m |= d != 0; if (!point) e += 4; } else { m = m << 4 | d; if (point) e -= 4; }
    }
    if (!some) return 0;                             /* *from stays */
    *from = p;
    if ((*p | 32) == 'p') {
        const char *q = p + 1;
        int minus = *q == '-', x = 0;
        if (*q == '-' || *q == '+') q++;
        if (isdigit((unsigned char)*q)) { for (; isdigit((unsigned char)*q); q++) if (x < 100000) x = x * 10 + *q - '0'; e += minus ? -x : x; *from = q; }
    }
    if (!m) return 0;
    for (top = 0; m >> top > 1; top++) ;
    if (top + e > 1100) return HUGE_VAL;
    drop = top + 1 - bits;
    if (e + drop < least) drop = least - e;
    if (drop > 0) {
        uint64_t low, half;
        if (drop > 63) return 0;
        low = m & ((1ull << drop) - 1);
        half = 1ull << (drop - 1);
        m >>= drop;
        if (low > half || low == half && m & 1) m++;
        e += drop;
    }
    return ldexp((double)m, e);
}
static int word(const char *s, const char *w) { while (*w && (*s | 32) == *w) { s++; w++; } return !*w; }
double __strtod(const char *s, char **end, int bits, int least, double most)
{
    static const double tens[23] = { 1, 1e1, 1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15, 1e16, 1e17, 1e18, 1e19, 1e20, 1e21, 1e22 };
    const char *p = s, *from, *digits;
    int minus = 0, n = 0, exp = 0, e = 0, point = 0, some = 0;
    double v = 0;
    while (isspace((unsigned char)*p)) p++;
    if (*p == '-' || *p == '+') minus = *p++ == '-';
    from = p;
    if (word(p, "inf")) { v = HUGE_VAL; p += word(p, "infinity") ? 8 : 3; goto done; }
    if (word(p, "nan")) {
        v = NAN;
        p += 3;
        if (*p == '(') { const char *q = p + 1; while (isalnum((unsigned char)*q) || *q == '_') q++; if (*q == ')') p = q + 1; }
        goto done;
    }
    if (*p == '0' && (p[1] | 32) == 'x') {
        const char *q = p + 2;
        v = hex(&q, bits, least);
        if (v == 0 && q[-1] != 'x' && q[-1] != 'X') { const char *z = p + 2; while (*z == '0' || *z == '.') z++; if (isxdigit((unsigned char)*z)) errno = ERANGE; }
        p = q == p + 2 ? p + 1 : q;
        if (v > most) { v = HUGE_VAL; errno = ERANGE; }
        goto done;
    }
    while (*p == '0') { p++; some = 1; }             /* zeros in front count nothing */
    if (*p == '.') { point = 1; p++; while (*p == '0') { p++; some = 1; exp--; } }
    digits = p;
    for (;; p++) {                                   /* v: the first 15 digits; exp: how far the point is behind the first digit */
        if (*p == '.' && !point) { point = 1; continue; }
        if (!isdigit((unsigned char)*p)) break;
        some = 1;
        if (n < 15) v = v * 10 + (*p - '0');
        n++;
        if (!point) exp++;
    }
    if (!some) { p = s; minus = 0; goto done; }
    from = p;
    if ((*p | 32) == 'e') {
        const char *q = p + 1;
        int less = *q == '-';
        if (*q == '-' || *q == '+') q++;
        if (isdigit((unsigned char)*q)) { for (; isdigit((unsigned char)*q); q++) if (e < 100000) e = e * 10 + *q - '0'; if (less) e = -e; p = q; }
    }
    if (n == 0) { v = 0; goto done; }
    e += exp;                                        /* the number is 0.DIGITS * 10^e */
    if (n <= 15 && e - n >= -22 && e - n <= 22) {    /* two numbers without error and one operation */
        v = e < n ? v / tens[n - e] : v * tens[e - n];
        if (bits == 53) goto done;
    }
    if (e > 310) { v = HUGE_VAL; errno = ERANGE; goto done; }
    if (e < -400) { v = 0; errno = ERANGE; goto done; }
    {
        struct dec d;
        int place = e - 1;                           /* power of ten of the digit */
        memset(&d, 0, sizeof d);
        d.lo = DEC_POINT - 1 - (place >> 2);
        d.hi = d.lo;
        for (; digits < from; digits++) {
            static const uint32_t w[4] = { 1, 10, 100, 1000 };
            int i = DEC_POINT - 1 - (place >> 2);
            if (*digits == '.') continue;
            if (i < DEC_SIZE - 2) { d.d[i] += (*digits - '0') * w[place & 3]; d.hi = i + 1; }
            else if (*digits != '0') { d.d[DEC_SIZE - 2] |= 1; d.hi = DEC_SIZE - 1; }
            place--;
        }
        while (d.lo < d.hi && !d.d[d.lo]) d.lo++;
        v = __dec_double(&d, bits, least);
        if (v > most) { v = HUGE_VAL; errno = ERANGE; }
        else if (v == 0) errno = ERANGE;
    }
done:
    if (end) *end = (char *)p;
    return minus ? -v : v;
}
double strtod(const char *s, char **end) { return __strtod(s, end, 53, -1074, 0x1.fffffffffffffp1023); }
float strtof(const char *s, char **end) { return (float)__strtod(s, end, 24, -149, 0x1.fffffep127); }
long double strtold(const char *s, char **end) { return strtod(s, end); }
double atof(const char *s) { return strtod(s, NULL); }
