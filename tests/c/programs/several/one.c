/* names inside and outside of files, tentative definitions, inline, strings and types that several files share */
#include <stdio.h>
#include "shared.h"
int shared = 1; int later[3]; static int own = 10; extern const char *const words[]; int maybe;
static int hidden(void) { return own++; }
struct pair make(int a, int b) { struct pair p; p.a = a; p.b = b; return p; }
int main(void)
{
    struct pair p = make(3, 4); extern int from_two(struct pair *); int maybe2; extern int only_here;
    printf("%d %d %d\n", from_two(&p), p.a, p.b); printf("%d %d %d\n", hidden(), hidden(), other_hidden()); printf("%d %d\n", shared, later[2]);
    printf("%s %s\n", words[0], words[1]); printf("%d %d %d\n", half(9), bump(), bump()); printf("%d %g\n", maybe, average(3, 1.0, 2.0, 6.0)); maybe2 = only_here; printf("%d %d\n", maybe2, (*handler)(5)); return 0;
}
