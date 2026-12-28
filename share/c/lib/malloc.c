/* The heap. The memory comes from the system in regions; a region is a row of blocks without gaps. Before each block stands
   its size and that of its left neighbour, so that free ones join. Free blocks hang in lists by size. Very large
   blocks are regions of their own and go back to the system. */
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <errno.h>

struct block {
    uint32_t size;                                   /* with this head, a multiple of 8; bit 0: in use, bit 1: a region of its own */
    uint32_t left;                                   /* size of the block before it in the region, 0 = it is the first */
    struct block *next, *prev;                       /* only in free blocks */
};
#define HEAD 8
#define USED 1u
#define ALONE 2u
#define SIZE(b) ((b)->size & ~7u)
#define AFTER(b) ((struct block *)((char *)(b) + SIZE(b)))
#define REGION 262144
#define LARGE 1048576
#define LISTS 64

static struct block *lists[LISTS];
static uint32_t some[2];                             /* bit n: list n is not empty */
static uint32_t region = REGION;

static int list_of(uint32_t size)                   /* 8-byte steps to 256, then four steps for each doubling */
{
    int b;
    if (size < 256) return size >> 3;
    b = 31 - __builtin_clz(size);
    b = 32 + (b - 8) * 4 + (size >> (b - 2) & 3);
    return b < LISTS ? b : LISTS - 1;
}
static void take_out(struct block *b)
{
    if (b->next) b->next->prev = b->prev;
    if (b->prev) b->prev->next = b->next;
    else {
        int n = list_of(b->size);
        lists[n] = b->next;
        if (!b->next) some[n >> 5] &= ~(1u << (n & 31));
    }
}
static void put_in(struct block *b, uint32_t size)
{
    int n = list_of(size);
    b->size = size;
    AFTER(b)->left = size;
    b->prev = NULL;
    b->next = lists[n];
    if (b->next) b->next->prev = b;
    lists[n] = b;
    some[n >> 5] |= 1u << (n & 31);
}
static struct block *find(uint32_t size)
{
    int n = list_of(size), w;
    uint32_t bits;
    struct block *b;
    for (b = lists[n]; b; b = b->next) if (b->size >= size) return b;
    n++;
    for (w = n >> 5; w < 2; w++, n = 0) {
        bits = some[w] >> (n & 31) << (n & 31);
        if (n < LISTS && bits) return lists[w * 32 + __builtin_ctz(bits)];
    }
    return NULL;
}
static struct block *grow(uint32_t size)
{
    uint32_t n = size + 2 * HEAD > region ? (size + 2 * HEAD + 4095) & ~4095u : region;
    struct block *b = (struct block *)__syscall(4, n);
    if (!b && n > size + 2 * HEAD) { n = (size + 2 * HEAD + 4095) & ~4095u; b = (struct block *)__syscall(4, n); }
    if (!b) return NULL;
    if (region < 4 * REGION) region *= 2;
    b->left = 0;
    b->size = n - HEAD;
    AFTER(b)->size = USED;                           /* the end of the region */
    put_in(b, n - HEAD);
    return b;
}
static void split(struct block *b, uint32_t size)   /* b is in use; what is too much becomes free */
{
    uint32_t rest = SIZE(b) - size;
    struct block *c, *d;
    if (rest < 16) return;
    b->size = size | USED;
    c = AFTER(b);
    c->left = size;
    d = (struct block *)((char *)c + rest);
    if (!(d->size & USED)) { take_out(d); rest += d->size; }
    put_in(c, rest);
}
static uint32_t needed(size_t n) { return n <= 8 ? 16 : (n + HEAD + 7) & ~7u; }
static void *get(size_t n, uint32_t large)
{
    struct block *b;
    uint32_t size = needed(n);
    if (n > 0x7FFF0000) { errno = ENOMEM; return NULL; }
    if (size >= large) {
        b = (struct block *)__syscall(4, size);
        if (!b) { errno = ENOMEM; return NULL; }
        b->size = ((size + 4095) & ~4095u) | USED | ALONE;
        b->left = 0;
        return (char *)b + HEAD;
    }
    b = find(size);
    if (!b && !(b = grow(size))) { errno = ENOMEM; return NULL; }
    take_out(b);
    b->size |= USED;
    split(b, size);
    return (char *)b + HEAD;
}
void *malloc(size_t n) { return get(n, LARGE); }
void free(void *p)
{
    struct block *b = (struct block *)((char *)p - HEAD), *c;
    uint32_t size;
    if (!p) return;
    if (!(b->size & USED)) __syscall(12, "free of a block that is free already", 36);
    if (b->size & ALONE) { __syscall(5, b); return; }
    size = SIZE(b);
    c = AFTER(b);
    if (!(c->size & USED)) { take_out(c); size += c->size; c->size = 0; }
    if (b->left) {
        c = (struct block *)((char *)b - b->left);
        if (!(c->size & USED)) { take_out(c); size += c->size; b->size = 0; b = c; }
    }
    put_in(b, size);
}
void *calloc(size_t n, size_t size)
{
    uint64_t all = (uint64_t)n * size;
    void *p;
    if (all >> 31) { errno = ENOMEM; return NULL; }
    p = malloc((size_t)all);
    if (p && !(((struct block *)((char *)p - HEAD))->size & ALONE)) memset(p, 0, (size_t)all);
    return p;
}
size_t malloc_usable_size(void *p) { return p ? SIZE((struct block *)((char *)p - HEAD)) - HEAD : 0; }
void *realloc(void *p, size_t n)
{
    struct block *b = (struct block *)((char *)p - HEAD), *c;
    uint32_t size = needed(n), old;
    void *q;
    if (!p) return malloc(n);
    if (n == 0) { free(p); return NULL; }
    if (n > 0x7FFF0000) { errno = ENOMEM; return NULL; }
    old = SIZE(b);
    if (!(b->size & ALONE)) {
        if (size > old && size < LARGE) {            /* into the free one behind it */
            c = AFTER(b);
            if (!(c->size & USED) && old + c->size >= size) {
                take_out(c);
                old += c->size;
                b->size = old | USED;
                AFTER(b)->left = old;
            }
        }
        if (size <= old) { split(b, size); return p; }
    }
    else if (size <= old && size > old / 2) return p;
    q = malloc(n);
    if (!q) return NULL;
    memcpy(q, p, (old < size ? old : size) - HEAD);
    free(p);
    return q;
}
int posix_memalign(void **to, size_t align, size_t n)
{
    char *p, *q;
    struct block *b, *c;
    if (align <= 8) { *to = malloc(n); return *to ? 0 : ENOMEM; }
    p = get(n + align + 16, 0xFFFFFFFF);
    if (!p) return ENOMEM;
    b = (struct block *)(p - HEAD);
    if (!((uintptr_t)p & (align - 1))) { *to = p; return 0; }
    q = (char *)(((uintptr_t)p + 16 + align - 1) & -align);        /* a free block before it, of 16 bytes at least */
    c = (struct block *)(q - HEAD);
    c->size = (SIZE(b) - (q - p)) | USED;
    c->left = q - p;
    AFTER(c)->left = SIZE(c);
    b->size = (q - p) | USED;
    free(p);
    split(c, needed(n));
    *to = q;
    return 0;
}
void *aligned_alloc(size_t align, size_t n) { void *p; int e = posix_memalign(&p, align, n); if (e) { errno = e; return NULL; } return p; }
