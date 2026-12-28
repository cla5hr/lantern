/* For music.c in this folder: as much of Doom's names as doom/music.c needs, written anew. */
#ifndef STAND_IN
#define STAND_IN
typedef unsigned char byte;
typedef enum { false, true } boolean;
typedef enum { SNDDEVICE_ADLIB = 2, SNDDEVICE_SB = 3 } snddevice_t;
typedef struct {
    snddevice_t *devices; int count;
    boolean (*Init)(void); void (*Shutdown)(void); void (*SetMusicVolume)(int); void (*PauseMusic)(void); void (*ResumeMusic)(void);
    void *(*RegisterSong)(void *, int); void (*UnRegisterSong)(void *); void (*PlaySong)(void *, boolean); void (*StopSong)(void);
    boolean (*MusicIsPlaying)(void); void (*Poll)(void);
} music_module_t;
#define arrlen(a) (sizeof(a) / sizeof *(a))
enum { PU_STATIC = 1 };
int W_CheckNumForName(char *name);
int W_LumpLength(unsigned lump);
void *W_CacheLumpNum(int lump, int tag);
#endif
