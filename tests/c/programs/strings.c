/* string.h and ctype.h */
#include <stdio.h>
#include <string.h>
#include <strings.h>
#include <ctype.h>
#include <stdlib.h>
static int sign(int n) { return n < 0 ? -1 : n > 0; }
int main(void)
{
    char a[64], b[64], *p, *r;
    int i, n;
    printf("%zu %zu %zu\n", strlen(""), strlen("hello"), strnlen("hello", 3));
    strcpy(a, "hello"); strcat(a, ", "); strncat(a, "world!!", 5); puts(a);
    memset(b, 'x', sizeof b); strncpy(b, "abc", 6); for (i = 0; i < 8; i++) printf("%d ", b[i]); puts("");
    printf("%d %d %d %d %d %d\n", sign(strcmp("a", "b")), sign(strcmp("b", "a")), strcmp("ab", "ab"), sign(strcmp("ab", "abc")), sign(strcmp("\xff", "a")), sign(strncmp("abcd", "abce", 3)));
    printf("%d %d %d\n", sign(memcmp("abcdefgh", "abcdefgi", 8)), sign(memcmp("\1\2\3\4\5", "\1\2\3\4\4", 5)), memcmp("abc", "abd", 2));
    printf("%s %s %s %s\n", strchr("hello", 'l'), strrchr("hello", 'l'), strchr("hello", 'z') ? "?" : "none", strchr("hello", 0) ? "end" : "?");
    printf("%s %s %s\n", strstr("one two three", "two"), strstr("aaab", "aab"), strstr("abc", "") );
    printf("%zu %zu %s\n", strspn("aabbc", "ab"), strcspn("hello world", " o"), strpbrk("hello", "xyzl"));
    strcpy(a, ",one,,two;three,"); for (p = strtok(a, ",;"); p; p = strtok(NULL, ",;")) printf("[%s]", p); puts("");
    strcpy(a, "a:b::c"); p = a; while ((r = strsep(&p, ":"))) printf("[%s]", r); puts("");
    memcpy(a, "0123456789", 11); memmove(a + 2, a, 8); puts(a); memcpy(a, "0123456789", 11); memmove(a, a + 3, 7); puts(a);
    printf("%s\n", (char *)memchr("abcdef", 'd', 6));
    printf("%d %d %d\n", strcasecmp("HeLLo", "hEllO"), sign(strcasecmp("a", "B")), strncasecmp("ABCx", "abcy", 3));
    p = strdup("copy"); puts(p); free(p); p = strndup("copying", 4); puts(p); free(p);
    printf("%d %s\n", (int)(stpcpy(a, "xyz") - a), a);
    printf("%s|%s\n", strerror(0) ? "ok" : "", strerror(2) ? "ok" : "");
    for (n = 0, i = 0; i < 256; i++) n = n * 31 + (!!isalpha(i) | !!isdigit(i) << 1 | !!isspace(i) << 2 | !!ispunct(i) << 3 | !!isupper(i) << 4 | !!islower(i) << 5 | !!isxdigit(i) << 6 | !!iscntrl(i) << 7 | !!isprint(i) << 8 | !!isgraph(i) << 9 | !!isalnum(i) << 10 | !!isblank(i) << 11) + toupper(i) * 3 + tolower(i) * 5;
    printf("%d\n", n);
    return 0;
}
