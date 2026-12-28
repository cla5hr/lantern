/* The scanf family. */
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <ctype.h>
#include "file.h"

struct in { FILE *f; int n; };                      /* n: characters read */
static int next(struct in *i) { int c = GETC(i->f); if (c != EOF) i->n++; return c; }
static void back(struct in *i, int c)
{
    if (c == EOF) return;
    i->n--;
    if (i->f->flags & F_TEXT) i->f->pos--; else ungetc(c, i->f);
}
static int blank(struct in *i) { int c; do c = next(i); while (isspace(c)); return c; }
static void store(void *to, int size, uint64_t v)
{
    if (size >= 2) *(uint64_t *)to = v; else if (size == -1) *(uint16_t *)to = (uint16_t)v; else if (size == -2) *(uint8_t *)to = (uint8_t)v; else *(uint32_t *)to = (uint32_t)v;
}
#define MOST 400                                    /* characters of a number that count */
static int take(char *b, int *n, int c) { if (*n < MOST - 1) b[(*n)++] = c; return 1; }
/* Reads what may be a whole number; 0: it is none */
static int whole(struct in *i, char *b, int width, int base)
{
    int n = 0, some = 0, c = blank(i);
    if (c == EOF) return -1;
    if ((c == '-' || c == '+') && width > 1) { take(b, &n, c); width--; c = next(i); }
    if (c == '0') {
        take(b, &n, c); some = 1; width--;
        c = width ? next(i) : EOF;
        if (width && (c | 32) == 'x' && (base == 0 || base == 16)) { take(b, &n, c); some = 0; base = 16; width--; c = width ? next(i) : EOF; }
        else if (base == 0) base = 8;
    }
    if (base == 0) base = 10;
    while (width > 0 && c != EOF && (base == 16 ? isxdigit(c) : c >= '0' && c < '0' + base)) { take(b, &n, c); some = 1; c = --width ? next(i) : EOF; }
    if (width > 0) back(i, c);
    b[n] = 0;
    return some;
}
static int real(struct in *i, char *b, int width)
{
    int n = 0, some = 0, hex = 0, c = blank(i);
    if (c == EOF) return -1;
#define STEP (take(b, &n, c), c = --width ? next(i) : EOF)
    if (c == '-' || c == '+') STEP;
    if (isalpha(c)) {
        const char *w = (c | 32) == 'i' ? "infinity" : "nan";
        int k = 0;
        while (w[k] && c != EOF && (c | 32) == w[k]) { STEP; k++; }
        if (width > 0) back(i, c);
        b[n] = 0;
        return k == 3 || k == 8;
    }
    if (c == '0') { STEP; some = 1; if ((c | 32) == 'x' && c != EOF) { STEP; hex = 1; some = 0; } }
    while (c != EOF && (hex ? isxdigit(c) : isdigit(c))) { STEP; some = 1; }
    if (c == '.') { STEP; while (c != EOF && (hex ? isxdigit(c) : isdigit(c))) { STEP; some = 1; } }
    if (some && c != EOF && (c | 32) == (hex ? 'p' : 'e')) {
        STEP;
        if (c == '-' || c == '+') STEP;
        some = 0;
        while (c != EOF && isdigit(c)) { STEP; some = 1; }
    }
    if (width > 0) back(i, c);
    b[n] = 0;
    return some;
}
int vfscanf(FILE *restrict f, const char *restrict s, va_list list)
{
    struct in in = { f, 0 };
    char b[MOST];
    int done = 0;
    for (; *s; s++) {
        int c, skip = 0, width = 0, size = 0, r;
        if (isspace((unsigned char)*s)) { back(&in, blank(&in)); continue; }
        if (*s != '%' || s[1] == '%') {
            if (*s == '%') { s++; c = blank(&in); } else c = next(&in);
            if (c != (unsigned char)*s) { back(&in, c); return c == EOF && !done ? EOF : done; }
            continue;
        }
        s++;
        if (*s == '*') { skip = 1; s++; }
        while (isdigit((unsigned char)*s)) width = width * 10 + *s++ - '0';
        for (;; s++) { if (*s == 'l') size++; else if (*s == 'h') size--; else if (*s == 'j') size = 2; else if (*s == 'L') size = 1; else if (*s != 'z' && *s != 't') break; }
        switch (*s) {
        case 'd': case 'i': case 'u': case 'x': case 'X': case 'o': case 'p': {
            int base = *s == 'i' ? 0 : *s == 'x' || *s == 'X' || *s == 'p' ? 16 : *s == 'o' ? 8 : 10;
            r = whole(&in, b, width ? width : 0x7FFFFFFF, base);
            if (r <= 0) return r < 0 && !done ? EOF : done;
            if (!skip) { store(va_arg(list, void *), size, size >= 2 ? *s == 'd' || *s == 'i' ? (uint64_t)strtoll(b, NULL, base) : strtoull(b, NULL, base) : *s == 'd' || *s == 'i' ? strtol(b, NULL, base) : strtoul(b, NULL, base)); done++; }
            break;
        }
        case 'a': case 'A': case 'e': case 'E': case 'f': case 'F': case 'g': case 'G':
            r = real(&in, b, width ? width : 0x7FFFFFFF);
            if (r <= 0) return r < 0 && !done ? EOF : done;
            if (!skip) { void *to = va_arg(list, void *); if (size > 0) *(double *)to = strtod(b, NULL); else *(float *)to = strtof(b, NULL); done++; }
            break;
        case 'c': case 's': case '[': {
            uint32_t set[8];
            int n = 0, k = *s, not = 0;
            char *to = skip ? NULL : va_arg(list, char *);
            if (k == 'c') { memset(set, 255, sizeof set); if (!width) width = 1; }
            else {
                memset(set, 0, sizeof set);
                if (k == 's') { not = 1; for (c = 0; c < 256; c++) if (isspace(c)) set[c >> 5] |= 1u << (c & 31); back(&in, blank(&in)); }
                else {
                    const unsigned char *p = (const unsigned char *)s + 1;
                    if (*p == '^') { not = 1; p++; }
                    do {
                        int from = *p, last = from;
                        if (!*p) return done;
                        if (p[1] == '-' && p[2] != ']' && p[2]) { last = p[2]; p += 2; }
                        for (; from <= last; from++) set[from >> 5] |= 1u << (from & 31);
                        p++;
                    } while (*p != ']');
                    s = (const char *)p;
                }
                if (!width) width = 0x7FFFFFFF;
                if (not) for (c = 0; c < 8; c++) set[c] = ~set[c];
            }
            while (n < width) {
                c = next(&in);
                if (c == EOF || !(set[c >> 5] >> (c & 31) & 1)) { back(&in, c); break; }
                if (to) to[n] = c;
                n++;
            }
            if (n == 0 || k == 'c' && n < width) return c == EOF && !done ? EOF : done;
            if (to) { if (k != 'c') to[n] = 0; done++; }
            break;
        }
        case 'n': if (!skip) store(va_arg(list, void *), size, in.n); break;
        default: return done;
        }
    }
    return done;
}
int vsscanf(const char *restrict s, const char *restrict format, va_list list)
{
    FILE t = { 0 };
    t.buf = t.pos = (unsigned char *)s;
    t.end = t.buf + strlen(s);
    t.flags = F_TEXT | F_READING;
    return vfscanf(&t, format, list);
}
int vscanf(const char *restrict s, va_list list) { return vfscanf(stdin, s, list); }
int scanf(const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vfscanf(stdin, s, l); va_end(l); return n; }
int fscanf(FILE *restrict f, const char *restrict s, ...) { va_list l; int n; va_start(l, s); n = vfscanf(f, s, l); va_end(l); return n; }
int sscanf(const char *restrict s, const char *restrict format, ...) { va_list l; int n; va_start(l, format); n = vsscanf(s, format, l); va_end(l); return n; }
