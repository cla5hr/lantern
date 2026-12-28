/* bit fields: across bytes and words, in constants, as values; an enum in _Generic */
#include <stdio.h>
#define TYPE(e) _Generic((e), int: "int", unsigned: "unsigned", long long: "long long", unsigned long long: "unsigned long long", default: "other")
struct a { unsigned a : 3; unsigned long long b : 63; unsigned c : 7; } __attribute__((packed));
struct b { short a : 1; long long b : 14; char c : 8; unsigned long long d; } __attribute__((packed));
#pragma pack(push, 1)
struct c { int a : 3; long long b : 62; char c; };
#pragma pack(pop)
#pragma pack(push, 4)
struct d { char a : 5; int b : 30; short c : 9; long long d : 40; };
#pragma pack(pop)
struct e { const char *p; long long n : 19; const char *q; unsigned long long m : 32; };
struct f { unsigned a : 5; unsigned long b : 25; unsigned c : 32; unsigned long long d : 32, e : 33; int f : 4; };
enum small { ONE = 1, TWO }; enum minus { LESS = -1, MORE };
static struct a a1 = { 3, 0x7edcba9876543210ull, 99 };
static struct b b1[2] = { { 0, 201, 72, 65536 }, { -1, -300, -5, 7 } };
static struct c c1 = { -3, -5, 7 };
static struct d d1 = { -9, 0x1ABCDEF0, -200, -123456789012 };
static struct e e1[2] = { { "one", 907, "two", 0xFFFFFFFF }, { .n = -1, .q = "three", .p = "four" } };
static void bytes(const char *n, const void *p, int k) { const unsigned char *c = p; int i; printf("%s:", n); for (i = 0; i < k; i++) printf(" %x", c[i]); puts(""); }
#define S(x) bytes(#x, &x, sizeof x)
int main(void)
{
    struct a a = a1, *p = &a; struct c c = c1; struct d d = d1; struct f f = { 5, 5, 5, 5, 5, 5 }; int i; unsigned char v = 3;
    S(a1); S(b1); S(c1); S(d1); printf("%s %d %s %u, %s %d %s\n", e1[0].p, (int)e1[0].n, e1[0].q, (unsigned)e1[0].m, e1[1].p, (int)e1[1].n, e1[1].q);
    p->a++; p->b -= 0x1111111111111111ull; p->c ^= 0x55; printf("%d %llx %d\n", a.a, (unsigned long long)a.b, a.c); S(a);
    for (i = 0; i < 63; i += 9) { a.b = 1ull << i | 1; printf("%llx %d%d ", (unsigned long long)a.b, a.a, a.c); } puts("");
    c.a = 2; c.b = -1LL << 61; c.c++; printf("%d %lld %d\n", c.a, (long long)c.b, c.c); c.b--; printf("%llx %d %d\n", (long long)c.b, c.a, c.c);
    d.a++; d.b = -d.b; d.c *= 2; d.d /= 1000; printf("%d %d %d %lld\n", d.a, d.b, d.c, (long long)d.d); S(d); printf("%d %d\n", b1[1].c, (int)b1[1].b);
    printf("%g %g %g %g %g\n", (double)(v - 9 + f.a - 5), (double)(v - f.b), (double)(v - f.c), (double)(v - f.d), (double)(v - (long long)f.e));
    printf("%s %s %s %s\n", TYPE(f.b + 0), TYPE(f.c + 0), TYPE(f.d + 0), TYPE(f.e + 0));
    printf("%d %d %d\n", ~(f.a = 9) / 2, -++f.b / 4, -(f.a += 40) < 0); printf("%d %d %d\n", (f.a = 33), (f.f = 9), f.f++); printf("%s %s\n", TYPE(TWO), TYPE((enum small)1)); puts(TYPE((enum minus)1));
    printf("%s %s\n", _Generic((enum small)1, enum small: "small", default: "no"), _Generic((enum minus *)0, enum small *: "small", enum minus *: "minus", default: "no"));
    return 0;
}
