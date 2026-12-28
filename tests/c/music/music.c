/* For ../doom.test.js: plays small songs with the synthesiser of doom/music.c and an instrument made here, and measures. */
#include "../../../doom/music.c"
#include <stdio.h>

static byte instruments[8 + 175 * 36];
int W_CheckNumForName(char *name) { return !strcmp(name, "GENMIDI") ? 1 : -1; }
int W_LumpLength(unsigned lump) { return sizeof instruments; }
void *W_CacheLumpNum(int lump, int tag) { return instruments; }

static int samples[RATE * 3];                           /* left + right */
static void hear(void *song, int seconds)
{
    int at = 0, i;
    current = song;
    looping = 0;
    quiet();
    from_the_start();
    while (at < seconds * RATE) {
        int mix[BLOCK * 2];
        memset(mix, 0, sizeof mix);
        while (next < current->n && current->list[next].at <= position) do_note(current->list + next++);
        render(mix);
        for (i = 0; i < BLOCK && at < RATE * 3; i++) samples[at++] = mix[i * 2] + mix[i * 2 + 1];
        position += BLOCK;
    }
}
static double pitch(int from, int n)                    /* how often it goes through zero upwards in a second */
{
    int i, first = 0, last = 0, count = 0;
    for (i = from + 1; i < from + n; i++) if (samples[i - 1] < 0 && samples[i] >= 0) { if (!first) first = i; else count++; last = i; }
    return count ? (double)count * RATE / (last - first) : 0;
}
static int peak(int from, int n) { int i, p = 0; for (i = from; i < from + n; i++) if (abs(samples[i]) > p) p = abs(samples[i]); return p; }
static double decibel(int a, int b) { return 20 * log10((double)a / b); }

int main(void)
{
    /* only the second oscillator is heard: a sine, at once at its full loudness, which ends in some hundredths of a second */
    static const byte plain[] = { 0, 0, 128, 0, 0x21, 0xf0, 0x00, 0, 0, 63, 0, 0x21, 0xf0, 0x08, 0, 0, 0, 0, 0, 0 };
    static byte midi[] = { 'M','T','h','d', 0,0,0,6, 0,1, 0,2, 0,100, 'M','T','r','k', 0,0,0,11, 0,0xff,0x51,3,0x07,0xa1,0x20, 0,0xff,0x2f,0,
        'M','T','r','k', 0,0,0,30, 0,0x90,69,127, 0x81,0x48,69,0, 0,57,127, 0,0xe0,0,0x60, 0x64,0xb0,7,64, 0x64,0x80,57,0, 0,0xff,0x2f,0, 0,0,0 };
    static byte mus[] = { 'M','U','S',0x1a, 14,0, 16,0, 1,0, 0,0, 0,0, 0,0, 0x90,0x80|69,127, 0x81,0x0c, 0x80,69, 70, 0x60 };
    struct song *s;
    int i, full;
    memcpy(instruments, "#OPL_II#", 8);
    for (i = 0; i < 175; i++) memcpy(instruments + 8 + i * 36, plain, sizeof plain);
    init();
    s = take_song(midi, sizeof midi);
    printf("midi: %d events, %.2f s\n", s->n, (double)s->end / RATE);
    hear(s, 3);
    full = peak(20000, 10000);
    printf("a: %.0f Hz\n", pitch(5000, 30000));
    printf("an octave lower, one halftone up: %.1f Hz\n", pitch(50000, 14000));
    printf("half the volume: %.1f dB\n", decibel(peak(70000, 10000), full));
    printf("after the end: %.0f dB\n", decibel(peak(RATE * 2 + 22050, 5000) + 1, full));
    s = take_song(mus, sizeof mus);
    printf("mus: %d events, %.2f s\n", s->n, (double)s->end / RATE);
    hear(s, 2);
    printf("a: %.0f Hz\n", pitch(5000, 30000));
    printf("silent then: %d\n", peak(RATE * 3 / 2 + 11025, 5000) < full / 100);
    s = take_song("no song at all, only text", 25);
    printf("other: %d events\n", s->n);
    return 0;
}
