/* { } in which a place gets a value a second time: nothing of the first one is left */
#include <stdio.h>
struct p { int x, y; }; struct q { struct p p[2]; char s[6]; int k; struct { int a : 3, b : 5; } f; }; union u { int a; char b; struct { short x, y; } s; };
static struct q g = { .p = { { 1, 2 }, { 3, 4 } }, .s = "hello", .k = 1, .p[1] = { 7 }, .s = "a", .f = { 1, 2 }, .f.b = 3 };
static int a1[3][3] = { { 1, 2, 3 }, { 4, 5, 6 }, [0] = { 9 }, { 8, 8 } }, a2[4][2] = { [0 ... 3] = { 5, 6 }, [1] = { 7 }, [2 ... 3] = { [1] = 8 } }, a3[] = { 1, 2, 3, [1] = 9, 4 };
static union u u1 = { .a = 0x01020304, .b = 5 }, u2 = { .s.x = 1, .s.y = 2 }; static const char *names[] = { "a", "b", [0] = "c" }; int two = 0 ?: 2, one = 1 ?: 2;
static int n; static int next(void) { return ++n; }
static void show(const struct q *q) { int i; printf("%d %d %d %d,", q->p[0].x, q->p[0].y, q->p[1].x, q->p[1].y); for (i = 0; i < 6; i++) printf(" %d", q->s[i]); printf(", %d %d %d\n", q->k, q->f.a, q->f.b); }
static void ints(const int *a, int k) { while (k--) printf("%d ", *a++); puts(""); }
int main(void)
{
    struct q w = { { { 1, 2 }, { 3, 4 } }, "abcde", 5, { 1, 2 } }; int x = next();
    struct q l = { .p = { { x, 2 }, { 3, 4 } }, .s = "hello", .k = 1, .p[1] = { 7 }, .s = "a", .f = { 1, 2 }, .f.b = 3 }, m[3] = { [0] = w, [0].p[1] = { x }, [1] = w, [1].s = "zz", [2] = w, [2].k = 0, [2].p[0].y = 0 };
    int big[12] = { 1, 2, 3, 4, 5, 6, 7, 8, 9, [3] = x + 50, [3] = 77, [4] = x + 60 }; union u v = { .a = x + 0x01020304, .b = 5 };
    show(&g); show(&l); show(&m[0]); show(&m[1]); show(&m[2]); ints(a1[0], 9); ints(a2[0], 8); ints(a3, sizeof a3 / sizeof *a3); ints(big, 12);
    printf("%d %d %d, %s %s, %d %d %d\n", u1.a, v.a, u2.s.y, names[0], names[1], two, one, n);
    return 0;
}
