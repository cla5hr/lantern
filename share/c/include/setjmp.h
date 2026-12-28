#ifndef _SETJMP_H
#define _SETJMP_H
typedef struct { int r[16]; double f[8]; } jmp_buf[1];
int setjmp(jmp_buf to);
_Noreturn void longjmp(jmp_buf to, int value);
typedef jmp_buf sigjmp_buf;
#define setjmp(to) setjmp(to)
#define _setjmp(to) setjmp(to)
#define _longjmp(to, value) longjmp(to, value)
#define sigsetjmp(to, mask) setjmp(to)
#define siglongjmp(to, value) longjmp(to, value)
#endif
