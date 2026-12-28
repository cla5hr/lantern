#ifndef _STDIO_H
#define _STDIO_H
#include <stddef.h>
#include <stdarg.h>
#include <sys/types.h>
typedef struct __file {
    unsigned char *pos, *end;                       /* reading: what is left; writing: the room that is left */
    unsigned char *buf;
    size_t size;
    int fd, flags;
    struct __file *next;
} FILE;
typedef long fpos_t;
extern FILE __files[3];
#define stdin (&__files[0])
#define stdout (&__files[1])
#define stderr (&__files[2])
#define EOF (-1)
#define BUFSIZ 4096
#define FILENAME_MAX 4096
#define FOPEN_MAX 30
#define L_tmpnam 32
#define TMP_MAX 10000
#define SEEK_SET 0
#define SEEK_CUR 1
#define SEEK_END 2
#define _IOFBF 0
#define _IOLBF 1
#define _IONBF 2
#define P_tmpdir "/tmp"

FILE *fopen(const char *restrict name, const char *restrict mode);
FILE *freopen(const char *restrict name, const char *restrict mode, FILE *restrict f);
FILE *fdopen(int fd, const char *mode);
FILE *tmpfile(void);
char *tmpnam(char *to);
int fclose(FILE *f);
int fflush(FILE *f);
int fileno(FILE *f);
int setvbuf(FILE *restrict f, char *restrict buf, int mode, size_t size);
void setbuf(FILE *restrict f, char *restrict buf);
void setlinebuf(FILE *f);
int remove(const char *name);
int rename(const char *from, const char *to);

size_t fread(void *restrict to, size_t size, size_t n, FILE *restrict f);
size_t fwrite(const void *restrict from, size_t size, size_t n, FILE *restrict f);
int fgetc(FILE *f);
int getc(FILE *f);
int getchar(void);
int ungetc(int c, FILE *f);
char *fgets(char *restrict to, int n, FILE *restrict f);
int fputc(int c, FILE *f);
int putc(int c, FILE *f);
int putchar(int c);
int fputs(const char *restrict s, FILE *restrict f);
int puts(const char *s);
ssize_t getline(char **restrict line, size_t *restrict size, FILE *restrict f);
ssize_t getdelim(char **restrict line, size_t *restrict size, int end, FILE *restrict f);

int fseek(FILE *f, long to, int whence);
long ftell(FILE *f);
int fseeko(FILE *f, off_t to, int whence);
off_t ftello(FILE *f);
void rewind(FILE *f);
int fgetpos(FILE *restrict f, fpos_t *restrict to);
int fsetpos(FILE *f, const fpos_t *to);
int feof(FILE *f);
int ferror(FILE *f);
void clearerr(FILE *f);
void perror(const char *s);

int printf(const char *restrict format, ...);
int fprintf(FILE *restrict f, const char *restrict format, ...);
int dprintf(int fd, const char *restrict format, ...);
int sprintf(char *restrict to, const char *restrict format, ...);
int snprintf(char *restrict to, size_t size, const char *restrict format, ...);
int asprintf(char **to, const char *format, ...);
int vprintf(const char *restrict format, va_list list);
int vfprintf(FILE *restrict f, const char *restrict format, va_list list);
int vdprintf(int fd, const char *restrict format, va_list list);
int vsprintf(char *restrict to, const char *restrict format, va_list list);
int vsnprintf(char *restrict to, size_t size, const char *restrict format, va_list list);
int vasprintf(char **to, const char *format, va_list list);
int scanf(const char *restrict format, ...);
int fscanf(FILE *restrict f, const char *restrict format, ...);
int sscanf(const char *restrict s, const char *restrict format, ...);
int vscanf(const char *restrict format, va_list list);
int vfscanf(FILE *restrict f, const char *restrict format, va_list list);
int vsscanf(const char *restrict s, const char *restrict format, va_list list);
#endif
