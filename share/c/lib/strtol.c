/* Text to whole numbers. */
#include <stdlib.h>
#include <inttypes.h>
#include <limits.h>
#include <errno.h>
#include <ctype.h>

static uint64_t scan(const char *s, char **end, int base, uint64_t most, uint64_t least)    /* least: how far a negative one may go; 0: as if it had no sign */
{
    const char *p = s, *from;
    uint64_t v = 0;
    int minus = 0, over = 0;
    while (isspace((unsigned char)*p)) p++;
    if (*p == '-' || *p == '+') minus = *p++ == '-';
    if ((base == 0 || base == 16) && *p == '0' && (p[1] | 32) == 'x' && isxdigit((unsigned char)p[2])) { p += 2; base = 16; }
    else if ((base == 0 || base == 2) && *p == '0' && (p[1] | 32) == 'b' && (p[2] == '0' || p[2] == '1')) { p += 2; base = 2; }
    else if (base == 0) base = *p == '0' ? 8 : 10;
    for (from = p;; p++) {
        unsigned d = (unsigned char)*p;
        d = d - '0' < 10 ? d - '0' : (d | 32) - 'a' < 26 ? (d | 32) - 'a' + 10 : 99;
        if (d >= base) break;
        if (v >> 32 == 0) v = (uint32_t)v * (uint64_t)(uint32_t)base + d;
        else {
            if (v > (UINT64_MAX - d) / base) over = 1;
            v = v * base + d;
        }
    }
    if (end) *end = (char *)(p == from ? s : p);
    if (p == from) return 0;
    if (over || v > (minus && least ? least : most)) { errno = ERANGE; return minus && least ? -least : most; }
    return minus ? -v : v;
}
long strtol(const char *s, char **end, int base) { return (long)scan(s, end, base, LONG_MAX, 2147483648u); }
unsigned long strtoul(const char *s, char **end, int base) { return (unsigned long)scan(s, end, base, ULONG_MAX, 0); }
long long strtoll(const char *s, char **end, int base) { return (long long)scan(s, end, base, LLONG_MAX, 1ull << 63); }
unsigned long long strtoull(const char *s, char **end, int base) { return scan(s, end, base, ULLONG_MAX, 0); }
intmax_t strtoimax(const char *s, char **end, int base) { return strtoll(s, end, base); }
uintmax_t strtoumax(const char *s, char **end, int base) { return strtoull(s, end, base); }
int atoi(const char *s) { return strtol(s, NULL, 10); }
long atol(const char *s) { return strtol(s, NULL, 10); }
long long atoll(const char *s) { return strtoll(s, NULL, 10); }
