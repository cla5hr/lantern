/* Windows, events and sound: thin covers over the calls of the system (spec/os.md). */
#include <lantern.h>
#include <string.h>
#include "sys.h"

static int checked(int r) { return r < 0 ? __fail(r) : r; }
int win_open(int width, int height, const char *title, int flags) { return checked(__syscall(40, width, height, title, strlen(title), flags)); }
void win_close(int win) { __syscall(41, win); }
void win_title(int win, const char *title) { __syscall(44, win, title, strlen(title)); }
void win_size(int win, int width, int height) { __syscall(47, win, width, height); }
void screen_size(int *width, int *height)
{
    int size[2];
    __syscall(48, size);
    *width = size[0];
    *height = size[1];
}
void win_picture(int win, struct picture *p) { __syscall(42, win, p); }
void win_show_part(int win, int x, int y, int width, int height) { __syscall(43, win, x, y, width, height); }
void win_show(int win) { __syscall(43, win, 0, 0, 16384, 16384); }
int win_event(struct event *e, int wait) { return __syscall(45, e, wait); }
void win_timer(int win, int ms) { __syscall(49, win, ms); }
void win_pointer(int win, int shape) { __syscall(46, win, shape); }

void sound(int voice, int wave, int volume, double hz) { __syscall(70, voice, wave, volume, (int)(hz * 16)); }
int pcm_open(int rate, int kind) { return checked(__syscall(90, rate, kind)); }
int pcm_write(int stream, const void *samples, int bytes) { return checked(__syscall(91, stream, samples, bytes)); }
void pcm_level(int stream, int volume, int place) { __syscall(92, stream, volume, place); }
int pcm_left(int stream) { return checked(__syscall(93, stream)); }
void pcm_stop(int stream) { __syscall(94, stream, 0); }
void pcm_close(int stream) { __syscall(94, stream, 1); }

unsigned time_ms(void) { return __syscall(6); }
unsigned time_us(void) { return __syscall(7); }
void nap(int ms) { __syscall(9, ms); }
void notify(const char *text) { __syscall(65, text, strlen(text)); }
int host_screen(int whole) { return __syscall(19, whole); }
const char *program_path(void)
{
    static struct { int pid, state, memory, cpu; char name[48]; } list[64];
    int n = __syscall(34, list, 64), me = __syscall(35), i;
    for (i = 0; i < n && i < 64; i++) if (list[i].pid == me) return list[i].name;
    return "";
}
