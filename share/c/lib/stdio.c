/* Files with a buffer. */
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include "sys.h"
#include "file.h"

#define SPARE 8                                     /* before each buffer, for ungetc */
FILE __files[3] = { { .fd = 0, .flags = F_READ }, { .fd = 1, .flags = F_WRITE }, { .fd = 2, .flags = F_WRITE | F_BARE } };
static FILE *others;

static int send(int fd, const unsigned char *p, size_t n)
{
    while (n) {
        int k = __syscall(2, fd, p, n);
        if (k <= 0) { __fail(k ? k : -4); return -1; }
        p += k;
        n -= k;
    }
    return 0;
}
static int flush(FILE *f)
{
    int e = 0;
    if (f->flags & F_WRITING && !(f->flags & F_TEXT)) {
        size_t n = f->pos - f->buf;
        f->pos = f->buf;
        f->end = f->flags & (F_LINE | F_BARE) ? f->buf : f->buf + f->size;
        if (n && send(f->fd, f->buf, n)) { f->flags |= F_ERROR; e = EOF; }
    }
    return e;
}
static void all(void)
{
    FILE *f;
    for (f = __files; f < __files + 3; f++) flush(f);
    for (f = others; f; f = f->next) flush(f);
}
static void ready(FILE *f)                          /* before the first use */
{
    f->flags |= F_READY;
    __at_end = all;
    if (!f->buf) {
        f->size = BUFSIZ;
        f->buf = malloc(BUFSIZ + SPARE);
        if (!f->buf) { static unsigned char few[64]; f->buf = few; f->size = 64 - SPARE; } else f->flags |= F_OWN;
        f->buf += SPARE;
        if (f == stdout && __syscall(57, 1, -1) > 0) f->flags |= F_LINE;       /* a terminal */
    }
    f->pos = f->end = f->buf;
}
static int to_read(FILE *f)
{
    if (!(f->flags & F_READ)) { f->flags |= F_ERROR; errno = EBADF; return EOF; }
    if (!(f->flags & F_READY)) ready(f);
    if (f->flags & F_WRITING) { flush(f); f->flags &= ~F_WRITING; }
    if (!(f->flags & F_READING)) { f->flags |= F_READING; f->pos = f->end = f->buf; }
    return 0;
}
static int to_write(FILE *f)
{
    if (!(f->flags & F_WRITE)) { f->flags |= F_ERROR; errno = EBADF; return EOF; }
    if (!(f->flags & F_READY)) ready(f);
    if (f->flags & F_READING) {
        if (f->pos < f->end) __syscall(22, f->fd, (int)(f->pos - f->end), 1);
        f->flags &= ~(F_READING | F_EOF);
    }
    if (!(f->flags & F_WRITING)) { f->flags |= F_WRITING; f->pos = f->buf; f->end = f->flags & (F_LINE | F_BARE) ? f->buf : f->buf + f->size; }
    return 0;
}
int __fill(FILE *f)
{
    int n;
    if (f->flags & F_TEXT) { f->flags |= F_EOF; return EOF; }
    if (to_read(f)) return EOF;
    if (f->flags & F_EOF) return EOF;
    if (f->fd == 0) flush(stdout);
    n = __syscall(3, f->fd, f->buf, f->flags & F_BARE && f->fd ? 1 : f->size);
    f->pos = f->end = f->buf;
    if (n <= 0) { if (n < 0) { __fail(n); f->flags |= F_ERROR; } else f->flags |= F_EOF; return EOF; }
    f->end = f->buf + n;
    return *f->pos++;
}
int __room(int c, FILE *f)
{
    if (f->flags & F_TEXT) return (unsigned char)c;
    if (to_write(f)) return EOF;
    if (f->flags & F_BARE) { unsigned char b = c; if (send(f->fd, &b, 1)) { f->flags |= F_ERROR; return EOF; } return b; }
    if (f->pos >= f->buf + f->size && flush(f)) return EOF;
    *f->pos++ = c;
    if (f->flags & F_LINE && (unsigned char)c == '\n' && flush(f)) return EOF;
    return (unsigned char)c;
}
void __put(const char *s, size_t n, FILE *f)
{
    if (f->flags & F_TEXT) {
        size_t k = f->end - f->pos;
        if (k > n) k = n;
        memcpy(f->pos, s, k);
        f->pos += k;
        return;
    }
    if (to_write(f)) return;
    if (f->flags & F_BARE) { if (send(f->fd, (const unsigned char *)s, n)) f->flags |= F_ERROR; return; }
    if (n > f->buf + f->size - f->pos) {
        if (flush(f)) return;
        if (n >= f->size) { if (send(f->fd, (const unsigned char *)s, n)) f->flags |= F_ERROR; return; }
    }
    memcpy(f->pos, s, n);
    f->pos += n;
    if (f->flags & F_LINE && memchr(s, '\n', n)) flush(f);
}
int fgetc(FILE *f) { return GETC(f); }
int getc(FILE *f) { return GETC(f); }
int getchar(void) { return GETC(stdin); }
int fputc(int c, FILE *f) { return f->pos < f->end && f->flags & F_WRITING ? *f->pos++ = c : __room(c, f); }
int putc(int c, FILE *f) { return f->pos < f->end && f->flags & F_WRITING ? *f->pos++ = c : __room(c, f); }
int putchar(int c) { return fputc(c, stdout); }
int ungetc(int c, FILE *f)
{
    if (c == EOF || to_read(f) || f->pos <= f->buf - SPARE) return EOF;
    f->flags &= ~F_EOF;
    return *--f->pos = c;
}
size_t fread(void *restrict to, size_t size, size_t n, FILE *restrict f)
{
    size_t all = size * n, done = 0, k;
    char *p = to;
    if (!all) return 0;
    if (!(f->flags & F_TEXT) && to_read(f)) return 0;
    while (done < all) {
        k = f->end - f->pos;
        if (k) {
            if (k > all - done) k = all - done;
            memcpy(p + done, f->pos, k);
            f->pos += k;
            done += k;
        }
        else if (all - done >= f->size && !(f->flags & (F_TEXT | F_EOF)) && f->fd) {       /* straight to its place */
            int r = __syscall(3, f->fd, p + done, all - done);
            if (r <= 0) { if (r < 0) { __fail(r); f->flags |= F_ERROR; } else f->flags |= F_EOF; break; }
            done += r;
        }
        else if (__fill(f) == EOF) break; else f->pos--;
    }
    return done / size;
}
size_t fwrite(const void *restrict from, size_t size, size_t n, FILE *restrict f)
{
    int old = f->flags & F_ERROR;
    if (!size || !n) return 0;
    f->flags &= ~F_ERROR;
    __put(from, size * n, f);
    if (f->flags & F_ERROR) return 0;
    f->flags |= old;
    return n;
}
char *fgets(char *restrict to, int n, FILE *restrict f)
{
    char *p = to;
    if (n <= 0) return NULL;
    while (--n > 0) {
        int c = GETC(f);
        if (c == EOF) { if (p == to || f->flags & F_ERROR) return NULL; break; }
        *p++ = c;
        if (c == '\n') break;
    }
    *p = 0;
    return to;
}
int fputs(const char *restrict s, FILE *restrict f) { size_t n = strlen(s); return n && fwrite(s, 1, n, f) == 0 ? EOF : 0; }
int puts(const char *s) { return fputs(s, stdout) == EOF || putchar('\n') == EOF ? EOF : 0; }
ssize_t getdelim(char **restrict line, size_t *restrict size, int end, FILE *restrict f)
{
    size_t n = 0;
    int c;
    if (!*line) *size = 0;
    for (;;) {
        c = GETC(f);
        if (c == EOF) { if (n == 0) return -1; break; }
        if (n + 2 > *size) {
            size_t more = *size < 60 ? 120 : *size * 2;
            char *p = realloc(*line, more);
            if (!p) return -1;
            *line = p;
            *size = more;
        }
        (*line)[n++] = c;
        if (c == end) break;
    }
    (*line)[n] = 0;
    return n;
}
ssize_t getline(char **restrict line, size_t *restrict size, FILE *restrict f) { return getdelim(line, size, '\n', f); }

static int open_mode(const char *name, const char *mode, int *flags)
{
    int plus = strchr(mode, '+') != NULL, h, st[4];
    int there = __syscall(23, name, strlen(name), st);
    *flags = plus ? F_READ | F_WRITE : *mode == 'r' ? F_READ : F_WRITE;
    if (*mode == 'a') *flags |= F_APPEND;
    if (*mode != 'r' && *mode != 'w' && *mode != 'a') { errno = EINVAL; return -1; }
    if (*mode == 'r' && plus && there < 0) return __fail(there);
    if (strchr(mode, 'x') && there >= 0) return __fail(-3);
    h = __syscall(20, name, strlen(name), *mode == 'r' ? plus ? 3 : 1 : *mode == 'w' ? 2 : 4);
    return h < 0 ? __fail(h) : h;
}
static FILE *made(int fd, int flags)
{
    FILE *f = calloc(1, sizeof *f);
    if (!f) return NULL;
    f->fd = fd;
    f->flags = flags | F_GONE;
    f->next = others;
    others = f;
    __at_end = all;
    return f;
}
FILE *fopen(const char *restrict name, const char *restrict mode)
{
    int flags, h = open_mode(name, mode, &flags);
    return h < 0 ? NULL : made(h, flags);
}
FILE *fdopen(int fd, const char *mode) { return made(fd, strchr(mode, '+') ? F_READ | F_WRITE : *mode == 'r' ? F_READ : F_WRITE); }
static int shut(FILE *f)
{
    int e = flush(f), r = __syscall(21, f->fd);
    if (f->flags & F_OWN) free(f->buf - SPARE);
    f->buf = f->pos = f->end = NULL;
    return r < 0 ? __fail(r) : e;
}
int fclose(FILE *f)
{
    int e = shut(f);
    if (f->flags & F_GONE) {
        FILE **p = &others;
        while (*p != f) p = &(*p)->next;
        *p = f->next;
        free(f);
    }
    else f->flags = 0;
    return e;
}
FILE *freopen(const char *restrict name, const char *restrict mode, FILE *restrict f)
{
    int flags, h, old = f->fd;
    if (!name) { errno = EINVAL; return NULL; }
    shut(f);
    h = open_mode(name, mode, &flags);
    if (h < 0) { f->flags &= F_GONE; return NULL; }
    if (old <= 2 && h != old && __syscall(58, h, old) >= 0) { __syscall(21, h); h = old; }
    f->fd = h;
    f->flags = flags | (f->flags & F_GONE);
    return f;
}
int fflush(FILE *f)
{
    if (!f) { all(); return 0; }
    if (f->flags & F_READING && f->fd && !(f->flags & F_TEXT)) { if (f->pos < f->end) __syscall(22, f->fd, (int)(f->pos - f->end), 1); f->pos = f->end = f->buf; return 0; }
    return flush(f);
}
int fileno(FILE *f) { return f->fd; }
int setvbuf(FILE *restrict f, char *restrict buf, int mode, size_t size)
{
    flush(f);
    if (buf && size > SPARE + 8 && !(f->flags & F_READING)) {
        if (f->flags & F_OWN) free(f->buf - SPARE);
        f->buf = (unsigned char *)buf + SPARE;
        f->size = size - SPARE;
        f->flags &= ~(F_OWN | F_WRITING);
        f->pos = f->end = f->buf;
    }
    else if (!(f->flags & F_READY)) ready(f);
    f->flags = (f->flags & ~(F_LINE | F_BARE | F_WRITING)) | (mode == _IOLBF ? F_LINE : mode == _IONBF ? F_BARE : 0) | F_READY;
    __at_end = all;
    return 0;
}
void setbuf(FILE *restrict f, char *restrict buf) { setvbuf(f, buf, buf ? _IOFBF : _IONBF, BUFSIZ); }
void setlinebuf(FILE *f) { setvbuf(f, NULL, _IOLBF, 0); }

int fseek(FILE *f, long to, int whence)
{
    int r;
    if (f->flags & F_WRITING) { if (flush(f)) return -1; f->flags &= ~F_WRITING; }
    if (f->flags & F_READING) {
        size_t have = f->end - f->buf;
        if (whence == SEEK_CUR) to -= f->end - f->pos;
        if (whence != SEEK_END && f->end > f->buf) {         /* perhaps it is in the buffer: programs jump about in small steps */
            long at = __syscall(22, f->fd, 0, 1), target = whence == SEEK_CUR ? at + to : to;
            if (target <= at && target >= at - (long)have) { f->pos = f->end - (at - target); f->flags &= ~F_EOF; return 0; }
        }
    }
    r = __syscall(22, f->fd, to, whence);
    if (r < 0) { errno = r == -2 ? (whence > 2 || to < 0 && whence == 0 ? EINVAL : ESPIPE) : EIO; return -1; }
    f->flags &= ~(F_EOF | F_READING);
    f->pos = f->end = f->buf;
    return 0;
}
long ftell(FILE *f)
{
    int r = __syscall(22, f->fd, 0, f->flags & F_APPEND && f->flags & F_WRITING ? 2 : 1);
    if (r < 0) { errno = ESPIPE; return -1; }
    return f->flags & F_WRITING ? r + (f->pos - f->buf) : f->flags & F_READING ? r - (f->end - f->pos) : r;
}
int fseeko(FILE *f, off_t to, int whence) { return fseek(f, to, whence); }
off_t ftello(FILE *f) { return ftell(f); }
void rewind(FILE *f) { fseek(f, 0, SEEK_SET); f->flags &= ~F_ERROR; }
int fgetpos(FILE *restrict f, fpos_t *restrict to) { *to = ftell(f); return *to < 0 ? -1 : 0; }
int fsetpos(FILE *f, const fpos_t *to) { return fseek(f, *to, SEEK_SET); }
int feof(FILE *f) { return (f->flags & F_EOF) != 0; }
int ferror(FILE *f) { return (f->flags & F_ERROR) != 0; }
void clearerr(FILE *f) { f->flags &= ~(F_EOF | F_ERROR); }

int remove(const char *name) { int r = __syscall(25, name, strlen(name)); return r < 0 ? __fail(r) : 0; }
int rename(const char *from, const char *to) { int r = __syscall(26, from, strlen(from), to, strlen(to)); return r < 0 ? __fail(r) : 0; }
char *tmpnam(char *to)
{
    static char own[L_tmpnam];
    static int n;
    if (!to) to = own;
    snprintf(to, L_tmpnam, "/tmp/c%d_%d_%d", __syscall(35), __syscall(6), n++);
    return to;
}
FILE *tmpfile(void) { char name[L_tmpnam]; return fopen(tmpnam(name), "w+"); }
