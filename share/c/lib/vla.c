/* Arrays whose length is worked out, and alloca: a pile of their own. A function that has some asks for the mark first
   (__vla_get(0)) and goes back to it (__vla_drop) before it returns. The pile grows in pieces that need not lie side by side. */
#include <stdlib.h>
#include <string.h>
#include "sys.h"

struct piece { struct piece *before; char *end; };
char *__vla_top;
static struct piece *piece;
static struct piece *spare;                          /* one empty piece is kept */

void *__vla_get(size_t n)
{
    char *p;
    n = (n + 7) & ~7u;
    if (!piece || n > piece->end - __vla_top) {
        struct piece *q = spare;
        if (n > 0x7FFFFF00) __syscall(12, "an array is too long", 20);
        spare = NULL;
        if (!q || q->end - (char *)(q + 1) < n) {
            size_t size = n + sizeof *q > 65536 ? (n + sizeof *q + 4095) & ~4095u : 65536;
            if (q) __syscall(5, q);
            q = (struct piece *)__syscall(4, size);
            if (!q) __syscall(12, "out of memory for an array", 26);
            q->end = (char *)q + size;
        }
        q->before = piece;
        piece = q;
        __vla_top = (char *)(q + 1);
    }
    p = __vla_top;
    __vla_top += n;
    return p;
}
void __vla_drop(char *mark)
{
    if (!mark) return;                               /* the array was not there yet */
    while (piece && (mark < (char *)(piece + 1) || mark > piece->end)) {
        struct piece *q = piece;
        piece = q->before;
        if (spare) __syscall(5, spare);
        spare = q;
    }
    __vla_top = mark;
}
