/* Doom on Lantern: the window, keys, mouse and time, and how it finds its data. Doom itself is not here, see README.md.
   The game is told to draw 320 x 200 points with 256 colours (-DCMAP256); this file makes the picture as large as the
   window allows, every point a rectangle of whole pixels. */
#include <lantern.h>
enum { OUR_ENTER = KEY_ENTER, OUR_TAB = KEY_TAB, OUR_ESCAPE = KEY_ESCAPE, OUR_BACKSPACE = KEY_BACKSPACE, OUR_HOME = KEY_HOME, OUR_END = KEY_END, OUR_F1 = KEY_F1, OUR_F12 = KEY_F12 };
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <dirent.h>
#include <unistd.h>
#include <sys/stat.h>
#include "doomgeneric.h"
#include "doomkeys.h"
#include "doomstat.h"
#include "d_event.h"
#include "i_system.h"
#include "i_video.h"
#include "m_controls.h"
#include "sound.h"

static int win = -1, whole;                             /* whole: it covers the screen */
static char title[80] = "Doom";
static struct picture pic;
static uint32_t shade[256];                             /* the 256 colours, as pixels */
static unsigned lost;                                   /* milliseconds that passed while the game stood still */
static int asleep, awake_since, moved, buttons;

/* ---- the picture */

static void open_window(void)
{
    int w, h, k;
    screen_size(&w, &h);
    k = (w - 40) / 320 < (h - 60) / 200 ? (w - 40) / 320 : (h - 60) / 200;
    k = k < 1 ? 1 : k > 3 ? 3 : k;
    win = win_open(320 * k, 200 * k, title, whole ? WIN_WHOLE_SCREEN : WIN_RESIZABLE | WIN_CENTRED);
    if (win < 0) {
        fprintf(stderr, "Doom can't open a window\n");
        exit(1);
    }
    win_picture(win, &pic);
}

static void row_of(uint32_t *to, const uint8_t *from, int wide)
{
    int x, i;
    switch (wide) {
    case 1: for (x = 0; x < 320; x++) to[x] = shade[from[x]]; break;
    case 2: for (x = 0; x < 320; x++, to += 2) to[0] = to[1] = shade[from[x]]; break;
    case 3: for (x = 0; x < 320; x++, to += 3) to[0] = to[1] = to[2] = shade[from[x]]; break;
    default: for (x = 0; x < 320; x++, to += wide) { uint32_t c = shade[from[x]]; for (i = 0; i < wide; i++) to[i] = c; }
    }
}

static void draw(void)
{
    static int last_w, last_h, last_wide, last_high;
    int wide = pic.width / 320, high = pic.height / 200, left, top, x, y, i;
    if (wide > high) wide = high;
    if (high > (wide * 5 + 2) / 4) high = (wide * 5 + 2) / 4;       /* the points of old screens were a fifth higher than wide */
    if (wide < 1) return;                                           /* the window is too small for any picture */
    left = (pic.width - 320 * wide) / 2;
    top = (pic.height - 200 * high) / 2;
    if (pic.width != last_w || pic.height != last_h || wide != last_wide || high != last_high) {
        for (y = 0; y < pic.height; y++) for (x = 0; x < pic.width; x++) pic.px[y * pic.stride + x] = RGB(0, 0, 0);
        last_w = pic.width; last_h = pic.height; last_wide = wide; last_high = high;
    }
    for (y = 0; y < 200; y++) {
        uint32_t *to = pic.px + (top + y * high) * pic.stride + left;
        row_of(to, (uint8_t *)DG_ScreenBuffer + y * 320, wide);
        for (i = 1; i < high; i++) memcpy(to + i * pic.stride, to, 320 * wide * sizeof *to);
    }
    win_show(win);
}

static int playing(void) { return gamestate == GS_LEVEL && !menuactive && !paused && !demoplayback; }

/* While a game is on, the browser asks before it closes the page: Ctrl shoots and W walks, and Ctrl+W closes a tab. */
static void tell_browser(void)
{
    static int told;
    int on = usergame && !demoplayback && gamestate == GS_LEVEL;
    if (on != told) host_screen((told = on) ? 4 : 5);
}

void DG_DrawFrame(void)
{
    static uint8_t before[320 * 200];
    static int pointer = -1;
    int i, now = playing() ? POINTER_NONE : POINTER_ARROW;
    tell_browser();
    if (palette_changed || memcmp(before, DG_ScreenBuffer, sizeof before)) {      /* Doom gives many pictures twice */
        if (palette_changed) for (i = 0; i < 256; i++) shade[i] = RGB(colors[i].r, colors[i].g, colors[i].b);
        palette_changed = false;
        memcpy(before, DG_ScreenBuffer, sizeof before);
        draw();
    }
    if (now != pointer) win_pointer(win, pointer = now);
}

void DG_SetWindowTitle(const char *name)
{
    snprintf(title, sizeof title, "%s", name);
    win_title(win, title);
}

static void whole_screen(void)
{
    win_close(win);
    whole = !whole;
    if (host_screen(-1) & SCREEN_CAN_BE_WHOLE) host_screen(whole);
    open_window();
    draw();
}

/* ---- keys and mouse. Doom takes one key after the other out of a queue. */

static struct { unsigned char key, down; } queue[128];
static unsigned put, got;
static unsigned char held[256];                         /* which of Doom's keys are down */

static void press(int key, int down)
{
    if (!key || put - got == 128) return;
    held[key] = down;
    queue[put % 128].key = key;
    queue[put++ % 128].down = down;
}
static void walk(int key, int down);
static void let_go(void)
{
    int i;
    for (i = 1; i < 256; i++) if (held[i]) press(i, 0);
    for (i = 0; i < 4; i++) walk("wsad"[i], 0);
}

static int doom_key(int k)
{
    static const unsigned char f[] = { KEY_F1, KEY_F2, KEY_F3, KEY_F4, KEY_F5, KEY_F6, KEY_F7, KEY_F8, KEY_F9, KEY_F10, KEY_F11, KEY_F12 };
    if (k >= OUR_F1 && k <= OUR_F12) return f[k - OUR_F1];
    switch (k) {
    case KEY_LEFT: return KEY_LEFTARROW;
    case KEY_RIGHT: return KEY_RIGHTARROW;
    case KEY_UP: return KEY_UPARROW;
    case KEY_DOWN: return KEY_DOWNARROW;
    case KEY_CTRL: return KEY_RCTRL;
    case KEY_SHIFT: return KEY_RSHIFT;
    case KEY_ALT: return KEY_LALT;
    case OUR_BACKSPACE: return KEY_BACKSPACE;
    case OUR_HOME: return KEY_HOME;                     /* where both have a name, it means Doom's after doomkeys.h */
    case OUR_END: return KEY_END;
    case KEY_PAGE_UP: return KEY_PGUP;
    case KEY_PAGE_DOWN: return KEY_PGDN;
    case KEY_INSERT: return KEY_INS;
    case KEY_DELETE: return KEY_DEL;
    }
    return k < 128 ? k : 0;
}
/* While you play, W A S D walk as well. For Doom that is a joystick: as keys they would get between the letters of the
   cheats. */
static int up, back, left, right;
static void walk(int key, int down)
{
    int *which = key == 'w' ? &up : key == 's' ? &back : key == 'a' ? &left : key == 'd' ? &right : NULL;
    event_t e;
    if (!which || *which == down || (down && !playing())) return;
    *which = down;
    memset(&e, 0, sizeof e);
    e.type = ev_joystick;
    e.data3 = back - up;
    e.data4 = right - left;
    D_PostEvent(&e);
}

static void take(struct event *e)
{
    int k;
    if (e->win != win) return;                          /* of a window that is closed */
    switch (e->kind) {
    case EV_KEY_DOWN:
        if (e->key == OUR_ENTER && (e->mods & MOD_ALT)) { if (!(e->mods & MOD_REPEAT)) { let_go(); whole_screen(); } return; }
        k = doom_key(e->key);
        if ((e->mods & MOD_REPEAT) && (!menuactive || k == KEY_RSHIFT)) return;
        press(k, 1);
        walk(e->key, 1);
        break;
    case EV_KEY_UP:
        k = doom_key(e->key);
        if (held[k]) press(k, 0);
        walk(e->key, 0);
        break;
    case EV_MOUSE_DOWN:
        if (time_ms() - awake_since < 200) break;       /* that click only woke the window */
        if (e->button == 2) press(' ', 1); else buttons = 1;
        break;
    case EV_MOUSE_UP:
        if (e->button != 2) buttons = 0; else if (held[' ']) press(' ', 0);
        break;
    case EV_MOUSE_MOVE: {
        static int x;
        if (playing()) moved += (e->x - x) * 1000 / pic.width;
        x = e->x;
        break; }
    case EV_RESIZE:
        win_picture(win, &pic);
        draw();
        break;
    case EV_PAINT: draw(); break;
    case EV_FOCUS: asleep = 0; awake_since = time_ms(); break;
    case EV_BLUR: asleep = 1; break;
    case EV_CLOSE: I_Quit(); exit(0);
    }
}

/* Another window has the keyboard: everything waits, and for Doom no time passes. */
static void wait_for_focus(void)
{
    struct event e;
    unsigned since = time_ms();
    let_go();
    buttons = 0;
    sound_stop();
    while (asleep) if (win_event(&e, -1)) take(&e);
    lost += time_ms() - since;
}

int DG_GetKey(int *pressed, unsigned char *key)
{
    static int told;
    struct event e;
    while (win_event(&e, 0)) take(&e);
    if (asleep) wait_for_focus();
    if (moved || buttons != told) {
        event_t m;
        memset(&m, 0, sizeof m);
        m.type = ev_mouse;
        m.data1 = told = buttons;
        m.data2 = moved * 3;
        moved = 0;
        D_PostEvent(&m);
    }
    if (put == got) return 0;
    *key = queue[got % 128].key;
    *pressed = queue[got++ % 128].down;
    return 1;
}

/* ---- time */

uint32_t DG_GetTicksMs(void) { return time_ms() - lost; }
void DG_SleepMs(uint32_t ms) { nap(ms); }

/* ---- beginning and end */

static void leave(void)
{
    if (whole) host_screen(0);
    exit(0);
}
void DG_Init(void)
{
    I_AtExit(leave, false);                             /* the first in this list is called last, when all is saved */
    open_window();
}

/* If something goes wrong, Doom starts a program that shows the message in a box, by way of the shell. It is not on this
   computer, so we take the message out of the command and put it into the corner of the screen. */
int system(const char *command)
{
    char text[600] = "Doom had to stop\n";
    const char *p = strstr(command, "--text=\"");
    size_t n = strlen(text);
    if (p) {
        for (p += 8; *p && *p != '"' && n < sizeof text - 1; p++) {
            if (*p == '\\' && p[1]) p++;
            text[n++] = *p == '\n' ? ' ' : *p;
        }
        text[n] = 0;
        notify(text);
    }
    return 0;
}

static int is_game(const char *path)                    /* a wad with a whole game in it begins with IWAD */
{
    char head[4] = "";
    FILE *f = fopen(path, "rb");
    if (!f) return 0;
    fread(head, 1, 4, f);
    fclose(f);
    return !memcmp(head, "IWAD", 4);
}
static char *found(const char *path) { char *p = is_game(path) ? realpath(path, NULL) : NULL; return p; }

/* The data: the file that was named, or one that lies beside this program, where we are, or where dropped files land. */
static char *find_game(const char *home)
{
    static const char *const names[] = { "doom2.wad", "doom.wad", "freedoom2.wad", "freedoom1.wad", "doom1.wad" };
    const char *const places[] = { home, ".", "/home", "/home/Desktop", "/home/Downloads", "/home/doom" };
    char path[1100], *r;
    size_t i, k;
    for (i = 0; i < sizeof places / sizeof *places; i++) {
        struct dirent *e;
        DIR *d;
        for (k = 0; k < sizeof names / sizeof *names; k++) {
            snprintf(path, sizeof path, "%s/%s", places[i], names[k]);
            if ((r = found(path))) return r;
        }
        if (!(d = opendir(places[i]))) continue;        /* else any other */
        while ((e = readdir(d))) {
            size_t n = strlen(e->d_name);
            if (n < 5 || strcasecmp(e->d_name + n - 4, ".wad")) continue;
            snprintf(path, sizeof path, "%s/%s", places[i], e->d_name);
            if ((r = found(path))) { closedir(d); return r; }
        }
        closedir(d);
    }
    return NULL;
}

/* Doom writes its settings and saved games to where we are: a folder of their own beside the data, one for each game. */
static void go_to_saves(const char *wad)
{
    char name[1100], *p;
    const char *base = strrchr(wad, '/');
    int again;
    for (again = 0; again < 2; again++) {
        if (again) strcpy(name, "/home/doom-saves"); else snprintf(name, sizeof name, "%.*s/doom-saves", (int)(base - wad), wad);
        mkdir(name, 0755);
        p = name + strlen(name);
        snprintf(p, name + sizeof name - p, "%s", base);
        if ((p = strrchr(name, '.')) && p > strrchr(name, '/')) *p = 0;
        mkdir(name, 0755);
        if (chdir(name) == 0) return;                   /* else the disk there can't be written on */
    }
}

int main(int argc, char **argv)
{
    static char *args[64];
    char home[64], *wad = NULL, *p;
    int i, n = 0;
    snprintf(home, sizeof home, "%s", program_path());
    if ((p = strrchr(home, '/'))) *p = 0; else strcpy(home, ".");
    args[n++] = argv[0];
    for (i = 1; i < argc && n < 60; i++) {
        size_t len = strlen(argv[i]);
        if (!strcasecmp(argv[i], "-iwad") && i + 1 < argc) wad = argv[++i];
        else if (!wad && len > 4 && !strcasecmp(argv[i] + len - 4, ".wad") && is_game(argv[i])) wad = argv[i];
        else args[n++] = argv[i];
    }
    if (wad) {
        p = found(wad);
        if (!p) {
            fprintf(stderr, "%s is no game data for Doom (a file that begins with IWAD)\n", wad);
            return 1;
        }
        wad = p;
    } else wad = find_game(home);
    if (!wad) {
        fprintf(stderr, "Doom needs its data: put freedoom1.wad, doom1.wad or another one beside doom.lx\n");
        notify("Doom needs its data\nPut freedoom1.wad, doom1.wad or doom.wad beside doom.lx");
        return 1;
    }
    args[n++] = "-iwad";
    args[n++] = wad;
    key_fire = KEY_RCTRL;                               /* keys as in the first Doom: its file with settings knows no others */
    key_use = ' ';
    key_strafeleft = ',';
    key_straferight = '.';
    go_to_saves(wad);
    doomgeneric_Create(n, args);
    for (;;) doomgeneric_Tick();
}
