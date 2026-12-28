/* a program with functions that have names of the library, and other types; the library must go on with its own */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int getline(char s[], int lim) { return lim + (s == 0); }
static int count;
int read(void) { return 7; }
char *write(int a) { count += a; return "mine"; }
int open = 5;
double close(double x) { return x / 2; }
size_t strlen(const char *s) { return 1000; }
int index(int a, int b) { return a * 10 + b; }
void *memchr(const void *p, int c, size_t n) { count++; return NULL; }
int system(const char *s) { return printf("system %s\n", s); }
int main(void)
{
    char *p = strdup("hello"), b[20];
    FILE *f;
    printf("%d %s %d %g %d %s\n", read(), write(3), open, close(5), (int)strlen(p), p);
    snprintf(b, sizeof b, "%s-%.3s", p, "abcdef"); puts(b); printf("%d %d\n", index(4, 2), getline(b, 5)); system("x");
    f = fopen("n.txt", "w"); fprintf(f, "%d %s\n", 12, "ab"); fclose(f); f = fopen("n.txt", "r"); fgets(b, 20, f); fputs(b, stdout); fclose(f); remove("n.txt");
    printf("%d\n", count); return 0;
}
