#ifndef SHARED_H
#define SHARED_H
struct pair { int a, b; };
struct pair make(int, int);
int other_hidden(void); int bump(void); double average(int n, ...); extern int (*handler)(int);
static inline int half(int n) { return n / 2; }
#endif
