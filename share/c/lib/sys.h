/* For the files of the library: what they share. */
#ifndef _SYS_H
#define _SYS_H
#include <stddef.h>
#include <string.h>
int __fail(int e);                                  /* sets errno for an error of the system; -1 */
extern void (*__at_end)(void);
#endif
