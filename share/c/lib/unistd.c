/* Files by number, folders, processes: what the system calls give directly. */
#include <unistd.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <dirent.h>
#include <errno.h>
#include <stdarg.h>
#include <stdlib.h>
#include <string.h>
#include "sys.h"

static int done(int r) { return r < 0 ? __fail(r) : r; }
ssize_t read(int fd, void *to, size_t n) { return done(__syscall(3, fd, to, n)); }
ssize_t write(int fd, const void *from, size_t n) { return done(__syscall(2, fd, from, n)); }
int close(int fd) { return done(__syscall(21, fd)); }
off_t lseek(int fd, off_t to, int whence) { int r = __syscall(22, fd, to, whence); if (r < 0) { errno = whence > 2 || whence == 0 && to < 0 ? EINVAL : ESPIPE; return -1; } return r; }
int open(const char *path, int flags, ...)
{
    int st[4], n = strlen(path), there = __syscall(23, path, n, st), h;
    if (there < 0 && !(flags & O_CREAT)) return __fail(there);
    if (there >= 0 && (flags & (O_CREAT | O_EXCL)) == (O_CREAT | O_EXCL)) return __fail(-3);
    if (there < 0 && (flags & O_ACCMODE) == O_RDONLY) { h = __syscall(20, path, n, 3); if (h < 0) return __fail(h); __syscall(21, h); }
    return done(__syscall(20, path, n, (flags & O_ACCMODE) == O_RDONLY ? 1 : flags & O_APPEND ? 4 : flags & O_TRUNC ? 2 : 3));
}
int creat(const char *path, mode_t mode) { return open(path, O_WRONLY | O_CREAT | O_TRUNC, mode); }
int unlink(const char *path) { return done(__syscall(25, path, strlen(path))); }
int rmdir(const char *path) { return done(__syscall(25, path, strlen(path))); }
int mkdir(const char *path, mode_t mode) { return done(__syscall(24, path, strlen(path))); }
int chmod(const char *path, mode_t mode) { return access(path, F_OK); }
mode_t umask(mode_t mode) { static mode_t now = 022; mode_t old = now; now = mode; return old; }
int access(const char *path, int how)
{
    int st[4], r = __syscall(23, path, strlen(path), st);
    if (r < 0) return __fail(r);
    if (how & W_OK && st[3]) { errno = EROFS; return -1; }
    return 0;
}
int stat(const char *path, struct stat *to)
{
    int st[4], r = __syscall(23, path, strlen(path), st);
    if (r < 0) return __fail(r);
    memset(to, 0, sizeof *to);
    to->st_mode = (st[0] == 2 ? S_IFDIR | 0111 : S_IFREG) | (st[3] ? 0444 : 0644);
    to->st_nlink = 1;
    to->st_size = st[1];
    to->st_blksize = 4096;
    to->st_blocks = (st[1] + 511) / 512;
    to->st_atime = to->st_mtime = to->st_ctime = st[2];
    return 0;
}
int lstat(const char *path, struct stat *to) { return stat(path, to); }
int fstat(int fd, struct stat *to)
{
    int at = __syscall(22, fd, 0, 1);
    memset(to, 0, sizeof *to);
    to->st_nlink = 1;
    to->st_blksize = 4096;
    if (at < 0) { if (fd < 0 || fd > 31) { errno = EBADF; return -1; } to->st_mode = isatty(fd) ? S_IFCHR | 0666 : S_IFIFO | 0666; return 0; }
    to->st_mode = S_IFREG | 0644;
    to->st_size = __syscall(22, fd, 0, 2);
    to->st_blocks = (to->st_size + 511) / 512;
    __syscall(22, fd, at, 0);
    return 0;
}
int chdir(const char *path) { return done(__syscall(37, path, strlen(path))); }
char *getcwd(char *to, size_t size)
{
    char b[1024];
    int n = __syscall(38, b, sizeof b - 1);
    if (!to) { size = n + 1; to = malloc(size); if (!to) return NULL; }
    if (n >= size) { errno = ERANGE; return NULL; }
    memcpy(to, b, n);
    to[n] = 0;
    return to;
}
int isatty(int fd) { if (__syscall(57, fd, -1) > 0) return 1; errno = ENOTTY; return 0; }
int dup2(int fd, int to) { int r = __syscall(58, fd, to); return r < 0 ? __fail(r) : to; }
int dup(int fd) { int i; for (i = 3; i < 32; i++) if (__syscall(36, i) == -2 && __syscall(22, i, 0, 1) == -2) return dup2(fd, i); errno = EMFILE; return -1; }
int pipe(int to[2]) { return done(__syscall(33, to)); }
int fsync(int fd) { __syscall(28); return 0; }
int ftruncate(int fd, off_t size) { errno = ENOSYS; return -1; }
unsigned sleep(unsigned seconds) { __syscall(9, seconds * 1000); return 0; }
int usleep(useconds_t us) { __syscall(9, (us + 999) / 1000); return 0; }
pid_t getpid(void) { return __syscall(35); }
char *realpath(const char *path, char *to)
{
    char b[2048], *parts[256], *p, *q;
    int n = 0, i;
    if (*path == '/') b[0] = 0; else if (!getcwd(b, 1024)) return NULL;
    if (strlen(path) > 1000) { errno = ENAMETOOLONG; return NULL; }
    strcat(b, "/");
    strcat(b, path);
    for (p = strtok_r(b, "/", &q); p; p = strtok_r(NULL, "/", &q)) { if (!strcmp(p, ".")) continue; if (!strcmp(p, "..")) { if (n) n--; } else if (n < 256) parts[n++] = p; }
    if (!to && !(to = malloc(1024))) return NULL;
    p = to;
    for (i = 0; i < n; i++) { *p++ = '/'; p = stpcpy(p, parts[i]); }
    if (!n) *p++ = '/';
    *p = 0;
    return access(to, F_OK) ? NULL : to;
}
char *mktemp(char *name)
{
    static unsigned n;
    char *x = name + strlen(name) - 6;
    unsigned v = __syscall(7) + getpid() * 7919 + n++ * 104729;
    int i;
    if (x < name || strcmp(x, "XXXXXX")) { errno = EINVAL; return name; }
    for (i = 0; i < 6; i++, v /= 36) x[i] = "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36];
    return name;
}
int mkstemp(char *name) { return open(mktemp(name), O_RDWR | O_CREAT | O_EXCL, 0600); }
int system(const char *command) { if (!command) return 0; errno = ENOSYS; return -1; }

struct __dir { int size, at; struct dirent e; char list[]; };
DIR *opendir(const char *path)
{
    int n = __syscall(27, path, strlen(path), 0, 0), k;
    DIR *d;
    if (n < 0) { __fail(n); return NULL; }
    for (;;) {
        d = malloc(sizeof *d + n);
        if (!d) return NULL;
        k = __syscall(27, path, strlen(path), d->list, n);
        if (k <= n) break;
        free(d);
        n = k;
    }
    d->size = k < 0 ? 0 : k;
    d->at = 0;
    return d;
}
struct dirent *readdir(DIR *d)
{
    if (d->at >= d->size) return NULL;
    d->e.d_ino = d->at + 1;
    d->e.d_type = d->list[d->at] == 2 ? DT_DIR : DT_REG;
    strlcpy(d->e.d_name, d->list + d->at + 1, sizeof d->e.d_name);
    d->at += strlen(d->list + d->at + 1) + 2;
    return &d->e;
}
void rewinddir(DIR *d) { d->at = 0; }
int closedir(DIR *d) { free(d); return 0; }
