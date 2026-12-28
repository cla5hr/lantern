/* the old way to write functions, and declarations that only a C compiler likes */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <alloca.h>
int sum(a, b, c) char a; short b; float c; { return a + b + (int)c; }
plain(n) { return n * 2; }
char *pick(s, n) char s[]; int n; { return s + n; }
int late();
extern int e1; int e1 = 4; int tent; int tent; int tent = 6; static int st; static int st = 8; int arr[]; int arr[3];
typedef int T, *PT, AT[3], FT(int); typedef struct node node; struct node { node *next; int v; };
FT twice; int twice(int n) { return n * 2; } static int (*(*table[2])(int))(int); static FT *get(int n) { return n ? twice : 0; }
int (*pa)[3]; int *ap[3]; char (*(*fpa(void))[2])[3]; static char grid[2][3] = { "ab", "cd" }; static char (*rows[2])[3]; char (*(*fpa(void))[2])[3] { return &rows; }
unsigned long int long ull = ~0ULL; signed s = -1; long double ld = 1.5; short int unsigned us = -1; const volatile int cv = 3; int const *const cc = &cv;
static inline int twist(int x) { return x ^ 5; } _Noreturn void stop(void); _Static_assert(sizeof(int) == 4, "int"); _Static_assert(1, "");
static int vla(int n, int m) { int a[n][m + 1], i, j, t = 0, b[n]; for (i = 0; i < n; i++) for (j = 0; j <= m; j++) a[i][j] = i * j; for (i = 0; i < n; i++) t += b[i] = a[i][m]; return t + (int)(sizeof a / sizeof a[0]) + (int)sizeof b; }
static int pv(int n, int m[n][n]) { return m[1][n - 1]; }
static char *joined(const char *a, const char *b) { char *t = alloca(strlen(a) + strlen(b) + 1); return strdup(strcat(strcpy(t, a), b)); }
#define TYPE(x) _Generic((x), int: "int", double: "double", char *: "string", unsigned char: "uchar", long long: "ll", default: "other")
int main(argc, argv) char **argv; {
    T t = 3; PT p = &t; AT at = { 1, 2, 3 }; node n2 = { 0, 2 }, n1 = { &n2, 1 }; int i, x[3][3] = { { 1, 2, 3 }, { 4, 5, 6 } }; auto int au = 2; register int re = 3;
    printf("%d %d %s %d %d %d %d\n", sum(1, 2, 3.9), plain(21), pick("hello", 2), late(3), e1, tent, st); table[1] = get; pa = &at; ap[2] = &at[1]; rows[1] = &grid[1];
    printf("%d %d %d %d %s\n", table[1](1)(21), (*pa)[2], *ap[2], sizeof *pa, (*(*fpa())[1])); printf("%llu %d %g %u %d %d\n", ull, s, (double)ld, us, *cc, twist(1)); printf("%d %d\n", n1.next->v, (&n1)->next->next == 0);
    printf("%d %d %d\n", vla(4, 3), vla(100, 2), pv(3, x)); { char *q = joined("ab", "cde"); puts(q); free(q); } for (i = 1; i < 4; i++) { char v[i * 1000]; v[0] = i; v[i * 1000 - 1] = i; printf("%d ", (int)sizeof v + v[0]); } puts("");
    printf("%s %s %s %s %s\n", TYPE(1), TYPE(1.0), TYPE("x"), TYPE((unsigned char)1), TYPE(1LL)); printf("%d %d %d %d\n", au + re, (int)sizeof(char[2][3]), (int)sizeof(int (*)[5]), (int)_Alignof(double));
    { int i = 5; int *q = &i; int **pq = &q; **pq = 6; (*q)++; printf("%d %d %d\n", i, *&i, 2[at]); } { char c = 'a'; c += 1; c++; printf("%c%c%c %d\n", c, c + 1, "xyz"[1], '\x41' + '\101' + '\n' + '\\' + 'ab' % 256); } printf("%s\n", "a" "b" "\x63" "d\
e"); arr[1] = 4; printf("%d %d\n", arr[1], (int)sizeof arr); printf("%d\n", ({ int z = 4; z * z; })); printf("%d %s %d\n", __LINE__ > 5, __func__, 1 ?: 2); return 0; }
int late(int n) { return n * n; }
