/* loops, switch, goto, conditions, order of things */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
static int trace(int n, const char *s) { printf("%s", s); return n; }
static void duff(char *to, const char *from, int n) { int k = (n + 7) / 8; switch (n % 8) { case 0: do { *to++ = *from++; case 7: *to++ = *from++; case 6: *to++ = *from++; case 5: *to++ = *from++; case 4: *to++ = *from++; case 3: *to++ = *from++; case 2: *to++ = *from++; case 1: *to++ = *from++; } while (--k > 0); } }
static int sw(int n) { switch (n) { case 1: return 10; case 2: case 3: n += 100; case 4: n++; break; case 1000: return 1; case -5: return 2; case 100000: return 3; case 2147483647: return 4; case -2147483647 - 1: return 5; default: return -1; } return n; }
static int sl(long long n) { switch (n) { case 1LL << 40: return 1; case -1: return 2; case 5: return 3; } return 0; }
static int su(unsigned char c) { switch (c) { case 'a' ... 'z': return 1; case '0' ... '9': return 2; case 200: return 3; } return 0; }
static const char *text(unsigned n) { switch (n) { case 0u: return "zero"; case 4294967295u: return "max"; case 7: return "seven"; case 8: return "eight"; case 9: return "nine"; case 10: return "ten"; default: ; } return "other"; }
static int hop(int n) { int s = 0; if (n > 5) goto inside; for (; n < 10; n++) { s += 100; inside: s += n; if (s > 500) goto out; } out: return s; }
static int fact(int n) { return n < 2 ? 1 : n * fact(n - 1); }
static int nested(int n) { int i, j, c = 0; for (i = 0; i < n; i++) { for (j = 0; ; j++) { if (j == i) break; if (j % 2) continue; c++; } if (i == 7) break; } return c; }
static unsigned collatz(unsigned n) { unsigned c = 0; while (n != 1) n = n & 1 ? 3 * n + 1 : n / 2, c++; return c; }
int main(void)
{
    char b[40] = ""; int i, j, k = 0; int (*f)(int) = fact;
    duff(b, "the quick brown fox jumps", 26); puts(b);
    for (i = -5; i < 6; i++) printf("%d ", sw(i)); printf("%d %d %d %d\n", sw(1000), sw(100000), sw(2147483647), sw(-2147483647 - 1));
    printf("%d %d %d %d %d %d %d %d\n", sl(1LL << 40), sl(-1), sl(5), sl(4294967301LL), su('q'), su('5'), su(200), su('A')); printf("%s %s %s %s\n", text(0), text(-1), text(9), text(11));
    printf("%d %d\n", hop(3), hop(7)); printf("%d %d %u\n", nested(6), nested(20), collatz(27));
    if (trace(0, "a") && trace(1, "b") || trace(1, "c") && !trace(0, "d")) puts(" yes"); else puts(" no"); i = trace(1, "x") ? trace(2, "y") : trace(3, "z"); printf(" %d\n", i);
    printf("%d %d\n", f(10), (*f)(5) + (**f)(3));
    i = 5; i += i++ * 0 + 1; j = (i = 3, i + 1); printf("%d %d\n", i, j); do k += 3; while (k < 10); printf("%d\n", k); for (i = 0, j = 10; i < j; i++, j--) ; printf("%d %d\n", i, j);
    { int x = 1; { int x = 2; { extern int outer; printf("%d %d ", x, outer); } } printf("%d\n", x); } i = 0; while (1) { if (++i == 3) continue; if (i > 5) break; printf("%d", i); } puts("");
    { int n = 0; again: if (n < 3) { printf("%d,", n); n++; goto again; } puts(""); } { void *p = 0; char *q = b; printf("%d %d %d\n", !p, p || q, !!q); }
    for (i = 0; i < 3; i++) switch (i) { case 0: continue; case 1: printf("one "); break; default: printf("more\n"); }
    if (0) { inner: puts("jumped in"); return 0; } goto inner;
}
int outer = 77;
