/* What a program can do on a Lantern beyond the C standard: windows with pixels, keys and mouse, sound.
   The library brings the parts that are used; nothing has to be named when building. See examples/ beside this folder. */
#ifndef _LANTERN_H
#define _LANTERN_H
#include <stdint.h>

/* ---- windows. A window is a number from 0; a negative number is an error (errno tells which). */
enum { WIN_RESIZABLE = 1, WIN_BARE = 2, WIN_CENTRED = 4, WIN_ON_TOP = 8, WIN_WHOLE_SCREEN = 16, WIN_TAKES_FILES = 128 };
int  win_open(int width, int height, const char *title, int flags);
void win_close(int win);
void win_title(int win, const char *title);
void win_size(int win, int width, int height);          /* EV_RESIZE comes, and new pixels */
void screen_size(int *width, int *height);              /* what the desktop leaves for windows */

/* The pixels of a window, row by row, made with RGB(red, green, blue), 0 to 255 each. They stay where they are
   until the size changes (EV_RESIZE): then ask again. Nothing is seen before win_show. */
#define RGB(r, g, b) (0xFF000000u | (uint32_t)(b) << 16 | (uint32_t)(g) << 8 | (uint32_t)(r))
struct picture { uint32_t *px; int width, height, stride; };
void win_picture(int win, struct picture *p);
void win_show(int win);                                 /* all of it */
void win_show_part(int win, int x, int y, int width, int height);

enum { EV_KEY_DOWN = 1, EV_KEY_UP, EV_MOUSE_MOVE, EV_MOUSE_DOWN, EV_MOUSE_UP, EV_WHEEL, EV_CLOSE, EV_RESIZE,
       EV_FOCUS, EV_BLUR, EV_TIMER, EV_PAINT = 13, EV_MOUSE_LEAVE };
struct event {
    int kind, win;
    int x, y;                                           /* the mouse; the new size with EV_RESIZE */
    int key;                                            /* which key: 'a', '1', KEY_LEFT ... */
    int ch;                                             /* the character it writes, or 0 */
    int mods;                                           /* MOD_... */
    int button;                                         /* 0 left, 1 middle, 2 right; with EV_WHEEL how far */
};
enum { MOD_SHIFT = 1, MOD_CTRL = 2, MOD_ALT = 4, MOD_META = 8, MOD_REPEAT = 16 };
enum { KEY_BACKSPACE = 8, KEY_TAB = 9, KEY_ENTER = 13, KEY_ESCAPE = 27, KEY_DELETE = 127, KEY_LEFT = 256, KEY_RIGHT, KEY_UP,
       KEY_DOWN, KEY_HOME, KEY_END, KEY_PAGE_UP, KEY_PAGE_DOWN, KEY_INSERT, KEY_SHIFT, KEY_CTRL, KEY_ALT, KEY_META, KEY_PRINT,
       KEY_MENU, KEY_F1 = 271, KEY_F2, KEY_F3, KEY_F4, KEY_F5, KEY_F6, KEY_F7, KEY_F8, KEY_F9, KEY_F10, KEY_F11, KEY_F12 };
int  win_event(struct event *e, int wait);              /* waits so many milliseconds, -1 = until something happens; 0 = nothing came */
void win_timer(int win, int ms);                        /* EV_TIMER every so many milliseconds; 0 = no more */
enum { POINTER_ARROW, POINTER_TEXT, POINTER_HAND, POINTER_MOVE, POINTER_WAIT = 5, POINTER_NONE = 8 };
void win_pointer(int win, int shape);

/* ---- sound. Four simple voices: they go on until the volume is 0. */
enum { WAVE_SQUARE, WAVE_TRIANGLE, WAVE_SAW, WAVE_NOISE, WAVE_SINE };
void sound(int voice, int wave, int volume, double hz); /* voice 0 to 3, volume 0 to 255 */

/* And streams of samples, up to 16 on the whole machine. What is written is played after what waits already. */
enum { PCM_BYTES, PCM_MONO, PCM_STEREO };               /* bytes with 128 as silence; 16 bits; 16 bits left and right */
int  pcm_open(int rate, int kind);                      /* rate 1000 to 96000 samples each second */
int  pcm_write(int stream, const void *samples, int bytes);     /* how many bytes were taken: all, or 0 when 30 seconds wait */
void pcm_level(int stream, int volume, int place);      /* 0 to 255 each; place 0 left, 128 middle */
int  pcm_left(int stream);                              /* how many samples still wait */
void pcm_stop(int stream);                              /* forgets what waits */
void pcm_close(int stream);

/* ---- and */
unsigned time_ms(void);                                 /* since the machine was switched on */
unsigned time_us(void);
void nap(int ms);
void notify(const char *text);                          /* a message in the corner: a title, a new line, more */
const char *program_path(void);                         /* where the file lies that runs now */
enum { SCREEN_IS_WHOLE = 1, SCREEN_CAN_BE_WHOLE = 4 };
int  host_screen(int whole);                            /* asks the browser around us for the whole screen (1) or not (0); 4: something is not saved, ask before the page is closed; 5: all is saved; -1 only asks. SCREEN_... */
#endif
