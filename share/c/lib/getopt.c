#include <getopt.h>
#include <stdio.h>
#include <string.h>
char *optarg;
int optind = 1, opterr = 1, optopt;
static int at;                                      /* in a group like -abc */
static int wrong(char *const argv[], const char *options, const char *what, const char *name, int n) { if (opterr && *options != ':') fprintf(stderr, "%s: %s%.*s\n", argv[0], what, n, name); return '?'; }
int getopt_long(int argc, char *const argv[], const char *options, const struct option *list, int *which)
{
    const char *a, *k;
    int c;
    optarg = NULL;
    if (optind >= argc || !(a = argv[optind]) || a[0] != '-' || !a[1]) return -1;
    if (a[1] == '-' && !at) {
        int i, n;
        if (!a[2]) { optind++; return -1; }
        if (list) {
            n = strcspn(a + 2, "=");
            for (i = 0; list[i].name; i++) if (!strncmp(list[i].name, a + 2, n) && !list[i].name[n]) break;
            optind++;
            if (!list[i].name) return wrong(argv, options, "there is no option --", a + 2, n);
            if (a[2 + n]) { if (!list[i].has_arg) return wrong(argv, options, "this option takes no value: --", a + 2, n); optarg = (char *)a + 3 + n; }
            else if (list[i].has_arg == required_argument) { if (optind >= argc) { optopt = list[i].val; wrong(argv, options, "a value is missing after --", a + 2, n); return *options == ':' ? ':' : '?'; } optarg = argv[optind++]; }
            if (which) *which = i;
            if (list[i].flag) { *list[i].flag = list[i].val; return 0; }
            return list[i].val;
        }
    }
    c = a[++at];
    k = c == ':' ? NULL : strchr(options, c);
    if (!k) { optopt = c; if (!a[at + 1]) { optind++; at = 0; } return wrong(argv, options, "there is no option -", a + (at ? at : strlen(a) - 1), 1); }
    if (k[1] == ':') {
        if (a[at + 1]) optarg = (char *)a + at + 1;
        else if (k[2] != ':') { if (++optind >= argc) { at = 0; optopt = c; wrong(argv, options, "a value is missing after -", k, 1); return *options == ':' ? ':' : '?'; } optarg = argv[optind]; }
        optind++;
        at = 0;
    }
    else if (!a[at + 1]) { optind++; at = 0; }
    return c;
}
int getopt(int argc, char *const argv[], const char *options) { return getopt_long(argc, argv, options, NULL, NULL); }
