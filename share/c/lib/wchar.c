/* Wide characters, as far as programs use them. */
#include <stdlib.h>
#include <string.h>
#include <wctype.h>
#include <ctype.h>
size_t wcslen(const wchar_t *s) { size_t n = 0; while (s[n]) n++; return n; }
wchar_t *wmemcpy(wchar_t *to, const wchar_t *from, size_t n) { return memcpy(to, from, n * 4); }
wchar_t *wmemmove(wchar_t *to, const wchar_t *from, size_t n) { return memmove(to, from, n * 4); }
wchar_t *wmemset(wchar_t *p, wchar_t c, size_t n) { size_t i; for (i = 0; i < n; i++) p[i] = c; return p; }
int wmemcmp(const wchar_t *a, const wchar_t *b, size_t n) { for (; n; n--, a++, b++) if (*a != *b) return *a < *b ? -1 : 1; return 0; }
wchar_t *wcscpy(wchar_t *to, const wchar_t *from) { return memcpy(to, from, (wcslen(from) + 1) * 4); }
wchar_t *wcsncpy(wchar_t *to, const wchar_t *from, size_t n) { size_t i = 0; for (; i < n && from[i]; i++) to[i] = from[i]; for (; i < n; i++) to[i] = 0; return to; }
wchar_t *wcscat(wchar_t *to, const wchar_t *from) { wcscpy(to + wcslen(to), from); return to; }
int wcscmp(const wchar_t *a, const wchar_t *b) { while (*a && *a == *b) { a++; b++; } return *a < *b ? -1 : *a > *b; }
int wcsncmp(const wchar_t *a, const wchar_t *b, size_t n) { for (; n && *a && *a == *b; n--) { a++; b++; } return !n ? 0 : *a < *b ? -1 : *a > *b; }
wchar_t *wcschr(const wchar_t *s, wchar_t c) { for (;; s++) { if (*s == c) return (wchar_t *)s; if (!*s) return NULL; } }
wchar_t *wcsrchr(const wchar_t *s, wchar_t c) { size_t n = wcslen(s) + 1; while (n--) if (s[n] == c) return (wchar_t *)s + n; return NULL; }
wchar_t *wcsstr(const wchar_t *s, const wchar_t *what) { size_t n = wcslen(what); for (;; s++) { if (!wcsncmp(s, what, n)) return (wchar_t *)s; if (!*s) return NULL; } }
size_t mbrtowc(wchar_t *to, const char *s, size_t n, mbstate_t *state) { return s ? mbtowc(to, s, n) : 0; }
size_t wcrtomb(char *to, wchar_t c, mbstate_t *state) { return to ? wctomb(to, c) : 1; }
size_t mbrlen(const char *s, size_t n, mbstate_t *state) { return mbrtowc(NULL, s, n, state); }
int mbsinit(const mbstate_t *state) { return 1; }
wint_t btowc(int c) { return c >= 0 && c < 128 ? c : WEOF; }
int wctob(wint_t c) { return c < 128 ? (int)c : EOF; }
wint_t fputwc(wchar_t c, FILE *f) { char b[4]; int n = wctomb(b, c); return n < 0 || fwrite(b, 1, n, f) < n ? WEOF : c; }
wint_t putwchar(wchar_t c) { return fputwc(c, stdout); }
int fputws(const wchar_t *s, FILE *f) { while (*s) if (fputwc(*s++, f) == WEOF) return -1; return 0; }
long wcstol(const wchar_t *s, wchar_t **end, int base)
{
    char b[80], *e;
    int i;
    long v;
    for (i = 0; i < 79 && s[i] && s[i] < 128; i++) b[i] = s[i];
    b[i] = 0;
    v = strtol(b, &e, base);
    if (end) *end = (wchar_t *)s + (e - b);
    return v;
}
int iswalpha(wint_t c) { return c >= 128 || isalpha(c); }
int iswdigit(wint_t c) { return isdigit(c); }
int iswalnum(wint_t c) { return c >= 128 || isalnum(c); }
int iswspace(wint_t c) { return isspace(c) || c == 0xA0; }
int iswpunct(wint_t c) { return ispunct(c); }
int iswprint(wint_t c) { return c >= 160 || isprint(c); }
int iswupper(wint_t c) { return isupper(c); }
int iswlower(wint_t c) { return islower(c); }
wint_t towupper(wint_t c) { return toupper(c); }
wint_t towlower(wint_t c) { return tolower(c); }
