/* Clocks and dates. */
#include <time.h>
#include <sys/time.h>
#include <stdio.h>
#include <string.h>
#include <stdint.h>

static const char days[] = "SundayMondayTuesdayWednesdayThursdayFridaySaturday", day_at[] = { 0, 6, 12, 19, 28, 36, 42, 50 };
static const char months[] = "JanuaryFebruaryMarchAprilMayJuneJulyAugustSeptemberOctoberNovemberDecember", month_at[] = { 0, 7, 15, 20, 25, 28, 32, 36, 42, 51, 58, 66, 74 };

time_t time(time_t *to) { int t[2]; __syscall(8, t); if (to) *to = t[0]; return t[0]; }
clock_t clock(void) { return __syscall(7); }
double difftime(time_t a, time_t b) { return (double)a - b; }

/* days since 1970 and back; a year begins in March here, so that the leap day is its last */
static int64_t day_number(int64_t y, int m, int d)  /* m 0-11 */
{
    int64_t era;
    int n;
    m = (m + 10) % 12;                               /* 0 = March */
    if (m >= 10) y--;
    era = (y >= 0 ? y : y - 399) / 400;
    n = (int)(y - era * 400);
    return era * 146097 + n * 365 + n / 4 - n / 100 + (m * 153 + 2) / 5 + d - 1 - 719468;
}
static int leap(int y) { return y % 4 == 0 && (y % 100 != 0 || y % 400 == 0); }
struct tm *gmtime_r(const time_t *t, struct tm *to)
{
    int day = *t / 86400, s = *t % 86400, era, n, y, m;
    if (s < 0) { s += 86400; day--; }
    to->tm_hour = s / 3600; to->tm_min = s / 60 % 60; to->tm_sec = s % 60;
    to->tm_wday = ((day + 4) % 7 + 7) % 7;
    day += 719468;
    era = (day >= 0 ? day : day - 146096) / 146097;
    n = day - era * 146097;
    y = (n - n / 1460 + n / 36524 - n / 146096) / 365;
    n -= y * 365 + y / 4 - y / 100;
    m = (5 * n + 2) / 153;
    to->tm_mday = n - (153 * m + 2) / 5 + 1;
    m = m < 10 ? m + 2 : m - 10;
    y += era * 400 + (m < 2);
    to->tm_mon = m;
    to->tm_year = y - 1900;
    to->tm_yday = (int)(day - 719468 - day_number(y, 0, 1));
    to->tm_isdst = 0;
    return to;
}
static int zone(void) { int t[2]; __syscall(8, t); return t[1] * 60; }     /* seconds east */
struct tm *localtime_r(const time_t *t, struct tm *to) { time_t u = *t + zone(); return gmtime_r(&u, to); }
static struct tm shared;
struct tm *gmtime(const time_t *t) { return gmtime_r(t, &shared); }
struct tm *localtime(const time_t *t) { return localtime_r(t, &shared); }
time_t timegm(struct tm *t)
{
    int64_t y = t->tm_year + 1900LL + t->tm_mon / 12, v;
    int m = t->tm_mon % 12;
    time_t r;
    if (m < 0) { m += 12; y--; }
    v = ((day_number(y, m, 1) + t->tm_mday - 1) * 24 + t->tm_hour) * 3600 + t->tm_min * 60LL + t->tm_sec;
    r = (time_t)v;
    if (r != v) return -1;
    gmtime_r(&r, t);
    return r;
}
time_t mktime(struct tm *t) { time_t r = timegm(t); return r == -1 ? r : r - zone(); }
size_t strftime(char *to, size_t size, const char *format, const struct tm *t)
{
    size_t n = 0;
    char b[80];
    for (; *format; format++) {
        const char *s = b;
        size_t k;
        if (*format != '%') { b[0] = *format; b[1] = 0; }
        else {
            int hour = t->tm_hour % 12 ? t->tm_hour % 12 : 12, y = t->tm_year + 1900, c = *++format;
            if (c == 'E' || c == 'O') c = *++format;
            b[0] = 0;
            switch (c) {
            case 'a': sprintf(b, "%.3s", days + day_at[t->tm_wday]); break;
            case 'A': sprintf(b, "%.*s", day_at[t->tm_wday + 1] - day_at[t->tm_wday], days + day_at[t->tm_wday]); break;
            case 'b': case 'h': sprintf(b, "%.3s", months + month_at[t->tm_mon]); break;
            case 'B': sprintf(b, "%.*s", month_at[t->tm_mon + 1] - month_at[t->tm_mon], months + month_at[t->tm_mon]); break;
            case 'c': strftime(b, sizeof b, "%a %b %e %H:%M:%S %Y", t); break;
            case 'C': sprintf(b, "%02d", y / 100); break;
            case 'd': sprintf(b, "%02d", t->tm_mday); break;
            case 'D': case 'x': strftime(b, sizeof b, "%m/%d/%y", t); break;
            case 'e': sprintf(b, "%2d", t->tm_mday); break;
            case 'F': strftime(b, sizeof b, "%Y-%m-%d", t); break;
            case 'g': case 'G': case 'V': {
                int w = (t->tm_yday + 11 - (t->tm_wday ? t->tm_wday : 7)) / 7;
                if (w < 1) { int d = t->tm_yday + 365 + leap(--y); w = (d + 11 - (t->tm_wday ? t->tm_wday : 7)) / 7; }
                else if (w == 53 && t->tm_yday - (t->tm_wday + 6) % 7 + 3 >= 365 + leap(y)) { w = 1; y++; }
                sprintf(b, c == 'V' ? "%02d" : c == 'g' ? "%02d" : "%d", c == 'V' ? w : c == 'g' ? y % 100 : y);
                break;
            }
            case 'H': sprintf(b, "%02d", t->tm_hour); break;
            case 'I': sprintf(b, "%02d", hour); break;
            case 'j': sprintf(b, "%03d", t->tm_yday + 1); break;
            case 'm': sprintf(b, "%02d", t->tm_mon + 1); break;
            case 'M': sprintf(b, "%02d", t->tm_min); break;
            case 'n': s = "\n"; break;
            case 'p': s = t->tm_hour < 12 ? "AM" : "PM"; break;
            case 'r': strftime(b, sizeof b, "%I:%M:%S %p", t); break;
            case 'R': strftime(b, sizeof b, "%H:%M", t); break;
            case 's': { struct tm u = *t; sprintf(b, "%ld", mktime(&u)); break; }
            case 'S': sprintf(b, "%02d", t->tm_sec); break;
            case 't': s = "\t"; break;
            case 'T': case 'X': strftime(b, sizeof b, "%H:%M:%S", t); break;
            case 'u': sprintf(b, "%d", t->tm_wday ? t->tm_wday : 7); break;
            case 'U': sprintf(b, "%02d", (t->tm_yday + 7 - t->tm_wday) / 7); break;
            case 'w': sprintf(b, "%d", t->tm_wday); break;
            case 'W': sprintf(b, "%02d", (t->tm_yday + 7 - (t->tm_wday + 6) % 7) / 7); break;
            case 'y': sprintf(b, "%02d", y % 100); break;
            case 'Y': sprintf(b, "%d", y); break;
            case 'z': { int z = zone() / 60, a = z < 0 ? -z : z; sprintf(b, "%c%02d%02d", z < 0 ? '-' : '+', a / 60, a % 60); break; }
            case 'Z': s = zone() ? "local" : "UTC"; break;
            case '%': s = "%"; break;
            case 0: format--; break;
            }
        }
        k = strlen(s);
        if (n + k >= size) { if (size) to[n] = 0; return 0; }
        memcpy(to + n, s, k);
        n += k;
    }
    if (size) to[n] = 0;
    return n;
}
char *asctime(const struct tm *t) { static char b[40]; strftime(b, sizeof b, "%a %b %e %H:%M:%S %Y\n", t); return b; }
char *ctime(const time_t *t) { return asctime(localtime(t)); }
int gettimeofday(struct timeval *to, void *none)
{
    /* the clock has only seconds; the time since the start gives the rest: when does its second begin? */
    static int second, begins;
    int t[2], us = __syscall(7);
    __syscall(8, t);
    if (t[0] != second) { if (t[0] != second + 1 || (unsigned)(us - begins) > 1900000) begins = us; else { begins += 1000000; if (us - begins < 0) begins = us; } second = t[0]; }
    us -= begins;
    to->tv_sec = t[0];
    to->tv_usec = (unsigned)us < 999999 ? us : 999999;
    return 0;
}
int clock_gettime(clockid_t which, struct timespec *to)
{
    if (which == CLOCK_REALTIME) { struct timeval v; gettimeofday(&v, NULL); to->tv_sec = v.tv_sec; to->tv_nsec = v.tv_usec * 1000; }
    else { unsigned ms = __syscall(6); to->tv_sec = ms / 1000; to->tv_nsec = ms % 1000 * 1000000 + (unsigned)__syscall(7) % 1000 * 1000; }
    return 0;
}
int timespec_get(struct timespec *to, int base) { return clock_gettime(CLOCK_REALTIME, to) ? 0 : base; }
int nanosleep(const struct timespec *t, struct timespec *rest) { __syscall(9, t->tv_sec * 1000 + (t->tv_nsec + 999999) / 1000000); if (rest) rest->tv_sec = rest->tv_nsec = 0; return 0; }
