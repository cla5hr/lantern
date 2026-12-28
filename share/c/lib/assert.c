#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <string.h>

void __assert_fail(const char *what, const char *file, int line, const char *function)
{
    fflush(stdout);
    fprintf(stderr, "%s:%d: %s: this is not so: %s\n", file, line, function, what);
    abort();
}
static sighandler_t handlers[32];
sighandler_t signal(int s, sighandler_t f)
{
    sighandler_t old;
    if (s < 1 || s > 31) return SIG_ERR;
    old = handlers[s];
    handlers[s] = f;
    return old;
}
int raise(int s)
{
    sighandler_t f;
    if (s < 1 || s > 31) return -1;
    f = handlers[s];
    if (f == SIG_IGN) return 0;
    if (f == SIG_DFL) {
        if (s == SIGCHLD) return 0;
        fflush(NULL);
        if (s == SIGABRT) __syscall(12, "abort", 5);
        _Exit(128 + s);
    }
    handlers[s] = SIG_DFL;
    f(s);
    return 0;
}
void abort(void)
{
    raise(SIGABRT);
    handlers[SIGABRT] = SIG_DFL;
    raise(SIGABRT);
    for (;;) ;
}
char *strsignal(int s) { static char text[16]; snprintf(text, sizeof text, "Signal %d", s); return text; }
