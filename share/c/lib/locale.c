#include <locale.h>
#include <string.h>
char *setlocale(int what, const char *name) { return !name || !*name || !strcmp(name, "C") || !strcmp(name, "POSIX") ? "C" : NULL; }
struct lconv *localeconv(void)
{
    static struct lconv c = { ".", "", "", "", "", "", "", "", "", "", 127, 127, 127, 127, 127, 127, 127, 127 };
    return &c;
}
