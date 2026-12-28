/* Doom's music. The songs are lists of notes, in Doom's own form (MUS) or as MIDI files; how the instruments sound is in
   the data too, in the lump GENMIDI: numbers for the FM chip of the sound cards of that time. So this is a player for
   both kinds of lists and a synthesiser that works the way such a chip does: each voice has two oscillators, and the
   first one bends the phase of the second. */
#include <lantern.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include "doomtype.h"
#include "i_sound.h"
#include "w_wad.h"
#include "z_zone.h"
#include "sound.h"

enum { RATE = 44100, BLOCK = 32, VOICES = 24, PERCUSSION = 9, QUIET = 511 };

/* ---- the voices. Loudness is counted downwards in steps of 3/16 dB, 0 = as loud as can be, 511 = nothing. */

struct half {                                           /* one of the two oscillators */
    const short *wave;
    unsigned phase, step;
    int level;                                          /* what the instrument and the note take away */
    int stage;                                          /* 0 attack, 1 decay, 2 stays, 3 release, 4 silent */
    float env, rate[4], sustain;                        /* steps per block in each stage */
    int hold, trembles, wavers;
    int gain;                                           /* at the end of the last block, 65536 = full */
};
struct voice {
    struct half mod, car;
    int back, both, o1, o2;                             /* how much the first one bends itself; both are heard; its last two values */
    int chan, note, second, loud;                       /* chan -1: free */
    float pitch;                                        /* in halftones, without the bend of the channel */
    unsigned age;
};
struct channel { int program, volume, expression, pan, bend, pedal; };

static struct voice voice[VOICES];
static struct channel channel[16];
static unsigned clock_, beat;                           /* which note came first; for trembling and wavering */
static short waves[4][1024];
static int gain_of[QUIET + 1];
static const byte *bank;                                /* GENMIDI: 175 instruments of 36 bytes */

static void make_tables(void)
{
    int i;
    for (i = 0; i < 1024; i++) {
        int s = lrint(sin((i + 0.5) * M_PI / 512) * 4084);
        waves[0][i] = s;                                /* sine; its upper half; both halves up; the rising quarters of these */
        waves[1][i] = s > 0 ? s : 0;
        waves[2][i] = abs(s);
        waves[3][i] = i & 256 ? 0 : abs(s);
    }
    for (i = 0; i < QUIET; i++) gain_of[i] = lrint(65536 * pow(10, -i * 3 / 16.0 / 20));
}

/* Speeds of the chip: 0 to 63, twice as fast every four. Number 4 falls through all 96 dB in 39.3 seconds. */
static float speed(int four_bits, int faster)
{
    int r = four_bits * 4 + faster;
    if (!four_bits) return 0;
    if (r > 60) r = 60;
    return 512 / 39.28f * BLOCK / RATE * (float)(1 << ((r >> 2) - 1)) * (1 + (r & 3) / 4.0f);
}
/* p: six bytes of the instrument: flags and multiple; attack, decay; sustain, release; wave; scaling; level. */
static void set_half(struct half *h, const byte *p, double hz, int quieter)
{
    static const byte multiple[16] = { 1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 20, 24, 24, 30, 30 };
    double height = log2(hz * 1048576 / 49716);         /* the chip counts pitch in blocks of one octave */
    int block = (int)(height - 8.43), key, i;
    float away;
    block = block < 0 ? 0 : block > 7 ? 7 : block;
    key = block * 2 + (height - block >= 9);
    if (!(p[0] & 0x10)) key >>= 2;                      /* high notes end sooner, more or less */
    h->rate[0] = speed(p[1] >> 4, key);
    h->rate[1] = speed(p[1] & 15, key);
    h->rate[2] = 0;
    h->rate[3] = speed(p[2] & 15, key);
    i = p[2] >> 4;
    h->sustain = i == 15 ? 496 : i * 16;
    h->hold = p[0] >> 5 & 1;
    h->trembles = p[0] >> 7;
    h->wavers = p[0] >> 6 & 1;
    h->wave = waves[p[3] & 3];
    h->step = (unsigned)(hz * multiple[p[0] & 15] / 2 * 4294967296.0 / RATE);
    away = 32 * log2(hz / 48.55);                       /* and are quieter: 6 dB each octave, or a half or a quarter of it */
    if (away < 0) away = 0;
    i = p[4] >> 6;
    h->level = (p[5] & 63) * 4 + quieter + (i == 0 ? 0 : i == 1 ? (int)away >> 1 : i == 2 ? (int)away >> 2 : (int)away);
}
static double hz_of(struct voice *v) { return 440 * pow(2, (v->pitch + channel[v->chan].bend / 4096.0 - 57) / 12); }    /* the instruments are made for a player that was an octave high */
static int fall(int v) { return v <= 0 ? QUIET : lrint(40 * log10(127.0 / v) * 16 / 3); }    /* how much quieter 0 to 127 is */
static int quieter(struct voice *v) { struct channel *c = channel + v->chan; int q = fall(v->loud) + fall(c->volume) + fall(c->expression); return q > QUIET ? QUIET : q; }
static const byte *data_of(struct voice *v)             /* 16 bytes: the first half 6, how it bends itself, the second half 6, -, two for the pitch */
{
    int c = v->chan == PERCUSSION ? 128 + v->note - 35 : channel[v->chan].program;
    return bank + 8 + c * 36 + 4 + v->second * 16;
}
static void tune(struct voice *v)                       /* the pitch or the loudness of its channel is another now */
{
    const byte *p = data_of(v);
    int q = quieter(v);
    double hz = hz_of(v);
    set_half(&v->mod, p, hz, v->both ? q : 0);
    set_half(&v->car, p + 7, hz, q);
}

static struct voice *room(void)                         /* a free voice, or the one that will be missed least */
{
    int i, best = 0, most = -1;
    for (i = 0; i < VOICES; i++) {
        struct voice *v = voice + i;
        int worth;
        if (v->chan < 0) return v;
        worth = (int)v->car.env + (v->car.stage == 3 ? 2000 : 0) + v->second * 100 + (clock_ - v->age > 400 ? 400 : (int)(clock_ - v->age));
        if (worth > most) { most = worth; best = i; }
    }
    return voice + best;
}
static void note_off(int c, int note)
{
    int i;
    for (i = 0; i < VOICES; i++) if (voice[i].chan == c && voice[i].note == note) {
        if (voice[i].mod.stage < 3) voice[i].mod.stage = 3;
        if (voice[i].car.stage < 3) voice[i].car.stage = 3;
    }
}
static void note_on(int c, int note, int loud)
{
    int program = channel[c].program, flags, i;
    const byte *p;
    if (!bank) return;
    if (c == PERCUSSION) {
        if (note < 35 || note > 81) return;
        program = 128 + note - 35;
    }
    if (c != PERCUSSION) note_off(c, note);
    p = bank + 8 + program * 36;
    flags = p[0] | p[1] << 8;                           /* 1: always the same pitch, 4: two voices together */
    clock_++;
    for (i = 0; i < (flags & 4 ? 2 : 1); i++) {
        struct voice *v = room();
        const byte *q = p + 4 + i * 16;
        memset(v, 0, sizeof *v);
        v->chan = c;
        v->note = note;
        v->second = i;
        v->loud = loud;
        v->age = clock_;
        v->pitch = flags & 1 ? p[3] : note + (short)(q[14] | q[15] << 8);
        while (v->pitch < 0) v->pitch += 12;
        while (v->pitch > 95) v->pitch -= 12;
        if (i) v->pitch += (p[2] / 2 - 64) / 32.0f;
        v->both = q[6] & 1;
        v->back = q[6] >> 1 & 7;
        v->mod.env = v->car.env = QUIET;
        tune(v);
    }
}

static void envelope(struct half *h)                    /* one block further */
{
    switch (h->stage) {
    case 0:                                             /* quick at first, then slower and slower */
        if (h->rate[0] > 200) h->env = 0; else h->env -= (h->env / 8 + 0.5f) * h->rate[0];
        if (h->rate[0] == 0) h->stage = 4;
        if (h->env <= 0) { h->env = 0; h->stage = 1; }
        break;
    case 1:
        h->env += h->rate[1];
        if (h->env >= h->sustain) { h->env = h->sustain; h->stage = h->hold ? 2 : 3; }
        break;
    case 3: h->env += h->rate[3]; break;
    }
    if (h->env >= QUIET) { h->env = QUIET; if (h->stage) h->stage = 4; }
}
static int gain(struct half *h, int tremble) { int a = (int)h->env + h->level + (h->trembles ? tremble : 0); return a >= QUIET ? 0 : gain_of[a]; }

static void render(int *out)                             /* adds BLOCK pairs, left and right */
{
    int k, i, tremble, t;
    float waver;
    beat++;
    t = beat * BLOCK % (RATE * 10 / 37);                /* 3.7 times a second, 1 dB; and 6.1 times, 7 hundredths of a halftone */
    tremble = abs(t - RATE * 5 / 37) * 5 / (RATE * 5 / 37);
    waver = 1 + 0.004f * waves[0][(unsigned)(beat * (BLOCK * 1024 * 61LL) / (RATE * 10)) & 1023] / 4084;
    for (k = 0; k < VOICES; k++) {
        struct voice *v = voice + k;
        unsigned pm, pc, sm, sc;
        int gm, gc, dm, dc, o1, o2, back, left, right;
        const short *wm, *wc;
        if (v->chan < 0) continue;
        gm = v->mod.gain;
        gc = v->car.gain;
        envelope(&v->mod);
        envelope(&v->car);
        dm = ((v->mod.gain = gain(&v->mod, tremble)) - gm) / BLOCK;
        dc = ((v->car.gain = gain(&v->car, tremble)) - gc) / BLOCK;
        pm = v->mod.phase; pc = v->car.phase;
        sm = v->mod.wavers ? (unsigned)(v->mod.step * waver) : v->mod.step;
        sc = v->car.wavers ? (unsigned)(v->car.step * waver) : v->car.step;
        wm = v->mod.wave; wc = v->car.wave;
        o1 = v->o1; o2 = v->o2;
        back = v->back ? 9 - v->back : 31;
        right = channel[v->chan].pan;
        left = 127 - right;
        left = left > 64 ? 64 : left; right = right > 64 ? 64 : right;
        for (i = 0; i < BLOCK; i++) {
            int m = wm[((pm >> 22) + ((o1 + o2) >> back)) & 1023] * (gm >> 4) >> 12, c;
            o2 = o1; o1 = m;
            pm += sm; gm += dm;
            if (v->both) c = (wc[pc >> 22] * (gc >> 4) >> 12) + m;
            else c = wc[((pc >> 22) + m) & 1023] * (gc >> 4) >> 12;
            pc += sc; gc += dc;
            out[i * 2] += c * left;
            out[i * 2 + 1] += c * right;
        }
        v->mod.phase = pm; v->car.phase = pc;
        v->o1 = o1; v->o2 = o2;
        if (v->car.stage == 4 && (!v->both || v->mod.stage == 4)) v->chan = -1;
    }
}

/* ---- the songs. Both kinds become one list. */

enum { OFF, ON, PROGRAM, VOLUME, EXPRESSION, PAN, BEND, PEDAL, SILENCE, RESET };
struct note { unsigned at; byte what, chan; short a, b; };      /* at: in samples */
struct song { int n, room; struct note *list; unsigned end; };

static struct song *current;
static int looping, paused_, next, stream = -1, volume = 127;
static unsigned position;

static void add(struct song *s, double at, int what, int chan, int a, int b)
{
    struct note *n;
    if (s->n == s->room) {
        struct note *more = realloc(s->list, (s->room = s->room * 2 + 256) * sizeof *more);
        if (!more) { s->room = s->n; return; }
        s->list = more;
    }
    n = s->list + s->n++;
    n->at = at; n->what = what; n->chan = chan; n->a = a; n->b = b;
}
static void controller(struct song *s, double at, int chan, int what, int v)      /* with the numbers of MIDI */
{
    switch (what) {
    case 7: add(s, at, VOLUME, chan, v, 0); break;
    case 10: add(s, at, PAN, chan, v, 0); break;
    case 11: add(s, at, EXPRESSION, chan, v, 0); break;
    case 64: add(s, at, PEDAL, chan, v, 0); break;
    case 120: case 123: add(s, at, SILENCE, chan, 0, 0); break;
    case 121: add(s, at, RESET, chan, 0, 0); break;
    }
}
static void read_mus(struct song *s, const byte *p, const byte *end)
{
    static const byte number[16] = { 0, 0, 1, 7, 10, 11, 91, 93, 64, 67, 120, 123, 126, 127, 121 };
    int loud[16], i;
    double at = 0;
    for (i = 0; i < 16; i++) loud[i] = 100;
    p += p[6] | p[7] << 8;
    while (p < end) {
        int e = *p++, chan = e & 15, v;
        chan = chan == 15 ? PERCUSSION : chan >= PERCUSSION ? chan + 1 : chan;
        if (p + 2 > end) break;
        switch (e >> 4 & 7) {
        case 0: add(s, at, OFF, chan & 15, *p++ & 127, 0); break;
        case 1:
            v = *p++;
            if (v & 128) loud[chan & 15] = *p++ & 127;
            add(s, at, ON, chan & 15, v & 127, loud[chan & 15]);
            break;
        case 2: add(s, at, BEND, chan & 15, (*p++ - 128) * 64, 0); break;
        case 3: controller(s, at, chan & 15, number[*p++ & 15], 0); break;
        case 4:
            v = *p++;
            if (v == 0) add(s, at, PROGRAM, chan & 15, *p++ & 127, 0); else controller(s, at, chan & 15, number[v & 15], *p++ & 127);
            break;
        case 6: s->end = at; return;
        }
        if (e & 128) {                                  /* the time until the next one, in 140ths of a second */
            unsigned t = 0;
            while (p < end) { t = t << 7 | (*p & 127); if (!(*p++ & 128)) break; }
            at += t * (RATE / 140.0);
        }
    }
    s->end = at;
}

struct track { const byte *p, *end; unsigned at; int status; };
static unsigned number(struct track *t) { unsigned v = 0; while (t->p < t->end) { v = v << 7 | (*t->p & 127); if (!(*t->p++ & 128)) break; } return v; }
static unsigned big(const byte *p) { return (unsigned)p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3]; }
static void read_midi(struct song *s, const byte *p, const byte *end)
{
    struct track track[64], *t;
    int n = 0, i, division = p[12] << 8 | p[13];
    double at = 0, per_tick;
    unsigned tick = 0;
    if (division & 0x8000) per_tick = (double)RATE / ((256 - (division >> 8)) * (division & 255)); else per_tick = RATE * 0.5 / (division ? division : 96);
    for (p += 8 + big(p + 4); p + 8 <= end && n < 64; p += 8 + big(p + 4)) if (!memcmp(p, "MTrk", 4)) {
        t = track + n++;
        t->p = p + 8;
        t->end = big(p + 4) > (unsigned)(end - p - 8) ? end : p + 8 + big(p + 4);
        t->status = 0;
        t->at = number(t);
    }
    for (;;) {                                          /* always the track whose turn is next */
        int e, a, b;
        t = NULL;
        for (i = 0; i < n; i++) if (track[i].p < track[i].end && (!t || track[i].at < t->at)) t = track + i;
        if (!t) break;
        at += (t->at - tick) * per_tick;
        tick = t->at;
        e = *t->p;
        if (e & 128) t->p++; else e = t->status;
        if (e == 0xFF) {
            a = *t->p++;
            b = number(t);
            if (a == 0x51 && b == 3 && !(division & 0x8000)) per_tick = (t->p[0] << 16 | t->p[1] << 8 | t->p[2]) / 1e6 * RATE / (division ? division : 96);
            if (a == 0x2F) t->p = t->end; else t->p += b;
        } else if (e == 0xF0 || e == 0xF7) { b = number(t); t->p += b; }
        else if (e >= 0x80) {
            t->status = e;
            a = t->p[0] & 127;
            b = t->p[1] & 127;
            t->p += (e >> 4) == 12 || (e >> 4) == 13 ? 1 : 2;
            switch (e >> 4) {
            case 8: add(s, at, OFF, e & 15, a, 0); break;
            case 9: add(s, at, b ? ON : OFF, e & 15, a, b); break;
            case 11: controller(s, at, e & 15, a, b); break;
            case 12: add(s, at, PROGRAM, e & 15, a, 0); break;
            case 14: add(s, at, BEND, e & 15, (b << 7 | a) - 8192, 0); break;
            }
        } else break;                                   /* that is no MIDI */
        if (t->p < t->end) t->at += number(t);
    }
    s->end = at;
}

static void quiet(void) { int i; for (i = 0; i < VOICES; i++) voice[i].chan = -1; }
static void from_the_start(void)
{
    int i;
    for (i = 0; i < 16; i++) channel[i] = (struct channel){ .volume = 100, .expression = 127, .pan = 64 };
    position = 0;
    next = 0;
}
static void do_note(struct note *n)
{
    struct channel *c = channel + n->chan;
    int i;
    switch (n->what) {
    case OFF: if (!c->pedal) note_off(n->chan, n->a); return;
    case ON: note_on(n->chan, n->a, n->b); return;
    case PROGRAM: c->program = n->a; return;
    case PAN: c->pan = n->a; return;
    case PEDAL:
        c->pedal = n->a >= 64;
        if (c->pedal) return;                           /* let go: what sounds on this channel ends */
        /* fall through */
    case SILENCE: for (i = 0; i < 128; i++) note_off(n->chan, i); return;
    case VOLUME: c->volume = n->a; break;
    case EXPRESSION: c->expression = n->a; break;
    case BEND: c->bend = n->a; break;
    case RESET: c->expression = 127; c->bend = 0; c->pedal = 0; break;
    }
    for (i = 0; i < VOICES; i++) if (voice[i].chan == n->chan) tune(voice + i);
}

/* A quarter of a second is always on its way, so that a slow picture doesn't tear the music. */
static void poll(void)
{
    static int mix[BLOCK * 2];
    static short out[BLOCK * 16 * 2];
    static int middle[2];
    int i, k;
    if (!current || paused_ || stream < 0) return;
    while (pcm_left(stream) < RATE / 4) {
        for (k = 0; k < 16; k++) {
            while (next < current->n && current->list[next].at <= position) do_note(current->list + next++);
            memset(mix, 0, sizeof mix);
            render(mix);
            for (i = 0; i < BLOCK * 2; i++) {
                int x = mix[i] - (middle[i & 1] >> 10); /* some waves only go up: what is always there is taken away */
                middle[i & 1] += x;
                x /= 40;                                /* loud places are rounded off instead of cut */
                if (x > 20000) x = 20000 + (x - 20000) / 4; else if (x < -20000) x = -20000 + (x + 20000) / 4;
                out[k * BLOCK * 2 + i] = x > 32767 ? 32767 : x < -32768 ? -32768 : x;
            }
            position += BLOCK;
            if (next == current->n && position >= current->end) {
                if (!looping || current->end == 0) { current = NULL; memset(out + (k + 1) * BLOCK * 2, 0, (15 - k) * BLOCK * 4); break; }
                from_the_start();
            }
        }
        pcm_write(stream, out, sizeof out);
        if (!current) return;
    }
}

/* ---- what Doom asks for */

static boolean init(void)
{
    int lump = W_CheckNumForName("GENMIDI");
    if (lump >= 0 && W_LumpLength(lump) >= 8 + 175 * 36) bank = W_CacheLumpNum(lump, PU_STATIC);
    make_tables();
    quiet();
    stream = pcm_open(RATE, PCM_STEREO);
    return true;
}
void music_stop(void) { if (stream >= 0) pcm_stop(stream); }
static void shutdown(void) { current = NULL; if (stream >= 0) pcm_close(stream); stream = -1; }
static void set_volume(int v) { volume = v; if (stream >= 0) pcm_level(stream, paused_ ? 0 : v * 2, 128); }
static void pause(void) { paused_ = 1; music_stop(); }
static void resume(void) { paused_ = 0; }
static void *take_song(void *data, int len)
{
    struct song *s = calloc(1, sizeof *s);
    const byte *p = data;
    if (!s) return NULL;
    if (len >= 16 && !memcmp(p, "MUS\x1a", 4)) read_mus(s, p, p + len); else if (len >= 22 && !memcmp(p, "MThd", 4)) read_midi(s, p, p + len);
    return s;
}
static void stop_song(void) { current = NULL; quiet(); music_stop(); }
static void forget_song(void *handle)
{
    struct song *s = handle;
    if (!s) return;
    if (s == current) stop_song();
    free(s->list);
    free(s);
}
static void play(void *handle, boolean again)
{
    quiet();
    music_stop();
    current = handle;
    if (current && !current->n) current = NULL;
    looping = again;
    paused_ = 0;
    from_the_start();
    set_volume(volume);
    poll();
}
static boolean is_playing(void) { return current != NULL; }

static snddevice_t devices[] = { SNDDEVICE_ADLIB, SNDDEVICE_SB };
music_module_t DG_music_module = { devices, arrlen(devices), init, shutdown, set_volume, pause, resume, take_song, forget_song, play, stop_song, is_playing, poll };
