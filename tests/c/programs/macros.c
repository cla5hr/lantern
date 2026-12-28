/* the preprocessor */
#include <stdio.h>
static int self = 5, z[2] = { 7 };
#define STR(x) #x
#define XSTR(x) STR(x)
#define VSTR_(...) #__VA_ARGS__
#define VSTR(...) VSTR_(__VA_ARGS__)
#define CAT(a, b) a##b
#define XCAT(a, b) CAT(a, b)
#define ONE 1
#define ADD(a, b) ((a) + (b))
#define EMPTY
#define PAIR(a, b) a, b
#define LOG(f, ...) printf(f "\n", __VA_ARGS__)
#define OPT(f, ...) printf(f "\n", ##__VA_ARGS__)
#define COUNT(...) COUNT_(__VA_ARGS__, 4, 3, 2, 1, 0)
#define COUNT_(a, b, c, d, n, ...) n
#define f(a) a * g
#define g(a) f(a)
#define self self + 1
#define LP (
#define CALL(m, a) m a
#define NOTHING()
#define DEFER(x) x NOTHING()
#define LATE() 42
#define EXPAND(x) x
#define z z[0]
#define hash_hash # ## #
#define mkstr(a) # a
#define in_between(a) mkstr(a)
#define join(c, d) in_between(c hash_hash d)
#define t(x, y, z) x ## y ## z
#define LIST X(red) X(green) X(blue)
enum {
#define X(n) COLOR_##n,
    LIST
#undef X
    COLORS };
static const char *names[] = {
#define X(n) #n,
    LIST
#undef X
};
#if defined(ONE) && ONE == 1 && !defined NOT_THERE && NOT_THERE == 0
#define A1 "right"
#elif 1
#define A1 "wrong"
#else
#error wrong
#endif
#if (2 - 3 < 0u) || -1 > 0u
#define A2 "unsigned"
#else
#define A2 "signed"
#endif
#if 0
#if 1
#error no
#endif
#else
#define A3 'x' == 120
#endif
#ifndef A3
#error no
#endif
#if 0xFFFFFFFFFFFFFFFF == -1 && 1 ? 2 : 0
#define A4 "wide"
#endif
#define MULTI(a) do { \
    printf("%d ", a); \
    printf("%d\n", (a) * 2); /* over
                                several lines */ \
} while (0)
int main(void)
{
    int i, xy = 9, x12 = 12; (void)i;
    printf("%s|%s|%s\n", STR(a  +   "b\n" '\0'), XSTR(ADD(ONE, 2)), XSTR(EMPTY)); printf("%d %d\n", XCAT(x, 12), CAT(x, y)); LOG("%d %s", 1, "two"); OPT("none"); OPT("%d", 5);
    printf("%d %d %d\n", COUNT(a), COUNT(a, b), COUNT(a, b, c, d)); printf("%s\n", XSTR(f(2)(9))); printf("%d %d\n", self, z); printf("%s\n", XSTR(CALL(ADD, (1, 2)))); printf("%s %s\n", XSTR(DEFER(LATE)()), XSTR(EXPAND(DEFER(LATE)())));
    printf("%s %s\n", join(x, y), XSTR(t(1, 2, 3) t(, 4, 5) t(6, , 7) t(8, 9, ) t(10, , ) t(, 11, ) t(, , 12) t(, , ))); printf("%s %s %d %s\n", A1, A2, A3, A4); MULTI(ONE + 2);
    for (i = 0; i < COLORS; i++) printf("%s=%d ", names[i], i); puts(""); printf("%d %s\n", __LINE__, __FILE__ + sizeof __FILE__ - 9);
#line 100 "other.c"
    printf("%d %s\n", __LINE__, __FILE__);
    printf("%s\n", VSTR(PAIR(1, (2, 3)))); printf("%s\n", VSTR(ADD LP 1, 2))); printf("%d%s\n", ADD
        (1,
         2), XSTR(-ONE-ONE));
#undef ONE
#define ONE 2
    printf("%d\n", ONE); /* a comment // in a comment */ // and /* the other way
    printf("%d\n", 1 //**/ 2
        + 1); printf("%d %d\n", __STDC__, __COUNTER__ + __COUNTER__);
    return 0;
}
