/* A number with all its decimal digits, four in each place: place i counts 10000^(DEC_POINT - 1 - i). */
#include <stdint.h>
#define DEC_POINT 80
#define DEC_SIZE 372
struct dec { int lo, hi; uint32_t d[DEC_SIZE]; };   /* what lies outside of lo..hi is zero */
void __dec_set(struct dec *n, double v);            /* v >= 0, exact */
void __dec_shift(struct dec *n, int k);             /* times 2^k */
void __dec_round(struct dec *n, int places);        /* to so many digits behind the point, exactly half to the even one */
int __dec_top(const struct dec *n);                 /* the power of ten of the first digit; 0 for zero */
int __dec_digit(const struct dec *n, int power);    /* the digit for 10^power */
double __dec_double(struct dec *n, int bits, int least);     /* rounded to so many bits; least: exponent of the smallest number */
