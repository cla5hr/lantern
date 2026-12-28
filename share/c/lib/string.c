/* Strings and memory. Any address will do for a word on this machine, so words are used freely. */
#include <string.h>
#include <stdlib.h>
#include <stdint.h>

/* the compiler makes these itself where it can; here they are for pointers to them */
void *memcpy(void *restrict to, const void *restrict from, size_t n) { return __builtin_memcpy(to, from, n); }
void *memmove(void *to, const void *from, size_t n) { return __builtin_memmove(to, from, n); }
void *memset(void *p, int c, size_t n) { return __builtin_memset(p, c, n); }

void *mempcpy(void *restrict to, const void *restrict from, size_t n) { return (char *)memcpy(to, from, n) + n; }
int memcmp(const void *a, const void *b, size_t n)
{
    const unsigned char *p = a, *q = b;
    while (n >= 4 && *(const uint32_t *)p == *(const uint32_t *)q) { p += 4; q += 4; n -= 4; }
    for (; n; n--, p++, q++) if (*p != *q) return *p - *q;
    return 0;
}
void *memchr(const void *s, int c, size_t n)
{
    const unsigned char *p = s, *end = p + n;
    for (c = (unsigned char)c; p != end; p++) if (*p == c) return (void *)p;
    return NULL;
}
void *memrchr(const void *s, int c, size_t n)
{
    const unsigned char *p = s;
    c = (unsigned char)c;
    while (n--) if (p[n] == c) return (void *)(p + n);
    return NULL;
}
void *memmem(const void *in, size_t n, const void *what, size_t m)
{
    const char *p = in, *end;
    if (m == 0) return (void *)in;
    if (m > n) return NULL;
    for (end = p + n - m + 1; (p = memchr(p, *(const char *)what, end - p)) != NULL; p++) if (memcmp(p, what, m) == 0) return (void *)p;
    return NULL;
}
void *memccpy(void *restrict to, const void *restrict from, int c, size_t n)
{
    unsigned char *d = to;
    const unsigned char *s = from;
    for (; n; n--) if ((*d++ = *s++) == (unsigned char)c) return d;
    return NULL;
}
size_t strlen(const char *s)
{
    const char *p = s;
    while (*p) p++;
    return p - s;
}
size_t strnlen(const char *s, size_t max) { size_t n = 0; while (n < max && s[n]) n++; return n; }
char *stpcpy(char *restrict to, const char *restrict from) { while ((*to = *from)) { to++; from++; } return to; }
char *strcpy(char *restrict to, const char *restrict from) { stpcpy(to, from); return to; }
char *stpncpy(char *restrict to, const char *restrict from, size_t n)
{
    size_t k = strnlen(from, n);
    memcpy(to, from, k);
    memset(to + k, 0, n - k);
    return to + k;
}
char *strncpy(char *restrict to, const char *restrict from, size_t n) { stpncpy(to, from, n); return to; }
char *strcat(char *restrict to, const char *restrict from) { stpcpy(to + strlen(to), from); return to; }
char *strncat(char *restrict to, const char *restrict from, size_t n)
{
    char *d = to + strlen(to);
    size_t k = strnlen(from, n);
    memcpy(d, from, k);
    d[k] = 0;
    return to;
}
size_t strlcpy(char *restrict to, const char *restrict from, size_t size)
{
    size_t n = strlen(from);
    if (size) { size_t k = n < size ? n : size - 1; memcpy(to, from, k); to[k] = 0; }
    return n;
}
size_t strlcat(char *restrict to, const char *restrict from, size_t size)
{
    size_t k = strnlen(to, size);
    return k == size ? k + strlen(from) : k + strlcpy(to + k, from, size - k);
}
int strcmp(const char *a, const char *b)
{
    while (*a && *a == *b) { a++; b++; }
    return *(const unsigned char *)a - *(const unsigned char *)b;
}
int strncmp(const char *a, const char *b, size_t n)
{
    for (; n && *a && *a == *b; n--) { a++; b++; }
    return n ? *(const unsigned char *)a - *(const unsigned char *)b : 0;
}
int strcoll(const char *a, const char *b) { return strcmp(a, b); }
size_t strxfrm(char *restrict to, const char *restrict from, size_t n) { return strlcpy(to, from, n); }
static int low(int c) { return c >= 'A' && c <= 'Z' ? c + 32 : c; }
int strcasecmp(const char *a, const char *b)
{
    const unsigned char *p = (const unsigned char *)a, *q = (const unsigned char *)b;
    while (*p && low(*p) == low(*q)) { p++; q++; }
    return low(*p) - low(*q);
}
int strncasecmp(const char *a, const char *b, size_t n)
{
    const unsigned char *p = (const unsigned char *)a, *q = (const unsigned char *)b;
    for (; n && *p && low(*p) == low(*q); n--) { p++; q++; }
    return n ? low(*p) - low(*q) : 0;
}
char *strchrnul(const char *s, int c) { while (*s && *s != (char)c) s++; return (char *)s; }
char *strchr(const char *s, int c) { s = strchrnul(s, c); return *s == (char)c ? (char *)s : NULL; }
char *strrchr(const char *s, int c) { return memrchr(s, c, strlen(s) + 1); }
char *index(const char *s, int c) { return strchr(s, c); }
char *rindex(const char *s, int c) { return strrchr(s, c); }
char *strstr(const char *s, const char *what)
{
    size_t n = strlen(what);
    if (!n) return (char *)s;
    for (; (s = strchr(s, *what)) != NULL; s++) if (strncmp(s, what, n) == 0) return (char *)s;
    return NULL;
}
char *strcasestr(const char *s, const char *what)
{
    size_t n = strlen(what);
    for (;; s++) { if (strncasecmp(s, what, n) == 0) return (char *)s; if (!*s) return NULL; }
}
struct set { uint32_t bits[8]; };
static void make_set(struct set *m, const char *s)
{
    const unsigned char *p = (const unsigned char *)s;
    memset(m, 0, sizeof *m);
    for (; *p; p++) m->bits[*p >> 5] |= 1u << (*p & 31);
}
static int in_set(const struct set *m, unsigned char c) { return m->bits[c >> 5] >> (c & 31) & 1; }
size_t strspn(const char *s, const char *set) { struct set m; size_t n = 0; make_set(&m, set); while (in_set(&m, s[n])) n++; return n; }
size_t strcspn(const char *s, const char *set) { struct set m; size_t n = 0; make_set(&m, set); while (s[n] && !in_set(&m, s[n])) n++; return n; }
char *strpbrk(const char *s, const char *set) { s += strcspn(s, set); return *s ? (char *)s : NULL; }
char *strtok_r(char *restrict s, const char *restrict set, char **restrict rest)
{
    char *end;
    if (!s) s = *rest;
    if (!s) return NULL;
    s += strspn(s, set);
    if (!*s) { *rest = NULL; return NULL; }
    end = s + strcspn(s, set);
    if (*end) { *end = 0; *rest = end + 1; } else *rest = NULL;
    return s;
}
char *strtok(char *restrict s, const char *restrict set) { static char *rest; return strtok_r(s, set, &rest); }
char *strsep(char **s, const char *set)
{
    char *from = *s, *end;
    if (!from) return NULL;
    end = from + strcspn(from, set);
    if (*end) { *end = 0; *s = end + 1; } else *s = NULL;
    return from;
}
char *strndup(const char *s, size_t n)
{
    size_t k = strnlen(s, n);
    char *p = malloc(k + 1);
    if (p) { memcpy(p, s, k); p[k] = 0; }
    return p;
}
char *strdup(const char *s) { return strndup(s, (size_t)-1); }
void bzero(void *p, size_t n) { memset(p, 0, n); }
void bcopy(const void *from, void *to, size_t n) { memmove(to, from, n); }
int bcmp(const void *a, const void *b, size_t n) { return memcmp(a, b, n); }
int ffs(int n) { return n ? __builtin_ctz(n) + 1 : 0; }
