/* how things are handed over: structs of all sizes, many arguments, long long and double among them, function pointers, ... */
#include <stdio.h>
#include <stdarg.h>
#include <string.h>
struct a { char c; }; struct b { short x, y; }; struct c { int a; double d; }; struct d { char s[13]; }; struct e { long long l; struct b b[2]; }; union u { int i; float f; double d; }; struct f { struct c c; union u u; int bits : 5, more : 9; };
static struct a fa(struct a p, int n) { p.c += n; return p; }
static struct b fb(int n, struct b p) { struct b r = { p.y, p.x }; r.x += n; return r; }
static struct c fc(struct c p, struct c q) { p.a += q.a; p.d *= q.d; return p; }
static struct d fd(struct d p) { int i, n = strlen(p.s); for (i = 0; i < n / 2; i++) { char t = p.s[i]; p.s[i] = p.s[n - 1 - i]; p.s[n - 1 - i] = t; } return p; }
static struct e fe(long long l, struct e p, char k) { p.l -= l; p.b[k & 1].x = k; return p; }
static struct f ff(struct f p) { p.bits--; p.more *= 2; p.u.f = p.u.f / 2; p.c = fc(p.c, p.c); return p; }
static double many(char a, short b, int c, long long d, float e, double f, unsigned char g, unsigned long long h, struct b i, int j, float k, long l, double m, int n, long long o) { return a + b * 2 + c * 3 + d * 4 + e * 5 + f * 6 + g * 7 + h * 8 + i.x * 9 + i.y * 10 + j * 11 + k * 12 + l * 13 + m * 14 + n * 15 + o * 16; }
static double sum(const char *how, ...)
{
    va_list l, m; double s = 0; int k;
    va_start(l, how);
    for (k = 0; k < 2; k++) {
        const char *p = how;
        va_copy(m, l);
        for (; *p; p++) switch (*p) {
            case 'i': s += va_arg(m, int); break;
            case 'l': s += va_arg(m, long long); break;
            case 'd': s += va_arg(m, double); break;
            case 'b': { struct b b = va_arg(m, struct b); s += b.x * 100 + b.y; break; }
            case 'c': s += va_arg(m, struct c).d; break;
            case 's': s += strlen(va_arg(m, char *)); break;
        }
        va_end(m);
    }
    va_end(l);
    return s;
}
typedef struct b (*fun)(int, struct b);
static fun choose(int n) { return n ? fb : NULL; }
static int apply(int (*f)(int, int), int a, int b) { return f(a, b); }
static int sub(int a, int b) { return a - b; }
static int (*const table[3])(int, int) = { sub, sub };
static int (*pick(int i))(int, int) { return table[i]; }
static long long fact(int n) { return n < 2 ? 1 : n * fact(n - 1); }
static float half(float x) { return x / 2; }
static unsigned char wrap(int x) { return x; }
static _Bool truth(double d) { return d; }
static struct c chain(struct c *p) { return fc(fc(*p, *p), (struct c){ 1, 0.5 }); }
int main(void)
{
    struct a a = { 'a' }; struct b b = { 1, 2 }; struct c c = { 3, 1.5 }; struct d d = { "abcdefghijkl" }; struct e e = { 1LL << 40, { { 1, 2 }, { 3, 4 } } }; struct f f = { { 5, 2.5 }, { .f = 8.0f }, 7, 100 };
    printf("%c %c\n", fa(a, 2).c, a.c); b = fb(10, b); printf("%d %d %d\n", b.x, b.y, fb(1, fb(2, b)).x); c = fc(c, fc(c, c)); printf("%d %g\n", c.a, c.d);
    printf("%s %s\n", fd(d).s, d.s); e = fe(5, e, 'x'); printf("%lld %d %d\n", e.l, e.b[0].x, e.b[1].x); f = ff(f); printf("%d %d %g %d %g\n", f.bits, f.more, f.u.f, f.c.a, f.c.d);
    printf("%.3f\n", many(-1, -2, 3, 4000000000LL, 1.5f, 2.25, 255, 1ULL << 35, b, -7, 0.5f, 100, -3.5, 9, -(1LL << 33)));
    printf("%g %g\n", sum("ildbcs", -1, 1LL << 33, 0.5, b, c, "four"), sum("ddddlilili", 1.0, 2.0, 3.0, 4.0, 5LL, 6, 7LL, 8, 9LL, 10));
    printf("%d %d %d\n", choose(1)(3, b).x, apply(sub, 9, 4), (*pick(1))(1, 2)); printf("%lld %g %d %d %d\n", fact(20), half(3), wrap(300), truth(0.1), truth(0)); c = chain(&c); printf("%d %g\n", c.a, c.d);
    { struct d x, y; x = y = d; x.s[0] = 'X'; printf("%s %s %d\n", x.s, y.s, (int)sizeof(struct f)); } { union u u; u.d = 1.0; printf("%x\n", ((int *)&u)[1]); }
    return 0;
}
