/* structs and unions: layout, by value in every way, bit fields */
#include <stdio.h>
#include <stdarg.h>
#include <stddef.h>
#include <string.h>
struct a { char c; double d; char e; long long f; short g; };
struct b { char c[3]; };
struct c { int x : 3, y : 5; unsigned z : 9, : 0, w : 1; long long big : 40; _Bool flag : 1; short s; };
struct d { struct a a; union { int i; float f; char c[8]; } u; struct { int p, q; }; };
struct __attribute__((packed)) e { char c; int i; short s; };
#pragma pack(push, 2)
struct f { char c; int i; double d; };
#pragma pack(pop)
struct g { char c; int i; _Alignas(16) char big; };
union u { char c; struct { int a, b, c; } s; double d; };
typedef struct { double x, y, z; } vec;
static vec add(vec a, vec b) { a.x += b.x; a.y += b.y; a.z += b.z; return a; }
static struct b three(char c) { struct b r = { { c, c + 1, c + 2 } }; return r; }
static struct a deep(int n, struct a x) { if (n) { x.c++; x.d *= 1.5; x.f += n; return deep(n - 1, x); } return x; }
static vec (*chosen(int n))(vec, vec) { return n ? add : NULL; }
static int many(int a, struct b s, long long l, char c, double d, vec v, short h, struct b t, unsigned long long u, int z) { return printf("%d %c%c%c %lld %c %g %g/%g/%g %d %c%c%c %llu %d\n", a, s.c[0], s.c[1], s.c[2], l, c, d, v.x, v.y, v.z, h, t.c[0], t.c[1], t.c[2], u, z); }
static void va(int n, ...)
{
    va_list l, m;
    va_start(l, n);
    va_copy(m, l);
    printf("%d ", va_arg(l, int)); printf("%g ", va_arg(l, double)); { struct b b = va_arg(l, struct b); printf("%c%c%c ", b.c[0], b.c[1], b.c[2]); }
    printf("%lld ", va_arg(l, long long)); printf("%g ", va_arg(l, vec).y); printf("%s\n", va_arg(l, char *)); va_end(l);
    printf("%d %g\n", va_arg(m, int), va_arg(m, double)); va_end(m);
}
#define SHOW(t, f) printf("%d ", (int)offsetof(struct t, f))
static struct c gc = { -1, 7, 300, 1, -500000000000LL, 1, -9 };
int main(void)
{
    struct a a = { 'x', 2.5, 'y', 1LL << 40, -3 }, b, *p = &a, arr[3];
    struct c c = { 3, -16, 511, 1, 0x7FFFFFFFFFLL, 1, 5 };
    struct d d = { { 1, 2, 3, 4, 5 }, { 0x41424344 }, { 6, 7 } };
    vec v = { 1, 2, 3 }, w = { .z = 9, .x = 4 };
    union u u;
    printf("%zu %zu %zu %zu %zu %zu %zu %zu\n", sizeof(struct a), sizeof(struct b), sizeof(struct c), sizeof(struct d), sizeof(struct e), sizeof(struct f), sizeof(struct g), sizeof(union u));
    SHOW(a, d); SHOW(a, e); SHOW(a, f); SHOW(a, g); SHOW(c, s); SHOW(d, u); SHOW(d, q); SHOW(e, i); SHOW(e, s); SHOW(f, i); SHOW(f, d); SHOW(g, big); puts("");
    b = a; b.c = 'z'; printf("%c%c %g %lld\n", p->c, b.c, b.d, (*p).f);
    b = deep(5, a); printf("%c %g %lld %d\n", b.c, b.d, b.f, b.g);
    v = add(v, add(w, v)); printf("%g %g %g %g\n", v.x, v.y, v.z, chosen(1)(v, v).z); printf("%c %d\n", three('p').c[1], (int)sizeof(three(1)));
    arr[1] = arr[0] = a; arr[2] = *(arr + 1); arr[1].f = 5; printf("%lld %lld\n", arr[2].f, (&arr[2])[-1].f);
    printf("%d %d %u %u %lld %d %d\n", c.x, c.y, c.z, c.w, (long long)c.big, c.flag, c.s); printf("%d %d %u %u %lld %d %d\n", gc.x, gc.y, gc.z, gc.w, (long long)gc.big, gc.flag, gc.s);
    c.x = 5; c.y += 20; c.z++; c.big = -1; c.big <<= 3; c.flag = 8; printf("%d %d %u %lld %d %d %d\n", c.x, c.y, c.z, (long long)c.big, c.flag, c.x = 7, c.z--);
    printf("%d %c %d %d\n", d.p + d.q, d.u.c[0], d.a.g, (int)d.a.f);
    u.s.a = 1; u.s.b = 2; u.s.c = 3; u.c = 9; printf("%d %d %d\n", u.s.a, u.s.b, u.s.c);
    many(1, three('a'), -2, 'c', 0.5, v, -7, three('x'), 1ULL << 63, 10);
    va(6, 1, 2.5, three('k'), 1LL << 50, w, "end");
    { struct { struct b x[2]; int n; } s = { { { "ab" }, { "cd" } }, 4 }, t; t = s; printf("%s%s%d\n", t.x[0].c, t.x[1].c, t.n); }
    { struct e e = { 1, 0x01020304, 5 }; unsigned char *q = (unsigned char *)&e; int i; for (i = 0; i < 7; i++) printf("%d", q[i]); puts(""); }
    { struct big { int v[100]; } x, y; int i; for (i = 0; i < 100; i++) x.v[i] = i; y = x; x.v[99] = 0; printf("%d %d\n", y.v[99], memcmp(&x, &y, sizeof x - 4)); }
    return 0;
}
