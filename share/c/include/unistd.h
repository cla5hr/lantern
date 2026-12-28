#ifndef _UNISTD_H
#define _UNISTD_H
#include <stddef.h>
#include <sys/types.h>
#define STDIN_FILENO 0
#define STDOUT_FILENO 1
#define STDERR_FILENO 2
#define R_OK 4
#define W_OK 2
#define X_OK 1
#define F_OK 0
#ifndef SEEK_SET
#define SEEK_SET 0
#define SEEK_CUR 1
#define SEEK_END 2
#endif
ssize_t read(int fd, void *to, size_t n);
ssize_t write(int fd, const void *from, size_t n);
int close(int fd);
off_t lseek(int fd, off_t to, int whence);
int unlink(const char *path);
int rmdir(const char *path);
int access(const char *path, int how);
int chdir(const char *path);
char *getcwd(char *to, size_t size);
int isatty(int fd);
int dup(int fd);
int dup2(int fd, int to);
int pipe(int to[2]);
int fsync(int fd);
int ftruncate(int fd, off_t size);
unsigned sleep(unsigned seconds);
int usleep(useconds_t us);
pid_t getpid(void);
_Noreturn void _exit(int code);
extern char **environ;
extern char *optarg;
extern int optind, opterr, optopt;
int getopt(int argc, char *const argv[], const char *options);
#endif
