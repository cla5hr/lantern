/* sorting, memory, and the rest of stdlib.h */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static uint32_t s = 7;
static uint32_t rnd(void) { s = s * 1664525u + 1013904223u; return s >> 3 ^ s << 7; }
static int up(const void *a, const void *b) { int x = *(const int *)a, y = *(const int *)b; return x < y ? -1 : x > y; }
struct item { char name[12]; double v; int k; };
static int by_name(const void *a, const void *b) { return strcmp(((const struct item *)a)->name, ((const struct item *)b)->name); }
static void bye(void) { puts("bye"); }
static void first(void) { puts("first"); }
int main(void)
{
    int i, j, bad = 0, *v;
    struct item it[200];
    static unsigned char *p[400]; static int size[400];
    div_t d = div(-17, 5); ldiv_t e = ldiv(17, -5); lldiv_t f = lldiv(-1234567890123LL, 1000);
    for (i = 0; i < 60; i++) {
        int n = rnd() % 700, kind = i % 5;
        v = malloc(n * sizeof *v + 1);
        for (j = 0; j < n; j++) v[j] = kind == 0 ? j : kind == 1 ? -j : kind == 2 ? rnd() % 5 : kind == 3 ? 3 : (int)rnd();
        qsort(v, n, sizeof *v, up);
        for (j = 1; j < n; j++) if (v[j - 1] > v[j]) bad++;
        if (n) { int key = v[n / 2], *q = bsearch(&key, v, n, sizeof *v, up); if (!q || *q != key) bad++; }
        free(v);
    }
    for (i = 0; i < 200; i++) { sprintf(it[i].name, "n%u", rnd() % 1000); it[i].k = i; it[i].v = i / 2.0; }
    qsort(it, 200, sizeof *it, by_name);
    for (i = 1; i < 200; i++) if (strcmp(it[i - 1].name, it[i].name) > 0 || it[i].v != it[i].k / 2.0) bad++;
    for (i = 0; i < 30000; i++) {                    /* memory: each block keeps its own pattern */
        int k = rnd() % 400, n = rnd() % (rnd() % 40 ? 300 : 40000);
        if (p[k]) for (j = 0; j < size[k]; j += 17) if (p[k][j] != (unsigned char)(k + j)) bad++;
        if (rnd() % 3 == 0) { p[k] = realloc(p[k], n + 1); for (j = 0; j < n && j < size[k]; j += 17) if (p[k][j] != (unsigned char)(k + j)) bad++; }
        else { free(p[k]); p[k] = rnd() % 4 ? malloc(n + 1) : calloc(n + 1, 1); if (n > 5 && rnd() % 8 == 0) { free(p[k]); p[k] = calloc(1, n + 1); for (j = 0; j < n; j++) if (p[k][j]) bad++; } }
        size[k] = n;
        if ((uintptr_t)p[k] & 7) bad++;
        for (j = 0; j < n; j++) p[k][j] = k + j;
    }
    for (i = 0; i < 400; i++) free(p[i]);
    { void *q; for (i = 16; i < 5000; i *= 2) { q = aligned_alloc(i, i * 3); if (!q || (uintptr_t)q % i) bad++; memset(q, 1, i * 3); free(q); } }
    printf("%d bad\n", bad);
    printf("%d %d %ld %ld %lld %lld\n", d.quot, d.rem, e.quot, e.rem, f.quot, f.rem);
    printf("%d %ld %lld\n", abs(-5), labs(-6L), llabs(-7000000000LL));
    printf("%s ", getenv("NOT_THERE") ? "?" : "none"); setenv("THERE", "yes", 1); printf("%s\n", getenv("THERE"));
    srand(5); i = rand(); srand(5); printf("%d %d\n", i == rand(), i >= 0 && i <= RAND_MAX);
    atexit(bye); atexit(first);
    exit(0);
}
