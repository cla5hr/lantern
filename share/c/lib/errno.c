/* Errors: the numbers of the system and those of C. */
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include "sys.h"

int errno;
int __fail(int e)
{
    static const unsigned char list[13] = { EIO, ENOENT, EINVAL, EEXIST, ENOSPC, EISDIR, ENOTDIR, ENOTEMPTY, EROFS, EMFILE, EPIPE, EAGAIN, EACCES };
    errno = e < 0 && e > -13 ? list[-e] : EIO;
    return -1;
}
static const struct { int n; const char *text; } texts[] = {
    { 0, "Success" }, { EPERM, "Operation not permitted" }, { ENOENT, "No such file or directory" }, { EINTR, "Interrupted" }, { EIO, "Input/output error" },
    { EBADF, "Bad file descriptor" }, { ECHILD, "No child processes" }, { EAGAIN, "Try again" }, { ENOMEM, "Out of memory" }, { EACCES, "Permission denied" }, { EFAULT, "Bad address" },
    { EBUSY, "Device or resource busy" }, { EEXIST, "File exists" }, { ENOTDIR, "Not a directory" }, { EISDIR, "Is a directory" }, { EINVAL, "Invalid argument" },
    { EMFILE, "Too many open files" }, { EFBIG, "File too large" }, { ENOSPC, "No space left on device" }, { ESPIPE, "Illegal seek" }, { EROFS, "Read-only file system" },
    { EPIPE, "Broken pipe" }, { EDOM, "Numerical argument out of domain" }, { ERANGE, "Result out of range" }, { ENOSYS, "Function not implemented" },
    { ENOTEMPTY, "Directory not empty" }, { EILSEQ, "Illegal byte sequence" }, { EOVERFLOW, "Value too large" }, { ENOTSUP, "Not supported" }, { ENAMETOOLONG, "File name too long" },
};
char *strerror(int e)
{
    static char other[32];
    int i;
    for (i = 0; i < sizeof texts / sizeof *texts; i++) if (texts[i].n == e) return (char *)texts[i].text;
    snprintf(other, sizeof other, "Unknown error %d", e);
    return other;
}
void perror(const char *s)
{
    if (s && *s) fprintf(stderr, "%s: %s\n", s, strerror(errno)); else fprintf(stderr, "%s\n", strerror(errno));
}
