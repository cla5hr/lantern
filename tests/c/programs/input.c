/* standard input, arguments, the exit code */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <dirent.h>
#include <sys/stat.h>
#include <getopt.h>
#include <time.h>
#include <assert.h>
#include <locale.h>
#include <wchar.h>
int main(int argc, char **argv)
{
    char b[300]; int a, c, fd, n; struct stat st; DIR *d; struct dirent *e; time_t t = 1234567890; struct tm *u, v;
    printf("%d %s %s %d\n", argc, argv[1], argv[2], argv[3] == NULL); fgets(b, sizeof b, stdin); printf("%s", b); n = scanf("%d %d", &a, &c); printf("%d %d %d\n", n, a, c); printf("%d %d\n", getchar(), getchar());
    fd = open("made.txt", O_WRONLY | O_CREAT | O_TRUNC, 0644); printf("%d ", fd >= 3); printf("%d ", (int)write(fd, "0123456789", 10)); close(fd); fd = open("made.txt", O_RDONLY); lseek(fd, 4, SEEK_SET); n = read(fd, b, 100); b[n] = 0; printf("%d %s ", n, b); fstat(fd, &st); printf("%d %d\n", (int)st.st_size, S_ISREG(st.st_mode)); close(fd);
    printf("%d %d ", stat("made.txt", &st), (int)st.st_size); printf("%d %d ", open("none", O_RDONLY), errno == ENOENT); printf("%d ", mkdir("sub", 0755)); printf("%d ", open("made.txt", O_WRONLY | O_CREAT | O_EXCL, 0) == -1 && errno == EEXIST); n = 0; d = opendir("."); while ((e = readdir(d))) if (e->d_type == DT_DIR ? !strcmp(e->d_name, "sub") : !strcmp(e->d_name, "made.txt")) n++; closedir(d); printf("%d ", n); printf("%d %d %d\n", rmdir("sub"), unlink("made.txt"), access("made.txt", F_OK));
    { char *av[] = { "x", "-ab", "-c", "val", "-dval2", "--long=5", "rest", NULL }; static const struct option lo[] = { { "long", 1, 0, 'L' }, { 0 } }; while ((c = getopt_long(7, av, "abc:d:", lo, NULL)) != -1) printf("%c%s ", c, optarg ? optarg : ""); printf("%s\n", av[optind]); }
    u = gmtime(&t); strftime(b, sizeof b, "%Y-%m-%d %H:%M:%S %a %A %b %B %j %U %W %V %G %u %w %y %e %I %p %D %F %T %R %C %%", u); puts(b); v = *u; v.tm_mday += 40; v.tm_hour = -1; printf("%ld ", (long)timegm(&v)); printf("%d-%d-%d %d %d\n", v.tm_year, v.tm_mon, v.tm_mday, v.tm_wday, v.tm_yday); t = -1; printf("%s", asctime(gmtime(&t))); t = 951782400; printf("%s", asctime(gmtime(&t))); t = mktime(localtime(&t)); printf("%ld %d\n", (long)t, time(NULL) > 1700000000);
    printf("%s %s %d\n", setlocale(LC_ALL, ""), localeconv()->decimal_point, setlocale(LC_ALL, "de") == NULL); { wchar_t w[] = L"h\u00e9\u20ac"; char m[20]; wchar_t back[10]; printf("%d %d ", (int)wcslen(w), (int)wcstombs(m, w, 20)); printf("%d %d %ls %lc\n", (int)mbstowcs(back, m, 10), back[2] == 0x20ac, w, w[1]); }
    assert(argc == 3); { FILE *f = tmpfile(); fputs("x", f); rewind(f); printf("%c\n", getc(f)); fclose(f); } fflush(stdout); exit(argc);
}
