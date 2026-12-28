/* values behind = in all their forms, inside and outside of functions */
#include <stdio.h>
#include <string.h>
#include <stddef.h>
#define offsetof_t (int)offsetof(struct q, t)
struct p { int x, y; };
struct q { struct p a[2]; char s[4]; struct { int k; union { int i; float f; } u; } in; const char *t; };
int a1[] = { 1, 2, 3 }, a2[5] = { 1, 2 }, a3[] = { [3] = 7, 8, [1] = 5 }, a4[2][3] = { 1, 2, 3, 4 }, a5[][2] = { { 1 }, { 2, 3 }, [4] = { 9 } };
char s1[] = "abc", s2[3] = "abc", s3[8] = "ab", s4[] = { 'x', 0 }, s5[] = { "braces" }, s6[2][4] = { "one", "two" }, *s7[] = { "p", "q" "r", s1 + 1 };
struct q g1 = { { { 1, 2 }, { 3 } }, "hey", { 4, { 5 } }, "t" }, g2 = { 1, 2, 3, 4, "abc", 5, 6 }, g3 = { .in.u.f = 1.5f, .a[1].y = 8, .t = s1 }, g4[2] = { [1].a[0] = { 7, 8 } };
int *ptr = &a1[1], *ptr2 = a4[1] + 2, diff = &a1[2] - &a1[0], cond = 1 ? 2 : 3, size = sizeof(a5) / sizeof *a5;
struct p *pp = &(struct p){ 10, 11 }; int *lit = (int[]){ 5, 6, 7 };
int (*fp)(const char *, ...) = printf, (*fps[2])(const char *, ...) = { &printf };
double d1 = 1, d2 = 1 / 2, d3 = 1 / 2.0, d4 = -3e2f; float f1 = 0.1; long long l1 = -1, l2 = 0xFFFFFFFF, l3 = 1u << 31, l4 = -2147483647 - 1; unsigned char uc = 300; _Bool bo = 0.5; unsigned u1 = -1.0f + 3;
struct flex { int n; int v[]; } fl = { 3, { 1, 2, 3 } };
enum e { A, B = 5, C, D = -1, E = B | 8 } en = C; int ea[] = { [A] = 1, [C] = 2 };
static void show(const char *n, const void *p, int k) { const unsigned char *c = p; int i; printf("%s:", n); for (i = 0; i < k; i++) printf(" %x", c[i]); puts(""); }
#define S(x) show(#x, &x, sizeof x)
static int calls; static int next(void) { return ++calls; }
int main(void)
{
    int n = 3, b1[] = { n, n + 1, next(), next() }, b2[4] = { n }, b3[2][2] = { [1] = { n, 1 } }, i; char t1[] = "local", t2[10] = "x", t3[] = { 'a', n };
    struct q h1 = { { { n, 2 }, { 3 } }, "hey", { 4, { 5 } }, "t" }, h2 = { .in = { .k = n }, .s = { 'q' } }; struct p m = { 1, 2 }, two[2] = { m, { 3 } }, *r = (struct p[]){ { n, 1 }, m };
    static int st[3] = { 1, 2 }; static const char *names[] = { "zero", [2] = "two" }; long long big[3] = { n, -n }; double dd[] = { n, 0.5, n / 2 }; _Bool bb = n, bc = 0.1;
    S(a1); S(a2); S(a3); S(a4); S(a5); S(s1); S(s2); S(s3); S(s4); S(s5); S(s6); printf("%s %s %s\n", s7[0], s7[1], s7[2]);
    show("g1", &g1, offsetof_t); show("g2", &g2, offsetof_t); show("g3", &g3, offsetof_t); show("g4", &g4[1], 8); printf("%s %s %d\n", g1.t, g3.t, g2.t == 0);
    printf("%d %d %d %d %d %d,%d %d\n", *ptr, *ptr2, diff, cond, size, pp->x, pp->y, lit[2]); fp("%d %d\n", fps[0] == printf, fps[1] == 0);
    printf("%g %g %g %g %.9g %lld %lld %lld %lld %d %d %u\n", d1, d2, d3, d4, f1, l1, l2, l3, l4, uc, bo, u1); printf("%d %d %zu %d %d %zu %d\n", fl.n, fl.v[2], sizeof fl, en, E, sizeof ea, D);
    S(b1); S(b2); S(b3); S(t1); S(t2); S(t3); show("h1", &h1, offsetof_t); show("h2", &h2, offsetof_t); S(two); printf("%d %d %d\n", r[0].x, r[1].y, calls); S(st); printf("%s %d %s\n", names[0], names[1] == 0, names[2]); S(big); S(dd); printf("%d%d\n", bb, bc);
    for (i = 0; i < 3; i++) { int z[4] = { i }, w = i; struct p *q = &(struct p){ i, i * 2 }; z[1] += w; printf("%d%d%d ", z[0], z[1], q->y); q->y = 100; } puts("");
    { int k[] = { 1, 2, 3 }, *e = k; *e++ = 7; *e = *e + 5, e[1]--; printf("%d %d %d\n", k[0], k[1], k[2]); }
    return 0;
}
