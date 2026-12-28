#include "shared.h"
#include <stdarg.h>
extern int shared, later[]; int maybe = 9; static int own = 20; const char *const words[] = { "north", "south" }; int only_here = 33;
static int hidden(void) { return own++; } int other_hidden(void) { return hidden() + hidden(); }
int from_two(struct pair *p) { p->a += shared++; later[2] = 7; return half(p->b); }
double average(int n, ...) { va_list l; double s = 0; int i; va_start(l, n); for (i = 0; i < n; i++) s += va_arg(l, double); va_end(l); return s / n; }
static int triple(int n) { return n * 3; } int (*handler)(int) = triple;
int bump(void) { static int n = 100; return n++; }
