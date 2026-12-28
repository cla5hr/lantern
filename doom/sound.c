/* Doom's noises: every channel of the game is a stream of samples of the machine. */
#include <lantern.h>
#include <stdio.h>
#include "doomtype.h"
#include "i_sound.h"
#include "w_wad.h"
#include "z_zone.h"
#include "sound.h"

int use_libsamplerate = 0;                              /* two settings that i_sound.c expects from whoever makes the sound */
float libsamplerate_scale = 0.65f;

enum { CHANNELS = 16 };
static struct { int stream, rate; } channel[CHANNELS];  /* stream -1: none yet */
static boolean prefix;

static boolean init(boolean use_sfx_prefix)
{
    int i;
    prefix = use_sfx_prefix;
    for (i = 0; i < CHANNELS; i++) channel[i].stream = -1;
    return true;
}
static void stop(int c) { if (c >= 0 && c < CHANNELS && channel[c].stream >= 0) pcm_stop(channel[c].stream); }
void sound_stop(void)
{
    int c;
    for (c = 0; c < CHANNELS; c++) if (channel[c].rate) stop(c);
    music_stop();
}
static void shutdown(void) { sound_stop(); }
static int lump_of(sfxinfo_t *s)
{
    char name[16];
    if (s->link) s = s->link;
    snprintf(name, sizeof name, "%s%s", prefix ? "ds" : "", s->name);
    return W_CheckNumForName(name);
}
static void update(void) { }
static void level(int c, int vol, int sep) { if (c >= 0 && c < CHANNELS && channel[c].stream >= 0) pcm_level(channel[c].stream, vol * 2, sep); }

/* A sound in the data: two bytes 3 0, the rate, how many samples, then these, with 16 more at both ends that are only padding. */
static int start(sfxinfo_t *s, int c, int vol, int sep)
{
    int lump = s->lumpnum, size, n, rate;
    byte *p;
    if (c < 0 || c >= CHANNELS || lump < 0) return -1;
    size = W_LumpLength(lump);
    if (size < 8) return -1;
    p = W_CacheLumpNum(lump, PU_STATIC);
    rate = p[2] | p[3] << 8;
    n = p[4] | p[5] << 8 | p[6] << 16 | p[7] << 24;
    if (p[0] != 3 || p[1] != 0 || n > size - 8 || n <= 48 || rate < 1000) {
        W_ReleaseLumpNum(lump);
        return -1;
    }
    if (channel[c].rate != rate || channel[c].stream < 0) {
        if (channel[c].stream >= 0) pcm_close(channel[c].stream);
        channel[c].stream = pcm_open(rate, PCM_BYTES);
        channel[c].rate = rate;
    } else stop(c);
    level(c, vol, sep);
    if (channel[c].stream >= 0) pcm_write(channel[c].stream, p + 8 + 16, n - 32);
    W_ReleaseLumpNum(lump);
    return c;
}
static boolean is_playing(int c) { return c >= 0 && c < CHANNELS && channel[c].stream >= 0 && pcm_left(channel[c].stream) > 0; }

static snddevice_t devices[] = { SNDDEVICE_SB, SNDDEVICE_PAS, SNDDEVICE_GUS, SNDDEVICE_WAVEBLASTER, SNDDEVICE_SOUNDCANVAS, SNDDEVICE_AWE32 };
sound_module_t DG_sound_module = { devices, arrlen(devices), init, shutdown, lump_of, update, level, start, stop, is_playing, NULL };
