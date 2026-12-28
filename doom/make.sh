# Makes Doom on Lantern itself:   sh /sys/share/doom/make.sh FOLDER [doom.lx]
# FOLDER is Doom's source, "doomgeneric", from https://github.com/ozkl/doomgeneric (a zip file: unpack it first).
from=${1:-.}
out=${2:-doom.lx}
[ -f "$from/doomgeneric.h" ] || from=$from/doomgeneric
[ -f "$from/doomgeneric.h" ] || { echo "There is no doomgeneric.h in ${1:-this folder}." ; exit 1 ; }
list=
for f in "$from"/*.c; do
  case $f in
    */doomgeneric_*|*/i_sdl*|*/i_allegro*) ;;      # these are for other systems
    */m_config.c) mkdir -p /tmp/doom ; cp "$f" /tmp/doom/m_config.c ; cp /sys/share/doom/settings.h /tmp/doom/config.h ; list="$list /tmp/doom/m_config.c" ;;      # see settings.h
    *) list="$list $f" ;;
  esac
done
here=/sys/share/doom
echo "Compiling Doom ..."
time cc build -w -DCMAP256 -DDOOMGENERIC_RESX=320 -DDOOMGENERIC_RESY=200 -DFEATURE_SOUND -I $here -I "$from" $list $here/main.c $here/sound.c $here/music.c -o "$out" && echo "$out is ready. It needs a .wad file beside it."
