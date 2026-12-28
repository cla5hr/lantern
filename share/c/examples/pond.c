/* A pond. Pull the mouse over the water; a click lets a stone fall in, R makes rain, Escape ends it.
       cc run pond.c
   Shows all of lantern.h that a small program needs: a window that may change its size, its pixels, events, a timer
   and sound made of samples. */
#include <lantern.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

enum { RATE = 22050 };
static int w, h, win, rain;
static short *now, *before;                     /* the height of the water at every point, now and one step before */
static struct picture pic;

static void size_changed(void)
{
    win_picture(win, &pic);
    w = pic.width;
    h = pic.height;
    free(now);
    free(before);
    now = calloc(w * h, sizeof *now);
    before = calloc(w * h, sizeof *before);
    if (!now || !before) exit(1);
}

/* Presses the water down around a point. */
static void press(int x, int y, int r, int depth)
{
    for (int j = -r; j <= r; j++)
        for (int i = -r; i <= r; i++)
            if (i * i + j * j <= r * r && x + i > 0 && x + i < w - 1 && y + j > 0 && y + j < h - 1)
                now[(y + j) * w + x + i] -= depth * (r * r + 1 - i * i - j * j) / (r * r + 1);
}

/* Every point is drawn to the mean of its four neighbours, goes on for a while beyond it, and loses a little. */
static void move(void)
{
    for (int y = 1; y < h - 1; y++) {
        const short *a = now + y * w;
        short *b = before + y * w;
        for (int x = 1; x < w - 1; x++) {
            int v = (a[x - 1] + a[x + 1] + a[x - w] + a[x + w]) / 2 - b[x];
            b[x] = v - v / 64;
        }
    }
    short *t = now;
    now = before;
    before = t;
}

static int byte(int v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

/* The slope of the water decides what we see: the sky on one side of a wave, on the other the ground, bent. */
static void draw(void)
{
    for (int y = 1; y < h - 1; y++) {
        const short *a = now + y * w;
        uint32_t *p = pic.px + y * pic.stride;
        for (int x = 1; x < w - 1; x++) {
            int sx = a[x + 1] - a[x - 1], sy = a[x + w] - a[x - w];
            int gx = x + sx / 8, gy = y + sy / 8;
            int stone = ((gx >> 5) + (gy >> 5)) & 1 ? 14 : 0;               /* tiles on the ground */
            if ((gx & 31) == 0 || (gy & 31) == 0) stone = -12;
            int light = (sx + sy) / 3, shine = light > 60 ? light - 60 : 0;
            p[x] = RGB(byte(18 + stone + light / 2 + shine), byte(84 + stone + light + shine), byte(116 + stone + light + shine));
        }
    }
    win_show(win);
}

/* A drop: a tone that rises while it dies away. */
static void plop(int x, int strength)
{
    static short s[RATE / 5];
    static int stream[4], next, ready;
    if (!ready) {
        for (int i = 0; i < 4; i++) stream[i] = pcm_open(RATE, PCM_MONO);
        ready = 1;
    }
    double at = 0, hz = 500 + rand() % 500, n = RATE / 5;
    for (int i = 0; i < n; i++) {
        double t = i / n;
        at += hz * (1 + 1.5 * t * t) / RATE;
        s[i] = 9000 * sin(at * 2 * M_PI) * exp(-6 * t) * (1 - t) * (i < 40 ? i / 40.0 : 1);
    }
    next = (next + 1) % 4;
    pcm_stop(stream[next]);
    pcm_level(stream[next], strength, x * 255 / w);
    pcm_write(stream[next], s, sizeof s);
}

int main(void)
{
    struct event e;
    win = win_open(480, 320, "Pond", WIN_RESIZABLE | WIN_CENTRED);
    if (win < 0) return 1;
    size_changed();
    win_timer(win, 16);
    press(w / 2, h / 2, 12, 900);
    while (win_event(&e, -1)) {
        switch (e.kind) {
        case EV_CLOSE:
            return 0;
        case EV_RESIZE:
            size_changed();
            break;
        case EV_KEY_DOWN:
            if (e.key == KEY_ESCAPE) return 0;
            if (e.key == 'r') rain = !rain;
            break;
        case EV_MOUSE_DOWN:
            press(e.x, e.y, 9, 1200);
            plop(e.x, 200);
            break;
        case EV_MOUSE_MOVE:
            press(e.x, e.y, 3, 160);
            break;
        case EV_TIMER:
            if (rain && rand() % 8 == 0) {
                int x = 2 + rand() % (w - 4);
                press(x, 2 + rand() % (h - 4), 3, 700);
                plop(x, 40);
            }
            move();
            draw();
        }
    }
}
