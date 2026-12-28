/* setjmp and longjmp, also across arrays with worked-out lengths and floating point */
#include <stdio.h>
#include <setjmp.h>
#include <string.h>
#include <signal.h>
#include <alloca.h>
static jmp_buf jb, outer;
static int deep(int n) { char a[n + 1]; memset(a, n, n + 1); if (n == 0) longjmp(jb, 42); return deep(n - 1) + a[0]; }
static double work(double x, int fail) { double y = x * 2, z = y + 1; if (fail) longjmp(jb, fail); return y * z; }
static int parse(const char **p)
{
    int v = 0;
    if (**p == '(') { ++*p; v = parse(p); if (**p != ')') longjmp(outer, 1); ++*p; }
    else if (**p >= '0' && **p <= '9') while (**p >= '0' && **p <= '9') v = v * 10 + *(*p)++ - '0';
    else longjmp(outer, 2);
    return **p == '+' ? ++*p, v + parse(p) : v;
}
static void on(int s) { printf("signal %d\n", s); longjmp(jb, 3); }
int main(void)
{
    static const char *texts[] = { "1+2+(3+4)", "(1+2", "1+x", "((((5))))" };
    volatile int v = 0; int i, k; double d = 1.25, e = 2.5; char *m = alloca(16);
    strcpy(m, "kept");
    switch (setjmp(jb)) { case 0: v = 5; deep(10); puts("never"); break; case 42: printf("back %d %s\n", v, m); }
    if (!setjmp(jb)) longjmp(jb, 0); else puts("one");
    for (i = 0; i < 1000; i++) if (!setjmp(jb)) { v = i; work(d, i % 3); v = -1; } else if (v != i) puts("wrong");
    printf("%g %g %d\n", d, e, v);
    for (k = 0; k < 4; k++) { const char *p = texts[k]; int r = setjmp(outer); if (!r) { p = texts[k]; printf("%s = %d\n", texts[k], parse(&p)); } else printf("%s: mistake %d\n", texts[k], r); }
    if (!setjmp(jb)) { signal(SIGINT, on); raise(SIGINT); } else puts("after it"); printf("%s\n", m);
    return 0;
}
