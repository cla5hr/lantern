#ifndef _TIME_H
#define _TIME_H
#include <stddef.h>
#include <sys/types.h>
typedef long clock_t;
typedef int clockid_t;
#define CLOCKS_PER_SEC 1000000L
#define CLOCK_REALTIME 0
#define CLOCK_MONOTONIC 1
#define TIME_UTC 1
struct tm { int tm_sec, tm_min, tm_hour, tm_mday, tm_mon, tm_year, tm_wday, tm_yday, tm_isdst; };
struct timespec { time_t tv_sec; long tv_nsec; };
time_t time(time_t *to);
clock_t clock(void);
double difftime(time_t a, time_t b);
time_t mktime(struct tm *t);
time_t timegm(struct tm *t);
struct tm *gmtime(const time_t *t);
struct tm *localtime(const time_t *t);
struct tm *gmtime_r(const time_t *t, struct tm *to);
struct tm *localtime_r(const time_t *t, struct tm *to);
char *asctime(const struct tm *t);
char *ctime(const time_t *t);
size_t strftime(char *to, size_t size, const char *format, const struct tm *t);
int nanosleep(const struct timespec *t, struct timespec *rest);
int clock_gettime(clockid_t which, struct timespec *to);
int timespec_get(struct timespec *to, int base);
#endif
