/* Sorting, searching, chance, the environment and other small things of stdlib.h and inttypes.h. */
#include <stdlib.h>
#include <string.h>
#include <inttypes.h>
#include <errno.h>
#include "sys.h"

int abs(int n) { return n < 0 ? -n : n; }
long labs(long n) { return n < 0 ? -n : n; }
long long llabs(long long n) { return n < 0 ? -n : n; }
intmax_t imaxabs(intmax_t n) { return n < 0 ? -n : n; }
div_t div(int a, int b) { div_t r; r.quot = a / b; r.rem = a % b; return r; }
ldiv_t ldiv(long a, long b) { ldiv_t r; r.quot = a / b; r.rem = a % b; return r; }
lldiv_t lldiv(long long a, long long b) { lldiv_t r; r.quot = a / b; r.rem = a % b; return r; }
imaxdiv_t imaxdiv(intmax_t a, intmax_t b) { imaxdiv_t r; r.quot = a / b; r.rem = a % b; return r; }

typedef int compare_t(const void *, const void *);
static void swap(char *a, char *b, size_t n)
{
    if (!(n & 3)) { for (; n; n -= 4, a += 4, b += 4) { uint32_t t = *(uint32_t *)a; *(uint32_t *)a = *(uint32_t *)b; *(uint32_t *)b = t; } return; }
    for (; n; n--, a++, b++) { char t = *a; *a = *b; *b = t; }
}
static void sift(char *a, size_t i, size_t n, size_t size, compare_t *compare)
{
    for (;;) {
        size_t k = 2 * i + 1;
        if (k >= n) return;
        if (k + 1 < n && compare(a + k * size, a + (k + 1) * size) < 0) k++;
        if (compare(a + i * size, a + k * size) >= 0) return;
        swap(a + i * size, a + k * size, size);
        i = k;
    }
}
static void heap_sort(char *a, size_t n, size_t size, compare_t *compare)
{
    size_t i;
    for (i = n / 2; i-- > 0;) sift(a, i, n, size, compare);
    for (i = n; i-- > 1;) { swap(a, a + i * size, size); sift(a, 0, i, size, compare); }
}
static void sort(char *a, size_t n, size_t size, compare_t *compare, int depth)
{
    while (n > 10) {                                 /* the middle one of three divides; if that goes badly too often, the heap */
        char *lo = a, *hi = a + (n - 1) * size, *mid = a + n / 2 * size;
        size_t left;
        if (depth-- == 0) { heap_sort(a, n, size, compare); return; }
        if (compare(mid, lo) < 0) swap(mid, lo, size);
        if (compare(hi, mid) < 0) { swap(hi, mid, size); if (compare(mid, lo) < 0) swap(mid, lo, size); }
        swap(a, mid, size);
        lo = a + size;
        for (;;) {
            while (lo <= hi && compare(lo, a) < 0) lo += size;
            while (compare(a, hi) < 0) hi -= size;
            if (lo >= hi) break;
            swap(lo, hi, size);
            lo += size;
            hi -= size;
        }
        swap(a, hi, size);
        left = (hi - a) / size;
        if (left < n - left - 1) { sort(a, left, size, compare, depth); a = hi + size; n -= left + 1; }
        else { sort(hi + size, n - left - 1, size, compare, depth); n = left; }
    }
    {
        char *i, *j, *end = a + n * size;
        for (i = a + size; i < end; i += size) for (j = i; j > a && compare(j - size, j) > 0; j -= size) swap(j - size, j, size);
    }
}
void qsort(void *a, size_t n, size_t size, compare_t *compare)
{
    if (n > 1 && size) sort(a, n, size, compare, 2 * (32 - __builtin_clz(n)));
}
void *bsearch(const void *key, const void *a, size_t n, size_t size, compare_t *compare)
{
    const char *p = a;
    while (n) {
        const char *mid = p + n / 2 * size;
        int c = compare(key, mid);
        if (c == 0) return (void *)mid;
        if (c > 0) { p = mid + size; n -= n / 2 + 1; } else n /= 2;
    }
    return NULL;
}

static uint64_t state = 1;
static uint32_t chance(uint64_t *s)                 /* a line of numbers of 64 bits, whose upper ones are stirred */
{
    uint64_t old = *s;
    uint32_t x = (uint32_t)((old >> 18 ^ old) >> 27), turn = (uint32_t)(old >> 59);
    *s = old * 6364136223846793005ull + 1442695040888963407ull;
    return x >> turn | x << (-turn & 31);
}
void srand(unsigned seed) { state = seed; chance(&state); state += 0x9E3779B97F4A7C15ull; chance(&state); }
int rand(void) { return chance(&state) >> 1; }
int rand_r(unsigned *seed) { uint64_t s = *seed; int r; chance(&s); r = chance(&s) >> 1; *seed = (unsigned)(s >> 16); return r; }
long random(void) { return rand(); }
void srandom(unsigned seed) { srand(seed); }
double drand48(void) { double a = chance(&state) >> 5; return (a * 67108864.0 + (chance(&state) >> 6)) * 0x1p-53; }

extern char **environ;
static char **mine;                                  /* environ, once it was changed */
static int find(const char *name, size_t n)
{
    int i;
    for (i = 0; environ[i]; i++) if (!strncmp(environ[i], name, n) && environ[i][n] == '=') return i;
    return -1;
}
char *getenv(const char *name) { size_t n = strlen(name); int i = find(name, n); return i < 0 ? NULL : environ[i] + n + 1; }
static int put(char *text, size_t n)
{
    int i = find(text, n);
    if (i < 0) {
        char **e;
        for (i = 0; environ[i]; i++) ;
        e = realloc(mine, (i + 2) * sizeof *e);
        if (!e) return -1;
        if (!mine) memcpy(e, environ, i * sizeof *e);
        environ = mine = e;
        e[i + 1] = NULL;
    }
    environ[i] = text;
    return 0;
}
int putenv(char *text) { char *e = strchr(text, '='); return e ? put(text, e - text) : unsetenv(text); }
int setenv(const char *name, const char *value, int replace)
{
    size_t n = strlen(name);
    char *p;
    if (!n || strchr(name, '=')) { errno = EINVAL; return -1; }
    if (!replace && find(name, n) >= 0) return 0;
    p = malloc(n + strlen(value) + 2);
    if (!p) return -1;
    strcpy(stpcpy(stpcpy(p, name), "="), value);
    return put(p, n);
}
int unsetenv(const char *name)
{
    int i = find(name, strlen(name));
    if (i >= 0) for (; environ[i]; i++) environ[i] = environ[i + 1];
    return 0;
}

/* Letters outside of ASCII: UTF-8 */
int mbtowc(wchar_t *to, const char *s, size_t n)
{
    const unsigned char *p = (const unsigned char *)s;
    int k, i;
    unsigned c;
    if (!s) return 0;
    if (!n) return -1;
    c = *p;
    if (c < 0x80) { if (to) *to = c; return c != 0; }
    k = c >= 0xF0 && c < 0xF5 ? 3 : c >= 0xE0 ? 2 : 1;
    if (c < 0xC2 || c > 0xF4 || k >= n) { errno = EILSEQ; return -1; }
    c &= 0x3F >> k;
    for (i = 1; i <= k; i++) { if ((p[i] & 0xC0) != 0x80) { errno = EILSEQ; return -1; } c = c << 6 | (p[i] & 0x3F); }
    if (k == 2 && (c < 0x800 || c >> 11 == 27) || k == 3 && (c < 0x10000 || c > 0x10FFFF)) { errno = EILSEQ; return -1; }
    if (to) *to = c;
    return k + 1;
}
int wctomb(char *to, wchar_t w)
{
    unsigned c = w;
    if (!to) return 0;
    if (c < 0x80) { to[0] = c; return 1; }
    if (c < 0x800) { to[0] = 0xC0 | c >> 6; to[1] = 0x80 | (c & 63); return 2; }
    if (c < 0x10000) { to[0] = 0xE0 | c >> 12; to[1] = 0x80 | (c >> 6 & 63); to[2] = 0x80 | (c & 63); return 3; }
    if (c > 0x10FFFF) { errno = EILSEQ; return -1; }
    to[0] = 0xF0 | c >> 18; to[1] = 0x80 | (c >> 12 & 63); to[2] = 0x80 | (c >> 6 & 63); to[3] = 0x80 | (c & 63);
    return 4;
}
int mblen(const char *s, size_t n) { return mbtowc(NULL, s, n); }
size_t mbstowcs(wchar_t *to, const char *s, size_t n)
{
    size_t k = 0;
    wchar_t c;
    for (;; k++) {
        int m;
        if (to && k == n) return k;
        m = mbtowc(&c, s, 4);
        if (m < 0) return (size_t)-1;
        if (to) to[k] = c;
        if (m == 0) { if (to) to[k] = 0; return k; }
        s += m;
    }
}
size_t wcstombs(char *to, const wchar_t *s, size_t n)
{
    size_t k = 0;
    char b[4];
    for (;; s++) {
        int m = wctomb(b, *s);
        if (m < 0) return (size_t)-1;
        if (to && k + m > n) return k;
        if (to) memcpy(to + k, b, m);
        if (!*s) return k;
        k += m;
    }
}
