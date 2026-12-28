/* The printf family. */
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <errno.h>
#include "sys.h"
#include "file.h"
#include "dec.h"

enum { LEFT = 1, PLUS = 2, SPACE = 4, ALT = 8, ZERO = 16 };
struct out { FILE *f; int n; };
struct spec { int flags, width, prec; };            /* prec -1: not given */

static void put(struct out *o, const char *s, size_t n) { o->n += n; if (n) __put(s, n, o->f); }
static void fill(struct out *o, int c, int n)
{
    char b[32];
    if (n <= 0) return;
    memset(b, c, sizeof b);
    for (; n > 32; n -= 32) put(o, b, 32);
    put(o, b, n);
}
/* head (a sign or 0x), then zeros, then s: with as many blanks or zeros as the width asks for */
static void field(struct out *o, const struct spec *p, const char *head, int zeros, const char *s, int n)
{
    int k = strlen(head), pad = p->width - k - zeros - n;
    if (pad > 0 && !(p->flags & (LEFT | ZERO))) fill(o, ' ', pad);
    put(o, head, k);
    if (pad > 0 && (p->flags & (LEFT | ZERO)) == ZERO) fill(o, '0', pad);
    fill(o, '0', zeros);
    put(o, s, n);
    if (pad > 0 && p->flags & LEFT) fill(o, ' ', pad);
}
static char *digits(char *end, uint64_t v, int base, int upper)
{
    const char *set = upper ? "0123456789ABCDEF" : "0123456789abcdef";
    uint32_t w;
    if (base == 10) {
        while (v >> 32) { uint64_t q = v / 1000000000; w = (uint32_t)(v - q * 1000000000); v = q; { int i; for (i = 0; i < 9; i++) { *--end = '0' + w % 10; w /= 10; } } }
        for (w = (uint32_t)v; w; w /= 10) *--end = '0' + w % 10;
        return end;
    }
    {
        int s = base == 16 ? 4 : base == 8 ? 3 : 1;
        while (v >> 32) { *--end = set[(uint32_t)v & (base - 1)]; v >>= s; }
        for (w = (uint32_t)v; w; w >>= s) *--end = set[w & (base - 1)];
    }
    return end;
}
static void whole(struct out *o, struct spec *p, uint64_t v, int minus, int c)
{
    char b[66], *e = b + sizeof b, *s;
    const char *head = minus ? "-" : c == 'd' && p->flags & PLUS ? "+" : c == 'd' && p->flags & SPACE ? " " : "";
    int base = (c | 32) == 'x' ? 16 : c == 'o' ? 8 : (c | 32) == 'b' ? 2 : 10, zeros;
    s = digits(e, v, base, c == 'X');
    zeros = p->prec - (int)(e - s);
    if (p->prec < 0) { if (s == e) zeros = 1; } else p->flags &= ~ZERO;
    if (p->flags & ALT && v) { if (base == 16) head = c == 'x' ? "0x" : "0X"; else if (base == 2) head = c == 'b' ? "0b" : "0B"; }
    if (p->flags & ALT && base == 8 && zeros <= 0) zeros = 1;
    field(o, p, head, zeros > 0 ? zeros : 0, s, e - s);
}
static void hex_float(struct out *o, struct spec *p, double v, const char *sign, int upper)
{
    uint32_t hi = __f64_hi(v) & 0x7FFFFFFF;
    uint64_t m = (uint64_t)(hi & 0xFFFFF) << 32 | __f64_lo(v);
    int e = hi >> 20, i, n;
    char b[40], *s = b, head[4];
    if (e) { m |= 1ull << 52; e -= 1023; } else e = m ? -1022 : 0;
    if (p->prec >= 0 && p->prec < 13) {
        int drop = 52 - p->prec * 4;
        uint64_t low = m & ((1ull << drop) - 1), half = 1ull << (drop - 1);
        m >>= drop;
        if (low > half || low == half && m & 1) m++;
        m <<= drop;
    }
    strcpy(stpcpy(head, sign), upper ? "0X" : "0x");
    *s++ = '0' + (int)(m >> 52);
    m &= (1ull << 52) - 1;
    n = p->prec < 0 || p->prec > 13 ? 13 : p->prec;
    if (p->prec < 0) while (n > 0 && !(m >> (52 - n * 4) & 15)) n--;
    if (n || p->prec > 0 || p->flags & ALT) *s++ = '.';
    for (i = 1; i <= n; i++) *s++ = (upper ? "0123456789ABCDEF" : "0123456789abcdef")[m >> (52 - i * 4) & 15];
    {
        char t[12], *q = t + sizeof t, *r = digits(q, e < 0 ? -e : e, 10, 0);
        int more = p->prec > 13 ? p->prec - 13 : 0, all;
        if (r == q) *--r = '0';
        *--r = e < 0 ? '-' : '+';
        *--r = upper ? 'P' : 'p';
        all = strlen(head) + (s - b) + more + (q - r);
        if (!(p->flags & (LEFT | ZERO))) fill(o, ' ', p->width - all);
        put(o, head, strlen(head));
        if ((p->flags & (LEFT | ZERO)) == ZERO) fill(o, '0', p->width - all);
        put(o, b, s - b);
        fill(o, '0', more);
        put(o, r, q - r);
        if (p->flags & LEFT) fill(o, ' ', p->width - all);
    }
}
static void row(struct out *o, const struct dec *d, int from, int n)      /* n digits, the first for 10^from */
{
    char b[64];
    while (n > 0) {
        int k = n < 64 ? n : 64, i;
        for (i = 0; i < k; i++) b[i] = '0' + __dec_digit(d, from - i);
        put(o, b, k);
        from -= k;
        n -= k;
    }
}
static void real(struct out *o, struct spec *p, double v, int c)
{
    struct dec d;
    const char *sign = __f64_hi(v) >> 31 && v == v ? "-" : p->flags & PLUS ? "+" : p->flags & SPACE ? " " : "";
    int upper = !(c & 32), prec = p->prec < 0 ? 6 : p->prec, top, exp, before, all, dot;
    char e[8];
    c |= 32;
    if (v != v || fabs(v) == HUGE_VAL) {
        p->flags &= ~ZERO;
        field(o, p, sign, 0, v != v ? upper ? "NAN" : "nan" : upper ? "INF" : "inf", 3);
        return;
    }
    v = fabs(v);
    if (c == 'a') { hex_float(o, p, v, sign, upper); return; }
    __dec_set(&d, v);
    exp = c == 'e';
    if (c == 'g') {
        if (prec == 0) prec = 1;
        __dec_round(&d, prec - 1 - __dec_top(&d));
        top = __dec_top(&d);
        exp = top < -4 || top >= prec;
        prec = exp ? prec - 1 : prec - 1 - top;
        if (!(p->flags & ALT)) while (prec > 0 && __dec_digit(&d, (exp ? top : 0) - prec) == 0) prec--;       /* no zeros at the end */
    }
    else __dec_round(&d, exp ? prec - __dec_top(&d) : prec);
    top = __dec_top(&d);
    before = exp ? 1 : top < 0 ? 1 : top + 1;
    dot = prec > 0 || p->flags & ALT;
    e[0] = 0;
    if (exp) {
        int x = top < 0 ? -top : top, i = 0;
        e[i++] = upper ? 'E' : 'e';
        e[i++] = top < 0 ? '-' : '+';
        if (x >= 100) { e[i++] = '0' + x / 100; x %= 100; }
        e[i++] = '0' + x / 10;
        e[i++] = '0' + x % 10;
        e[i] = 0;
    }
    all = strlen(sign) + before + dot + prec + strlen(e);
    if (!(p->flags & (LEFT | ZERO))) fill(o, ' ', p->width - all);
    put(o, sign, strlen(sign));
    if ((p->flags & (LEFT | ZERO)) == ZERO) fill(o, '0', p->width - all);
    row(o, &d, exp ? top : before - 1, before);
    if (dot) put(o, ".", 1);
    row(o, &d, exp ? top - 1 : -1, prec);
    put(o, e, strlen(e));
    if (p->flags & LEFT) fill(o, ' ', p->width - all);
}
static int format(FILE *f, const char *s, va_list list)
{
    struct out o;
    o.f = f;
    o.n = 0;
    for (;;) {
        const char *q = s;
        struct spec p;
        int size = 0, c;                             /* -2 hh, -1 h, 1 l, 2 ll and j */
        while (*q && *q != '%') q++;
        if (q > s) { put(&o, s, q - s); s = q; }
        if (!*s) return o.n;
        s++;
        p.flags = 0;
        for (;; s++) {
            if (*s == '-') p.flags |= LEFT; else if (*s == '+') p.flags |= PLUS; else if (*s == ' ') p.flags |= SPACE;
            else if (*s == '#') p.flags |= ALT; else if (*s == '0') p.flags |= ZERO; else break;
        }
        p.width = 0;
        if (*s == '*') { p.width = va_arg(list, int); s++; if (p.width < 0) { p.flags |= LEFT; p.width = -p.width; } }
        else while (*s >= '0' && *s <= '9') p.width = p.width * 10 + *s++ - '0';
        p.prec = -1;
        if (*s == '.') {
            s++;
            if (*s == '*') { p.prec = va_arg(list, int); s++; if (p.prec < 0) p.prec = -1; }
            else for (p.prec = 0; *s >= '0' && *s <= '9';) p.prec = p.prec * 10 + *s++ - '0';
        }
        for (;; s++) { if (*s == 'l') size++; else if (*s == 'h') size--; else if (*s == 'j') size = 2; else if (*s != 'z' && *s != 't' && *s != 'L') break; }
        c = *s++;
        switch (c) {
        case 'd': case 'i': {
            int64_t v = size >= 2 ? va_arg(list, long long) : va_arg(list, int);
            if (size == -1) v = (short)v; else if (size == -2) v = (signed char)v;
            whole(&o, &p, v < 0 ? -(uint64_t)v : v, v < 0, 'd');
            break;
        }
        case 'u': case 'x': case 'X': case 'o': case 'b': case 'B': {
            uint64_t v = size >= 2 ? va_arg(list, unsigned long long) : va_arg(list, unsigned);
            if (size == -1) v = (unsigned short)v; else if (size == -2) v = (unsigned char)v;
            whole(&o, &p, v, 0, c);
            break;
        }
        case 'p': p.flags |= ALT; whole(&o, &p, va_arg(list, unsigned), 0, 'x'); break;
        case 'c': {
            char b[4];
            int n = 1, v = va_arg(list, int);
            if (size == 1) n = wctomb(b, v); else b[0] = v;
            p.flags &= ~ZERO;
            field(&o, &p, "", 0, b, n > 0 ? n : 0);
            break;
        }
        case 's': {
            const char *t = va_arg(list, const char *);
            p.flags &= ~ZERO;
            if (size == 1 && t) {                    /* wide characters */
                const wchar_t *w = (const wchar_t *)t;
                char b[4];
                int n = 0, k, i;
                for (i = 0; w[i] && (k = wctomb(b, w[i])) > 0 && (p.prec < 0 || n + k <= p.prec); i++) n += k;
                if (!(p.flags & LEFT)) fill(&o, ' ', p.width - n);
                while (i--) put(&o, b, wctomb(b, *w++));
                if (p.flags & LEFT) fill(&o, ' ', p.width - n);
                break;
            }
            if (!t) t = "(null)";
            field(&o, &p, "", 0, t, p.prec < 0 ? strlen(t) : strnlen(t, p.prec));
            break;
        }
        case 'e': case 'E': case 'f': case 'F': case 'g': case 'G': case 'a': case 'A': real(&o, &p, va_arg(list, double), c); break;
        case 'n': {
            void *t = va_arg(list, void *);
            if (size >= 2) *(long long *)t = o.n; else if (size == -1) *(short *)t = o.n; else if (size == -2) *(char *)t = o.n; else *(int *)t = o.n;
            break;
        }
        case 'm': { const char *t = strerror(errno); field(&o, &p, "", 0, t, strlen(t)); break; }
        case '%': put(&o, "%", 1); break;
        case 0: return o.n;
        default: put(&o, s - 2, 2);                  /* unknown: as it stands there */
        }
    }
}
int vfprintf(FILE *restrict f, const char *restrict s, va_list list)
{
    int old = f->flags & F_ERROR, n;
    f->flags &= ~F_ERROR;
    if (f->flags & F_BARE) {                         /* all at once, not piece by piece */
        unsigned char b[512];
        FILE t = { .buf = b, .pos = b, .end = b + sizeof b, .flags = F_TEXT | F_WRITING };
        n = format(&t, s, list);
        if (n <= sizeof b) { __put((char *)b, n, f); goto done; }
    }
    n = format(f, s, list);
done:
    if (f->flags & F_ERROR) return -1;
    f->flags |= old;
    return n;
}
int vsnprintf(char *restrict to, size_t size, const char *restrict s, va_list list)
{
    FILE t = { 0 };
    int n;
    t.buf = t.pos = (unsigned char *)to;
    t.end = size ? (size_t)to + size < (size_t)to ? (unsigned char *)-1 : t.buf + size - 1 : t.buf;
    t.flags = F_TEXT | F_WRITING;
    n = format(&t, s, list);
    if (size) *t.pos = 0;
    return n;
}
int vsprintf(char *restrict to, const char *restrict s, va_list list) { return vsnprintf(to, 0xFFFFFFFF, s, list); }
int vprintf(const char *restrict s, va_list list) { return vfprintf(stdout, s, list); }
int vasprintf(char **to, const char *s, va_list list)
{
    va_list again;
    int n;
    va_copy(again, list);
    n = vsnprintf(NULL, 0, s, list);
    *to = malloc(n + 1);
    if (!*to) return -1;
    return vsnprintf(*to, n + 1, s, again);
}
int vdprintf(int fd, const char *restrict s, va_list list)
{
    char *p;
    int n = vasprintf(&p, s, list), k = 0;
    while (k < n) { int r = __syscall(2, fd, p + k, n - k); if (r <= 0) { n = __fail(r); break; } k += r; }
    free(p);
    return n;
}
int printf(const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vfprintf(stdout, s, l); va_end(l); return n; }
int fprintf(FILE *restrict f, const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vfprintf(f, s, l); va_end(l); return n; }
int dprintf(int fd, const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vdprintf(fd, s, l); va_end(l); return n; }
int sprintf(char *restrict to, const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vsnprintf(to, 0xFFFFFFFF, s, l); va_end(l); return n; }
int snprintf(char *restrict to, size_t size, const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vsnprintf(to, size, s, l); va_end(l); return n; }
int asprintf(char **to, const char *s, ...) { va_list l; int n; va_start(l, s); n = vasprintf(to, s, l); va_end(l); return n; }
