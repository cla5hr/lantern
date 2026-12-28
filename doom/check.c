/* A platform without picture, keys and sound, for `node tools/doom.js --check`: time goes by one step for each question,
   so that two builds of the same game do exactly the same. It prints a sum over the pictures and one over everything that
   lives in the level, every 100 frames and at the end. Built by another compiler it must print the same.
   (With -DCMAP256 -DDOOMGENERIC_RESX=320 -DDOOMGENERIC_RESY=200, like the real one.)
   Doom sometimes draws a pixel or two from behind the end of a texture. What lies there are often addresses, so for the
   comparison its memory has to be at the same places in both: build with -Dmalloc=same_malloc -Dcalloc=same_calloc
   -Drealloc=same_realloc -Dfree=same_free. */
#include <stdio.h>
#include <stdlib.h>
#undef malloc
#undef calloc
#undef realloc
#undef free
#include <string.h>
#include "doomgeneric.h"
#include "doomstat.h"
#include "i_video.h"
#include "p_local.h"
#include "m_random.h"

extern int prndindex;
static unsigned now;
static unsigned long long pictures = 14695981039346656037ull, things = 14695981039346656037ull;
static int frames;

static void add(unsigned long long *h, unsigned v) { *h = (*h ^ v) * 1099511628211ull; }
static void show(void) { printf("frame %d, tic %d: pictures %016llx, game %016llx\n", frames, gametic, pictures, things); fflush(stdout); }
void DG_Init(void) { atexit(show); }
void DG_DrawFrame(void)
{
    thinker_t *t;
    int i;
    frames++;
    if (frames > 60) {                                  /* the first ones melt what happened to be in the memory */
        for (i = 0; i < DOOMGENERIC_RESX * DOOMGENERIC_RESY; i++) add(&pictures, DG_ScreenBuffer[i]);
        for (i = 0; i < 256; i++) add(&pictures, colors[i].r | colors[i].g << 8 | colors[i].b << 16);
    }
    if (gamestate == GS_LEVEL && thinkercap.next) for (t = thinkercap.next; t != &thinkercap; t = t->next) if (t->function.acp1 == (actionf_p1)P_MobjThinker) {
        mobj_t *m = (mobj_t *)t;
        add(&things, m->x); add(&things, m->y); add(&things, m->z); add(&things, m->angle); add(&things, m->momx); add(&things, m->health); add(&things, m->type); add(&things, m->tics);
    }
    add(&things, prndindex); add(&things, players[0].killcount); add(&things, players[0].health);
    if (frames % 100 == 0) show();
}
void DG_SleepMs(uint32_t ms) { now += ms; }
uint32_t DG_GetTicksMs(void) { return ++now; }
int DG_GetKey(int *pressed, unsigned char *key) { return 0; }
void DG_SetWindowTitle(const char *title) { }
#define PLACE 0x8000000
#define ROOM 0x3000000
static char *next;
void *same_malloc(size_t n)
{
    char *p;
    if (!next) {
        if ((size_t)malloc(PLACE + ROOM) > PLACE) exit(2);
        next = (char *)PLACE;
    }
    p = next + 16;
    ((size_t *)p)[-1] = n;
    next = p + ((n + 15) & ~15u);
    if (next > (char *)PLACE + ROOM) exit(3);
    return p;
}
void *same_calloc(size_t n, size_t size) { return memset(same_malloc(n * size), 0, n * size); }
void *same_realloc(void *old, size_t n) { void *p = same_malloc(n); if (old) memcpy(p, old, ((size_t *)old)[-1] < n ? ((size_t *)old)[-1] : n); return p; }
void same_free(void *p) { }
int main(int argc, char **argv) { doomgeneric_Create(argc, argv); for (;;) doomgeneric_Tick(); }
