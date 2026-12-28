/* What the files of stdio share. */
#ifndef _FILE_H
#define _FILE_H
#include <stdio.h>
enum { F_READ = 1, F_WRITE = 2, F_READING = 4, F_WRITING = 8, F_EOF = 16, F_ERROR = 32, F_LINE = 64, F_BARE = 128,       /* BARE: without a buffer */
    F_TEXT = 256,                                   /* no file: characters in memory; what doesn't fit is gone */
    F_OWN = 512,                                    /* the buffer is ours to free */
    F_GONE = 1024,                                  /* the FILE itself came from malloc */
    F_READY = 2048, F_APPEND = 4096 };
int __fill(FILE *f);                                /* reads more; the next character or EOF */
int __room(int c, FILE *f);                         /* c into a buffer that is full or not yet there */
void __put(const char *s, size_t n, FILE *f);
#define GETC(f) ((f)->pos < (f)->end && (f)->flags & F_READING ? *(f)->pos++ : __fill(f))
#endif
