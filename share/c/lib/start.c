/* The beginning and the end of every C program. */
#include <stdlib.h>
#include "sys.h"

struct arg { const char *p; int n; };
extern char __program_name[];                       /* the compiler makes it */
extern int main(int, char **, char **);

void (*__at_end)(void);                             /* stdio puts something here when it has something to write */
static void (*list[32])(void);
static int count;
static char *none[1];
char **environ = none;

int atexit(void (*f)(void))
{
    if (count == 32) return -1;
    list[count++] = f;
    return 0;
}
void _Exit(int code) { __syscall(1, code); for (;;) ; }
void _exit(int code) { _Exit(code); }
void exit(int code)
{
    while (count > 0) list[--count]();
    if (__at_end) __at_end();
    _Exit(code);
}
void __start(struct arg *args, int n)
{
    int i, size = 0;
    char **v, *p;
    for (i = 0; i < n; i++) size += args[i].n + 1;
    v = (char **)__syscall(4, (n + 2) * 4 + size);
    p = (char *)(v + n + 2);
    v[0] = __program_name;
    for (i = 0; i < n; i++) {
        v[i + 1] = p;
        memcpy(p, args[i].p, args[i].n);
        p += args[i].n + 1;
    }
    exit(main(n + 1, v, environ));
}
